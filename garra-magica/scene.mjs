import * as T from 'three';
import { BEARS, CHUTE, GRAB_RADIUS, target } from './core.mjs';

const sphere = new T.SphereGeometry(1, 24, 16);
const cube = new T.BoxGeometry();
const cylinder = new T.CylinderGeometry(1, 1, 1, 24);
const cone = new T.ConeGeometry(1, 1, 28);
const flat = (color) => new T.MeshBasicMaterial({ color });
const matte = (color, extra) => new T.MeshStandardMaterial({ color, roughness: .76, ...extra });
const mix = (a, b, amount) => new T.Color(a).lerp(new T.Color(b), amount);

function mesh(parent, geo, mat, x, y, z, sx = 1, sy = sx, sz = sx) {
  const o = new T.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  parent.add(o);
  return o;
}

function line(parent, mat, points, radius = .009) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  return mesh(parent, new T.TubeGeometry(curve, 12, radius, 6), mat, 0, 0, 0);
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

function fabricTexture() {
  const t = canvasTexture(128, 128, c => {
    const d = c.createImageData(128, 128);
    let seed = 389;
    for (let i = 0; i < d.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const n = 205 + (seed >>> 27);
      d.data[i] = d.data[i + 1] = d.data[i + 2] = n;
      d.data[i + 3] = 255;
    }
    c.putImageData(d, 0, 0);
  });
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(3, 2);
  return t;
}

function makeBear(parent, design, fabric) {
  const toy = new T.Group();
  parent.add(toy);
  const plush = (color) => matte(color, { map: fabric, bumpMap: fabric, bumpScale: .018 });
  const coat = plush(design.color);
  const patch = plush(design.light);
  const ear = plush(mix(design.color, '#f9a8ce', .48));
  const ribbon = matte(design.accent);
  const thread = matte(mix(design.color, '#46354e', .43));
  const eyes = matte('#211b31', { roughness: .28 });
  const shine = flat('#fff5ff');
  const rosy = plush(mix(design.color, '#fc719c', .46));
  const dot = (mat, ...bounds) => mesh(toy, sphere, mat, ...bounds);
  dot(coat, 0, .38, 0, .333, .356, .258);
  dot(patch, 0, .354, .188, .215, .236, .082);
  dot(coat, 0, .808, .048, .314, .264, .264);
  for (const side of [-1, 1]) {
    dot(coat, side * .239, 1.007, .026, .126, .126, .088);
    dot(ear, side * .241, 1.014, .090, .075, .075, .032);
    dot(coat, side * .294, .417, .002, .116, .200, .119).rotation.z = side * .34;
    dot(coat, side * .195, .145, .117, .15, .128, .162);
    dot(patch, side * .196, .129, .245, .092, .086, .046);
    for (const n of [-1, 0, 1]) {
      dot(ear, side * .196 + n * .039, .158 - Math.abs(n) * .014, .281, .014, .016, .007);
    }
    dot(rosy, side * .188, .757, .252, .052, .025, .014).rotation.z = side * .11;
    dot(eyes, side * .105, .835, .288, .033, .042, .018);
    dot(shine, side * .105 - .010, .851, .303, .009, .010, .006);
    dot(shine, side * .105 + .011, .821, .303, .0038);
  }
  dot(patch, 0, .749, .281, .127, .088, .064);
  dot(eyes, 0, .781, .338, .038, .022, .019);
  line(toy, eyes, [[0, .769, .351], [0, .739, .345], [-.027, .724, .343], [-.05, .734, .339]], .0055);
  line(toy, eyes, [[0, .742, .346], [.026, .725, .344], [.049, .734, .34]], .0055);
  for (let a = 0; a < 6; a++) {
    const y = .25 + a * .026;
    line(toy, thread, [[.145, y, .252], [.16, y + .008, .245]], .0028);
  }
  if (design.outfit === 'bow') {
    for (const side of [-1, 1]) {
      dot(ribbon, side * .073, .596, .257, .087, .047, .034).rotation.z = side * .28;
    }
    dot(ribbon, 0, .591, .285, .035, .038, .025);
  } else if (design.outfit === 'scarf') {
    dot(ribbon, 0, .596, .068, .246, .061, .221);
    const tail = dot(ribbon, .133, .479, .236, .075, .112, .023);
    tail.rotation.z = .27;
    const trim = matte(mix(design.accent, '#ffffff', .42));
    line(toy, trim, [[.092, .411, .259], [.13, .401, .259], [.175, .408, .257]], .008);
  } else {
    const hat = new T.Group();
    toy.add(hat);
    hat.position.set(.048, 1.002, .038);
    hat.rotation.z = -.2;
    mesh(hat, cylinder, ribbon, 0, 0, 0, .147, .036, .147);
    mesh(hat, cone, ribbon, 0, .105, 0, .121, .23, .121);
    const yellow = matte('#ffe391');
    mesh(hat, sphere, yellow, 0, .228, 0, .032);
    for (const [x, y, z] of [[-.040, .047, .087], [.04, .026, .096], [.021, .107, .059], [-.048, .119, .033]]) {
      mesh(hat, sphere, yellow, x, y, z, .014);
    }
  }
  return toy;
}

function signTexture() {
  return canvasTexture(1024, 244, c => {
    const g = c.createLinearGradient(0, 0, 1024, 244);
    g.addColorStop(0, '#152550'); g.addColorStop(.5, '#304783'); g.addColorStop(1, '#192341');
    c.fillStyle = g; c.fillRect(0, 0, 1024, 244);
    c.textAlign = 'center';
    c.fillStyle = '#f5f7ff'; c.font = '900 117px system-ui';
    c.fillText('GARRA MÁGICA', 512, 132);
    c.fillStyle = '#9deeff'; c.font = '700 30px monospace';
    c.fillText('C L U B E   D O S   U R S I N H O S', 512, 187);
    for (const [x, y] of [[44, 64], [965, 67], [49, 188], [968, 182], [207, 37], [803, 213]]) {
      c.beginPath();
      c.arc(x, y, 4, 0, Math.PI * 2);
      c.fill();
    }
  });
}

export function createScene(el) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  el.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Vitrine com nove ursinhos e uma garra mecânica');
  renderer.domElement.setAttribute('role', 'img');
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, .1, 50);
  const cabinetCenter = new T.Vector3(0, 2.36, 0);
  const cameraBack = new T.Vector3();
  const cameraRight = new T.Vector3();
  const cameraUp = new T.Vector3();
  const corners = [-2.22, 2.22].flatMap(x => [-.70, 5.43].flatMap(y =>
    [-1.55, 1.55].map(z => new T.Vector3(x, y, z).sub(cabinetCenter))));
  const field = Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * .91;
  let orbit = 0;
  let nextOrbit = 0;
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = el;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }).observe(el);
  scene.add(new T.HemisphereLight('#eaf6ff', '#7a679c', 2.0));
  const key = new T.DirectionalLight('#fff1e6', 2.55);
  key.position.set(2, 6, 6);
  scene.add(key);
  const rim = new T.DirectionalLight('#7ddcff', 1.7);
  rim.position.set(-4, 4, -3);
  scene.add(rim);

  const navy = matte('#142c5a', { metalness: .3 });
  const blue = matte('#243f79', { metalness: .3 });
  const cyan = flat('#72defe');
  const dimCyan = matte('#4daabd', { metalness: .3 });
  const interior = matte('#162345');
  const dark = matte('#0b1426');
  const steel = matte('#a1cbdc', { metalness: .5, roughness: .3 });
  const glass = new T.MeshBasicMaterial({ color: '#7fcfff', transparent: true, opacity: .055, depthWrite: false, side: T.DoubleSide });
  const box = (mat, ...shape) => mesh(scene, cube, mat, ...shape);
  box(navy, 0, -.40, 0, 4.2, .76, 3.03);
  box(blue, 0, -.61, 0, 4.28, .16, 3.1);
  box(cyan, 0, -.13, 1.509, 4.26, .032, .023);
  box(interior, 0, -.04, 0, 4.13, .08, 2.87);
  box(interior, 0, 2.35, -1.42, 4.10, 4.72, .12);
  box(navy, 0, 4.69, 0, 4.22, .34, 3.02);
  for (const s of [-1, 1]) {
    box(glass, s * 2.02, 2.28, 0, .012, 4.52, 2.8);
    box(cyan, s * 1.94, 4.49, 0, .055, .06, 2.65);
    box(dimCyan, s * 1.92, .025, 0, .026, .05, 2.71);
    for (const z of [-1.42, 1.42]) {
      box(navy, s * 2.02, 2.33, z, .15, 4.74, .16);
      if (z > 0) box(cyan, s * 2.02, 2.33, z + .087, .027, 4.54, .016);
    }
  }
  box(glass, 0, 2.28, 1.412, 3.87, 4.54, .006).renderOrder = 4;
  const glint = new T.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: .10, depthWrite: false });
  for (const [x, y, len] of [[-1.62, 3.5, .8], [-1.48, 3.62, .49], [1.63, 1.19, .54]]) {
    const streak = box(glint, x, y, 1.428, .028, len, .004);
    streak.rotation.z = -.29;
    streak.renderOrder = 5;
  }
  box(navy, 0, 4.92, 1.32, 4.42, 1.0, .23);
  box(cyan, 0, 4.96, 1.457, 4.14, .87, .064);
  const marquee = new T.MeshBasicMaterial({ map: signTexture() });
  box(marquee, 0, 4.96, 1.50, 4.03, .77, .025);
  const lights = [];
  for (let i = 0; i < 18; i++) {
    const lamp = mesh(scene, sphere, flat('#bceaff'), -1.95 + i * .229, 4.48, 1.435, .024);
    lights.push(lamp);
  }
  for (const a of [-1, 1]) {
    box(steel, a * 1.84, 4.53, 0, .045, .06, 2.63);
  }
  const rail = box(steel, 0, 4.51, 0, 3.68, .058, .081);
  const cable = box(steel, 0, 4.51, 0, .028, 1, .028);
  const claw = new T.Group();
  scene.add(claw);
  mesh(claw, cylinder, blue, 0, .015, 0, .185, .173, .185);
  mesh(claw, cylinder, dimCyan, 0, -.019, 0, .193, .094, .193);
  mesh(claw, cylinder, steel, 0, -.121, 0, .071, .149, .071);
  const fingers = [];
  for (let i = 0; i < 3; i++) {
    const angled = new T.Group();
    const finger = new T.Group();
    angled.rotation.y = i * Math.PI * 2 / 3;
    claw.add(angled);
    angled.add(finger);
    finger.position.set(.091, -.116, 0);
    line(finger, steel, [[0, 0, 0], [.12, -.12, 0], [.13, -.24, 0], [.08, -.31, 0]], .031);
    mesh(finger, sphere, cyan, .004, -.02, 0, .039);
    fingers.push(finger);
  }

  const { x: chuteX, z: chuteZ, halfWidth } = CHUTE;
  const chuteWidth = halfWidth * 2 + .05;
  box(dark, chuteX, .008, chuteZ, chuteWidth, .023, chuteWidth);
  for (const s of [-1, 1]) {
    box(dimCyan, chuteX + s * halfWidth, .22, chuteZ, .05, .44, chuteWidth);
    box(dimCyan, chuteX, .22, chuteZ + s * halfWidth, chuteWidth, .44, .05);
    box(cyan, chuteX + s * halfWidth, .443, chuteZ, .052, .021, chuteWidth);
    box(cyan, chuteX, .443, chuteZ + s * halfWidth, chuteWidth, .021, .052);
  }
  const label = canvasTexture(256, 109, c => {
    c.fillStyle = '#143052'; c.fillRect(0, 0, 256, 109);
    c.textAlign = 'center'; c.fillStyle = '#c7faff';
    c.font = 'bold 31px system-ui'; c.fillText('PRÊMIOS', 128, 62);
  });
  box(new T.MeshBasicMaterial({ map: label }), chuteX, .22, chuteZ + halfWidth + .028, .55, .23, .006);
  const guideShape = new T.RingGeometry(GRAB_RADIUS - .027, GRAB_RADIUS, 64);
  const guide = mesh(scene, guideShape, flat('#7cecff'), 0, .018, 0);
  guide.rotation.x = -Math.PI / 2;
  const halo = mesh(scene, guideShape,
    new T.MeshBasicMaterial({ color: '#7cecff', transparent: true, opacity: .31, depthTest: false, depthWrite: false }), 0, .018, 0);
  halo.rotation.x = -Math.PI / 2;
  halo.renderOrder = 6;

  const fabric = fabricTexture();
  const toys = BEARS.map((bear, i) => {
    const toy = makeBear(scene, bear, fabric);
    toy.rotation.y = [-.09, .1, -.13, .14, -.09, .22, .03, -.14, -.18][i];
    return toy;
  });
  const shadows = BEARS.map(b => {
    const shadowMat = new T.MeshBasicMaterial({ color: '#0e1229', transparent: true, opacity: .34, depthWrite: false });
    const dot = mesh(scene, new T.CircleGeometry(.32, 32), shadowMat, b.x, .009, b.z, 1, .8, 1);
    dot.rotation.x = -Math.PI / 2;
    return dot;
  });
  const confetti = Array.from({ length: 32 }, (_, i) => {
    const p = box(flat(['#80efff', '#ffffff', '#ecabf6', '#7d9eff'][i % 4]), 0, 0, 0, .039, .065, .016);
    p.visible = false;
    return p;
  });
  let confettiAt = -1e4;

  function render(game, sec) {
    orbit += (nextOrbit - orbit) * .075;
    const elevation = .235;
    cameraBack.set(Math.sin(orbit) * Math.cos(elevation), Math.sin(elevation), Math.cos(orbit) * Math.cos(elevation));
    cameraRight.set(Math.cos(orbit), 0, -Math.sin(orbit));
    cameraUp.crossVectors(cameraBack, cameraRight);
    const distance = Math.max(...corners.map(point => point.dot(cameraBack) + Math.max(
      Math.abs(point.dot(cameraRight)) / (field * camera.aspect),
      Math.abs(point.dot(cameraUp)) / field,
    )));
    camera.position.copy(cameraBack).multiplyScalar(distance).add(cabinetCenter);
    camera.lookAt(cabinetCenter);
    const { x, y, z, phase, held } = game;
    rail.position.z = z;
    claw.position.set(x, y, z);
    cable.position.set(x, (y + 4.53) / 2, z);
    cable.scale.y = Math.max(.03, 4.53 - y);
    for (const f of fingers) f.rotation.z = .18 - game.grip * .9;
    const aligned = target(game);
    guide.position.set(x, .018, z);
    halo.position.copy(guide.position);
    guide.visible = halo.visible = phase === 'aim';
    guide.material.color.set(aligned ? '#77eeff' : '#6d82af');
    halo.material.color.copy(guide.material.color);
    halo.material.opacity = aligned ? .45 : .32;
    for (const bear of game.bears) {
      const { index } = bear;
      const toy = toys[index];
      const shadow = shadows[index];
      toy.visible = shadow.visible = !bear.binned;
      if (bear.binned) continue;
      const bob = .04 + .027 * Math.sin(sec * 2.3 + index * 2);
      toy.position.set(bear.x, bear.y + bob, bear.z);
      toy.rotation.z = Math.sin(sec * 2.1 + index) * (held === bear ? .056 : .041);
      const rise = Math.max(0, bear.y);
      shadow.position.set(bear.x, .009, bear.z);
      shadow.material.opacity = .34 * Math.max(0, 1 - rise / 2);
      shadow.scale.set(1 + rise * .12, .8 + rise * .12, 1);
      shadow.visible &&= phase !== 'release' || held !== bear;
    }
    lights.forEach((lamp, i) => lamp.material.color.setHSL(.53, .88, .71 + Math.sin(sec * 2.1 - i * .52) * .20));
    const e = sec - confettiAt;
    confetti.forEach((p, i) => {
      p.visible = e >= 0 && e < 1.12;
      if (!p.visible) return;
      const angle = i * 2.399;
      p.position.set(chuteX + Math.cos(angle) * e * (.58 + i % 5 * .12),
        .46 + e * (2.7 + i % 7 * .21) - 2.8 * e * e,
        chuteZ + Math.sin(angle) * e * .74);
      p.rotation.set(e * 7 + i, e * 3, i + e * 5);
    });
    renderer.render(scene, camera);
  }
  return { render, orbit: () => { nextOrbit = nextOrbit ? 0 : .32; }, celebrate: sec => { confettiAt = sec; } };
}
