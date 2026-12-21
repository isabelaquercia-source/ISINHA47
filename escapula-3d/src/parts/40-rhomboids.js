/* Peça `rhomboids` — romboide menor (marcador 2) e romboide maior (marcador 3) dos dois lados + faixa tendínea
   creme sobre os processos espinhosos.

   Como é montado
   - LINHA DE ORIGEM: uma curva no plano mediano pelas pontas dos processos espinhosos, de pouco acima de C7
     (ligamento nucal) até a ponta de T5. `g` (0..1) é a fração do comprimento dela; T1 fica em `gT1`: acima é o
     romboide MENOR, abaixo o MAIOR.
   - INSERÇÃO: a borda medial da escápula (EV.scap.medial): o menor do ângulo superior até a raiz da espinha, o
     maior da raiz até o ângulo inferior. As fibras descem paralelas, de dentro e de cima para fora e para baixo.
   - Cada LÂMINA é uma casca própria (não usa EV.mesh.sheet): u = origem → inserção (direção das fibras),
     v = de cima para baixo. A superfície de base é a reta origem → inserção, mantida por fora do gradil por um
     "wrap" suave; sobre ela vai a espessura: aponeurose fina na origem, ventre almofadado, afinando na inserção.
     O maior passa um pouco por baixo do menor (que fica mais saliente); a cor de vértice escurece o sulco entre
     os dois, a inserção sob o lábio do osso e a face de dentro.
   - TEXTURA própria (canvas, espaço uv da lâmina; uv.y = g): estrias finas de vários tons de laranja ao longo das
     fibras e, junto da origem, a aponeurose creme que entra no laranja em franjas ("em pena"). As cores vêm de
     EV.pal. O relevo (bumpMap) é pintado junto, com o mesmo desenho.
   - FAIXA TENDÍNEA: é a própria aponeurose das duas lâminas, que se encontram no plano mediano sem emenda (a borda
     de origem é aberta e fica exatamente em x = 0, com a normal no plano sagital); uma crista baixa ao longo das
     pontas dos espinhosos faz o ligamento supraespinal. A faixa acaba logo acima da ponta de T5, que fica à mostra.
   - LUZ PINTADA: a cor de vértice traz também um gradiente medido na referência (mais claro em cima e perto da
     faixa, mais escuro embaixo e junto da escápula). Com o mapa de tons do app a luz sozinha quase não dá esse
     contraste; se a iluminação do app mudar, é em `luz` (dentro de criaLamina) que se reequilibra.
   - O lado esquerdo é a MESMA malha do direito (mesmos atributos de posição/normal/cor), desenhada com escala −1
     em X: `update` calcula um lado só. Só o uv muda, para cada lado usar a sua metade da textura.
   - `update(state)`: só reescreve position/normal. A retração encurta e engrossa o ventre; a protração estica e
     afina (volume aproximadamente conservado). */
(() => {
EV.register('rhomboids', ({THREE, EV, quality}) => {
  const T = THREE, {clamp, lerp, smoothstep} = EV;
  const q = clamp(quality || 1, 0.3, 1), group = new T.Group();
  const ponta = n => EV.spine.v(n).spinousTip;                       // congelado: sempre .clone() antes de mexer
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  /* ------------------------------------------------------------------ medidas (cm) */
  const Z0 = 0.03;                        // a base da lâmina passa logo atrás das pontas dos espinhosos (que ficam cobertas)
  const CRISTA = 0.04, CRISTA_L = 0.7;    // crista baixa sobre as pontas (ligamento supraespinal): altura e meia-largura
  const UA = 0.16, TA = 0.34;             // textura: os primeiros 16% da fibra (aponeurose e franja) ocupam 34% da largura
  const INS = [0.3, 0, -0.15];           // inserção, em coordenadas locais da escápula: um pouco para dentro do osso (a face de fora encosta no dorso da borda medial)
  const T_MENOR = [0.07, 0.225], T_MAIOR_FIM = 0.968;                  // trechos da borda medial (t de EV.scap.medial)
  const SOBRE = 0.36;                     // quanto o maior passa por baixo do menor
  const FO = 0.72, FI = 0.28;             // fração da espessura para fora / para dentro da superfície de base
  const MARGEM = 1.0, SUAVE = 0.6;        // folga mínima da base sobre o gradil e largura da transição do "wrap"
  const SULCO = 1.0;                     // força da linha pintada no sulco menor/maior (o resto do sulco é a cor de vértice e o degrau)
  const INCL = 0.2;                      // lado esquerdo: quanto (em g) as estrias do maior sobem de uma ponta à outra da textura
  const ARCO = 0.14;                      // abaulamento da lâmina para trás (ela passa por cima dos eretores)
  const SAG = [0.9, 1.2];                 // borda de cima do menor: no meio ela cede para baixo e para a frente (deita na base do pescoço)
  /* ...mas cede menos quando a escápula sai do repouso: o SAG é fixo no mundo e, com o trecho de inserção do menor
     girado (rotação para cima) ou com a fibra de cima curta (elevação/retração), ele dobrava a borda num lábio com
     degrau junto do canto lateral. Fator = 1 − SAG_F[0]·giro (rad) − SAG_F[1]·encurtamento, nunca abaixo de SAG_F[2];
     no repouso o giro e o encurtamento são exatamente 0 (fator 1: a forma do repouso não muda). */
  const SAG_F = [1.0, 0.6, 0.3];
  const SAG_M = 0.4;                      // borda de baixo do maior: quanto desce no meio (cm)

  /* ---------------------------------------------------------- linha de origem */
  const apice = ponta('C7').clone().lerp(ponta('C6'), 0.15);
  const fim = ponta('T5').clone().lerp(ponta('T4'), 0.17);         // a faixa acaba ~0,5 cm acima da ponta de T5
  const linha = EV.curve([apice, ponta('C7').clone(), ponta('T1').clone(), ponta('T2').clone(), ponta('T3').clone(), ponta('T4').clone(), fim]);
  const _v = new T.Vector3(), _w = new T.Vector3(), _l = new T.Vector3(), _t = new T.Vector3();
  let gT1 = 0.2;
  { let dm = 1e9; const t1 = ponta('T1'); for (let k = 0; k <= 400; k++){ const d = linha.at(k / 400, _v).distanceToSquared(t1); if (d < dm){ dm = d; gT1 = k / 400; } } }
  const LG = linha.length, MED = 16.2;                                 // comprimentos da origem e (aprox.) da borda medial
  /* espessura ao longo da fibra: aponeurose fina → ventre → inserção */
  const perfilU = u => 0.42 + 0.58 * smoothstep(0, 0.42, u) - 0.50 * smoothstep(0.58, 1, u);
  const defs = [
    {nome: 'menor', n: 2, label: 'Romboide menor', g: [0, gT1], t: T_MENOR, C: 16, ev: [0.07, 0.08], marca: [0.47, 0.75],
      esp: (u, v) => 0.76 * perfilU(u) * (0.6 + 0.4 * smoothstep(0, 0.25, v)) * (1 - 0.45 * smoothstep(0.55, 1, v))},   // afina nas bordas livres
    {nome: 'maior', n: 3, label: 'Romboide maior', g: [gT1 - SOBRE / LG, 1], t: [T_MENOR[1] - SOBRE / MED, T_MAIOR_FIM], C: 48, ev: [SOBRE / LG / (1 - gT1 + SOBRE / LG), 0.028], marca: [0.49, 0.555],
      esp: (u, v) => 0.72 * perfilU(u) * (0.66 + 0.34 * smoothstep(0.03, 0.17, v)) * (1 - 0.3 * smoothstep(0.8, 1, v))}];

  /* eixo do tórax (z do centro por altura), amostrado uma vez: o "wrap" suave do update não aloca nada */
  const [TY0, TY1] = EV.thorax.range(), TZ = new Float64Array(Math.round((TY1 - TY0) * 2) + 1);
  for (let k = 0; k < TZ.length; k++) TZ[k] = EV.thorax.center(TY0 + k * 0.5).z;
  const zc = y => { const f = clamp((y - TY0) * 2, 0, TZ.length - 1.001), k = Math.floor(f); return TZ[k] + (TZ[k + 1] - TZ[k]) * (f - k); };

  /* ------------------------------------------------------------------ textura */
  const uTex = u => u < UA ? u * TA / UA : TA + (u - UA) * (1 - TA) / (1 - UA);     // u da fibra → uv.x (mais resolução junto da origem)
  /* alcance lateral (cm) e comprimento (cm) da fibra em repouso para cada g: a franja creme é pintada em cm de
     distância à linha média e a orla de tendão da inserção, em cm antes da borda do osso */
  const FIB = new Float64Array(129), LEN = new Float64Array(129);
  for (let k = 0; k <= 128; k++){
    const g = k / 128, d = g < gT1 ? defs[0] : defs[1], v = clamp((g - d.g[0]) / (d.g[1] - d.g[0]), 0, 1);
    FIB[k] = EV.scap.toWorld(EV.scap.medial(lerp(d.t[0], d.t[1], v), _l), 1, EV.REST, _w).x;
    _l.x += INS[0]; _l.z += INS[2]; EV.scap.toWorld(_l, 1, EV.REST, _w); linha.at(g, _v); _v.z += Z0;
    LEN[k] = _w.distanceTo(_v);
  }
  const fibra0 = g => FIB[Math.round(clamp(g, 0, 1) * 128)], compr = g => LEN[Math.round(clamp(g, 0, 1) * 128)];
  /* meia-largura (cm) da faixa creme: leque largo no alto do menor; ~0,9 cm no alto do maior, afinando para ~0,7 da
     metade para baixo (na prancha ela estreita abaixo do marcador 3) */
  const cremeCm = g => g < gT1 ? lerp(0.95, 0.75, smoothstep(0, 1, g / gT1)) : lerp(0.9, 0.68, smoothstep(0.42, 0.66, g)) - 0.06 * smoothstep(0.9, 1, g);
  /* cores da textura (sRGB, a partir de EV.pal): laranja de fundo mais vivo que a paleta (a prancha é saturada) */
  const TX = {fundo: 0.55, satura: '#d4732a', mistura: 0.35, creme: '#ddd0a8', cremeQ: '#ceb68c', orla: '#c9a27c'};
  function pintaTextura(){
    const Wd = q < 0.7 ? 256 : 512, Hd = q < 0.7 ? 512 : 1024, sx = Wd / 512, sy = Hd / 1024, PX = Hd / LG;   // PX: px por cm, através das fibras
    /* atlas com duas metades, uma para cada lado do corpo (desenhos diferentes: de costas, a faixa e as estrias não
       ficam espelhadas). A metade do lado esquerdo é pintada ao contrário (origem em x = 1), de modo que no meio do
       atlas as duas se encontram pela ponta da inserção e as origens creme ficam nas bordas de fora. */
    const tela = () => { const c = document.createElement('canvas'); c.width = Wd * 2; c.height = Hd; return c; };
    const cc = tela(), cb = tela(), x = cc.getContext('2d'), b = cb.getContext('2d');
    const camada = k => { const c = document.createElement('canvas'); c.width = Math.round(Wd / k); c.height = Math.round(Hd / k); return c.getContext('2d'); };
    const CAM = [camada(4), camada(4), camada(2), camada(2)];          // camadas borradas: feixes (cor, relevo) e septos (cor, relevo)
    const M = EV.pal.muscle, Tn = EV.pal.tendon;
    const memo = new Map();                                            // as mesmas misturas de cor se repetem milhares de vezes
    const mix = (a, c, t) => { const k = a + '|' + c + '|' + t; let r = memo.get(k); if (!r){ r = new T.Color(a).lerp(new T.Color(c), t).getStyle(); memo.set(k, r); } return r; };
    const rgba = (c, al) => { const k = c + '@' + al; let r = memo.get(k); if (!r){ r = new T.Color(c).getStyle().replace('rgb', 'rgba').replace(')', ',' + al + ')'); memo.set(k, r); } return r; };
    const X = (cm, L) => uTex(cm / L) * Wd;                           // distância à linha média (cm) → x no canvas
    const laranja = mix(mix(M.base, M.light, TX.fundo), TX.satura, TX.mistura), yT1 = gT1 * Hd;
    x.lineCap = b.lineCap = 'round';
    for (let lado = 0; lado < 2; lado++){
    const rnd = rng(4021 + 977 * lado);
    for (const c of [x, b]){ c.save(); if (lado){ c.translate(2 * Wd, 0); c.scale(-1, 1); } c.beginPath(); c.rect(0, 0, Wd, Hd); c.clip(); }
    x.globalAlpha = b.globalAlpha = 1;
    x.fillStyle = laranja; x.fillRect(0, 0, Wd, Hd); b.fillStyle = '#808080'; b.fillRect(0, 0, Wd, Hd);
    /* um traço ao longo da fibra (levemente ondulado, ±3°), pintado na cor e no relevo; `incl` inclina as estrias */
    let incl = 0, TC = x, TB = b;                                       // TC/TB: onde o traço é pintado (cor e relevo)
    const traco = (y, x0, len, w, cor, al, claro, alB, amp) => {
      const ph = rnd() * 7, fr = (0.8 + 0.8 * rnd()) * 2 * Math.PI / (260 * sx), passo = 20 * sx;
      for (let k = 0; k < 2; k++){
        const c = k ? TB : TC;
        if (k && alB <= 0) continue;
        c.globalAlpha = Math.min(1, k ? alB : al); c.strokeStyle = k ? (claro ? '#ffffff' : '#000000') : cor; c.lineWidth = w;
        c.beginPath(); c.moveTo(x0, y + incl * x0 + Math.sin(ph + x0 * fr) * amp);
        for (let s = passo; s < len + passo; s += passo){ const xx = x0 + Math.min(s, len); c.lineTo(xx, y + incl * xx + Math.sin(ph + xx * fr) * amp); }
        c.stroke();
      }
    };
    const claros = [mix(laranja, '#f09848', 0.55), mix(M.light, '#f4a850', 0.45), mix(laranja, '#e8a060', 0.6)];
    const escuros = [mix(M.base, '#a8381a', 0.5), mix(M.base, '#98361a', 0.7), mix(M.base, M.dark, 0.4)];
    const septo = mix(M.base, '#6a2210', 0.5);
    /* estrias de uma região (faixa de g), em camadas pintadas em resolução menor e ampliadas (ficam borradas como as
       pinceladas da prancha): A = manchas e feixes largos (1/4), B = septos e fios (1/2); as pintas vão nítidas.
       Na prancha o período das estrias é ~0,4 cm, o contraste é baixo e a cor varia entre laranja-amarelo e vermelho. */
    const estrias = (ya, yb, A, Ab, B, Bb) => {
      const fr = (yb - ya) / Hd, pad = Math.abs(incl) * Wd + 8, Ys = () => ya - 8 - Math.max(0, incl) * Wd + rnd() * (yb - ya + pad + 8);
      TC = A; TB = Ab;
      /* manchas largas e suaves (±8% de luz, 1,5–3 cm), alongadas no sentido da fibra */
      for (let i = 0, n = Math.round(52 * fr); i < n; i++){
        const cx = rnd() * Wd, cy = ya + rnd() * (yb - ya), r = (0.75 + 0.75 * rnd()) * PX, k = rnd(), c = k < 0.45 ? mix(M.light, '#f0a050', 0.4) : k < 0.75 ? mix(M.base, M.dark, 0.4) : mix(M.base, '#a03010', 0.6);
        const gr = A.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, rgba(c, k < 0.45 ? 0.22 : 0.2)); gr.addColorStop(1, rgba(c, 0));
        A.save(); A.translate(cx, cy); A.rotate(Math.atan(incl)); A.scale(2 + 2.5 * rnd(), 1); A.fillStyle = gr; A.globalAlpha = 1; A.beginPath(); A.arc(0, 0, r, 0, 7); A.fill(); A.restore();
      }
      /* feixes largos (0,15–0,5 cm), de cor e opacidade variadas */
      for (let i = 0, n = Math.round(360 * fr); i < n; i++){
        const claro = rnd() < 0.5, len = Wd * lerp(0.2, 1.1, rnd()), w = lerp(0.15, 0.5, rnd() * rnd()) * PX, al = lerp(0.07, 0.2, rnd());
        traco(Ys(), rnd() * (Wd + len) - len, len, w, (claro ? claros : escuros)[Math.floor(rnd() * 3)], al, claro, al * 0.7, 2 * sy * rnd());
      }
      TC = B; TB = Bb;
      /* septos escuros: fios partidos, ~uma fileira a cada 0,3–0,5 cm */
      for (let y = ya - pad; y < yb + pad; y += (0.18 + 0.36 * rnd()) * PX){
        for (let x0 = -rnd() * 0.3 * Wd; x0 < Wd;){
          const len = Wd * lerp(0.1, 0.45, rnd()), yy = y + (rnd() - 0.5) * 0.08 * PX;
          if (rnd() < 0.7){ const al = lerp(0.12, 0.3, rnd()); traco(yy, x0, len, lerp(1.6, 3.4, rnd()) * sy, septo, al, false, al * 1.1, 1.5 * sy * rnd()); }
          x0 += len + Wd * lerp(0.04, 0.3, rnd());
        }
      }
      /* fios claros (poucos e suaves) */
      for (let i = 0, n = Math.round(150 * fr); i < n; i++){
        const len = Wd * lerp(0.1, 0.6, rnd()), al = lerp(0.05, 0.12, rnd());
        traco(Ys(), rnd() * (Wd + len) - len, len, lerp(1.6, 3.2, rnd()) * sy, claros[Math.floor(rnd() * 3)], al, true, al, 1.5 * sy * rnd());
      }
      TC = x; TB = b;
      /* pintas e riscos escuros curtos */
      for (let i = 0, n = Math.round(140 * fr); i < n; i++) traco(Ys(), rnd() * Wd, (4 + 12 * rnd()) * sx, (1.4 + 1.4 * rnd()) * sy, mix(M.dark, '#7a2410', rnd() < 0.5 ? 0.3 : 0), 0.14 + 0.2 * rnd(), false, 0.25, 0);
    };
    /* o menor e o maior com o seu próprio desenho; na metade do lado ESQUERDO as estrias do maior sobem um pouco para
       fora (na vista da prancha elas aparecem a ~30° e não a ~42°, menos inclinadas que as bordas) */
    for (const c of CAM){ c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(c.canvas.width / Wd, 0, 0, c.canvas.width / Wd, 0, 0); c.lineCap = 'round'; }
    for (const [ya, yb, inc] of [[0, yT1, 0], [yT1, Hd, lado ? -INCL * Hd / Wd : 0]]){
      for (const c of CAM.concat([x, b])){ c.save(); c.beginPath(); c.rect(0, ya, Wd, yb - ya); c.clip(); }
      incl = inc; estrias(ya, yb, CAM[0], CAM[1], CAM[2], CAM[3]); incl = 0;
      for (const c of CAM.concat([x, b])) c.restore();
    }
    x.globalAlpha = b.globalAlpha = 1; x.imageSmoothingEnabled = b.imageSmoothingEnabled = true;
    x.drawImage(CAM[0].canvas, 0, 0, Wd, Hd); b.drawImage(CAM[1].canvas, 0, 0, Wd, Hd);
    x.drawImage(CAM[2].canvas, 0, 0, Wd, Hd); b.drawImage(CAM[3].canvas, 0, 0, Wd, Hd);

    /* --- orla de tendão na inserção: os fascículos clareiam e perdem a cor nos últimos ~0,4–0,8 cm antes da borda do
       osso (sem traço escuro contra o osso); cada fascículo acaba num ponto diferente --- */
    for (let y = 0; y < Hd;){
      const hh = (2 + 5 * rnd()) * sy, g = clamp((y + hh / 2) / Hd, 0, 1), L = compr(g), xe = uTex(1 - 0.3 / L) * Wd, xs = uTex(1 - (0.3 + 0.3 + 0.5 * rnd()) / L) * Wd;
      const gr = x.createLinearGradient(xs, 0, xe, 0); gr.addColorStop(0, rgba(TX.orla, 0)); gr.addColorStop(0.65, rgba(TX.orla, 0.55)); gr.addColorStop(1, rgba(mix(TX.orla, Tn.light, 0.35), 0.85));
      x.globalAlpha = 1; x.fillStyle = gr; x.fillRect(xs, y, Wd - xs, hh);
      y += hh;
    }

    /* --- aponeurose creme junto da origem --- */
    const f1 = rnd() * 7, f2 = rnd() * 7, f3 = rnd() * 7;
    const beira = g => cremeCm(g) + 0.05 * Math.sin(g * 31 + f1) + 0.04 * Math.sin(g * 83 + f2) + 0.03 * Math.sin(g * 190 + f3);   // beira ondulada (cm)
    /* 1) a faixa: creme no meio (mais claro no leque do menor e mais escuro e quente para baixo), esfumando na beira */
    let passeio = 0;
    for (let y = 0; y < Hd; y += 2){
      passeio = clamp(passeio * 0.8 + (rnd() - 0.5) * 0.12, -0.16, 0.16);
      const g = (y + 1) / Hd, L = fibra0(g), cm = beira(g) + passeio, menor = g < gT1, sf = menor ? lerp(0.4, 0.22, g / gT1) : 0.06 + 0.08 * rnd(), x1 = X(cm + sf, L), k0 = X(Math.max(0.1, cm - sf), L) / x1;
      const meio = menor ? mix(TX.creme, Tn.light, Math.round(40 * (1 - g / gT1)) / 100) : mix(TX.creme, TX.cremeQ, Math.round(100 * smoothstep(gT1, 1, g)) / 100), fora = mix(meio, laranja, 0.25);
      const gr = x.createLinearGradient(0, 0, x1, 0);
      gr.addColorStop(0, meio); gr.addColorStop(k0 * 0.7, mix(meio, fora, 0.5)); gr.addColorStop(k0, rgba(fora, 0.95)); gr.addColorStop(1, rgba(fora, 0));
      x.globalAlpha = 1; x.fillStyle = gr; x.fillRect(0, y, x1, 2);
      const gb = b.createLinearGradient(0, 0, x1, 0); gb.addColorStop(0, 'rgba(136,136,136,0.85)'); gb.addColorStop(k0, 'rgba(132,132,132,0.75)'); gb.addColorStop(1, 'rgba(128,128,128,0)');   // relevo: a aponeurose é mais lisa
      b.globalAlpha = 1; b.fillStyle = gb; b.fillRect(0, y, x1, 2);
    }
    /* 2) beira rasgada: tufos de comprimento irregular (fios creme que avançam sobre o laranja e línguas laranja que
          entram no creme), em grupos, com falhas; riscos e pintas castanhos ao longo da beira */
    const dente = (y, hh, xa, xb, cor, al) => { x.globalAlpha = al; x.fillStyle = cor; x.beginPath(); x.moveTo(xa, y - hh); x.lineTo(xb, y + hh * (rnd() - 0.5)); x.lineTo(xa, y + hh); x.closePath(); x.fill(); };
    const bolha = (cx0, cy0, rx, ry, cor, al) => { x.globalAlpha = al; x.fillStyle = cor; x.beginPath(); x.ellipse(cx0, cy0, Math.max(0.6, rx), Math.max(0.6, ry), 0, 0, 7); x.fill(); };
    let grupo = 0, modo = 0;
    for (let y = 0; y < Hd;){
      const g = clamp(y / Hd, 0, 1), L = fibra0(g), cm = beira(g), menor = g < gT1, hh = (1.2 + 3 * rnd()) * sy;
      if (grupo <= 0){ grupo = (3 + 12 * rnd()) * sy; modo = rnd(); }    // um grupo de tufos com o mesmo jeito
      const cremeC = mix(TX.creme, laranja, 0.12), ry = hh * (0.55 + 0.6 * rnd());
      if (menor){                                                       // leque do menor: fios creme que se perdem no laranja
        const len = 0.15 + 0.45 * rnd(), xa = X(cm - 0.15, L), xb = X(cm + len, L);
        const gr = x.createLinearGradient(xa, 0, xb, 0); gr.addColorStop(0, rgba(cremeC, 0.9)); gr.addColorStop(0.6, rgba(cremeC, 0.5)); gr.addColorStop(1, rgba(cremeC, 0));
        dente(y, hh, xa, xb, gr, 0.4);
      } else if (modo < 0.36){                                          // torrão creme que avança sobre o laranja
        const len = 0.04 + 0.2 * Math.pow(rnd(), 1.6), xa = X(cm - 0.08, L), xb = X(cm + len, L);
        bolha((xa + xb) / 2, y, (xb - xa) / 2, ry, cremeC, 0.9);
      } else if (modo < 0.72){                                          // mordida laranja dentro do creme
        const len = 0.04 + 0.2 * Math.pow(rnd(), 1.6), xa = X(cm - len, L), xb = X(cm + 0.06, L);
        bolha((xa + xb) / 2, y, (xb - xa) / 2, ry, mix(laranja, M.base, Math.round(5 * rnd()) / 10), 0.85);
      } else if (modo < 0.82){                                          // fio creme comprido (raro)
        const len = 0.18 + 0.3 * rnd(), xa = X(cm - 0.1, L), xb = X(cm + len, L);
        const gr = x.createLinearGradient(xa, 0, xb, 0); gr.addColorStop(0, rgba(cremeC, 0.85)); gr.addColorStop(1, rgba(cremeC, 0));
        dente(y, hh * 0.7, xa, xb, gr, 0.8);
      }                                                                 // senão: falha (a beira fica só esfumada)
      if (!menor && rnd() < 0.55){                                      // riscos e pintas castanhos na beira (fascículos que acabam fazendo sombra)
        const xa = X(cm - 0.16 + 0.26 * rnd(), L);
        traco(y + (rnd() - 0.5) * hh, xa, Math.max(2 * sx, X(cm + 0.02 + 0.14 * rnd(), L) - xa), (1.3 + 1.5 * rnd()) * sy, mix('#6a3418', '#8a5228', 0.6 * rnd()), 0.35 + 0.35 * rnd(), false, 0.4, 0);
      }
      grupo -= hh; y += hh * (0.8 + 1.2 * rnd());
    }
    /* 3) fibras discretas e pintas castanhas dentro do creme (mais perto da beira) */
    for (let i = 0; i < 260; i++){
      const yy = rnd() * Hd, L = fibra0(clamp(yy / Hd, 0, 1)), lim = X(cremeCm(yy / Hd), L), claro = rnd() < 0.5, xa = rnd() * lim * 0.8, len = Math.min(lim * 0.92 - xa, lim * (0.3 + 0.7 * rnd()));
      if (len > 2) traco(yy, xa, len, (1 + 2.2 * rnd()) * sy, claro ? Tn.light : Tn.dark, claro ? 0.18 : 0.08 + 0.1 * rnd(), claro, 0.1, 0.6 * sy);
    }
    for (let i = 0; i < 160; i++){
      const yy = yT1 + rnd() * (Hd - yT1), L = fibra0(clamp(yy / Hd, 0, 1)), cm = cremeCm(yy / Hd) * (0.45 + 0.6 * Math.sqrt(rnd())), xa = X(cm, L);
      traco(yy, xa, (2 + 7 * rnd()) * sx, (1.2 + 1.5 * rnd()) * sy, mix(M.dark, '#8a5228', 0.5), 0.18 + 0.25 * rnd(), false, 0.2, 0);
    }
    /* --- sulco entre o menor e o maior: linha fina e escura (a borda do menor faz sombra sobre o maior) --- */
    { const yc = yT1, cm = PX, cor = mix(M.dark, '#1a0500', 0.45);
      for (let xa = 0; xa < Wd; xa += 8 * sx){                         // em trechos, com a força variando suavemente ao longo do sulco
        /* a linha fica só do lado do menor (g < gT1): no maior esse trecho está escondido sob ele, e assim não sai linha dupla */
        const k = 0.75 + 0.13 * Math.sin(xa * 0.045 / sx + f1) + 0.1 * Math.sin(xa * 0.13 / sx + f2), y0 = yc - 0.09 * cm, gr = x.createLinearGradient(0, y0, 0, yc + 2);
        gr.addColorStop(0, rgba(cor, 0)); gr.addColorStop(0.45, rgba(cor, 0.4 * SULCO * k)); gr.addColorStop(0.8, rgba(cor, Math.min(1, SULCO * k * 1.15))); gr.addColorStop(1, rgba(cor, Math.min(1, SULCO * k * 1.15)));
        x.globalAlpha = 1; x.fillStyle = gr; x.fillRect(xa, y0, 8 * sx, yc + 2 - y0);
      } }
    x.restore(); b.restore();
    }
    x.globalAlpha = b.globalAlpha = 1;
    const map = new T.CanvasTexture(cc), bump = new T.CanvasTexture(cb);
    for (const t of [map, bump]){ t.flipY = false; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8; }
    map.encoding = T.sRGBEncoding;
    return {map, bump};
  }
  const tex = pintaTextura();

  /* TINTA POR LÂMINA: um material para cada romboide. O app escreve a tinta da peça (pela média) em
     material.userData.evTint; aqui esse objeto vira um "recado" e o uniforme de verdade do shader (o objeto original)
     recebe, antes de desenhar, a tinta do strain DAQUELA lâmina (EVAPP.tintFor). Tinta ligada ou não: o que o app
     avisou por setTint(on); se nunca avisou, EVAPP.tintOn; só num app sem os dois, a dedução antiga pelo recado
     (quantidade > 0 → ligada; quantidade 0 com a média fora de ±1,6% → desligada; perto do repouso, a cor desempata). */
  let ligada = false;
  function novoMaterial(){
    const m = EV.mats.muscle({map: tex.map, bumpMap: tex.bump, bump: 0.035});
    const real = m.userData.evTint, recado = {value: real.value.clone()};
    /* brilho especular mais contido que o do músculo padrão: o alto do menor olha para a luz e estourava em branco */
    const ob = m.onBeforeCompile;
    if (ob) m.onBeforeCompile = (sh, r) => { ob(sh, r); if (sh.uniforms.evSpec) sh.uniforms.evSpec.value.multiplyScalar(ESPEC); };
    m.userData.evTint = recado;
    return {m, real, recado};
  }

  /* ------------------------------------------------------------------ lâminas */
  /* n+1 parâmetros em 0..1 com 3 anéis apertados junto de cada borda (perfil circular da borda arredondada).
     `aberta`: a borda 0 não se arredonda (é a emenda no plano mediano) — os anéis ficam, com peso 1. */
  function params(n, e0, e1, aberta){
    const t = new Float64Array(n + 1), w = new Float64Array(n + 1), a = [0, 0.16, 0.5, 1], a0 = aberta ? [0, 1 / 3, 2 / 3, 1] : a;
    for (let k = 0; k <= n; k++){
      const u = k <= 3 ? a0[k] * e0 : k >= n - 3 ? 1 - a[n - k] * e1 : lerp(e0, 1 - e1, (k - 3) / (n - 6));
      const d = Math.min(aberta ? 1 : u / e0, (1 - u) / e1);
      t[k] = u; w[k] = d >= 1 ? 1 : Math.sqrt(Math.max(0, 1 - (1 - d) * (1 - d)));
    }
    return {t, w};
  }
  const LUZ_EXP = [1.25, 1, 0.97], LUZ_CREME = [1, 1.08, 1.2];        // expoentes por canal: o ventre perde vermelho ao escurecer, o creme fica mais quente
  const VENTRE = [[1.1, 1.1, 1.08], [0.97, 0.76, 0.82]];                // ventre: multiplicador por canal no alto e embaixo (embaixo a prancha é mais escura e mais vermelha)
  const BRILHO_D = 0.78;                                               // lado direito: a luz principal estoura a ponta lateral do menor
  const BAIXO_D = [0.82, 0.71, 0.73];                                  // lado direito: o canto de baixo e de fora do maior, mais escuro e vermelho
  const ESPEC = 0.55;                                                  // fração do brilho especular do músculo padrão
  const SOMBRA = [0.40, 0.21, 0.15];                                   // cor (linear) que multiplica a superfície no fundo dos sulcos
  const LADO_E = [1.2, 1.2, 1.15];                                     // o lado esquerdo recebe menos luz que na prancha: clareia o ventre
  function criaLamina(d){
    const R = Math.max(14, Math.round(44 * q)), C = Math.max(9, Math.round(d.C * q)), nc = C + 1, n1 = (R + 1) * nc;
    const U = params(R, 0.045, 0.028, true), W = params(C, d.ev[0], d.ev[1]);
    /* por coluna: origem (fixa), inserção local (fixa) e no mundo (por estado), comprimento de repouso */
    const O = new Float64Array(nc * 3), IL = [], IW = new Float64Array(nc * 3), L0 = new Float64Array(nc), kE = new Float64Array(nc), NS = new Float64Array(nc * 2), dS = new Float64Array(nc);
    for (let j = 0; j <= C; j++){
      linha.at(lerp(d.g[0], d.g[1], W.t[j]), _v); O[j * 3] = 0; O[j * 3 + 1] = _v.y; O[j * 3 + 2] = _v.z + Z0;
      linha.tangent(lerp(d.g[0], d.g[1], W.t[j]), _t); const sg = _t.y > 0 ? 1 : -1; NS[j * 2] = -_t.z * sg; NS[j * 2 + 1] = _t.y * sg;     // normal da lâmina no plano sagital (y, z), para trás
      const l = EV.scap.medial(lerp(d.t[0], d.t[1], W.t[j])); l.x += INS[0]; l.y += INS[1]; l.z += INS[2]; IL.push(l);
      EV.scap.toWorld(l, 1, EV.REST, _w); L0[j] = Math.hypot(_w.x - O[j * 3], _w.y - O[j * 3 + 1], _w.z - O[j * 3 + 2]);
    }
    /* por vértice (fixo): espessura de repouso × perfil da borda, abaulamento + crista, peso da variação de espessura */
    const esp = new Float64Array(n1), arco = new Float64Array(n1), sag = new Float64Array(n1), kU = new Float64Array(R + 1), cU = new Float64Array(R + 1);
    for (let i = 0; i <= R; i++){
      const u = U.t[i]; kU[i] = smoothstep(0.03, 0.3, u) * (1 - smoothstep(0.8, 0.98, u));
      cU[i] = u * Math.pow(1 - u, 6);                                 // a lâmina sai da linha média sem quina (as duas metades formam uma superfície lisa)
      for (let j = 0; j <= C; j++){
        esp[i * nc + j] = d.esp(u, W.t[j]) * U.w[i] * W.w[j] * (1 - 0.75 * smoothstep(1 - 0.32 / L0[j], 1, u));   // passada a borda do osso, a ponta afunda nele (sem furar o dorso)
        arco[i * nc + j] = ARCO * Math.pow(Math.sin(Math.PI * u), 1.3) + CRISTA * (1 - smoothstep(0, CRISTA_L, u * L0[j])) * W.w[j];
        if (d.nome === 'menor') sag[i * nc + j] = Math.pow(Math.sin(Math.PI * u), 1.2) * Math.pow(1 - W.t[j], 1.6);   // borda de cima cedendo no meio
        else sag[i * nc + j] = -smoothstep(0.02, 0.25, u) * (1 - smoothstep(0.7, 1, u)) * smoothstep(0.7, 1, W.t[j]);   // borda de baixo do maior um pouco mais baixa (negativo: só desce)
      }
    }
    const g = new T.BufferGeometry(), pos = new Float32Array(n1 * 6), nor = new Float32Array(n1 * 6), cor = new Float32Array(n1 * 6), corE = new Float32Array(n1 * 6), uv = new Float32Array(n1 * 4), uvE = new Float32Array(n1 * 4);
    for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++){
      const n = i * nc + j, u = U.t[i], v = W.t[j], gg = lerp(d.g[0], d.g[1], v);
      uv[n * 2] = uv[(n + n1) * 2] = uTex(u) * 0.5; uvE[n * 2] = uvE[(n + n1) * 2] = 1 - uTex(u) * 0.5;          // metade do atlas de cada lado
      uv[n * 2 + 1] = uv[(n + n1) * 2 + 1] = uvE[n * 2 + 1] = uvE[(n + n1) * 2 + 1] = gg;
      /* oclusão pintada: sulco menor/maior, inserção sob o lábio do osso, bordas livres; a face de dentro é mais escura */
      let oc = 0.12 * smoothstep(1 - 0.55 / L0[j], 1, u);
      if (d.nome === 'maior'){ const cm = (gg - gT1) * LG; oc = Math.max(oc, 0.9 * (1 - smoothstep(-0.04, 0.3, cm)), 0.3 * smoothstep(1 - d.ev[1], 1, v)); }
      else oc = Math.max(oc, 0.15 * smoothstep(1 - d.ev[1] * 0.6, 1, v), 0.45 * (1 - smoothstep(0, d.ev[0] * 1.4, v)));   // as duas bordas livres do menor (a de cima olhava para a luz e estourava)
      /* luz "de estúdio" pintada: a referência é mais clara em cima e mais escura (e menos vermelha) embaixo; com o
         mapa de tons do app, o vermelho quase não cede, por isso ele cai com expoente maior */
      const cai = smoothstep(0.2, 1.05, gg), wm = smoothstep(cremeCm(gg) * 0.75, cremeCm(gg) + 0.45, u * L0[j]);   // wm: 0 na faixa creme … 1 no ventre
      const luz = lerp(lerp(0.86, 0.73, cai), lerp(0.74, 0.46, cai) * lerp(1.12, 0.88, smoothstep(0.08, 0.9, u)), wm);   // a faixa escurece menos; o ventre é mais claro perto dela
      for (let k = 0; k < 3; k++){
        const c = Math.pow(luz, lerp(LUZ_CREME[k], LUZ_EXP[k], wm)) * lerp(1, lerp(VENTRE[0][k], VENTRE[1][k], cai), wm) * (1 - oc * (1 - SOMBRA[k]));
        /* o menor: o alto (que olha para cima e pega a luz em cheio) escurece; à direita a ponta lateral, que estoura,
           também; à esquerda, ao contrário, a ponta lateral (de costas para a luz) clareia */
        const menor = d.nome === 'menor', topo = menor ? lerp(1, lerp(0.72, 1, smoothstep(0.05, 0.6, v)), wm) : 1;
        cor[n * 3 + k] = c * topo * (menor ? lerp(1, lerp(0.85, BRILHO_D, smoothstep(0.45, 0.85, u)), wm) : lerp(1, BAIXO_D[k], smoothstep(0.55, 0.95, u) * smoothstep(0.2, 0.6, gg) * wm)); cor[(n + n1) * 3 + k] = 1 - Math.max(oc, 0.5) * (1 - SOMBRA[k]);
        corE[n * 3 + k] = c * topo * lerp(1, LADO_E[k], wm * (menor ? 1 : smoothstep(0.05, 0.45, u))) * (menor ? lerp(1, lerp(0.76, 1.12, smoothstep(0.4, 0.9, u)), wm) : 1); corE[(n + n1) * 3 + k] = cor[(n + n1) * 3 + k];
      }
    }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('color', new T.BufferAttribute(cor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    /* casca: a face de dentro reaproveita os vértices das bordas arredondadas da face de fora; a borda de origem
       (i = 0) fica aberta — quem fecha é a lâmina espelhada do outro lado */
    const borda = (i, j) => i === R || j === 0 || j === C, fo = (i, j) => i * nc + j, fi = (i, j) => borda(i, j) ? fo(i, j) : n1 + fo(i, j);
    const idx = new Uint16Array(R * C * 12);
    let ni = 0;
    const tri = (a, b, c, inv) => { idx[ni++] = a; idx[ni++] = inv ? c : b; idx[ni++] = inv ? b : c; };
    /* no lado direito, com u para fora (+X) e v para baixo (−Y), dP/dv × dP/du aponta para +Z (para trás): é o lado de fora */
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++){
      tri(fo(i, j), fo(i + 1, j), fo(i + 1, j + 1), true); tri(fo(i, j), fo(i + 1, j + 1), fo(i, j + 1), true);
      tri(fi(i, j), fi(i + 1, j), fi(i + 1, j + 1), false); tri(fi(i, j), fi(i + 1, j + 1), fi(i, j + 1), false);
    }
    g.setIndex(new T.BufferAttribute(idx, 1));
    g.boundingSphere = new T.Sphere(new T.Vector3(5, 38, 5), 22);
    /* a geometria do lado esquerdo usa os MESMOS atributos de posição, normal e índice: o uv e a cor são outros */
    const gE = new T.BufferGeometry();
    for (const k of ['position', 'normal']) gE.setAttribute(k, g.attributes[k]);
    gE.setAttribute('color', new T.BufferAttribute(corE, 3));                 // a cor é própria: o lado esquerdo fica de costas para a luz
    gE.setAttribute('uv', new T.BufferAttribute(uvE, 2)); gE.setIndex(g.index); gE.boundingSphere = g.boundingSphere.clone();
    const B = new Float64Array(n1 * 3), N = new Float64Array(n1 * 3);
    /* direção do trecho de inserção (primeira → última coluna) em repouso, unitária: referência do giro do SAG */
    const D0 = new Float64Array(3);
    EV.scap.toWorld(IL[C], 1, EV.REST, _w); D0[0] = _w.x; D0[1] = _w.y; D0[2] = _w.z;
    EV.scap.toWorld(IL[0], 1, EV.REST, _w); D0[0] -= _w.x; D0[1] -= _w.y; D0[2] -= _w.z;
    { const il = 1 / Math.hypot(D0[0], D0[1], D0[2]); D0[0] *= il; D0[1] *= il; D0[2] *= il; }
    const mt = novoMaterial(), mat = mt.m;
    const atualiza = st => {
      let L1 = 0;
      for (let j = 0; j <= C; j++){
        EV.scap.toWorld(IL[j], 1, st, _w); IW[j * 3] = _w.x; IW[j * 3 + 1] = _w.y; IW[j * 3 + 2] = _w.z;
        const L = Math.hypot(_w.x - O[j * 3], _w.y - O[j * 3 + 1], _w.z - O[j * 3 + 2]);
        kE[j] = clamp(Math.pow(L0[j] / Math.max(L, 0.5), 0.85), 0.6, 1.6);
        dS[j] = (_w.y - O[j * 3 + 1]) * NS[j * 2] + (_w.z - O[j * 3 + 2]) * NS[j * 2 + 1];
        if (j === 0) L1 = L;
      }
      /* quanto o SAG da borda de cima vale neste estado (só o menor tem SAG; ver SAG_F) */
      let fS = 1;
      if (d.nome === 'menor'){
        const ex = IW[C * 3] - IW[0], ey = IW[C * 3 + 1] - IW[1], ez = IW[C * 3 + 2] - IW[2], co = (ex * D0[0] + ey * D0[1] + ez * D0[2]) / (Math.hypot(ex, ey, ez) || 1);
        const giro = co > 1 - 1e-12 ? 0 : Math.acos(Math.max(-1, co)), enc = Math.max(0, 1 - L1 / L0[0]);
        fS = clamp(1 - SAG_F[0] * giro - SAG_F[1] * enc, SAG_F[2], 1);
      }
      /* superfície de base: reta origem → inserção, afastada do gradil por um máximo suave */
      for (let i = 0; i <= R; i++){
        const u = U.t[i], cu = cU[i];
        for (let j = 0; j <= C; j++){
          const a = j * 3, n = (i * nc + j) * 3, ks = cu * dS[j];
          let bx = O[a] + (IW[a] - O[a]) * u, by = O[a + 1] + (IW[a + 1] - O[a + 1]) * u - NS[j * 2] * ks, bz = O[a + 2] + (IW[a + 2] - O[a + 2]) * u - NS[j * 2 + 1] * ks;
          const sw = sag[n / 3]; if (sw > 0){ by -= SAG[0] * fS * sw; bz -= SAG[1] * fS * sw; } else if (sw < 0) by += SAG_M * sw;
          const c = EV.thorax.clearance(_v.set(bx, by, bz), st) - MARGEM;
          if (c < SUAVE){
            const h = clamp(0.5 + 0.5 * c / SUAVE, 0, 1), c2 = c * h + SUAVE * h * (1 - h), z0 = zc(by), dz = bz - z0, r = Math.hypot(bx, dz), k = (r + c2 - c) / Math.max(r, 1e-4);
            bx *= k; bz = z0 + dz * k;
          }
          B[n] = bx; B[n + 1] = by; B[n + 2] = bz;
        }
      }
      /* normal da base (diferenças centrais na grade); na origem ela fica no plano sagital, para as duas metades casarem */
      for (let i = 0; i <= R; i++){
        const ia = (i > 0 ? i - 1 : 0) * nc, ib = (i < R ? i + 1 : R) * nc;
        for (let j = 0; j <= C; j++){
          const ja = j > 0 ? j - 1 : 0, jb = j < C ? j + 1 : C, p = (ia + j) * 3, s = (ib + j) * 3, e = (i * nc + ja) * 3, f = (i * nc + jb) * 3, n = (i * nc + j) * 3;
          const ux = B[s] - B[p], uy = B[s + 1] - B[p + 1], uz = B[s + 2] - B[p + 2], vx = B[f] - B[e], vy = B[f + 1] - B[e + 1], vz = B[f + 2] - B[e + 2];
          let x = vy * uz - vz * uy; const y = vz * ux - vx * uz, z = vx * uy - vy * ux;       // dP/dv × dP/du: para trás
          if (i === 0) x = 0;
          const il = 1 / (Math.hypot(x, y, z) || 1);
          N[n] = x * il; N[n + 1] = y * il; N[n + 2] = z * il;
        }
      }
      /* faces de fora e de dentro */
      for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++){
        const m = i * nc + j, n = m * 3, n2 = n + n1 * 3, k = 1 + (kE[j] - 1) * kU[i], e = esp[m] * k, ar = arco[m] * k;
        const ho = ar + FO * e, hi = ar - FI * e;
        pos[n] = B[n] + N[n] * ho; pos[n + 1] = B[n + 1] + N[n + 1] * ho; pos[n + 2] = B[n + 2] + N[n + 2] * ho;
        pos[n2] = B[n] + N[n] * hi; pos[n2 + 1] = B[n + 1] + N[n + 1] * hi; pos[n2 + 2] = B[n + 2] + N[n + 2] * hi;
      }
      /* normais suaves: soma das normais das faces */
      nor.fill(0);
      for (let t = 0; t < idx.length; t += 3){
        const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
        const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
        const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
        nor[a] += x; nor[a + 1] += y; nor[a + 2] += z; nor[b] += x; nor[b + 1] += y; nor[b + 2] += z; nor[c] += x; nor[c + 1] += y; nor[c + 2] += z;
      }
      for (let j = 0; j <= C; j++){ nor[j * 3] = 0; nor[(n1 + j) * 3] = 0; }      // emenda no plano mediano: sem componente lateral
      for (let t = 0; t < nor.length; t += 3){ const il = 1 / (Math.hypot(nor[t], nor[t + 1], nor[t + 2]) || 1); nor[t] *= il; nor[t + 1] *= il; nor[t + 2] *= il; }
      g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
    };
    atualiza(EV.REST);
    for (const side of [1, -1]){
      const m = new T.Mesh(side < 0 ? gE : g, mat); m.castShadow = m.receiveShadow = true;
      m.userData.n = d.n; m.onBeforeRender = sincTinta;
      if (side < 0){ m.scale.x = -1; m.updateMatrix(); }             // lado esquerdo: a mesma malha espelhada (o three.js corrige a face frontal)
      group.add(m);
    }
    /* comprimento das fibras num estado (para `strain`): soma de NFIB fibras em posições FIXAS da lâmina (v no meio
       de NFIB faixas iguais, origem e inserção tiradas da mesma linha de origem e da mesma borda medial que a malha
       usa), independentes da qualidade — a leitura e a tinta são as mesmas no celular e no computador */
    const NFIB = 8, OF = new Float64Array(NFIB * 3), IF = [];
    for (let k = 0; k < NFIB; k++){
      const v = (k + 0.5) / NFIB;
      linha.at(lerp(d.g[0], d.g[1], v), _v); OF[k * 3] = 0; OF[k * 3 + 1] = _v.y; OF[k * 3 + 2] = _v.z + Z0;
      const l = EV.scap.medial(lerp(d.t[0], d.t[1], v)); l.x += INS[0]; l.y += INS[1]; l.z += INS[2]; IF.push(l);
    }
    const comp = st => { let s = 0; for (let k = 0; k < NFIB; k++){ EV.scap.toWorld(IF[k], 1, st, _w); s += Math.hypot(_w.x - OF[k * 3], _w.y - OF[k * 3 + 1], _w.z - OF[k * 3 + 2]); } return s; };
    /* ponto da superfície de fora em (u, v), lado direito — para o marcador numerado */
    const alvo = new T.Vector3();
    const sobre = (u, v, st) => {
      linha.at(lerp(d.g[0], d.g[1], v), _v); linha.tangent(lerp(d.g[0], d.g[1], v), _t);
      EV.scap.medial(lerp(d.t[0], d.t[1], v), _l); _l.x += INS[0]; _l.z += INS[2]; EV.scap.toWorld(_l, 1, st, _w);
      alvo.copy(_v).lerp(_w, u); _w.sub(_v); _t.cross(_w).normalize(); if (_t.z < 0) _t.negate();
      return alvo.addScaledVector(_t, ARCO + FO * d.esp(u, v) + 0.25);
    };
    const rest = comp(EV.REST);
    return {d, atualiza, comp, rest, sobre, mt, agora: rest};
  }
  const laminas = defs.map(criaLamina);
  const media = () => { let a = 0, c = 0; for (const l of laminas){ a += l.agora * l.d.C; c += l.rest * l.d.C; } return a / c - 1; };
  /* chave Cor: o app avisa por setTint(on) (e publica EVAPP.tintOn). `chave` = null enquanto ele nunca avisou. */
  let chave = null;
  function sincTinta(){
    const A = window.EVAPP, tf = A && A.tintFor;
    if (chave !== null) ligada = chave;
    else if (A && typeof A.tintOn === 'boolean') ligada = A.tintOn;
    else {                                                             // reserva (app sem tintOn/setTint): deduz pelo recado
      const r0 = laminas[0].mt.recado.value, sm = media();
      if (r0.w > 1e-4) ligada = true;
      else if (Math.abs(sm) > 0.016) ligada = false;
      else if (sm < -1e-4) ligada = r0.x > r0.y;
    }
    for (const l of laminas){
      const v = l.mt.real.value;
      if (!tf) v.copy(l.mt.recado.value);
      else if (!ligada) v.set(0, 0, 0, 0);
      else { const c = tf(l.agora / l.rest - 1); v.set(c[0], c[1], c[2], c[3]); }
    }
  }

  let ue = NaN, ur = NaN, uo = NaN, ub = NaN;
  return {group, tint: laminas.map(l => l.mt.m),
    setTint(on){ chave = !!on; },                                      // o app chama a cada toque na chave Cor
    update(state){
      const e = state.elev || 0, r = state.retr || 0, o = state.rot || 0, b = state.breath || 0;
      if (e === ue && r === ur && o === uo && b === ub) return;        // nada mudou desde o último quadro
      ue = e; ur = r; uo = o; ub = b;
      for (const l of laminas){ l.atualiza(state); l.agora = l.comp(state); }
    },
    /* variação de comprimento das fibras: n = 2 (menor) ou 3 (maior) dá a de uma lâmina; sem n, a média das duas,
       cada lâmina com peso d.C (16 : 48, proporcional à largura; fixo, não depende da qualidade) */
    strain(state, n){
      if (n === 2 || n === 3){ const l = laminas[n - 2]; return l.comp(state) / l.rest - 1; }
      let a = 0, c = 0; for (const l of laminas){ a += l.comp(state) * l.d.C; c += l.rest * l.d.C; } return a / c - 1;
    },
    markers: laminas.map(l => ({n: l.d.n, label: l.d.label, pos: state => l.sobre(l.d.marca[0], l.d.marca[1], state)}))};
});
})();
