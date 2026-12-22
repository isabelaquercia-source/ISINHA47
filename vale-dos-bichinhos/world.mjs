import * as THREE from '../auralis/vendor/three.module.min.js';
import { smooth, flightFov, cameraClearance } from './core.mjs';

export function createWorld(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbde0d9);
  scene.fog = new THREE.FogExp2(0xbde0d9, 0.009);
  scene.add(new THREE.HemisphereLight(0xffefd4, 0xa79bcc, 2));
  const sun = new THREE.DirectionalLight(0xffe7bd, 2.2);
  sun.position.set(12, 20, -10);
  scene.add(sun);

  const bands = new THREE.DataTexture(new Uint8Array([85, 164, 255]), 3, 1, THREE.RedFormat);
  bands.needsUpdate = true;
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
    if (!materials.has(color)) materials.set(color, new THREE.MeshToonMaterial({ color, gradientMap: bands }));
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
  let seed = 87;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  const cloud = [], crowns = [];
  for (let i = 0; i < 54; i++) {
    const angle = random() * Math.PI * 2, radius = 11 + random() * 65;
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
    const scale = .7 + random() * 1.6;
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
    ball(scene, 0x4c946e, x, .16, z, .04, .19, .04);
    mesh(scene, rock, i % 2 ? 0xffc08a : 0xddabeb, x, .39, z, .16, .13, .16);
  }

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
  const portrait = matchMedia('(max-width: 680px)');
  new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }).observe(container);

  return ({ selected, stage, mounted, flight, action, time, dt }) => {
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
    if (mounted) {
      const s = Math.sin(flight.yaw), c = Math.cos(flight.yaw);
      desired.set(flight.x - s * 10, flight.y + 5.6, flight.z - c * 10);
      target.set(flight.x + s * 2.6, flight.y + 1.9, flight.z + c * 2.6);
    } else {
      desired.set(portrait.matches ? 3.8 : 5.3, portrait.matches ? 3.25 : 3.7, 8.5);
      target.set(portrait.matches ? 0 : -2.25, portrait.matches ? -.45 : 1.12, 0);
    }
    follow.lerp(desired, 1 - Math.exp(-dt * (mounted ? 4.8 : 6)));
    const required = cameraClearance(follow, crowns);
    clearance = Math.max(required, smooth(clearance, required, 5, dt));
    camera.position.copy(follow);
    camera.position.y += clearance;
    aim.lerp(target, 1 - Math.exp(-dt * 6));
    camera.lookAt(aim);
    camera.rotateZ(mounted ? -flight.bank * .52 : 0);
    camera.fov = smooth(camera.fov, mounted ? flightFov(flight.speed) : 43, 5, dt);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
}
