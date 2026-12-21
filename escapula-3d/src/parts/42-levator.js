/* Peça `levator` — elevador da escápula (marcador 1), dos dois lados.

   QUATRO cordões por lado, um de cada processo transverso (C1, C2, C3, C4), que descem pelo lado do pescoço lado a
   lado, engrossando para baixo, e na base dele se abrem num leque que se deita sobre o canto de cima do romboide
   menor e clareia até a cor do osso, no ângulo superior e no alto da borda medial da escápula.

   Como é montado
   - EM CIMA (até a altura de C4) os cordões andam juntos numa FAIXA: o cordão de C1 segue uma Catmull-Rom presa
     aos processos transversos (a coluna não se mexe) e o cordão k fica em C1 + k · U, com U atravessando a faixa de
     C1 (lateral, à frente) para C4 (medial, atrás) — a ordem não muda em nenhum ponto (sem cruzamento): o cordão de
     C1 fica na borda lateral e os outros entram pelo lado medial, cada um vindo do seu processo transverso. A guia
     foi triangulada na prancha (o feixe direito e o esquerdo são a mesma curva vista de dois ângulos).
   - EMBAIXO cada cordão tem duas Béziers cúbicas: da faixa até um "cotovelo" (o feixe desce rente ao pescoço até
     a altura de C7–T1, como na prancha) e do cotovelo até a inserção, com uma tangente de chegada própria: C1 vira
     para fora e entra no começo da borda superior; C2 no ângulo superior; C3 e C4 descem, se deitam sobre o canto
     do romboide menor e entram no alto da borda medial (EV.scap.superior / EV.scap.medial: o leque se abre do
     ângulo superior até ~2 cm abaixo dele). O cotovelo é guardado como fração da corda + desvio no referencial da
     corda, e as pontas entram um pouco no osso (a fita clareia até a cor dele e mergulha sem mostrar a ponta).
   - Estado: quando o músculo encurta (elevação), o cotovelo e as alças se alinham com a corda (f = 1 + strain/0,2,
     de 1 a 0) e a faixa sai do pescoço já na direção da escápula — o feixe fica mais reto e mais grosso (volume
     constante), sem "taco de hóquei"; a tangente de chegada também gira para a corda (com f), e em nenhum estado
     se afasta da corda mais que em repouso (+ 10°). Esticado (depressão, rotação para cima), afina e mantém a curva
     de repouso.
   - Seção: tendão fino creme na origem; o músculo começa com ~38% da largura e engrossa até a base do pescoço;
     ventre achatado (≈ 1,5 : 1, com a face larga para trás e para fora); na inserção, fita larga e fina que
     clareia até a cor do osso. Textura própria (cores de EV.pal): fibras ao longo do cordão, septos escuros finos e
     as duas pontas em tendão. A cor de vértice escurece os sulcos entre cordões vizinhos e a face de dentro.
   - Obstáculos: as costelas 1–2 (EV.thorax.clearance só no osso), o romboide menor e a própria escápula. Para o
     romboide, o `update` lê a malha da peça `rhomboids` (só os vértices perto do canto de cima, escolhidos na
     construção; a peça é construída antes desta) e monta um campo de alturas no referencial da escápula: os
     cordões passam 0,5 mm por cima dele em qualquer estado, mesmo que a peça mude de forma — exceto onde o cordão
     passa NA FRENTE do osso (o romboide fica do outro lado dele; uma tabela da face dorsal perto do ângulo
     superior, feita uma vez com EV.scap.boneDist, diz isso). Sem essa peça, o elevador só não deita sobre ele.
     Para o osso, a própria EV.scap.boneDist: onde o cordão entraria nele antes do último 0,9 cm, sai pela normal.
     Os afastamentos do romboide e do osso têm um perfil liso ao longo do cordão (envoltória de inclinação
     limitada, alisada, e solta aos poucos nos últimos 2,1 cm), para a fita descer até a inserção sem virar de
     repente na ponta. Nos extremos (rotação para cima com elevação) a ordem das inserções vira em relação à da
     faixa: cordões não vizinhos que se encostariam se afastam (um passa por cima do outro, como num feixe torcido).
   - O lado esquerdo é o direito espelhado em X (calcula-se um lado só). Nada é alocado no `update`: position e
     normal dos oito tubos são reescritos no lugar (função `malhas`). */
(() => {
EV.register('levator', ({THREE, EV, quality}) => {
  const {clamp, lerp, smoothstep} = EV;
  const V3 = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0);
  const group = new THREE.Group();
  const NC = 4, NIVEIS = ['C1', 'C2', 'C3', 'C4'];
  const SEG = Math.max(24, Math.round(60 * quality)), RAD = Math.max(7, Math.round(14 * quality)), CAP = 2;   // estações por cordão, lados do anel
  const tp = n => EV.spine.v(n).tpTip(1);                              // cópia nova a cada chamada

  /* ------------------------------------------------------------ dados fixos (lado direito, cm) */
  /* origens: tubérculo posterior de cada processo transverso (um pouco para dentro do osso) */
  const ORIG = NIVEIS.map((n, k) => tp(n).add(k ? V3(-0.22, -0.1, 0.22) : V3(-0.3, -0.15, 0.1)));
  /* através da faixa: de C1 (lateral, à frente) para C4 (medial, atrás); distância entre cordões vizinhos (alto do
     pescoço → nível de C4) */
  const U0 = V3(-0.93, 0, 0.37).normalize(), ESP0 = 0.32, ESP1 = 0.41;
  /* guia do pescoço: por onde o MEIO da faixa passa em cada nível (em relação à ponta do processo transverso; o
     feixe direito e o esquerdo da prancha são a mesma curva vista de dois ângulos, e as duas vistas foram
     trianguladas: a faixa corre 1–2,6 cm atrás das pontas dos transversos). O cordão de C1 corre pela borda lateral
     da faixa (o meio menos 0, ¼, 1 e 1,5 espaçamentos, conforme os outros cordões entram) e os outros se põem ao
     lado dele, pelo lado medial, vindos do seu processo transverso por trás (à frente) da faixa */
  const MEIO = [null, ORIG[0], tp('C2').add(V3(0.87, 0, 0.98)), tp('C3').add(V3(0.72, 0, 1.98)), tp('C4').add(V3(0.56, 0, 2.6))];
  const PU = [null, ORIG[0], MEIO[2].clone().addScaledVector(U0, -0.25 * ESP0), MEIO[3].clone().addScaledVector(U0, -0.5 * (ESP0 + ESP1)), MEIO[4].clone().addScaledVector(U0, -1.5 * ESP1)];
  PU[0] = PU[1].clone().multiplyScalar(2).sub(PU[2]);                  // ponto fantasma antes da origem
  const A = PU[4];                                                     // fim da faixa (nível de C4), no cordão de C1: daqui para baixo, uma Bézier por cordão
  const DIR1 = V3(0.119, -0.972, 0.2).normalize();                   // direção de saída da faixa em repouso (descendo rente ao pescoço)
  const SA = 0.33;                                                     // fração do parâmetro da faixa ocupada pela parte de cima
  /* inserção de cada cordão (coordenadas locais da escápula) e direção em que ele chega lá */
  /* (as pontas ficam um pouco para dentro do osso: a fita clareia até a cor dele e mergulha sem mostrar a ponta) */
  const INS = [EV.scap.superior(0.07).add(V3(0, -0.28, -0.08)), EV.scap.medial(0.02).add(V3(0.32, -0.05, -0.02)),
    EV.scap.medial(0.075).add(V3(0.38, 0, 0.0)), EV.scap.medial(0.14).add(V3(0.38, 0, 0.0))];
  const DCH = [V3(0.85, -0.5, -0.2), V3(0.45, -0.89, -0.25), V3(0.6, -0.8, -0.25), V3(0.6, -0.8, -0.25)].map(v => v.normalize());
  /* "cotovelo" de cada cordão em repouso: o meio da faixa desce rente ao pescoço até KC (triangulado na prancha) e
     só então os cordões viram para a escápula; os cordões mais mediais viram mais embaixo */
  const KC = V3(5.0, 44.9, 3.55), SPK = 0.56, DYK = 0.45;
  /* …e os mediais (que passam por cima do canto do romboide menor) ficam mais para trás, na direção de quem olha
     a prancha (o que não muda a posição deles na vista ref) */
  const KV = V3(0.52, 0, 0.85), DK = [0, 0.25, 0.6, 0.9];
  const MARG = 0.42, YTOPO = EV.thorax.range()[1] + 0.5;               // folga sobre o gradil; acima disso não há gradil
  const GAP = 0.05;                                                    // folga sobre o romboide menor

  /* --------------------------------------------------------------- o que muda com o estado */
  const nv = () => [V3(), V3(), V3(), V3()];
  const E = {ins: nv(), D: nv(), P0: nv(), K: nv(), TK: nv(), A1: nv(), A2: nv(), B1: nv(), B2: nv(), I: V3(), esp: 1, f: 1, dirS: V3(), PU5: V3(),
    o: V3(), ex: V3(), ey: V3(), ez: V3()};
  const L0V = V3(), LX = V3(1, 0, 0), LY = V3(0, 1, 0), LZ = V3(0, 0, 1);
  const tmp = V3(), uu = V3(), q0 = V3(), q1 = V3(), q2 = V3();
  let CH0 = 0;
  function prepara(state){
    /* referencial da escápula neste estado (origem e eixos em coordenadas do mundo) */
    EV.scap.toWorld(L0V, 1, state, E.o);
    EV.scap.toWorld(LX, 1, state, E.ex).sub(E.o); EV.scap.toWorld(LY, 1, state, E.ey).sub(E.o); EV.scap.toWorld(LZ, 1, state, E.ez).sub(E.o);
    E.I.set(0, 0, 0);
    for (let k = 0; k < NC; k++){
      EV.scap.toWorld(INS[k], 1, state, E.ins[k]); E.I.add(E.ins[k]);
      const d = DCH[k];
      E.D[k].set(0, 0, 0).addScaledVector(E.ex, d.x).addScaledVector(E.ey, d.y).addScaledVector(E.ez, d.z).normalize();
    }
    E.I.multiplyScalar(1 / NC);
    q1.copy(A).addScaledVector(U0, 1.5 * ESP1);                        // meio da faixa no nível de C4
    const corda = E.I.distanceTo(q1);
    if (!CH0) CH0 = corda;
    const r = corda / CH0;
    /* esticado, o ventre afina e os cordões chegam mais perto uns dos outros; encurtado, engrossam e se afastam */
    E.esp = clamp(Math.pow(1 / r, 0.45), 0.86, 1.2);
    /* f = 1 em repouso ou esticado; cai a 0 quando a corda encurta 20%: aí as alças se alinham com a corda */
    E.f = clamp(1 + (r - 1) / 0.2, 0, 1);
    tmp.copy(E.I).sub(q1).multiplyScalar(1 / corda);
    const w = lerp(0.3, 1, E.f);
    E.dirS.copy(DIR1).multiplyScalar(w).addScaledVector(tmp, 1 - w).normalize();
    E.PU5.copy(PU[3]).addScaledVector(E.dirS, 3.5);                    // a faixa chega ao nível de C4 já nessa direção
    for (let k = 0; k < NC; k++){
      const P0 = E.P0[k].copy(A).addScaledVector(U0, k * ESP1 * E.esp), I = E.ins[k], K = E.K[k], TK = E.TK[k];
      /* cotovelo: ponto da corda + desvio de repouso (some quando o músculo encurta) */
      referencial(P0, I);
      K.copy(P0).lerp(I, LAM[k]).addScaledVector(R1, OFF[k].x * E.f).addScaledVector(R2, OFF[k].y * E.f).addScaledVector(R3, OFF[k].z * E.f);
      const la = K.distanceTo(P0), lb = I.distanceTo(K);
      uu.copy(K).sub(P0).multiplyScalar(1 / la); q0.copy(I).sub(K).multiplyScalar(1 / lb);
      TK.copy(uu).add(q0).normalize();
      E.A1[k].copy(P0).addScaledVector(E.dirS, 0.45 * la);
      E.A2[k].copy(K).addScaledVector(TK, -0.4 * la);
      E.B1[k].copy(K).addScaledVector(TK, 0.42 * lb);
      /* chegada de repouso só enquanto não dobra para trás; encurtado, ela gira toda para a corda (f → 0) */
      const wd = E.f * smoothstep(0.05, 0.6, E.D[k].dot(q0));
      q2.copy(E.D[k]).multiplyScalar(wd).addScaledVector(q0, 1 - wd).normalize();
      /* e nunca se afasta da corda (cotovelo → inserção) mais que em repouso + 10° */
      const cq = clamp(q2.dot(q0), -1, 1), th = Math.acos(cq);
      if (TH0[k] < 0) TH0[k] = th;
      else if (th > TH0[k] + TH_FOLGA){
        uu.copy(q2).addScaledVector(q0, -cq); const l = uu.length();
        if (l > 1e-6) q2.copy(q0).multiplyScalar(Math.cos(TH0[k] + TH_FOLGA)).addScaledVector(uu, Math.sin(TH0[k] + TH_FOLGA) / l);
      }
      E.B2[k].copy(I).addScaledVector(q2, -0.38 * lb);
    }
  }
  const LAM = [0, 0, 0, 0], OFF = nv(), UK = [0.5, 0.5, 0.5, 0.5];   // (calculados em repouso, abaixo)
  const TH0 = [-1, -1, -1, -1], TH_FOLGA = 10 * Math.PI / 180;        // ângulo chegada × corda em repouso (gravado no 1º prepara)
  /* referencial da corda de um cordão (o desvio do cotovelo acompanha a corda, não o giro da escápula) */
  const R1 = V3(), R2 = V3(), R3 = V3(), YUP = V3(0, 1, 0);
  function referencial(P0, I){
    R1.copy(I).sub(P0).normalize(); R2.crossVectors(R1, YUP); const l = R2.length();
    if (l < 1e-6) R2.set(1, 0, 0); else R2.multiplyScalar(1 / l);
    R3.crossVectors(R1, R2);
  }
  /* cordão de C1 (borda lateral da faixa), s em 0..SA (0 = origem em C1, SA = nível de C4) */
  function centro(s, out){
    const f = clamp(s, 0, SA) / SA * 3, i = Math.min(2, Math.floor(f)), u = f - i, u2 = u * u, u3 = u2 * u;
    const p0 = PU[i], p1 = PU[i + 1], p2 = PU[i + 2], p3 = i === 2 ? E.PU5 : PU[i + 3];
    const a = -0.5 * u3 + u2 - 0.5 * u, b = 1.5 * u3 - 2.5 * u2 + 1, c = -1.5 * u3 + 2 * u2 + 0.5 * u, d = 0.5 * u3 - 0.5 * u2;
    return out.set(a * p0.x + b * p1.x + c * p2.x + d * p3.x, a * p0.y + b * p1.y + c * p2.y + d * p3.y, a * p0.z + b * p1.z + c * p2.z + d * p3.z);
  }
  /* parte de baixo do cordão k, u em 0..1 (0 = nível de C4, UK = cotovelo, 1 = inserção) */
  function bez(k, u, out){
    let P, B1, B2, I;
    if (u < UK[k]){ u /= UK[k]; P = E.P0[k]; B1 = E.A1[k]; B2 = E.A2[k]; I = E.K[k]; }
    else { u = (u - UK[k]) / (1 - UK[k]); P = E.K[k]; B1 = E.B1[k]; B2 = E.B2[k]; I = E.ins[k]; }
    const m = 1 - u, a = m * m * m, b = 3 * m * m * u, c = 3 * m * u * u, d = u * u * u;
    return out.set(a * P.x + b * B1.x + c * B2.x + d * I.x, a * P.y + b * B1.y + c * B2.y + d * I.y, a * P.z + b * B1.z + c * B2.z + d * I.z);
  }
  /* vetor que atravessa a faixa (de um cordão ao vizinho) em s */
  const cruz = (s, out) => out.copy(U0).multiplyScalar(lerp(ESP0, ESP1, smoothstep(0.05, SA, s)) * E.esp);
  /* onde cada cordão entra na faixa (s) */
  const S0 = [0, 0, 0, SA], JS = 0.12;
  const TJ = [0, 0.2, 0.22, 0.36], DJ = nv();                            // trecho de entrada (fração do cordão) e desvio até a origem
  /* ponto do cordão k em t (0 origem … 1 inserção) */
  function ponto(k, t, out){
    const s = S0[k] + (1 - S0[k]) * t;
    if (s < SA){ centro(s, out); out.addScaledVector(cruz(s, q2), k); }
    else bez(k, (s - SA) / (1 - SA), out);
    if (k && t < TJ[k]){ const x = 1 - t / TJ[k]; out.addScaledVector(DJ[k], x * x); }
    return out;
  }
  prepara(EV.REST);
  for (let k = 0; k < NC; k++){
    /* cotovelo de repouso → fração da corda (LAM) + desvio (OFF); e onde ele cai no parâmetro da parte de baixo (UK) */
    const P0 = E.P0[k], I = E.ins[k], K = KC.clone().addScaledVector(U0, (k - 1.5) * SPK).add(V3(0, -(k - 1.5) * DYK, 0)).addScaledVector(KV, DK[k]);
    tmp.copy(I).sub(P0); LAM[k] = clamp(K.clone().sub(P0).dot(tmp) / tmp.lengthSq(), 0.2, 0.9);
    q0.copy(K).sub(q1.copy(P0).lerp(I, LAM[k])); referencial(P0, I);   // desvio no referencial da corda
    OFF[k].set(q0.dot(R1), q0.dot(R2), q0.dot(R3));
    UK[k] = K.distanceTo(P0) / (K.distanceTo(P0) + I.distanceTo(K));
  }
  TH0.fill(-1); prepara(EV.REST);                                      // (agora com o cotovelo de verdade: grava TH0)
  for (let k = 1; k < 3; k++){
    /* o cordão k entra na faixa na altura do seu processo transverso */
    let lo = 0, hi = SA;
    for (let it = 0; it < 30; it++){ const m = (lo + hi) / 2; if (centro(m, q0).y > ORIG[k].y - 0.2) lo = m; else hi = m; }
    S0[k] = (lo + hi) / 2;
  }
  for (let k = 1; k < NC; k++){ ponto(k, 0, q1); DJ[k].copy(ORIG[k]).sub(q1); }

  /* --------------------------------------------- romboide menor: campo de alturas (referencial da escápula) */
  const HF = {X0: -3.4, Y0: 0.6, D: 0.4, NX: 11, NY: 13, src: [], ok: false};
  HF.z = new Float32Array(HF.NX * HF.NY);
  {
    const app = window.EVAPP, rh = app && app.parts && app.parts.rhomboids;
    if (rh && rh.group){
      rh.group.updateWorldMatrix(true, true);
      const x0 = HF.X0 - 1.6, x1 = HF.X0 + HF.NX * HF.D + 1.0, y0 = HF.Y0 - 1.6, y1 = HF.Y0 + HF.NY * HF.D + 1.6;
      rh.group.traverse(m => {
        if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return;
        const a = m.geometry.attributes.position.array, M = m.matrixWorld.elements, idx = [];
        for (let i = 0; i + 2 < a.length; i += 3){
          const x = a[i], y = a[i + 1], z = a[i + 2];
          const wx = M[0] * x + M[4] * y + M[8] * z + M[12] - E.o.x, wy = M[1] * x + M[5] * y + M[9] * z + M[13] - E.o.y, wz = M[2] * x + M[6] * y + M[10] * z + M[14] - E.o.z;
          if (wx + E.o.x < 0.3) continue;                              // só o lado direito
          const lx = wx * E.ex.x + wy * E.ex.y + wz * E.ex.z, ly = wx * E.ey.x + wy * E.ey.y + wz * E.ey.z, lz = wx * E.ez.x + wy * E.ez.y + wz * E.ez.z;
          if (lx > x0 && lx < x1 && ly > y0 && ly < y1 && lz > -4.5 && lz < 3) idx.push(i);
        }
        if (idx.length) HF.src.push({m, idx: Uint32Array.from(idx)});
      });
      HF.ok = HF.src.length > 0;
    }
  }
  function enchHF(){
    const z = HF.z; z.fill(-99);
    const {X0, Y0, D, NX, NY} = HF, o = E.o, ex = E.ex, ey = E.ey, ez = E.ez;
    for (const s of HF.src){
      const g = s.m.geometry, at = g && g.attributes.position; if (!at) continue;
      const a = at.array, M = s.m.matrixWorld.elements, idx = s.idx;
      for (let n = 0; n < idx.length; n++){
        const i = idx[n]; if (i + 2 >= a.length) break;
        const x = a[i], y = a[i + 1], zz = a[i + 2];
        const wx = M[0] * x + M[4] * y + M[8] * zz + M[12] - o.x, wy = M[1] * x + M[5] * y + M[9] * zz + M[13] - o.y, wz = M[2] * x + M[6] * y + M[10] * zz + M[14] - o.z;
        const ix = Math.floor(((wx * ex.x + wy * ex.y + wz * ex.z) - X0) / D), iy = Math.floor(((wx * ey.x + wy * ey.y + wz * ey.z) - Y0) / D);
        if (ix < 0 || iy < 0 || ix >= NX || iy >= NY) continue;
        const lz = wx * ez.x + wy * ez.y + wz * ez.z, c = iy * NX + ix;
        if (lz > z[c]) z[c] = lz;
      }
    }
  }
  /* face de trás (dorsal) do osso perto do ângulo superior, no referencial da escápula: tabela feita uma vez com
     EV.scap.boneDist (descendo em z até encostar no osso). Serve para saber se um ponto do cordão está NA FRENTE do
     osso (aí o romboide, que fica atrás do osso, não conta). Não é usada para empurrar: um cordão que passa na
     frente do osso (Ombros, rotação para cima) seria levado por cima do ângulo superior — era o gancho. */
  const OS = {X0: -0.8, Y0: -0.3, D: 0.25, NX: 17, NY: 21};
  OS.z = new Float32Array(OS.NX * OS.NY).fill(-99);
  {
    const p = V3();
    for (let j = 0; j < OS.NY; j++) for (let i = 0; i < OS.NX; i++){
      const x = OS.X0 + (i + 0.5) * OS.D, y = OS.Y0 + (j + 0.5) * OS.D;
      let z = 1.6, d = 1;
      for (let n = 0; n < 40 && z > -2.5; n++){ d = EV.scap.boneDist(p.set(x, y, z)); if (d < 0.01) break; z -= Math.max(d, 0.03); }
      if (z > -2.5 && d < 0.05) OS.z[j * OS.NX + i] = z;
    }
  }
  /* altura (z local) da face de cima do romboide (T = HF) ou do osso (T = OS) em (x, y) locais; −99 = nada ali */
  function alturaHF(lx, ly, T){
    const {X0, Y0, D, NX, NY} = T || HF, z = (T || HF).z;
    const fx = (lx - X0) / D - 0.5, fy = (ly - Y0) / D - 0.5, ix = Math.floor(fx), iy = Math.floor(fy), ux = fx - ix, uy = fy - iy;
    if (ix < -1 || iy < -1 || ix >= NX || iy >= NY) return -99;
    const g = (i, j) => (i < 0 || j < 0 || i >= NX || j >= NY) ? -99 : z[j * NX + i];
    const a = g(ix, iy), b = g(ix + 1, iy), c = g(ix, iy + 1), d = g(ix + 1, iy + 1);
    if (a > -90 && b > -90 && c > -90 && d > -90) return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
    return Math.max(a, b, c, d);                                       // na borda do romboide: o mais alto dos vizinhos (cobre a quina)
  }

  /* ----------------------------------------------------------------- estações dos cordões */
  const mk = () => { const a = []; for (let i = 0; i <= SEG; i++) a.push(V3()); return a; };
  const PR = [], UR = [], RA = [], RB = [], RA0 = [], RB0 = [], VEN = [], FR = [], L0 = [0, 0, 0, 0];
  for (let k = 0; k < NC; k++){ PR.push(mk()); UR.push(mk());
    for (const a of [RA, RB, RA0, RB0, VEN, FR]) a.push(new Float32Array(SEG + 1)); }
  for (let k = 0; k < NC; k++) RB0[k].fill(0.25);                      // provisório (o perfil de verdade é feito abaixo)
  /* Onde o cordão passaria por dentro do gradil (costelas 1–2) ele é afastado na radial (envoltória suave: nunca
     menos que o necessário); onde passaria por dentro do romboide menor, é levantado na normal da escápula, e onde
     entraria no osso antes da ponta, sai pela normal do osso — esses dois com o `perfil`, abaixo. */
  const DSP = new Float32Array(SEG + 1), NUC = Math.max(5, Math.round(SEG * 0.16)), KER = new Float32Array(NUC + 1);
  for (let j = 0; j <= NUC; j++) KER[j] = 0.5 + 0.5 * Math.cos(Math.PI * j / NUC);          // núcleo do alisamento (cosseno)
  const empurra = (P, i0, i1, desloca) => {
    const a = Math.max(1, i0 - NUC), b = Math.min(SEG - 1, i1 + NUC);
    for (let i = a; i <= b; i++){
      let d = 0;
      for (let j = Math.max(i0, i - NUC); j <= Math.min(i1, i + NUC); j++){ const v = DSP[j] * KER[Math.abs(i - j)]; if (v > d) d = v; }
      d *= Math.min(1, (SEG - i) / 3);                                 // a inserção não sai do lugar
      if (d > 1e-4) desloca(P[i], d);
    }
  };
  const radial = (p, d) => { const dz = p.z - EV.thorax.zc(p.y), r = Math.hypot(p.x, dz) || 1; p.x += p.x / r * d; p.z += dz / r * d; };
  /* Perfil do afastamento (romboide, osso, cordão vizinho), em DT, a partir das faltas em DSP: envoltória de
     inclinação limitada (≥ falta + margem em cada estação), duas médias ponderadas de ±JAN cm ao longo do cordão,
     solta aos poucos nos últimos `solta` cm (a ponta não sai do lugar) e uma última média curta (que encolhe perto
     da ponta), para a fita não dobrar onde começa a soltar. SS = comprimento acumulado do cordão por estação. */
  const SS = new Float32Array(SEG + 1), DT = new Float32Array(SEG + 1), DT2 = new Float32Array(SEG + 1);
  const INCL = 0.5, JAN = 1.3, JAN2 = 0.8, MARG_P = 0.25 * INCL * JAN, SOLTA = 2.1, SOLTA_OS = 0.9, FOLGA_OS = 0.04;
  const comprimentos = P => { SS[0] = 0; for (let i = 1; i <= SEG; i++) SS[i] = SS[i - 1] + P[i].distanceTo(P[i - 1]); return SS[SEG]; };
  const media = (a, b, jan0, ponta) => {                               // núcleo biquadrado no comprimento (contínuo)
    let lo = 0;
    for (let i = 0; i <= SEG; i++){
      const jan = ponta ? Math.max(0.05, Math.min(jan0, SS[SEG] - SS[i])) : jan0;   // perto da ponta a janela encolhe
      while (SS[lo] < SS[i] - jan) lo++;
      let sw = 0, sv = 0;
      for (let j = lo; j <= SEG && SS[j] <= SS[i] + jan; j++){ const q = (SS[j] - SS[i]) / jan, w = (1 - q * q) * (1 - q * q); sw += w; sv += w * a[j]; }
      b[i] = sv / sw;
    }
  };
  function perfil(i0, i1, solta){
    const Lc = SS[SEG];
    for (let i = 0; i <= SEG; i++){
      let e = 0;
      for (let j = i0; j <= i1; j++){ if (DSP[j] <= 0) continue; const v = DSP[j] + MARG_P - INCL * Math.abs(SS[i] - SS[j]); if (v > e) e = v; }
      DT[i] = e;
    }
    media(DT, DT2, JAN); media(DT2, DT, JAN);
    for (let i = 0; i <= SEG; i++) DT[i] *= smoothstep(0, solta, Lc - SS[i]);
    media(DT, DT2, JAN2, true);
    for (let i = 0; i <= SEG; i++) DT[i] = DT2[i] * smoothstep(0, 0.1, Lc - SS[i]);
  }
  const GB = V3(), gp = V3(), gl = V3();
  const local = (p, out) => { const wx = p.x - E.o.x, wy = p.y - E.o.y, wz = p.z - E.o.z;
    return out.set(wx * E.ex.x + wy * E.ex.y + wz * E.ex.z, wx * E.ey.x + wy * E.ey.y + wz * E.ey.z, wx * E.ez.x + wy * E.ez.y + wz * E.ez.z); };
  const SA_I = [0, 0, 0, 0];                                           // primeira estação de cada cordão na parte de baixo
  function estacoes(k, state){
    const P = PR[k], U = UR[k], rb = RB0[k]; let L = 0, i0 = -1, i1 = -1;
    for (let i = 0; i <= SEG; i++){
      ponto(k, i / SEG, P[i]);
      let falta = 0;
      if (P[i].y < YTOPO && i < SEG - 1){
        falta = MARG - EV.thorax.clearance(P[i], state, true);         // só onde há osso (sem a cúpula acima da 1ª costela)
        if (falta > 0){ if (i0 < 0) i0 = i; i1 = i; } else falta = 0;
      }
      DSP[i] = falta;
    }
    if (i0 >= 0) empurra(P, i0, i1, radial);
    const Lc = comprimentos(P);
    /* romboide menor: levanta na normal da escápula (até a ponta: o perfil solta sozinho no fim) */
    i0 = i1 = -1;
    for (let i = 0; i <= SEG; i++){
      let falta = 0;
      if (i >= SA_I[k] && HF.ok){
        local(P[i], gp);
        const h = alturaHF(gp.x, gp.y);
        if (h > -90){
          falta = h + rb[i] + GAP - gp.z;
          if (falta > 0){ const hz = alturaHF(gp.x, gp.y, OS); if (hz > -90 && gp.z + rb[i] < hz - 0.1) falta = 0; }   // na frente do osso
          if (falta > 0){ if (i0 < 0) i0 = i; i1 = i; } else falta = 0;
        }
      }
      DSP[i] = falta;
    }
    if (i0 >= 0){ perfil(i0, i1, SOLTA); for (let i = SA_I[k]; i <= SEG; i++) if (DT[i] > 1e-4) P[i].addScaledVector(E.ez, DT[i]); }
    /* osso (EV.scap.boneDist): onde o cordão entraria nele antes do último SOLTA_OS cm, sai pela normal média do osso
       (pesada pela falta) */
    i0 = i1 = -1; GB.set(0, 0, 0);
    for (let i = 0; i <= SEG; i++){
      let falta = 0;
      if (i >= SA_I[k] && Lc - SS[i] > SOLTA_OS){
        local(P[i], gp); const d = EV.scap.boneDist(gp);
        falta = rb[i] + FOLGA_OS - d;
        if (falta > 0){
          if (i0 < 0) i0 = i; i1 = i;
          const e = 0.05, gx = EV.scap.boneDist(gl.set(gp.x + e, gp.y, gp.z)) - EV.scap.boneDist(gl.set(gp.x - e, gp.y, gp.z)),
            gy = EV.scap.boneDist(gl.set(gp.x, gp.y + e, gp.z)) - EV.scap.boneDist(gl.set(gp.x, gp.y - e, gp.z)),
            gz = EV.scap.boneDist(gl.set(gp.x, gp.y, gp.z + e)) - EV.scap.boneDist(gl.set(gp.x, gp.y, gp.z - e));
          const gn = falta / (Math.hypot(gx, gy, gz) || 1);
          GB.addScaledVector(E.ex, gx * gn).addScaledVector(E.ey, gy * gn).addScaledVector(E.ez, gz * gn);
        } else falta = 0;
      }
      DSP[i] = falta;
    }
    if (i0 >= 0 && GB.lengthSq() > 1e-12){ GB.normalize(); perfil(i0, i1, SOLTA_OS); for (let i = SA_I[k]; i <= SEG; i++) if (DT[i] > 1e-4) P[i].addScaledVector(GB, DT[i]); }
    /* orientação da seção: U0 na faixa; embaixo a fita gira até ficar deitada na escápula (largura no plano dela) */
    for (let i = 0; i <= SEG; i++){
      const s = S0[k] + (1 - S0[k]) * i / SEG, w = smoothstep(0.25, 0.8, (s - SA) / (1 - SA));
      if (w <= 0){ U[i].copy(U0); continue; }
      tmp.copy(P[Math.min(SEG, i + 1)]).sub(P[Math.max(0, i - 1)]);
      uu.crossVectors(tmp, E.ez); const l = uu.length();
      if (l < 1e-6){ U[i].copy(U0); continue; }
      uu.multiplyScalar(1 / l); if (uu.dot(i ? U[i - 1] : U0) < 0) uu.negate();   // contínuo ao longo do cordão (sem virar a fita)
      U[i].copy(U0).multiplyScalar(1 - w).addScaledVector(uu, w).normalize();
    }
    for (let i = 1; i <= SEG; i++) L += P[i].distanceTo(P[i - 1]);
    return L;
  }
  for (let k = 0; k < NC; k++){ const s0 = S0[k]; SA_I[k] = Math.max(0, Math.min(SEG, Math.ceil((SA - s0) / (1 - s0) * SEG))); }
  /* perfil de repouso: raios [ao longo da faixa, espessura] por estação, pela distância (cm) à origem e à inserção */
  const R_TEN = [0.09, 0.08, 0.08, 0.08], L_TEN = [1.4, 0.35, 0.3, 0.3], R_VEN = [0.33, 0.32, 0.315, 0.31];
  const ACH_A = 1.1, ACH_B = 0.72, YCHEIO = EV.spine.v('C7').pos.y + 0.6;   // achatamento do ventre; altura em que o cordão já tem a largura toda
  if (HF.ok) enchHF();
  for (let k = 0; k < NC; k++){
    const L = L0[k] = estacoes(k, EV.REST), P = PR[k];
    let d = 0, dCheio = 0;
    for (let i = 1; i <= SEG; i++){ d += P[i].distanceTo(P[i - 1]); if (P[i].y > YCHEIO) dCheio = d; }
    dCheio = Math.max(dCheio, L_TEN[k] + 2.5);
    d = 0;
    for (let i = 0; i <= SEG; i++){
      if (i) d += P[i].distanceTo(P[i - 1]);
      FR[k][i] = d / L;
      const d1 = L - d, cresce = smoothstep(L_TEN[k] * 0.55, L_TEN[k] + 0.6, d);     // tendão → músculo
      const afina = lerp(k ? 0.5 : 0.38, 1, smoothstep(L_TEN[k], dCheio, d));          // do alto do pescoço até a base: de ~40% a 100%
      const rv = R_VEN[k] * afina * (0.97 + 0.06 * Math.sin(Math.PI * clamp(d / L * 1.15, 0, 1)));
      RA0[k][i] = lerp(R_TEN[k], lerp(0.30, rv * ACH_A, smoothstep(0.2, 2.6, d1)), cresce);   // na inserção: fita larga…
      RB0[k][i] = lerp(R_TEN[k] * 0.9, lerp(0.06, rv * ACH_B, smoothstep(0.7, 2.6, d1)), cresce); // …e fina
      VEN[k][i] = cresce * smoothstep(0.8, 3.4, d1);                   // quanto do "engrossar" vale aqui (0 nos tendões)
    }
  }

  /* --------------------------------------------------------------------- textura e material */
  function texturas(){
    const W = 1024, H = 256, P0 = EV.pal || {}, pm = P0.muscle || {}, pt = P0.tendon || {};
    const pal = {base: pm.base || '#b05a30', light: pm.light || '#d47e46', dark: pm.dark || '#6c2d15', tb: pt.base || '#e2c188', tl: pt.light || '#f3dfb4', osso: P0.bone || '#f5f2e9'};
    const novo = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const cv = novo(), cb = novo(), x = cv.getContext('2d'), b = cb.getContext('2d');
    let seed = 90217; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    /* fundo: a base da paleta puxada para o escuro e um pouco menos saturada (terracota da prancha) */
    const fundo = new THREE.Color(pal.base).lerp(new THREE.Color(pal.dark), 0.3).multiplyScalar(0.8);
    x.fillStyle = '#' + fundo.getHexString(); x.fillRect(0, 0, W, H); b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
    x.lineCap = b.lineCap = 'round';
    /* fibras ao longo de X: [quantidade, espessura mín., máx., opacidade mín., máx., comprimento mín., máx. (fração de W)] */
    const niveis = [[10, 16, 40, 0.08, 0.20, 0.5, 1.3], [70, 3, 10, 0.10, 0.26, 0.3, 1.0], [220, 0.8, 2.4, 0.10, 0.32, 0.15, 0.8]];
    for (let nv2 = 0; nv2 < niveis.length; nv2++) for (let i = 0; i < niveis[nv2][0]; i++){
      const [, w0, w1, a0, a1, l0, l1] = niveis[nv2];
      const y = rnd() * H, x0 = rnd() * W * 1.3 - W * 0.3, len = W * lerp(l0, l1, rnd()), w = lerp(w0, w1, rnd() * rnd()), claro = rnd() < 0.45, al = lerp(a0, a1, rnd());
      const amp = rnd() * 3, ph = rnd() * 7, fr = (1 + Math.floor(rnd() * 3)) * Math.PI / W;
      for (const [c, cl, es] of [[x, pal.light, pal.dark], [b, '#ffffff', '#000000']]){
        if (c === b && nv2 === 2) continue;                            // o relevo fica só com as faixas largas (as finas serrilhavam o brilho)
        c.strokeStyle = claro ? cl : es; c.globalAlpha = al * (claro ? 0.75 : 1); c.lineWidth = w;
        for (const oy of [-H, 0, H]){                                  // repete em Y: a textura dá a volta no cordão
          c.beginPath();
          for (let q = 0; q <= len; q += 32){ const xx = x0 + q, yy = y + oy + Math.sin(ph + xx * fr) * amp; if (q === 0) c.moveTo(xx, yy); else c.lineTo(xx, yy); }
          c.stroke();
        }
      }
    }
    /* septos: linhas escuras finas ao longo do cordão (≈ 4 em cada face), levemente onduladas */
    const NSP = 9;
    for (let n = 0; n < NSP; n++){
      const y = (n + 0.5 + (rnd() - 0.5) * 0.4) / NSP * H, amp = 1.5 + rnd() * 2.5, ph = rnd() * 6;
      for (const [c, cor, al, lw] of [[x, pal.dark, 0.42, 2.6], [b, '#000000', 0.55, 4]]){
        c.strokeStyle = cor; c.globalAlpha = al; c.lineWidth = lw;
        c.beginPath();
        for (let xx = 0; xx <= W; xx += 16){ const yy = y + Math.sin(ph + xx * 0.011) * amp; if (xx === 0) c.moveTo(xx, yy); else c.lineTo(xx, yy); }
        c.stroke();
      }
    }
    /* pontas em tendão, com a transição desfiada (cada faixa de fibras muda num ponto diferente) */
    x.globalAlpha = b.globalAlpha = 1;
    const tb = new THREE.Color(pal.tb), tl = new THREE.Color(pal.tl), osso = new THREE.Color(pal.osso);
    const rgba = (c, a) => 'rgba(' + Math.round(c.r * 255) + ',' + Math.round(c.g * 255) + ',' + Math.round(c.b * 255) + ',' + a + ')';
    const cO = new THREE.Color(), cI = new THREE.Color(), cM = new THREE.Color();
    for (let r = 0; r < H; r += 2){
      const j = (rnd() - 0.5) * 0.06 + 0.015 * Math.sin(r / H * Math.PI * 6);
      cO.copy(tb).lerp(tl, rnd() * 0.6).multiplyScalar(0.93);          // origem: tendão creme
      cI.copy(tl).lerp(osso, 0.55 + 0.4 * rnd());                      // inserção: quase da cor do osso
      cM.copy(fundo).lerp(tl, 0.45);                                   // meio do caminho na inserção: laranja claro (sem degrau)
      const a1 = clamp(0.10 + j * 0.6, 0.03, 0.16), a2 = clamp(0.165 + j * 1.3, a1 + 0.02, 0.26), b1 = clamp(0.80 + j * 1.0, 0.72, 0.86), b2 = clamp(0.88 + j * 0.8, b1 + 0.03, 0.93), b3 = clamp(0.95 + j * 0.5, b2 + 0.02, 0.98);
      for (const [c, co, cm, ci] of [[x, rgba(cO, 1), rgba(cM, 0.55), rgba(cI, 1)], [b, 'rgba(128,128,128,0.75)', 'rgba(128,128,128,0.4)', 'rgba(128,128,128,0.8)']]){
        const z = s => s.replace(/,[\d.]+\)$/, ',0)');
        const g = c.createLinearGradient(0, 0, W, 0);
        g.addColorStop(0, co); g.addColorStop(a1, co); g.addColorStop(a2, z(co)); g.addColorStop(b1, z(cm)); g.addColorStop(b2, cm); g.addColorStop(b3, ci); g.addColorStop(1, ci);
        c.fillStyle = g; c.fillRect(0, r, W, 2);
      }
    }
    const pronto = (c, cor) => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (cor) t.encoding = THREE.sRGBEncoding; return t; };
    return {map: pronto(cv, true), bump: pronto(cb, false)};
  }
  const tex = texturas();
  const mat = EV.mats.muscle({map: tex.map, bumpMap: tex.bump, bump: 0.05});

  /* ----------------------------------------------------------------------------- as malhas */
  /* na textura (u): 0–0,10 tendão de origem · 0,10–0,18 transição · músculo · 0,80–0,95 clareando · tendão de inserção */
  const mapaU = (d, L, k) => { const a = L_TEN[k], b = a + 0.7, c = L - 2.9, e = L - 0.7;
    return d < a ? 0.10 * d / a : d < b ? lerp(0.10, 0.18, (d - a) / (b - a)) : d < c ? lerp(0.18, 0.80, (d - b) / (c - b)) : d < e ? lerp(0.80, 0.95, (d - c) / (e - c)) : lerp(0.95, 1, (d - e) / (L - e)); };
  const cordoes = [], rr = [0, 0];
  for (const side of [1, -1]) for (let k = 0; k < NC; k++){
    const ra = RA[k], rb = RB[k], U = UR[k];
    /* (opções só para CRIAR a malha com EV.mesh.tube: daí em diante quem escreve os vértices é `malhas`, abaixo) */
    const opts = {segments: SEG, radial: RAD, caps: true, capRings: CAP,
      radius: t => { const i = Math.round(t * SEG); rr[0] = ra[i]; rr[1] = rb[i]; return rr; },
      up: t => U[Math.round(t * SEG)]};
    cordoes.push({side, k, P: PR[k], opts, m: null});
  }
  /* cordões não vizinhos não se atravessam: onde a distância entre os eixos fica menor que a soma das espessuras
     (+ SEPM), cada um se afasta metade, na direção que os separa no ponto pior, com o mesmo perfil liso */
  const PARES = [[0, 2], [0, 3], [1, 3]], SEPM = 0.05, NB = V3(), FB = new Float32Array(SEG + 1);
  const rmin = (k, i) => Math.min(RA[k][i], RB[k][i]);
  function separa(){
    for (const [a, b] of PARES){
      const PA = PR[a], PB = PR[b], i0 = Math.max(SA_I[a], 1), j0 = Math.max(SA_I[b], 1);
      let pior = 0, ia = -1, ib = -1;
      DSP.fill(0); FB.fill(0);
      for (let i = i0; i <= SEG - 2; i++) for (let j = j0; j <= SEG - 2; j++){
        const g = PA[i].distanceTo(PB[j]) - rmin(a, i) - rmin(b, j) - SEPM;
        if (g < 0){ if (-g > DSP[i]) DSP[i] = -g; if (-g > FB[j]) FB[j] = -g; if (g < pior){ pior = g; ia = i; ib = j; } }
      }
      if (ia < 0) continue;
      NB.copy(PA[ia]).sub(PB[ib]); const l = NB.length();
      if (l < 1e-4) NB.copy(E.ez); else NB.multiplyScalar(1 / l);
      for (let i = 0; i <= SEG; i++) DSP[i] *= 0.55;
      comprimentos(PA); perfil(i0, SEG - 2, 0.8); for (let i = 1; i < SEG; i++) if (DT[i] > 1e-4) PA[i].addScaledVector(NB, DT[i]);
      for (let i = 0; i <= SEG; i++) DSP[i] = FB[i] * 0.55;
      comprimentos(PB); perfil(j0, SEG - 2, 0.8); for (let i = 1; i < SEG; i++) if (DT[i] > 1e-4) PB[i].addScaledVector(NB, -DT[i]);
    }
  }
  function atualiza(state){
    prepara(state);
    if (HF.ok) enchHF();
    for (let k = 0; k < NC; k++){
      const L = estacoes(k, state);
      /* volume constante: encurtou, engrossa; esticou, afina (só no ventre) */
      const eng = clamp(Math.sqrt(L0[k] / L), 0.86, 1.2) - 1, ra = RA[k], rb = RB[k], a0 = RA0[k], b0 = RB0[k], v = VEN[k];
      for (let i = 0; i <= SEG; i++){ const f = 1 + eng * v[i]; ra[i] = a0[i] * f; rb[i] = b0[i] * f; }
    }
    separa();
  }
  /* Escreve position/normal dos oito tubos no lugar. Mesma malha de EV.mesh.tube (anéis elípticos com semi-eixo a
     ao longo de U, calotas nas pontas), mas cada anel é calculado UMA vez, para o lado direito, e gravado também
     espelhado em X no cordão esquerdo — com a volta do anel invertida, para as faces continuarem viradas para
     fora. Senos e cossenos vêm de tabela. (É o que mantém o `update` bem abaixo de 1 ms.) */
  const COLS = RAD + 1, CJ = new Float32Array(COLS), SJ = new Float32Array(COLS);
  for (let j = 0; j <= RAD; j++){ CJ[j] = Math.cos(j / RAD * Math.PI * 2); SJ[j] = Math.sin(j / RAD * Math.PI * 2); }
  const CSC = [], CSN = []; for (let e = 1; e <= CAP; e++){ const ps = e / CAP * Math.PI / 2; CSC.push(e === CAP ? 1e-4 : Math.cos(ps)); CSN.push(Math.sin(ps)); }
  function malhas(){
    for (let k = 0; k < NC; k++){
      const P = PR[k], U = UR[k], ra = RA[k], rb = RB[k], gR = cordoes[k].m.geometry, gL = cordoes[NC + k].m.geometry;
      const pr = gR.attributes.position.array, nr = gR.attributes.normal.array, pl = gL.attributes.position.array, nl = gL.attributes.normal.array;
      for (let i = 0; i <= SEG; i++){
        const pa = P[i ? i - 1 : 0], pb = P[i < SEG ? i + 1 : SEG], c = P[i], u = U[i];
        let tx = pb.x - pa.x, ty = pb.y - pa.y, tz = pb.z - pa.z, il = 1 / (Math.sqrt(tx * tx + ty * ty + tz * tz) || 1);
        tx *= il; ty *= il; tz *= il;
        let d = u.x * tx + u.y * ty + u.z * tz, ax = u.x - tx * d, ay = u.y - ty * d, az = u.z - tz * d, al = ax * ax + ay * ay + az * az;
        if (al < 1e-10){ ax = Math.abs(tx) < 0.9 ? 1 : 0; ay = ax ? 0 : 1; az = 0; d = ax * tx + ay * ty; ax -= tx * d; ay -= ty * d; az = -tz * d; al = ax * ax + ay * ay + az * az; }
        il = 1 / Math.sqrt(al); ax *= il; ay *= il; az *= il;
        const bx = ty * az - tz * ay, by = tz * ax - tx * az, bz = tx * ay - ty * ax;
        const a = Math.max(ra[i], 1e-4), b = Math.max(rb[i], 1e-4), nAnel = (i === 0 || i === SEG) ? CAP : 0, hc = Math.min(a, b);
        for (let e = 0; e <= nAnel; e++){
          /* e = 0: o anel da estação; e > 0: anéis da calota (encolhem e avançam ao longo da tangente) */
          const sc = e ? CSC[e - 1] : 1, sg = i === 0 ? -1 : 1, off = e ? sg * hc * CSN[e - 1] : 0, kt = e ? sg * CSN[e - 1] / hc : 0;
          const row = e ? (i === 0 ? CAP - e : CAP + SEG + e) : CAP + i;
          const ox = c.x + tx * off, oy = c.y + ty * off, oz = c.z + tz * off, ka = sc / a, kb = sc / b, sa = a * sc, sb = b * sc;
          let n = row * COLS * 3, m = (row * COLS + RAD) * 3;
          for (let j = 0; j <= RAD; j++, n += 3, m -= 3){
            const cs = CJ[j], sn = SJ[j], qa = sa * cs, qb = sb * sn, wa = ka * cs, wb = kb * sn;
            const x = ox + ax * qa + bx * qb, y = oy + ay * qa + by * qb, z = oz + az * qa + bz * qb;
            let nx = ax * wa + bx * wb + tx * kt, ny = ay * wa + by * wb + ty * kt, nz = az * wa + bz * wb + tz * kt;
            const nn = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= nn; ny *= nn; nz *= nn;
            pr[n] = x; pr[n + 1] = y; pr[n + 2] = z; nr[n] = nx; nr[n + 1] = ny; nr[n + 2] = nz;
            pl[m] = -x; pl[m + 1] = y; pl[m + 2] = z; nl[m] = -nx; nl[m + 1] = ny; nl[m + 2] = nz;
          }
        }
      }
      gR.attributes.position.needsUpdate = gR.attributes.normal.needsUpdate = gL.attributes.position.needsUpdate = gL.attributes.normal.needsUpdate = true;
    }
  }
  atualiza(EV.REST);
  for (const c of cordoes){
    const g = EV.mesh.tube(c.P, c.opts), k = c.k;
    g.boundingSphere.set(V3(0, 49, 2), 40);                            // fixa e folgada: os cordões se mexem
    /* uv.x pela distância ao longo do cordão (as zonas de tendão da textura caem nas pontas, com o tamanho certo);
       cor de vértice: sulco escuro do lado de cada vizinho e do lado de dentro (encostado no pescoço) */
    const uv = g.attributes.uv.array, col = g.attributes.color.array, cols = RAD + 1, L = L0[k];
    for (let r = 0; r < SEG + 1 + 2 * CAP; r++){
      const i = clamp(r - CAP, 0, SEG), d = FR[k][i] * L, s = S0[k] + (1 - S0[k]) * (i / SEG);
      const u = mapaU(d, L, k);
      const junto = k ? smoothstep(0.3 * TJ[k], TJ[k], i / SEG) : 1;                                   // este cordão já entrou na faixa?
      const viz1 = k < NC - 1 ? smoothstep(S0[k + 1] + 0.3 * JS, S0[k + 1] + JS, s) : 0;                 // vizinho de índice maior (lado +U)
      const viz0 = k > 0 ? junto : 0;                                                                  // vizinho de índice menor (lado −U)
      for (let j = 0; j <= RAD; j++){
        const n = r * cols + j, a = j / RAD * Math.PI * 2, cs = Math.cos(a), sn = -Math.sin(a) * c.side;   // sn > 0: lado de fora
        uv[n * 2] = u;
        let occ = 0.95 * viz1 * Math.pow(Math.max(0, cs), 3) + 0.95 * viz0 * Math.pow(Math.max(0, -cs), 3) + 0.30 * Math.pow(Math.max(0, -sn), 2);
        occ = Math.min(0.85, occ) * (1 - 0.8 * smoothstep(L - 2.6, L - 0.6, d));                     // no leque os sulcos somem aos poucos
        col[n * 3] = 1 - occ * 0.50; col[n * 3 + 1] = 1 - occ * 0.72; col[n * 3 + 2] = 1 - occ * 0.78;
      }
    }
    g.attributes.uv.needsUpdate = true; g.attributes.color.needsUpdate = true;
    c.m = new THREE.Mesh(g, mat); c.m.castShadow = c.m.receiveShadow = true; group.add(c.m);
  }
  malhas();

  /* marcador 1: sobre a faixa, na altura de C7 (como na referência) */
  const centroInf = (u, out) => { out.set(0, 0, 0); for (let k = 0; k < NC; k++) out.add(bez(k, u, q1)); return out.multiplyScalar(1 / NC); };
  let SM = 0.3;
  { let lo = 0, hi = 1; for (let it = 0; it < 30; it++){ const m = (lo + hi) / 2; if (centroInf(m, q0).y > EV.spine.v('C7').pos.y - 0.85) lo = m; else hi = m; } SM = (lo + hi) / 2; }
  const comprimento = state => { prepara(state); let s = 0; for (let k = 0; k < NC; k++){ let L = 0; for (let i = 0; i <= 14; i++){ ponto(k, i / 14, i & 1 ? q1 : q0); if (i) L += q0.distanceTo(q1); } s += L; } return s; };
  const compRest = comprimento(EV.REST);
  /* (strain e o marcador reescrevem o rascunho `E` para o estado pedido; `update` sempre o refaz antes de usar) */
  return {group, tint: [mat],
    update(state){ atualiza(state); malhas(); },
    strain(state){ return comprimento(state) / compRest - 1; },
    markers: [{n: 1, label: 'Elevador da escápula', pos: state => {
      prepara(state);
      const p = centroInf(SM, V3());
      centroInf(Math.min(1, SM + 0.03), q2).sub(centroInf(Math.max(0, SM - 0.03), q0)).normalize();
      return p.addScaledVector(q0.crossVectors(U0, q2).normalize(), 0.9).addScaledVector(U0, -0.65);   // lado de fora (através × tangente), sobre os cordões de C1–C2
    }}]};
});
})();
