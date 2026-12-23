/* Paths do atlas. A unidade é o milésimo da estatura: y = 0 no vértex,
   y = 1000 na sola, x = 0 na linha média, x positivo no lado anatômico
   esquerdo (direita de quem olha a vista anterior). */

export const KAPPA = 0.5522847498307936;

export const round = (n, d = 2) => {
  const f = 10 ** d;
  return Math.round((n + Number.EPSILON) * f) / f;
};

export const pt = (x, y) => [round(x), round(y)];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const mul = (a, s) => [a[0] * s, a[1] * s];
export const lerp = (a, b, t) => add(a, mul(sub(b, a), t));
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const vlen = a => Math.hypot(a[0], a[1]);

export function norm(a) {
  const l = vlen(a) || 1;
  return [a[0] / l, a[1] / l];
}

export function perp(a) {
  return [-a[1], a[0]];
}

export function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

export function smoothstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

/* ——— comandos ——— */

export function cmdsToD(cmds) {
  return cmds.map(c => {
    if (c.t === "Z") return "Z";
    if (c.t === "M" || c.t === "L") return `${c.t} ${c.p[0]} ${c.p[1]}`;
    if (c.t === "Q") return `Q ${c.c[0]} ${c.c[1]} ${c.p[0]} ${c.p[1]}`;
    if (c.t === "C") return `C ${c.c1[0]} ${c.c1[1]} ${c.c2[0]} ${c.c2[1]} ${c.p[0]} ${c.p[1]}`;
    throw new Error(`comando ${c.t}`);
  }).join(" ");
}

const NUM = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi;

export function parseD(d) {
  const cmds = [];
  const re = /([MLQCZ])([^MLQCZ]*)/gi;
  let m;
  while ((m = re.exec(d))) {
    const t = m[1].toUpperCase();
    const nums = (m[2].match(NUM) || []).map(Number);
    if (t === "Z") cmds.push({ t: "Z" });
    else if (t === "M" || t === "L") cmds.push({ t, p: pt(nums[0], nums[1]) });
    else if (t === "Q") cmds.push({ t, c: pt(nums[0], nums[1]), p: pt(nums[2], nums[3]) });
    else if (t === "C") cmds.push({ t, c1: pt(nums[0], nums[1]), c2: pt(nums[2], nums[3]), p: pt(nums[4], nums[5]) });
  }
  return cmds;
}

export function mirrorX(cmds) {
  const f = p => pt(-p[0], p[1]);
  return cmds.map(c => {
    if (c.t === "Z") return { t: "Z" };
    if (c.t === "M" || c.t === "L") return { t: c.t, p: f(c.p) };
    if (c.t === "Q") return { t: "Q", c: f(c.c), p: f(c.p) };
    return { t: "C", c1: f(c.c1), c2: f(c.c2), p: f(c.p) };
  });
}

export function translateCmds(cmds, by) {
  const f = p => pt(p[0] + by[0], p[1] + by[1]);
  return cmds.map(c => {
    if (c.t === "Z") return { t: "Z" };
    if (c.t === "M" || c.t === "L") return { t: c.t, p: f(c.p) };
    if (c.t === "Q") return { t: "Q", c: f(c.c), p: f(c.p) };
    return { t: "C", c1: f(c.c1), c2: f(c.c2), p: f(c.p) };
  });
}

export function scaleCmds(cmds, s, origin = [0, 0]) {
  const f = p => pt(origin[0] + (p[0] - origin[0]) * s, origin[1] + (p[1] - origin[1]) * s);
  return cmds.map(c => {
    if (c.t === "Z") return { t: "Z" };
    if (c.t === "M" || c.t === "L") return { t: c.t, p: f(c.p) };
    if (c.t === "Q") return { t: "Q", c: f(c.c), p: f(c.p) };
    return { t: "C", c1: f(c.c1), c2: f(c.c2), p: f(c.p) };
  });
}

/* Rotação em graus, sentido horário na tela (y para baixo) em torno de um ponto. */
export function rotateCmds(cmds, deg, origin) {
  const r = deg * Math.PI / 180;
  const co = Math.cos(r);
  const si = Math.sin(r);
  const f = p => {
    const x = p[0] - origin[0];
    const y = p[1] - origin[1];
    return pt(origin[0] + x * co - y * si, origin[1] + x * si + y * co);
  };
  return cmds.map(c => {
    if (c.t === "Z") return { t: "Z" };
    if (c.t === "M" || c.t === "L") return { t: c.t, p: f(c.p) };
    if (c.t === "Q") return { t: "Q", c: f(c.c), p: f(c.p) };
    return { t: "C", c1: f(c.c1), c2: f(c.c2), p: f(c.p) };
  });
}

export function endPoint(cmds) {
  for (let i = cmds.length - 1; i >= 0; i--) if (cmds[i].p) return cmds[i].p;
  return [0, 0];
}

export function startPoint(cmds) {
  const m = cmds.find(c => c.t === "M");
  return m ? m.p : [0, 0];
}

/* ——— avaliação ——— */

export function cubicAt(p0, c1, c2, p1, t) {
  const u = 1 - t;
  return add(
    add(mul(p0, u * u * u), mul(c1, 3 * u * u * t)),
    add(mul(c2, 3 * u * t * t), mul(p1, t * t * t)),
  );
}

export function quadAt(p0, c, p1, t) {
  const u = 1 - t;
  return add(add(mul(p0, u * u), mul(c, 2 * u * t)), mul(p1, t * t));
}

export function cubicMidErrorToCircle(r = 100) {
  const k = KAPPA;
  const p0 = [r, 0];
  const c1 = [r, r * k];
  const c2 = [r * k, r];
  const p1 = [0, r];
  const mid = cubicAt(p0, c1, c2, p1, 0.5);
  const ideal = r / Math.SQRT2;
  return Math.abs(mid[0] - ideal);
}

/* Q que passa nos mesmos extremos e no mesmo meio da cúbica. O erro é a
   maior distância, amostrada, entre as duas curvas. */
export function cubicToQuad(p0, c1, c2, p1) {
  const mid = cubicAt(p0, c1, c2, p1, 0.5);
  const c = sub(mul(mid, 2), mul(add(p0, p1), 0.5));
  let erro = 0;
  for (let i = 1; i < 16; i++) {
    const t = i / 16;
    erro = Math.max(erro, dist(cubicAt(p0, c1, c2, p1, t), quadAt(p0, c, p1, t)));
  }
  return { c: pt(c[0], c[1]), p: pt(p1[0], p1[1]), erro: round(erro, 3) };
}

export function withQuads(cmds) {
  const out = [];
  let prev = [0, 0];
  let erro = 0;
  for (const c of cmds) {
    if (c.t === "C") {
      const q = cubicToQuad(prev, c.c1, c.c2, c.p);
      erro = Math.max(erro, q.erro);
      out.push({ t: "Q", c: q.c, p: q.p });
      prev = c.p;
    } else {
      out.push(c);
      if (c.p) prev = c.p;
    }
  }
  return { cmds: out, erro: round(erro, 3) };
}

export function samples(cmds, steps = 8) {
  const pts = [];
  let prev = [0, 0];
  let start = [0, 0];
  for (const c of cmds) {
    if (c.t === "M") {
      prev = c.p;
      start = c.p;
      pts.push(c.p);
    } else if (c.t === "L") {
      for (let i = 1; i <= steps; i++) pts.push(lerp(prev, c.p, i / steps).map(n => round(n, 3)));
      prev = c.p;
    } else if (c.t === "Q") {
      for (let i = 1; i <= steps; i++) pts.push(pt(...quadAt(prev, c.c, c.p, i / steps)));
      prev = c.p;
    } else if (c.t === "C") {
      for (let i = 1; i <= steps; i++) pts.push(pt(...cubicAt(prev, c.c1, c.c2, c.p, i / steps)));
      prev = c.p;
    } else if (c.t === "Z") {
      prev = start;
    }
  }
  return pts;
}

export function bounds(cmds) {
  const pts = samples(cmds, 6);
  if (!pts.length) return { x: 0, y: 0, w: 0, h: 0, cx: 0, cy: 0 };
  const xs = pts.map(p => p[0]);
  const ys = pts.map(p => p[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...ys);
  return {
    x: round(minX), y: round(minY),
    w: round(maxX - minX), h: round(maxY - minY),
    cx: round((minX + maxX) / 2), cy: round((minY + maxY) / 2),
  };
}

export function pathLength(cmds) {
  const pts = samples(cmds, 6);
  let n = 0;
  for (let i = 1; i < pts.length; i++) n += dist(pts[i - 1], pts[i]);
  return round(n, 1);
}

export function nearestOnPath(point, cmds) {
  const pts = samples(cmds, 10);
  let best = Infinity;
  let at = pts[0] || [0, 0];
  for (const p of pts) {
    const d = dist(point, p);
    if (d < best) {
      best = d;
      at = p;
    }
  }
  return { d: best, p: at };
}

/* ——— construção ——— */

export function smoothClosed(points, tension = 1 / 6) {
  const n = points.length;
  if (n < 2) return [];
  const cmds = [{ t: "M", p: pt(points[0][0], points[0][1]) }];
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const tight = p1.corner || p2.corner ? tension * 0.15 : tension;
    cmds.push({
      t: "C",
      c1: pt(p1[0] + (p2[0] - p0[0]) * tight, p1[1] + (p2[1] - p0[1]) * tight),
      c2: pt(p2[0] - (p3[0] - p1[0]) * tight, p2[1] - (p3[1] - p1[1]) * tight),
      p: pt(p2[0], p2[1]),
    });
  }
  cmds.push({ t: "Z" });
  return cmds;
}

export function smoothOpen(points, tension = 1 / 6) {
  if (points.length < 2) return points.length ? [{ t: "M", p: pt(...points[0]) }] : [];
  const cmds = [{ t: "M", p: pt(points[0][0], points[0][1]) }];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    cmds.push({
      t: "C",
      c1: pt(p1[0] + (p2[0] - p0[0]) * tension, p1[1] + (p2[1] - p0[1]) * tension),
      c2: pt(p2[0] - (p3[0] - p1[0]) * tension, p2[1] - (p3[1] - p1[1]) * tension),
      p: pt(p2[0], p2[1]),
    });
  }
  return cmds;
}

/* Arco em cúbicas de no máximo 90°. 0° aponta para +x; os ângulos seguem
   a convenção matemática. A tangente de (cos θ, sin θ) é (−sin θ, cos θ)
   e o controle mede (4/3)·tan(Δθ/4)·raio. */
export function arcCubic(cx, cy, r, a0, a1) {
  const cmds = [];
  const sweep = Math.abs(a1 - a0);
  const parts = Math.max(1, Math.ceil(sweep / (Math.PI / 2) - 1e-9));
  const step = (a1 - a0) / parts;
  for (let i = 0; i < parts; i++) {
    const aStart = a0 + step * i;
    const aEnd = aStart + step;
    const p0 = [cx + r * Math.cos(aStart), cy + r * Math.sin(aStart)];
    const p1 = [cx + r * Math.cos(aEnd), cy + r * Math.sin(aEnd)];
    const t1 = [-Math.sin(aStart), Math.cos(aStart)];
    const t2 = [-Math.sin(aEnd), Math.cos(aEnd)];
    const h = (4 / 3) * Math.tan((aEnd - aStart) / 4) * r;
    if (i === 0) cmds.push({ t: "M", p: pt(p0[0], p0[1]) });
    cmds.push({
      t: "C",
      c1: pt(p0[0] + t1[0] * h, p0[1] + t1[1] * h),
      c2: pt(p1[0] - t2[0] * h, p1[1] - t2[1] * h),
      p: pt(p1[0], p1[1]),
    });
  }
  return cmds;
}

export function circle(cx, cy, r) {
  const k = r * KAPPA;
  return [
    { t: "M", p: pt(cx + r, cy) },
    { t: "C", c1: pt(cx + r, cy + k), c2: pt(cx + k, cy + r), p: pt(cx, cy + r) },
    { t: "C", c1: pt(cx - k, cy + r), c2: pt(cx - r, cy + k), p: pt(cx - r, cy) },
    { t: "C", c1: pt(cx - r, cy - k), c2: pt(cx - k, cy - r), p: pt(cx, cy - r) },
    { t: "C", c1: pt(cx + k, cy - r), c2: pt(cx + r, cy - k), p: pt(cx + r, cy) },
    { t: "Z" },
  ];
}

export function ellipse(cx, cy, rx, ry) {
  const kx = rx * KAPPA;
  const ky = ry * KAPPA;
  return [
    { t: "M", p: pt(cx + rx, cy) },
    { t: "C", c1: pt(cx + rx, cy + ky), c2: pt(cx + kx, cy + ry), p: pt(cx, cy + ry) },
    { t: "C", c1: pt(cx - kx, cy + ry), c2: pt(cx - rx, cy + ky), p: pt(cx - rx, cy) },
    { t: "C", c1: pt(cx - rx, cy - ky), c2: pt(cx - kx, cy - ry), p: pt(cx, cy - ry) },
    { t: "C", c1: pt(cx + kx, cy - ry), c2: pt(cx + rx, cy - ky), p: pt(cx + rx, cy) },
    { t: "Z" },
  ];
}

export function roundRect(x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  const k = rr * KAPPA;
  return [
    { t: "M", p: pt(x + rr, y) },
    { t: "L", p: pt(x + w - rr, y) },
    { t: "C", c1: pt(x + w - rr + k, y), c2: pt(x + w, y + rr - k), p: pt(x + w, y + rr) },
    { t: "L", p: pt(x + w, y + h - rr) },
    { t: "C", c1: pt(x + w, y + h - rr + k), c2: pt(x + w - rr + k, y + h), p: pt(x + w - rr, y + h) },
    { t: "L", p: pt(x + rr, y + h) },
    { t: "C", c1: pt(x + rr - k, y + h), c2: pt(x, y + h - rr + k), p: pt(x, y + h - rr) },
    { t: "L", p: pt(x, y + rr) },
    { t: "C", c1: pt(x, y + rr - k), c2: pt(x + rr - k, y), p: pt(x + rr, y) },
    { t: "Z" },
  ];
}

function centerSamples(stations, samples = 8) {
  const pts = [];
  for (let i = 0; i < stations.length - 1; i++) {
    const a = stations[i];
    const b = stations[i + 1];
    const n = i === stations.length - 2 ? samples : samples - 1;
    for (let s = 0; s < n; s++) {
      const t = s / samples;
      const p = lerp(a.p, b.p, t);
      const r = a.r + (b.r - a.r) * t;
      const bow = (a.bow || 0) * (1 - t) + (b.bow || 0) * t;
      pts.push({ p, r, bow });
    }
  }
  const last = stations[stations.length - 1];
  pts.push({ p: last.p, r: last.r, bow: last.bow || 0 });
  return pts;
}

/* Fita fechada em torno de uma linha de estações. `bow` desloca o meio
   na normal esquerda (CCW da tangente). As pontas fecham em semicírculo
   de cúbicas — é o que faz cabeça de fêmur e maléolo redondos. */
export function ribbon(stations, { tension = 0.16, cap = true, resample = true } = {}) {
  if (stations.length < 2) return [];
  const raw = resample
    ? centerSamples(stations, 6)
    : stations.map(s => ({ p: s.p, r: s.r, bow: s.bow || 0 }));
  const tangents = raw.map((s, i) => {
    const prev = raw[Math.max(0, i - 1)].p;
    const next = raw[Math.min(raw.length - 1, i + 1)].p;
    return norm(sub(next, prev));
  });
  const left = [];
  const right = [];
  raw.forEach((s, i) => {
    const n = perp(tangents[i]);
    const bowed = add(s.p, mul(n, s.bow));
    left.push(add(bowed, mul(n, s.r)));
    right.push(add(bowed, mul(n, -s.r)));
  });
  const outline = [...left];
  if (cap) {
    const endN = tangents[tangents.length - 1];
    const endC = raw[raw.length - 1];
    const tip = add(add(endC.p, mul(perp(endN), endC.bow)), mul(endN, endC.r));
    outline.push(tip);
  }
  outline.push(...right.reverse());
  if (cap) {
    const endN = tangents[0];
    const endC = raw[0];
    const tip = add(add(endC.p, mul(perp(endN), endC.bow)), mul(endN, -endC.r));
    outline.push(tip);
  }
  return smoothClosed(outline, tension);
}

export function quadPoint(p0, c, p1, t) {
  return quadAt(p0, c, p1, t);
}

/* Músculo: parábola Q da origem à inserção, com ventre deslocado por `bend`.
   A largura vale w0 no tendão de origem, w1 no ventre e w2 na inserção. */
export function muscle(origin, insertion, { w0 = 4, w1 = 14, w2 = 4, bend = [0, 0], controle = null, samples = 5 } = {}) {
  const mid = controle || add(lerp(origin, insertion, 0.55), bend);
  const centers = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const base = w0 + (w2 - w0) * t;
    const belly = Math.sin(Math.PI * t);
    centers.push({
      p: quadAt(origin, mid, insertion, t),
      r: Math.max(0.8, base + (w1 - (w0 + w2) / 2) * belly),
      bow: 0,
    });
  }
  const cmds = ribbon(centers.map(s => ({ p: s.p, r: s.r })), { tension: 0.2, cap: true, resample: false });
  return { cmds, controle: pt(mid[0], mid[1]), linha: [
    { t: "M", p: pt(origin[0], origin[1]) },
    { t: "Q", c: pt(mid[0], mid[1]), p: pt(insertion[0], insertion[1]) },
  ] };
}

export function symmetricLoop(half, tension = 0.16) {
  const mid = half.slice(1, -1).reverse().map(p => {
    const q = [-p[0], p[1]];
    if (p.corner) q.corner = true;
    return q;
  });
  return smoothClosed([...half, ...mid], tension);
}

/* ——— ângulo Q ——— */

/* Ângulo, em graus, entre a reta EIAS→centro da patela e a reta
   centro da patela→tuberosidade da tíbia. 0 seria um mecanismo
   extensor reto. O sinal positivo abre para o lado de fora. */
export function anguloQ(eias, patela, tuberosidade) {
  const quad = sub(patela, eias);
  const tendao = sub(tuberosidade, patela);
  const vertical = [0, 1];
  const ang = (v) => {
    const cross = vertical[0] * v[1] - vertical[1] * v[0];
    const dot = vertical[0] * v[0] + vertical[1] * v[1];
    return Math.atan2(cross, dot) * 180 / Math.PI;
  };
  /* Na tela, x positivo é o lado anatômico esquerdo, cujo "lateral" também
     é +x. O quadríceps desce em direção medial (x diminui) e o tendão
     desce em direção lateral (x aumenta). Os dois desvios somam. */
  const aQuad = ang(quad);
  const aTen = ang(tendao);
  const graus = Math.abs(aTen - aQuad);
  return round(graus > 180 ? 360 - graus : graus, 1);
}

/* ——— marcha e passo ——— */

export const MARCHA = [
  { t: 0, nome: "Contato inicial", apoio: true, quadril: 20, joelho: 5, tornozelo: 0, forca: 1.6, medial: 0.62 },
  { t: 0.1, nome: "Resposta à carga", apoio: true, quadril: 18, joelho: 20, tornozelo: -8, forca: 2.3, medial: 0.68 },
  { t: 0.3, nome: "Apoio médio", apoio: true, quadril: 0, joelho: 8, tornozelo: 10, forca: 1.7, medial: 0.6 },
  { t: 0.45, nome: "Apoio terminal", apoio: true, quadril: -12, joelho: 8, tornozelo: 12, forca: 2.2, medial: 0.64 },
  { t: 0.55, nome: "Pré-balanço", apoio: true, quadril: -8, joelho: 38, tornozelo: 14, forca: 1.1, medial: 0.6 },
  { t: 0.62, nome: "Pré-balanço", apoio: true, quadril: 2, joelho: 45, tornozelo: -12, forca: 0.5, medial: 0.55 },
  { t: 0.72, nome: "Balanço inicial", apoio: false, quadril: 15, joelho: 62, tornozelo: -4, forca: 0.35, medial: 0.5 },
  { t: 0.82, nome: "Balanço médio", apoio: false, quadril: 25, joelho: 28, tornozelo: 0, forca: 0.3, medial: 0.5 },
  { t: 0.93, nome: "Balanço terminal", apoio: false, quadril: 22, joelho: 6, tornozelo: 2, forca: 0.4, medial: 0.52 },
  { t: 1, nome: "Contato inicial", apoio: true, quadril: 20, joelho: 5, tornozelo: 0, forca: 1.6, medial: 0.62 },
];

function lerpKey(keys, t, field) {
  const x = ((t % 1) + 1) % 1;
  let a = keys[0];
  let b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (x >= keys[i].t && x <= keys[i + 1].t) {
      a = keys[i];
      b = keys[i + 1];
      break;
    }
  }
  const u = a.t === b.t ? 0 : (x - a.t) / (b.t - a.t);
  const s = smoothstep(u);
  if (typeof a[field] === "number") return a[field] + (b[field] - a[field]) * s;
  return s < 0.5 ? a[field] : b[field];
}

export function marcha(t) {
  const x = ((t % 1) + 1) % 1;
  const quadro = {
    t: round(x, 3),
    nome: lerpKey(MARCHA, x, "nome"),
    apoio: lerpKey(MARCHA, x, "apoio"),
    quadril: round(lerpKey(MARCHA, x, "quadril"), 1),
    joelho: round(lerpKey(MARCHA, x, "joelho"), 1),
    tornozelo: round(lerpKey(MARCHA, x, "tornozelo"), 1),
    forca: round(lerpKey(MARCHA, x, "forca"), 2),
    medial: round(lerpKey(MARCHA, x, "medial"), 2),
  };
  quadro.lateral = round(1 - quadro.medial, 2);
  quadro.fase = quadro.apoio ? "apoio" : "balanço";
  return quadro;
}

/* Passo à frente. O fundo do movimento está em 47% da repetição.
   A força é didática: 0,7× no alto e 2,3× no joelho da frente, no fundo.
   A flexão passa perto de 45° a 25% da repetição. */
export function passo(t) {
  const x = clamp(t, 0, 1);
  const descida = x < 0.47;
  const u = descida ? x / 0.47 : (x - 0.47) / 0.53;
  const s = descida ? smoothstep(u) : 1 - smoothstep(u);
  const flex = Math.pow(s, 1.32);
  const frente = round(8 + 82 * flex, 1);
  const tras = round(6 + 50 * flex, 1);
  const forcaFrente = round(0.7 + 1.6 * Math.pow(s, 1.55), 2);
  const forcaTras = round(0.6 + 1.0 * Math.pow(s, 1.4), 2);
  return {
    t: round(x, 3),
    s: round(s, 3),
    fase: descida ? "Descida" : "Subida",
    frente,
    tras,
    forcaFrente,
    forcaTras,
    medial: 0.63,
    lateral: 0.37,
  };
}

/* Estados didáticos de músculo na marcha da perna de apoio/balanço.
   Valores: concentrico, excentrico, isometrico, desligado. */
export const MUSCULOS_MARCHA = [
  { id: "quadriceps", nome: "Quadríceps", porFase: ["excentrico", "excentrico", "desligado", "desligado", "concentrico", "desligado", "desligado", "desligado"] },
  { id: "isquiotibiais", nome: "Isquiotibiais", porFase: ["excentrico", "desligado", "desligado", "excentrico", "concentrico", "concentrico", "excentrico", "excentrico"] },
  { id: "gluteo", nome: "Glúteo máximo", porFase: ["concentrico", "concentrico", "desligado", "desligado", "desligado", "desligado", "desligado", "desligado"] },
  { id: "tibial", nome: "Tibial anterior", porFase: ["excentrico", "excentrico", "desligado", "desligado", "desligado", "concentrico", "concentrico", "concentrico"] },
  { id: "sural", nome: "Tríceps sural", porFase: ["desligado", "desligado", "excentrico", "concentrico", "concentrico", "desligado", "desligado", "desligado"] },
  { id: "iliopsoas", nome: "Iliopsoas", porFase: ["desligado", "desligado", "desligado", "desligado", "concentrico", "concentrico", "concentrico", "desligado"] },
];

const FASES_INDICE = [
  [0, 0.02],
  [0.02, 0.12],
  [0.12, 0.31],
  [0.31, 0.5],
  [0.5, 0.62],
  [0.62, 0.75],
  [0.75, 0.87],
  [0.87, 1.001],
];

export function estadoMuscular(t) {
  const x = ((t % 1) + 1) % 1;
  const i = FASES_INDICE.findIndex(([a, b]) => x >= a && x < b);
  const idx = i < 0 ? 0 : i;
  return MUSCULOS_MARCHA.map(m => ({ id: m.id, nome: m.nome, estado: m.porFase[idx] }));
}

export const CAMADAS = [
  { id: "osso-axial", nome: "Esqueleto axial", profundidade: 10 },
  { id: "osso", nome: "Ossos", profundidade: 20 },
  { id: "cartilagem", nome: "Cartilagem", profundidade: 30 },
  { id: "liquido", nome: "Líquido sinovial", profundidade: 35 },
  { id: "ligamento", nome: "Ligamentos", profundidade: 40 },
  { id: "musculo-profundo", nome: "Músculo profundo", profundidade: 50 },
  { id: "musculo", nome: "Músculo", profundidade: 60 },
  { id: "fascia", nome: "Fáscia", profundidade: 70 },
  { id: "tendao", nome: "Tendão", profundidade: 75 },
  { id: "pele", nome: "Pele", profundidade: 80 },
  { id: "rosto", nome: "Rosto", profundidade: 85 },
  { id: "marco", nome: "Marcos", profundidade: 90 },
  { id: "cota", nome: "Cotas", profundidade: 100 },
];

export function contarComandos(estruturas) {
  const n = { M: 0, L: 0, C: 0, Q: 0, Z: 0, paths: estruturas.length };
  for (const e of estruturas) {
    for (const c of e.comandos) n[c.t] = (n[c.t] || 0) + 1;
  }
  return n;
}

export function comandosCanvas(cmds) {
  const linhas = ["ctx.beginPath();"];
  for (const c of cmds) {
    if (c.t === "M") linhas.push(`ctx.moveTo(${c.p[0]}, ${c.p[1]});`);
    else if (c.t === "L") linhas.push(`ctx.lineTo(${c.p[0]}, ${c.p[1]});`);
    else if (c.t === "Q") linhas.push(`ctx.quadraticCurveTo(${c.c[0]}, ${c.c[1]}, ${c.p[0]}, ${c.p[1]});`);
    else if (c.t === "C") linhas.push(`ctx.bezierCurveTo(${c.c1[0]}, ${c.c1[1]}, ${c.c2[0]}, ${c.c2[1]}, ${c.p[0]}, ${c.p[1]});`);
    else if (c.t === "Z") linhas.push("ctx.closePath();");
  }
  return linhas.join("\n");
}

export function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
  }[ch]));
}

export function figuraSvg(estruturas, viewBox, { fill = false } = {}) {
  const body = estruturas.map(e => {
    const stroke = e.traco || "#202124";
    const paint = fill && e.preenchimento ? e.preenchimento : "none";
    const rule = e.preenchimentoRegra === "evenodd" ? ' fill-rule="evenodd"' : "";
    const dash = e.tracejado ? ' stroke-dasharray="4 3"' : "";
    return `<path id="${escapeXml(e.id)}" data-camada="${escapeXml(e.camada)}" d="${cmdsToD(e.comandos)}" fill="${paint}" stroke="${stroke}" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round"${rule}${dash}/>`;
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.join(" ")}" fill="none">${body}</svg>`;
}
