/* Peça `shoulder` — escápulas e clavículas.

   ESCÁPULA: modelada UMA vez, em coordenadas locais da escápula direita (EV.scap.L), como uma função de distância
   (SDF) feita sob medida e transformada em malha por EV.mesh.fromSDF. Os dois lados usam a mesma geometria, posta
   no lugar por EV.scap.place(malha, side, state) — a escápula é rígida, então o `update` só troca matrizes.
   As medidas abaixo são NOMINAIS (cm, as mesmas de EV.scap.L antes da escala K); a SDF final é escalada por K.
   Peças da SDF:
     · lâmina  — placa curva com contorno 2D livre (campo de distância numa grade), fossa infraespinal levemente
                 côncava entre o lábio fino da borda medial e o cordão grosso da borda lateral (que se levanta na
                 face dorsal), ângulo inferior em cunha fina e ângulo superior arredondado; dobra para a frente
                 acima da espinha (fossa supraespinal);
     · espinha — "loft" ao longo de x: em cada corte x = const a seção é um quadrilátero arredondado (base de cima,
                 quina de cima da crista, lábio de baixo, base de baixo). É um volume só: rampa larga do lado da
                 fossa supraespinal, crista larga e roliça, face de baixo íngreme (pende um pouco sobre a fossa
                 infraespinal). Nasce baixa e larga na raiz e sobe para fora; a borda lateral livre (incisura
                 espinoglenoidal) é cavada por um cilindro;
     · acrômio — placa larga e espessa (prateleira) com contorno 2D próprio, fundida à crista sem degrau;
     · colo, glenoide (com a cavidade cavada), tubérculo infraglenoidal e processo coracoide em gancho.
   A malha passa pelos marcos de EV.scap.L e a borda medial segue EV.scap.medial(t) (onde os músculos se prendem).
   Depois do fromSDF há um acabamento local: alisamento + projeção de volta na superfície, normais pelo gradiente
   (alisadas), modelado de atlas gravado na cor de vértice e dizimação das regiões lisas (menos triângulos onde a
   superfície quase não curva). A face costal não é mais funda que a da peça provisória (folga do gradil).
   A função de distância fica disponível para as outras peças em EV.scap.boneDist(pLocal).

   CLAVÍCULA: tubo em S de seção variável (extremidade esternal grossa, corpo roliço, extremidade acromial chata
   que pousa sobre o acrômio), construído uma vez num referencial próprio (X = esternoclavicular →
   acromioclavicular) e tratado como rígido: o `update` só reorienta a malha entre EV.sternum.sc(side, state) e
   EV.scap.toWorld(EV.scap.L.ac, side, state). */
(() => {
EV.register('shoulder', ({THREE, EV, quality}) => {
  const S = EV.sdf, L = EV.scap.L, group = new THREE.Group(), osso = EV.mats.bone();
  const K = -L.infAngle.y / 13.4, IK = 1 / K;                        // escala das medidas nominais
  const q = EV.clamp(quality || 1, 0.3, 1.5);
  const PI = Math.PI, sst = EV.smoothstep;
  const smin = (a, b, k) => { const h = k - Math.abs(a - b); return (a < b ? a : b) - (h > 0 ? h * h * 0.25 / k : 0); };
  const smax = (a, b, k) => { const h = k - Math.abs(a - b); return (a > b ? a : b) + (h > 0 ? h * h * 0.25 / k : 0); };

  /* ------------------------------------------------------------------ utilidades de curva e de campo 2D */
  /* Contorno fechado suave por pontos de controle [x, y, ...atributos] (Hermite com nós centrípetos):
     devolve pontos a cada ~passo cm, com os atributos interpolados junto. */
  function contorno(ctrl, passo){
    const n = ctrl.length, m = ctrl[0].length, t = [0];
    for (let i = 0; i < n; i++){ const a = ctrl[i], b = ctrl[(i + 1) % n]; t.push(t[i] + Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]))); }
    const tg = [];
    for (let i = 0; i < n; i++){
      const a = ctrl[(i + n - 1) % n], b = ctrl[(i + 1) % n], dt = (t[i + 1] - t[i]) + (i ? t[i] - t[i - 1] : t[n] - t[n - 1]);
      tg.push(a.map((v, c) => (b[c] - v) / dt));
    }
    const out = [];
    for (let i = 0; i < n; i++){
      const p = ctrl[i], pn = ctrl[(i + 1) % n], h = t[i + 1] - t[i], g0 = tg[i], g1 = tg[(i + 1) % n];
      const sub = Math.max(1, Math.round(Math.hypot(pn[0] - p[0], pn[1] - p[1]) / passo));
      for (let s = 0; s < sub; s++){
        const u = s / sub, u2 = u * u, u3 = u2 * u, r = new Array(m);
        for (let c = 0; c < m; c++) r[c] = (2 * u3 - 3 * u2 + 1) * p[c] + (u3 - 2 * u2 + u) * h * g0[c] + (-2 * u3 + 3 * u2) * pn[c] + (u3 - u2) * h * g1[c];
        out.push(r);
      }
    }
    return out;
  }
  /* Campo 2D de um contorno fechado, lido com interpolação bilinear:
     · distância com sinal (negativa dentro) numa grade de `passo` cm, medida até o contorno amostrado bem fino
       (trechos de ~0,07 cm: a borda sai lisa, sem as facetas que viravam serrilhado e "contas" de brilho); a busca
       do trecho mais próximo pula blocos de trechos pelo círculo que os envolve, e o sinal vem do lado do trecho;
     · atributos dos vértices do contorno (colunas 2…) numa grade mais grossa (`passoA`), como média ponderada pela
       proximidade da borda.
     ler(F, x, y) escreve [distância, atributos…] em F.o (vetor reaproveitado). */
  function campo2D(ctrl, x0, y0, x1, y1, passo, passoA){
    const fino = contorno(ctrl, 0.07), n = fino.length, na = ctrl[0].length - 2;
    const ax = new Float64Array(n), ay = new Float64Array(n), ex = new Float64Array(n), ey = new Float64Array(n), il = new Float64Array(n);
    let area = 0;
    for (let s = 0; s < n; s++){ const a = fino[s], b = fino[(s + 1) % n]; ax[s] = a[0]; ay[s] = a[1]; ex[s] = b[0] - a[0]; ey[s] = b[1] - a[1]; il[s] = 1 / Math.max(1e-12, ex[s] * ex[s] + ey[s] * ey[s]); area += a[0] * b[1] - b[0] * a[1]; }
    const sgn = area > 0 ? 1 : -1, CH = 10, nc = Math.ceil(n / CH), ccx = new Float64Array(nc), ccy = new Float64Array(nc), cr = new Float64Array(nc);
    for (let c = 0; c < nc; c++){
      const s0 = c * CH, s1 = Math.min(n, s0 + CH); let ax0 = 1e9, ay0 = 1e9, ax1 = -1e9, ay1 = -1e9;
      for (let s = s0; s <= s1; s++){ const p = fino[s % n]; if (p[0] < ax0) ax0 = p[0]; if (p[0] > ax1) ax1 = p[0]; if (p[1] < ay0) ay0 = p[1]; if (p[1] > ay1) ay1 = p[1]; }
      ccx[c] = (ax0 + ax1) / 2; ccy[c] = (ay0 + ay1) / 2; cr[c] = 0.5 * Math.hypot(ax1 - ax0, ay1 - ay0);
    }
    const nx = Math.ceil((x1 - x0) / passo) + 1, ny = Math.ceil((y1 - y0) / passo) + 1, D = new Float32Array(nx * ny);
    let bi = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){
      const px = x0 + i * passo, py = y0 + j * passo;
      /* começa pelo bloco do trecho mais próximo do nó anterior: o melhor valor já sai perto do final e quase todos
         os outros blocos são pulados pelo círculo */
      let best = 1e18;
      const c0 = (bi / CH) | 0;
      for (let q = 0; q < nc; q++){
        const c = q === 0 ? c0 : q <= c0 ? q - 1 : q;
        const cx = px - ccx[c], cy = py - ccy[c], dc = Math.sqrt(cx * cx + cy * cy) - cr[c];
        if (dc > 0 && dc * dc >= best) continue;
        for (let s = c * CH, s1 = Math.min(n, s + CH); s < s1; s++){
          const wx = px - ax[s], wy = py - ay[s];
          let u = (wx * ex[s] + wy * ey[s]) * il[s]; u = u < 0 ? 0 : u > 1 ? 1 : u;
          const dx = wx - ex[s] * u, dy = wy - ey[s] * u, d2 = dx * dx + dy * dy;
          if (d2 < best){ best = d2; bi = s; }
        }
      }
      D[i + j * nx] = ((ex[bi] * (py - ay[bi]) - ey[bi] * (px - ax[bi])) * sgn > 0 ? -1 : 1) * Math.sqrt(best);
    }
    /* atributos: média com peso 1/d⁴ — perto da borda vale o da própria borda; no meio da lâmina, onde duas
       bordas ficam à mesma distância, os valores se misturam sem degrau */
    const gros = contorno(ctrl, 0.3), m = gros.length, anx = Math.ceil((x1 - x0) / passoA) + 1, any = Math.ceil((y1 - y0) / passoA) + 1;
    const A = []; for (let a = 0; a < na; a++) A.push(new Float32Array(anx * any));
    const acc = new Float64Array(na);
    for (let j = 0; j < any; j++) for (let i = 0; i < anx; i++){
      const px = x0 + i * passoA, py = y0 + j * passoA; let W = 0; acc.fill(0);
      for (let s = 0; s < m; s++){
        const pa = gros[s], pb = gros[(s + 1) % m], gx = pb[0] - pa[0], gy = pb[1] - pa[1], wx = px - pa[0], wy = py - pa[1];
        let u = (wx * gx + wy * gy) / Math.max(1e-12, gx * gx + gy * gy); u = u < 0 ? 0 : u > 1 ? 1 : u;
        const dx = wx - gx * u, dy = wy - gy * u, d2 = dx * dx + dy * dy, w = 1 / ((d2 + 0.003) * (d2 + 0.003));
        W += w; for (let a = 0; a < na; a++) acc[a] += w * (pa[2 + a] + (pb[2 + a] - pa[2 + a]) * u);
      }
      for (let a = 0; a < na; a++) A[a][i + j * anx] = acc[a] / W;
    }
    return {D, nx, x0, y0, ip: 1 / passo, mx: nx - 1.001, my: ny - 1.001, A, anx, aip: 1 / passoA, amx: anx - 1.001, amy: any - 1.001, o: new Float64Array(na + 1)};
  }
  function ler(F, x, y){
    const o = F.o;
    let u = (x - F.x0) * F.ip, v = (y - F.y0) * F.ip, fora = 0;
    if (u < 0){ fora += u * u; u = 0; } else if (u > F.mx){ const e = u - F.mx; fora += e * e; u = F.mx; }
    if (v < 0){ fora += v * v; v = 0; } else if (v > F.my){ const e = v - F.my; fora += e * e; v = F.my; }
    let i = u | 0, j = v | 0, fu = u - i, fv = v - j, k = i + j * F.nx, nx = F.nx;
    const g = F.D;
    o[0] = (g[k] * (1 - fu) + g[k + 1] * fu) * (1 - fv) + (g[k + nx] * (1 - fu) + g[k + nx + 1] * fu) * fv;
    if (fora > 0){ const e = Math.sqrt(fora) / F.ip; o[0] = Math.sqrt(o[0] * o[0] + e * e); }
    u = (x - F.x0) * F.aip; v = (y - F.y0) * F.aip;
    u = u < 0 ? 0 : u > F.amx ? F.amx : u; v = v < 0 ? 0 : v > F.amy ? F.amy : v;
    i = u | 0; j = v | 0; fu = u - i; fv = v - j; nx = F.anx; k = i + j * nx;
    const w00 = (1 - fu) * (1 - fv), w10 = fu * (1 - fv), w01 = (1 - fu) * fv, w11 = fu * fv;
    for (let a = 0; a < F.A.length; a++){ const h = F.A[a]; o[a + 1] = h[k] * w00 + h[k + 1] * w10 + h[k + nx] * w01 + h[k + nx + 1] * w11; }
    return o;
  }
  /* Tabela de parâmetros em função de x: linhas [x, p1, p2…] interpoladas por Hermite monótono e amostradas a cada `passo`. */
  function tabela(rows, passo){
    const n = rows.length, m = rows[0].length - 1, xs = rows.map(r => r[0]), x0 = xs[0], N = Math.round((xs[n - 1] - x0) / passo), cols = [];
    for (let c = 1; c <= m; c++){
      const ys = rows.map(r => r[c]), tg = new Array(n), col = new Float32Array(N + 2);
      for (let i = 0; i < n; i++){
        const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); tg[i] = (ys[b] - ys[a]) / (xs[b] - xs[a]);
        /* sem ultrapassagem (monótona): onde o valor salta depressa de um nó para o outro, a curva não passa do nó */
        if (i > 0 && i < n - 1){
          const s0 = (ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1]), s1 = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
          if (s0 * s1 <= 0) tg[i] = 0; else { const lim = 3 * Math.min(Math.abs(s0), Math.abs(s1)); if (Math.abs(tg[i]) > lim) tg[i] = Math.sign(tg[i]) * lim; }
        }
      }
      for (let k = 0; k <= N + 1; k++){
        const x = Math.min(xs[n - 1], x0 + k * passo); let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
        const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
        col[k] = (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * tg[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * tg[i + 1];
      }
      cols.push(col);
    }
    return {cols, x0, N, ip: 1 / passo, passo};
  }

  /* =================================================================================== ESCÁPULA (nominal) */
  const nom = v => [v.x * IK, v.y * IK, v.z * IK];
  const INF = nom(L.infAngle), ANG = nom(L.acromionAngle), PONTA = nom(L.acromionTip), GLEN = nom(L.glenoid);
  /* colo da escápula: por onde passa o plano da lâmina. A lâmina fica menos "virada para a frente" que a linha
     raiz–glenoide (na prancha a escápula esquerda, vista de perfil, mostra a face dorsal mais aberta) */
  const COLO = [8.4, -1.7, -0.42];

  /* ---- superfície média da lâmina: plano raiz–ângulo inferior–colo, dobrado para a frente acima da espinha */
  const det = INF[0] * COLO[1] - INF[1] * COLO[0];
  const PA = (INF[2] * COLO[1] - INF[1] * COLO[2]) / det, PB = (INF[0] * COLO[2] - INF[2] * COLO[0]) / det;
  /* acima da espinha a lâmina dobra para a frente (fossa supraespinal); a dobra é suave junto da borda medial
     (os marcos do ângulo superior) e mais forte perto do colo, onde a charneira também desce.
     z0g devolve z e guarda em `incl` o fator de inclinação √(1 + |∇z|²) (para a espessura ser medida na
     perpendicular da lâmina e não ao longo de z). */
  const C1A = 0.13, C1B = 0.85, C2 = 0.02;
  let incl = 1, tEsp = 0;                                             // tEsp: altura acima da linha da espinha (charneira)
  const z0g = (x, y) => {
    const xr = Math.sqrt((x - 6) * (x - 6) + 0.25), xl = 0.5 * (x - 6 + xr), dxl = 0.5 * (1 + (x - 6) / xr);
    const t = y - (0.15 + 0.06 * x - 0.25 * xl), tr = Math.sqrt(t * t + 0.09), tp = 0.5 * (t + tr), dtp = 0.5 * (1 + t / tr);
    const u = x < 1.5 ? 0 : x > 8 ? 1 : (x - 1.5) / 6.5, c1 = C1A + C1B * u * u * (3 - 2 * u), dc1 = C1B * 6 * u * (1 - u) / 6.5;
    const k = (c1 + 2 * C2 * tp) * dtp, gy = PB - k, gx = PA - dc1 * tp - k * (-0.06 + 0.25 * dxl);
    incl = Math.sqrt(1 + gx * gx + gy * gy); tEsp = t;
    return PA * x + PB * y - c1 * tp - C2 * tp * tp;
  };
  const z0 = z0g;

  /* ---- contorno da lâmina visto de trás: [x, y, hB (meia-espessura / raio da borda), wB (largura da faixa de
     borda), viés (deslocamento dorsal do centro da borda)], no sentido ângulo superior → borda superior → colo →
     borda lateral → ângulo inferior → borda medial. A borda lateral e o ângulo inferior seguem a prancha.
     O cordão da borda lateral (~8 mm) engrossa para o lado COSTAL (viés ≈ 0): na face dorsal ele sobe só ~2,5 mm em
     rampa larga. Com o cordão levantado na face dorsal, a escápula esquerda (vista de raspão na prancha) ganhava
     uma faixa clara ao longo da borda lateral que a referência não tem. */
  const borda = [
    [0.50, 3.40, 0.30, 0.6, 0], [0.95, 3.52, 0.30, 0.6, 0], [1.50, 3.48, 0.30, 0.55, 0], [2.10, 3.30, 0.30, 0.5, 0],   // ângulo superior arredondado
    [2.80, 2.92, 0.30, 0.5, 0], [3.60, 2.38, 0.30, 0.5, 0], [4.60, 1.78, 0.30, 0.5, 0], [5.60, 1.32, 0.31, 0.5, 0],   // borda superior, côncava
    [6.45, 1.08, 0.32, 0.5, 0],                                                                              // incisura da escápula
    [7.00, 1.20, 0.34, 0.6, -0.05], [7.75, 1.62, 0.42, 0.8, -0.15], [8.60, 1.45, 0.52, 1.0, -0.28], [9.05, 0.30, 0.60, 1.2, -0.30],
    [9.22, -0.90, 0.62, 1.3, -0.10], [9.22, -2.40, 0.62, 1.3, -0.10], [9.18, -3.45, 0.60, 1.3, 0.0],           // atrás da glenoide
    [8.67, -4.28, 0.56, 1.8, 0.06], [7.95, -4.72, 0.52, 2.2, 0.06], [7.25, -5.38, 0.48, 2.5, 0.05], [6.58, -6.00, 0.45, 2.7, 0.04],
    [5.90, -6.74, 0.44, 2.8, 0.03], [5.21, -7.48, 0.43, 2.8, 0.03], [4.52, -8.37, 0.42, 2.6, 0.03], [3.90, -9.48, 0.41, 2.3, 0.03],
    [3.42, -10.85, 0.39, 1.9, 0.03], [3.01, -11.81, 0.36, 1.5, 0.03], [2.44, -12.67, 0.32, 1.1, 0.02], [1.77, -13.26, 0.29, 0.9, 0.02],
    [1.17, -13.52, 0.27, 0.8, 0.02], [0.72, -13.36, 0.27, 0.8, 0]                                            // ângulo inferior: cunha de ponta fina
  ];
  {
    /* borda medial: segue EV.scap.medial (de baixo para cima) */
    const a = new THREE.Vector3(), b = new THREE.Vector3(), NM = 16;
    for (let i = 0; i <= NM; i++){
      const t = 0.955 - i * 0.955 / NM;
      EV.scap.medial(t, a); EV.scap.medial(Math.max(0, t - 0.02), b);
      let tx = b.x - a.x, ty = b.y - a.y; if (t < 0.02){ EV.scap.medial(0.02, b); tx = a.x - b.x; ty = a.y - b.y; }
      const il = 1 / Math.hypot(tx, ty);
      /* borda fina e rente à face dorsal: a linha de inserção (EV.scap.medial) fica NA quina dorsal da borda, para o
         músculo que chega por ela cobrir o osso; e pouco saliente para dentro, pela folga do gradil na rotação.
         Perto dos ângulos a borda engrossa um pouco. */
      const ai = sst(0.80, 0.96, t), as = sst(0.14, 0.02, t);
      const fora = 0.04 + 0.03 * ai + 0.05 * as;
      borda.push([a.x * IK - ty * il * fora, a.y * IK + tx * il * fora, 0.22 + 0.05 * ai + 0.08 * as, 0.8, -0.08 + 0.08 * ai + 0.08 * as]);
    }
  }
  const _t0 = performance.now(); const _tm = EV._shT = {};
  const FL = campo2D(borda, -2.3, -14.6, 10.3, 4.5, 0.13, 0.3);
  /* meia-espessura da lâmina nas fossas (dorsal / costal). A lâmina não pode ser mais fina que ~1,4 célula da malha
     (no celular a célula é maior): abaixo disso a "surface nets" abre furinhos, sobretudo onde a lâmina é inclinada */
  const HFD = 0.17, HFV = 0.25;
  /* relevo da face dorsal fora das faixas de borda: lábio baixo junto da borda medial (some a ~2 cm dela) e fossa
     supraespinal um pouco mais espessa (lâmina inclinada). Com o cordão da borda lateral, que desce em rampa larga
     (wB ≥ 2 cm), a fossa infraespinal fica côncava ~3 mm de ponta a ponta, sem vales curtos (vista de raspão, como a
     escápula esquerda na prancha, continua um degradê limpo). */
  const relevo = x => 0.12 * Math.exp(-Math.max(0, x + 1.0) / 1.1) * (1 - sst(-1.2, 0.2, tEsp)) + 0.08 * sst(-0.2, 0.8, tEsp);
  const lamina = (x, y, z) => {
    const zm = z0g(x, y), sf = incl, w = (z - zm) / sf;
    if (w > 2.2 || w < -2.2) return (w < 0 ? -w : w) - 1.0;             // longe da placa: limite inferior da distância
    const o = ler(FL, x, y), d = o[0], hB = o[1], wB = o[2], vies = o[3];
    if (d > -hB){ const u = d + hB, c = w - vies; return Math.sqrt(u * u + c * c) - hB; }      // borda arredondada
    const s = -d - hB, g = s < wB ? 0.5 + 0.5 * Math.cos(PI * s / wB) : 0;
    const hd = HFD + (hB + vies - HFD) * g + (1 - g) * relevo(x), hv = HFV + (hB - vies - HFV) * g;
    const a = w - hd, b = -hv - w;
    return a > b ? a : b;
  };

  /* ---- espinha: loft ao longo de x. Seção = quadrilátero arredondado [x, base de cima A (y, z), quina de cima da
     crista B (y, z), lábio de baixo C (y, z), base de baixo D (y, z), raio]. Perfis ao longo de x:
       EZT altura do alto da crista · ER raio · EYL y mais baixo do lábio (a linha de sombra da prancha) ·
       EFL largura do topo plano da crista · ERA avanço da base de cima em relação à quina de cima (positivo: rampa
       para a fossa supraespinal, junto da raiz; negativo: a crista pende sobre a fossa — lábio de cima — e, vista de
       trás, a face de cima some atrás da crista, que fica um volume só) · EUN recuo da base de baixo em relação
       ao lábio (negativo: a face de baixo aparece por trás; positivo: o lábio pende sobre a fossa) */
  const EX  = [-0.1,  0.6,   1.2,   2.4,   3.5,   4.6,   5.2,   5.8,  6.5,  7.3,  7.9,  8.6,  9.2];
  const EZT = [0.16,  0.27,  0.41,  0.74,  1.03,  1.28,  1.40,  1.47, 1.53, 1.58, 1.60, 1.61, 1.61];
  const ER  = [0.20,  0.25,  0.30,  0.38,  0.44,  0.50,  0.52,  0.54, 0.55, 0.55, 0.55, 0.53, 0.48];
  const EYL = [-0.45, -0.34, -0.28, -0.28, -0.30, -0.15, -0.03, 0.08, 0.20, 0.30, 0.33, 0.27, 0.22];
  const EFL = [0.50,  0.38,  0.28,  0.22,  0.22,  0.24,  0.26,  0.27, 0.27, 0.27, 0.27, 0.29, 0.30];
  const ERA = [0.20,  0.25,  0.28,  0.28,  0.15, -0.10, -0.25, -0.35, -0.35, -0.35, -0.35, -0.35, -0.30];
  const EUN = [-0.20, -0.22, -0.25, -0.26, -0.26, -0.26, -0.26, -0.26, -0.26, -0.26, -0.24, -0.20, -0.10];
  const ESP = EX.map((x, i) => {
    const r = ER[i], yC = EYL[i] + r, zC = EZT[i] - r - 0.06, yB = yC + EFL[i], zB = EZT[i] - r, yA = yB + ERA[i], yD = yC + EUN[i];
    return [x, yA, z0(x, yA) + r - 0.15, yB, zB, yC, zC, yD, z0(x, yD) + r - 0.15, r];    // bases dentro da espessura da lâmina (não passam da face costal)
  }).concat([
    /* raiz do acrômio: só a faixa da crista, que termina dentro da borda posterior da placa do acrômio */
    [9.6,  1.02, 1.00, 1.00, 1.19, 0.68, 1.16, 0.76, 0.95, 0.40],
    [10.0, 0.92, 1.10, 0.92, 1.18, 0.74, 1.17, 0.80, 1.10, 0.36]
  ]);
  const TS = tabela(ESP, 0.05), TC = TS.cols;
  /* incisura espinoglenoidal: borda lateral livre da espinha, côncava — um cilindro ao longo de y cava a cunha */
  const NCX = 10.2, NCZ = -1.6, NCR = 2.3;
  const py = new Float64Array(4), pz = new Float64Array(4);
  const espinha = (x, y, z) => {
    let u = (x - TS.x0) * TS.ip, fora = 0;
    if (u < 0){ fora = -u * TS.passo; u = 0; } else if (u > TS.N){ fora = (u - TS.N) * TS.passo; u = TS.N; }
    const i = Math.min(TS.N - 1, u | 0), f = u - i;
    for (let k = 0; k < 4; k++){ const a = TC[2 * k], b = TC[2 * k + 1]; py[k] = a[i] + (a[i + 1] - a[i]) * f; pz[k] = b[i] + (b[i + 1] - b[i]) * f; }
    const r = TC[8][i] + (TC[8][i + 1] - TC[8][i]) * f;
    let best = 1e18, dentro = false;
    for (let s = 0, e = 3; s < 4; e = s++){
      const ey = py[s] - py[e], ez = pz[s] - pz[e], wy = y - py[e], wz = z - pz[e];
      let h = (wy * ey + wz * ez) / (ey * ey + ez * ez + 1e-12); h = h < 0 ? 0 : h > 1 ? 1 : h;
      const dy = wy - ey * h, dz = wz - ez * h, d2 = dy * dy + dz * dz;
      if (d2 < best) best = d2;
      if ((pz[e] > z) !== (pz[s] > z) && y < py[e] + (z - pz[e]) / ez * ey) dentro = !dentro;
    }
    let d = (dentro ? -1 : 1) * Math.sqrt(best) - r;
    if (fora > 0) d = d > 0 ? Math.sqrt(d * d + fora * fora) : (d > fora ? d : fora);
    return smax(d, NCR - Math.hypot(x - NCX, z - NCZ), 0.35) * 0.9;
  };

  /* ---- acrômio: prateleira larga e espessa. Plano por O (na borda posterior, logo abaixo do ângulo), eixo e1 = +x
     (ao longo da crista), subindo para a frente ~23°: a ponta e a articulação acromioclavicular (EV.scap.L.ac)
     ficam SOBRE a face de cima da placa (é ali que a clavícula pousa); (p, s) = coordenadas no plano, c = altura */
  const AO = [ANG[0], ANG[1] - 0.28, ANG[2]];
  const dyA = PONTA[1] - 0.42 - AO[1], dzA = PONTA[2] - AO[2], lA = Math.hypot(dyA, dzA);
  /* an = normal do plano (para cima e para trás); a2 = an × e1 = "para a frente" dentro do plano */
  const an = [0, -dzA / lA, dyA / lA], a2 = [0, an[2], -an[1]];
  const HA = 0.42, RA = 0.44;
  const acrP = [                                                     // [p, s, raio da borda]; a cauda medial afila para dentro da crista; a borda medial recua para fora (x ≳ 10)
    [-4.20, 0.50, 0.40], [-3.00, 0.10, RA], [-2.00, 0.00, RA], [-0.90, 0.00, RA], [-0.10, 0.10, RA], [0.45, 0.62, RA], [1.00, 1.30, RA],
    [1.50, 1.98, RA], [1.95, 2.65, RA], [2.22, 3.30, RA], [2.20, 3.82, RA], [1.86, 4.14, RA], [1.30, 4.20, RA],
    [0.70, 4.04, RA], [0.00, 3.74, RA], [-0.90, 3.30, RA], [-1.36, 2.62, RA], [-1.50, 1.98, RA], [-1.90, 1.52, RA], [-2.60, 1.16, 0.42], [-3.30, 0.90, 0.40]
  ];
  _tm.FL = performance.now() - _t0;
  const FA = campo2D(acrP, -5.2, -1.2, 3.4, 5.4, 0.1, 0.4);
  const acromio = (x, y, z) => {
    const ry = y - AO[1], rz = z - AO[2], p = x - AO[0], s = ry * a2[1] + rz * a2[2], c = ry * an[1] + rz * an[2];
    if (c > 2.2 || c < -2.2) return (c < 0 ? -c : c) - 1.0;
    const o = ler(FA, p, s), d = o[0], hB = o[1];
    if (d > -hB){ const u = d + hB; return Math.sqrt(u * u + c * c) - hB; }
    const e = -d - hB, g = e < 0.6 ? 0.5 + 0.5 * Math.cos(PI * e / 0.6) : 0;
    return Math.abs(c) - (HA + (hB - HA) * g);
  };

  /* ---- glenoide (cavidade voltada para fora, ~4 mm de fundo, com lábio), colo largo e tubérculo infraglenoidal */
  const GC = [GLEN[0] - 0.40, GLEN[1] + 0.10, GLEN[2]];               // fundo da cavidade (o marco fica no plano do lábio)
  const gn = new THREE.Vector3(0.995, 0.03, 0.09).normalize(), gu = new THREE.Vector3(0, 1, 0), gd = new THREE.Vector3();
  gu.addScaledVector(gn, -gu.dot(gn)).normalize(); gd.crossVectors(gn, gu);
  const MG = (c, off) => new THREE.Matrix4().makeBasis(gn, gu, gd).setPosition(c[0] + gn.x * off, c[1] + gn.y * off, c[2] + gn.z * off);
  const GB = [GC[0] - gn.x * 0.20, GC[1] - gn.y * 0.20, GC[2] - gn.z * 0.20];      // centro do disco (a face fica ~0,4 à frente do fundo)
  const disco = (x, y, z) => {
    const rx = x - GB[0], ry = y - GB[1], rz = z - GB[2];
    const n = rx * gn.x + ry * gn.y + rz * gn.z, v = rx * gu.x + ry * gu.y + rz * gu.z + 0.05, w = rx * gd.x + ry * gd.y + rz * gd.z;
    const W = 1.30 - 0.36 * sst(-0.6, 1.7, v);                         // contorno em pera: mais estreito em cima
    const a = (Math.sqrt(v * v / 3.42 + w * w / (W * W)) - 1) * W + 0.3, b = Math.abs(n) - 0.60 + 0.3;
    return (a > b ? (a < 0 ? a : 0) : (b < 0 ? b : 0)) + Math.hypot(a > 0 ? a : 0, b > 0 ? b : 0) - 0.3;
  };
  const glenoide = S.sub(
    S.smooth(0.5, disco,
      S.ellipsoid([8.30, -1.80, -0.98], [1.35, 1.70, 0.98]),
      S.sphere([9.42, -3.42, -1.05], 0.46)),
    S.xform(S.ellipsoid([0, 0, 0], [0.80, 1.52, 0.98]), MG(GC, 0.80)), 0.16);

  /* ---- processo coracoide: sobe do alto do colo, dobra e segue para a frente e para fora (gancho de ponta gorda) */
  const cor = [[8.75, -0.05, -1.95, 0.90], [8.66, 0.45, -2.80, 0.78], [8.90, 0.62, -3.50, 0.68], [9.42, 0.55, -4.15, 0.64], [10.05, 0.20, -4.48, 0.62], [10.60, -0.28, -4.40, 0.58]];
  const corF = cor.slice(1).map((b, i) => S.capsule(cor[i], b, cor[i][3], b[3]));
  const coracoide = (x, y, z) => { let d = corF[0](x, y, z); for (let i = 1; i < corF.length; i++) d = smin(d, corF[i](x, y, z), 0.3); return d; };

  /* ---- união: cada grupo só é avaliado perto da sua caixa (longe dela vale a distância até a caixa, que é um
     limite inferior da distância verdadeira) */
  const caixa = (b, x, y, z) => Math.max(b[0] - x, x - b[3], b[1] - y, y - b[4], b[2] - z, z - b[5]);
  const BE = [-0.9, -1.9, -1.9, 10.9, 3.2, 2.2], BA = [6.2, -0.2, -3.2, 13.9, 3.3, 2.3], BG = [7.0, -4.2, -2.8, 11.0, 0.4, 0.4], BC = [7.4, -1.2, -5.3, 11.5, 2.8, -0.4];
  const MARG = 1.85;
  const fNom = (x, y, z) => {
    let d = lamina(x, y, z), b;
    b = caixa(BE, x, y, z); if (b < MARG) d = smin(d, espinha(x, y, z), 0.45); else if (b < d) d = b;
    b = caixa(BA, x, y, z); if (b < MARG) d = smin(d, acromio(x, y, z), 0.35); else if (b < d) d = b;
    b = caixa(BG, x, y, z); if (b < MARG) d = smin(d, glenoide(x, y, z), 0.40); else if (b < d) d = b;
    b = caixa(BC, x, y, z); if (b < MARG) d = smin(d, coracoide(x, y, z), 0.45); else if (b < d) d = b;
    return d;
  };
  const fEsc = (x, y, z) => K * fNom(x * IK, y * IK, z * IK);
  /* para as outras peças (músculos que se apoiam no osso): distância com sinal de um ponto local até o osso */
  EV.scap.boneDist = Object.assign(p => fEsc(p.x, p.y, p.z), {exact: true});

  _tm.pre = performance.now() - _t0;
  const CEL = 0.215 / Math.pow(q, 0.35), MN = [-2.0 * K, -14.3 * K, -5.5 * K];   // a célula cresce pouco no celular (lâmina fina)
  const geom = EV.mesh.fromSDF(fEsc, {min: MN, max: [13.8 * K, 4.2 * K, 2.5 * K], cell: CEL, ao: true, aoColor: [0.55, 0.53, 0.68], aoRadius: 1.6, aoStrength: 1.1});
  _tm.sdf = performance.now() - _t0;
  {
    /* acabamento da malha. A "surface nets" põe um vértice por célula (a média dos cruzamentos), e nos cordões finos
       das bordas da lâmina — mais estreitos que duas ou três células — esses vértices caem ora de um lado ora do
       outro da quina: o contorno saía serrilhado. Por isso:
       1) QUINA: o vértice de cada célula atravessada pela linha de quina da borda (o próprio contorno 2D, na altura
          do centro do cordão) é posto EM CIMA dessa linha. Células vizinhas ao longo dela são sempre ligadas por
          aresta, então a silhueta da lâmina vista de frente passa a ser exatamente o contorno suave;
       2) os outros vértices: duas passadas de alisamento tangencial (média dos vizinhos), cada uma seguida de
          projeção de volta para f = 0 ao longo do gradiente recalculado no ponto;
       3) normais pelo gradiente de f (passo largo: não acompanham o grão das grades 2D). */
    const P = geom.attributes.position.array, Nn = geom.attributes.normal.array, I = geom.index.array, nV = P.length / 3;
    const acc = new Float32Array(P.length), cnt = new Float32Array(nV), h = 0.16;
    const quina = new Uint8Array(nV);
    {
      const chave = (x, y, z) => Math.floor((x - MN[0]) / CEL) + 1024 * Math.floor((y - MN[1]) / CEL) + 1048576 * Math.floor((z - MN[2]) / CEL);
      const mapa = new Map(); for (let v = 0; v < nV; v++) mapa.set(chave(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]), v);
      const fino = contorno(borda, 0.03), n = fino.length, prim = new Int32Array(nV).fill(-1), num = new Uint16Array(nV), Q = new Float32Array(n * 3);
      for (let s = 0; s < n; s++){
        const c = fino[s], x = c[0], y = c[1], z = z0g(x, y) + c[4] * incl;
        Q[s * 3] = x * K; Q[s * 3 + 1] = y * K; Q[s * 3 + 2] = z * K;
        if (Math.abs(fNom(x, y, z)) > 0.015) continue;                 // ali a borda da lâmina está coberta (espinha, colo, coracoide)
        const v = mapa.get(chave(x * K, y * K, z * K)); if (v === undefined) continue;
        if (prim[v] < 0) prim[v] = s; num[v]++;
      }
      for (let v = 0; v < nV; v++) if (prim[v] >= 0){ const s = ((prim[v] + (num[v] >> 1)) % n) * 3; P[v * 3] = Q[s]; P[v * 3 + 1] = Q[s + 1]; P[v * 3 + 2] = Q[s + 2]; quina[v] = 1; }
    }
    const grad = (x, y, z, o) => {
      let gx = fEsc(x + h, y, z) - fEsc(x - h, y, z), gy = fEsc(x, y + h, z) - fEsc(x, y - h, z), gz = fEsc(x, y, z + h) - fEsc(x, y, z - h);
      const il = 1 / (Math.sqrt(gx * gx + gy * gy + gz * gz) || 1);
      Nn[o] = gx * il; Nn[o + 1] = gy * il; Nn[o + 2] = gz * il;
    };
    for (let it = 0; it < 2; it++){
      acc.fill(0); cnt.fill(0);
      for (let t = 0; t < I.length; t += 3){
        const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
        for (let k = 0; k < 3; k++){ const pa = P[a + k], pb = P[b + k], pc = P[c + k]; acc[a + k] += pb + pc; acc[b + k] += pa + pc; acc[c + k] += pa + pb; }
        cnt[I[t]] += 2; cnt[I[t + 1]] += 2; cnt[I[t + 2]] += 2;
      }
      for (let v = 0; v < nV; v++){
        const o = v * 3, ic = 1 / (cnt[v] || 1);
        if (quina[v]){ if (it === 1) grad(P[o], P[o + 1], P[o + 2], o); continue; }
        let x = P[o] + 0.55 * (acc[o] * ic - P[o]), y = P[o + 1] + 0.55 * (acc[o + 1] * ic - P[o + 1]), z = P[o + 2] + 0.55 * (acc[o + 2] * ic - P[o + 2]);
        if (it === 0) grad(x, y, z, o);                                 // na 2ª passada o 1º passo usa a normal da 1ª (o 2º refaz)
        let d = EV.clamp(fEsc(x, y, z), -0.15, 0.15);
        x -= d * Nn[o]; y -= d * Nn[o + 1]; z -= d * Nn[o + 2];
        if (it === 1){                                                  // última passada: normal refeita no ponto e mais um passo
          grad(x, y, z, o);
          d = EV.clamp(fEsc(x, y, z), -0.12, 0.12);
          x -= d * Nn[o]; y -= d * Nn[o + 1]; z -= d * Nn[o + 2];
        }
        P[o] = x; P[o + 1] = y; P[o + 2] = z;
      }
    }
    _tm.alisa = performance.now() - _t0;
    /* normais: o gradiente ainda traz um ruído pequeno (grades 2D lidas com interpolação bilinear, quinas entre as
       faixas da SDF) que, visto de raspão, vira risquinhos no traço de contorno do material e "contas" de brilho
       nos cordões das bordas. Média com os vizinhos de normal parecida (peso crescente até ~25° de diferença): tira
       o ruído das faces e dos cordões sem apagar as quinas de verdade. */
    for (let it = 0; it < 4; it++){
      acc.fill(0);
      for (let t = 0; t < I.length; t += 3){
        for (let k = 0; k < 3; k++){
          const a = I[t + k] * 3, b = I[t + (k + 1) % 3] * 3;
          const w = (Nn[a] * Nn[b] + Nn[a + 1] * Nn[b + 1] + Nn[a + 2] * Nn[b + 2] - 0.90) * 10;
          if (w > 0){ acc[a] += Nn[b] * w; acc[a + 1] += Nn[b + 1] * w; acc[a + 2] += Nn[b + 2] * w; acc[b] += Nn[a] * w; acc[b + 1] += Nn[a + 1] * w; acc[b + 2] += Nn[a + 2] * w; }
        }
      }
      for (let o = 0; o < P.length; o += 3){
        const x = Nn[o] + 0.5 * acc[o], y = Nn[o + 1] + 0.5 * acc[o + 1], z = Nn[o + 2] + 0.5 * acc[o + 2], il = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
        Nn[o] = x * il; Nn[o + 1] = y * il; Nn[o + 2] = z * il;
      }
    }
    /* triângulos minúsculos que ficaram dobrados nas bordas finas (normal geométrica contra a do vértice): desvira,
       para o recorte de faces de trás não abrir furinhos */
    for (let t = 0; t < I.length; t += 3){
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * (Nn[a] + Nn[b] + Nn[c]) + ny * (Nn[a + 1] + Nn[b + 1] + Nn[c + 1]) + nz * (Nn[a + 2] + Nn[b + 2] + Nn[c + 2]) < 0){ const k = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = k; }
    }
    /* modelado de atlas gravado na cor de vértice (o material do osso a multiplica), por cima da oclusão de ambiente
       lavanda que o fromSDF já gravou:
       · o que olha para baixo (debaixo da espinha, do acrômio, das bordas) puxa de leve para um cinza-lavanda;
       · na face dorsal da lâmina, abaixo da espinha: sombra macia logo sob a crista (mais forte do lado do
         acrômio, onde ela é mais alta), a fossa escurece devagar rumo ao ângulo inferior e um pouco junto da borda
         medial; o cordão da borda lateral fica no claro.
       Depois a cor é alisada pela malha (média com os vizinhos), para virar degradê. */
    const C = geom.attributes.color.array;
    for (let i = 0; i < C.length; i += 3){
      const k = 0.40 * sst(0.05, 0.95, -Nn[i + 1]);
      let r = 1 - 0.30 * k, g = 1 - 0.32 * k, b = 1 - 0.16 * k;
      const x = P[i] * IK, y = P[i + 1] * IK, z = P[i + 2] * IK, zr = z - z0g(x, y), te = tEsp;
      const w = sst(0.25, 0.65, Nn[i + 2]) * sst(1.1, 0.55, zr) * sst(0.4, -0.3, te);
      if (w > 0){
        const kS = sst(-2.6, -0.1, te) * sst(3.0, 7.0, x) * (1 - 0.5 * sst(8.2, 9.6, x)) * w;      // sombra sob a espinha (do lado do acrômio)
        /* faixa junto da borda medial, que alarga para baixo até tomar a lâmina inteira perto do ângulo inferior
           (medido na prancha: 241 → 221 → 208 → 188 de luminância ao descer por x 0,36; o cordão lateral fica claro
           até y ≈ 0,52). u = distância em x até a borda medial */
        const xm = y > -4.5 ? 0.133 * y : y > -8.5 ? -0.6 - 0.025 * (y + 4.5) : y > -11.2 ? -0.5 - 0.13 * (y + 8.5) : -0.15 - 0.45 * (y + 11.2);
        const W = 3.4 + 0.8 * Math.max(0, -7 - y);
        const kD = (0.24 * sst(-3.8, -7.0, y) + 0.18 * sst(-9.8, -13.0, y)) * sst(W, W - 2.4, x - xm) * sst(0.3, -1.8, te) * w;
        r *= (1 - 0.28 * kS) * (1 - kD);
        g *= (1 - 0.29 * kS) * (1 - 1.02 * kD);
        b *= (1 - 0.22 * kS) * (1 - 0.90 * kD);
      }
      /* alto da crista e face de cima do acrômio: na prancha são o branco mais claro do osso */
      const kC = 1 + 0.10 * sst(0.9, 1.5, zr) * sst(0.2, 0.9, Nn[i + 1] + 0.6 * Nn[i + 2]);
      C[i] *= r * kC; C[i + 1] *= g * kC; C[i + 2] *= b * kC;
    }
    for (let it = 0; it < 4; it++){
      acc.fill(0); cnt.fill(0);
      for (let t = 0; t < I.length; t += 3){
        const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
        for (let k = 0; k < 3; k++){ const ca = C[a + k], cb = C[b + k], cc = C[c + k]; acc[a + k] += cb + cc; acc[b + k] += ca + cc; acc[c + k] += ca + cb; }
        cnt[I[t]] += 2; cnt[I[t + 1]] += 2; cnt[I[t + 2]] += 2;
      }
      for (let v = 0; v < nV; v++){ const o = v * 3, ic = 0.6 / (cnt[v] || 1); for (let k = 0; k < 3; k++) C[o + k] = 0.4 * C[o + k] + acc[o + k] * ic; }
    }
  }
  _tm.cor = performance.now() - _t0;
  /* Diagonais: a "surface nets" corta cada quadrilátero sempre pela mesma diagonal. Nas quinas arredondadas (crista
     da espinha, cordões das bordas), que cruzam a grade de viés, a normal interpolada ao longo das diagonais
     "erradas" desenhava dentes de serra no sombreado. Aqui a aresta comum de dois triângulos é trocada pela outra
     diagonal quando esta liga os dois vértices de normais mais parecidas (a aresta passa a correr AO LONGO da
     quina). Só vale se os dois triângulos novos continuarem de frente, sem afinar demais, e se a aresta nova ainda
     não existir. Os vértices não mudam. */
  (function diagonais(passadas){
    const P = geom.attributes.position.array, N = geom.attributes.normal.array, I = geom.index.array, nV = P.length / 3, nT = I.length / 3;
    const dot = (a, b) => N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2];
    const frente = (a, b, c, mx, my, mz) => {                           // triângulo de frente para m e não muito fino
      const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
      const wx = vx - ux, wy = vy - uy, wz = vz - uz, fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx, ar = Math.sqrt(fx * fx + fy * fy + fz * fz);
      const em = Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, wx * wx + wy * wy + wz * wz);
      return ar > 0.16 * em && fx * mx + fy * my + fz * mz > 0.5 * ar;
    };
    for (let pas = 0; pas < passadas; pas++){
      const mapa = new Map(), sujo = new Uint8Array(nT); let feitos = 0;
      for (let h = 0; h < I.length; h++){                              // meia-aresta h: I[h] → o vértice seguinte do triângulo
        const a = I[h], b = I[h - h % 3 + (h + 1) % 3], k = a < b ? a * nV + b : b * nV + a, e = mapa.get(k);
        mapa.set(k, e === undefined ? h : e >= 0 && e < 1e7 ? e + 1e7 * (h + 1) : -1);     // 1ª vez: h; 2ª: par (h1, h2); 3ª: não-variedade
      }
      for (const [k, e] of mapa){
        if (e < 1e7) continue;
        const h2 = Math.floor(e / 1e7) - 1, h1 = e - (h2 + 1) * 1e7, t1 = (h1 / 3) | 0, t2 = (h2 / 3) | 0;
        if (sujo[t1] || sujo[t2]) continue;
        const a = I[h1], b = I[t1 * 3 + (h1 + 1) % 3], c = I[t1 * 3 + (h1 + 2) % 3], d = I[t2 * 3 + (h2 + 2) % 3];
        if (I[h2] !== b || c === d) continue;                           // orientação incoerente: não mexe
        if (dot(c, d) < dot(a, b) + 0.012) continue;
        if (mapa.has(c < d ? c * nV + d : d * nV + c)) continue;
        let mx = N[a * 3] + N[b * 3] + N[c * 3] + N[d * 3], my = N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1] + N[d * 3 + 1], mz = N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2] + N[d * 3 + 2];
        const il = 1 / (Math.sqrt(mx * mx + my * my + mz * mz) || 1); mx *= il; my *= il; mz *= il;
        if (!frente(a, d, c, mx, my, mz) || !frente(d, b, c, mx, my, mz)) continue;
        I[t1 * 3] = a; I[t1 * 3 + 1] = d; I[t1 * 3 + 2] = c; I[t2 * 3] = d; I[t2 * 3 + 1] = b; I[t2 * 3 + 2] = c;
        sujo[t1] = sujo[t2] = 1; mapa.set(c < d ? c * nV + d : d * nV + c, -1); feitos++;
      }
      if (!feitos) break;
    }
    geom.index.needsUpdate = true;
  })(3);
  _tm.diag = performance.now() - _t0;
  /* Dizimação das regiões lisas: colapso de aresta v → u onde as normais do anel de v quase não mudam (faces da
     lâmina, do acrômio e da espinha) e a cor também não. Cada passada colapsa um conjunto independente de vértices
     (os vizinhos ficam travados até a passada seguinte, para as listas de adjacência continuarem valendo). Um
     colapso só vale se a aresta for regular (dois triângulos), se não criar vizinhança dupla, se nenhum triângulo
     virar, afinar demais ou crescer além de `lmax`. As normais e as cores dos vértices que ficam não mudam. */
  (function dizima(cosTol, lmax, passadas){
    const P = geom.attributes.position.array, N = geom.attributes.normal.array, C = geom.attributes.color.array, nV = P.length / 3;
    let I = Uint32Array.from(geom.index.array);
    const marca = new Int32Array(nV), trava = new Uint8Array(nV), viz = new Uint32Array(64), l2 = lmax * lmax;
    for (let pas = 0; pas < passadas; pas++){
      const nT = I.length / 3, ini = new Uint32Array(nV + 1);
      for (let i = 0; i < I.length; i++) ini[I[i] + 1]++;
      for (let v = 0; v < nV; v++) ini[v + 1] += ini[v];
      const adj = new Uint32Array(I.length), pos = ini.slice(0, nV), vivo = new Uint8Array(nT).fill(1);
      for (let t = 0; t < nT; t++) for (let j = 0; j < 3; j++) adj[pos[I[t * 3 + j]]++] = t;
      trava.fill(0); marca.fill(-1);
      let feitos = 0;
      for (let v = 0; v < nV; v++){
        const a0 = ini[v], a1 = ini[v + 1];
        if (trava[v] || a1 - a0 < 3 || a1 - a0 > 12) continue;
        const v3 = v * 3, nx = N[v3], ny = N[v3 + 1], nz = N[v3 + 2];
        /* anel de v: normais e cores parecidas com as de v */
        let nviz = 0, liso = true, cr = 0, cg = 0, cb = 0;
        for (let k = a0; k < a1 && liso; k++){
          const t = adj[k] * 3;
          for (let j = 0; j < 3; j++){
            const w = I[t + j]; if (w === v || marca[w] === v) continue;
            const w3 = w * 3;
            if (N[w3] * nx + N[w3 + 1] * ny + N[w3 + 2] * nz < cosTol){ liso = false; break; }
            marca[w] = v; viz[nviz++] = w; cr += C[w3]; cg += C[w3 + 1]; cb += C[w3 + 2];
          }
        }
        if (!liso || nviz !== a1 - a0) continue;                        // anel irregular (vértice não-variedade): não mexe
        if (Math.abs(cr / nviz - C[v3]) + Math.abs(cg / nviz - C[v3 + 1]) + Math.abs(cb / nviz - C[v3 + 2]) > 0.02) continue;
        /* alvo: o vizinho mais próximo que passa nos testes */
        let alvo = -1, dAlvo = 1e9;
        for (let n = 0; n < nviz; n++){
          const u = viz[n], u3 = u * 3;
          if (trava[u]) continue;
          const dx = P[u3] - P[v3], dy = P[u3 + 1] - P[v3 + 1], dz = P[u3 + 2] - P[v3 + 2], d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= dAlvo) continue;
          /* aresta regular e sem vizinhança dupla: os únicos vizinhos comuns de v e u são os dois vértices opostos */
          let comuns = 0, c1 = -1, c2 = -1;
          for (let k = a0; k < a1; k++){ const t = adj[k] * 3, p0 = I[t], p1 = I[t + 1], p2 = I[t + 2]; if (p0 === u || p1 === u || p2 === u){ const o = p0 !== v && p0 !== u ? p0 : p1 !== v && p1 !== u ? p1 : p2; if (comuns === 0) c1 = o; else c2 = o; comuns++; } }
          if (comuns !== 2 || c1 === c2) continue;
          let ok = true;
          for (let k = ini[u], k1 = ini[u + 1]; k < k1 && ok; k++){ const t = adj[k] * 3; for (let j = 0; j < 3; j++){ const w = I[t + j]; if (w !== u && w !== c1 && w !== c2 && marca[w] === v){ ok = false; break; } } }
          if (!ok) continue;
          /* os triângulos de v que sobram, com u no lugar de v */
          for (let k = a0; k < a1 && ok; k++){
            const t = adj[k] * 3, p0 = I[t], p1 = I[t + 1], p2 = I[t + 2];
            if (p0 === u || p1 === u || p2 === u) continue;
            const A = (p0 === v ? u : p0) * 3, B = (p1 === v ? u : p1) * 3, Cc = (p2 === v ? u : p2) * 3;
            const ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], wx = P[Cc] - P[A], wy = P[Cc + 1] - P[A + 1], wz = P[Cc + 2] - P[A + 2];
            const tx = P[Cc] - P[B], ty = P[Cc + 1] - P[B + 1], tz = P[Cc + 2] - P[B + 2];
            const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx, ar = Math.sqrt(fx * fx + fy * fy + fz * fz);
            const e1 = ux * ux + uy * uy + uz * uz, e2 = wx * wx + wy * wy + wz * wz, e3 = tx * tx + ty * ty + tz * tz, em = e1 > e2 ? (e1 > e3 ? e1 : e3) : (e2 > e3 ? e2 : e3);
            if (em > l2 || ar < 0.12 * em || (fx * nx + fy * ny + fz * nz) < cosTol * ar) ok = false;
          }
          if (ok){ alvo = u; dAlvo = d2; }
        }
        if (alvo < 0) continue;
        for (let k = a0; k < a1; k++){
          const t = adj[k], t3 = t * 3;
          if (I[t3] === alvo || I[t3 + 1] === alvo || I[t3 + 2] === alvo) vivo[t] = 0;
          else if (I[t3] === v) I[t3] = alvo; else if (I[t3 + 1] === v) I[t3 + 1] = alvo; else I[t3 + 2] = alvo;
        }
        trava[v] = 1; for (let n = 0; n < nviz; n++) trava[viz[n]] = 1;
        feitos++;
      }
      if (!feitos) break;
      const I2 = new Uint32Array((nT - feitos * 2) * 3); let m = 0;
      for (let t = 0; t < nT; t++) if (vivo[t]){ I2[m++] = I[t * 3]; I2[m++] = I[t * 3 + 1]; I2[m++] = I[t * 3 + 2]; }
      I = I2;
    }
    /* compacta os vértices que sobraram */
    const novo = new Int32Array(nV).fill(-1); let n2 = 0;
    for (let i = 0; i < I.length; i++) if (novo[I[i]] < 0) novo[I[i]] = n2++;
    const P2 = new Float32Array(n2 * 3), N2 = new Float32Array(n2 * 3), C2n = new Float32Array(n2 * 3);
    for (let v = 0; v < nV; v++){ const w = novo[v]; if (w < 0) continue; for (let k = 0; k < 3; k++){ P2[w * 3 + k] = P[v * 3 + k]; N2[w * 3 + k] = N[v * 3 + k]; C2n[w * 3 + k] = C[v * 3 + k]; } }
    const I3 = n2 > 65535 ? new Uint32Array(I.length) : new Uint16Array(I.length);
    for (let i = 0; i < I.length; i++) I3[i] = novo[I[i]];
    geom.setAttribute('position', new THREE.BufferAttribute(P2, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(N2, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(C2n, 3));
    geom.setIndex(new THREE.BufferAttribute(I3, 1));
    geom.computeBoundingSphere();
  })(q >= 0.9 ? 0.9945 : 0.989, (q >= 0.9 ? 0.95 : 1.25) * K, q >= 0.9 ? 3 : 5);

  _tm.diz = performance.now() - _t0;
  /* =================================================================================== CLAVÍCULA (rígida) */
  /* referencial próprio: X = esternoclavicular → acromioclavicular, Y = para cima, Z = X × Y (para trás, à direita).
     Dois terços mediais convexos para a frente (−Z), terço lateral convexo para trás (+Z); o último trecho desce
     um pouco e pousa, achatado, sobre a face de cima do acrômio. */
  const scv = new THREE.Vector3(), acv = new THREE.Vector3();
  EV.sternum.sc(1, EV.REST, scv); EV.scap.toWorld(L.ac, 1, EV.REST, acv);
  const CL = scv.distanceTo(acv);                                     // comprimento em repouso
  const cpts = [[0, 0, 0], [0.10, 0.05, -0.45], [0.24, 0.12, -1.20], [0.38, 0.18, -1.45], [0.51, 0.20, -0.95], [0.63, 0.18, -0.05],
                [0.76, 0.10, 0.85], [0.87, -0.04, 0.98], [0.95, -0.20, 0.58], [1.0, -0.32, 0.18]].map(p => new THREE.Vector3(p[0] * CL, p[1], p[2]));
  /* [t, raio vertical, raio ântero-posterior]: a extremidade acromial é uma lâmina chata (≤ 0,6 cm de altura por
     ~2 cm de largura) que afila só no fim */
  const rk = [[0, 1.02, 1.08], [0.07, 0.96, 1.02], [0.20, 0.64, 0.70], [0.40, 0.55, 0.59], [0.60, 0.48, 0.66], [0.78, 0.37, 0.90], [0.90, 0.30, 1.04], [0.96, 0.27, 0.96], [1, 0.23, 0.66]];
  const rr = [0, 0];
  const raioClav = t => {
    let i = 0; while (i < rk.length - 2 && t > rk[i + 1][0]) i++;
    const a = rk[i], b = rk[i + 1], u = sst(a[0], b[0], t);
    rr[0] = (a[1] + (b[1] - a[1]) * u) * K; rr[1] = (a[2] + (b[2] - a[2]) * u) * K; return rr;
  };
  const geomClav = EV.mesh.tube(cpts, {segments: Math.round(40 * q), radial: Math.max(8, Math.round(14 * q)), caps: true, capLength: 1.5, radius: raioClav, up: new THREE.Vector3(0, 1, 0)});

  {
    /* a clavícula da referência é mais escura e amarelada por baixo e por trás: sombreado gravado na cor de vértice */
    const Nc = geomClav.attributes.normal.array, Cc = geomClav.attributes.color.array;
    for (let i = 0; i < Nc.length; i += 3){
      const k = sst(-0.7, 0.9, -0.75 * Nc[i + 1] + 0.5 * Nc[i + 2]) * 0.95;
      Cc[i] = 1 - 0.30 * k; Cc[i + 1] = 1 - 0.36 * k; Cc[i + 2] = 1 - 0.52 * k;
    }
  }

  const lados = [1, -1].map(side => {
    const esc = new THREE.Mesh(geom, osso); esc.castShadow = esc.receiveShadow = true; group.add(esc);
    const clav = new THREE.Mesh(geomClav, osso); clav.castShadow = clav.receiveShadow = true; group.add(clav);
    return {side, esc, clav};
  });
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), e3 = new THREE.Vector3(), M = new THREE.Matrix4(), ESP_X = new THREE.Matrix4().makeScale(-1, 1, 1);
  return {group,
    update(state){
      /* clavícula direita: referencial entre a articulação esternoclavicular e a acromioclavicular; a esquerda é o espelho */
      EV.sternum.sc(1, state, scv); EV.scap.toWorld(L.ac, 1, state, acv);
      e1.subVectors(acv, scv); const len = e1.length(); e1.multiplyScalar(1 / len);
      e2.set(0, 1, 0).addScaledVector(e1, -e1.y).normalize(); e3.crossVectors(e1, e2);
      for (const l of lados){
        EV.scap.place(l.esc, l.side, state);
        M.makeBasis(e1, e2, e3).setPosition(scv); M.elements[0] *= len / CL; M.elements[1] *= len / CL; M.elements[2] *= len / CL;
        if (l.side < 0) M.premultiply(ESP_X);
        M.decompose(l.clav.position, l.clav.quaternion, l.clav.scale); l.clav.updateMatrix(); l.clav.matrixWorldNeedsUpdate = true;
      }
    }};
});
})();
