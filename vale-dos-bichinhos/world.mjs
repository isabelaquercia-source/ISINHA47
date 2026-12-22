import * as THREE from '../auralis/vendor/three.module.min.js';
import { smooth, flightFov, cameraClearance } from './core.mjs';

function paintToon(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vPaint;')
    .replace('#include <project_vertex>', 'vPaint = transformed;\n#include <project_vertex>');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <gradientmap_pars_fragment>', `
      varying vec3 vPaint;
      vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection) {
        float grain = sin(dot(vPaint, vec3(21.0, 13.0, 17.0)))
                    * sin(dot(vPaint, vec3(9.0, 23.0, -11.0)));
        float light = dot(normal, lightDirection) + 0.045 * grain;
        float feather = clamp(fwidth(light), 0.025, 0.10);
        float mid = smoothstep(-0.08 - feather, -0.08 + feather, light);
        float high = smoothstep(0.56 - feather, 0.56 + feather, light);
        return vec3(mix(mix(0.29, 0.62, mid), 1.0, high));
      }
    `)
    .replace('#include <opaque_fragment>', `
      float edge = pow(1.0 - max(dot(normal, normalize(vViewPosition)), 0.0), 3.0);
      outgoingLight += vec3(0.42, 0.55, 0.92) * edge * 0.075;
      #include <opaque_fragment>
    `);
}

function contactTexture() {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) / size * 2 - 1, dy = (y + 0.5) / size * 2 - 1;
      const alpha = Math.max(0, 1 - dx * dx - dy * dy) ** 3;
      pixels.set([255, 255, 255, Math.round(255 * alpha)], 4 * (y * size + x));
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createWorld(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  const phone = matchMedia('(max-width: 700px), (pointer: coarse)');
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf2dbbd);
  scene.fog = new THREE.FogExp2(scene.background, 0.012);
  scene.add(new THREE.HemisphereLight(0xfaf1de, 0xb2a2d4, 1.25));
  const sun = new THREE.DirectionalLight(0xffe6c3, 2.55);
  sun.position.set(-6, 11, 9);
  scene.add(sun);

  const materials = new Map();
  const outlineMaterial = new THREE.MeshBasicMaterial({ color: 0x302637, side: THREE.BackSide });
  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const rock = new THREE.IcosahedronGeometry(1, 0);
  const cone = new THREE.ConeGeometry(1, 2, 6);
  const wingShape = new THREE.Shape().moveTo(0, 0).quadraticCurveTo(0.9, 1.6, 2, 1)
    .quadraticCurveTo(1.73, 0.76, 1.74, 0.14).quadraticCurveTo(1.35, 0.49, 1.02, -0.2)
    .quadraticCurveTo(0.63, 0.2, 0, 0);
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.06, bevelEnabled: false, curveSegments: 7 });

  function mesh(parent, geometry, color, x, y, z, sx, sy, sz, outlined = false) {
    if (!materials.has(color)) {
      const material = new THREE.MeshToonMaterial({ color });
      material.onBeforeCompile = paintToon;
      materials.set(color, material);
    }
    const piece = new THREE.Mesh(geometry, materials.get(color));
    piece.position.set(x, y, z);
    piece.scale.set(sx, sy, sz);
    if (outlined) {
      const rim = new THREE.Mesh(geometry, outlineMaterial);
      rim.scale.setScalar(1.045);
      piece.add(rim);
    }
    parent.add(piece);
    return piece;
  }
  const ball = (group, color, x, y, z, sx, sy, sz, outline) => mesh(group, sphere, color, x, y, z, sx, sy, sz, outline);
  const field = mesh(scene, new THREE.PlaneGeometry(165, 165), 0x83b081, 0, -0.06, 0, 1, 1, 1);
  field.rotation.x = -Math.PI / 2;
  const clearing = ball(scene, 0xb4ce8c, 0, -.075, 0, 8, .13, 6);
  clearing.rotation.y = .25;
  const contactGeometry = new THREE.PlaneGeometry(1, 1);
  contactGeometry.rotateX(-Math.PI / 2);
  const contactMaterial = new THREE.MeshBasicMaterial({
    color: 0x384052, map: contactTexture(), transparent: true, depthWrite: false, opacity: .38,
  });
  const petContact = new THREE.Mesh(contactGeometry, contactMaterial.clone());
  scene.add(petContact);
  const propContacts = new THREE.InstancedMesh(contactGeometry, contactMaterial, 54 + 42);
  const contact = new THREE.Object3D();
  let nextContact = 0;
  function groundProp(x, y, z, width, depth) {
    contact.position.set(x, y, z);
    contact.scale.set(width, 1, depth);
    contact.updateMatrix();
    propContacts.setMatrixAt(nextContact++, contact.matrix);
  }
  let seed = 87;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  const cloud = [], crowns = [];
  for (let i = 0; i < 54; i++) {
    const angle = random() * Math.PI * 2, radius = 11 + random() * 65;
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
    const scale = .7 + random() * 1.6;
    groundProp(x, -.05, z, 3.1 * scale, 2.55 * scale);
    mesh(scene, cone, 0x805865, x, .7 * scale, z, .25 * scale, .8 * scale, .25 * scale);
    const crown = mesh(scene, rock, i % 3 ? 0x458b77 : 0xc996b2, x, 2.2 * scale, z, 1.12 * scale, 1.7 * scale, 1.12 * scale, true);
    crowns.push(new THREE.Box3().setFromObject(crown));
  }
  for (let i = 0; i < 17; i++) {
    const a = i / 17 * Math.PI * 2;
    mesh(scene, cone, i % 2 ? 0x829db1 : 0x9c9fbb, 79 * Math.cos(a), 3, 79 * Math.sin(a), 11, 6 + random() * 12, 11);
    const puff = new THREE.Group();
    puff.position.set(Math.sin(a) * (24 + random() * 55), 14 + random() * 12, Math.cos(a) * 61);
    scene.add(puff);
    for (let j = 0; j < 3; j++) ball(puff, 0xfff4e7, j * 2, j % 2, 0, 2.2, 1.05, 1.34);
    cloud.push(puff);
  }
  for (let i = 0; i < 42; i++) {
    const a = random() * Math.PI * 2, r = 4.2 + random() * 4.4;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    const cx = x * Math.cos(.25) - z * Math.sin(.25), cz = x * Math.sin(.25) + z * Math.cos(.25);
    const surface = -.075 + .13 * Math.sqrt(Math.max(0, 1 - (cx / 8) ** 2 - (cz / 6) ** 2));
    groundProp(x, Math.max(-.05, surface + .018), z, .65, .52);
    ball(scene, 0x4c946e, x, .16, z, .04, .19, .04);
    mesh(scene, rock, i % 2 ? 0xffc08a : 0xddabeb, x, .39, z, .16, .13, .16);
  }
  scene.add(propContacts);

  function animal(id, color, accent) {
    const root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    scene.add(root);
    ball(body, color, 0, .83, -.16, .68, .67, .9, true);
    ball(body, accent, 0, .76, .35, .43, .43, .35, true);
    const head = new THREE.Group();
    head.position.set(0, 1.29, .57);
    body.add(head);
    ball(head, color, 0, .12, 0, .56, .53, .5, true);
    ball(head, 0x442d52, 0, -.12, .44, .25, .075, .10);
    const muzzle = ball(head, accent, 0, -.05, .47, .34, .16, .15, true);
    const wings = [];
    for (const side of [-1, 1]) {
      ball(head, 0x312442, side * .24, .18, .425, .108, .136, .07);
      ball(head, 0xffffff, side * .24 + .022, .225, .482, .033, .038, .019);
      ball(head, 0xffa8bd, side * .35, .01, .405, .106, .05, .042);
      ball(body, color, side * .39, .23, .45, .24, .23, .35, true);
      ball(body, color, side * .42, .27, -.56, .27, .24, .32, true);
      if (id === 'lilas') {
        mesh(head, cone, 0xffd58c, side * .27, .64, -.12, .145, .24, .14, true).rotation.z = -.18 * side;
        const wing = new THREE.Group();
        wing.position.set(side * .43, 1.03, -.44);
        wing.scale.x = side;
        mesh(wing, wingGeo, 0xc287e5, 0, 0, 0, 1, 1, 1, true);
        body.add(wing);
        wings.push(wing);
      } else {
        const ear = id === 'pingo' ? sphere : cone;
        mesh(head, ear, color, side * .29, .62, -.04, .19, .47, .18, true).rotation.z = -.24 * side;
        mesh(head, ear, accent, side * .30, .65, .07, .099, .31, .09).rotation.z = -.24 * side;
      }
    }
    ball(body, color, 0, .63, -1, .32, .28, id === 'pingo' ? .28 : .65, true).rotation.x = -.44;
    if (id !== 'pingo') mesh(body, rock, accent, 0, .83, -1.48, .23, .3, .25, true);
    return { root, body, head, muzzle, wings };
  }

  const pets = {
    lilas: animal('lilas', 0xb19aef, 0xe9bef4),
    pingo: animal('pingo', 0xf4b3cc, 0xffe2cf),
    lume: animal('lume', 0xec975d, 0xffe3bc),
  };
  const berry = new THREE.Group();
  ball(berry, 0xf75a7c, 0, 0, 0, .23, .25, .23, true);
  mesh(berry, rock, 0x5cba78, 0, .20, 0, .21, .10, .16);
  scene.add(berry);
  const orb = new THREE.Group();
  orb.add(new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ color: 0xffe29c })));
  orb.add(new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ color: 0xffcd64, transparent: true, opacity: .26, depthWrite: false })));
  orb.children[0].scale.setScalar(.24);
  orb.children[1].scale.setScalar(.43);
  scene.add(orb);
  const rider = new THREE.Group();
  ball(rider, 0x4d657c, 0, .32, 0, .32, .45, .24, true);
  ball(rider, 0xffcead, 0, .83, .03, .23, .24, .22, true);
  ball(rider, 0xf9cb78, 0, .97, -.01, .28, .12, .28, true);
  ball(rider, 0x8b629d, 0, .37, -.15, .34, .32, .12, true);
  pets.lilas.body.add(rider);
  rider.position.set(0, 1.16, -.28);

  const camera = new THREE.PerspectiveCamera(45, 1, .1, 220);
  const follow = new THREE.Vector3(5, 3.2, 8.5);
  let clearance = 0;
  const aim = new THREE.Vector3(), target = new THREE.Vector3(), desired = new THREE.Vector3();
  let width = 0, height = 0, frameMounted, stageWidth = 1;
  function frameScene(mounted) {
    if (!width || !height) return;
    const style = getComputedStyle(container.parentElement);
    const mode = mounted ? 'flight' : 'care';
    const x = Number(style.getPropertyValue(`--${mode}-focus-x`));
    const y = Number(style.getPropertyValue(`--${mode}-focus-y`));
    stageWidth = Number(style.getPropertyValue(`--${mode}-stage-width`));
    camera.setViewOffset(width, height, (.5 - x) * width, (.5 - y) * height, width, height);
  }
  function resize() {
    ({ clientWidth: width, clientHeight: height } = container);
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, phone.matches ? 1.25 : 1.5));
    renderer.setSize(width, height, false);
    frameScene(frameMounted);
  }
  new ResizeObserver(resize).observe(container);
  phone.addEventListener('change', resize);

  return ({ selected, stage, mounted, flight, action, time, dt }) => {
    if (mounted !== frameMounted) {
      frameMounted = mounted;
      frameScene(mounted);
    }
    for (const [id, pet] of Object.entries(pets)) pet.root.visible = id === selected;
    const { root, body, head, muzzle, wings } = pets[selected];
    const size = selected === 'lilas' ? [1, 1.3, 1.65][stage] : 1;
    root.scale.setScalar(size);
    const { kind, elapsed } = action ?? {};
    const eat = kind === 'feed', play = kind === 'play', rest = kind === 'rest';
    const progress = play ? Math.min(elapsed / 2.4, 1) : 0;
    const arc = Math.sin(progress * Math.PI * 2);
    const chase = play ? arc * Math.sin(progress * Math.PI) : 0;
    root.position.set(mounted ? flight.x : chase * 1.15, mounted ? flight.y : 0, mounted ? flight.z : 0);
    root.rotation.set(0, mounted ? flight.yaw : chase * .35, mounted ? flight.bank : 0);
    body.position.y = mounted ? (flight.y > .15 ? .12 + Math.sin(time * 5) * .11 : 0) :
      rest ? -.11 : play ? Math.abs(arc) * Math.sin(progress * Math.PI) * .66 : eat && elapsed > .65 ? Math.abs(Math.sin(elapsed * 21)) * .11 : Math.sin(time * 2) * .04;
    const heightAboveGround = Math.max(0, root.position.y + body.position.y * size);
    const spread = size * (1 + Math.min(heightAboveGround, 4) * .13);
    petContact.position.set(root.position.x, .063, root.position.z);
    petContact.rotation.y = root.rotation.y;
    petContact.scale.set(3.25 * spread, 1, 3.85 * spread);
    petContact.material.opacity = .53 * Math.exp(-.45 * heightAboveGround);
    head.rotation.x = rest ? .28 : eat && elapsed > .62 ? Math.sin(elapsed * 22) * .16 : play ? -.15 : 0;
    muzzle.position.y = eat && elapsed > .62 ? -.06 + Math.sin(elapsed * 22) * .065 : -.05;
    for (const [i, wing] of wings.entries()) {
      const flap = mounted && flight.y > .15 ? .22 + .59 * Math.sin(time * 8) : .73 + .09 * Math.sin(time * 3);
      wing.rotation.x = flap;
      wing.rotation.z = (i ? 1 : -1) * Math.sin(time * 4) * .09;
    }
    berry.visible = eat && elapsed < .77;
    if (berry.visible) {
      const t = Math.min(1, elapsed / .72);
      berry.position.set((2 - t * 2) * size, (1.1 + Math.sin(t * Math.PI) * 1.25 + t * .18) * size, (2.8 - t * 1.73) * size);
      berry.rotation.z = t * 7;
      berry.scale.setScalar(size * (1 - THREE.MathUtils.clamp((elapsed - .69) / .08, 0, 1)));
    }
    orb.visible = play;
    if (play) {
      orb.position.set(chase * 2.2 + .32, 1.45 * size + Math.abs(arc) * .74, 1.35 * size);
      orb.scale.setScalar((.86 + Math.sin(time * 13) * .14) * Math.min(1, 12 * (1 - progress)));
    }
    rider.visible = mounted;
    for (const puff of cloud) puff.position.x += dt * .28;
    const fov = mounted ? flightFov(flight.speed) : 43;
    if (mounted) {
      const s = Math.sin(flight.yaw), c = Math.cos(flight.yaw);
      desired.set(flight.x - s * 10, flight.y + 5.6, flight.z - c * 10);
      target.set(flight.x + s * 2.6, flight.y + 1.9, flight.z + c * 2.6);
    } else {
      desired.set(4.4, 3.35, 8.5);
      target.set(0, .92 * size, 0);
    }
    const halfSpan = (selected === 'lilas' ? 2.55 : .9) * size;
    const halfStage = desired.distanceTo(root.position) * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * camera.aspect * stageWidth;
    desired.sub(target).multiplyScalar(Math.max(1, halfSpan / halfStage)).add(target);
    follow.lerp(desired, 1 - Math.exp(-dt * (mounted ? 4.8 : 6)));
    const required = cameraClearance(follow, crowns);
    clearance = Math.max(required, smooth(clearance, required, 5, dt));
    camera.position.copy(follow);
    camera.position.y += clearance;
    aim.lerp(target, 1 - Math.exp(-dt * 6));
    camera.lookAt(aim);
    camera.rotateZ(mounted ? -flight.bank * .52 : 0);
    camera.fov = smooth(camera.fov, fov, 5, dt);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
}
