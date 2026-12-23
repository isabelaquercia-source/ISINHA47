/* Peça `trapezius` — trapézio dos dois lados, em três partes: 1 superior (descendente), 2 médio (transverso),
   3 inferior (ascendente). É uma CAMADA (inst.layer = 'trapezius'): começa escondida e o app a liga.

   Como é montado
   - LINHA DE ORIGEM (fixa, lado direito): terço medial da linha nucal superior → protuberância occipital externa
     (EV.skull.inion) → ligamento nucal (no plano mediano, sob a pele da nuca) → pontas dos processos espinhosos de
     C7 a T12 (um pouco por cima delas: por baixo passa a origem dos romboides). `v` (0..1) é a fração do comprimento
     dela, de cima para baixo.
   - LINHA DE INSERÇÃO (segue os ossos): borda posterior do terço lateral da clavícula (a mesma forma rígida da peça
     `shoulder`, entre EV.sternum.sc e EV.scap.L.ac) → "ponte" sobre a articulação acromioclavicular → borda medial
     do acrômio → lábio superior da crista da espinha da escápula → tubérculo da raiz da espinha (coordenadas locais
     da escápula). As fibras de cima vão à clavícula, as do meio ao acrômio e à espinha, as de baixo convergem para o
     tubérculo (por cima da raiz) numa aponeurose curta.
   - SUPERFÍCIE DE REPOUSO: a lâmina é superficial, logo sob a pele; a face de fora é tirada da pele do corpo
     fantasma (EVAPP.parts.body.dist, a SDF do repouso; dela só se usam o sinal e a direção do gradiente). Cada
     fibra é "andada" sobre a superfície pele − PROF da origem até a inserção (junto da linha média ela afunda até a
     origem; no fim desce em reta até o osso). Depois: alisada através das fibras, afastada do osso da escápula
     (EV.scap.boneDist) e do elevador/romboide (vértices da malha deles) onde passaria por eles, e alisada de novo.
   - ESTADOS (sem alocar): cada ponto anda uma fração TC do deslocamento da inserção da sua fibra, em coordenadas
     cilíndricas em volta de um eixo vertical do tronco (desliza EM VOLTA do tronco na protração/retração). TC vai de
     0 na origem a 1 onde a fibra chega sobre a escápula (dali em diante o que está sobre o osso anda com ele); perto
     da inserção entra o movimento rígido do próprio osso (o que está logo sobre a clavícula segue a clavícula).
     Depois, só o que passar do repouso: por cima do romboide e do elevador (campo de alturas cilíndrico refeito da
     malha deles a cada estado) e do dorso da escápula (tabela local tirada da malha do osso), campos alisados e
     aplicados na normal de repouso alisada. Ao encurtar, a lâmina engrossa (volume aproximadamente constante) e o
     ventre se levanta um pouco.
   - STRAIN: oito cordas fixas (origem → inserção) por parte, independentes da qualidade.
   - MALHA: uma casca única (face de fora, face de dentro e bordas arredondadas; a borda de origem fica aberta no
     plano mediano, onde a metade do outro lado fecha). As três partes são três malhas que COMPARTILHAM os atributos
     (posição, normal, cor, uv) e têm cada uma o seu índice: não há emenda entre elas, e cada uma tem o seu material
     (tinta por parte, como nos romboides). O lado esquerdo é a mesma malha espelhada em X.
   - TEXTURA própria (canvas, u ao longo da fibra, v ao longo da origem): fibras, aponeurose creme em losango em
     volta de C6–T3, faixa fina no resto, aponeurose da raiz e orla de tendão nas inserções; luz pintada na cor de
     vértice (medida: o mesmo tom dos romboides na vista ref).
   - setOpacity(a): 1 = opaco; < 1 = translúcido (sem escrever profundidade e sem projetar sombra) para ver o que
     está embaixo. Marcadores 5, 6, 7 sobre a face de fora, cada um com duas âncoras (principal e `alt`) em pontos fixos
     da lâmina escolhidos por medida, normal suavizada num retalho de 2 cm e normal de repouso `ref` (ver ANC). */
(() => {
EV.register('trapezius', ({THREE, EV, quality}) => {
  const T = THREE, {clamp, lerp, smoothstep} = EV;
  const q = clamp(quality || 1, 0.3, 1), group = new T.Group();
  const V3 = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const _a = V3(), _b = V3(), _c = V3(), _g = V3(), _q = V3();
  const APP = window.EVAPP;

  /* ------------------------------------------------------------------ medidas (cm) */
  const PROF = 0.2;                      // a face de fora fica PROF cm sob a pele (pele + tela subcutânea)
  const PROF_NUCA = 0.42;                // ligamento nucal: quanto fica sob a pele da nuca (medida a 1,2 cm da linha média)
  const SOBRE_PONTA = 0.42, PROF_MAX = 0.85;   // origem torácica: por cima da ponta do espinhoso, mas no máximo PROF_MAX sob a pele
  const SULCO = 5.0;                     // largura (cm, a partir da linha média) em que a lâmina sobe da origem até PROF
  const GAP = 0.08;                      // folga mínima sobre romboide, elevador e osso
  const ESP = [0, 0.78, 0.5, 0.4];       // espessura do ventre por parte (1 superior, 2 médio, 3 inferior)

  /* ---------------------------------------------------------------- pele (SDF do corpo em repouso) */
  const corpo = APP && APP.parts && APP.parts.body;
  /* reserva grosseira se o corpo não existir: tronco elíptico + pescoço + cabeça */
  const reserva = (x, y, z) => {
    const tr = (Math.hypot(x / 15.5, (z + 2) / 10.5) - 1) * 10.5 + Math.max(0, y - 43.5);
    const pe = Math.hypot(x, z - 0.6) - 5.6 + Math.max(0, 40 - y);
    const ca = Math.hypot(x, y - 66, z + 1) - 9.6;
    return Math.min(tr, pe, ca);
  };
  const pele = corpo && typeof corpo.dist === 'function' ? corpo.dist : reserva;
  const grad = (p, out) => {
    const h = 0.12;
    return out.set(pele(p.x + h, p.y, p.z) - pele(p.x - h, p.y, p.z), pele(p.x, p.y + h, p.z) - pele(p.x, p.y - h, p.z), pele(p.x, p.y, p.z + h) - pele(p.x, p.y, p.z - h));
  };
  /* A SDF do corpo não é uma distância exata em toda parte (junto do ombro ela chega a dizer 3 cm onde a pele está a
     0,5): só o SINAL e a DIREÇÃO do gradiente são usados. naPele leva p até a superfície "pele − d" andando na
     direção do gradiente (passos de 0,4 cm até trocar de lado e bisseção); profDe mede a profundidade de p sob a
     pele nessa direção. */
  const dirPele = (p, out) => { grad(p, out); const l = out.length(); return l > 1e-6 ? out.multiplyScalar(1 / l) : out.set(0, 0, 1); };
  const cruza = (p, g, d) => {                                         // t com pele(p + t·g) + d = 0, perto de 0
    const f = t => pele(p.x + g.x * t, p.y + g.y * t, p.z + g.z * t) + d;
    const f0 = f(0); if (f0 === 0) return 0;
    let a = 0, b = 0, fb = f0; const passo = f0 > 0 ? -0.4 : 0.4;
    for (let k = 0; k < 20; k++){ b = a + passo; fb = f(b); if ((fb > 0) !== (f0 > 0)) break; a = b; }
    if ((fb > 0) === (f0 > 0)) return 0;
    for (let k = 0; k < 14; k++){ const m = (a + b) / 2; if ((f(m) > 0) === (f0 > 0)) a = m; else b = m; }
    return (a + b) / 2;
  };
  const naPele = (p, d) => { for (let it = 0; it < 2; it++){ dirPele(p, _g); const t = cruza(p, _g, d); p.addScaledVector(_g, t); if (Math.abs(t) < 0.01) break; } return p; };
  const profDe = p => { dirPele(_q.copy(p), _g); return Math.max(0, cruza(_q, _g, 0)); };
  /* z da pele numa altura y, a x cm do plano mediano (bisseção pelo sinal) */
  const peleZ = (y, x) => { let lo = -6, hi = 16; for (let k = 0; k < 30; k++){ const m = (lo + hi) / 2; if (pele(x || 0, y, m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };

  /* ---------------------------------------------------------------- linha de origem */
  const sk = EV.skull, ponta = n => EV.spine.v(n).spinousTip.clone();
  const ORIG = [sk.local(2.95, -6.05, 6.5), sk.local(1.5, -6.28, 7.12), sk.inion.clone()];
  for (const y of [57.6, 55.6, 53.6, 51.6, 49.6]) ORIG.push(V3(0, y, peleZ(y, 1.2) - PROF_NUCA));
  for (const n of ['C7', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12']){
    const p = ponta(n); p.z = Math.max(p.z + SOBRE_PONTA, peleZ(p.y, 1.2) - PROF_MAX); ORIG.push(p);
  }
  const origC = EV.curve(ORIG);
  const vDeY = y => { let lo = 0, hi = 1; for (let k = 0; k < 40; k++){ const m = (lo + hi) / 2; if (origC.at(m, _a).y > y) lo = m; else hi = m; } return (lo + hi) / 2; };
  let vInion = 0; { let dm = 1e9; for (let k = 0; k <= 600; k++){ const d = origC.at(k / 600, _a).distanceToSquared(sk.inion); if (d < dm){ dm = d; vInion = k / 600; } } }
  /* origem em v: no crânio x ≥ 0; do ínion para baixo, exatamente no plano mediano */
  const orig = (v, out) => { const p = origC.at(v, out); if (v >= vInion) p.x = 0; else p.x = Math.max(0, p.x); return p; };
  const vSM = vDeY(lerp(ponta('C7').y, ponta('C6').y, 0.45));          // superior | médio: entre C6 e C7
  const vMI = vDeY(lerp(ponta('T4').y, ponta('T3').y, 0.5));           // médio | inferior: entre T3 e T4

  /* ---------------------------------------------------------------- linha de inserção */
  /* clavícula: a mesma forma da peça `shoulder` (referencial X = esternoclavicular → acromioclavicular, Y para
     cima, Z = X × Y para trás; X escalado pelo comprimento). A borda posterior-superior do terço lateral. */
  const KC = -EV.scap.L.infAngle.y / 13.4;
  const scv = V3(), acv = V3();
  EV.sternum.sc(1, EV.REST, scv); EV.scap.toWorld(EV.scap.L.ac, 1, EV.REST, acv);
  const CL = scv.distanceTo(acv);
  const clavC = EV.curve([[0, 0, 0], [0.10, 0.05, -0.45], [0.24, 0.12, -1.20], [0.38, 0.18, -1.45], [0.51, 0.20, -0.95], [0.63, 0.18, -0.05],
    [0.76, 0.10, 0.85], [0.87, -0.04, 0.98], [0.95, -0.20, 0.58], [1.0, -0.32, 0.18]].map(p => V3(p[0] * CL, p[1], p[2])));
  const RK = [[0, 1.02, 1.08], [0.07, 0.96, 1.02], [0.20, 0.64, 0.70], [0.40, 0.55, 0.59], [0.60, 0.48, 0.66], [0.78, 0.37, 0.90], [0.90, 0.30, 1.04], [0.96, 0.27, 0.96], [1, 0.23, 0.66]];
  const raioClav = t => { let i = 0; while (i < RK.length - 2 && t > RK[i + 1][0]) i++; const a = RK[i], b = RK[i + 1], u = smoothstep(a[0], b[0], t); return [(a[1] + (b[1] - a[1]) * u) * KC, (a[2] + (b[2] - a[2]) * u) * KC]; };
  const bordaClav = t => {                                             // ponto da borda (referencial da clavícula) em t
    const c = clavC.at(t), tg = clavC.tangent(t), up = V3(0, 1, 0).addScaledVector(tg, -tg.y).normalize(), lado = V3().crossVectors(tg, up).normalize(), r = raioClav(t);
    return c.addScaledVector(up, r[0] * 0.55).addScaledVector(lado, r[1] * 0.8);
  };
  const TCL = [0.64, 0.9];
  /* escápula (local): borda medial do acrômio → lábio superior da crista → tubérculo da raiz */
  const insEsc = EV.curve([[11.25, 2.3, -0.75], [10.95, 2.0, -0.1], [10.55, 1.7, 0.65], [9.6, 1.5, 1.3], [8.0, 1.5, 1.42], [6.0, 1.45, 1.32],
    [4.0, 1.08, 1.08], [2.4, 0.78, 0.82], [1.6, 0.6, 0.7], [1.1, 0.45, 0.62]].map(p => V3(p[0], p[1], p[2])));   // fim: o tubérculo, por cima da raiz (não a borda medial)
  let sS7 = 0; { let dm = 1e9; for (let k = 0; k <= 400; k++){ const d = insEsc.at(k / 400, _a).distanceToSquared(_b.set(2.4, 0.78, 0.8)); if (d < dm){ dm = d; sS7 = k / 400; } } }
  /* fibra v → onde se insere: {wc, t, s}. wc = 1: na clavícula (borda, em t); wc = 0: na escápula (curva insEsc, em
     s); entre os dois, uma "ponte" sobre a articulação acromioclavicular (mistura dos dois pontos, cada um no seu
     osso): a borda da clavícula vira para a frente no fim e a do acrômio volta para trás — sem a ponte, as fibras da
     quina se cruzariam. */
  const T_IN = 0.75, S_SM = 0.1, W_PONTE = 0.12;
  const insercao = v => {
    if (v <= vInion) return {wc: 1, t: lerp(TCL[0], T_IN, v / vInion), s: 0};
    if (v <= vSM){                                                     // ligamento nucal: resto da clavícula, a ponte e o começo do acrômio
      const f = (v - vInion) / (vSM - vInion), wC = TCL[1] - T_IN, wS = S_SM * 9, x = f * (wC + W_PONTE + wS);
      if (x <= wC) return {wc: 1, t: T_IN + x, s: 0};
      if (x <= wC + W_PONTE) return {wc: 1 - smoothstep(0, 1, (x - wC) / W_PONTE), t: TCL[1], s: 0};
      return {wc: 0, t: TCL[1], s: (x - wC - W_PONTE) / 9};
    }
    if (v <= vMI) return {wc: 0, t: TCL[1], s: lerp(S_SM, sS7, (v - vSM) / (vMI - vSM))};
    return {wc: 0, t: TCL[1], s: lerp(sS7, 1, Math.pow((v - vMI) / (1 - vMI), 0.85))};
  };
  /* pontos locais (referencial da clavícula e da escápula) e o ponto no mundo para as matrizes dadas */
  const locaisIns = ins => ({wc: ins.wc, lc: bordaClav(ins.t), ls: insEsc.at(ins.s)});
  const _i1 = V3(), _i2 = V3();
  const insPonto = (L, mc, ms, out) => {
    if (L.wc >= 1) return out.copy(L.lc).applyMatrix4(mc);
    if (L.wc <= 0) return out.copy(L.ls).applyMatrix4(ms);
    _i1.copy(L.lc).applyMatrix4(mc); _i2.copy(L.ls).applyMatrix4(ms); return out.copy(_i2).lerp(_i1, L.wc);
  };

  /* transformações dos ossos num estado: escápula (matriz de EV.scap) e clavícula (referencial entre sc e ac) */
  const _e1 = V3(), _e2 = V3(), _e3 = V3(), _sc = V3(), _ac = V3();
  const matClav = (st, out) => {
    EV.sternum.sc(1, st, _sc); EV.scap.toWorld(EV.scap.L.ac, 1, st, _ac);
    _e1.subVectors(_ac, _sc); const len = _e1.length(); _e1.multiplyScalar(1 / len);
    _e2.set(0, 1, 0).addScaledVector(_e1, -_e1.y).normalize(); _e3.crossVectors(_e1, _e2);
    out.makeBasis(_e1, _e2, _e3).setPosition(_sc);
    const e = out.elements, k = len / CL; e[0] *= k; e[1] *= k; e[2] *= k;
    return out;
  };
  const matEsc = (st, out) => out.copy(EV.scap.matrix(1, st));
  const MS0 = matEsc(EV.REST, new T.Matrix4()), MC0 = matClav(EV.REST, new T.Matrix4()), MS0i = MS0.clone().invert(), MC0i = MC0.clone().invert();

  /* ---------------------------------------------------------------- grade da lâmina */
  /* n+1 parâmetros em 0..1 com 3 anéis apertados junto de cada borda (perfil circular da borda arredondada).
     `aberta`: a borda 0 não se arredonda (é a emenda no plano mediano). */
  function params(n, e0, e1, aberta){
    const t = new Float64Array(n + 1), w = new Float64Array(n + 1), a = [0, 0.16, 0.5, 1], a0 = aberta ? [0, 1 / 3, 2 / 3, 1] : a;
    for (let k = 0; k <= n; k++){
      const u = k <= 3 ? a0[k] * e0 : k >= n - 3 ? 1 - a[n - k] * e1 : lerp(e0, 1 - e1, (k - 3) / (n - 6));
      const d = Math.min(aberta ? 1 : u / e0, (1 - u) / e1);
      t[k] = u; w[k] = d >= 1 ? 1 : Math.sqrt(Math.max(0, 1 - (1 - d) * (1 - d)));
    }
    return {t, w};
  }
  const R = Math.max(16, Math.round(40 * q)), C = Math.max(30, Math.round(80 * q)), nc = C + 1, n1 = (R + 1) * nc;
  const U = params(R, 0.02, 0.022, true), W = params(C, 0.012, 0.01, false);
  /* a coluna mais perto do ínion cai EXATAMENTE nele: a borda de cima da lâmina (linha nucal → ínion → linha média)
     passa pelo ínion nas duas metades. Antes a primeira coluna no plano mediano já ficava 0,35–0,45 cm abaixo dele, no
     ligamento nucal, e a borda das duas metades abria uma fenda em V no ínion (a faixa nucal desenhava a fenda). */
  { let jm = 1, dm = 9; for (let j = 1; j < C; j++){ const d = Math.abs(W.t[j] - vInion); if (d < dm){ dm = d; jm = j; } } W.t[jm] = vInion; }
  const parteV = v => v < vSM ? 1 : v < vMI ? 2 : 3;
  let jSM = 0, jMI = 0; { let d1 = 9, d2 = 9; for (let j = 0; j <= C; j++){ if (Math.abs(W.t[j] - vSM) < d1){ d1 = Math.abs(W.t[j] - vSM); jSM = j; } if (Math.abs(W.t[j] - vMI) < d2){ d2 = Math.abs(W.t[j] - vMI); jMI = j; } } }
  let jOrig0 = 0; for (let j = 0; j <= C; j++) if (W.t[j] < vInion) jOrig0 = j + 1;   // daqui em diante a origem está no plano mediano

  /* por coluna: origem, inserção (osso, ponto local), comprimento da corda em repouso */
  const OJ = [], INS = [], IJ = [], LJ = new Float64Array(nc), DO = new Float64Array(nc), WCJ = new Float64Array(nc);
  for (let j = 0; j <= C; j++){
    const v = W.t[j], o = orig(v, V3()), ins = locaisIns(insercao(v));
    const iw = insPonto(ins, MC0, MS0, V3());
    OJ.push(o); INS.push(ins); IJ.push(iw); LJ[j] = o.distanceTo(iw); DO[j] = Math.max(PROF, profDe(o));
    WCJ[j] = ins.wc;
  }

  /* ---------------------------------------------------------------- superfície de repouso (face de fora) */
  const P0 = new Float64Array(n1 * 3);
  {
    /* cada fibra é "andada" sobre a superfície pele − prof, da origem à inserção: a cada passo o ponto anda
       (inserção − ponto) ÷ passos restantes e volta para a superfície (partindo do ponto anterior, para não pular
       para outra face do corpo). prof: a da origem junto da linha média (sulco) e PROF no resto; no fim, a fibra
       desce em reta até a inserção (misturada suavemente com a caminhada). */
    const K = 64, S = new Float64Array((K + 1) * 3), A = new Float64Array(K + 1), p = V3(), w0 = V3();
    for (let j = 0; j <= C; j++){
      const o = OJ[j], e = IJ[j], L = LJ[j];
      const fimL = Math.min(0.42 * L, 1.4 + 1.7 * profDe(e)), kF = Math.round(K * (1 - fimL / L));
      p.copy(o);
      S[0] = o.x; S[1] = o.y; S[2] = o.z;
      for (let k = 1; k <= K; k++){
        const d = k / K * L;
        p.addScaledVector(_a.copy(e).sub(p), 1 / (K - k + 1));
        naPele(p, lerp(DO[j], PROF, smoothstep(0, SULCO, d)));
        if (j >= jOrig0) p.x = Math.max(p.x, 0);
        S[k * 3] = p.x; S[k * 3 + 1] = p.y; S[k * 3 + 2] = p.z;
      }
      w0.set(S[kF * 3], S[kF * 3 + 1], S[kF * 3 + 2]);
      for (let k = kF + 1; k <= K; k++){
        const f = (k - kF) / (K - kF), b = smoothstep(0, 1, f);
        _a.copy(w0).lerp(e, f);
        S[k * 3] = lerp(S[k * 3], _a.x, b); S[k * 3 + 1] = lerp(S[k * 3 + 1], _a.y, b); S[k * 3 + 2] = lerp(S[k * 3 + 2], _a.z, b);
      }
      A[0] = 0; for (let k = 1; k <= K; k++) A[k] = A[k - 1] + Math.hypot(S[k * 3] - S[k * 3 - 3], S[k * 3 + 1] - S[k * 3 - 2], S[k * 3 + 2] - S[k * 3 - 1]);
      let k = 0;                                                       // reamostra pelo comprimento de arco em U.t
      for (let i = 0; i <= R; i++){
        const a = U.t[i] * A[K];
        while (k < K - 1 && A[k + 1] < a) k++;
        const f = clamp((a - A[k]) / Math.max(1e-6, A[k + 1] - A[k]), 0, 1), n = (i * nc + j) * 3;
        for (let c = 0; c < 3; c++) P0[n + c] = lerp(S[k * 3 + c], S[(k + 1) * 3 + c], f);
      }
    }
    /* alisa através das fibras (vizinhas não se cruzam nem fazem degrau); origem e inserção ficam onde estão */
    const tmp = new Float64Array(n1 * 3);
    for (let it = 0; it < 4; it++){
      tmp.set(P0);
      for (let i = 1; i < R; i++) for (let j = 1; j < C; j++){
        const n = (i * nc + j) * 3, w = 0.5 * Math.min(1, U.t[i] / 0.08, (1 - U.t[i]) / 0.06);
        for (let c = 0; c < 3; c++) P0[n + c] = lerp(tmp[n + c], (tmp[n - 3 + c] + tmp[n + 3 + c]) / 2, w);
      }
    }
  }
  /* normal da grade (dP/dv × dP/du, para fora); na emenda do plano mediano, sem componente lateral */
  const normais = (B, N) => {
    for (let i = 0; i <= R; i++){
      const ia = (i > 0 ? i - 1 : 0) * nc, ib = (i < R ? i + 1 : R) * nc;
      for (let j = 0; j <= C; j++){
        const ja = j > 0 ? j - 1 : 0, jb = j < C ? j + 1 : C, p = (ia + j) * 3, s = (ib + j) * 3, e = (i * nc + ja) * 3, f = (i * nc + jb) * 3, n = (i * nc + j) * 3;
        const ux = B[s] - B[p], uy = B[s + 1] - B[p + 1], uz = B[s + 2] - B[p + 2], vx = B[f] - B[e], vy = B[f + 1] - B[e + 1], vz = B[f + 2] - B[e + 2];
        let x = vy * uz - vz * uy; const y = vz * ux - vx * uz, z = vx * uy - vy * ux;
        if (i === 0 && j >= jOrig0) x = 0;
        const il = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
        N[n] = x * il; N[n + 1] = y * il; N[n + 2] = z * il;
      }
    }
  };
  const N0 = new Float64Array(n1 * 3);
  normais(P0, N0);

  /* ---------------------------------------------------------------- espessura */
  const yC6 = ponta('C6').y, yT3 = ponta('T3').y, yCT = lerp(ponta('C7').y, ponta('T1').y, 0.5);
  /* comprimento (cm) da aponeurose de origem: losango em volta de C6–T3 (até 3,2 cm no meio), ~0,95 no tórax, 0,6 na nuca */
  const aponeurose = v => {
    const y = orig(v, _a).y, yA = yC6 + 1.0, yB = yT3 - 1.2;
    const los = y < yA && y > yB ? 3.2 * (1 - smoothstep(0, 1, y > yCT ? (y - yCT) / (yA - yCT) : (yCT - y) / (yCT - yB))) : 0;
    return Math.max(v < vInion ? 0.45 : y > yA ? 0.6 : 0.95, los);
  };
  const espV = v => lerp(lerp(ESP[1], ESP[2], smoothstep(vSM - 0.03, vSM + 0.03, v)), ESP[3], smoothstep(vMI - 0.04, vMI + 0.04, v));
  const AP = new Float64Array(nc), ESPV = new Float64Array(n1);
  for (let j = 0; j <= C; j++) AP[j] = aponeurose(W.t[j]);
  for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++){
    const u = U.t[i], L = LJ[j], d = u * L, pt = parteV(W.t[j]);
    const ventre = 0.22 + 0.78 * smoothstep(AP[j] * 0.6, AP[j] + 1.6, d);
    const fim = 1 - 0.75 * smoothstep(L - (pt === 3 ? 3.2 : 1.8), L, d);
    let e = espV(W.t[j]) * ventre * fim * lerp(1, lerp(0.42, 1, smoothstep(51.5, 47, P0[(i * nc + j) * 3 + 1])), 1 - smoothstep(vSM - 0.05, vSM + 0.02, W.t[j]));   // a parte superior é fina no alto do pescoço
    if (j < jOrig0) e *= smoothstep(0, 0.12, u);                       // origem no crânio: a borda afina até zero
    ESPV[i * nc + j] = e * U.w[i] * W.w[j];
  }

  /* ---------------------------------------------------------------- sobre o osso da escápula (repouso) */
  {
    const PU = new Float64Array(n1), D = new Float64Array(n1 * 3), l = V3(), h = 0.1, M = MS0.elements;
    for (let i = 1; i < R; i++) for (let j = 1; j < C; j++){
      const m = i * nc + j, n = m * 3, d = U.t[i] * LJ[j];
      if (d > LJ[j] - 0.5) continue;
      l.set(P0[n], P0[n + 1], P0[n + 2]).applyMatrix4(MS0i);
      if (l.x < -3 || l.x > 15 || l.y < -16 || l.y > 6 || l.z < -4 || l.z > 4) continue;
      const need = ESPV[m] + GAP + 0.04, bd = EV.scap.boneDist(l);
      if (bd >= need) continue;
      const gx = EV.scap.boneDist(_a.set(l.x + h, l.y, l.z)) - EV.scap.boneDist(_b.set(l.x - h, l.y, l.z));
      const gy = EV.scap.boneDist(_a.set(l.x, l.y + h, l.z)) - EV.scap.boneDist(_b.set(l.x, l.y - h, l.z));
      const gz = EV.scap.boneDist(_a.set(l.x, l.y, l.z + h)) - EV.scap.boneDist(_b.set(l.x, l.y, l.z - h));
      _c.set(gx, gy, gz).normalize();
      if (_c.z < 0.2){ _c.z = 0.2; _c.normalize(); }                   // só para o lado de trás (dorsal)
      const wx = M[0] * _c.x + M[4] * _c.y + M[8] * _c.z, wy = M[1] * _c.x + M[5] * _c.y + M[9] * _c.z, wz = M[2] * _c.x + M[6] * _c.y + M[10] * _c.z;
      PU[m] = need - bd; D[n] = wx; D[n + 1] = wy; D[n + 2] = wz;
    }
    /* alisa o afastamento (sem perder o pico) e aplica */
    const tmp = new Float64Array(n1);
    for (let it = 0; it < 3; it++){
      for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++){ let s = 0, c = 0, mx = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++){ const ii = i + a, jj = j + b; if (ii >= 0 && ii <= R && jj >= 0 && jj <= C){ const x = PU[ii * nc + jj]; s += x; c++; if (x > mx) mx = x; } } tmp[i * nc + j] = Math.max(PU[i * nc + j], 0.6 * mx, s / c); }
      PU.set(tmp);
    }
    for (let i = 1; i < R; i++) for (let j = 0; j <= C; j++){
      const m = i * nc + j, n = m * 3, d = U.t[i] * LJ[j], f = 1 - smoothstep(LJ[j] - 0.9, LJ[j] - 0.15, d); if (PU[m] <= 0) continue;
      let dx = D[n], dy = D[n + 1], dz = D[n + 2]; if (dx === 0 && dy === 0 && dz === 0){ dx = N0[n]; dy = N0[n + 1]; dz = N0[n + 2]; }
      P0[n] += dx * PU[m] * f; P0[n + 1] += dy * PU[m] * f; P0[n + 2] += dz * PU[m] * f;
    }
    normais(P0, N0);
  }

  /* ---------------------------------------------------------------- por cima do elevador e do romboide (repouso) */
  /* (o elevador chega a 0,4 cm da pele no meio do pescoço): onde a face de dentro passaria por ele ou pelo romboide,
     a lâmina sai na normal — campo alisado (suaviza). */
  {
    const H = 1.0, mapa = new Map(), key = (x, y, z) => ((Math.floor(x / H) + 64) * 256 + (Math.floor(y / H) + 64)) * 256 + (Math.floor(z / H) + 64);
    for (const nome of ['levator', 'rhomboids']){
      const pt = APP && APP.parts && APP.parts[nome]; if (!pt || !pt.group) continue;
      pt.group.updateWorldMatrix(true, true);
      pt.group.traverse(m => {
        if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return;
        const M = m.matrixWorld.elements, a = m.geometry.attributes.position.array;
        for (let i = 0; i + 2 < a.length; i += 3){
          const x = M[0] * a[i] + M[4] * a[i + 1] + M[8] * a[i + 2] + M[12], y = M[1] * a[i] + M[5] * a[i + 1] + M[9] * a[i + 2] + M[13], z = M[2] * a[i] + M[6] * a[i + 1] + M[10] * a[i + 2] + M[14];
          if (x < 0.3) continue;
          const k = key(x, y, z); let l = mapa.get(k); if (!l){ l = []; mapa.set(k, l); } l.push(x, y, z);
        }
      });
    }
    if (mapa.size){
      const PU = new Float64Array(n1), tmp = new Float64Array(n1); let algum = false;
      for (let i = 1; i < R; i++) for (let j = 0; j <= C; j++){
        const m = i * nc + j, n = m * 3, d = U.t[i] * LJ[j]; if (d < 0.4 || d > LJ[j] - (W.t[j] > vMI ? 4 : 0.6)) continue;   // o fim da parte inferior (que converge para a raiz) fica de fora
        const bx = P0[n], by = P0[n + 1], bz = P0[n + 2], nx = N0[n], ny = N0[n + 1], nz = N0[n + 2]; let need = 0;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++){
          const l = mapa.get(key(bx + dx * H, by + dy * H, bz + dz * H)); if (!l) continue;
          for (let t = 0; t < l.length; t += 3){
            const px = l[t] - bx, py = l[t + 1] - by, pz = l[t + 2] - bz, h = px * nx + py * ny + pz * nz; if (h < -2.5) continue;
            if (px * px + py * py + pz * pz - h * h > 0.36) continue;
            const nd = h + ESPV[m] + GAP; if (nd > need) need = nd;
          }
        }
        if (need > 0){ PU[m] = need; algum = true; }
      }
      if (algum){
        suaviza(PU, tmp);
        for (let i = 1; i < R; i++) for (let j = 0; j <= C; j++){
          const m = i * nc + j, n = m * 3, d = U.t[i] * LJ[j], f = smoothstep(0, 0.06, U.t[i]) * (1 - smoothstep(LJ[j] - 0.9, LJ[j] - 0.15, d));
          for (let c = 0; c < 3; c++) P0[n + c] += N0[n + c] * PU[m] * f;
        }
        normais(P0, N0);
      }
    }
  }

  /* ---------------------------------------------------------------- alisamento final do repouso */
  /* os afastamentos de repouso deixam pequenos degraus na grade: duas passadas de média (4 vizinhos), sem mexer na
     origem, na inserção e nas bordas livres; depois as normais. NS = normais de repouso alisadas: é nelas que os
     afastamentos dos estados são aplicados (uma normal torta num vértice dobrava a lâmina ali). */
  {
    const tmp = new Float64Array(n1 * 3);
    for (let it = 0; it < 2; it++){
      tmp.set(P0);
      for (let i = 1; i < R; i++) for (let j = 1; j < C; j++){
        const n = (i * nc + j) * 3, w = 0.5 * Math.min(1, U.t[i] / 0.05, (1 - U.t[i]) / 0.05);
        for (let c = 0; c < 3; c++) P0[n + c] = lerp(tmp[n + c], (tmp[n - 3 + c] + tmp[n + 3 + c] + tmp[n - nc * 3 + c] + tmp[n + nc * 3 + c]) / 4, w);
      }
    }
    normais(P0, N0);
  }
  const NS = new Float64Array(n1 * 3);
  {
    NS.set(N0); const tmp = new Float64Array(n1 * 3);
    for (let it = 0; it < 3; it++){
      tmp.set(NS);
      for (let i = 1; i < R; i++) for (let j = 0; j <= C; j++){ const n = (i * nc + j) * 3, l = j > 0 ? n - 3 : n, r = j < C ? n + 3 : n; for (let c = 0; c < 3; c++) NS[n + c] = (tmp[n + c] * 2 + tmp[l + c] + tmp[r + c] + tmp[n - nc * 3 + c] + tmp[n + nc * 3 + c]) / 6; }   // (as bordas livres também: o afastamento sai na mesma direção das vizinhas)
    }
    for (let m = 0; m < n1; m++){ const n = m * 3, l = Math.sqrt(NS[n] * NS[n] + NS[n + 1] * NS[n + 1] + NS[n + 2] * NS[n + 2]) || 1; NS[n] /= l; NS[n + 1] /= l; NS[n + 2] /= l; }
  }

  /* ---------------------------------------------------------------- pesos (fração da inserção) */
  /* Cada ponto anda TC × o deslocamento da inserção da sua fibra. TC vai de 0 na origem a 1 no ponto em que a fibra
     chega sobre a escápula (dali até a inserção, o que está sobre o osso anda com ele; fibras que só tocam o osso na
     inserção: TC = fração suave da corda). Esse ponto é achado na construção, por coluna, e alisado através das
     colunas. Perto da inserção (GS) entra o movimento rígido do próprio osso. */
  const TC = new Float32Array(n1), GS = new Float32Array(n1), WR = new Float32Array(n1);
  const EIXO_C = new Float64Array(3 * 25);                             // eixo da metade lateral da clavícula, em repouso
  for (let k = 0; k < 25; k++){ const p = clavC.at(lerp(0.5, 1, k / 24)).applyMatrix4(MC0); EIXO_C[k * 3] = p.x; EIXO_C[k * 3 + 1] = p.y; EIXO_C[k * 3 + 2] = p.z; }
  {
    const l = V3(), TB = new Float64Array(nc), TCH = new Float64Array(n1);
    const sobre = (x, y, z) => smoothstep(-1.2, 0.2, x) * smoothstep(-13.5, -12, y) * (1 - smoothstep(0, 1.2, y - lerp(3.5, 1.6, smoothstep(1.5, 6.2, x)))) * (1 - smoothstep(3.5, 5.5, z));
    for (let j = 0; j <= C; j++){
      const o = OJ[j], e = IJ[j]; TB[j] = 1;
      for (let i = 0; i <= R; i++){
        const m = i * nc + j, n = m * 3;
        l.set(P0[n], P0[n + 1], P0[n + 2]);
        const tc = clamp(_a.copy(l).sub(o).dot(_b.copy(e).sub(o)) / Math.max(1e-6, _b.lengthSq()), 0, 1); TCH[m] = tc;
        l.applyMatrix4(MS0i);
        if (TB[j] === 1 && tc > 0.25 && sobre(l.x, l.y, l.z) > 0.5) TB[j] = tc;
      }
    }
    const tmp = new Float64Array(nc), ER = Math.max(2, Math.round(5 * C / 80));
    /* o menor valor se espalha por ±ER colunas antes de alisar: as fibras vizinhas das que passam sobre o ângulo
       superior também passam a acompanhar a escápula (senão o osso sobe por baixo delas e levanta um calombo) */
    for (let j = 0; j <= C; j++){ let mn = 1; for (let k = Math.max(0, j - ER); k <= Math.min(C, j + ER); k++) mn = Math.min(mn, TB[k]); tmp[j] = mn; }
    TB.set(tmp);
    for (let it = 0, nit = Math.round(24 * C / 80); it < nit; it++){ for (let j = 0; j <= C; j++) tmp[j] = (TB[Math.max(0, j - 1)] + 2 * TB[j] + TB[Math.min(C, j + 1)]) / 4; TB.set(tmp); }
    for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++){
      const m = i * nc + j, n = m * 3, tc = TCH[m];
      TC[m] = smoothstep(0, TB[j], tc); GS[m] = smoothstep(0.72, 0.97, tc);
      /* qual osso manda no trecho rígido: o da inserção da coluna; mas o que está logo sobre a clavícula anda com ela
         (na ponte entre clavícula e acrômio, a escápula levaria esses pontos para dentro da clavícula) */
      let dc = 1e9; for (let k = 0; k < EIXO_C.length; k += 3){ const dx = P0[n] - EIXO_C[k], dy = P0[n + 1] - EIXO_C[k + 1], dz = P0[n + 2] - EIXO_C[k + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 < dc) dc = d2; }
      WR[m] = Math.max(WCJ[j], 1 - smoothstep(1.0, 2.2, Math.sqrt(dc)));
    }
  }

  /* ---------------------------------------------------------------- textura */
  /* canvas no espaço uv da lâmina: u (x) ao longo da fibra, da origem à inserção; v (y) ao longo da origem, de cima
     para baixo. Fibras = estrias horizontais (feixes, septos e fios, em camadas borradas como nos romboides); cores de
     EV.pal. Aponeurose creme na origem (losango em volta de C6–T3, faixa fina no resto, beira em franja), a pequena
     aponeurose triangular da parte inferior junto da raiz da espinha e uma orla de tendão nas inserções. */
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const LV = new Float64Array(129), APV = new Float64Array(129), PV = new Uint8Array(129);
  for (let k = 0; k <= 128; k++){ const v = k / 128, o = orig(v, _a), e = insPonto(locaisIns(insercao(v)), MC0, MS0, V3()); LV[k] = o.distanceTo(e) * 1.08; APV[k] = aponeurose(v); PV[k] = parteV(v); }
  const lenV = v => LV[Math.round(clamp(v, 0, 1) * 128)], apV = v => APV[Math.round(clamp(v, 0, 1) * 128)];
  function pintaTextura(){
    const Wd = q < 0.7 ? 256 : 512, Hd = q < 0.7 ? 512 : 1024, sx = Wd / 512, sy = Hd / 1024, PX = Hd / origC.length;   // PX: px por cm, através das fibras
    const tela = () => { const c = document.createElement('canvas'); c.width = Wd; c.height = Hd; return c; };
    const cc = tela(), cb = tela(), x = cc.getContext('2d'), b = cb.getContext('2d');
    const camada = k => { const c = document.createElement('canvas'); c.width = Math.round(Wd / k); c.height = Math.round(Hd / k); const g2 = c.getContext('2d'); g2.setTransform(c.width / Wd, 0, 0, c.width / Wd, 0, 0); g2.lineCap = 'round'; return g2; };
    const CAM = [camada(4), camada(4), camada(2), camada(2)];
    const M = EV.pal.muscle, Tn = EV.pal.tendon, rnd = rng(7919);
    const memo = new Map();
    const mix = (a, c, t) => { const k = a + '|' + c + '|' + t; let r = memo.get(k); if (!r){ r = new T.Color(a).lerp(new T.Color(c), t).getStyle(); memo.set(k, r); } return r; };
    const rgba = (c, al) => { const k = c + '@' + al; let r = memo.get(k); if (!r){ r = new T.Color(c).getStyle().replace('rgb', 'rgba').replace(')', ',' + al + ')'); memo.set(k, r); } return r; };
    const laranja = mix(mix(M.base, M.light, 0.55), '#d4732a', 0.35);
    x.lineCap = b.lineCap = 'round';
    x.fillStyle = laranja; x.fillRect(0, 0, Wd, Hd); b.fillStyle = '#808080'; b.fillRect(0, 0, Wd, Hd);
    let TC = x, TB = b;
    const traco = (y, x0, len, w, cor, al, claro, alB, amp) => {
      const ph = rnd() * 7, fr = (0.8 + 0.8 * rnd()) * 2 * Math.PI / (260 * sx), passo = 20 * sx;
      for (let k = 0; k < 2; k++){
        const c = k ? TB : TC; if (k && alB <= 0) continue;
        c.globalAlpha = Math.min(1, k ? alB : al); c.strokeStyle = k ? (claro ? '#ffffff' : '#000000') : cor; c.lineWidth = w;
        c.beginPath(); c.moveTo(x0, y + Math.sin(ph + x0 * fr) * amp);
        for (let s2 = passo; s2 < len + passo; s2 += passo){ const xx = x0 + Math.min(s2, len); c.lineTo(xx, y + Math.sin(ph + xx * fr) * amp); }
        c.stroke();
      }
    };
    const claros = [mix(laranja, '#f09848', 0.55), mix(M.light, '#f4a850', 0.45), mix(laranja, '#e8a060', 0.6)];
    const escuros = [mix(M.base, '#a8381a', 0.5), mix(M.base, '#98361a', 0.7), mix(M.base, M.dark, 0.4)];
    const septo = mix(M.base, '#6a2210', 0.5);
    /* estrias: manchas largas, feixes, septos, fios e pintas (densidade por área) */
    TC = CAM[0]; TB = CAM[1];
    for (let i = 0, n = 160; i < n; i++){
      const cx = rnd() * Wd, cy = rnd() * Hd, r = (0.8 + 0.8 * rnd()) * PX, k = rnd(), c = k < 0.45 ? mix(M.light, '#f0a050', 0.4) : k < 0.75 ? mix(M.base, M.dark, 0.4) : mix(M.base, '#a03010', 0.6);
      const gr = TC.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, rgba(c, 0.2)); gr.addColorStop(1, rgba(c, 0));
      TC.save(); TC.translate(cx, cy); TC.scale(2 + 2.5 * rnd(), 1); TC.fillStyle = gr; TC.globalAlpha = 1; TC.beginPath(); TC.arc(0, 0, r, 0, 7); TC.fill(); TC.restore();
    }
    for (let i = 0, n = 1100; i < n; i++){
      const claro = rnd() < 0.5, len = Wd * lerp(0.2, 1.1, rnd()), w = lerp(0.15, 0.5, rnd() * rnd()) * PX, al = lerp(0.07, 0.2, rnd());
      traco(rnd() * Hd, rnd() * (Wd + len) - len, len, w, (claro ? claros : escuros)[Math.floor(rnd() * 3)], al, claro, al * 0.7, 2 * sy * rnd());
    }
    TC = CAM[2]; TB = CAM[3];
    for (let y = -4; y < Hd + 4; y += (0.18 + 0.36 * rnd()) * PX){
      for (let x0 = -rnd() * 0.3 * Wd; x0 < Wd;){
        const len = Wd * lerp(0.1, 0.45, rnd()), yy = y + (rnd() - 0.5) * 0.08 * PX;
        if (rnd() < 0.7){ const al = lerp(0.12, 0.3, rnd()); traco(yy, x0, len, lerp(1.6, 3.4, rnd()) * sy, septo, al, false, al * 1.1, 1.5 * sy * rnd()); }
        x0 += len + Wd * lerp(0.04, 0.3, rnd());
      }
    }
    for (let i = 0, n = 450; i < n; i++){
      const len = Wd * lerp(0.1, 0.6, rnd()), al = lerp(0.05, 0.12, rnd());
      traco(rnd() * Hd, rnd() * (Wd + len) - len, len, lerp(1.6, 3.2, rnd()) * sy, claros[Math.floor(rnd() * 3)], al, true, al, 1.5 * sy * rnd());
    }
    TC = x; TB = b;
    for (let i = 0, n = 420; i < n; i++) traco(rnd() * Hd, rnd() * Wd, (4 + 12 * rnd()) * sx, (1.4 + 1.4 * rnd()) * sy, mix(M.dark, '#7a2410', rnd() < 0.5 ? 0.3 : 0), 0.14 + 0.2 * rnd(), false, 0.25, 0);
    x.globalAlpha = b.globalAlpha = 1; x.imageSmoothingEnabled = b.imageSmoothingEnabled = true;
    x.drawImage(CAM[0].canvas, 0, 0, Wd, Hd); b.drawImage(CAM[1].canvas, 0, 0, Wd, Hd);
    x.drawImage(CAM[2].canvas, 0, 0, Wd, Hd); b.drawImage(CAM[3].canvas, 0, 0, Wd, Hd);

    const X = (cm, L) => clamp(cm / L, 0, 1) * Wd;                     // cm a partir da origem → x no canvas
    /* --- orla de tendão nas inserções (superior e médio: 0,3–0,8 cm; inferior: aponeurose triangular de ~2,5 cm) --- */
    for (let y = 0; y < Hd;){
      const hh = (2 + 5 * rnd()) * sy, v = clamp((y + hh / 2) / Hd, 0, 1), L = lenV(v), inf = PV[Math.round(v * 128)] === 3;
      const fimC = inf ? lerp(1.2, 2.6, smoothstep(vMI, vMI + 0.12, v)) * (0.85 + 0.3 * rnd()) : 0.3 + 0.5 * rnd();
      const xs = X(L - fimC - (inf ? 0.9 : 0.3), L), xe = X(L - 0.15, L);
      const cor = inf ? mix(Tn.base, Tn.light, 0.35) : '#c9a27c';
      const gr = x.createLinearGradient(xs, 0, xe, 0); gr.addColorStop(0, rgba(cor, 0)); gr.addColorStop(inf ? 0.45 : 0.65, rgba(cor, inf ? 0.8 : 0.55)); gr.addColorStop(1, rgba(mix(cor, Tn.light, 0.35), 0.9));
      x.globalAlpha = 1; x.fillStyle = gr; x.fillRect(xs, y, Wd - xs, hh);
      if (inf){ const gb = b.createLinearGradient(xs, 0, xe, 0); gb.addColorStop(0, 'rgba(132,132,132,0)'); gb.addColorStop(0.5, 'rgba(134,134,134,0.8)'); gb.addColorStop(1, 'rgba(136,136,136,0.85)'); b.fillStyle = gb; b.fillRect(xs, y, Wd - xs, hh); }
      y += hh;
    }
    /* --- aponeurose de origem: creme no meio, beira esfumada e em franja --- */
    const f1 = rnd() * 7, f2 = rnd() * 7, f3 = rnd() * 7;
    const beira = v => apV(v) + 0.05 * Math.sin(v * 61 + f1) + 0.04 * Math.sin(v * 157 + f2) + 0.03 * Math.sin(v * 331 + f3);
    let passeio = 0;
    for (let y = 0; y < Hd; y++){
      passeio = clamp(passeio * 0.9 + (rnd() - 0.5) * 0.05, -0.1, 0.1);
      /* (passagem contínua entre o losango, mais largo e claro, e a faixa estreita: sem degrau na cor nem na beira) */
      const v = (y + 0.5) / Hd, L = lenV(v), cm = beira(v) + passeio, kl = Math.round(20 * smoothstep(0.95, 1.8, apV(v))) / 20, sf = lerp(0.12, 0.35, kl), x1 = X(cm + sf, L), k0 = X(Math.max(0.1, cm - sf), L) / Math.max(1, x1);
      const meio = mix(mix('#ddd0a8', '#ceb68c', 0.4), mix(Tn.light, '#ddd0a8', 0.45), kl), fora = mix(meio, laranja, 0.25);
      const gr = x.createLinearGradient(0, 0, x1, 0);
      gr.addColorStop(0, meio); gr.addColorStop(k0 * 0.7, mix(meio, fora, 0.5)); gr.addColorStop(k0, rgba(fora, 0.95)); gr.addColorStop(1, rgba(fora, 0));
      x.globalAlpha = 1; x.fillStyle = gr; x.fillRect(0, y, x1, 1);
      const gb = b.createLinearGradient(0, 0, x1, 0); gb.addColorStop(0, 'rgba(136,136,136,0.85)'); gb.addColorStop(k0, 'rgba(132,132,132,0.75)'); gb.addColorStop(1, 'rgba(128,128,128,0)');
      b.globalAlpha = 1; b.fillStyle = gb; b.fillRect(0, y, x1, 1);
    }
    /* franja: fios creme que avançam sobre o laranja e línguas laranja que entram no creme */
    const cremeC = mix('#ddd0a8', laranja, 0.12);
    for (let y = 0; y < Hd;){
      const v = clamp(y / Hd, 0, 1), L = lenV(v), cm = beira(v), hh = (1.2 + 3 * rnd()) * sy, md = rnd();
      if (md < 0.45){ const len = 0.1 + 0.4 * rnd(), xa = X(cm - 0.12, L), xb = X(cm + len, L); const gr = x.createLinearGradient(xa, 0, xb, 0); gr.addColorStop(0, rgba(cremeC, 0.85)); gr.addColorStop(1, rgba(cremeC, 0)); x.globalAlpha = 0.7; x.fillStyle = gr; x.beginPath(); x.moveTo(xa, y - hh); x.lineTo(xb, y + hh * (rnd() - 0.5)); x.lineTo(xa, y + hh); x.closePath(); x.fill(); }
      else if (md < 0.8){ const len = 0.05 + 0.2 * rnd(), xa = X(cm - len, L), xb = X(cm + 0.05, L); x.globalAlpha = 0.8; x.fillStyle = mix(laranja, M.base, Math.round(5 * rnd()) / 10); x.beginPath(); x.ellipse((xa + xb) / 2, y, Math.max(0.6, (xb - xa) / 2), Math.max(0.6, hh * 0.6), 0, 0, 7); x.fill(); }
      if (rnd() < 0.4){ const xa = X(cm - 0.15 + 0.25 * rnd(), L); traco(y + (rnd() - 0.5) * hh, xa, Math.max(2 * sx, X(cm + 0.15 * rnd(), L) - xa), (1.3 + 1.5 * rnd()) * sy, mix('#6a3418', '#8a5228', 0.6 * rnd()), 0.3 + 0.3 * rnd(), false, 0.35, 0); }
      y += hh * (0.8 + 1.2 * rnd());
    }
    /* fibras discretas dentro do creme */
    for (let i = 0; i < 380; i++){
      const yy = rnd() * Hd, v = clamp(yy / Hd, 0, 1), L = lenV(v), lim = X(apV(v), L), claro = rnd() < 0.5, xa = rnd() * lim * 0.8, len = Math.min(lim * 0.92 - xa, lim * (0.3 + 0.7 * rnd()));
      if (len > 2) traco(yy, xa, len, (1 + 2.2 * rnd()) * sy, claro ? Tn.light : Tn.dark, claro ? 0.18 : 0.08 + 0.1 * rnd(), claro, 0.1, 0.6 * sy);
    }
    x.globalAlpha = b.globalAlpha = 1;
    const map = new T.CanvasTexture(cc), bump = new T.CanvasTexture(cb);
    for (const t of [map, bump]){ t.flipY = false; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8; }
    map.encoding = T.sRGBEncoding;
    return {map, bump};
  }
  const tex = pintaTextura();
  const ESPEC = 0.55;                                                  // fração do brilho especular do músculo padrão
  const mats = [1, 2, 3].map(() => {
    const m = EV.mats.muscle({map: tex.map, bumpMap: tex.bump, bump: 0.035});
    const ob = m.onBeforeCompile;
    if (ob) m.onBeforeCompile = (sh, r) => { ob(sh, r); if (sh.uniforms.evSpec) sh.uniforms.evSpec.value.multiplyScalar(ESPEC); };
    return m;
  });

  /* ---------------------------------------------------------------- geometria */
  const g = new T.BufferGeometry(), pos = new Float32Array(n1 * 6), nor = new Float32Array(n1 * 6), cor = new Float32Array(n1 * 6), uv = new Float32Array(n1 * 4);
  for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++){
    const n = i * nc + j;
    uv[n * 2] = uv[(n + n1) * 2] = U.t[i]; uv[n * 2 + 1] = uv[(n + n1) * 2 + 1] = W.t[j];
    /* luz pintada: um pouco mais claro em cima e junto da linha média, mais escuro e vermelho embaixo e nas bordas
       livres; a face de dentro escura */
    const v = W.t[j], u = U.t[i], cai = smoothstep(0.25, 1, v), bd = 1 - 0.18 * (1 - W.w[j]) - 0.1 * smoothstep(0.85, 1, u);
    const RGB = [lerp(0.68, 0.6, cai), lerp(0.69, 0.53, cai), lerp(0.65, 0.52, cai)];   // (medido: o mesmo tom dos romboides na vista ref)
    for (let k = 0; k < 3; k++){ cor[n * 3 + k] = RGB[k] * bd; cor[(n + n1) * 3 + k] = 0.5; }
  }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  g.setAttribute('color', new T.BufferAttribute(cor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  const borda = (i, j) => i === R || j === 0 || j === C || (i === 0 && j < jOrig0), fo = (i, j) => i * nc + j, fi = (i, j) => borda(i, j) ? fo(i, j) : n1 + fo(i, j);
  const indice = (j0, j1) => {
    const idx = new Uint16Array(R * (j1 - j0) * 12); let ni = 0;
    const tri = (a, b, c, inv) => { idx[ni++] = a; idx[ni++] = inv ? c : b; idx[ni++] = inv ? b : c; };
    /* com u para fora e v para baixo, dP/dv × dP/du aponta para trás: é o lado de fora */
    for (let i = 0; i < R; i++) for (let j = j0; j < j1; j++){
      tri(fo(i, j), fo(i + 1, j), fo(i + 1, j + 1), true); tri(fo(i, j), fo(i + 1, j + 1), fo(i, j + 1), true);
      tri(fi(i, j), fi(i + 1, j), fi(i + 1, j + 1), false); tri(fi(i, j), fi(i + 1, j + 1), fi(i, j + 1), false);
    }
    return new T.BufferAttribute(idx, 1);
  };
  const geoms = [[0, jSM], [jSM, jMI], [jMI, C]].map(([a, b]) => {
    const gp = new T.BufferGeometry();
    for (const k of ['position', 'normal', 'color', 'uv']) gp.setAttribute(k, g.attributes[k]);
    gp.setIndex(indice(a, b)); gp.boundingSphere = new T.Sphere(V3(7, 40, 2), 32);
    return gp;
  });
  const todas = new Uint32Array(geoms.reduce((s, gp) => s + gp.index.count, 0)); { let o = 0; for (const gp of geoms){ todas.set(gp.index.array, o); o += gp.index.count; } }

  /* ---------------------------------------------------------------- romboide e elevador por baixo (estados) */
  /* campo de alturas cilíndrico em volta do eixo do pescoço/tronco (x = 0, z = zA(y)): para cada (ângulo, altura),
     o maior raio da malha deles. Só os vértices que podem ficar sob o trapézio (escolhidos na construção). */
  const zA = y => lerp(-2, 0.5, smoothstep(43, 50, y));
  /* atan2 rápido (erro < 1e-4 rad; o campo usa células de 0,03 rad) */
  const fatan2 = (y, x) => { const ax = x < 0 ? -x : x, ay = y < 0 ? -y : y, a = (ax < ay ? ax : ay) / ((ax > ay ? ax : ay) + 1e-12), s2 = a * a; let r = ((-0.0464964749 * s2 + 0.15931422) * s2 - 0.327622764) * s2 * a + a; if (ay > ax) r = 1.57079637 - r; if (x < 0) r = 3.14159274 - r; return y < 0 ? -r : r; };
  const HF = {T0: 0.0, DT: 0.03, NT: 60, Y0: 26, DY: 0.45, NY: 70};
  HF.r = new Float32Array(HF.NT * HF.NY);
  const fontes = [];
  for (const nome of ['rhomboids', 'levator']){
    const pt = APP && APP.parts && APP.parts[nome]; if (!pt || !pt.group) continue;
    pt.group.updateWorldMatrix(true, true);
    pt.group.traverse(m => {
      if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return;
      const M = m.matrixWorld.elements; if (M[0] < 0) return;          // só o lado direito (o esquerdo é espelho)
      /* romboide: só a face de fora (a 1ª metade dos vértices); elevador: um vértice sim, um não, em cada anel */
      const a = m.geometry.attributes.position.array, nv = a.length / 3, lim = nome === 'rhomboids' ? nv / 2 : nv, passo = nome === 'levator' ? 2 : 1, idx = [];
      for (let v = 0; v < lim; v += passo){
        const i = v * 3, x = M[0] * a[i] + M[4] * a[i + 1] + M[8] * a[i + 2] + M[12], y = M[1] * a[i] + M[5] * a[i + 1] + M[9] * a[i + 2] + M[13];
        if (x > 0.3 && y > HF.Y0 - 2 && y < HF.Y0 + HF.NY * HF.DY + 2) idx.push(i);
      }
      let ident = true; for (let k = 0; k < 16; k++) if (Math.abs(M[k] - (k % 5 === 0 ? 1 : 0)) > 1e-9) ident = false;
      if (idx.length) fontes.push({m, idx: Uint32Array.from(idx), ident});
    });
  }
  function enchHF(){
    const r = HF.r; r.fill(0);
    const {T0, DT, NT, Y0, DY, NY} = HF;
    for (const s of fontes){
      const at = s.m.geometry.attributes.position; if (!at) continue;
      const a = at.array, M = s.m.matrixWorld.elements, idx = s.idx, id = s.ident;
      for (let n = 0; n < idx.length; n++){
        const i = idx[n]; if (i + 2 >= a.length) break;
        let x = a[i], y = a[i + 1], z = a[i + 2];
        if (!id){ const x0 = x, y0 = y, z0 = z; x = M[0] * x0 + M[4] * y0 + M[8] * z0 + M[12]; y = M[1] * x0 + M[5] * y0 + M[9] * z0 + M[13]; z = M[2] * x0 + M[6] * y0 + M[10] * z0 + M[14]; }
        const iy = Math.floor((y - Y0) / DY); if (iy < 0 || iy >= NY) continue;
        const dz = z - zA(y), it = Math.floor((fatan2(x, dz) - T0) / DT); if (it < 0 || it >= NT) continue;
        const rr = Math.sqrt(x * x + dz * dz), c = iy * NT + it; if (rr > r[c]) r[c] = rr;
      }
    }
  }
  const raioHF = (th, y) => {                                         // o maior raio em volta (±1 célula)
    const it = Math.floor((th - HF.T0) / HF.DT), iy = Math.floor((y - HF.Y0) / HF.DY); let mx = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++){ const ii = it + a, jj = iy + b; if (ii >= 0 && ii < HF.NT && jj >= 0 && jj < HF.NY){ const x = HF.r[jj * HF.NT + ii]; if (x > mx) mx = x; } }
    return mx;
  };
  /* vértices da lâmina que podem estar sobre eles (longe das pontas) */
  const candHF = [];
  for (let i = 1; i < R; i++) for (let j = 0; j <= C; j++){ const m = i * nc + j, n = m * 3, d = U.t[i] * LJ[j]; if (d > 0.4 && d < LJ[j] - 0.5 && P0[n + 1] > HF.Y0 && P0[n + 1] < HF.Y0 + HF.NY * HF.DY) candHF.push(m); }
  /* ...e, desses, só os que em repouso já estão a menos de 3,5 cm (no raio) de algum deles */
  if (fontes.length){
    enchHF();
    for (let c = candHF.length - 1; c >= 0; c--){ const n = candHF[c] * 3, x = P0[n], y = P0[n + 1], dz = P0[n + 2] - zA(y), rO = raioHF(fatan2(x, dz), y); if (rO <= 0 || Math.sqrt(x * x + dz * dz) - rO > 3.5) candHF.splice(c, 1); }
  }
  const CAND = Uint32Array.from(candHF), PH = new Float32Array(n1), PS = new Float32Array(n1), PH2 = new Float32Array(n1), F0H = new Float32Array(n1), F0S = new Float32Array(n1);

  /* ---------------------------------------------------------------- dorso da escápula (estados) */
  /* tabela, no referencial da escápula, da altura (z local) da face de trás do osso — tirada dos vértices da malha da
     peça `shoulder` (a escápula direita é desenhada com EV.scap.place: a geometria já está em coordenadas locais).
     No update, o que estiver sobre o osso e abaixo de z + espessura + GAP sobe em +z local. Sem a peça, nada. */
  const OS = {X0: -1.6, Y0: -15, D: 0.4, NX: 24, NY: 50};       // a parte medial e de cima do osso (ângulo superior, borda medial, fossa)
  OS.z = new Float32Array(OS.NX * OS.NY).fill(-99); OS.ok = false;
  {
    const sh = APP && APP.parts && APP.parts.shoulder;
    if (sh && sh.group){
      sh.group.updateWorldMatrix(true, true);
      const t0 = new T.Vector3().setFromMatrixPosition(MS0);
      sh.group.traverse(m => {
        if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return;
        if (m.matrixWorld.elements[0] < 0 || _a.setFromMatrixPosition(m.matrixWorld).distanceTo(t0) > 0.01) return;   // só a escápula direita
        const a = m.geometry.attributes.position.array;
        for (let i = 0; i + 2 < a.length; i += 3){
          const ix = Math.floor((a[i] - OS.X0) / OS.D), iy = Math.floor((a[i + 1] - OS.Y0) / OS.D);
          if (ix < 0 || iy < 0 || ix >= OS.NX || iy >= OS.NY) continue;
          const c = iy * OS.NX + ix; if (a[i + 2] > OS.z[c]) OS.z[c] = a[i + 2]; OS.ok = true;
        }
      });
      /* fora do contorno do osso, uma rampa que desce 0,7 cm por célula: o afastamento começa aos poucos (sem degrau) */
      const z2 = new Float32Array(OS.z.length);
      for (let it = 0; it < 0; it++){
        z2.set(OS.z);
        for (let iy = 0; iy < OS.NY; iy++) for (let ix = 0; ix < OS.NX; ix++){
          const c = iy * OS.NX + ix; if (OS.z[c] > -90) continue; let mx = -99;
          if (ix > 0) mx = Math.max(mx, OS.z[c - 1]); if (ix < OS.NX - 1) mx = Math.max(mx, OS.z[c + 1]); if (iy > 0) mx = Math.max(mx, OS.z[c - OS.NX]); if (iy < OS.NY - 1) mx = Math.max(mx, OS.z[c + OS.NX]);
          if (mx > -90) z2[c] = mx - 0.9;
        }
        OS.z.set(z2);
      }
    }
  }
  const alturaOS = (x, y) => {                                         // o mais alto em volta (±1 célula); −99 = fora do osso
    const ix = Math.floor((x - OS.X0) / OS.D), iy = Math.floor((y - OS.Y0) / OS.D); let mx = -99;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++){ const ii = ix + a, jj = iy + b; if (ii >= 0 && ii < OS.NX && jj >= 0 && jj < OS.NY){ const z = OS.z[jj * OS.NX + ii]; if (z > mx) mx = z; } }
    return mx;
  };
  const CANDOS = Uint32Array.from((() => { const l = []; for (let i = 1; i < R; i++) for (let j = 0; j <= C; j++){ const d = U.t[i] * LJ[j]; if (d > 0.4 && d < LJ[j] - 0.7) l.push(i * nc + j); } return l; })());
  const MSi = new T.Matrix4();

  /* alisa um campo de afastamento sobre a grade: espalha o máximo (2 passadas), tira a média (6 passadas) e compensa a
     perda do pico (× 1,6, no máximo 1,3 cm): um calombo largo e liso em vez de uma ponta */
  function suaviza(F, tmp){
    /* caixa dos valores não nulos + margem (fora dela o campo é zero e continua zero); filtros separáveis 3 + 3 */
    let i0 = R, i1 = 0, j0 = C, j1 = 0;
    for (let i = 1; i < R; i++) for (let j = 0; j <= C; j++) if (F[i * nc + j] > 0){ if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }
    if (i1 < i0) return;
    i0 = Math.max(1, i0 - 8); i1 = Math.min(R - 1, i1 + 8); j0 = Math.max(0, j0 - 8); j1 = Math.min(C, j1 + 8);
    for (let it = 0; it < 8; it++){
      const dil = it < 2;
      for (let i = i0; i <= i1; i++){ const b = i * nc; for (let j = j0; j <= j1; j++){ const p = F[b + (j > 0 ? j - 1 : j)], c = F[b + j], d = F[b + (j < C ? j + 1 : j)]; tmp[b + j] = dil ? (p > c ? (p > d ? p : d) : (c > d ? c : d)) : (p + c + d) / 3; } }
      /* (as vizinhas de cima/baixo só dentro da caixa: fora dela tmp guarda o que sobrou de OUTRO campo — PH e PS
         dividem tmp — e isso vazava para a borda da caixa como um degrau de até 0,7 cm) */
      for (let i = i0; i <= i1; i++){ const b = i * nc, up = (i > i0 ? i - 1 : i) * nc, dn = (i < i1 ? i + 1 : i) * nc; for (let j = j0; j <= j1; j++){ const p = tmp[up + j], c = tmp[b + j], d = tmp[dn + j]; F[b + j] = dil ? (p > c ? (p > d ? p : d) : (c > d ? c : d)) : (p + c + d) / 3; } }
    }
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++){ const m = i * nc + j; F[m] = Math.min(1.3, F[m] * 1.6); }
  }

  /* ---------------------------------------------------------------- update */
  /* limite de compressão entre vizinhos. Cada ponto anda TC × o deslocamento da inserção; onde TC muda depressa de
     uma coluna para a outra (a fibra que chega cedo sobre a escápula ao lado da que não chega) ou ao longo da fibra,
     os pontos vizinhos quase se encontram e, no extremo, passam um pelo outro: a lâmina dobra sobre si mesma (prega
     funda na base do pescoço). Então, depois de aplicar o estado, cada segmento entre colunas vizinhas fica com pelo
     menos LIM_X do comprimento de repouso (medido na direção de repouso) e cada segmento ao longo da fibra com pelo
     menos LIM_L: o excesso é repartido entre as duas pontas (projeção, como num pano de posições), e a correção é
     alisada para não deixar quina. As pontas da fibra (origem, inserção e o trecho preso ao osso) não se movem. No
     repouso e nos estados leves (respiração, 'alta', 'ombros tensos') nenhum segmento chega ao limite: nada muda; age
     em 'orelha', 'juntas', 'braço para cima', 'empurrar' e nos extremos. (_dbg.lim troca os limites, para conferir.) */
  let LIM_X = 0.45, LIM_L = 0.3, OMEGA = 1.7, NPAS = 20;
  const SX = new Float64Array(n1 * 3), LX = new Float64Array(n1), SL = new Float64Array(n1 * 3), LL = new Float64Array(n1), MOB = new Float64Array(n1), BA = new Float64Array(n1 * 3), CR = new Float64Array(n1 * 3), CT = new Float64Array(n1 * 3);
  for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++){
    const m = i * nc + j, n = m * 3;
    if (j < C){ const x = P0[n + 3] - P0[n], y = P0[n + 4] - P0[n + 1], z = P0[n + 5] - P0[n + 2], l = Math.sqrt(x * x + y * y + z * z); LX[m] = l; if (l > 1e-6){ SX[n] = x / l; SX[n + 1] = y / l; SX[n + 2] = z / l; } }
    if (i < R){ const q = n + nc * 3, x = P0[q] - P0[n], y = P0[q + 1] - P0[n + 1], z = P0[q + 2] - P0[n + 2], l = Math.sqrt(x * x + y * y + z * z); LL[m] = l; if (l > 1e-6){ SL[n] = x / l; SL[n + 1] = y / l; SL[n + 2] = z / l; } }
    MOB[m] = smoothstep(0.015, 0.07, U.t[i]) * (1 - smoothstep(0.9, 0.985, U.t[i])) * (1 - GS[m]);
  }
  const projeta = (a, b, S, l0, lim) => {           // segmento a→b: pelo menos lim·l0 na direção de repouso S[a]
    const wa = MOB[a], wb = MOB[b], ws = wa + wb; if (ws < 1e-3) return false;
    const na = a * 3, nb = b * 3, ux = S[na], uy = S[na + 1], uz = S[na + 2];
    const df = lim * l0 - ((B[nb] - B[na]) * ux + (B[nb + 1] - B[na + 1]) * uy + (B[nb + 2] - B[na + 2]) * uz); if (df <= 0) return false;
    const ka = OMEGA * df * wa / ws, kb = OMEGA * df * wb / ws;          // (sobrerrelaxado: converge em poucas passadas)
    B[na] -= ux * ka; B[na + 1] -= uy * ka; B[na + 2] -= uz * ka; B[nb] += ux * kb; B[nb + 1] += uy * kb; B[nb + 2] += uz * kb;
    return true;
  };
  const passada = () => {
    let v = false;
    for (let i = 1; i < R; i++) for (let j = 0; j < C; j++){ const a = i * nc + j; if (LX[a] > 0.05 && projeta(a, a + 1, SX, LX[a], LIM_X)) v = true; }
    for (let i = 0; i < R; i++) for (let j = 0; j <= C; j++){ const a = i * nc + j; if (LL[a] > 0.05 && projeta(a, a + nc, SL, LL[a], LIM_L)) v = true; }
    return v;
  };
  function limita(){
    BA.set(B);
    if (!passada()) return;
    for (let it = 0; it < NPAS && passada(); it++);
    /* correção total, alisada 3× na grade (onde MOB = 0 ela é zero e continua zero), e de novo umas passadas curtas */
    for (let k = 0; k < n1 * 3; k++) CR[k] = B[k] - BA[k];
    for (let it = 0; it < 3; it++){
      CT.set(CR);
      for (let i = 1; i < R; i++) for (let j = 0; j <= C; j++){
        const m = i * nc + j, n = m * 3, w = MOB[m]; if (w <= 0) continue;
        const l = (j > 0 ? m - 1 : m) * 3, r = (j < C ? m + 1 : m) * 3, u = (m - nc) * 3, d = (m + nc) * 3;
        for (let c = 0; c < 3; c++) CR[n + c] = CT[n + c] + w * 0.6 * ((CT[l + c] + CT[r + c] + CT[u + c] + CT[d + c]) / 4 - CT[n + c]);
      }
    }
    for (let k = 0; k < n1 * 3; k++) B[k] = BA[k] + CR[k];
    for (let it = 0; it < 4 && passada(); it++);
  }
  const B = new Float64Array(n1 * 3), N = new Float64Array(n1 * 3), KE = new Float64Array(nc), LA = new Float64Array(nc), L0A = new Float64Array(nc), DI = new Float64Array(nc * 3), DI2 = new Float64Array(nc * 3);
  const MS = new T.Matrix4(), MC = new T.Matrix4(), DS = new T.Matrix4(), DCm = new T.Matrix4(), _p = V3();
  const ZK = -1.5, TH0 = new Float64Array(n1), RR0 = new Float64Array(n1), SA = new Float64Array(n1), CA = new Float64Array(n1), RJ = new Float64Array(nc);   // eixo do deslizamento e coordenadas cilíndricas de repouso
  for (let m = 0; m < n1; m++){ const x = P0[m * 3], dz = P0[m * 3 + 2] - ZK; TH0[m] = Math.atan2(x, dz); RR0[m] = Math.sqrt(x * x + dz * dz); SA[m] = Math.sin(TH0[m]); CA[m] = Math.cos(TH0[m]); }
  for (let j = 0; j <= C; j++) RJ[j] = Math.sqrt(IJ[j].x * IJ[j].x + (IJ[j].z - ZK) * (IJ[j].z - ZK));
  let primeira = true;
  let aposPos = null;                                                  // faixas das divisas: refeitas depois de cada atualiza
  const atualiza = st => {
    matEsc(st, MS); matClav(st, MC); DS.multiplyMatrices(MS, MS0i); DCm.multiplyMatrices(MC, MC0i);
    /* deslocamento da inserção de cada coluna, em coordenadas cilíndricas em volta de um eixo vertical do tronco
       (x = 0, z = ZK): (Δângulo, Δraio, Δy). Aplicado aos pontos da fibra, ele os faz deslizar EM VOLTA do tronco
       (protração/retração) em vez de cortar caminho por dentro dele. */
    for (let j = 0; j <= C; j++){
      insPonto(INS[j], MC, MS, _p);
      const e0 = IJ[j], a0 = Math.atan2(e0.x, e0.z - ZK), r0 = Math.sqrt(e0.x * e0.x + (e0.z - ZK) * (e0.z - ZK));
      DI[j * 3] = Math.atan2(_p.x, _p.z - ZK) - a0; DI[j * 3 + 1] = Math.sqrt(_p.x * _p.x + (_p.z - ZK) * (_p.z - ZK)) - r0; DI[j * 3 + 2] = _p.y - e0.y;
    }
    /* alisado através das colunas (na troca clavícula → acrômio o deslocamento muda de repente); a ponta continua
       presa ao osso pelo movimento rígido (GS) */
    for (let it = 0; it < 3; it++){
      DI2.set(DI);
      for (let j = 0; j <= C; j++){ const a = Math.max(0, j - 1) * 3, b = Math.min(C, j + 1) * 3, k = j * 3; for (let c = 0; c < 3; c++) DI[k + c] = (DI2[a + c] + 2 * DI2[k + c] + DI2[b + c]) / 4; }
    }
    const sE = DS.elements, sC = DCm.elements;
    for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++){
      const m = i * nc + j, n = m * 3, x = P0[n], y = P0[n + 1], z = P0[n + 2], t = TC[m], gs = GS[m], k = j * 3;
      /* fração t do deslocamento cilíndrico da inserção e, perto dela, o movimento rígido do osso (clavícula/escápula) */
      const an = clamp(t * DI[k], -0.8, 0.8), a2 = an * an, sd = an * (1 - a2 / 6 * (1 - a2 / 20)), cd = 1 - a2 / 2 * (1 - a2 / 12), rn = RR0[m] + t * DI[k + 1];   // seno/cosseno do ângulo pequeno (série)
      let bx = rn * (SA[m] * cd + CA[m] * sd), by = y + t * DI[k + 2], bz = ZK + rn * (CA[m] * cd - SA[m] * sd);
      if (gs > 0){
        const w = WR[m], rx = w * (sC[0] * x + sC[4] * y + sC[8] * z + sC[12]) + (1 - w) * (sE[0] * x + sE[4] * y + sE[8] * z + sE[12]), ry = w * (sC[1] * x + sC[5] * y + sC[9] * z + sC[13]) + (1 - w) * (sE[1] * x + sE[5] * y + sE[9] * z + sE[13]), rz = w * (sC[2] * x + sC[6] * y + sC[10] * z + sC[14]) + (1 - w) * (sE[2] * x + sE[6] * y + sE[10] * z + sE[14]);
        bx += gs * (rx - bx); by += gs * (ry - by); bz += gs * (rz - bz);
      }
      B[n] = bx; B[n + 1] = by; B[n + 2] = bz;
    }
    limita();
    /* comprimento atual de cada fibra → espessura (volume ~constante) */
    for (let j = 0; j <= C; j++){
      let L = 0; for (let i = 1; i <= R; i++){ const a = ((i - 1) * nc + j) * 3, b = (i * nc + j) * 3; const dx = B[b] - B[a], dy = B[b + 1] - B[a + 1], dz = B[b + 2] - B[a + 2]; L += Math.sqrt(dx * dx + dy * dy + dz * dz); }
      LA[j] = L;
    }
    if (primeira) L0A.set(LA);
    for (let j = 0; j <= C; j++) KE[j] = clamp(Math.pow(L0A[j] / Math.max(LA[j], 0.5), 0.85), 0.6, 1.7);
    normais(B, N);
    /* por cima do romboide e do elevador (campo de alturas: falta medida no RAIO do eixo do pescoço/tronco, aplicada na
       normal de repouso) e do dorso da escápula (tabela local: afasta no z local do osso). Cada um é um campo alisado sobre a grade (suaviza) e
       aplicado numa direção que varia devagar — empurrar na normal da própria lâmina dobrava as regiões apertadas. */
    let comH = false, comS = false;
    if (fontes.length){
      enchHF(); PH.fill(0);
      for (let c = 0; c < CAND.length; c++){
        const m = CAND[c], n = m * 3, x = B[n], y = B[n + 1], dz = B[n + 2] - zA(y), r = Math.sqrt(x * x + dz * dz); if (r < 1e-3) continue;
        const rObs = raioHF(fatan2(x, dz), y); if (rObs <= 0) continue;
        const nr = (N[n] * x + N[n + 2] * dz) / r, e = ESPV[m] * KE[m % nc], falta = rObs + GAP - (r - e * Math.max(0.3, nr));
        if (primeira){ F0H[m] = Math.max(0, falta); continue; }        // o repouso já foi conferido na construção: só o que passar dele
        const f2 = falta - F0H[m]; if (f2 > 0){ const n0 = Math.max(0.35, (NS[n] * x + NS[n + 2] * dz) / r); PH[m] = f2 / n0; comH = true; }   // (aplicado na normal de REPOUSO, que varia devagar)
      }
    }
    if (OS.ok){
      MSi.copy(MS).invert(); PS.fill(0); const q2 = MSi.elements, zx0 = MS.elements[8], zy0 = MS.elements[9], zz0 = MS.elements[10];
      for (let c = 0; c < CANDOS.length; c++){
        const m = CANDOS[c], n = m * 3, x = B[n], y = B[n + 1], z = B[n + 2];
        const lx = q2[0] * x + q2[4] * y + q2[8] * z + q2[12], ly = q2[1] * x + q2[5] * y + q2[9] * z + q2[13]; if (lx < OS.X0 || ly < OS.Y0 || lx > OS.X0 + OS.NX * OS.D || ly > OS.Y0 + OS.NY * OS.D) continue;
        const zt = alturaOS(lx, ly); if (zt < -90) continue;
        const lz = q2[2] * x + q2[6] * y + q2[10] * z + q2[14], e = ESPV[m] * KE[m % nc], falta = zt + e + GAP - lz;
        if (primeira){ F0S[m] = lz > zt - 1.5 ? Math.max(0, falta) : 0; continue; }
        const f2 = falta - F0S[m];
        if (f2 > 0 && lz > zt - 1.5){ const nz = Math.max(0.4, NS[n] * zx0 + NS[n + 1] * zy0 + NS[n + 2] * zz0); PS[m] = Math.min(2, f2 / nz); comS = true; }   // (na normal de repouso)
      }
    }
    if (comH || comS){
      if (comH) suaviza(PH, PH2);
      if (comS) suaviza(PS, PH2);
      const mw = MS.elements, zx = mw[8], zy = mw[9], zz = mw[10];
      for (let i = 1; i < R; i++){
        const fu = smoothstep(0, 0.06, U.t[i]) * (1 - smoothstep(0.9, 0.985, U.t[i]));   // as pontas (origem, inserção) não saem do osso
        for (let j = 0; j <= C; j++){
          const m = i * nc + j, n = m * 3, ph = comH ? PH[m] * fu : 0, ps = comS ? PS[m] * fu : 0;
          if (ph > 0){ B[n] += NS[n] * ph; B[n + 1] += NS[n + 1] * ph; B[n + 2] += NS[n + 2] * ph; }
          if (ps > 0){ B[n] += NS[n] * ps; B[n + 1] += NS[n + 1] * ps; B[n + 2] += NS[n + 2] * ps; }
        }
      }
      for (let it = 0; it < 3 && passada(); it++);     // (na borda livre a normal de repouso muda depressa: o afastamento podia cruzar vizinhos)
      normais(B, N);
    }
    primeira = false;
    /* faces de fora e de dentro */
    for (let i = 0; i <= R; i++){
      const sn = Math.sin(Math.PI * U.t[i]);
      for (let j = 0; j <= C; j++){
        const m = i * nc + j, n = m * 3, n2 = n + n1 * 3, k = KE[j], e = ESPV[m] * k, lev = Math.max(0, k - 1) * 0.5 * sn * ESPV[m];
        pos[n] = B[n] + N[n] * lev; pos[n + 1] = B[n + 1] + N[n + 1] * lev; pos[n + 2] = B[n + 2] + N[n + 2] * lev;
        pos[n2] = B[n] + N[n] * (lev - e); pos[n2 + 1] = B[n + 1] + N[n + 1] * (lev - e); pos[n2 + 2] = B[n + 2] + N[n + 2] * (lev - e);
      }
    }
    /* normais suaves: soma das normais das faces */
    nor.fill(0);
    for (let t = 0; t < todas.length; t += 3){
      const a = todas[t] * 3, b = todas[t + 1] * 3, c2 = todas[t + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c2] - pos[a], vy = pos[c2 + 1] - pos[a + 1], vz = pos[c2 + 2] - pos[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      nor[a] += x; nor[a + 1] += y; nor[a + 2] += z; nor[b] += x; nor[b + 1] += y; nor[b + 2] += z; nor[c2] += x; nor[c2 + 1] += y; nor[c2 + 2] += z;
    }
    for (let j = jOrig0; j <= C; j++){ nor[j * 3] = 0; nor[(n1 + j) * 3] = 0; }      // emenda no plano mediano
    for (let t = 0; t < nor.length; t += 3){ const il = 1 / (Math.sqrt(nor[t] * nor[t] + nor[t + 1] * nor[t + 1] + nor[t + 2] * nor[t + 2]) || 1); nor[t] *= il; nor[t + 1] *= il; nor[t + 2] *= il; }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
    if (aposPos) aposPos();
  };
  atualiza(EV.REST);

  /* malhas: três partes × dois lados */
  const malhas = [];
  for (const side of [1, -1]) geoms.forEach((gp, k) => {
    const m = new T.Mesh(gp, mats[k]); m.castShadow = m.receiveShadow = true; m.userData.n = k + 1; m.onBeforeRender = sincTinta;
    if (side < 0){ m.scale.x = -1; m.updateMatrix(); }
    group.add(m); malhas.push(m);
  });

  /* contorno colorido (translúcido + Cor). Com a lâmina translúcida, a tinta azul dela por cima de um músculo vermelho
     dava roxo (que não está na legenda). Então, translúcida E com a Cor ligada, a lâmina vira um véu claro neutro e a
     cor de cada parte vai para uma faixa de ~0,5 cm na borda dela: inserção, bordas livres, a linha nucal e as
     divisas entre as partes (a linha média, que é tendão, fica sem faixa; as divisas também param DT cm antes dela, na
     origem tendínea, para não virarem uma linha contínua atravessando o pescoço). A faixa é da cor da parte e a
     opacidade dela segue a quantidade da tinta (k da tintFor; transparente com k = 0: sem linha cinza fora da legenda).
     A da inserção é um índice a mais sobre a face de fora (mesmos vértices); as outras são tiras (tira(), abaixo) com
     vértices próprios refeitos a cada atualiza. Todas acompanham a lâmina e só desenham nesse modo. */
  const BW = 0.5, DT = 1.5, NEUTRO = [0.36, 0.35, 0.33], bandaAtiva = [false, false, false];
  /* distância na superfície média, só a parte no plano tangente de um vértice de referência mais para dentro (a borda
     arredondada desce para trás e, vista de frente, quase não tem largura) */
  const dd = (a, b, r) => { const x = B[a * 3] - B[b * 3], y = B[a * 3 + 1] - B[b * 3 + 1], z = B[a * 3 + 2] - B[b * 3 + 2], q = r * 3, h = x * N[q] + y * N[q + 1] + z * N[q + 2];
    return Math.hypot(x - h * N[q], y - h * N[q + 1], z - h * N[q + 2]); };
  const bandas = [[0, jSM], [jSM, jMI], [jMI, C]].map(([ja, jb]) => {
    /* por índice, só a faixa da inserção: por coluna, as fileiras da ponta até ~BW (as fileiras da ponta são finas:
       degrau pequeno). As bordas livres, a linha nucal e as divisas são tiras (tirasDe, abaixo). */
    const idx = [];
    for (let j = ja; j < jb; j++){
      const rI = fo(R - 6, j);
      let iI = R, d = 0; while (iI > 1 && d < BW){ d += dd(fo(iI, j), fo(iI - 1, j), rI) * 0.5 + dd(fo(iI, j + 1), fo(iI - 1, j + 1), rI) * 0.5; iI--; }
      for (let i = iI; i < R; i++) idx.push(fo(i, j), fo(i + 1, j + 1), fo(i + 1, j), fo(i, j), fo(i, j + 1), fo(i + 1, j + 1));   // o lado de fora, como em indice()
    }
    const gb = new T.BufferGeometry(); gb.setAttribute('position', g.attributes.position); gb.setAttribute('normal', g.attributes.normal);
    gb.setIndex(new T.BufferAttribute(new Uint16Array(idx), 1)); gb.boundingSphere = new T.Sphere(V3(7, 40, 2), 32);
    return gb;
  });
  /* tiras: a faixa ao longo de uma borda, da borda até w cm para dentro, medidos na perpendicular à borda (sem a
     componente ao longo dela nem a da normal) na lâmina de repouso, com a borda de dentro INTERPOLADA ao longo da linha
     da grade que entra (contar fileiras ou colunas inteiras dava dentes e degraus: a linha nucal tem fileiras de 1–3 cm,
     as colunas perto das divisas 0,3–0,55 cm). Os vértices seguem a lâmina (refeitos em atualiza).
     borda(t): vértice da borda; dentro(t, s): o s-ésimo vértice para dentro; larg(t): largura (0 = sem faixa);
     ref(t): vértice com a normal de referência; inv: inverte a volta dos triângulos (face de fora). */
  const tira = (nT, borda, dentro, sMax, larg, ref, inv, fonte, tri) => {
    let prev = -1;
    for (let t = 0; t < nT; t++){
      const w = larg(t); if (w <= 0.01){ prev = -1; continue; }
      const a0 = borda(Math.max(0, t - 1)) * 3, a1 = borda(Math.min(nT - 1, t + 1)) * 3, q0 = borda(t) * 3, rn = ref(t) * 3;
      let tx = B[a1] - B[a0], ty = B[a1 + 1] - B[a0 + 1], tz = B[a1 + 2] - B[a0 + 2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      let ant = borda(t), d0 = 0, e = null;
      for (let s = 1; s <= sMax; s++){
        const vq = dentro(t, s), q = vq * 3; let x = B[q] - B[q0], y = B[q + 1] - B[q0 + 1], z = B[q + 2] - B[q0 + 2];
        const ht = x * tx + y * ty + z * tz; x -= ht * tx; y -= ht * ty; z -= ht * tz;
        const hn = x * N[rn] + y * N[rn + 1] + z * N[rn + 2]; x -= hn * N[rn]; y -= hn * N[rn + 1]; z -= hn * N[rn + 2];
        const d1 = Math.hypot(x, y, z);
        if (d1 >= w){ e = [ant, vq, (w - d0) / Math.max(1e-6, d1 - d0)]; break; }
        d0 = d1; ant = vq;
      }
      if (!e) e = [ant, ant, 0];                                       // a parte inteira é mais estreita que w
      const v = fonte.length; fonte.push([borda(t), e[0], e[1], e[2], borda(Math.max(0, t - 1)), borda(Math.min(nT - 1, t + 1))]);
      if (prev >= 0){                                                  // quadrilátero (t − 1, t), voltado para fora
        const A0 = prev * 2, E0 = prev * 2 + 1, A1 = v * 2, E1 = v * 2 + 1;
        if (!inv) tri.push(A0, E1, A1, A0, E0, E1); else tri.push(E0, A1, E1, E0, A0, A1);
      }
      prev = v;
    }
  };
  /* por parte: as bordas livres (j = 0 da superior, j = C da inferior) e as divisas (uma tira de cada lado, cada uma da
     cor da sua parte), da origem até onde começa a faixa da inserção; a linha nucal (fileira 0, colunas 0..jOrig0) na
     superior. As divisas começam DT cm depois da origem (a origem tendínea junto da linha média), abrindo em 0,6 cm. */
  const tirasDe = [[[0, 1], [jSM, -1]], [[jSM, 1], [jMI, -1]], [[jMI, 1], [C, -1]]].map((lista, k) => {
    const fonte = [], tri = [];                                        // fonte: [vértice da borda, vértice antes, vértice depois, fração]
    for (const [jl, dir] of lista){
      const jf = k === 0 ? (dir > 0 ? jSM : 0) : k === 1 ? (dir > 0 ? jMI : jSM) : (dir > 0 ? C : jMI);   // a outra borda da parte
      const livre = jl === 0 || jl === C;
      let iI = R, d = 0; while (iI > 1 && d < BW){ d += dd(fo(iI, jl), fo(iI - 1, jl), fo(R - 6, jl)); iI--; }
      const ao = new Float32Array(iI + 1); for (let i = 1; i <= iI; i++) ao[i] = ao[i - 1] + dd(fo(i, jl), fo(i - 1, jl), fo(i, jl));
      tira(iI + 1, i => fo(i, jl), (i, s) => fo(i, jl + dir * s), Math.abs(jf - jl), i => livre ? BW : BW * smoothstep(DT, DT + 0.6, ao[i]),
        i => fo(i, jl + dir * 4), dir < 0, fonte, tri);
    }
    if (k === 0 && jOrig0 > 0)                                         // linha nucal: ao longo da fibra, da fileira 0 para dentro
      tira(jOrig0 + 1, j => fo(0, j), (j, s) => fo(s, j), R >> 1, () => BW, j => fo(4, j), true, fonte, tri);
    const gt = new T.BufferGeometry(), pa = new Float32Array(fonte.length * 6);
    gt.setAttribute('position', new T.BufferAttribute(pa, 3)); gt.setIndex(new T.BufferAttribute(new Uint16Array(tri), 1));
    gt.boundingSphere = new T.Sphere(V3(7, 40, 2), 32);
    return {gt, pa, fonte};
  });
  /* largura limitada (rodada 7): a borda de dentro é interpolada na grade de REPOUSO; quando a lâmina estica de lado
     (escápula rodando, protração) o ponto interpolado se afasta da borda — na ponta lateral da divisa médio/inferior,
     junto da espinha, chegava a 1,9–3,2 cm (gancho/gota). Agora a parte perpendicular à borda (tangente pelos vértices
     vizinhos da borda) fica em no máximo BW_MAX cm em qualquer estado: o vetor borda → dentro encolhe inteiro, na mesma
     direção (no repouso quase nada muda: mediana 0,50, p90 0,56). */
  const BW_MAX = 0.6;
  const refazTiras = () => {
    for (const {gt, pa, fonte} of tirasDe){
      for (let t = 0; t < fonte.length; t++){
        const [a, b, c, f, a0, a1] = fonte[t], qa = a * 3, qb = b * 3, qc = c * 3, o = t * 6, q0 = a0 * 3, q1 = a1 * 3;
        const ax = pos[qa], ay = pos[qa + 1], az = pos[qa + 2];
        let dx = pos[qb] + (pos[qc] - pos[qb]) * f - ax, dy = pos[qb + 1] + (pos[qc + 1] - pos[qb + 1]) * f - ay, dz = pos[qb + 2] + (pos[qc + 2] - pos[qb + 2]) * f - az;
        let tx = pos[q1] - pos[q0], ty = pos[q1 + 1] - pos[q0 + 1], tz = pos[q1 + 2] - pos[q0 + 2];
        const tl = Math.hypot(tx, ty, tz);
        if (tl > 1e-6){
          tx /= tl; ty /= tl; tz /= tl;
          const h = dx * tx + dy * ty + dz * tz, w = Math.hypot(dx - h * tx, dy - h * ty, dz - h * tz);
          if (w > BW_MAX){ const s = BW_MAX / w; dx *= s; dy *= s; dz *= s; }
        }
        pa[o] = ax; pa[o + 1] = ay; pa[o + 2] = az;
        pa[o + 3] = ax + dx; pa[o + 4] = ay + dy; pa[o + 5] = az + dz;
      }
      gt.attributes.position.needsUpdate = true;
    }
  };
  refazTiras(); aposPos = refazTiras;
  const matBanda = bandas.map(() => new T.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4}));
  for (const side of [1, -1]) bandas.forEach((gb, k) => {
    for (const gx of [gb, tirasDe[k].gt]){
      const m = new T.Mesh(gx, matBanda[k]), irmao = malhas[(side > 0 ? 0 : 3) + k]; m.castShadow = m.receiveShadow = false; m.userData.contorno = k + 1;
      if (gx !== gb) m.userData.tira = true;
      m.onBeforeRender = () => { sincTinta(); gx.drawRange.count = bandaAtiva[k] && irmao.visible ? Infinity : 0; };
      if (side < 0){ m.scale.x = -1; m.updateMatrix(); }
      group.add(m);
    }
  });

  /* ---------------------------------------------------------------- strain (fibras fixas, cordas) */
  /* Parte inferior: as fibras convergem na aponeurose triangular da raiz da espinha e puxam pelo canto de cima dela
     (onde o lábio superior da crista encontra a borda medial, 0,7 cm acima de EV.scap.L.root, 0,3 cm sobre o osso); o
     trecho da aponeurose até o tubérculo é fixo na escápula e não muda o comprimento. Com a corda indo até o tubérculo
     lateral (como a malha desenha) o inferior lia +3,5% em "Braço para cima" — a raiz desliza 0,6 cm para fora nesse
     estado; puxando pela raiz ele lê ~+0,7% ali e encurta na rotação para cima pura (−4%). */
  const TUB_INF = {wc: 0, lc: null, ls: EV.scap.L.root.clone().add(V3(0, 0.7, 0.4))};
  const NFIB = 8, FIB = [[], [], [], []];
  [[0, vSM], [vSM, vMI], [vMI, 1]].forEach(([a, b], k) => {
    for (let f = 0; f < NFIB; f++){ const v = lerp(a, b, (f + 0.5) / NFIB); FIB[k + 1].push({o: orig(v, V3()), L: k === 2 ? TUB_INF : locaisIns(insercao(v))}); }
  });
  const PESO = [0, 0.3, 0.25, 0.45];                                   // pesos das partes na média (área aproximada)
  const M1 = new T.Matrix4(), M2 = new T.Matrix4();
  const compParte = (st, n) => {
    matEsc(st, M1); matClav(st, M2);
    let s = 0; for (const f of FIB[n]){ insPonto(f.L, M2, M1, _a); s += _a.distanceTo(f.o); } return s;
  };
  const REST = [0, 1, 2, 3].map(n => n ? compParte(EV.REST, n) : 0);
  const strainParte = (st, n) => compParte(st, n) / REST[n] - 1;
  const agora = [0, 0, 0, 0];

  /* ---------------------------------------------------------------- tinta por parte (como nos romboides) */
  let chave = null, ligada = false;
  const tintas = mats.map(m => { const real = m.userData.evTint, recado = {value: real.value.clone()}; m.userData.evTint = recado; return {real, recado}; });
  function sincTinta(){
    const A = window.EVAPP, tf = A && A.tintFor;
    if (chave !== null) ligada = chave; else if (A && typeof A.tintOn === 'boolean') ligada = A.tintOn;
    const veu = !!tf && ligada && opac < 0.999;                        // translúcida com a Cor: véu neutro + contorno
    tintas.forEach((t, k) => {
      const v = t.real.value; bandaAtiva[k] = false;
      if (!tf) v.copy(t.recado.value);
      else if (!ligada) v.set(0, 0, 0, 0);
      else {
        const c = tf(agora[k + 1]);
        if (!veu){ v.set(c[0], c[1], c[2], c[3]); return; }
        v.set(NEUTRO[0], NEUTRO[1], NEUTRO[2], 1);
        const a = clamp(c[3] / 0.97, 0, 1);                            // 0,97 = a quantidade cheia da tintFor
        if (a > 0.004){ bandaAtiva[k] = true; matBanda[k].color.setRGB(c[0], c[1], c[2]); matBanda[k].opacity = a; }
      }
    });
  }

  /* ---------------------------------------------------------------- marcadores (sobre a face de fora) */
  /* Rodada 8 (conferência 7; SPEC 12 'markers', quatro regras). Cada número tem DUAS âncoras, cada uma num ponto FIXO
     da lâmina dado nos parâmetros dela (u ao longo da fibra, da origem à inserção; v ao longo da origem, de cima para
     baixo) e numa metade (+1 direita, −1 esquerda = a malha espelhada em X, mesma tinta e mesmo movimento): a PRINCIPAL
     (vale nas vistas ref e De trás) e a ALTERNATIVA (`alt`, vale na De lado), escolhidas por medida (ver ANC) — não
     precisam ser espelho uma da outra. Para cada âncora a peça dá ao app:
     - pos(state): o ponto da face de fora (bilinear na malha do estado) 0,25 cm para fora;
     - normal(state): normal SUAVIZADA (regra 2): a média da derivada da superfície média num retalho de 2 × 2 cm em
       volta do ponto, lida em 3 × 3 pontos FIXOS da lâmina (u ± 1 cm, v ± 1 cm na lâmina de repouso) — não é a normal
       de um vértice ou quad: quando a lâmina dobra (ombros no alto) ela não oscila, e é a mesma em q1 e q0,6;
     - ref: {pos, normal} do REPOUSO (o mesmo retalho, na lâmina de repouso): constante, é por ela que o app escolhe
       principal × alternativa só pela câmera (regra 1).
     Fora do estado da malha (a peça não foi atualizada com esse estado) a superfície é aproximada como antes (fração TC
     do deslocamento da inserção + movimento rígido perto dela). */
  const celula = (t, A) => { let k = 0; while (k < A.length - 2 && A[k + 1] <= t) k++; return [k, clamp((t - A[k]) / Math.max(1e-9, A[k + 1] - A[k]), 0, 1)]; };
  /* ponto fixo (u, v): os 4 vértices da célula e os pesos bilineares (iguais em qualquer estado) */
  const fixo = (u, v) => { const [i, fi] = celula(clamp(u, 0, 1), U.t), [j, fj] = celula(clamp(v, 0, 1), W.t);
    return {m: [i * nc + j, (i + 1) * nc + j, i * nc + j + 1, (i + 1) * nc + j + 1], w: [(1 - fi) * (1 - fj), fi * (1 - fj), (1 - fi) * fj, fi * fj]}; };
  const lePonto = (f, A, out) => { out.set(0, 0, 0); for (let k = 0; k < 4; k++){ const q = f.m[k] * 3, w = f.w[k]; out.x += A[q] * w; out.y += A[q + 1] * w; out.z += A[q + 2] * w; } return out; };
  const BR = Float64Array.from(B);                                     // superfície média de repouso (a malha acabou de ser feita no repouso)
  const RET = 1.0;                                                     // meio lado do retalho (cm)
  const _r1 = V3(), _r2 = V3(), _r3 = V3(), _r4 = V3();
  /* retalho em volta de (u, v): 3 × 3 pontos fixos a −RET, 0, +RET cm na lâmina de repouso (passos em u e v pela escala
     local de repouso; perto da borda o retalho entra na lâmina) */
  const retalho = (u, v) => {
    const h = 0.004, uu = clamp(u, h, 1 - h), vv = clamp(v, h, 1 - h);
    const su = lePonto(fixo(uu + h, vv), BR, _r1).distanceTo(lePonto(fixo(uu - h, vv), BR, _r2)) / (2 * h);
    const sv = lePonto(fixo(uu, vv + h), BR, _r1).distanceTo(lePonto(fixo(uu, vv - h), BR, _r2)) / (2 * h);
    const du = Math.min(0.3, RET / Math.max(su, 1e-3)), dv = Math.min(0.3, RET / Math.max(sv, 1e-3));
    const uc = clamp(u, du + 0.001, 1 - du - 0.001), vc = clamp(v, dv + 0.001, 1 - dv - 0.001), F = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) F.push(fixo(uc + a * du, vc + b * dv));
    const c = fixo(u, v); let e = 0; for (let k = 0; k < 4; k++) e += ESPV[c.m[k]] * c.w[k];
    return {c, F, e, du, dv};
  };
  /* normal do retalho na superfície A: (Σ ao longo de v) × (Σ ao longo de u), como normais() (V × U, para fora) */
  const normalDe = (Rt, A, out) => {
    _r1.set(0, 0, 0); _r2.set(0, 0, 0);
    for (let b = 0; b < 3; b++){ _r1.add(lePonto(Rt.F[6 + b], A, _r3)).sub(lePonto(Rt.F[b], A, _r4)); }        // ao longo de u
    for (let a = 0; a < 3; a++){ _r2.add(lePonto(Rt.F[a * 3 + 2], A, _r3)).sub(lePonto(Rt.F[a * 3], A, _r4)); }  // ao longo de v
    out.crossVectors(_r2, _r1); const l = out.length(); return l > 1e-9 ? out.multiplyScalar(1 / l) : out.set(0, 0, 1);
  };
  /* superfície média aproximada num estado que a malha não tem (raro: o app atualiza a peça antes de pôr os números) */
  let AX = null, axKey = '';
  const aprox = st => {
    const key = [st.elev || 0, st.retr || 0, st.rot || 0, st.breath || 0].join();
    if (AX && key === axKey) return AX;
    AX = AX || new Float64Array(n1 * 3); axKey = key;
    const ms = matEsc(st, new T.Matrix4()), mc = matClav(st, new T.Matrix4()), ds = new T.Matrix4().multiplyMatrices(ms, MS0i), di = V3(), q = V3();
    for (let jj = 0; jj <= C; jj++){
      insPonto(INS[jj], mc, ms, di).sub(IJ[jj]);
      for (let ii = 0; ii <= R; ii++){
        const m = ii * nc + jj, k = m * 3, t = TC[m], gs = GS[m];
        let x = P0[k] + di.x * t, y = P0[k + 1] + di.y * t, z = P0[k + 2] + di.z * t;
        if (gs > 0){ q.set(P0[k], P0[k + 1], P0[k + 2]).applyMatrix4(ds); x += (q.x - x) * gs; y += (q.y - y) * gs; z += (q.z - z) * gs; }
        AX[k] = x; AX[k + 1] = y; AX[k + 2] = z;
      }
    }
    return AX;
  };
  const atual = st => (st.elev || 0) === ue && (st.retr || 0) === ur && (st.rot || 0) === uo && (st.breath || 0) === ub;
  /* âncora (u, v, lado) → {pos(state), normal(state), ref: {pos, normal}} */
  const ancora = (u, v, lado) => {
    const Rt = retalho(u, v), sx = lado < 0 ? -1 : 1, esp = r => { r.x *= sx; return r; };
    const ref = {pos: esp(lePonto(Rt.c, BR, V3())), normal: esp(normalDe(Rt, BR, V3()))};
    return {u, v, lado, ref, du: Rt.du, dv: Rt.dv,
      normal: st => esp(normalDe(Rt, atual(st) ? B : aprox(st), V3())),
      pos: st => {
        if (atual(st)) return esp(lePonto(Rt.c, pos, V3()).addScaledVector(normalDe(Rt, B, V3()), 0.25));
        const A = aprox(st), n = normalDe(Rt, A, V3()); return esp(lePonto(Rt.c, A, V3()).addScaledVector(n, 0.25 + Rt.e * 0.3));
      }};
  };
  /* ANC[parte] = [principal, alternativa], cada uma [u, v, lado] (lado +1 = metade direita). Escolhidas por medida
     (rodada 8, out/trapezius-r8/mk/conj8*.py; 5 telas × ref/De trás/De lado × repouso, 5 atalhos e o pico da alta, e a
     prancha q1/q0,6): principal limpa em ref e De trás (acesa, ≥ 70% sobre a própria parte, fora da legenda/botões, a
     ≥ 1,25 disco dos 1–4 opacos); alternativa para De lado, com d = s(alt) − s(principal) ≤ 0,26 em ref, ≤ −0,14 De
     trás e ≥ 0,47 De lado (MK_ON 0,40 / MK_OFF 0,32 no app).
     5: (0,10; 0,105) junto da nuca / (0,30; 0,085) no ventre superior direito.
     6: (0,38; 0,425) esquerda, entre a borda medial e T1–T3 (fora da legenda a 390/360) / (0,84; 0,405) direita, junto
        do acrômio. Nenhum ponto da parte média fica a ≥ 1,25 disco dos 1/2 no modo translúcido De lado (lá a colisão do
        app o apaga — exceção registrada).
     7: (0,14; 0,825) esquerda, junto da coluna, nas duas: De lado nenhum ponto da parte inferior chega a 70% de
        cobertura (a lâmina fica de perfil; o melhor fica em 0,4 em média) e os do lado de cá ficam encostados nos 1–4;
        pela sonda na página real (pag/sonda7*.js, 5 telas × 8 estados De lado) é o que mais fica aceso — só some em
        Escápulas juntas a 390/360/844, escondido atrás do volume das costas do lado de cá. Como as duas âncoras são a
        mesma, d = 0 e ele nunca troca. */
  const ANC = [null, [[0.10, 0.105, 1], [0.30, 0.085, 1]], [[0.38, 0.425, -1], [0.84, 0.405, 1]], [[0.14, 0.825, -1], [0.14, 0.825, -1]]];
  const LABEL = [null, 'Trapézio superior', 'Trapézio médio', 'Trapézio inferior'];
  const markers = [1, 2, 3].map(n => {
    const P = ancora(...ANC[n][0]), A = ancora(...ANC[n][1]);
    return {n: n + 4, label: LABEL[n], pos: P.pos, normal: P.normal, ref: P.ref, alt: {pos: A.pos, normal: A.normal, ref: A.ref}};
  });
  let ue = NaN, ur = NaN, uo = NaN, ub = NaN, opac = 1;
  return {group, layer: 'trapezius', tint: mats, markers,
    setTint(on){ chave = !!on; },
    update(state){
      const e = state.elev || 0, r = state.retr || 0, o = state.rot || 0, b = state.breath || 0;
      if (e === ue && r === ur && o === uo && b === ub) return;        // nada mudou desde o último quadro
      ue = e; ur = r; uo = o; ub = b;
      atualiza(state);
      for (let n = 1; n <= 3; n++) agora[n] = strainParte(state, n);
    },
    /* comprimento/repouso − 1 de oito fibras fixas por parte (cordas origem → inserção): n = 1, 2, 3 dá a parte;
       sem n, a média ponderada pela área aproximada (0,3 : 0,25 : 0,45) */
    strain(state, n){
      if (n === 1 || n === 2 || n === 3) return strainParte(state, n);
      let s = 0; for (let k = 1; k <= 3; k++) s += PESO[k] * strainParte(state, k); return s;
    },
    setOpacity(a){
      opac = clamp(Number(a), 0, 1); if (!(opac >= 0)) opac = 1;
      const tr = opac < 0.999;
      for (const m of mats){ if (m.transparent !== tr) m.needsUpdate = true; m.transparent = tr; m.opacity = opac; m.depthWrite = !tr; }
      for (const m of malhas) m.castShadow = !tr;
      if (APP && typeof APP.invalidate === 'function') APP.invalidate();
    },
    /* extra (testes): a malha de repouso e os parâmetros */
    _dbg: {ancora, BR, ANC, R, C, vSM, vMI, vInion, jSM, jMI, LJ, P0, OJ, IJ, DO, TC, GS, PH, PS, B, N, WCJ, U, DI, KE, suaviza, lim: (o, n, lx, ll) => { OMEGA = o; NPAS = n; if (lx != null){ LIM_X = lx; LIM_L = ll; } }}};
});
})();
