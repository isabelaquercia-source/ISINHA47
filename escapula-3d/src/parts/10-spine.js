/* Peça `spine` — coluna vertebral: 24 vértebras (corpo, pedículos, lâminas, processos espinhoso, transversos e
   articulares), discos intervertebrais, sacro e cóccix; mais os ligamentos que a referência deixa ver (amarelos e
   interespinhosos lombares, membrana atlantoaxial) e o saco dural escuro dentro do canal.

   Como é feita: poucos MOLDES esculpidos com SDF em coordenadas locais da vértebra (+X direita, +Y cranial,
   +Z posterior; origem no centro do corpo) — atlas, áxis, cervical típica, C7, torácica alta / média / baixa,
   lombar e sacro + cóccix. Cada molde vira malha UMA vez; cada nível recebe uma cópia dos vértices deformada
   (escala + deslocamento suave dos processos) para o corpo ter o tamanho do nível e as pontas dos processos
   caírem em EV.spine.v(n).spinousTip / tpTip(side), onde nascem os romboides e o elevador da escápula. (Só os
   transversos TORÁCICOS passam ~0,5–0,8 cm além de tpTip: ali tpTip marca onde o tubérculo da costela encosta.)
   Tudo é assado em coordenadas do mundo e fundido em duas malhas (osso; discos e ligamentos).
   A coluna é estática (sem `update`). */
(() => {
EV.register('spine', ({THREE, EV, quality}) => {
  const T = THREE, S = EV.sdf, Q = EV.clamp(quality || 1, 0.3, 1);
  const DEG = Math.PI / 180;
  const cap = S.capsule, sph = S.sphere, ell = S.ellipsoid, uni = S.smooth, sub = S.sub, placa = S.plate;
  const group = new T.Group();
  const AO = [0.46, 0.41, 0.30];                                   // sombra das reentrâncias (oliva)

  /* ------------------------------------------------------------------ SDFs locais */
  /* simetria bilateral: só o lado direito é descrito */
  const sim = f => (x, y, z) => f(x < 0 ? -x : x, y, z);
  /* caixa arredondada orientada: guinada (em torno de Y; o eixo x local vira (cos, 0, −sen)) e inclinação (em torno
     de X; + leva o topo para trás), em graus */
  const obox = (c, h, r, guin, incl) => {
    const cy = Math.cos((guin || 0) * DEG), sy = Math.sin((guin || 0) * DEG), cp = Math.cos((incl || 0) * DEG), sp = Math.sin((incl || 0) * DEG);
    const cx = c[0], cyy = c[1], cz = c[2], hx = h[0] - r, hy = h[1] - r, hz = h[2] - r;
    return (x, y, z) => {
      const dx = x - cx, dy = y - cyy, dz = z - cz;
      const qx = Math.abs(dx * cy - dz * sy) - hx, qy = Math.abs(dx * sy * sp + dy * cp + dz * cy * sp) - hy, qz = Math.abs(dx * sy * cp - dy * sp + dz * cy * cp) - hz;
      const ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0, oz = qz > 0 ? qz : 0, m = qx > qy ? (qx > qz ? qx : qz) : (qy > qz ? qy : qz);
      return Math.sqrt(ox * ox + oy * oy + oz * oz) + (m < 0 ? m : 0) - r;
    };
  };
  /* corpo vertebral: cilindro de seção oval (semi-eixos rx, rz) ao longo de Y, meia-altura hy, com cintura
     (fração `cint` mais estreito a meia altura) e borda das faces arredondada (rr) */
  const corpo = (rx, rz, hy, cint, rr) => {
    const rmin = Math.min(rx, rz);
    return (x, y, z) => {
      const t = y / hy, k = 1 - cint * (1 - Math.min(1.3, t * t)), ax = rx * k, az = rz * k, px = x / ax, pz = z / az;
      const k0 = Math.sqrt(px * px + pz * pz), k1 = Math.sqrt(px * px / (ax * ax) + pz * pz / (az * az));
      let d = k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -rmin;
      if (d < -rmin) d = -rmin;
      const qx = d + rr, qy = Math.abs(y) - hy + rr;
      return Math.min(Math.max(qx, qy), 0) + Math.sqrt((qx > 0 ? qx * qx : 0) + (qy > 0 ? qy * qy : 0)) - rr;
    };
  };
  /* f só é avaliada perto da sua caixa [mn, mx]; longe dela devolve a distância à caixa (um limite inferior da
     distância verdadeira) — poupa a maior parte das primitivas em cada ponto */
  const lim = (f, mn, mx, m) => {
    const cx = (mn[0] + mx[0]) / 2, cy = (mn[1] + mx[1]) / 2, cz = (mn[2] + mx[2]) / 2, hx = (mx[0] - mn[0]) / 2, hy = (mx[1] - mn[1]) / 2, hz = (mx[2] - mn[2]) / 2, mg = m || 0.7;
    return (x, y, z) => {
      const dx = Math.abs(x - cx) - hx, dy = Math.abs(y - cy) - hy, dz = Math.abs(z - cz) - hz, d = dx > dy ? (dx > dz ? dx : dz) : (dy > dz ? dy : dz);
      return d > mg ? d : f(x, y, z);
    };
  };
  /* interpolação cúbica 1D por nós (xs crescente), constante fora da faixa; devolve uma tabela com interpolação linear */
  const perfil = (xs, ys) => {
    const n = xs.length, m = [];
    for (let i = 0; i < n; i++){ const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); m.push((ys[b] - ys[a]) / (xs[b] - xs[a])); }
    const f = x => {
      if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0; while (x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
    };
    const y0 = xs[0], N = 256, st = (xs[n - 1] - y0) / N, t = new Float32Array(N + 2);
    for (let i = 0; i <= N + 1; i++) t[i] = f(y0 + i * st);
    return y => { const u = (y - y0) / st; if (u <= 0) return t[0]; if (u >= N) return t[N]; const i = u | 0; return t[i] + (t[i + 1] - t[i]) * (u - i); };
  };
  /* célula efetiva da malha de um molde: cell / Q^qe. qe > 1 engrossa mais depressa com a qualidade baixa as peças
     de formas largas (lombares, sacro) ou escondidas (torácicas altas); as torácicas à mostra ficam com qe = 1 */
  const celQ = (cell, qe) => cell / Math.pow(Q, qe || 1);
  const un = (a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; return [d[0] / l, d[1] / l, d[2] / l]; };
  const mais = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];

  /* -------------------------------------------------------------------- moldes
     Cada molde: {f, min, max, cell, R (meia-largura do corpo), h (altura do nível: corpo + disco), hb (meia-altura
     do corpo), sp: [y, z] ponta do espinhoso, tp: [x, y, z] ponta do transverso direito, spZ: [z0, z1] trecho em
     que o espinhoso é deslocado, tpX: [x0, x1] idem para o transverso, tpZ: [za, zb] janela em z do transverso,
     zc/rc: centro e raio do canal, disco: {rx, rz, flat, e} contorno das faces do corpo, pinta?: (pos, nor, cor)
     retoque da cor de vértice} */

  /* LOMBAR (canônico: L3). `p.curto` = L5: espinhoso baixo e curto e arco inferior largo — sobra por baixo dele a
     janela interlaminar lombossacra, grande na referência. */
  function moldeLombar(p){
    const R = 2.5, h = 3.45, hb = 1.40, Rz = 1.85, c5 = !!p.curto;
    const sp = c5 ? [-0.6, 4.75] : [-1.45, 5.5], tp = [4.2, 0.36, 2.9];
    const corpoL = sub(corpo(R * 0.98, Rz, hb, 0.12, 0.26), cap([0, -3, Rz + 1.3], [0, 3, Rz + 1.3], 1.6), 0.3);
    /* arco: pedículo alto (fecha o forame intervertebral por cima e por baixo), lâmina larga e oblíqua (olha para
       trás e para fora) e processo articular inferior */
    const arco = sub(uni(0.4,
      obox([1.6, 0.5, 2.3], [0.5, 0.86, 0.95], 0.44),                                    // pedículo
      obox([0.86, c5 ? -0.2 : -0.5, 3.42], [1.08, c5 ? 0.95 : 1.25, 0.36], 0.32, 24, -5),   // lâmina
      cap([1.14, -1.2, 3.5], c5 ? [1.75, -2.2, 3.3] : [1.3, -2.3, 3.4], 0.52, 0.42)),    // processo articular inferior
      sph([2.35, -0.85, 3.7], 0.85), 0.2);                                               // istmo (cintura entre os articulares)
    /* processo articular superior: baixo, encostado no pedículo, com o processo mamilar na borda de trás */
    const sap = uni(0.4, cap([1.72, 0.25, 2.85], [1.9, 1.02, 3.1], 0.66, 0.5), sph([2.2, 0.8, 3.36], 0.24));
    /* espinhoso em machadinha: lâmina sagital que afina para trás (três barras verticais de raio decrescente), de
       modo que as faces laterais olham um pouco para trás e se fundem com a lâmina num plano só, largo e liso;
       borda posterior descendo num pequeno gancho e borda inferior côncava */
    const y0 = c5 ? 0.15 : 0.3, y1 = c5 ? -0.95 : -1.95, zt = sp[1];
    const espinhoso = sub(uni(0.6,
      cap([0, y0, 3.95], [0, y1 + 0.25, 3.95], 0.6),
      cap([0, y0 - 0.05, zt - 0.95], [0, y1, zt - 0.9], 0.46),
      cap([0, y0 - 0.2, zt - 0.38], [0, y1 - 0.05, zt - 0.36], 0.36, 0.38),
      cap([0, y1 - 0.05, zt - 0.38], [0, y1 - (c5 ? 0.2 : 0.5), zt - 0.24], 0.38, c5 ? 0.3 : 0.25)),
      cap([-1, y1 - 1.0, zt - 1.35], [1, y1 - 1.0, zt - 1.35], 1.12), 0.15);
    /* transverso: espátula achatada que afila até a ponta */
    const transverso = uni(0.4, cap([1.8, 0.56, 2.6], [3.9, 0.4, 2.9], 0.34, 0.29), cap([1.8, -0.06, 2.6], [3.78, 0.27, 2.9], 0.33, 0.22));   // as duas barras convergem: ponta em dedo, não quadrada
    const tudo = uni(0.26, corpoL,
      uni(0.75, lim(arco, [-0.3, -2.95, 1.3], [2.4, 1.45, 3.95]), lim(espinhoso, [-0.7, y1 - 0.9, 3.3], [0.7, 0.95, zt + 0.1])),
      lim(sap, [1.05, -0.35, 2.2], [2.7, 1.85, 3.8]), lim(transverso, [1.45, -0.42, 2.25], [4.25, 0.92, 3.15]));
    const f = sub(sub(tudo,
      lim(cap([1.12, 2.4, 3.56], [1.26, 1.05, 3.46], 0.5), [0.6, 0.5, 3.0], [1.75, 2.9, 4.1], 0.4), 0.12),   // faceta: encaixe do articular inferior de cima
      cap([0, -4, 2.62], [0, 4, 2.62], 0.92), 0.2);                                      // canal vertebral
    return {f: sim(f), min: [-4.9, -3.4, -2.5], max: [4.9, 2.4, zt + 0.75], cell: 0.225, qe: 1.25, R, h, hb, sp, tp, aoR: 1.6, aoS: 1.55,
      spZ: [3.9, zt], tpX: [2.4, tp[0]], tpZ: null, zc: 2.72, rc: 0.74, disco: {rx: R * 0.98, rz: Rz, flat: 0.2, e: 1},
      /* o alto do processo articular superior fica na penumbra da vértebra de cima (que o abraça por dentro e por trás) */
      pinta: (pos, nor, cor) => { for (let i = 0; i < cor.length; i += 3){ const x = Math.abs(pos[i]), y = pos[i + 1];
        if (x > 1.1 && x < 2.7 && y > 0.2 && pos[i + 2] > 2.3){ const w = 0.5 * EV.smoothstep(0.2, 1.0, y) * EV.smoothstep(1.1, 1.5, x) * (1 - EV.smoothstep(2.3, 2.7, x)); cor[i] *= 1 - w; cor[i + 1] *= 1 - w; cor[i + 2] *= 1 - 0.85 * w; } } }};
  }

  /* TORÁCICA (parametrizada: alta, média, baixa) */
  function moldeToracico(p){
    const R = p.R, h = p.h, Rz = R * 0.88, hb = 0.5 * h * 0.84, zc = Rz + 0.72, rc = 0.74, zl = zc + rc + 0.32;
    const sp = p.sp, tp = p.tp, cel = celQ(p.cell || 0.21, p.qe), ea = Math.max(0.2, 0.85 * cel), ew = Math.max(0.42, 1.25 * cel);
    const corpoT = sub(corpo(R, Rz, hb, 0.10, 0.2), cap([0, -3, Rz + 0.8], [0, 3, Rz + 0.8], 0.95), 0.2);
    /* espinhoso em barbatana de seção triangular: crista dorsal fina que nasce atrás do alto da lâmina, borda
       ventral grossa que sai da borda de baixo, e a alma entre as duas; as três afinam até a ponta */
    const tip = [0, sp[0], sp[1]], A = [0, -0.2, zl + 0.5 + (p.crista === undefined ? 0.45 : p.crista) * (sp[1] - zl - 0.5)], B = [0, -0.9, zl + 0.12];
    const dA = un(A, tip), dB = un(B, tip), rA = Math.max(0.17, 0.5 * cel), rB = Math.max(0.22, 0.6 * cel);
    const espinhoso = uni(0.3,
      cap(A, mais(tip, dA, -rA), 0.3, rA),
      cap(B, mais(tip, dB, -rB - 0.05), 0.44, rB),
      placa(A, B, mais(tip, dB, -0.3), ew));
    /* transverso: clava achatada (seção oval, mais alta que espessa), para fora, para trás e um pouco para cima;
       a ponta passa ~0,6 cm além de tp (o tubérculo da costela encosta por baixo/à frente dela) */
    const ex = p.tpExt === undefined ? 1 : p.tpExt, te = [tp[0] + 0.45 * ex, tp[1] + 0.2 * ex, tp[2] + 0.7 * ex];
    const bt = [1.1, -0.2, zl - 1.0], dt = un(bt, te), up = [0, 1, 0], ct = mais(te, dt, -0.33);
    const rt = Math.max(0.33, 1.05 * cel), ot = Math.max(0.04, 0.44 - rt);
    const transverso = uni(0.3, cap(mais(bt, up, 0.16), mais(ct, up, ot), 0.46, rt), cap(mais(bt, up, -0.16), mais(ct, up, -ot), 0.46, rt));
    /* lâmina larga: faixa de cima (da raiz do transverso à linha média), faixa de baixo (do articular inferior à
       raiz do espinhoso) e a placa entre elas */
    const lamina = uni(0.35,
      cap([1.5, 0.45, zl - 0.6], [0, 0.34, zl - 0.02], 0.44),
      cap([1.0, -hb - 0.12, zl - 0.2], [0, -0.72, zl + 0.2], 0.42),
      obox([0.62, -0.18, zl - 0.1], [0.86, 0.38 * h, 0.3], 0.26, 16, -8));
    /* janela interlaminar: chanfro na borda de baixo do arco (entre a raiz do espinhoso e o articular) e na de cima */
    const jan = p.semJanelaEmCima ? ell([0.64, -hb - 0.5, zl + 0.05], [0.42, 0.56, 0.8]) : S.union(ell([0.64, -hb - 0.5, zl + 0.05], [0.42, 0.56, 0.8]), ell([0.5, hb + 0.62, zl - 0.25], [0.36, 0.4, 0.8]));
    const arco = sub(uni(0.32,
      obox([0.98, hb + 0.08 - 0.8, Rz + 0.5], [0.38, 0.8, 0.75], 0.3),                   // pedículo
      lamina, transverso,
      obox([1.12, hb + 0.4, zl - 0.75], [0.44, 0.62, ea], 0.17, -8, 10),                 // articular superior
      obox([1.1, -hb - 0.25, zl - 0.2], [0.44, 0.5, ea], 0.17, 10, 0)), jan, 0.1);      // articular inferior
    const f = sub(uni(0.26, corpoT, arco, lim(espinhoso, [-0.7, sp[0] - 0.4, zl - 0.6], [0.7, 0.95, sp[1] + 0.1])), cap([0, -4, zc], [0, 4, zc], rc), 0.15);
    return {f: sim(f), min: [-te[0] - 0.75, Math.min(sp[0] - 0.75, -hb - 1.4), -Rz - 0.7], max: [te[0] + 0.75, hb + 1.7, Math.max(sp[1], A[2]) + 0.7], cell: p.cell || 0.21, qe: p.qe,
      R, h, hb, sp, tp, aoR: 1.4, aoS: 1.7, sombra: [zl - 0.6, zl - 0.1, 0.25, 0.9, 0.3], frente: 0.3, spZ: [zl + 0.5, sp[1]], tpX: [1.7, tp[0]], tpZ: [Rz + 0.1, Rz + 0.7], zc, rc: rc * 0.95, zt: zc + 0.14, rt: 0.58, disco: {rx: R, rz: Rz, flat: 0.12, e: 1, k: 0.955, bojo: 1.0}};
  }

  /* CERVICAL (parametrizada: típica C3–C6 com espinhoso bífido; C7 com espinhoso longo) */
  function moldeCervical(p){
    const R = p.R, h = p.h, hb = 0.5 * h * 0.78, sp = p.sp, tp = p.tp, xp = p.xp || 2.1;
    const cel = celQ(p.cell || 0.2, 1.15), rp = Math.max(0.2, 0.62 * cel);                      // espessura mínima (com quality baixa as partes finas furavam)
    const corpoC = uni(0.2, obox([0, 0, 0], [R + 0.12, hb, 0.82 * R], 0.28),
      cap([R + 0.02, hb - 0.05, -0.4], [R + 0.02, hb + 0.12, 0.45], 0.2));                // processo uncinado
    const pilar = cap([xp, 0.55, 0.95], [xp, -0.55, 1.6], 0.72);                          // pilar articular (maciço lateral)
    const pediculo = cap([R * 0.95, 0.1, 0.6], [xp - 0.4, 0.1, 0.95], 0.34);
    /* lâmina em telha: três cordões empilhados, do pilar à linha média, fundidos numa placa convexa e lisa que
       ocupa o passo inteiro; o de baixo fica mais atrás e cobre o alto da lâmina seguinte — entre uma vértebra e
       outra sobra só um traço escuro */
    const kh = h / 1.74, lb = p.baixo || 0, la = p.alto || 0, lam = (y, zp, zm, r) => cap([xp - 0.12, y * kh, zp], [0, y * kh - 0.06, zm], r);
    const lamina = uni(0.42, lam(0.47 + la, 1.42, 2.06 + 0.5 * la, 0.35), lam(-0.1, 1.68, 2.34, 0.4 + 0.3 * la), lam(-0.66 - lb, 1.95, 2.6, 0.36));
    let espinhoso;
    if (p.bifido) espinhoso = uni(0.22, cap([0, -0.5, 2.7], [0, sp[0] + 0.02, sp[1] - 0.55], 0.44, 0.3),        // cunha curta…
      cap([0.02, sp[0] + 0.02, sp[1] - 0.62], [0.36, sp[0] - 0.3, sp[1] - 0.2], 0.28, rp));                   // …bífida em V, para baixo
    else espinhoso = cap([0, -0.4, 2.6], [0, sp[0], sp[1] - 0.4], 0.52, 0.4);
    /* transverso: raiz anterior (do corpo ao tubérculo anterior), raiz posterior (do pilar à ponta) e a barra entre elas */
    const ta = [tp[0] - 0.7, tp[1] - 0.25, tp[2] - 0.8], tq = [tp[0] - 0.26, tp[1], tp[2]];
    const transverso = uni(0.18, cap([R + 0.05, 0, -0.25], ta, 0.26, 0.24), cap([xp + 0.1, 0.0, 0.6], tq, 0.3, 0.26), cap(ta, [tq[0], tq[1] - 0.1, tq[2] - 0.05], 0.2));
    const f = sub(uni(0.3, corpoC, pediculo, pilar, lamina, espinhoso, transverso),
      cap([R + 0.62, -1.5, 0.1], [R + 0.62, 1.5, 0.1], 0.27), 0.08);                      // forame transversário
    return {f: sim(f), min: [-tp[0] - 0.6, Math.min(-hb - 1.35 - lb, sp[0] - 0.95), -0.82 * R - 0.7], max: [tp[0] + 0.6, hb + 1.3, sp[1] + 0.6], cell: p.cell || 0.2, qe: 1.15,
      R, h, hb, sp, tp, aoR: 1.1, aoS: 1.5, sombra: [1.2, 1.9, 0.3, 0.85, 0.42], spZ: [3.0, sp[1]], tpX: [xp + 0.75, tp[0]], tpZ: null, zc: 1.38, rc: 0.6, disco: {rx: R + 0.1, rz: 0.8 * R, flat: 0, e: 0.75}};
  }

  /* ATLAS (C1): anel sem corpo — massas laterais, arco anterior, arco posterior em fita e asas (transversos)
     achatadas que continuam o arco e afilam até a ponta. Fica inteiro na sombra do occipital. */
  function moldeAtlas(){
    const sp = [0, 2.6], tp = [4.85, 0, 0.3];
    const massa = ell([2.2, 0, -0.2], [1.0, 0.7, 1.15]);
    const anterior = uni(0.2, cap([1.8, 0, -1.05], [0.9, 0, -1.6], 0.38, 0.34), cap([0.9, 0, -1.6], [0, 0, -1.8], 0.34), sph([0, -0.05, -1.86], 0.42));
    /* arco posterior: UMA fita lisa, mais alta que espessa, ao longo de um arco de elipse (antes eram cordões em
       linha quebrada: as emendas viravam calombos, que na luz rasante se liam como listras); mais baixa junto das
       massas (o sulco da artéria vertebral), mais alta na linha média, com um tubérculo baixo */
    const fita = (x, y, z) => {
      const ea = 2.5, eb = 2.0, px = x / ea, pz = (z - 0.3) / eb, k0 = Math.sqrt(px * px + pz * pz), k1 = Math.sqrt(px * px / (ea * ea) + pz * pz / (eb * eb));
      const d = k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -eb, t = x > 2.3 ? 1 : x / 2.3;
      const qx = Math.abs(d) - 0.26 + 0.2, qy = Math.abs(y + 0.09 - 0.02 * t) - (0.53 - 0.12 * t * t) + 0.2;
      const dd = Math.min(Math.max(qx, qy), 0) + Math.sqrt((qx > 0 ? qx * qx : 0) + (qy > 0 ? qy * qy : 0)) - 0.2;
      return Math.max(dd, 0.75 - z);                                                     // só a metade de trás do anel
    };
    const posterior = uni(0.22, fita, sph([0, -0.1, 2.3], 0.31));
    /* asa: duas barras (a de trás e a da frente) que saem da massa lateral com a altura do arco e afilam; o sulco
       raso entre elas marca o forame transversário */
    const asa = uni(0.3, cap([2.5, -0.02, 0.6], [4.5, -0.02, 0.38], 0.56, 0.3), cap([2.6, -0.05, -0.32], [4.48, -0.04, 0.16], 0.42, 0.27));
    let f = uni(0.45, massa, anterior, posterior, asa);
    f = sub(f, ell([2.1, 1.05, -0.1], [0.72, 0.5, 1.0]), 0.12);                           // faceta superior (côndilo occipital)
    return {f: sim(f), min: [-5.5, -1.4, -2.9], max: [5.5, 1.4, 3.2], cell: 0.2, qe: 1.15, R: 1.0, h: 1.53, hb: 0.6, sp, tp, aoR: 1.0, aoS: 1.3,
      spZ: [1.6, 2.6], tpX: [3.2, 4.85], tpZ: null, zc: 0.55, rc: 0.95, disco: null,
      /* sombra do occipital, PINTADA (a malha do atlas não recebe a sombra projetada: sobre um osso tão fino o mapa
         de sombra sai em blocos): tudo um tom abaixo e frio, o que olha para cima mais ainda, e cada vez mais funda
         para a direita — na prancha a ponta esquerda ainda pega luz, o arco fica cinza-lavanda e a asa direita some
         na sombra */
      pinta: (pos, nor, cor) => { for (let i = 0; i < cor.length; i += 3){ const w = EV.smoothstep(-0.2, 0.7, nor[i + 1]),
        k = (0.64 - 0.08 * w - 0.1 * EV.smoothstep(-1.5, -3.5, pos[i])) * (1 - 0.64 * EV.smoothstep(0.5, 4.5, pos[i])); cor[i] *= k * 0.96; cor[i + 1] *= k * 0.95; cor[i + 2] *= k * 1.09; } }};
  }

  /* ÁXIS (C2): corpo com o dente, lâminas altas (quase tocam o arco do atlas), espinhoso grande e bífido */
  function moldeAxis(){
    const R = 0.9, h = 2.24, hb = 0.75, sp = [-1.1, 4.8], tp = [3.0, -0.2, 0.4], xp = 2.05;
    const corpoA = uni(0.3, obox([0, -0.3, 0], [R + 0.15, hb, 0.8], 0.3), cap([0, 0.3, -0.5], [0, 1.95, -0.78], 0.52, 0.42));   // corpo + dente
    const faceta = ell([1.6, 0.72, -0.05], [0.9, 0.38, 0.85]);                            // faceta articular superior (para o atlas)
    const pilar = cap([1.55, 0.3, 0.25], [xp, -0.95, 1.4], 0.58, 0.66);                   // pars → processo articular inferior
    const lamina = uni(0.45, cap([1.75, 0.3, 1.6], [0, 0.58, 2.4], 0.4), cap([1.75, -0.4, 1.8], [0, -0.3, 2.75], 0.44), cap([1.75, -1.0, 2.0], [0, -1.1, 3.0], 0.4));
    const espinhoso = uni(0.25, cap([0, -0.6, 2.6], [0, -1.0, 4.0], 0.56, 0.5), cap([0.12, -1.0, 3.9], [0.55, -1.25, 4.5], 0.4, 0.26));
    const transverso = cap([1.3, -0.1, 0.05], [2.75, -0.3, 0.4], 0.3, 0.26);
    const f = sub(uni(0.25, corpoA, faceta, pilar, lamina, espinhoso, transverso), cap([0, -3, 1.45], [0, 3, 1.45], 0.7), 0.1);
    return {f: sim(f), min: [-3.6, -2.4, -1.8], max: [3.6, 2.95, 5.4], cell: 0.2, qe: 1.15, R, h, hb: hb + 0.3, sp, tp, aoR: 1.0, aoS: 1.4,
      sombra: [1.5, 2.1, 0.45, 0.95, 0.34, [0.9, 0.92, 1.0]], spZ: [3.1, 4.8], tpX: [2.75, 3.0], tpZ: null, zc: 1.45, rc: 0.66, disco: {rx: R + 0.12, rz: 0.78, flat: 0, e: 0.75, topo: false}};
  }

  /* SACRO + CÓCCIX (referencial de S1: −Y desce ao longo do sacro, +Z dorsal; origem no centro do corpo de S1).
     `enc` = ponta do processo articular inferior de L5 neste referencial (para a faceta de S1 abraçá-lo). */
  function moldeSacro(enc){
    /* perfis ao longo do sacro: meia-largura (na face pélvica; o dorso é mais estreito), superfície ventral e dorsal */
    const ys = [-10.6, -9, -7.5, -6.5, -5.5, -4, -2, 0, 1.5, 2.2];
    const W = perfil(ys, [1.7, 2.8, 3.8, 4.8, 5.8, 6.4, 6.9, 7.1, 7.0, 6.7]);
    const ZV = perfil(ys, [-2.0, -0.9, -0.3, -0.1, 0.0, -0.3, -1.0, -1.8, -1.9, -1.9]);
    const ZD = perfil(ys, [-0.5, 0.6, 1.25, 1.5, 1.7, 1.9, 2.05, 2.1, 2.05, 2.0]);
    /* dorso: levemente abaulado, com um sulco de cada lado ao longo da fileira dos forames (entre a crista mediana
       e a crista lateral) — visto de três quartos, os forames do lado de lá somem dentro dele */
    const xf = y => 4.02 + 0.2258 * y, GS = perfil([-10, -9, -7.5, -2.5, -0.9, 0.2], [0, 0.2, 0.4, 0.45, 0.25, 0]);
    const zd = (x, y) => { const t = (x - xf(y)) / 1.35, g = t * t < 1 ? (1 - t * t) * (1 - t * t) : 0; return ZD(y) - 0.012 * x * x - GS(y) * g; };
    const base = (x, y, z) => {
      const zv = ZV(y) - 0.022 * x * x, zdd = zd(x, y), zm = (zv + zdd) / 2, ht = (zdd - zv) / 2, r = ht < 1.15 ? ht * 0.85 : 0.98;
      const dz = z + 1.0, w0 = W(y), w = w0 - 0.52 * (dz < 0 ? 0 : dz > 3.6 ? 3.6 : dz) * (w0 < 5.5 ? w0 / 5.5 : 1);   // seção em trapézio: mais larga na frente
      const qx = (x - w) * 0.89 + r, qz = Math.abs(z - zm) - ht + r;
      const d2 = Math.min(Math.max(qx, qz), 0) + Math.sqrt((qx > 0 ? qx * qx : 0) + (qz > 0 ? qz * qz : 0)) - r;
      /* tampas: topo (o platô de S1 em y = 1,5; a asa desce para a frente) e ápice */
      const asa = (y - 0.55 * z - 0.95) * 0.876, topo = Math.max(y - 1.5, x > 2.5 ? asa : asa - (2.5 - x) * 1.2);
      const qy = Math.max(topo, -10.3 - y), k = 0.45, hh = Math.max(k - Math.abs(d2 - qy), 0);
      return Math.max(d2, qy) + hh * hh * 0.25 / k;
    };
    const corpoS1 = lim(corpo(2.75, 1.9, 1.5, 0.04, 0.3), [-2.8, -1.6, -2], [2.8, 1.6, 2]);    // corpo de S1 (promontório), aflora no topo
    const cr = (x0, y0, x1, y1, r, dz) => cap([x0, y0, zd(x0, y0) + dz], [x1, y1, zd(x1, y1) + dz], r);
    /* crista mediana: três ou quatro tubérculos (espinhosos fundidos), altos e desiguais, cada um caindo para trás */
    const cristaM = lim(uni(0.7, ell([0, -1.2, 2.18], [0.46, 1.0, 0.5]), ell([0.08, -3.3, 2.1], [0.42, 0.95, 0.46]),
      ell([0, -5.35, 1.86], [0.38, 0.85, 0.4]), ell([0, -7.2, 1.5], [0.34, 0.6, 0.34])),
      [-0.7, -7.9, 1.0], [0.7, -0.05, 3.1], 0.8);
    /* crista intermédia (articulares fundidos) e crista lateral (transversos): cordões baixos */
    const cristaI = lim(uni(0.7, cr(1.7, -0.9, 1.65, -1.4, 0.45, -0.2), cr(1.5, -3.3, 1.42, -3.8, 0.42, -0.2)),
      [0.8, -4.3, 1.2], [2.2, -0.4, 2.85], 0.8);
    const cristaL = lim(uni(0.7, cr(4.75, -1.8, 4.65, -2.5, 0.48, -0.34), cr(4.5, -3.5, 4.3, -4.3, 0.44, -0.32), cr(3.9, -5.6, 3.6, -6.4, 0.4, -0.28), cr(3.15, -7.4, 2.95, -8.0, 0.36, -0.22)),
      [2.4, -8.45, 0.0], [5.3, -1.0, 2.6], 0.8);
    /* processo articular superior de S1 (abraça por fora o articular inferior de L5) e o "chifre" póstero-superior
       da massa lateral, que continua para baixo na crista lateral */
    const sapB = [enc[0] + 0.55, 1.0, enc[2] - 0.75], sapT = [enc[0] + 0.85, enc[1] + 0.75, enc[2] - 0.25];
    const topoS = lim(uni(0.4, cap(sapB, sapT, 0.75, 0.5), sph([sapT[0] + 0.3, sapT[1] - 0.5, sapT[2] + 0.3], 0.34), cap([5.0, 1.2, 1.6], [4.9, -0.5, 1.75], 1.05, 0.85)),
      [1.0, -1.4, 0.4], [6.2, Math.max(2.3, sapT[1] + 0.6), Math.max(2.7, sapT[2] + 0.7)], 0.8);
    /* cóccix: quatro peças fundidas num triângulo achatado (base larga com cornos, ponta estreita), curvado para a
       frente; cornos sacrais */
    const finos = Q >= 0.8 ? [cap([0.8, -10.45, -1.15], [1.3, -10.75, -1.45], 0.3, 0.24), cap([0.55, -9.9, -0.6], [0.62, -10.7, -1.05], 0.26, 0.22),
      cap([0.8, -8.3, zd(0.8, -8.3) - 0.1], [0.75, -9.6, zd(0.75, -9.6) - 0.05], 0.3, 0.24)] : [];        // cornos: finos demais para a malha grossa
    const coccix = lim(Q >= 0.8 ? uni(0.4, uni(0.6, ell([0, -10.9, -1.7], [0.98, 0.78, 0.5]), ell([0, -11.7, -2.32], [0.78, 0.68, 0.45]),
      ell([0, -12.38, -2.88], [0.58, 0.6, 0.41]), ell([0, -12.95, -3.36], [0.4, 0.46, 0.35])), ...finos) :
      uni(0.5, cap([0, -10.2, -1.2], [0, -11.0, -1.8], 0.85, 0.75), cap([0, -11.0, -1.8], [0, -12.0, -2.6], 0.75, 0.6), cap([0, -12.0, -2.6], [0, -12.8, -3.25], 0.6, 0.45)),
      [-1.1, -13.5, -3.9], [1.6, -7.9, 1.2], 0.7);
    const cristas = lim(uni(0.45, cristaM, cristaI, cristaL), [-0.7, -8.5, 0.0], [5.3, 0.0, 3.4], 0.85);
    let f = uni(0.2, uni(0.45, uni(0.3, base, corpoS1), cristas, topoS), coccix);
    /* escavações, agrupadas por região (cada grupo só é avaliado perto da sua caixa):
       forames sacrais (4 pares, em funil; atravessam do dorso à face pélvica) */
    const caixaE = (c, r) => [[c[0] - r[0], c[1] - r[1], c[2] - r[2]], [c[0] + r[0], c[1] + r[1], c[2] + r[2]]];
    const oco = (c, r) => { const q = caixaE(c, r); return lim(ell(c, r), q[0], q[1], 0.5); };
    /* cada forame posterior é um funil OBLÍQUO, que entra para a frente e para dentro (rumo ao canal): visto de três
       quartos por trás, o do lado de cá mostra o fundo escuro e o do lado de lá só a parede iluminada — como na
       referência, que deixa ver dois funis de um lado e nenhum do outro. Os anteriores são covas na face pélvica. */
    const furos = [], FUR = [[3.5, -2.3, 0.37], [3.15, -4.75, 0.37], [2.6, -6.85, 0.33], [1.9, -8.5, 0.27]];
    for (const [fx, fy, fr] of FUR){
      const z0 = zd(fx, fy), zv = ZV(fy) - 0.022 * fx * fx, e = z0 - zv, d = Math.min(1.4, 0.4 * e), kx = d / 1.5;   // e = espessura do osso ali (os dois lados não se encontram)
      furos.push(lim(S.union(
        uni(0.2, cap([fx + 0.33, fy + 0.14, z0 + 0.5], [fx - 1.0 * kx, fy + 0.1, z0 - d], fr, fr * 0.8), cap([fx + 0.3, fy - 0.26, z0 + 0.5], [fx - 1.0 * kx, fy - 0.15, z0 - d], fr * 0.85, fr * 0.7)),
        cap([fx - 0.2, fy, zv - 0.6], [fx - 0.35, fy, zv - 0.1 + Math.min(0.5, 0.12 * (e - 1.2))], fr * 0.85)),
        [fx - 1.8, fy - fr - 0.5, zv - 1.1], [fx + 1.1, fy + fr + 0.5, z0 + 1.0], 0.45));
    }
    f = sub(f, lim(S.union(...furos), [0.0, -9.4, -4.2], [4.7, -1.4, 3.3], 0.5), 0.2);
    /* dorso: duas fossas laterais (atrás da face auricular) */
    f = sub(f, lim(S.union(oco([5.9, -2.0, zd(5.9, -2.0) + 0.6], [1.35, 1.6, 1.15]), oco([5.2, -4.5, zd(5.2, -4.5) + 0.6], [1.1, 1.25, 0.85])),
      [4.0, -5.9, 0.0], [7.3, -0.4, 3.3], 0.5), 0.3);
    /* topo: sela entre o articular e o chifre, abertura dorsal do canal (janela entre L5 e S1) e faceta para L5 */
    f = sub(f, lim(S.union(oco([3.5, 2.15, 1.5], [1.05, 1.05, 2.3]), oco([0, 1.3, 2.45], [2.35, 2.1, 1.5]),
      lim(cap(mais(enc, [0, 1, 0.05], 1.4), mais(enc, [0, 1, 0.05], -0.35), 0.52), [enc[0] - 0.6, enc[1] - 1.0, enc[2] - 0.6], [enc[0] + 0.6, enc[1] + 2.0, enc[2] + 0.7], 0.4)),
      [-2.4, -0.9, -0.8], [4.6, 3.6, 4.4], 0.5), 0.25);
    /* canal sacral e hiato (com malha grossa o hiato deixaria paredes finas demais: fica de fora) */
    const canalS = cap([0, 2.6, 1.45], [0, -4.6, 0.95], 0.45, 0.34);
    f = sub(f, lim(Q >= 0.8 ? uni(0.2, canalS, ell([0, -9.0, zd(0, -9.0) + 0.2], [0.5, 0.95, 0.55])) : canalS, [-0.7, -10.1, -0.6], [0.7, 3.3, 2.4], 0.4), 0.15);
    return {f: sim(f), min: [-8.0, -14.0, -5.2], max: [8.0, 4.0, 4.0], cell: 0.28, qe: 1.15, R: 2.8, h: 3.0, hb: 1.5, sp: [-0.6, 3.4], tp: [7.0, 1.0, -1.0],
      zc: 1.45, rc: 0.45, ZD,
      /* cor pintada: penumbra na fossa atrás da face auricular (na prancha é uma mancha cinza sobre a asa) e fundo
         escuro nos funis dos forames posteriores (a oclusão do molde não chega a escurecê-los) */
      pinta: (pos, nor, cor) => { for (let i = 0; i < cor.length; i += 3){ const x = Math.abs(pos[i]), y = pos[i + 1], z = pos[i + 2];
        if (x > 4.0 && y < 0.9 && y > -3.2 && z > -1.9){ const dx = (x - 6.2) / 2.0, dy = (y + 1.2) / 1.9, r2 = dx * dx + dy * dy; if (r2 < 1){ const w = 0.5 * (1 - r2) * (1 - r2) * EV.smoothstep(-1.9, -0.7, z); cor[i] *= 1 - w; cor[i + 1] *= 1 - w; cor[i + 2] *= 1 - 0.9 * w; } }
        let funil = false; for (let q = 0; q < 4 && !funil; q++){ const ax = x - FUR[q][0] + 0.3, ay = y - FUR[q][1]; funil = ax * ax + ay * ay < 1.1; }   // só dentro dos funis (não nas faces laterais do ápice)
        if (funil && nor[i + 2] > -0.5){ const z0 = zd(x, y), e = z0 - (ZV(y) - 0.022 * x * x), d = z0 - z; if (d > 0.3 && d < 0.72 * e){ const w = 0.8 * EV.smoothstep(0.2, 0.62, d); cor[i] *= 1 - w; cor[i + 1] *= 1 - w; cor[i + 2] *= 1 - w; } } } },
      disco: {rx: 2.7, rz: 1.85, flat: 0.2, e: 1, base: false}, aoR: 2.2, aoS: 2.2, aoC: [0.38, 0.35, 0.31]};
  }

  /* --------------------------------------------------------- malha de um molde */
  const agora = () => (window.performance && performance.now ? performance.now() : Date.now());
  const tempos = group.userData.ms = {}, contas = group.userData.tri = {};   // ms e triângulos por molde (diagnóstico)
  const fazMolde = (m, nome) => {
    const t0 = agora();
    const g = EV.mesh.fromSDF(m.f, {min: m.min, max: m.max, cell: celQ(m.cell, m.qe), ao: true, aoRadius: m.aoR || 1.1, aoStrength: m.aoS || 1.25, aoColor: m.aoC || AO});
    const pos = m.pos = g.attributes.position.array, nor = m.nor = g.attributes.normal.array, cor = m.cor = g.attributes.color.array;
    /* faces viradas para baixo um pouco mais escuras e frias (a sombra suave, acinzentada, do render de atlas) */
    for (let i = 0; i < nor.length; i += 3){ const w = EV.smoothstep(0.15, -0.85, nor[i + 1]) * 0.9; cor[i] *= 1 - 0.20 * w; cor[i + 1] *= 1 - 0.21 * w; cor[i + 2] *= 1 - 0.13 * w; }
    /* `sombra` = [z0, z1, y0, y1, força]: o alto do arco posterior fica na sombra da vértebra de cima (que o cobre
       como uma telha) — a oclusão do molde não enxerga as vizinhas */
    if (m.sombra){ const q = m.sombra, k = q[5] || [0.85, 0.9, 1.15];
      for (let i = 0; i < pos.length; i += 3){ const w = EV.smoothstep(q[0], q[1], pos[i + 2]) * EV.smoothstep(q[2], q[3], pos[i + 1]) * q[4]; cor[i] *= 1 - k[0] * w; cor[i + 1] *= 1 - k[1] * w; cor[i + 2] *= 1 - k[2] * w; } }
    /* `frente` (torácicas): a face anterior do corpo fica na penumbra de dentro do gradil — vista de frente, por
       entre as costelas, ela não pode sair mais clara que as costelas à sua frente */
    if (m.frente) for (let i = 0; i < pos.length; i += 3){ const w = EV.smoothstep(0.1, -0.7, nor[i + 2]) * (1 - EV.smoothstep(m.zc - 0.9, m.zc, pos[i + 2])) * m.frente; cor[i] *= 1 - w; cor[i + 1] *= 1 - w; cor[i + 2] *= 1 - 0.9 * w; }
    if (m.pinta) m.pinta(pos, nor, cor);
    /* índices sem o miolo das faces de cima e de baixo do corpo: ficam cobertas pelo anel do disco, ninguém as vê */
    let idx = g.index.array;
    if (m.disco){
      const d = m.disco, ix = 1 / (d.rx * (d.e < 1 ? 0.66 : 0.76)), iz = 1 / (d.rz * (d.e < 1 ? 0.66 : 0.76)), izp = iz / (1 - d.flat), yl = m.hb - 0.09, out = new Uint32Array(idx.length);
      const dentro = v => { const y = pos[v * 3 + 1]; if (!((y > yl && d.topo !== false) || (y < -yl && d.base !== false))) return false; const x = pos[v * 3] * ix, z = pos[v * 3 + 2] * (pos[v * 3 + 2] > 0 ? izp : iz); return x * x + z * z < 1; };
      let n = 0;
      for (let i = 0; i < idx.length; i += 3){ const a = idx[i], b = idx[i + 1], c = idx[i + 2]; if (dentro(a) && dentro(b) && dentro(c)) continue; out[n++] = a; out[n++] = b; out[n++] = c; }
      idx = out.subarray(0, n);
    }
    m.idx = idx; m.nv = pos.length / 3;
    contas[nome] = idx.length / 3;
    tempos[nome] = Math.round(agora() - t0);
    return m;
  };
  const M = {sacro: null};                                         // o sacro depende de L5 (abaixo)
  M.lombar = fazMolde(moldeLombar({}), 'lombar');
  M.l5 = fazMolde(moldeLombar({curto: true}), 'l5');
  M.torA = fazMolde(moldeToracico({R: 1.44, h: 2.19, sp: [-1.65, 5.0], tp: [3.62, 0.3, 2.4], cell: 0.3, qe: 1.1, crista: 0.35, tpExt: 0.5, semJanelaEmCima: true}), 'torA');
  M.torM = fazMolde(moldeToracico({R: 1.70, h: 2.52, sp: [-3.0, 5.1], tp: [3.4, 0.3, 2.6], crista: 0.45}), 'torM');
  M.torB = fazMolde(moldeToracico({R: 1.94, h: 2.82, sp: [-1.2, 5.7], tp: [2.6, 0.1, 2.3], crista: 0.5, tpExt: 0.6}), 'torB');
  M.cerv = fazMolde(moldeCervical({R: 0.92, h: 1.74, sp: [-0.6, 4.1], tp: [3.05, 0, 0.2], bifido: true}), 'cerv');
  M.c7 = fazMolde(moldeCervical({R: 1.05, h: 1.99, sp: [-0.65, 5.5], tp: [3.5, 0, 0.7], bifido: false, xp: 2.1, baixo: 0.3, alto: 0.16}), 'c7');
  M.atlas = fazMolde(moldeAtlas(), 'atlas');
  M.axis = fazMolde(moldeAxis(), 'axis');
  const moldeDe = n => n === 'C1' ? M.atlas : n === 'C2' ? M.axis : n === 'C7' ? M.c7 : n[0] === 'C' ? M.cerv : n === 'L5' ? M.l5 :
    n[0] === 'L' ? M.lombar : n === 'S1' ? M.sacro : (+n.slice(1) <= 4 ? M.torA : +n.slice(1) <= 9 ? M.torM : M.torB);

  /* ------------------------------------------------- malhas fundidas (uma por material)
     Cada nível é assado em coordenadas do mundo dentro de um só buffer: a coluna inteira são 2 chamadas de desenho
     (osso; discos e ligamentos) em vez de uma por vértebra. */
  const novoLote = () => ({pos: [], nor: [], cor: [], idx: [], nv: 0, ni: 0});
  const junta = (lote, P, N, C, I) => { lote.pos.push(P); lote.nor.push(N); lote.cor.push(C); lote.idx.push(I, lote.nv); lote.nv += P.length / 3; lote.ni += I.length; };
  const juntaGeom = (lote, g) => junta(lote, g.attributes.position.array, g.attributes.normal.array, g.attributes.color.array, g.index.array);
  const fecha = (lote, mat, nome, sombra) => {
    const P = new Float32Array(lote.nv * 3), N = new Float32Array(lote.nv * 3), C = new Float32Array(lote.nv * 3), I = new Uint32Array(lote.ni);
    for (let i = 0, o = 0, k = 0; i < lote.pos.length; i++){
      P.set(lote.pos[i], o); N.set(lote.nor[i], o); C.set(lote.cor[i], o); o += lote.pos[i].length;
      const ix = lote.idx[2 * i], b = lote.idx[2 * i + 1]; for (let j = 0; j < ix.length; j++) I[k++] = ix[j] + b;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3));
    g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere();
    const malha = new T.Mesh(g, mat); malha.castShadow = sombra !== false; malha.receiveShadow = true; malha.name = nome; group.add(malha);
    return malha;
  };
  const loteOsso = novoLote(), loteMole = novoLote(), loteAtlas = novoLote();
  /* faixa com espessura (ligamentos, membranas): R × C quadros de cada lado e uma parede em volta. pt(u, w) e
     nr(u, w) devolvem Vector3 (ponto do plano médio e normal do lado de fora). Bem mais leve que EV.mesh.sheet. */
  const faixa = (pt, nr, esp, R, C, cr, cg, cb) => {
    const n1 = (R + 1) * (C + 1), P = new Float32Array(n1 * 6), N = new Float32Array(n1 * 6), K = new Float32Array(n1 * 6), I = [];
    for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++){
      const p = pt(i / R, j / C), px = p.x, py = p.y, pz = p.z, n = nr(i / R, j / C), il = 1 / (n.length() || 1), nx = n.x * il, ny = n.y * il, nz = n.z * il, a = (i * (C + 1) + j) * 3, b = a + n1 * 3, h = esp * 0.5;
      P[a] = px + nx * h; P[a + 1] = py + ny * h; P[a + 2] = pz + nz * h; N[a] = nx; N[a + 1] = ny; N[a + 2] = nz;
      P[b] = px - nx * h; P[b + 1] = py - ny * h; P[b + 2] = pz - nz * h; N[b] = -nx; N[b + 1] = -ny; N[b + 2] = -nz;
      K[a] = K[b] = cr === undefined ? 1 : cr; K[a + 1] = K[b + 1] = cg === undefined ? 1 : cg; K[a + 2] = K[b + 2] = cb === undefined ? 1 : cb;
    }
    const o = (i, j) => i * (C + 1) + j, q = (i, j) => o(i, j) + n1;
    /* orientação: (dP/du × dP/dw) · n > 0 → a ordem (u, w) já olha para fora */
    const a0 = 0, a1 = o(1, 0) * 3, a2 = o(0, 1) * 3, ux = P[a1] - P[a0], uy = P[a1 + 1] - P[a0 + 1], uz = P[a1 + 2] - P[a0 + 2], wx = P[a2] - P[a0], wy = P[a2 + 1] - P[a0 + 1], wz = P[a2 + 2] - P[a0 + 2];
    const inv = (uy * wz - uz * wy) * N[0] + (uz * wx - ux * wz) * N[1] + (ux * wy - uy * wx) * N[2] < 0;
    const tri = (a, b, c, v) => { if (v) I.push(a, c, b); else I.push(a, b, c); };
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++){
      tri(o(i, j), o(i + 1, j), o(i + 1, j + 1), inv); tri(o(i, j), o(i + 1, j + 1), o(i, j + 1), inv);
      tri(q(i, j), q(i + 1, j), q(i + 1, j + 1), !inv); tri(q(i, j), q(i + 1, j + 1), q(i, j + 1), !inv);
    }
    const parede = (a, b) => { I.push(a, b, b + n1, a, b + n1, a + n1, a, b + n1, b, a, a + n1, b + n1); };   // dos dois lados (poucas faces)
    for (let j = 0; j < C; j++){ parede(o(0, j), o(0, j + 1)); parede(o(R, j), o(R, j + 1)); }
    for (let i = 0; i < R; i++){ parede(o(i, 0), o(i + 1, 0)); parede(o(i, C), o(i + 1, C)); }
    return {P, N, K, I: new Uint32Array(I)};
  };
  const juntaFaixa = (lote, g) => junta(lote, g.P, g.N, g.K, g.I);

  /* ------------------------------------------------- cópia deformada por nível */
  const matOsso = EV.mats.bone();
  const niveis = {};
  const ramp = t => t <= 0 ? 0 : t >= 1 ? t : t * t * (2 - t);              // começa suave, depois linear
  const dramp = t => t <= 0 ? 0 : t >= 1 ? 1 : 4 * t - 3 * t * t;
  const _m4 = new T.Matrix4();
  function instanciar(nome){
    const v = EV.spine.v(nome), m = moldeDe(nome);
    const inv = v.quat.clone().invert(), loc = p => p.clone().sub(v.pos).applyQuaternion(inv);
    const sx = v.bodyR / m.R, sy = v.height / m.h, sz = sx;
    const rec = niveis[nome] = {v, m, sx, sy, sz};
    const P0 = m.pos, N0 = m.nor, n = P0.length, P = new Float32Array(n), N = new Float32Array(n);
    const e = _m4.makeRotationFromQuaternion(v.quat).elements, ox = v.pos.x, oy = v.pos.y, oz = v.pos.z;
    if (nome === 'S1'){
      for (let i = 0; i < n; i += 3){
        const x = P0[i], y = P0[i + 1], z = P0[i + 2], a = N0[i], b = N0[i + 1], c = N0[i + 2];
        P[i] = e[0] * x + e[4] * y + e[8] * z + ox; P[i + 1] = e[1] * x + e[5] * y + e[9] * z + oy; P[i + 2] = e[2] * x + e[6] * y + e[10] * z + oz;
        N[i] = e[0] * a + e[4] * b + e[8] * c; N[i + 1] = e[1] * a + e[5] * b + e[9] * c; N[i + 2] = e[2] * a + e[6] * b + e[10] * c;
      }
    } else {
      const spT = loc(v.spinousTip), tpT = loc(v.tpTip(1));
      const dsy = spT.y - sy * m.sp[0], dsz = spT.z - sz * m.sp[1];
      const dtx = tpT.x - sx * m.tp[0], dty = tpT.y - sy * m.tp[1], dtz = tpT.z - sz * m.tp[2];
      const z0 = m.spZ[0], iz = 1 / (m.spZ[1] - m.spZ[0]), x0 = m.tpX[0], ix = 1 / (m.tpX[1] - m.tpX[0]), jz = m.tpZ;
      for (let i = 0; i < n; i += 3){
        const x = P0[i], y = P0[i + 1], z = P0[i + 2], sg = x < 0 ? -1 : 1;
        const ts = (z - z0) * iz, ws = ramp(ts), wsz = dramp(ts) * iz;                  // espinhoso: peso e derivada em z
        const tt = (sg * x - x0) * ix;
        let wt = ramp(tt), gx = dramp(tt) * ix * sg, gz = 0;                             // transverso: peso e gradiente
        if (jz && wt > 0){ const u = EV.clamp((z - jz[0]) / (jz[1] - jz[0]), 0, 1), j = u * u * (3 - 2 * u), dj = 6 * u * (1 - u) / (jz[1] - jz[0]); gz = wt * dj; gx *= j; wt *= j; }
        const ex = sg * dtx;
        const lx = sx * x + ex * wt, ly = sy * y + dsy * ws + dty * wt, lz = sz * z + dsz * ws + dtz * wt;
        /* normal: transposta inversa do jacobiano J = S + δs ⊗ ∇ws + δt ⊗ ∇wt */
        const a0 = sx + ex * gx, a2 = ex * gz, b0 = dty * gx, b2 = dsy * wsz + dty * gz, c0 = dtz * gx, c2 = sz + dsz * wsz + dtz * gz;
        const nx = N0[i], ny = N0[i + 1], nz = N0[i + 2];
        /* linhas a = (a0, 0, a2), b = (b0, sy, b2), c = (c0, 0, c2): n' = (b×c·n, c×a·n, a×b·n) */
        let X = (sy * c2) * nx + (b2 * c0 - b0 * c2) * ny + (-sy * c0) * nz;
        let Y = (c2 * a0 - c0 * a2) * ny;
        let Z = (-a2 * sy) * nx + (a2 * b0 - a0 * b2) * ny + (a0 * sy) * nz;
        const il = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); X *= il; Y *= il; Z *= il;
        P[i] = e[0] * lx + e[4] * ly + e[8] * lz + ox; P[i + 1] = e[1] * lx + e[5] * ly + e[9] * lz + oy; P[i + 2] = e[2] * lx + e[6] * ly + e[10] * lz + oz;
        N[i] = e[0] * X + e[4] * Y + e[8] * Z; N[i + 1] = e[1] * X + e[5] * Y + e[9] * Z; N[i + 2] = e[2] * X + e[6] * Y + e[10] * Z;
      }
    }
    junta(nome === 'C1' ? loteAtlas : loteOsso, P, N, m.cor, m.idx);
    return rec;
  }
  const L = EV.spine.levels;
  let tm = agora();
  const marca = k => { const t = agora(); tempos[k] = Math.round(t - tm); tm = t; };
  L.forEach(n => { if (n !== 'S1') instanciar(n); });
  marca('niveis');
  { /* ponta do processo articular inferior de L5, levada para o referencial de S1 */
    const l5 = niveis.L5, s1 = EV.spine.v('S1');
    const p = l5.v.local(1.75 * l5.sx, -2.2 * l5.sy, 3.3 * l5.sz).sub(s1.pos).applyQuaternion(s1.quat.clone().invert());
    M.sacro = fazMolde(moldeSacro([p.x, p.y, p.z]), 'sacro');
    tm = agora(); instanciar('S1');
  }

  /* ---------------------------------------------------------------------- discos
     Anel entre a face inferior do corpo de cima e a face superior do de baixo, com o contorno das duas faces e um
     leve abaulamento no meio (os torácicos ficam rentes ao corpo, sem abaular). */
  function disco(a, b){
    const N = Math.max(12, Math.round(24 * Q * Q)), R5 = 5, pos = new Float32Array(N * R5 * 3), cor = new Float32Array(N * R5 * 3), idx = [];
    const borda = (r, th, k, y) => {
      const d = r.m.disco, c = Math.cos(th), s = Math.sin(th), e = d.e;
      const x = d.rx * Math.sign(c) * Math.pow(Math.abs(c), e), z = d.rz * Math.sign(s) * Math.pow(Math.abs(s), e) * (1 - d.flat * Math.pow(Math.max(0, s), 3));
      return r.v.local(x * k * r.sx, y, z * k * r.sz);
    };
    const ya = -a.m.hb * a.sy, yb = b.m.hb * b.sy, tons = [0.62, 0.86, 1, 0.86, 0.62];
    const ka = a.m.disco.k || 0.985, kb = b.m.disco.k || 0.985, bojo = Math.min(a.m.disco.bojo || 1.04, b.m.disco.bojo || 1.04), tor = a.v.region === 'T' || b.v.region === 'T';
    for (let j = 0; j < N; j++){
      const th = j / N * Math.PI * 2;
      const p0 = borda(a, th, 0.84, ya + 0.14), p1 = borda(a, th, ka, ya), p3 = borda(b, th, kb, yb), p4 = borda(b, th, 0.84, yb - 0.14);
      const c1 = borda(a, th, 0, ya), c3 = borda(b, th, 0, yb), cm = c1.clone().lerp(c3, 0.5);
      const p2 = p1.clone().lerp(p3, 0.5).sub(cm).multiplyScalar(bojo).add(cm);
      const fr = tor ? 1 - 0.3 * Math.max(0, -Math.sin(th)) : 1;                          // de frente, dentro do gradil: penumbra
      [p0, p1, p2, p3, p4].forEach((p, k) => { const o = (k * N + j) * 3; pos[o] = p.x; pos[o + 1] = p.y; pos[o + 2] = p.z; cor[o] = cor[o + 1] = cor[o + 2] = tons[k] * fr; });
    }
    for (let k = 0; k < R5 - 1; k++) for (let j = 0; j < N; j++){
      const j2 = (j + 1) % N, A = k * N + j, B = k * N + j2, C = (k + 1) * N + j, D = (k + 1) * N + j2;
      idx.push(A, B, C, B, D, C);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(cor, 3));
    g.setIndex(idx); g.computeVertexNormals();
    juntaGeom(loteMole, g);
  }
  for (let i = 1; i < L.length - 1; i++) disco(niveis[L[i]], niveis[L[i + 1]]);       // C2/C3 … L5/S1 (entre atlas e áxis não há disco)
  marca('discos');

  /* membrana atlantoaxial posterior: fecha o vão entre o arco do atlas e as lâminas do áxis. Estreita e escura
     (está na sombra do occipital e do arco): só um traço entre os dois ossos, não uma faixa amarela. */
  {
    const a = niveis.C1, b = niveis.C2, nz = new T.Vector3(0, 0, 1).applyQuaternion(b.v.quat), nx = new T.Vector3(1, 0, 0).applyQuaternion(b.v.quat), tmp = new T.Vector3();
    const zA = x => 2.08 - 0.22 * x * x, zB = x => 2.22 - 0.5 * Math.abs(x);
    juntaFaixa(loteMole, faixa((u, w) => { const x = (2 * w - 1) * 1.15; return a.v.local(x, -0.3, zA(x)).lerp(b.v.local(x, 0.5, zB(x)), u); },
      (u, w) => tmp.copy(nz).addScaledVector(nx, 0.5 * (2 * w - 1)), 0.24, 2, 4, 0.36, 0.34, 0.30));
  }

  /* ---------------------------------------------------------- ligamentos lombares
     Ligamento amarelo (entre as lâminas, estreito e na penumbra) e interespinhoso (entre os espinhosos) de L1/L2 a
     L4/L5: as zonas creme-amareladas que a referência mostra entre as vértebras lombares, junto dos espinhosos. */
  {
    const tmp = new T.Vector3();
    for (let i = L.indexOf('L1'); i < L.indexOf('L5'); i++){
      const a = niveis[L[i]], b = niveis[L[i + 1]];
      const zLam = x => 3.7 - 0.445 * Math.abs(x);                  // plano médio da lâmina no molde lombar
      const na = new T.Vector3(0, 0, 1).applyQuaternion(a.v.quat), nxa = new T.Vector3(1, 0, 0).applyQuaternion(a.v.quat);
      juntaFaixa(loteMole, faixa((u, w) => { const x = (2 * w - 1) * 1.1, pa = a.v.local(x * a.sx, -1.3 * a.sy, zLam(x) * a.sz), pb = b.v.local(x * b.sx, 0.45 * b.sy, zLam(x) * b.sz); return pa.lerp(pb, u); },
        (u, w) => tmp.copy(na).addScaledVector(nxa, 0.4 * (w < 0.5 ? -1 : 1) * Math.min(1, Math.abs(2 * w - 1) * 4)), 0.3, 2, 4, 0.8, 0.78, 0.72));
      const yb0 = b.m === M.l5 ? 0.35 : 0.5;
      juntaFaixa(loteMole, faixa((u, w) => { const pa = a.v.local(0, (-1.55 - 0.7 * w) * a.sy, EV.lerp(3.95, a.m.sp[1] - 0.5, w) * a.sz), pb = b.v.local(0, (yb0 - 0.6 * w) * b.sy, EV.lerp(3.95, b.m.sp[1] - 0.55, w) * b.sz); return pa.lerp(pb, u); },
        () => nxa, 0.4, 2, 3));
    }
  }

  /* ------------------------------------------------------------- canal vertebral
     Um tubo escuro por dentro do canal (saco dural): é ele que dá os vãos escuros entre as lâminas e nos forames.
     Vai na malha de osso (mesmo material, cor de vértice escura) com as normais viradas PARA DENTRO: assim não
     recebe luz direta nem brilho — fica um escuro chapado, de fundo de buraco, e não um cano lustroso. */
  {
    const pts = [], ra = [];
    L.forEach(n => {
      const r = niveis[n], k = r.m.rc * r.sx * (n === 'C1' ? 0.7 : n[0] === 'L' ? 0.76 : 0.9);   // lombar: mais fino, para não correr como mangueira por trás dos forames
      if (n === 'S1'){ pts.push(r.v.local(0, 1.2, 1.5)); ra.push(0.34); pts.push(r.v.local(0, -1.5, 1.3)); ra.push(0.25); return; }   // some dentro do canal sacral
      pts.push(r.v.local(0, n === 'C1' ? 0.1 : 0, (r.m.zt || r.m.zc) * r.sz)); ra.push(r.m.rt ? r.m.rt * r.sx : k);   // zt/rt: tubo mais fino e encostado nas lâminas
    });
    /* raio por comprimento de arco (EV.curve é parametrizada pelo comprimento) */
    const acum = [0]; for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const cv = EV.curve(pts), tot = acum[acum.length - 1];
    const raio = t => { const s = t * tot; let i = 0; while (i < acum.length - 2 && s > acum[i + 1]) i++; return EV.lerp(ra[i], ra[i + 1], EV.clamp((s - acum[i]) / (acum[i + 1] - acum[i]), 0, 1)); };
    const g = EV.mesh.tube(t => cv.at(t), {segments: Math.round(110 * Q), radial: Math.max(6, Math.round(10 * Q)), radius: raio, up: new T.Vector3(1, 0, 0)});
    /* cor por vértice: oliva-acinzentado no pescoço (os vãos cervicais da referência são sombra, não buraco) e
       escuro do tórax para baixo */
    { const uv = g.attributes.uv.array, nor = g.attributes.normal.array, cor = new Float32Array(g.attributes.position.count * 3), c0 = EV.srgb(0x6b6163), cc = EV.srgb(0x8a8272),
        t7 = acum[L.indexOf('C7')] / tot;
      for (let i = 0, j = 0; i < cor.length; i += 3, j += 2){
        const kc = 1 - EV.smoothstep(t7, t7 + 0.04, uv[j]);
        cor[i] = EV.lerp(c0.r, cc.r, kc); cor[i + 1] = EV.lerp(c0.g, cc.g, kc); cor[i + 2] = EV.lerp(c0.b, cc.b, kc);
        nor[i] = -nor[i]; nor[i + 1] = -nor[i + 1]; nor[i + 2] = -nor[i + 2]; }
      g.setAttribute('color', new T.BufferAttribute(cor, 3)); }
    juntaGeom(loteOsso, g);
    contas.canal = g.index.count / 3;
  }
  /* janela interlaminar lombossacra: membrana cinza-clara, um pouco recuada, entre a borda de baixo do arco de L5 e
     o dorso do sacro (na referência é um oval grande e liso logo abaixo de L5) */
  {
    const a = niveis.L5, b = niveis.S1, tmp = new T.Vector3(), nz = new T.Vector3(0, 0, 1).applyQuaternion(b.v.quat);
    juntaFaixa(loteOsso, faixa((u, w) => { const x = (2 * w - 1) * 2.4, k = 1 - 0.3 * x * x / 5.76;
        const pa = a.v.local(x * 0.8, -0.6 * a.sy, (3.5 - 0.445 * Math.abs(x * 0.8)) * a.sz), pb = b.v.local(x, -1.1 * k, b.m.ZD(-1.0) - 0.45 - 0.03 * x * x);
        return pa.lerp(pb, u).addScaledVector(nz, 0.1 * Math.sin(Math.PI * u) * k); },
      () => tmp.copy(nz), 0.22, 4, 6, 0.52, 0.53, 0.57));
  }
  fecha(loteOsso, matOsso, 'ossos');
  fecha(loteAtlas, matOsso, 'atlas').receiveShadow = false;         // a sombra do occipital vai pintada (ver moldeAtlas)
  fecha(loteMole, EV.mats.cartilage({color: EV.srgb(0xdccb8c)}), 'discos e ligamentos');
  contas.mole = loteMole.ni / 3;

  marca('ligamentos+canal+fusao');
  return {group};                                                     // estático
});
})();
