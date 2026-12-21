/* Peça `skull` — crânio (neurocrânio + face), mandíbula e dentes; três malhas, peça estática (sem update).
   Tudo é escrito em cm no referencial local do crânio (+X direita, +Y para cima, +Z posterior, origem no centro da
   calota) e as malhas recebem EV.skull.center / quat / scale. Só o lado DIREITO é descrito: as SDFs são avaliadas
   em |x| e as malhas são geradas para x ≥ 0 e espelhadas (metade do custo).
   As medidas vieram da prancha de referência (vista por trás e pela direita, de leve por baixo): contorno da calota,
   linha nucal, mastoide, arco zigomático, margem lateral da órbita, ramo e borda inferior da mandíbula caem onde
   ela os mostra. */
(() => {
EV.register('skull', ({THREE, EV, quality}) => {
  const S = EV.sdf, sk = EV.skull, T = THREE, i3 = [0, 1, 2], ss = EV.smoothstep, mix = EV.lerp;
  const AO_R = 2.4, LAVANDA = [0.50, 0.47, 0.64], CREME = [0.62, 0.56, 0.42];
  const agora = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  /* ---- primitivas com caixa envolvente (para os grupos saberem onde estão) ---- */
  const B = (f, mn, mx) => { f.mn = mn; f.mx = mx; return f; };
  const ell = (c, r) => B(S.ellipsoid(c, r), i3.map(i => c[i] - r[i]), i3.map(i => c[i] + r[i]));
  const cap = (a, b, ra, rb) => { const m = Math.max(ra, rb === undefined ? ra : rb);
    return B(S.capsule(a, b, ra, rb), i3.map(i => Math.min(a[i], b[i]) - m), i3.map(i => Math.max(a[i], b[i]) + m)); };
  const pla = (a, b, c, t) => B(S.plate(a, b, c, t), i3.map(i => Math.min(a[i], b[i], c[i]) - t / 2), i3.map(i => Math.max(a[i], b[i], c[i]) + t / 2));
  const cxa = (c, h, r) => B(S.box(c, h, r), i3.map(i => c[i] - h[i]), i3.map(i => c[i] + h[i]));        // caixa arredondada
  /* placa poligonal: polígono plano (pontos 3D coplanares, em ordem) com espessura t e bordas arredondadas (t/2).
     Equivale a um leque de S.plate coplanares, mas custa uma função só. */
  const poli = (pts, t) => {
    const N = pts.length, O = pts[0], r = t / 2, n = [0, 0, 0];
    for (let i = 0; i < N; i++){ const a = pts[i], b = pts[(i + 1) % N];                  // normal de Newell
      n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
    const nl = Math.hypot(n[0], n[1], n[2]), nx = n[0] / nl, ny = n[1] / nl, nz = n[2] / nl;
    let ux = pts[1][0] - O[0], uy = pts[1][1] - O[1], uz = pts[1][2] - O[2]; const ud = ux * nx + uy * ny + uz * nz; ux -= ud * nx; uy -= ud * ny; uz -= ud * nz;
    const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
    const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
    const X = new Float64Array(N), Y = new Float64Array(N), IE = new Float64Array(N);
    for (let i = 0; i < N; i++){ const dx = pts[i][0] - O[0], dy = pts[i][1] - O[1], dz = pts[i][2] - O[2]; X[i] = dx * ux + dy * uy + dz * uz; Y[i] = dx * vx + dy * vy + dz * vz; }
    for (let i = 0, j = N - 1; i < N; j = i, i++){ const ex = X[j] - X[i], ey = Y[j] - Y[i]; IE[i] = 1 / Math.max(1e-12, ex * ex + ey * ey); }
    const O0 = O[0], O1 = O[1], O2 = O[2];
    return B((x, y, z) => {
      const px = x - O0, py = y - O1, pz = z - O2, a = px * ux + py * uy + pz * uz, b = px * vx + py * vy + pz * vz, c = px * nx + py * ny + pz * nz;
      let d = 1e18, dentro = false;
      for (let i = 0, j = N - 1; i < N; j = i, i++){
        const ex = X[j] - X[i], ey = Y[j] - Y[i], wx = a - X[i], wy = b - Y[i];
        let h = (wx * ex + wy * ey) * IE[i]; h = h < 0 ? 0 : h > 1 ? 1 : h;
        const bx = wx - ex * h, by = wy - ey * h, q = bx * bx + by * by; if (q < d) d = q;
        const c1 = b >= Y[i], c2 = b < Y[j], c3 = ex * wy > ey * wx;
        if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) dentro = !dentro;
      }
      return (dentro ? (c < 0 ? -c : c) : Math.sqrt(d + c * c)) - r;
    }, i3.map(i => Math.min(...pts.map(q => q[i])) - r), i3.map(i => Math.max(...pts.map(q => q[i])) + r));
  };
  /* barra varrida: seção elíptica (semi-eixo hv ao longo de `up`, hw atravessado) levada ao longo de uma polilinha de
     estações [centro, up, hv, hw]; up, hv e hw são interpolados de estação em estação pelo ponto mais próximo da
     polilinha — a barra sai contínua (sem emendas, vincos nem "nós"), com as pontas arredondadas. */
  const varrer = est => {
    const n = est.length - 1, A = new Float64Array(3 * (n + 1)), U = new Float64Array(3 * (n + 1)), D = new Float64Array(3 * n), IL = new Float64Array(n);
    const HV = est.map(e => e[2]), HW = est.map(e => e[3]), m = Math.max(...HV, ...HW);
    est.forEach((e, i) => { const l = Math.hypot(e[1][0], e[1][1], e[1][2]); for (const j of i3){ A[i * 3 + j] = e[0][j]; U[i * 3 + j] = e[1][j] / l; } });
    for (let i = 0; i < n; i++){ let q = 0; for (const j of i3){ const d = A[i * 3 + 3 + j] - A[i * 3 + j]; D[i * 3 + j] = d; q += d * d; } IL[i] = 1 / Math.max(1e-12, q); }
    return B((x, y, z) => {
      let best = 1e18, bi = 0, bh = 0, bx = 0, by = 0, bz = 0;
      for (let i = 0, k = 0; i < n; i++, k += 3){
        const px = x - A[k], py = y - A[k + 1], pz = z - A[k + 2], dx = D[k], dy = D[k + 1], dz = D[k + 2];
        let h = (px * dx + py * dy + pz * dz) * IL[i]; h = h < 0 ? 0 : h > 1 ? 1 : h;
        const rx = px - dx * h, ry = py - dy * h, rz = pz - dz * h, q = rx * rx + ry * ry + rz * rz;
        if (q < best){ best = q; bi = i; bh = h; bx = rx; by = ry; bz = rz; }
      }
      const k = bi * 3;
      let ux = U[k] + (U[k + 3] - U[k]) * bh, uy = U[k + 1] + (U[k + 4] - U[k + 1]) * bh, uz = U[k + 2] + (U[k + 5] - U[k + 2]) * bh;
      const il = 1 / Math.sqrt(ux * ux + uy * uy + uz * uz); ux *= il; uy *= il; uz *= il;
      let v = bx * ux + by * uy + bz * uz, w = Math.sqrt(Math.max(0, best - v * v));
      const hv = HV[bi] + (HV[bi + 1] - HV[bi]) * bh, hw = HW[bi] + (HW[bi + 1] - HW[bi]) * bh, iv2 = 1 / (hv * hv), iw2 = 1 / (hw * hw);
      let qv = v * v * iv2, qw = w * w * iw2;
      const k0 = Math.sqrt(qv + qw), k1 = Math.sqrt(qv * iv2 + qw * iw2);
      if (k0 < 1){
        const bv = hv * Math.sqrt(Math.max(0, 1 - qw)) - (v < 0 ? -v : v), bw = hw * Math.sqrt(Math.max(0, 1 - qv)) - w, mm = -(bv < bw ? bv : bw);
        if (k1 < 1e-9) return mm;
        const d = k0 * (k0 - 1) / k1;
        return d > mm ? d : mm;
      }
      const d = k0 * (k0 - 1) / k1, s = d / k1;
      v -= v * iv2 * s; w -= w * iw2 * s; qv = v * v * iv2; qw = w * w * iw2;
      const q0 = Math.sqrt(qv + qw), q1 = Math.sqrt(qv * iv2 + qw * iw2);
      return q1 < 1e-9 ? d : d + q0 * (q0 - 1) / q1;
    }, i3.map(j => Math.min(...est.map(e => e[0][j])) - m), i3.map(j => Math.max(...est.map(e => e[0][j])) + m));
  };
  /* grupo: união (k = 0) ou união suave (k cm) dentro de uma caixa envolvente. Longe da caixa devolve a distância
     até ela (um limite inferior da distância verdadeira): as primitivas do grupo só são avaliadas por perto. A folga
     cobre a maior união suave (k ≤ 1,2) e as três primeiras amostras da oclusão de ambiente (a quarta, a 2,4 cm, pode
     ver até 4% de sombra a mais — imperceptível). */
  const FOLGA = 1.8;
  const grp = (k, fs) => {
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const f of fs) for (const i of i3){ mn[i] = Math.min(mn[i], f.mn[i] - k / 4); mx[i] = Math.max(mx[i], f.mx[i] + k / 4); }
    const u = fs.length === 1 ? fs[0] : k ? S.smooth(k, ...fs) : S.union(...fs);
    const cx = (mn[0] + mx[0]) / 2, cy = (mn[1] + mx[1]) / 2, cz = (mn[2] + mx[2]) / 2, hx = (mx[0] - mn[0]) / 2, hy = (mx[1] - mn[1]) / 2, hz = (mx[2] - mn[2]) / 2;
    return B((x, y, z) => {
      const qx = (x > cx ? x - cx : cx - x) - hx, qy = (y > cy ? y - cy : cy - y) - hy, qz = (z > cz ? z - cz : cz - z) - hz;
      if (qx > FOLGA || qy > FOLGA || qz > FOLGA){ const a = qx > 0 ? qx : 0, b = qy > 0 ? qy : 0, c = qz > 0 ? qz : 0; return Math.sqrt(a * a + b * b + c * c); }
      return u(x, y, z);
    }, mn, mx);
  };
  /* cadeia de cápsulas por uma lista de pontos (união simples: sem "nós" nas emendas); r = número ou lista por ponto */
  const chain = (pts, r) => { const rr = i => Array.isArray(r) ? r[i] : r, o = [];
    for (let i = 0; i + 1 < pts.length; i++) o.push(cap(pts[i], pts[i + 1], rr(i), rr(i + 1))); return grp(0, o); };
  const quad = (a, b, c, d, t) => [pla(a, b, c, t), pla(a, c, d, t)];
  const AP = [0, 0, 1];
  /* une(a, b, k) e tira(a, b, k): união suave e subtração suave do core, para dois valores */
  const une = (a, b, k) => { const h = k - (a > b ? a - b : b - a); return (a < b ? a : b) - (h > 0 ? h * h * 0.25 / k : 0); };
  const tira = (a, b, k) => { const q = -b, h = k - (a > q ? a - q : q - a); return (a > q ? a : q) + (h > 0 ? h * h * 0.25 / k : 0); };

  /* o atlas no referencial do crânio (marcos do core; a malha dele é da peça `spine`): topo das massas laterais e
     centro do anel. Os côndilos occipitais descem até encostar nesse plano. */
  const c1 = EV.spine.v('C1'), qInv = sk.quat.clone().invert();
  const paraLocal = v => v.clone().sub(sk.center).applyQuaternion(qInv).multiplyScalar(1 / sk.scale);
  const atl = paraLocal(c1.pos), yAt = atl.y + 0.5 * c1.height / sk.scale, zAt = atl.z;

  /* =============================================================== CRÂNIO */
  /* calota em "ovo": o elipsoide da fundação (7,3 × 6,6 × 9,2), com a meia-largura caindo de 7,3 (atrás, onde a
     silhueta já batia com a referência) para 6,3 na testa — a constrição pós-orbital de um crânio de verdade (na
     vista de referência o contorno direito, que é a têmpora, sobrava 0,8 cm). Distância de 1ª ordem com o gradiente
     certo (a largura depende de z) e um 2º passo a partir do pé estimado, como no elipsoide do core. */
  const calota = (() => {
    const CY = 0.3, CZ = 0.5, RY = 6.6, RZ = 9.2, R0 = 7.3, DR = 1.0, ZA = 0.5, ZB = -7.5, iy2 = 1 / (RY * RY), iz2 = 1 / (RZ * RZ);
    let gx = 0, gy = 0, gz = 0;
    const passo = (x, y, z) => {
      let t = (z - ZA) / (ZB - ZA); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const rx = R0 - DR * t * t * (3 - 2 * t), drx = -DR * 6 * t * (1 - t) / (ZB - ZA), ix2 = 1 / (rx * rx), dy = y - CY, dz = z - CZ;
      const a = x * x * ix2, k0 = Math.sqrt(a + dy * dy * iy2 + dz * dz * iz2);
      gx = x * ix2; gy = dy * iy2; gz = dz * iz2 - a * drx / rx;
      const k1 = Math.sqrt(gx * gx + gy * gy + gz * gz);
      return k1 < 1e-9 ? -RY : k0 * (k0 - 1) / k1;
    };
    return (x, y, z) => {
      const d = passo(x, y, z);
      if (d <= 0) return d < -RY ? -RY : d;
      const il = d / Math.sqrt(gx * gx + gy * gy + gz * gz);
      return d + passo(x - gx * il, y - gy * il, z - gz * il);
    };
  })();
  /* cantos da testa, massa do temporal (parede lateral baixa, de onde sai o mastoide) */
  const testa = grp(0, [ell([1.8, 0.6, -5.2], [2.4, 3.8, 3.2])]);
  const temporal = grp(0, [ell([4.3, -3.9, 2.2], [1.95, 2.6, 3.6])]);
  /* fossa temporal: rasa e ampla (um prato de ~0,5 cm de fundo atrás da órbita), não uma cratera */
  const fossa = grp(0, [ell([8.0, -3.3, -4.3], [3.1, 2.3, 3.6])]);
  /* occipital: a escama fica cheia até a linha nucal; dali o plano nucal desce inclinado para a frente até a borda
     de trás do forame magno (assoalho largo e quase plano: de trás, a base não mostra "lóbulos" nem vão) */
  const nucal = grp(0, [ell([0, -2.6, 3.2], [5.6, 4.4, 5.6])]);
  const assoalho = grp(0, [ell([0, yAt + 1.94, 2.5], [5.4, 1.9, 4.6])]);
  /* linha nucal superior (com a protuberância occipital externa no meio): uma crista suave onde a escama vira plano nucal */
  const crista = grp(0, [chain([[0, -5.7, 6.95], [2.5, -5.9, 6.3], [4.3, -6.15, 4.8], [5.2, -6.1, 3.2]], [0.5, 0.45, 0.4, 0.35])]);
  /* processo mastoide: cone chato (largo de frente para trás), rombudo, apontando para baixo e um pouco para a frente */
  const mastoide = grp(0, [varrer([[[5.3, -4.6, 2.4], AP, 1.6, 1.0], [[5.15, -6.9, 1.85], AP, 0.72, 0.56]])]);
  /* base: côndilos occipitais (apoiados no atlas), parte basilar e processos pterigoides (lâminas lateral e medial) */
  const base = grp(0.35, [
    ell([2.0, yAt + 0.42, zAt + 0.2], [0.8, 0.6, 1.25]),
    cap([0, -6.25, zAt - 1.15], [0, -5.3, -3.3], 1.15),
    grp(0.15, quad([2.3, -5.2, -4.3], [3.5, -5.2, -2.7], [3.65, -7.4, -2.8], [2.45, -7.9, -4.2], 0.46)),
    grp(0.15, quad([1.35, -5.2, -4.3], [1.4, -5.2, -3.15], [1.45, -7.9, -3.3], [1.4, -8.15, -4.2], 0.44))
  ]);
  /* raiz do processo zigomático do temporal + arco zigomático: barra chata (mais alta que grossa) solta da parede do
     crânio — por trás dela fica o vão escuro por onde passa o processo coronoide */
  const arcoP = [[5.1, -4.15, -4.95], [5.6, -4.1, -3.9], [5.95, -4.02, -2.6], [5.95, -3.95, -1.0], [5.75, -3.85, 0.4], [5.5, -3.75, 2.0]];   // quase nivelado (plano de Frankfurt)
  const arco = grp(0.3, [varrer(arcoP.map((p, i) => [p, [0, 1, 0], i === 0 ? 0.58 : 0.42, 0.3])), ell([5.2, -3.95, 0.2], [0.95, 0.45, 1.15])]);
  /* face */
  const arcSup = [[0, -7.75, -8.25], [1.45, -7.75, -7.65], [2.05, -7.75, -6.65], [2.4, -7.75, -5.3], [2.55, -7.75, -3.4]];   // arcada superior
  const Z1 = [4.3, -1.75, -6.05], ZO = [4.45, -3.7, -5.95], ZJ = [5.1, -4.05, -4.95], Z5 = [5.1, -4.9, -4.75], Z4 = [3.95, -5.6, -5.75], Z3 = [3.6, -4.75, -6.75];
  const face = grp(0.5, [
    grp(0.5, [                                                                            // linha média
      ell([0, -3.2, -6.0], [1.4, 2.0, 2.3]),                                              // entre as órbitas (etmoide)
      chain([[0, -1.2, -8.1], [1.5, -1.15, -8.0], [3.1, -1.05, -7.3], [4.25, -1.6, -6.1]], 0.5),   // glabela e arco superciliar
      cap([1.05, -2.0, -7.8], [1.4, -4.9, -7.95], 0.48),                                  // processo frontal da maxila
      cap([0, -1.9, -7.95], [0, -3.8, -8.6], 0.5)                                         // ossos nasais
    ]),
    grp(0.4, [                                                                            // órbita e zigomático
      grp(0.2, quad([4.3, -1.6, -6.0], [4.4, -4.3, -5.9], [3.4, -4.4, -3.9], [3.4, -1.7, -4.1], 0.45)),   // parede lateral da órbita
      grp(0.2, quad([1.6, -4.75, -7.5], [4.3, -4.7, -6.1], [3.4, -4.5, -4.0], [1.6, -4.4, -4.3], 0.5)),     // assoalho da órbita
      cap([4.28, -1.6, -6.08], ZO, 0.4),                                                  // margem lateral da órbita
      chain([ZO, Z3, [1.8, -4.75, -7.6]], 0.42),                                          // margem infraorbital
      grp(0.2, [pla(Z1, ZJ, ZO, 0.55), pla(ZJ, Z5, ZO, 0.55), pla(ZO, Z5, Z4, 0.55), pla(ZO, Z4, Z3, 0.55)]),     // zigomático (placa)
      ell([3.2, -5.1, -6.2], [1.3, 0.9, 1.15]),                                           // processo zigomático da maxila
      cap([3.95, -5.4, -5.7], [3.0, -6.6, -5.3], 0.42)                                    // pilar zigomático-maxilar
    ]),
    grp(0.5, [ell([0, -5.7, -5.9], [3.05, 2.2, 2.6]), chain(arcSup, 0.58)])               // corpo da maxila + processo alveolar
  ]);
  /* cavidades (subtraídas no fim), septo e espinha nasal (somados depois delas) */
  const orbita = grp(0.5, [cxa([2.72, -3.1, -7.9], [1.62, 1.5, 1.6], 1.15), cap([2.7, -3.1, -7.2], [1.75, -3.3, -4.2], 1.4, 0.7)]);
  const piriforme = grp(0, [ell([0, -5.75, -8.3], [1.12, 1.25, 2.0]), ell([0, -4.8, -8.3], [0.7, 1.2, 1.6])]);
  const palato = grp(0, [ell([0, -8.5, -5.5], [1.6, 1.2, 3.0])]);
  const forame = grp(0, [ell([0, -6.9, zAt + 1.0], [1.45, 2.4, 1.75])]);
  const meato = grp(0, [cap([6.8, -4.55, 1.15], [4.6, -4.45, 0.9], 0.42)]);
  const septo = grp(0.2, [pla([0, -4.5, -7.55], [0, -6.85, -7.8], [0, -5.6, -5.6], 0.36), cap([0, -6.95, -8.0], [0, -6.9, -8.72], 0.26, 0.15)]);
  const solido = (x, y, z) => {                                       // crânio sem as cavidades (x ≥ 0)
    let d = une(calota(x, y, z), testa(x, y, z), 1.0);
    if (y > 3.95) return d;                                           // no alto da calota não há mais nada por perto
    d = une(d, temporal(x, y, z), 1.2);
    d = tira(d, fossa(x, y, z), 1.2); d = une(d, nucal(x, y, z), 0.8); d = une(d, assoalho(x, y, z), 1.4); d = une(d, crista(x, y, z), 0.8);
    d = une(d, mastoide(x, y, z), 0.6); d = une(d, base(x, y, z), 0.5); d = une(d, face(x, y, z), 0.6);
    return une(d, arco(x, y, z), 0.35);
  };
  const fCranio = (x, y, z) => {
    if (x < 0) x = -x;
    let d = solido(x, y, z);
    if (y > 0.8) return d;                                            // as cavidades ficam todas abaixo disto
    d = tira(d, orbita(x, y, z), 0.14); d = tira(d, piriforme(x, y, z), 0.2); d = tira(d, palato(x, y, z), 0.3);
    d = tira(d, forame(x, y, z), 0.3); d = tira(d, meato(x, y, z), 0.2);
    return une(d, septo(x, y, z), 0.12);
  };

  /* ============================================================= MANDÍBULA
     Ramo: placa poligonal num plano oblíquo (mais largo em cima — os côndilos ficam mais afastados que os ângulos —
     e convergindo para a frente), com a borda posterior engrossada; ângulo goníaco aberto (~118°) e arredondado;
     côndilo elipsoide sobre o colo, coronoide fino, incisura em "U". Corpo: barra varrida de seção elíptica, em
     parábola, com a borda inferior descendo para o mento. */
  const XR = (y, z) => 4.5 + 0.06 * (y + 5.2) + 0.2 * (z + 0.8);
  /* contornos em (z, y); ZR desloca o ramo inteiro; cis() inclina-o abaixo do colo (0,12 cm para a frente por cm de
     descida): o côndilo fica onde está e o ângulo vai ~0,65 cm para a frente — ângulo goníaco de ~115° em vez de ~108° */
  const ZR = -0.65, cis = y => (y < -5.5 ? 0.12 * (-5.5 - y) : 0);
  const noRamo = q => { const z = q[0] + ZR - cis(q[1]); return [XR(q[1], z), q[1], z]; };
  const ramoZY = [[0.02, -5.25], [0.08, -6.1], [0.05, -7.2], [-0.08, -8.4], [-0.3, -9.4], [-0.65, -10.15], [-1.15, -10.62], [-1.9, -10.9], [-2.8, -11.05],
    [-3.55, -10.9], [-3.75, -10.0], [-3.65, -8.9], [-3.3, -7.9], [-3.15, -6.9], [-3.15, -5.8], [-3.35, -4.85],
    [-2.8, -5.15], [-2.4, -5.38], [-1.95, -5.46], [-1.45, -5.42], [-1.05, -5.33], [-0.9, -5.25]];
  const ramo = poli(ramoZY.map(noRamo), 0.5);
  const bordaPost = chain([[-0.3, -5.5], [-0.26, -6.8], [-0.32, -8.0], [-0.55, -9.2], [-0.98, -9.98], [-1.55, -10.42], [-2.4, -10.68]].map(noRamo), [0.3, 0.34, 0.36, 0.38, 0.4, 0.4, 0.38]);
  const zEv = -1.9 - cis(-10.2), mRamo = grp(0.25, [ramo, bordaPost, ell([XR(-10.2, zEv) + 0.12, -10.2, zEv], [0.34, 0.8, 0.8])]);    // + eversão do ângulo
  const mCondilo = grp(0, [ell([XR(-4.95, -1.1), -4.95, -1.1], [1.0, 0.5, 0.52])]);
  /* estações do corpo: [borda inferior, crista alveolar] do ângulo até o mento (a barra passa 0,45 além de cada uma) */
  const est = [
    [[3.72, -10.6, -3.35], [3.45, -9.85, -3.7]],
    [[3.5, -10.95, -4.05], [2.95, -10.0, -4.1]],
    [[3.0, -11.25, -5.0], [2.55, -10.15, -4.7]],
    [[2.4, -11.5, -6.2], [2.3, -10.15, -5.75]],
    [[1.35, -11.72, -7.3], [1.55, -10.15, -7.2]],
    [[0, -11.8, -7.7], [0, -10.15, -7.95]]
  ];
  /* o caminho é suavizado (Catmull-Rom) e vira uma barra varrida de seção elíptica (alta e fina) */
  const NB = 10, cL = EV.curve(est.map(e => EV.V(...e[0]))), cU = EV.curve(est.map(e => EV.V(...e[1]))), secs = [];
  for (let i = 0; i <= NB; i++){ const a = cL.at(i / NB), b = cU.at(i / NB); secs.push([[i === NB ? 0 : a.x, a.y, a.z], [i === NB ? 0 : b.x, b.y, b.z]]); }
  const meio = e => i3.map(i => (e[0][i] + e[1][i]) / 2), sobe = e => i3.map(i => e[1][i] - e[0][i]), alt = e => Math.hypot(...sobe(e)) / 2 + 0.45;
  const mCorpo = grp(0, [varrer(secs.map((e, i) => [meio(e), sobe(e), alt(e), 0.52 + 0.06 * i / NB]))]);
  const mBorda = chain(secs.map(e => e[0]), 0.5);                                 // borda inferior (grossa)
  const mMento = grp(0.3, [ell([0, -11.75, -7.95], [1.0, 0.72, 0.4]), ell([0.95, -12.02, -7.72], [0.5, 0.36, 0.4])]);   // protuberância e tubérculos mentuais
  const fMand = (x, y, z) => {
    if (x < 0) x = -x;
    let d = une(mRamo(x, y, z), mCondilo(x, y, z), 0.3);
    d = une(d, mCorpo(x, y, z), 0.45); d = une(d, mBorda(x, y, z), 0.45);
    return une(d, mMento(x, y, z), 0.3);
  };

  /* --------------------------------------------------- "dentro da boca" (cor)
     ρ da arcada dentária (superelipse): 1 sobre a linha dos dentes, < 1 por dentro (lingual), > 1 por fora; `fora`
     devolve quanto a normal (nx já com o sinal do lado, nz) aponta para fora da arcada (vestibular) — atrás do
     último molar "fora" é simplesmente lateral. */
  const PA = 2.3, rho = (ax, z) => Math.pow(Math.pow(ax / 2.55, PA) + (z < -3.4 ? Math.pow((-3.4 - z) / 4.85, PA) : 0), 1 / PA);
  const fora = (ax, z, nx, nz) => { const gx = Math.pow(ax / 2.55, PA - 1) / 2.55, gz = z < -3.4 ? -Math.pow((-3.4 - z) / 4.85, PA - 1) / 4.85 : 0, l = Math.hypot(gx, gz);
    return l < 1e-6 ? -nz : (nx * gx + nz * gz) / l; };

  /* ================================================================ DENTES
     Coroas como superelipsoides ("caixas" arredondadas) ao longo das arcadas; uma malha só. Cada dente tem um pouco
     de irregularidade (altura, giro, posição); as faces linguais e oclusais ficam na sombra da boca. */
  const arcInf = [[0, -10.15, -7.9], [1.35, -10.15, -7.4], [1.95, -10.15, -6.5], [2.3, -10.15, -5.3], [2.5, -10.15, -3.6]];
  const dentes = () => {
    const NU = Math.max(6, Math.round(8 * quality)), NV = Math.max(4, Math.round(6 * quality)), E = 0.55;
    const pos = [], nor = [], col = [], idx = [];
    const pw = (v, e) => (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e);
    let sem = 7; const rnd = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647 - 0.5; };   // −0,5 … 0,5, sempre igual
    /* c = centro da coroa, t = tangente da arcada, n = normal para fora (vestibular), dir = −1 superior / +1 inferior */
    const dente = (c, t, n, w, d, h, dir, tipo) => {
      const base = pos.length / 3;
      for (let v = 0; v <= NV; v++){
        const ph = -Math.PI / 2 + Math.PI * v / NV, cy = Math.sin(ph), cr = Math.cos(ph);
        for (let u = 0; u <= NU; u++){
          const th = 2 * Math.PI * u / NU, cx = cr * Math.cos(th), cz = cr * Math.sin(th);
          const s = EV.clamp((cy * dir + 1) / 2, 0, 1), s2 = s * s;                   // 0 na raiz, 1 na ponta
          const ka = tipo === 1 ? mix(1, 0.55, s2) : 1, kb = tipo === 0 ? mix(1, 0.42, s2) : tipo === 1 ? mix(1, 0.6, s2) : mix(1, 0.88, s2);
          const a = pw(cx, E) * w / 2 * ka, b = pw(cz, E) * d / 2 * kb, y = pw(cy, E) * h / 2;
          pos.push(c[0] + t[0] * a + n[0] * b, c[1] + y, c[2] + t[2] * a + n[2] * b);
          const na = pw(cx, 2 - E) / (w * ka), nb = pw(cz, 2 - E) / (d * kb), ny = pw(cy, 2 - E) / h;
          const nx = t[0] * na + n[0] * nb, nz = t[2] * na + n[2] * nb, il = 1 / (Math.hypot(nx, ny, nz) || 1);
          nor.push(nx * il, ny * il, nz * il);
          const g = mix(0.74, 1, ss(0.05, 0.5, s));                                   // mais escuro junto da gengiva
          /* sombra da boca: face lingual (normal contra a vestibular) e face oclusal */
          const k = Math.max(ss(0.3, -0.5, (nx * n[0] + nz * n[2]) * il), 0.55 * ss(0.5, 0.95, ny * il * dir));
          col.push(g * mix(1, 0.42, k), g * 0.985 * mix(1, 0.39, k), g * 0.95 * mix(1, 0.33, k));
        }
      }
      for (let v = 0; v < NV; v++) for (let u = 0; u < NU; u++){
        const p0 = base + v * (NU + 1) + u, p1 = p0 + 1, p2 = p0 + NU + 1, p3 = p2 + 1;
        idx.push(p0, p2, p1, p1, p2, p3);
      }
    };
    /* larguras do incisivo central ao 3º molar; tipo: 0 incisivo (cunha), 1 canino (ponta), 2 pré-molar/molar */
    const L = [0.84, 0.64, 0.76, 0.68, 0.66, 1.04, 0.98, 0.86], TP = [0, 0, 1, 2, 2, 2, 2, 2];
    const arcada = (pts, dir, yBase, o) => {
      const P = pts.slice().reverse().map(p => EV.V(p[0], 0, p[2])).concat(pts.slice(1).map(p => EV.V(-p[0], 0, p[2])));   // direita (atrás) → frente → esquerda
      const cv = EV.curve(P), half = cv.length / 2, soma = L.reduce((a, b) => a + b, 0) * o.w, k = Math.min(1, half * 0.985 / soma);
      for (const lado of [1, -1]){
        let s = 0;
        for (let i = 0; i < L.length; i++){
          const w = L[i] * o.w * k, sm = s + w / 2; s += w;
          const tt = 0.5 - lado * sm / cv.length, p = cv.at(tt), tg = cv.tangent(tt);
          const n = [tg.z, 0, -tg.x]; if (n[0] * p.x + n[2] * (p.z + 5) < 0){ n[0] = -n[0]; n[2] = -n[2]; }     // para fora da arcada
          /* irregularidade: giro em torno do eixo do dente, altura e posição */
          const gi = 0.16 * rnd(), cg = Math.cos(gi), sg = Math.sin(gi), h = o.h[i] * (1 + 0.14 * rnd()), sai = 0.07 * rnd(), dy = 0.05 * rnd();
          const t2 = [tg.x * cg + n[0] * sg, 0, tg.z * cg + n[2] * sg], n2 = [n[0] * cg - tg.x * sg, 0, n[2] * cg - tg.z * sg];
          dente([p.x + n[0] * sai, yBase + dy + dir * h / 2, p.z + n[2] * sai], t2, n2, w * 1.02, o.d[i], h, dir, TP[i]);
        }
      }
    };
    arcada(arcSup, -1, -8.3, {w: 1, h: [0.98, 0.88, 0.98, 0.76, 0.74, 0.7, 0.68, 0.62], d: [0.64, 0.58, 0.76, 0.88, 0.88, 1.06, 1.06, 0.98]});
    arcada(arcInf, 1, -9.82, {w: 0.94, h: [0.9, 0.9, 0.95, 0.8, 0.8, 0.84, 0.82, 0.76], d: [0.54, 0.54, 0.7, 0.78, 0.8, 0.98, 0.98, 0.92]});
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  };

  /* ================================================================ MALHAS */
  /* As SDFs são simétricas: cada malha é gerada só para x ≥ 0 (a grade começa três células antes do plano mediano, com
     um plano de nós exatamente em x = 0) e depois espelhada — metade do custo. Os triângulos que cruzam o plano ficam
     uma vez só; os que caem inteiros no lado esquerdo saem (voltam como espelho dos do lado direito). As três
     camadas de folga garantem que as duas passadas de alisamento das normais dão o mesmo resultado dos dois lados
     da emenda. A oclusão sai em CINZA (cor = 1 − oclusão/2): a pintura de cada malha decide o tom dela. */
  const meia = (f, mn, mx, cell, aoR) => {
    const g = EV.mesh.fromSDF(f, {min: [-3 * cell, mn[1], mn[2]], max: mx, cell, ao: true, aoRadius: aoR, aoColor: [0.5, 0.5, 0.5]});
    /* As normais vêm do gradiente da SDF e "tremem" nas placas finas e nos vincos (viram de um vértice para o outro):
       vistas de raspão, o traço de contorno do material do osso saía rabiscado. Três passadas de média com os
       vizinhos acalmam as normais sem mexer na forma. */
    const N = g.attributes.normal.array, I = g.index.array, A = new Float32Array(N.length);
    for (let p = 0; p < 3; p++){
      A.fill(0);
      for (let t = 0; t < I.length; t += 3){
        const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
        for (let j = 0; j < 3; j++){ const s = N[a + j] + N[b + j] + N[c + j]; A[a + j] += s; A[b + j] += s; A[c + j] += s; }
      }
      for (let v = 0; v < N.length; v += 3){ const x = A[v], y = A[v + 1], z = A[v + 2], l = Math.hypot(x, y, z); if (l > 1e-9){ N[v] = x / l; N[v + 1] = y / l; N[v + 2] = z / l; } }
    }
    return g;
  };
  const espelhar = g => {
    const P = g.attributes.position.array, Nm = g.attributes.normal.array, C = g.attributes.color.array, I = g.index.array, nv = P.length / 3, EPS = 1e-5;
    const par = new Int32Array(nv); let nt = nv;
    for (let v = 0; v < nv; v++) par[v] = P[v * 3] > EPS ? nt++ : v;                       // índice do espelho (vértices no plano: eles mesmos)
    const pos = new Float32Array(nt * 3), nor = new Float32Array(nt * 3), cor = new Float32Array(nt * 3);
    pos.set(P); nor.set(Nm); cor.set(C);
    for (let v = 0; v < nv; v++){ const m = par[v]; if (m === v) continue;
      pos[m * 3] = -P[v * 3]; pos[m * 3 + 1] = P[v * 3 + 1]; pos[m * 3 + 2] = P[v * 3 + 2];
      nor[m * 3] = -Nm[v * 3]; nor[m * 3 + 1] = Nm[v * 3 + 1]; nor[m * 3 + 2] = Nm[v * 3 + 2];
      cor[m * 3] = C[v * 3]; cor[m * 3 + 1] = C[v * 3 + 1]; cor[m * 3 + 2] = C[v * 3 + 2]; }
    const idx = new Uint32Array(I.length * 2); let ni = 0;
    for (let t = 0; t < I.length; t += 3){
      const a = I[t], b = I[t + 1], c = I[t + 2], esq = (P[a * 3] < -EPS ? 1 : 0) + (P[b * 3] < -EPS ? 1 : 0) + (P[c * 3] < -EPS ? 1 : 0);
      if (esq === 3) continue;
      idx[ni++] = a; idx[ni++] = b; idx[ni++] = c;
      if (esq === 0){ idx[ni++] = par[a]; idx[ni++] = par[c]; idx[ni++] = par[b]; }
    }
    return {pos, nor, cor, idx: idx.subarray(0, ni)};
  };
  /* Enxugar a malha onde ela é lisa: os vértices são agrupados em blocos de `h` cm; num bloco em que todas as
     normais concordam (cosseno ≥ cosT com a média) os vértices viram um só (posição, normal e cor médias) e os
     triângulos que degeneram saem. Calota, testa e as faces chatas da mandíbula ficam com ~1/4 dos triângulos; onde
     há relevo (órbitas, base, arco, bordas) nada muda. A grade de blocos é simétrica em x, e só se juntam vértices —
     a malha continua fechada. */
  const enxugar = (m, h, cosT) => {
    const P = m.pos, N = m.nor, C = m.cor, I = m.idx, nv = P.length / 3, ih = 1 / h;
    const bloco = new Map(), deV = new Int32Array(nv), sx = [], cnt = [];
    for (let v = 0; v < nv; v++){
      const k = (Math.floor(P[v * 3] * ih) + 512) + (Math.floor(P[v * 3 + 1] * ih) + 512) * 1024 + (Math.floor(P[v * 3 + 2] * ih) + 512) * 1048576;
      let b = bloco.get(k); if (b === undefined){ b = cnt.length; bloco.set(k, b); cnt.push(0); sx.push(0, 0, 0); }
      deV[v] = b; cnt[b]++; sx[b * 3] += N[v * 3]; sx[b * 3 + 1] += N[v * 3 + 1]; sx[b * 3 + 2] += N[v * 3 + 2];
    }
    const nb = cnt.length, liso = new Uint8Array(nb).fill(1);
    for (let b = 0; b < nb; b++){ const l = Math.hypot(sx[b * 3], sx[b * 3 + 1], sx[b * 3 + 2]); if (cnt[b] < 2 || l < 1e-6) liso[b] = 0; else { sx[b * 3] /= l; sx[b * 3 + 1] /= l; sx[b * 3 + 2] /= l; } }
    for (let v = 0; v < nv; v++){ const b = deV[v]; if (liso[b] && N[v * 3] * sx[b * 3] + N[v * 3 + 1] * sx[b * 3 + 1] + N[v * 3 + 2] * sx[b * 3 + 2] < cosT) liso[b] = 0; }
    /* novo índice de cada vértice: um por bloco liso, o próprio nos demais */
    const novo = new Int32Array(nv), doBloco = new Int32Array(nb).fill(-1); let nn = 0;
    for (let v = 0; v < nv; v++){ const b = deV[v]; if (liso[b]){ if (doBloco[b] < 0) doBloco[b] = nn++; novo[v] = doBloco[b]; } else novo[v] = nn++; }
    const pos = new Float32Array(nn * 3), nor = new Float32Array(nn * 3), cor = new Float32Array(nn * 3), w = new Float32Array(nn);
    for (let v = 0; v < nv; v++){ const n = novo[v] * 3; w[novo[v]]++; for (let j = 0; j < 3; j++){ pos[n + j] += P[v * 3 + j]; nor[n + j] += N[v * 3 + j]; cor[n + j] += C[v * 3 + j]; } }
    for (let n = 0; n < nn; n++){ const k = 1 / w[n], a = n * 3, l = Math.hypot(nor[a], nor[a + 1], nor[a + 2]) || 1;
      for (let j = 0; j < 3; j++){ pos[a + j] *= k; cor[a + j] *= k; nor[a + j] /= l; } }
    const idx = new (nn > 65535 ? Uint32Array : Uint16Array)(I.length); let ni = 0;
    for (let t = 0; t < I.length; t += 3){
      const a = novo[I[t]], b = novo[I[t + 1]], c = novo[I[t + 2]];
      if (a === b || b === c || a === c) continue;
      /* um triângulo que virou do avesso ao juntar os vértices volta para o lado da normal */
      const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2], ux = pos[b * 3] - ax, uy = pos[b * 3 + 1] - ay, uz = pos[b * 3 + 2] - az, vx = pos[c * 3] - ax, vy = pos[c * 3 + 1] - ay, vz = pos[c * 3 + 2] - az;
      const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
      const d = fx * (nor[a * 3] + nor[b * 3] + nor[c * 3]) + fy * (nor[a * 3 + 1] + nor[b * 3 + 1] + nor[c * 3 + 1]) + fz * (nor[a * 3 + 2] + nor[b * 3 + 2] + nor[c * 3 + 2]);
      idx[ni++] = a; if (d < 0){ idx[ni++] = c; idx[ni++] = b; } else { idx[ni++] = b; idx[ni++] = c; }
    }
    return {pos, nor, cor, idx: idx.slice(0, ni)};
  };
  const geometria = m => {
    const o = new T.BufferGeometry();
    o.setAttribute('position', new T.BufferAttribute(m.pos, 3)); o.setAttribute('normal', new T.BufferAttribute(m.nor, 3)); o.setAttribute('color', new T.BufferAttribute(m.cor, 3));
    o.setIndex(new T.BufferAttribute(m.idx, 1));
    o.computeBoundingSphere();
    return o;
  };

  /* ------------------------------------------------------------------ cor do crânio
     · oclusão: creme-oliva na face (como os outros ossos), lavanda atrás; nenhuma na escama occipital acima da
       linha nucal (ali a referência é lisa e clara);
     · sombra lavanda pintada só atrás e por baixo (plano nucal, base, mastoide) — larga e macia, começando na
       linha nucal; na face, o que olha para baixo fica por conta do material do osso;
     · faixa logo acima da linha nucal: a nuca já olha um pouco para baixo e a luz a deixava cáqui-escura; um
       reforço frio devolve o cinza claro e neutro da referência;
     · cavidades (órbitas, nariz, forame magno, meato) e tudo o que fica debaixo da base e por dentro da arcada
       (palato, coanas, pterigoides, parte basilar): sombra funda, castanho-oliva;
     · face de trás do esqueleto da face (zigomático e maxila vistos por trás) e parede por trás do arco: penumbra. */
  const pintarCranio = g => {
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array;
    for (let i = 0; i < P.length; i += 3){
      const x = P[i], y = P[i + 1], z = P[i + 2], ax = x < 0 ? -x : x, nx = x < 0 ? -N[i] : N[i], ny = N[i + 1], nz = N[i + 2];
      const occ = (1 - C[i]) * 2, tras = ss(-1.2, 1.2, z), escama = ss(0.5, 2.5, z) * ss(-6.3, -5.4, y);
      const ko = occ * (1 - 0.9 * escama);
      let r = 1 - ko * (1 - mix(CREME[0], LAVANDA[0], tras)), gg = 1 - ko * (1 - mix(CREME[1], LAVANDA[1], tras)), b = 1 - ko * (1 - mix(CREME[2], LAVANDA[2], tras));
      /* v = altura "como a vista de referência a vê" (a linha nucal sobe para os lados, como num crânio de verdade) */
      /* lat: 0 junto da linha média, 1 para os lados — na referência a sombra é funda sob a protuberância occipital e
         bem mais clara (e macia) entre ela e o mastoide */
      const v = y + 0.146 * z, sub = ss(-0.8, -0.97, ny), lat = ss(1.8, 3.0, ax);
      const kl = lat * (1 - 0.5 * sub), wl = ss(-3.0, -5.2, v) * ss(0.25, -0.45, ny) * tras, esc = mix(0.62 + 0.14 * sub, 1.05, kl);
      r *= mix(1, esc * 0.95, wl); gg *= mix(1, esc * 0.885, wl); b *= mix(1, esc * mix(mix(1.55, 1.5, sub), 1.3, kl), wl);
      /* a nuca escurece aos poucos da altura da orelha para baixo (na referência a calota não fica clara até a linha
         nucal) e, para os lados, mais um pouco logo acima da linha: a dobra fica macia em vez de um degrau */
      const g1 = mix(1, 0.9, ss(1.0, -1.6, v) * tras) * mix(1, 0.82, ss(-3.2, -4.8, v) * ss(-0.55, -0.35, ny) * tras * lat); r *= g1; gg *= g1; b *= g1;
      const fx = ss(0.05, -0.45, ny) * ss(-2.0, -3.2, v) * ss(-5.0, -3.9, v) * ss(0.5, 2.5, z) * (1.5 - 0.5 * lat);
      r *= 1 + 0.11 * fx; gg *= 1 + 0.12 * fx; b *= 1 + 0.2 * fx;
      /* (o material do osso escurece e esfria o que olha para baixo, MENOS onde a cor de vértice já vem azulada: um
         viés de 9% no azul, só atrás, deixa a sombra dali por conta desta pintura) */
      b *= 1 + 0.09 * ss(0.1, -0.08, ny) * tras;
      const arc = ss(4.7, 5.2, ax) * ss(-4.95, -4.55, y) * ss(-3.3, -3.7, y) * ss(-5.4, -4.6, z) * ss(2.6, 1.4, z) * Math.max(ss(0.3, -0.3, ny), 0.55 * ss(0.75, 0.25, ny));   // de baixo: cheia; de lado: meia
      r *= mix(1, 0.62, arc); gg *= mix(1, 0.585, arc); b *= mix(1, 0.8, arc);
      /* cavidades: profundidade abaixo da superfície "sem cavidades" */
      const cav = ss(0.1, 1.1, -solido(ax, y, z));
      /* debaixo da base, por dentro da arcada ou atrás da maxila */
      const sob = ss(4.9, 4.0, ax) * ss(-4.5, -5.6, y) * ss(1.3, -0.3, z) * ss(-8.5, -7.7, z);
      const boca = sob * Math.max(ss(0.95, 0.72, rho(ax, z)), ss(0.45, -0.15, fora(ax, z, nx, nz)), ss(-4.7, -4.0, z) * ss(4.2, 3.6, ax)) * mix(1, 0.7, ss(-2.0, -0.5, z));
      /* face de trás do zigomático / maxila e parede por trás do arco */
      const tr = ss(-0.1, 0.4, nz) * ss(-3.4, -4.4, z) * ss(-1.3, -2.1, y) * ss(1.8, 2.6, ax);
      const vao = 0.85 * ss(-2.3, -2.9, y) * ss(-5.6, -4.6, y) * ss(-6.4, -5.7, z) * ss(-2.6, -3.8, z) * ss(5.6 + 0.1 * (z + 5), 5.2 + 0.1 * (z + 5), ax) * ss(3.3, 3.9, ax) * ss(-0.35, 0.05, nz);
      /* face de trás da região pterigoide: é o que se vê pelo vão entre a base e o atlas na vista de referência, onde
         a referência tem osso em sombra média, não um buraco escuro — clareia a sombra funda ali */
      const pt = ss(0.3, 0.7, nz) * ss(-3.6, -3.0, z) * ss(-1.6, -2.2, z) * ss(2.4, 2.9, ax) * ss(4.3, 3.8, ax) * ss(-7.8, -7.2, y) * ss(-5.6, -6.2, y);
      const e1 = Math.max(cav, boca) * (1 - 0.25 * pt), e2 = Math.max(tr, vao) * (1 - e1);
      r *= mix(1, 0.30, e1) * mix(1, 0.37, e2); gg *= mix(1, 0.27, e1) * mix(1, 0.345, e2); b *= mix(1, 0.25, e1) * mix(1, 0.27, e2);
      C[i] = r; C[i + 1] = gg; C[i + 2] = b;
    }
  };
  /* mandíbula: oclusão creme; face lingual (de dentro da boca) na sombra, castanho-oliva como na referência */
  const pintarMand = g => {
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array;
    for (let i = 0; i < P.length; i += 3){
      const x = P[i], y = P[i + 1], z = P[i + 2], ax = x < 0 ? -x : x, nx = x < 0 ? -N[i] : N[i], nz = N[i + 2];
      const occ = (1 - C[i]) * 2;
      const k = ss(0.1, -0.5, fora(ax, z, nx, nz)) * ss(-5.0, -6.2, y) * ss(-12.7, -11.9, y);
      /* borda posterior do ramo e processo condilar: na sombra da base do crânio e do arco */
      /* e, como na referência, a metade de trás do ramo fica na sombra (oliva) e só a da frente apanha luz, apagando para o ângulo */
      const zs = z + cis(y);                                             // z do ramo sem a inclinação
      const k2 = (1 - k) * Math.max(0.45 * ss(-8.4, -6.2, y) * ss(-2.9, -1.6, zs), 0.85 * ss(-6.9, -5.9, y) * ss(-2.6, -1.9, zs), ss(0.25, 0.7, nz) * ss(0.75, 0.2, nx) * ss(-11.0, -9.8, y) * ss(-2.7, -1.7, zs));
      /* kp: faixa de trás do ramo (oliva escuro); ka: parte da frente, cinza, cada vez mais escura até o ângulo */
      const kp = (1 - k) * ss(-2.35, -1.75, zs) * ss(-5.2, -6.2, y), ka = 0.95 * (1 - k) * (1 - kp) * ss(-6.4, -9.6, y) * ss(-4.1, -3.5, zs);
      /* km: meia-altura do ramo (face de fora), que na referência já está na sombra média */
      const km = (1 - k) * (1 - kp) * ss(-6.3, -7.2, y) * ss(-9.6, -8.6, y) * ss(-4.4, -3.6, zs);
      const kb = mix(1, 0.88, kp * ss(-8.3, -8.9, y) * ss(-10.0, -9.4, y));  // a faixa de trás escurece um pouco mais acima do ângulo
      C[i] = (1 - occ * (1 - CREME[0])) * mix(1, 0.33, k) * mix(1, 0.6, k2) * mix(1, 0.36, kp) * kb * mix(1, 0.62, ka) * mix(1, 0.8, km);
      C[i + 1] = (1 - occ * (1 - CREME[1])) * mix(1, 0.30, k) * mix(1, 0.56, k2) * mix(1, 0.33, kp) * kb * mix(1, 0.6, ka) * mix(1, 0.79, km);
      C[i + 2] = (1 - occ * (1 - CREME[2])) * mix(1, 0.25, k) * mix(1, 0.44, k2) * mix(1, 0.26, kp) * kb * mix(1, 0.56, ka) * mix(1, 0.78, km);
    }
  };

  /* as peças finas (arco zigomático, placas da órbita, ramo) quebram com células grandes: a malha engrossa com a raiz
     da qualidade (0,6 → células 1,29× maiores, em vez de 1,67×); o que é liso é enxugado depois */
  const QM = Math.sqrt(quality), COS_LISO = Math.cos(7 * Math.PI / 180);
  const group = new T.Group(), ms = {};
  const add = (geom, mat) => { const m = new T.Mesh(geom, mat || EV.mats.bone());
    m.position.copy(sk.center); m.quaternion.copy(sk.quat); m.scale.setScalar(sk.scale); m.castShadow = m.receiveShadow = true; group.add(m); return m; };

  let t0 = agora();
  const cC = 0.31 / QM, gCranio = meia(fCranio, [0, -9.4, -10.2], [8.2, 7.6, 10.4], cC, AO_R);
  pintarCranio(gCranio);
  add(geometria(enxugar(espelhar(gCranio), 2 * cC, COS_LISO))).name = 'cranio';
  ms.cranio = Math.round(agora() - t0); t0 = agora();
  const cM = 0.26 / QM, gMand = meia(fMand, [0, -13.4, -9.2], [6.6, -3.8, 1.4], cM, 1.8);
  pintarMand(gMand);
  add(geometria(enxugar(espelhar(gMand), 2 * cM, COS_LISO))).name = 'mandibula';
  ms.mandibula = Math.round(agora() - t0); t0 = agora();
  add(dentes(), EV.mats.bone({color: EV.srgb(0xfbf6e6), roughness: 0.26})).name = 'dentes';
  ms.dentes = Math.round(agora() - t0);
  group.userData.ms = ms;                                             // tempo de cada malha (diagnóstico)

  return {group};                                                     // estático
});
})();
