/* Peça `serratus` — serrátil anterior dos dois lados.
   Nove digitações ("dedos") gordas, das costelas 1–9 à face costal da borda medial da escápula. Cada dedo é uma
   malha própria: ventre em forma de salsicha achatada (fundo quase plano deitado sobre o gradil, dorso em
   superelipse) com a ponta rombuda onde a prancha mostra o fim do dedo e, dali, uma lingueta chata em dente de serra
   colada à costela até a origem verdadeira (az 118–131°, perto da junção costocondral, atrás do horizonte da câmera
   ref). O trajeto corre na superfície externa do gradil em coordenadas cilíndricas (azimute θ, altura y): reta em
   (θ, y) — uma hélice — com uma barriga opcional. Nos movimentos a ponta acompanha a corda origem→inserção, de modo
   que o dedo inteiro encurta (e engrossa) sem virar toco nem cordão quando a escápula vai para a frente.
   Os dedos de cima (1–5) correm quase horizontais e paralelos por baixo da escápula; os de baixo (6–9) convergem
   em leque, lado a lado, para o ângulo inferior. Os dedos 1–2 são fitas deitadas sobre a cúpula do tórax.
   Debaixo da lâmina o dorso é "prensado" pelo osso: cada vértice é limitado pela face costal da escápula (modelo
   analítico no referencial local, que acompanha todos os movimentos); no fim, o dedo sobe do gradil até a
   inserção, na face costal junto da borda medial. A cor de vértice leva, a cada update, a sombra de contato da
   escápula (faixa escura junto da borda lateral e do ângulo inferior, como na prancha).
   Os dois lados usam a MESMA geometria (o esquerdo é a malha espelhada em X), reescrita no lugar em `update`. */
(() => {
EV.register('serratus', ({THREE, EV, quality}) => {
  const clamp = EV.clamp, lerp = EV.lerp, sst = EV.smoothstep;
  const group = new THREE.Group();
  const V3 = () => new THREE.Vector3();
  const L = EV.scap.L, KS = -L.infAngle.y / 13.4;                     // escala da escápula (medidas nominais → cm)

  /* ------------------------------------------------------------------ gradil
     eixo do tórax zc(y) (tabela; a função do core aloca) e raio do "trilho" (o gradil tratado como cilindro
     acima de T2, como faz a cinemática da escápula) */
  const ZY0 = -12, ZDY = 0.5, ZN = 170, ZT = new Float32Array(ZN);
  for (let k = 0; k < ZN; k++) ZT[k] = EV.thorax.center(ZY0 + k * ZDY).z;
  const zc = y => { const f = clamp((y - ZY0) / ZDY, 0, ZN - 1.001), k = f | 0; return ZT[k] + (ZT[k + 1] - ZT[k]) * (f - k); };
  const Y_TOP = EV.spine.v('T2').pos.y + 0.5;
  const _w = V3(), _w2 = V3();
  const railR = (th, y, st) => {
    const yc = y < Y_TOP ? y : Y_TOP, z0 = zc(yc);
    _w.set(0.01 * Math.sin(th), yc, z0 + 0.01 * Math.cos(th));
    EV.thorax.wrap(_w, 0, st, _w2);
    return Math.hypot(_w2.x, _w2.z - z0);
  };
  /* normal da superfície do trilho em (θ, y) → out. Acima de Y_TOP − 1,5 o trilho vira cilindro, mas a normal guarda a
     inclinação do alto do tórax (a cúpula), para os dedos de cima deitarem sobre ela; `tilt` (rad) inclina mais para cima */
  const railN = (th, y, st, out, tilt) => {
    const yc = y < Y_TOP - 1.5 ? y : Y_TOP - 1.5;
    _w.set(10 * Math.sin(th), yc, zc(yc) + 10 * Math.cos(th));
    EV.thorax.out(_w, st, out);
    if (tilt){ out.y += Math.tan(tilt) * Math.hypot(out.x, out.z); out.normalize(); }
    return out;
  };

  /* ---------------------------------------------------------------- escápula
     contorno da lâmina e altura da face costal em coordenadas locais NOMINAIS (cm ÷ KS) */
  let _dl = 0;                                                        // distância para dentro da borda lateral (efeito colateral de `borda`)
  const borda = (x, y) => {                                           // > 0 fora do contorno (polígono convexo)
    let d = -0.75 - x, e;
    e = -((x + 0.25) * 0.958 - y * 0.285); if (e > d) d = e;          // borda medial, parte de cima
    e = -((x + 0.75) * 0.952 + (y + 9.2) * 0.306); if (e > d) d = e;  // borda medial, parte de baixo
    e = (x - 0.85) * 0.739 - (y + 13.6) * 0.6736; _dl = -e; e -= 0.2; if (e > d) d = e;   // borda lateral
    e = (x - 1.0) * 0.199 + (y - 3.9) * 0.98; if (e > d) d = e;       // borda superior
    e = x - 10.8; if (e > d) d = e;
    return d;
  };
  /* sombra de contato da escápula sobre o serrátil: 1 longe do osso; escurece junto da borda lateral e do ângulo
     inferior (por fora, numa faixa de ~1,6 cm) e debaixo da lâmina. Acima da borda superior e junto da borda medial não
     escurece (o dedo de cima, que aparece acima da escápula, fica claro como na prancha). */
  const AO_IN = 0.58;
  const aoEscapula = (x, y) => {
    const eL = (x - 0.85) * 0.739 - (y + 13.6) * 0.6736 - 0.2, eM = -((x + 0.75) * 0.952 + (y + 9.2) * 0.306);
    const eS = (x - 1.0) * 0.199 + (y - 3.9) * 0.98, eU = -((x + 0.25) * 0.958 - y * 0.285);
    if (eS > -0.4 || eU > 0) return 1;                                  // acima da borda superior / medial de cima
    const e = (eL > eM ? eL : eM) * KS;
    return e <= 0 ? AO_IN : AO_IN + (1 - AO_IN) * sst(0.15, 1.7, e);
  };
  const zCostal = (x, y) => {                                         // chamar logo depois de borda(x, y)
    const xx = x < -1 ? -1 : x > 11 ? 11 : x, b = 1 - _dl * _dl / 2.56, cr = b > 0 ? b * b : 0;
    return -0.30 - 0.065 * xx - 0.2 * (y > 0 ? y : 0) + 0.1 * sst(-9, -13, y) - (0.12 + 0.03 * xx) * cr;
  };
  /* referencial da escápula direita num estado: origem e eixos no mundo (sem alocar) */
  const SO = V3(), SX = V3(), SY = V3(), SZ = V3(), _l = V3();
  const pegaEscapula = st => {
    EV.scap.toWorld(_l.set(0, 0, 0), 1, st, SO);
    EV.scap.toWorld(_l.set(1, 0, 0), 1, st, SX).sub(SO);
    EV.scap.toWorld(_l.set(0, 1, 0), 1, st, SY).sub(SO);
    EV.scap.toWorld(_l.set(0, 0, 1), 1, st, SZ).sub(SO);
  };

  /* -------------------------------------------------------------- digitações
     ref: onde a ponta do dedo (a origem) aparece na prancha de referência, em frações da prancha. Na construção, o
       raio da câmera 'ref' por esse ponto é cruzado com o gradil: assim as pontas caem onde a referência mostra
       mesmo que as costelas sejam retocadas. th/y: a mesma origem em coordenadas cilíndricas de repouso (azimute
       em graus, 0 = trás, 90 = lado; altura em cm) — conferência e reserva, se o raio não encontrar o gradil ali.
       Na respiração a origem acompanha a costela `rib` (os dedos da referência ficam logo abaixo da costela, no
       espaço intercostal).
     o: azimute (graus) da ORIGEM verdadeira na costela `rib`, perto da junção costocondral e atrás do horizonte da
       câmera ref. Da ponta rombuda (ref) até lá segue uma lingueta chata e estreita colada à costela; o ventre gordo
       vai da ponta à inserção. Nos movimentos a ponta desliza sobre a linha origem→ponta de modo que a lingueta e o
       ventre encurtem (ou alonguem) na mesma proporção: em repouso a ponta fica exatamente onde a referência mostra.
     tl: inclinação extra (graus) da seção para cima, sobre a cúpula do tórax (dedos de cima: fita deitada, não rolo).
     h1: dorso na inserção (padrão H1);
     hs/he: trecho do ventre (frações) em que o dorso baixa até h1 (padrão 0,5–1).
     tm/ix/iy: inserção = borda medial em tm + (ix, iy) nominais para dentro da lâmina.
     a0/a1: meia-largura na origem / na inserção; pw: expoente da cunha; sa: onde começa a afinar;
     au: fator da metade de cima (a que fica escondida debaixo do dedo vizinho); h: altura do dorso;
     bow: barriga do trajeto no meio (cm, + para cima);
     tau: inclinação da seção (rad) — cada dedo é uma telha: a borda de baixo sobe e cobre o dedo seguinte
       (plena de s = 0,25 até t1 − 0,3; zero na ponta e de t1 em diante);
     ck/cn: comprimento (× meia-largura) e expoente da ponta rombuda;
     ke: comprimento da tampa do fim (× meia-largura na inserção; sem ke, ~0,5 cm);
     fin/fs: o fim é levado à inserção real (fração fin do que falta, inteira na elevação e na protração), com peso
       crescente a partir de s = fs; fd: na elevação o alvo do fim desce fd (nominal) ao longo da lâmina. */
  const DIG = [
    {rib: 1, th: 109.0, y: 40.95, ref: null,             o: 118, tl: 20, tm: 0.03,  ix: 1.10, iy: 0.1, a0: 0.80, a1: 0.70, au: 1,    pw: 1,   h: 0.40, bow: 0,    tau: 0.04, t1: 0.55, sa: 0.3,  ck: 0.8,  cn: 2.6, ke: 0.9, fin: 0.5, fs: 0.35, fd: 0.8},
    {rib: 2, th: 105.8, y: 38.08, ref: [0.4618, 0.4270], o: 121, tl: 10, tm: 0.26,  ix: 1.3, iy: 0,    a0: 1.15, a1: 1.25, au: 1,    pw: 1,   h: 0.50, bow: 0,    tau: 0.06, t1: 0.55, sa: 0.3,  ck: 0.8,  cn: 2.6},
    {rib: 3, tom: 1.1, th: 106.4, y: 35.04, ref: [0.4858, 0.4677], o: 123, tm: 0.50,  ix: 1.3, iy: 0,    a0: 1.60, a1: 2.0,  au: 1,    pw: 1,   h: 1.00, bow: 0,    tau: 0.07, t1: 0.55, sa: 0.3,  ck: 1.0, cn: 2.2},
    {rib: 4, tom: 1.18, th: 106.4, y: 31.97, ref: [0.5080, 0.5084], o: 125, tm: 0.70,  ix: 1.3, iy: 0,    a0: 1.95, a1: 1.8,  au: 1,    pw: 1,   h: 1.05, bow: 0,    tau: 0.07, t1: 0.6,  sa: 0.3,  ck: 1.0,  cn: 2.2},
    {rib: 5, th: 108.8, y: 28.64, ref: [0.5189, 0.5509], o: 127, tm: 0.85,  ix: 1.1, iy: 0,    a0: 1.75, a1: 1.1,  au: 1,    pw: 1,   h: 1.05, bow: 0.1,  tau: 0.08, t1: 0.7,  sa: 0.35, ck: 1.0, cn: 2.2},
    {rib: 6, th: 103.9, y: 25.54, ref: [0.5170, 0.5935], o: 129, tm: 0.90,  ix: 0.9, iy: 0,    a0: 1.60, a1: 0.45, au: 1,  pw: 1.0, hs: 0.3, h1: 0.15, h: 1.05, bow: 0.5,  tau: 0, t1: 1.0,  sa: 0.06, ck: 1.0, cn: 2.2},
    {rib: 7, th:  97.9, y: 22.62, ref: [0.5142, 0.6346], o: 131, tm: 0.935, ix: 0.8, iy: 0,    a0: 1.80, a1: 0.45, au: 1,  pw: 1.3, hs: 0.2, he: 0.75, h1: 0.22, h: 1.05, bow: 0.75, tau: 0, t1: 1.0,  sa: 0.06, ck: 1.0,  cn: 2.2},
    {rib: 8, th:  90.2, y: 19.85, ref: [0.4975, 0.6800], o: 125, tm: 0.965, ix: 0.7, iy: 0.1,  a0: 1.80, a1: 0.3,  au: 1, pw: 1.0, hs: 0.2, he: 0.75, h1: 0.22, h: 0.95, bow: 0.15, tau: 0, t1: 1.0,  sa: 0.06, ck: 1.0,  cn: 2.2},
    {rib: 9, th:  91.8, y: 15.88, ref: [0.4750, 0.7220], o: 121, tm: 0.995, ix: 0.5, iy: 0.3,  a0: 1.42, a1: 0.3,  au: 1,  pw: 0.8, hs: 0.2, he: 0.75, h1: 0.22, h: 0.88, bow: -0.3, tau: 0, t1: 1.0,  sa: 0.06, ck: 1.0,  cn: 2.2}
  ];
  const ND = DIG.length;
  const MARG = 0.05, HB = 0.16, H1 = 0.30;                            // folga sobre o gradil; meia-altura do fundo; dorso na inserção
  /* lingueta (dente de serra): meia-largura na ponta do ventre (× a0) e na origem; dorso idem (cm); fundo */
  const AT1 = 0.38, AT0 = 0.14, HT1 = 0.32, HT0 = 0.12, HBT = 0.07, LB = 0.35;   // LB: peso do prolongamento do ventre na saída da lingueta
  /* câmera 'ref' (a mesma do app) e o ponto do gradil visto numa fração (fx, fy) da prancha → [θ, y] ou null */
  const camRef = (() => {
    const c = {az: 31.4, el: 8.1, dist: 110, target: [14.4, 33.5, 0], fov: 36.6, roll: 2.7}, D = Math.PI / 180, a = c.az * D, e = c.el * D;
    const cam = new THREE.PerspectiveCamera(c.fov, 876 / 1200, 1, 2000);
    cam.position.set(c.target[0] + c.dist * Math.sin(a) * Math.cos(e), c.target[1] + c.dist * Math.sin(e), c.target[2] + c.dist * Math.cos(a) * Math.cos(e));
    cam.up.set(0, 1, 0); cam.lookAt(c.target[0], c.target[1], c.target[2]); cam.rotateZ(c.roll * D);
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    return cam;
  })();
  const naVista = (fx, fy) => {
    const o = camRef.position, dir = EV.V(2 * fx - 1, 1 - 2 * fy, 0.5).unproject(camRef).sub(o).normalize(), p = V3();
    const folga = t => { p.copy(o).addScaledVector(dir, t); if (p.x <= 0) return 1; const dz = p.z - zc(p.y); return Math.hypot(p.x, dz) - railR(Math.atan2(p.x, dz), p.y, EV.REST) - MARG; };
    let ant = 1;
    for (let t = 70; t <= 170; t += 0.5){
      const c = folga(t);
      if (c <= 0 && ant > 0 && t > 70){
        let lo = t - 0.5, hi = t;
        for (let it = 0; it < 24; it++){ const m = (lo + hi) / 2; if (folga(m) > 0) lo = m; else hi = m; }
        folga((lo + hi) / 2);
        return [Math.atan2(p.x, p.z - zc(p.y)), p.y];
      }
      ant = c;
    }
    return null;
  };
  for (const d of DIG){
    const m = EV.scap.medial(d.tm), x = m.x / KS + d.ix, y = m.y / KS + d.iy;
    borda(x, y);
    d.pin = EV.V(x * KS, y * KS, (zCostal(x, y) - 0.03) * KS);        // inserção (local, cm), na face costal
    /* origem: raio da vista de referência × gradil (ou a reserva th/y) */
    d.th0 = d.th * Math.PI / 180;
    if (d.ref){ const h = naVista(d.ref[0], d.ref[1]); if (h && Math.abs(h[0] - d.th0) < 0.2 && Math.abs(h[1] - d.y) < 2){ d.th0 = h[0]; d.y = h[1]; } }
    /* ponto da costela (em repouso) no mesmo azimute da origem: é ele que leva a origem na respiração */
    d.t = 0.6; let best = 1e9;
    for (let t = 0.3; t <= 0.95; t += 0.005){ const r = EV.ribs.point(d.rib, t, 1), e = Math.abs(Math.atan2(r.x, r.z - zc(r.y)) - d.th0); if (e < best){ best = e; d.t = t; d.rth = Math.atan2(r.x, r.z - zc(r.y)); d.ry = r.y; } }
    /* origem verdadeira: o ponto da costela no azimute d.o (o fim da lingueta), logo abaixo do eixo do osso */
    best = 1e9; d.tO = 0.9;
    for (let t = 0.5; t <= 0.97; t += 0.0025){ const r = EV.ribs.point(d.rib, t, 1), th = Math.atan2(r.x, r.z - zc(r.y)), e = Math.abs(th - d.o * Math.PI / 180); if (e < best){ best = e; d.tO = t; d.rthO = th; d.ryO = r.y; } }
    d.thO = d.rthO; d.yO = d.ryO - 0.15;
    d.Rm = railR(d.th0, d.y, EV.REST); d.tlr = (d.tl || 0) * Math.PI / 180;                                  // raio típico (métrica do trajeto em θ, y)
    d.c0 = null; d.v0 = null;                                           // corda origem→inserção e vetor origem→ponta de repouso (logo abaixo)
    d.E = {tho: 0, yo: 0, thO: 0, yO: 0, thi: 0, yi: 0, px: 0, py: 0, pz: 0, gap: 0, len: 1, lt: 0, g: 1, s0: 0.5};   // extremos do trajeto no estado corrente
    d.E2 = {tho: 0, yo: 0, thO: 0, yO: 0, thi: 0, yi: 0, px: 0, py: 0, pz: 0, gap: 0, len: 1, lt: 0, g: 1, s0: 0.5};  // idem, para consultas (strain, marcador)
  }
  const _a = V3(), _b = V3(), _n = V3(), _mk = V3();
  /* extremos do trajeto do dedo d no estado st (precisa de pegaEscapula(st) antes) */
  const extremos = (d, st, E) => {
    EV.ribs.point(d.rib, d.t, 1, st, _a);                               // a ponta de repouso acompanha o ponto da costela mais próximo
    const thr = d.th0 + Math.atan2(_a.x, _a.z - zc(_a.y)) - d.rth, yr = d.y + _a.y - d.ry;
    EV.ribs.point(d.rib, d.tO, 1, st, _a);                              // …e a origem, o seu
    E.thO = d.thO + Math.atan2(_a.x, _a.z - zc(_a.y)) - d.rthO; E.yO = d.yO + _a.y - d.ryO;
    const p = d.pin, wx = SO.x + SX.x * p.x + SY.x * p.y + SZ.x * p.z, wy = SO.y + SX.y * p.x + SY.y * p.y + SZ.y * p.z, wz = SO.z + SX.z * p.x + SY.z * p.y + SZ.z * p.z;
    const dz = wz - zc(wy), rI = Math.hypot(wx, dz);
    E.thi = Math.atan2(wx, dz); E.yi = wy; E.px = wx; E.py = wy; E.pz = wz;
    /* a ponta: o vetor origem→ponta de repouso acompanha a corda origem→inserção (gira e escala com ela, como uma
       semelhança no plano (θ·Rm, y)); em repouso fica exatamente na ponta da referência e, fora dele, o dedo inteiro
       (lingueta + ventre) encurta ou alonga na mesma proporção, sem a ponta ficar para trás da inserção */
    const Rm = d.Rm;
    let vx = (thr - E.thO) * Rm, vy = yr - E.yO;
    if (d.c0){
      const cx = (E.thi - E.thO) * Rm, cy = E.yi - E.yO, c0 = d.c0;
      let sr = (cx * c0[0] + cy * c0[1]) / c0[2], si = (cy * c0[0] - cx * c0[1]) / c0[2];
      const m = Math.hypot(sr, si), mc = clamp(m, 0.55, 1.02); sr *= mc / m; si *= mc / m;
      const px = d.v0[0], py = d.v0[1]; vx = sr * px - si * py; vy = si * px + sr * py;
      vx += thr * Rm - (d.th0 + E.thO - d.thO) * Rm; vy += yr - (d.y + E.yO - d.yO);   // respiração: a costela leva a ponta
    }
    E.g = d.c0 ? Math.hypot(vx, vy) / Math.hypot(d.v0[0], d.v0[1]) : 1; E.lt = Math.hypot(vx, vy);
    E.tho = E.thO + vx / Rm; E.yo = E.yO + vy;
    E.gap = rI - railR(E.thi, wy, st);
    E.len = Math.hypot((E.tho - E.thi) * 0.5 * (rI + railR(E.tho, E.yo, st)), E.yo - E.yi) + 1e-3;
    /* reta tangente a um cilindro: a folga cresce com R·Δθ²/2 → fração do trajeto em que o dedo já saiu do gradil */
    E.s0 = clamp(1 - Math.sqrt(2 * Math.max(0, E.gap - 0.5) / rI) / (Math.abs(E.tho - E.thi) + 1e-3), 0.15, 0.85);
    return E;
  };
  /* ponto do trajeto sobre o gradil (sem a altura do dedo) → out; devolve o raio */
  const noGradil = (d, E, s, st, out) => {
    const th = lerp(E.tho, E.thi, s), y = lerp(E.yo, E.yi, s) + d.bow * 4 * s * (1 - s), r = railR(th, y, st);
    out.set(r * Math.sin(th), y, zc(y) + r * Math.cos(th));
    return th;
  };

  /* ------------------------------------------------------------------- malha */
  const q = clamp(quality, 0.3, 1);
  const NT = 2 * Math.round(7 * q), NB = Math.max(4, 2 * Math.round(3 * q)), NR = NT + NB, COLS = NR + 1;   // em volta: dorso + fundo
  const NL = Math.max(3, Math.round(5.5 * q));                       // lingueta (anéis, sem contar o polo da origem)
  const NC = Math.max(3, Math.round(6 * q)), NM = Math.max(10, Math.round(28 * q)), NE = 2, K0 = 1 + NL, ROWS = K0 + NC + NM + NE + 1;
  const VPD = ROWS * COLS, NV = VPD * ND;
  const EXP_T = 2 / 2.0, EXP_B = 2 / 2.0;                              // expoentes da superelipse do dorso e do fundo (2 = elipse: rolo redondo)
  const CU = new Float32Array(COLS), CV = new Float32Array(COLS);
  for (let j = 0; j < COLS; j++){
    const h = NB / 2;
    const phi = j <= h ? -Math.PI / 2 + j / h * Math.PI / 2 : j <= h + NT ? (j - h) / NT * Math.PI : Math.PI + (j - h - NT) / h * Math.PI / 2;
    const c = Math.cos(phi), s = Math.sin(phi), e = s >= 0 ? EXP_T : EXP_B;
    CU[j] = (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), e); CV[j] = (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), e);
    if (Math.abs(CU[j]) < 1e-6) CU[j] = 0; if (Math.abs(CV[j]) < 1e-6) CV[j] = 0;
  }
  const pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), col = new Float32Array(NV * 3), uv = new Float32Array(NV * 2);
  /* uv: u ao longo (fibras), v em volta proporcional ao arco de uma seção típica; cor: sombra nos flancos e no fundo */
  (() => {
    const arc = new Float32Array(COLS); let tot = 0;
    for (let j = 1; j < COLS; j++){ const hh = k => (CV[k] >= 0 ? 1.1 : HB) * CV[k]; tot += Math.hypot(1.5 * (CU[j] - CU[j - 1]), hh(j) - hh(j - 1)); arc[j] = tot; }
    for (let i = 0; i < ND; i++){
      const tom = DIG[i].tom || lerp(1.0, 0.9, i / (ND - 1));       // tom: dedos de cima na sombra do acrômio, compensados
      for (let k = 0; k < ROWS; k++) for (let j = 0; j < COLS; j++){
        const v = i * VPD + k * COLS + j;
        uv[v * 2 + 1] = arc[j] / tot;                                   // (u é gravado na primeira montagem, pelo comprimento em repouso)
        const occ = CV[j] < 0 ? 0.68 - 0.43 * sst(0.2, 0.9, -CV[j]) : CU[j] < 0 ? 0.68 * sst(0.3, 1, -CU[j]) : 0.4 * sst(0.6, 1, CU[j]);   // sulco: flanco de baixo mais fundo; a face de dentro (vista por entre as costelas) um pouco mais clara
        col[v * 3] = tom * (1 - occ * 0.52); col[v * 3 + 1] = tom * (1 - occ * 0.47); col[v * 3 + 2] = tom * (1 - occ * 0.36);   // sombra que não queima o matiz (o sombreado do material já tira verde e azul)
      }
    }
  })();
  const col0 = col.slice();                                           // cor de vértice sem a sombra da escápula
  const idx = new Uint16Array(ND * (ROWS - 1) * NR * 6);
  (() => { let n = 0; for (let i = 0; i < ND; i++) for (let k = 0; k < ROWS - 1; k++) for (let j = 0; j < NR; j++){
    const a = i * VPD + k * COLS + j, b = a + COLS, c = b + 1, e = a + 1;
    idx[n++] = a; idx[n++] = b; idx[n++] = c; idx[n++] = a; idx[n++] = c; idx[n++] = e; } })();
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geom.setIndex(new THREE.BufferAttribute(idx, 1));
  geom.boundingSphere = new THREE.Sphere(new THREE.Vector3(11, 30, 0), 32);

  /* anéis: centro, referencial e medidas (rascunho reaproveitado por todos os dedos) */
  const RC = new Float32Array(ROWS * 3), RN = new Float32Array(ROWS * 3), RA = new Float32Array(ROWS), RH = new Float32Array(ROWS), RB = new Float32Array(ROWS), RT = new Float32Array(ROWS), RU = new Float32Array(ROWS), RX = new Float32Array(ROWS);
  const WF = new Float32Array(ROWS), HF = new Float32Array(ROWS), QS = new Float32Array(ROWS);   // fatores das pontas e fração dentro de cada trecho
  for (let n = 0; n < ROWS; n++){
    const k = n - K0;                                                   // anéis do ventre (k ≥ 0); antes deles, a lingueta (QS = u)
    if (k < 0){ QS[n] = n / (NL + 1); WF[n] = HF[n] = 1; }
    else if (k <= NC){ const al = k / NC * Math.PI / 2, c = k === NC ? 0 : Math.cos(al); QS[n] = 1 - c; WF[n] = c; HF[n] = Math.sin(al); }   // WF guarda o cosseno: a largura da ponta depende do expoente de cada dedo
    else if (k <= NC + NM){ QS[n] = (k - NC) / NM; WF[n] = HF[n] = 1; }
    else { const be = (k - NC - NM) / NE * Math.PI / 2; QS[n] = Math.sin(be); WF[n] = HF[n] = Math.max(0, Math.cos(be)); }
  }
  let gravaUV = true;
  const montaDedo = (i, st) => {
    const d = DIG[i], E = extremos(d, st, d.E);
    /* ventre encurtado engrossa (e alarga um pouco) em vez de dobrar; alongado, afina */
    const enc = d.Lb0 ? d.Lb0 / E.len : 1, grossa = clamp(Math.pow(enc, 0.4), 0.85, 1.3), larga = clamp(Math.pow(enc, 0.15), 0.95, 1.08);
    const cf = Math.min(0.3, d.ck * d.a0 * larga / E.len), ef = d.ke ? Math.min(0.2, d.ke * d.a1 * larga / E.len) : Math.min(0.08, 0.5 / E.len), icn = 1 / d.cn;
    const subida = Math.max(0, E.gap - MARG - HB - (d.h1 || H1));                // quanto o fim precisa subir do gradil até o osso
    const s0 = E.s0;                                                   // …e de onde: o dedo larga o gradil em tangente
    /* fim levado à inserção (dedos com `fin`): subindo ao longo da normal da cúpula, o fim do dedo 1 passava do alvo e
       ficava solto acima do ângulo superior, fora do contorno do osso (aba atrás do elevador esquerdo; espinho entre a
       clavícula e a escápula na protração). Aqui o que falta da ponta natural (s = 1) até a inserção real, na face
       costal, é somado aos anéis do fim com peso suave crescente (zero antes de s = fs). Em repouso vai só a fração fin
       (a vista ref mostra, do lado direito, uma fita do dedo 1 acima da borda superior, sob a clavícula); com a escápula
       subindo ou indo para a frente o fim vai inteiro à inserção (ali ele saía como placa ou espinho). Na elevação o
       alvo ainda desce fd (nominal) ao longo da lâmina: com o ângulo superior acima da borda do romboide menor, o fim
       aparecia de trás, pela borda medial, no vão entre o elevador e o romboide */
    let fx = 0, fy = 0, fz = 0;
    if (d.fin){
      const th1 = noGradil(d, E, 1, st, _a); railN(th1, _a.y, st, _n, d.tlr);
      const u1 = MARG + subida, el = st.elev > 0 ? st.elev : 0, re = st.retr < 0 ? -st.retr : 0;
      const fe = d.fin + (1 - d.fin) * clamp(el + re, 0, 1), dd = -(d.fd || 0) * KS * el;
      fx = (E.px + SY.x * dd - _a.x - _n.x * u1) * fe; fy = (E.py + SY.y * dd - _a.y - _n.y * u1) * fe; fz = (E.pz + SY.z * dd - _a.z - _n.z * u1) * fe;
    }
    /* lingueta: curva de Bézier em (θ, y) da origem (u = 0) à ponta (u = 1); na ponta sai a meio caminho entre o
       prolongamento do ventre e a reta para a origem (o resto da dobra fica escondido sob a ponta rombuda) */
    const Rm = d.Rm, bx = (E.thi - E.tho) * Rm, by = E.yi - E.yo + 4 * d.bow, bl = Math.hypot(bx, by) || 1;
    const ox = (E.thO - E.tho) * Rm, oy = E.yO - E.yo, ol = Math.hypot(ox, oy) || 1;
    let tx = ox / ol - LB * bx / bl, ty = oy / ol - LB * by / bl; const tl = Math.hypot(tx, ty) || 1, kq = 0.35 * E.lt;
    const cth = E.tho + tx / tl * kq / Rm, cy = E.yo + ty / tl * kq;
    /* 1) centros e normais do gradil */
    for (let n = 0; n < ROWS; n++){
      if (n < K0){
        const u = QS[n], w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u;
        const th = w0 * E.thO + w1 * cth + w2 * E.tho, y = w0 * E.yO + w1 * cy + w2 * E.yo, r = railR(th, y, st);
        _a.set(r * Math.sin(th), y, zc(y) + r * Math.cos(th));
        railN(th, y, st, _n, d.tlr);
        const tip = Math.sqrt(Math.min(1, u / 0.12)), hB = HBT * tip, up = MARG + hB, uw = Math.pow(u, 0.8);
        RT[n] = 0; RU[n] = up - MARG; RX[n] = 1; RA[n] = d.a0 * lerp(AT0, AT1, uw) * tip; RH[n] = lerp(HT0, HT1, u) * tip; RB[n] = hB;
        if (gravaUV){ const uu = -(1 - u) * E.lt / 18; for (let j = 0, v = (i * VPD + n * COLS) * 2; j < COLS; j++, v += 2) uv[v] = uu; }
        RC[n * 3] = _a.x + _n.x * up; RC[n * 3 + 1] = _a.y + _n.y * up; RC[n * 3 + 2] = _a.z + _n.z * up;
        RN[n * 3] = _n.x; RN[n * 3 + 1] = _n.y; RN[n * 3 + 2] = _n.z;
        continue;
      }
      const k = n - K0, s = k <= NC ? cf * QS[n] : k <= NC + NM ? cf + (1 - cf - ef) * QS[n] : 1 - ef + ef * QS[n];
      const th = noGradil(d, E, s, st, _a), y = _a.y;
      railN(th, y, st, _n, d.tlr);
      const w = s <= d.sa ? 1 : (1 - s) / (1 - d.sa);
      let a = larga * lerp(d.a1, d.a0, d.pw === 1 ? w : Math.pow(w, d.pw)) * (k < NC ? Math.pow(1 - Math.pow(WF[n], d.cn), icn) : k <= NC + NM ? 1 : WF[n]), hT = Math.min(grossa * lerp(d.h, d.h1 || H1, sst(d.hs || 0.5, d.he || 1, s)), 0.2 + 0.75 * a) * HF[n], hB = HB * HF[n];
      if (k < NC){ const at = AT1 * d.a0; if (a < at) a = at; if (hT < HT1) hT = HT1; if (hB < HBT) hB = HBT; }   // a ponta rombuda nasce da lingueta
      const tau = d.tau * sst(0, 0.25, s) * (1 - sst(d.t1 - 0.3, d.t1, s)), sinT = Math.sin(tau);
      const au = 1 + (d.au - 1) * sst(0.12, 0.42, s);                    // a metade de cima só alarga depois da ponta
      const ws = s > s0 ? (s - s0) / (1 - s0) : 0, up = MARG + hB + subida * ws * ws + a * au * sinT;
      RT[n] = tau; RU[n] = up - MARG; RX[n] = au;
      RA[n] = a; RH[n] = hT; RB[n] = hB;
      if (gravaUV){ const u = s * E.len / 18; for (let j = 0, v = (i * VPD + n * COLS) * 2; j < COLS; j++, v += 2) uv[v] = u; }   // fibras com a mesma densidade em todos os dedos
      const wf = d.fin ? sst(d.fs, 1, s) : 0;
      RC[n * 3] = _a.x + _n.x * up + fx * wf; RC[n * 3 + 1] = _a.y + _n.y * up + fy * wf; RC[n * 3 + 2] = _a.z + _n.z * up + fz * wf;
      RN[n * 3] = _n.x; RN[n * 3 + 1] = _n.y; RN[n * 3 + 2] = _n.z;
    }
    /* 2) referencial de cada anel e vértices */
    const base = i * VPD * 3;
    for (let k = 0; k < ROWS; k++){
      const ka = (k > 0 ? k - 1 : 0) * 3, kb = (k < ROWS - 1 ? k + 1 : ROWS - 1) * 3, kc = k * 3;
      let tx = RC[kb] - RC[ka], ty = RC[kb + 1] - RC[ka + 1], tz = RC[kb + 2] - RC[ka + 2];
      let il = 1 / (Math.hypot(tx, ty, tz) || 1); tx *= il; ty *= il; tz *= il;
      const gx = RN[kc], gy = RN[kc + 1], gz = RN[kc + 2];
      let bx = ty * gz - tz * gy, by = tz * gx - tx * gz, bz = tx * gy - ty * gx;                 // B = T × n (através do dedo)
      il = 1 / (Math.hypot(bx, by, bz) || 1); bx *= il; by *= il; bz *= il;
      let nx = by * tz - bz * ty, ny = bz * tx - bx * tz, nz = bx * ty - by * tx;                 // N = B × T (para fora)
      const sinT = Math.sin(RT[k]), cosT = Math.cos(RT[k]);
      { const ux = bx, uy = by, uz = bz;                                                          // telha: gira a seção em torno do eixo
        bx = ux * cosT - nx * sinT; by = uy * cosT - ny * sinT; bz = uz * cosT - nz * sinT;
        nx = nx * cosT + ux * sinT; ny = ny * cosT + uy * sinT; nz = nz * cosT + uz * sinT; }
      const cx = RC[kc], cy = RC[kc + 1], cz = RC[kc + 2], a = RA[k], aU = a * RX[k], hT = RH[k], hB = RB[k];
      /* prensa do osso: só para anéis perto da lâmina */
      const lx = cx - SO.x, ly = cy - SO.y, lz = cz - SO.z;
      const clx = (lx * SX.x + ly * SX.y + lz * SX.z) / KS, cly = (lx * SY.x + ly * SY.y + lz * SY.z) / KS, clz = lx * SZ.x + ly * SZ.y + lz * SZ.z;
      const blx = (bx * SX.x + by * SX.y + bz * SX.z) / KS, bly = (bx * SY.x + by * SY.y + bz * SY.z) / KS, blz = bx * SZ.x + by * SZ.y + bz * SZ.z;
      const nlz = nx * SZ.x + ny * SZ.y + nz * SZ.z;
      const prensa = hT > 0.05 && nlz > 0.3 && borda(clx, cly) < a / KS + 1.3, chao = RU[k];
      let o = base + k * COLS * 3;
      for (let j = 0; j < COLS; j++, o += 3){
        const u = (CU[j] > 0 ? aU : a) * CU[j];
        let v = CV[j] >= 0 ? hT * CV[j] : hB * CV[j];
        if (prensa){
          const fx = clx + blx * u, fy = cly + bly * u, dd = borda(fx, fy);
          if (dd < 1.3){
            const zl = (zCostal(fx, fy) - 0.06 + (dd > 0 ? dd * (1.2 + 0.8 * dd) : 0)) * KS;
            const vm = (zl - (clz + blz * u)) / nlz;
            if (vm < v + 0.3){                                                                  // mínimo suave (sem vinco) e nunca abaixo do gradil
              const hq = 0.3 - Math.abs(v - vm), piso = u * sinT - chao + (CV[j] > 0 ? 0.04 * CV[j] : 0);
              v = (vm < v ? vm : v) - (hq > 0 ? hq * hq / 1.2 : 0); if (v < piso) v = piso;
            }
          }
        }
        pos[o] = cx + bx * u + nx * v; pos[o + 1] = cy + by * u + ny * v; pos[o + 2] = cz + bz * u + nz * v;
        { const f = aoEscapula(clx + blx * u, cly + bly * u); col[o] = col0[o] * f; col[o + 1] = col0[o + 1] * (0.06 + 0.94 * f); col[o + 2] = col0[o + 2] * (0.12 + 0.88 * f); }
      }
      if (k === 0 || k === ROWS - 1){ RN[kc] = k ? tx : -tx; RN[kc + 1] = k ? ty : -ty; RN[kc + 2] = k ? tz : -tz; }   // normal dos polos
    }
    /* 3) normais pela grade (dk × dj) */
    for (let k = 0; k < ROWS; k++){
      const o0 = base + k * COLS * 3;
      if (k === 0 || k === ROWS - 1){ for (let j = 0, o = o0; j < COLS; j++, o += 3){ nor[o] = RN[k * 3]; nor[o + 1] = RN[k * 3 + 1]; nor[o + 2] = RN[k * 3 + 2]; } continue; }
      const oa = o0 - COLS * 3, ob = o0 + COLS * 3;
      for (let j = 0; j < NR; j++){
        const o = o0 + j * 3, pa = oa + j * 3, pb = ob + j * 3, ja = o0 + (j > 0 ? j - 1 : NR - 1) * 3, jb = o0 + (j + 1) * 3;
        const ax = pos[pb] - pos[pa], ay = pos[pb + 1] - pos[pa + 1], az = pos[pb + 2] - pos[pa + 2];
        const ex = pos[jb] - pos[ja], ey = pos[jb + 1] - pos[ja + 1], ez = pos[jb + 2] - pos[ja + 2];
        let x = ay * ez - az * ey, y = az * ex - ax * ez, z = ax * ey - ay * ex;
        const il = 1 / (Math.hypot(x, y, z) || 1);
        nor[o] = x * il; nor[o + 1] = y * il; nor[o + 2] = z * il;
      }
      const e = o0 + NR * 3; nor[e] = nor[o0]; nor[e + 1] = nor[o0 + 1]; nor[e + 2] = nor[o0 + 2];
    }
  };
  const visto = {e: NaN, r: NaN, o: NaN, b: NaN};
  const monta = st => {
    const e = st.elev || 0, r = st.retr || 0, o = st.rot || 0, b = st.breath || 0;
    if (e === visto.e && r === visto.r && o === visto.o && b === visto.b) return;        // nada mudou desde a última montagem
    visto.e = e; visto.r = r; visto.o = o; visto.b = b;
    pegaEscapula(st);
    for (let i = 0; i < ND; i++) montaDedo(i, st);
    geom.attributes.position.needsUpdate = true; geom.attributes.normal.needsUpdate = true; geom.attributes.color.needsUpdate = true;
  };
  monta(EV.REST);
  gravaUV = false;
  /* proporções de repouso: lingueta ÷ ventre (na métrica do trajeto) e comprimento do ventre */
  for (const d of DIG){ const E = d.E, cx = (E.thi - E.thO) * d.Rm, cy = E.yi - E.yO; d.Lb0 = E.len; d.v0 = [(E.tho - E.thO) * d.Rm, E.yo - E.yO]; d.c0 = [cx, cy, cx * cx + cy * cy]; }

  /* textura própria: terracota menos saturada que a paleta comum (a prancha mostra o serrátil ~S 68 %, meio-tom
     #9a5031), estrias largas e macias (repeat 1) e relevo baixo */
  const TS = q < 0.7 ? 256 : 512, M0 = EV.pal.muscle;
  const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
  const TXC = EV.tex.fibers({size: TS, seed: 31, base: mix(M0.base, '#94492a', 0.6), light: mix(M0.light, '#c0703f', 0.5), dark: mix(M0.dark, '#6b3a24', 0.6), contrast: 0.85});
  const TXB = EV.tex.fibers({size: TS, seed: 31, gray: true});
  TXC.repeat.set(1, 0.6); TXB.repeat.set(1, 0.6);                    // estrias mais largas em volta do dedo (a prancha tem poucas por dedo)
  const mat = EV.mats.muscle({map: TXC, bumpMap: TXB, bump: 0.02});
  /* o brilho largo da caixa de luz não passa pela cor de vértice: aqui ele é contido (× ESPEC) e apagado onde a cor de
     vértice escurece (sulcos e a sombra de contato da escápula), senão sobrava uma franja clara junto da borda lateral
     e do ângulo inferior. Programa próprio (a chave de cache dos materiais do core é a mesma para todos). */
  const ESPEC = 0.6, ob = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (ob) ob(sh, r);
    if (sh.uniforms.evSpec) sh.uniforms.evSpec.value.multiplyScalar(ESPEC);
    sh.fragmentShader = sh.fragmentShader.replace('outgoingLight += evSpec.rgb * pow(', 'outgoingLight += evSpec.rgb * evSerAO * pow(')
      .replace('vec3 evV = normalize(vViewPosition);', 'vec3 evV = normalize(vViewPosition);\n  float evSerAO = 1.0;\n  #ifdef USE_COLOR\n  evSerAO = smoothstep(0.62, 0.92, max(vColor.r, vColor.g));\n  #endif');
  };
  mat.customProgramCacheKey = () => 'evlook-serratus';
  for (const side of [1, -1]){
    const m = new THREE.Mesh(geom, mat);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    if (side < 0){ m.scale.x = -1; m.updateMatrix(); }
    group.add(m);
  }

  /* ---------------------------------------------- comprimento, tensão, marcador */
  const comp = (d, st) => {                                            // comprimento do trajeto (6 cordas)
    const E = extremos(d, st, d.E2);
    let len = E.lt;                                                     // lingueta + ventre
    for (let k = 0; k <= 6; k++){
      noGradil(d, E, k / 6, st, _a); const ws = k / 6 > E.s0 ? (k / 6 - E.s0) / (1 - E.s0) : 0, up = Math.max(0, E.gap - 0.5) * ws * ws;
      { const z0 = zc(_a.y), dz = _a.z - z0, f = 1 + up / (Math.hypot(_a.x, dz) || 1); _a.x *= f; _a.z = z0 + dz * f; }
      if (k) len += _a.distanceTo(_b); _b.copy(_a);
    }
    return len;
  };
  pegaEscapula(EV.REST);
  for (const d of DIG) d.rest = comp(d, EV.REST);
  return {group, tint: [mat],
    update(state){ monta(state); },
    strain(state){ pegaEscapula(state); let s = 0; for (const d of DIG) s += comp(d, state) / d.rest - 1; return s / ND; },
    /* conferência (testes): extremos de cada dedo num estado, ângulos em graus */
    dbg(state){ pegaEscapula(state); return DIG.map(d => { const E = extremos(d, state, d.E2), g = 180 / Math.PI; return {thO: +(E.thO * g).toFixed(1), gg: +E.g.toFixed(3), lt: +E.lt.toFixed(2), tho: +(E.tho * g).toFixed(1), yo: +E.yo.toFixed(2), thi: +(E.thi * g).toFixed(1), yi: +E.yi.toFixed(2), gap: +E.gap.toFixed(2), len: +E.len.toFixed(2), rest: +d.rest.toFixed(2)}; }); },
    /* marcador 4: sobre o dorso do 6º dedo (o que a prancha numera), a 40% do ventre a partir da ponta — o ventre
       acompanha a ponta, então nos atalhos em que a escápula vai para a frente o número continua sobre músculo à vista */
    markers: [{n: 4, label: 'Serrátil anterior', pos: state => {
      pegaEscapula(state);
      const d = DIG[5], E = extremos(d, state, d.E2), s = 0.4;
      const th = noGradil(d, E, s, state, _mk); railN(th, _mk.y, state, _n, d.tlr);
      const enc = d.Lb0 ? d.Lb0 / E.len : 1, grossa = clamp(Math.pow(enc, 0.4), 0.85, 1.3);
      const hT = grossa * lerp(d.h, d.h1 || H1, sst(d.hs || 0.5, d.he || 1, s));
      return _mk.addScaledVector(_n, MARG + HB + hT + 0.1);              // na pele do dedo (o app copia o vetor)
    }, normal: state => { pegaEscapula(state); const d = DIG[5], E = extremos(d, state, d.E2), th = noGradil(d, E, 0.4, state, _b); return railN(th, _b.y, state, _n, d.tlr).clone(); }}]};
});
})();
