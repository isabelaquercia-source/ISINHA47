/* ============================================================================
   Escápula Viva 3D — src/app.js
   Cena, câmera, luzes, laço de animação e a API `window.EVAPP` (SPEC seção 7).

   EVAPP.ready (Promise) · timings · errors · stats() · parts · state · quality
   EVAPP.setState(parcial) · setCamera(cam) · getCamera() · setVisible({only?, hide?})
   EVAPP.shot({cam, state, only, hide, width, height, markers}) → dataURL PNG (síncrono)
   Extras: EVAPP.setBreathing(bool) · setMarkers(bool) · setTint(bool) · invalidate() ·
           EVAPP.cameras (vistas nomeadas) · EVAPP.three {renderer, scene, camera}
           window.EV_QUALITY (0.3..1), se definido ANTES deste script, força ctx.quality (para testar o celular)
   Acréscimos da rodada de acabamento (o que já existia continua igual quando eles não são usados):
     Câmera  · o arraste gira em torno do EIXO DO CORPO (a coluna fica no mesmo lugar da tela), não do alvo
             · EVAPP.orbit(daz, del) — o mesmo giro, em graus, para teclado e botões · EVAPP.zoom(k)
             · EVAPP.setCamera(c, {animate: ms | true, done?: fn}) — vai até lá em transição suave
             · EVAPP.onCamera(fn) → fn(câmera, origem) a cada mudança ('drag', 'pinch', 'wheel', 'orbit', 'zoom',
               'set', 'anim'); devolve a função que cancela. Não avisa durante shot().
             · EVAPP.getCamera().target é "vivo": acompanha az/el/roll do objeto devolvido (ver a função)
             · pinça: aproxima em torno do ponto entre os dedos e o arrasta junto; duplo clique volta em transição
             · touch-action: o app só impõe `none` se o CSS da página não tiver escolhido outro valor
     Números · EVAPP.setMarkerSize({frac, minPx[, maxPx]} | null) — disco com tamanho fixo NA TELA
             · EVAPP.markerSizeManaged = true · o número se apaga quando o seu músculo está de costas ou encoberto
             · a definição do marcador na peça aceita `normal(state) -> Vector3` (para fora do músculo), opcional
             · (rodada 7, C6-03) e também `alt: {pos(state), normal(state), ref?}`, opcional: uma âncora alternativa
               (no trapézio, a da vista De lado; principal e alternativa são pontos livres, escolhidos por medida).
               (rodada 8) `ref: {pos, normal}`, opcional, na definição e na `alt`: a normal de referência constante
               da âncora. A câmera pede a alternativa com d = s(alt) − s(principal) > MK_ON e a principal com
               d < MK_OFF (s = cosseno entre `ref.normal` e a direção da câmera; histerese); shot() usa a mesma regra,
               sem memória (d > MK_ON). (rodada 9) A troca de âncora só acontece numa decisão (abaixo).
             · (rodada 9, SPEC 12 'markers' V1–V6 — no lugar da colisão por quadro da rodada 8) números de CAMADA
               (n ≥ 5) aparecem por DECISÃO, só em "momentos de decisão" (câmera parada depois de girar/arrastar, fim
               da transição, estado escolhido mudou — inclusive o fim do deslize de um atalho —, camada, opacidade da
               camada, visibilidade, Números, tamanho do número, modo/liga-desliga da respiração e o fim da rampa de
               parada, tamanho da tela ou da legenda/botões, shot()); a respiração sozinha nunca os acende nem apaga.
               A decisão avalia o ciclo (breath 0 e 1, com a regra da alta se for o modo) e pede: de frente, ≥ 60% do
               disco visível e ≥ 60% sobre a própria parte, fora da legenda e dos botões, camada não translúcida
               ("ver embaixo": os números dela saem), a ≥ 1,4 disco de todo número MENOR que vá aparecer. Durante giro,
               arraste e atalho animado qualquer número (1–4 também) pode apagar, mas só acende no fim.
               Def. do marcador: `parte` (opcional) = o userData.n da malha que é a parte dele (sem ela: a ordem + 1).
             · EVAPP.markersShown() → {n: bool} (a decisão atual; 1–4: aceso em algum estado avaliado) ·
               EVAPP.onMarkers(fn) → fn({n: bool}) quando a decisão muda; devolve a função que cancela.
               Detalhes junto de decide().
     Tinta   · EVAPP.tintColors = {short, long, shortSoft, longSoft} (sRGB) · EVAPP.tintFor(strain) → [r, g, b, k]
               (rodada 5) k = 0 enquanto Math.round(|strain|·100) < 3 — o MESMO limiar do disco cinza da legenda
               (|strain| < 2,5%) —, depois rampa suave (smoothstep) curta: metade a 2,55%, toda (0,97) a 2,6% (rodada 7;
               na rodada 5 era 2,5% → 2,7%; antes disso 1,5% → 3%)
             · (rodada 7) fade no TEMPO: no desenho ao vivo da respiração (e da rampa de parada) a quantidade que a
               lâmina mostra segue o alvo da rampa por uma exponencial de 60 ms (~95% em ~180 ms) — sem o estalo de 1–3
               quadros ao cruzar 2,5%; o limiar e a regra são os mesmos. Chamado de fora do desenho (testes, legendas),
               shot(), setState() sem respiração: o alvo direto, como antes. As peças que pintam por lâmina chamam
               tintFor no onBeforeRender das malhas: o app embrulha essas funções para saber de quem é cada chamada.
             · (rodada 8, C7-13) EVAPP.setState(parcial, {animado: true}) — passo de uma transição ANIMADA de estado
               (a interface chama a cada quadro: o deslize de um atalho): o mesmo fade no tempo vale no desenho desses
               quadros e nos poucos de assentar depois do último. setState sem a opção (controles, testes), shot() e o
               atalho já parado: o alvo direto, como antes (um setState sem a opção no meio do fade o encerra).
             · EVAPP.tintOn (bool, só leitura) — a chave Cor como está agora (o último setTint; false de início)
             · setTint(on) chama part.setTint(on) nas peças que o tiverem (peça que pinta por lâmina sabe se está ligada)
     Tela    · desenho sob demanda (nenhum laço parado) · densidade cheia (até 2,5×) parado, econômica em movimento
     stats() · o pré-passo de profundidade do corpo translúcido não soma triângulos duas vezes
   Acréscimos da rodada 4 — camadas e respiração alta (SPEC 12; sem usá-los, tudo continua igual ao de antes):
     Camadas · peça com `inst.layer` (ex.: 'trapezius') é uma CAMADA: começa ESCONDIDA
             · EVAPP.setLayer(nome, on) liga/desliga · EVAPP.layers (só leitura) = {trapezius: false}, uma chave por
               camada das peças construídas (objeto congelado, trocado a cada mudança: leia de novo depois de setLayer)
             · visível = as regras de setVisible({only, hide}) E a camada ligada (o `only` manda: only:['rhomboids']
               não mostra o trapézio nem com a camada ligada; only:['trapezius'] mostra só ele, se a camada estiver ligada)
             · número de peça escondida fica escondido; enquanto a camada está desligada a peça não é atualizada
               (update) — ao ligar, ela recebe o estado da hora antes de aparecer; a tinta (setTint) chega a ela igual
             · EVAPP.shot({…, layers: ['trapezius']}) desenha com essas camadas ligadas SÓ naquela foto; sem `layers`,
               a foto sai com todas desligadas (como shot() já ignora o estado da tela: a foto de antes não muda)
     Respirar· EVAPP.setBreathing(on, {modo: 'baixa' | 'alta'}) — sem modo, ligar = 'baixa' (como sempre foi)
             · 'alta': a cada inspiração os ombros sobem — o estado DESENHADO ganha elev += 0,45 × breath (sem passar
               de 1), somado ao que a usuária escolheu; as peças, a tinta e os números recebem esse estado
             · trocar o modo com a respiração andando (setBreathing(true, {modo})) não reinicia o ciclo: os ombros
               entram/saem do ritmo aos poucos (0,7 s), sem salto.
             · (rodada 5) desligar com a respiração andando NÃO zera na hora: o breath desce até 0 numa rampa de 0,7 s
               (smoothstep, a família da troca de modo) — na alta os ombros descem junto, na baixa as costelas assentam.
               EVAPP.breathing já é false durante a rampa; EVAPP.state.breath e EVAPP.stateEff descem quadro a quadro; no
               fim o laço sob demanda para. Religar no meio segue do breath de agora (sem salto); setState({breath}) no
               meio cancela a rampa (o pedido vence). Desligar com a respiração já parada zera na hora, como antes.
             · EVAPP.onState(fn) → fn(stateEff, origem) depois de cada quadro em que o PRÓPRIO app muda o estado
               desenhado: 'respirar' (respiração andando), 'parando' (rampa de parada), 'parou' (último quadro da rampa,
               já no repouso). Devolve a função que cancela. Não avisa setState() nem shot() (quem chama já sabe).
               Quem mostra leituras tiradas do stateEff precisa reler em 'parando'/'parou': depois de desligar a
               respiração não há outro aviso de que o estado desenhado ainda está mudando.
             · EVAPP.state continua sendo o estado ESCOLHIDO (breath incluído, como antes); EVAPP.stateEff (só leitura)
               é o estado DESENHADO — é dele que saem as leituras durante a respiração (objeto vivo: não altere)
             · EVAPP.breathMode (só leitura): 'baixa' | 'alta' (o último pedido; vale enquanto EVAPP.breathing)
             · EVAPP.shot({…, breathMode: 'alta'}) desenha o state da foto com a regra da respiração alta
   Sem WebGL: EVAPP.errors recebe 'webgl: …', `ready` resolve e todos os métodos existem como no-op.
   ============================================================================ */
(() => {
'use strict';
const T = THREE, EV = window.EV;
const canvas = document.getElementById('ev-canvas');
const DEG = Math.PI / 180;
const now = () => (window.performance && performance.now ? performance.now() : Date.now());

/* Vistas nomeadas. az: 0 = reto por trás, positivo = câmera indo para a direita do corpo; el = elevação (graus).
   roll (extra, opcional) = giro da câmera em torno do eixo de visão, em graus (a imagem gira no sentido horário).
   'ref' é a vista da imagem de referência (prancha 876 × 1200), que tem a câmera levemente inclinada. */
const CAMS = {
  ref:   {az: 31.4, el: 8.1, dist: 110, target: [14.4, 33.5, 0], fov: 36.6, roll: 2.7},
  back:  {az: 0, el: 4, dist: 185, target: [0, 31, 0], fov: 28},
  front: {az: 180, el: 4, dist: 185, target: [0, 31, 0], fov: 28},
  right: {az: 90, el: 4, dist: 185, target: [0, 31, 0], fov: 28},
  left:  {az: -90, el: 4, dist: 185, target: [0, 31, 0], fov: 28},
  top:   {az: 0, el: 89, dist: 150, target: [0, 36, -2], fov: 28}
};

/* cores da tinta de encurtado/alongado, em sRGB, como aparecem sobre o músculo à meia-luz (EVAPP.tintColors):
   short/long = tinta plena (|strain| ≥ 20%); shortSoft/longSoft = tinta leve (3%) */
const TINT_HEX = {short: '#a81c2e', long: '#2f60cc', shortSoft: '#c8402f', longSoft: '#8aa2cf'};

const APP = window.EVAPP = {
  timings: {}, errors: [], parts: {}, cameras: CAMS,
  state: {elev: 0, retr: 0, rot: 0, breath: 0},
  quality: 1, tintColors: TINT_HEX
};
let resolveReady; APP.ready = new Promise(ok => { resolveReady = ok; });

/* qualidade: 1 no desktop … 0.6 no celular (as peças escalam a resolução das malhas por ela) */
try {
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  const small = Math.min(screen.width || 1e4, screen.height || 1e4) < 720;
  APP.quality = (coarse && small) ? 0.6 : coarse ? 0.8 : 1;
} catch (e) { /* fica 1 */ }
if (typeof window.EV_QUALITY === 'number' && window.EV_QUALITY > 0) APP.quality = EV.clamp(window.EV_QUALITY, 0.3, 1);   // extra: força a qualidade (testes)

/* ------------------------------------------------------------------- renderer */
let renderer;
try {
  renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: true});
} catch (e) {
  APP.errors.push('webgl: ' + (e && e.message || e));
  /* sem WebGL a API inteira continua existindo (no-op), para a interface não quebrar na primeira chamada */
  for (const k of ['setCamera', 'setVisible', 'setBreathing', 'setMarkers', 'setTint', 'invalidate', 'setMarkerSize', 'orbit', 'zoom', 'setLayer']) APP[k] = () => {};
  APP.onCamera = () => () => {}; APP.onState = () => () => {}; APP.tintFor = () => [0, 0, 0, 0]; APP.tintOn = false;
  APP.markersShown = () => ({}); APP.onMarkers = () => () => {};
  APP.layers = Object.freeze({}); APP.breathMode = 'baixa'; Object.defineProperty(APP, 'stateEff', {get: () => APP.state, enumerable: true});
  APP.setState = parcial => { Object.assign(APP.state, parcial || {}); };
  APP.getCamera = () => ({az: 0, el: 0, dist: 0, fov: 0, roll: 0, target: [0, 0, 0]});
  APP.markers = []; APP.breathing = false; APP.three = null; APP.noWebGL = true;
  APP.shot = () => ''; APP.stats = () => ({triangles: 0, drawCalls: 0});
  resolveReady(); return;
}
renderer.outputEncoding = T.sRGBEncoding;
/* Curva de tons própria (THREE.CustomToneMapping): linear até o joelho K e, dali em diante, um ombro exponencial
   que tende a 1 sem nunca chegar — o meio-tom sai como o material o definiu (cada EV.mats traz o seu ganho; o ACES
   acinzentava o osso) e o osso iluminado chega ao branco de verdade (#fe nas cristas) sem degrau: com K = 0,80 a
   lâmina da escápula (≈0,9 linear) fica em #f1 e só o que passa de ~1,1 encosta no branco do fundo. */
const TONE_STUB = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
if (T.ShaderChunk.tonemapping_pars_fragment.indexOf(TONE_STUB) >= 0){
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(TONE_STUB, [
    'vec3 CustomToneMapping( vec3 color ) {',
    '  const float K = 0.80;',
    '  color = max(color * toneMappingExposure, vec3(0.0));',
    '  vec3 ombro = K + (1.0 - K) * (1.0 - exp(-(color - K) / (1.0 - K)));',
    '  return mix(color, ombro, step(vec3(K), color));',
    '}'].join('\n'));
  renderer.toneMapping = T.CustomToneMapping;
} else renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);                       // fundo transparente: a cor da prancha vem do CSS

const scene = new T.Scene();
const camera = new T.PerspectiveCamera(28, 876 / 1200, 5, 900);
APP.three = {renderer, scene, camera};

/* ---------------------------------------------------------------------- luzes
   Estúdio suave, como na referência: luz principal ALTA (~56° de elevação) e um pouco à DIREITA de quem olha —
   o que olha para cima (crista da espinha da escápula, acrômio, alto das costelas) é o mais claro, a espinha
   projeta sombra macia na lâmina, o crânio e o pescoço sombreiam o elevador de trás e o lado esquerdo fica na
   penumbra. A principal é NEUTRA e o ambiente é amplo e QUENTE (céu marfim, chão claro e amarelado — o estúdio é
   branco: as faces de baixo não escurecem muito): o que está na luz sai branco e as sombras saem oliva, como na
   prancha; o lilás das faces de baixo vem do material. Dois preenchimentos mínimos, da câmera e pela esquerda.
   O corpo translúcido tem luz própria (não depende destas). O que dá o aspecto de atlas (o que olha para baixo
   esfria, o lado de dentro do gradil escurece, o branco de porcelana das cristas, o lado sem luz oliva, a sombra
   larga, o traço de contorno) é feito nos materiais (EV.mats, em core.js). O conjunto gira com o azimute da
   câmera, para a luz acompanhar quem olha. */
const rig = new T.Group(); scene.add(rig);
const hemi = new T.HemisphereLight(new T.Color(0.93, 0.91, 0.84), new T.Color(0.95, 0.88, 0.70), 0.42); scene.add(hemi);
const key = new T.DirectionalLight(new T.Color(1.0, 0.99, 1.0), 0.94);
key.position.set(32, 172, 86); key.castShadow = true;
/* A penumbra larga (~1,6 cm) é feita no material (evShadow, em core.js): `shadow.radius` é a distância entre as
   amostras em texels do mapa (a penumbra mede 3 × radius texels), a mesma em centímetros no computador (1024²) e
   no celular (512²). A caixa da sombra cobre 92 cm de largura. */
const SM = APP.quality < 1 ? 512 : 1024;
key.shadow.mapSize.set(SM, SM);
const sc = key.shadow.camera; sc.left = -46; sc.right = 46; sc.top = 52; sc.bottom = -52; sc.near = 20; sc.far = 360;
key.shadow.bias = -0.0005; key.shadow.normalBias = 0.16; key.shadow.radius = 1.6 / 3 / (92 / SM);
if (EV.mats.look.sombra) EV.mats.look.sombra.value.set((sc.right - sc.left) / (sc.far - sc.near), (sc.top - sc.bottom) / (sc.far - sc.near));   // proporções da caixa, para o plano do receptor (evShadow)
const fill = new T.DirectionalLight(new T.Color(1.0, 0.98, 0.96), 0.05); fill.position.set(8, 12, 120);     // da própria câmera
const back = new T.DirectionalLight(new T.Color(1.0, 0.97, 0.92), 0.03); back.position.set(-112, 26, 38);   // lateral esquerda, quase nada: o lado sem luz do OSSO é aberto no material (`side`)
for (const l of [key, fill, back]){ l.target.position.set(0, 32, 0); rig.add(l); rig.add(l.target); }
rig.position.set(0, 0, 0);

/* --------------------------------------------------------------------- câmera
   cam: azimute / elevação / distância em torno de `target`, mais o giro (roll).
   ÓRBITA EM TORNO DO EIXO DO CORPO: girar (arraste, EVAPP.orbit, setas) move a câmera E o alvo juntos, como um
   corpo rígido, em torno de um pivô no eixo do corpo (x = 0, z = 0, na altura do alvo). O pivô fica parado na tela:
   a coluna não sai do lugar, venha a vista de onde vier. (Na 'ref' o alvo está 14 cm fora do eixo, sobre o ombro
   direito, para a legenda caber ao lado; girar em torno DELE fazia o modelo varrer a prancha de um lado ao outro.)
   `piv` guarda a altura do pivô e o deslocamento do alvo na base da câmera (direita, cima, para trás); quem mexe
   no alvo por fora da órbita (setCamera, zoom no ponteiro) chama syncPiv(). */
const cam = {az: 0, el: 0, dist: 100, target: new T.Vector3(), fov: 28, roll: 0};
const piv = {y: 0, d: 0, h: 0, f: 0};
const EL_MIN = -35, EL_MAX = 89, D_MIN = 35, D_MAX = 420;
const _bR = new T.Vector3(), _bU = new T.Vector3(), _bC = new T.Vector3();
/* base da câmera só pelos ângulos — a mesma que lookAt + rotateZ produzem em applyCam */
function camBasis(az, el, roll){
  const a = az * DEG, e = el * DEG, ro = (roll || 0) * DEG, sa = Math.sin(a), ca = Math.cos(a), se = Math.sin(e), ce = Math.cos(e), sr = Math.sin(ro), cr = Math.cos(ro);
  const ux = -se * sa, uy = ce, uz = -se * ca;                      // "cima" sem giro = (para trás) × (direita)
  _bC.set(sa * ce, se, ca * ce);
  _bR.set(ca * cr + ux * sr, uy * sr, -sa * cr + uz * sr);
  _bU.set(-ca * sr + ux * cr, uy * cr, sa * sr + uz * cr);
}
function syncPiv(){
  camBasis(cam.az, cam.el, cam.roll);
  const x = cam.target.x, z = cam.target.z;
  piv.y = cam.target.y;
  piv.d = x * _bR.x + z * _bR.z; piv.h = x * _bU.x + z * _bU.z; piv.f = x * _bC.x + z * _bC.z;
}
/* alvo que deixa o pivô `p` no mesmo ponto da tela com outros ângulos (escreve em `out`: Vector3 ou array) */
function pivTarget(p, az, el, roll, out){
  camBasis(az, el, roll);
  const x = p.d * _bR.x + p.h * _bU.x + p.f * _bC.x, y = p.y + p.d * _bR.y + p.h * _bU.y + p.f * _bC.y, z = p.d * _bR.z + p.h * _bU.z + p.f * _bC.z;
  if (out.isVector3) out.set(x, y, z); else { out[0] = x; out[1] = y; out[2] = z; }
  return out;
}
function camFrom(c){
  if (typeof c === 'string'){ if (!CAMS[c]) throw new Error('EVAPP: câmera desconhecida ' + c); c = CAMS[c]; }
  return c || {};
}
function applyCam(){
  const a = cam.az * DEG, e = cam.el * DEG, ce = Math.cos(e);
  camera.position.set(cam.target.x + cam.dist * Math.sin(a) * ce, cam.target.y + cam.dist * Math.sin(e), cam.target.z + cam.dist * Math.cos(a) * ce);
  camera.up.set(0, 1, 0); camera.lookAt(cam.target);
  if (cam.roll) camera.rotateZ(cam.roll * DEG);
  camera.fov = cam.fov; camera.near = Math.max(2, cam.dist * 0.08); camera.far = cam.dist + 500;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  rig.rotation.y = a; rig.updateMatrixWorld(true);
  faceMarkers();
}
/* aplica já (sem transição) uma câmera nomeada ou um objeto parcial */
function setCamNow(c, nomeada){
  /* roll: vale o declarado; uma vista nomeada ou um objeto que define a direção (az/el) sem roll sai reto —
     assim {az, el, dist, target, fov} dá a mesma imagem aqui e em shot(), venha de que vista vier */
  if (c.roll !== undefined) cam.roll = c.roll;
  else if (nomeada || c.az !== undefined || c.el !== undefined) cam.roll = 0;
  if (c.az !== undefined) cam.az = c.az;
  if (c.el !== undefined) cam.el = c.el;
  if (c.dist !== undefined) cam.dist = c.dist;
  if (c.fov !== undefined) cam.fov = c.fov;
  const t = c.target;                                               // lido DEPOIS dos ângulos (ver getCamera: alvo vivo)
  if (t) cam.target.set(t[0], t[1], t[2]);
  syncPiv(); applyCam(); invalidate();
}
/* gira em torno do eixo do corpo: daz/del em graus; rollK multiplica o giro (a câmera se endireita ao girar) */
function orbitBy(daz, del, rollK){
  cam.az += daz; cam.el = EV.clamp(cam.el + del, EL_MIN, EL_MAX);
  cam.roll *= rollK; if (Math.abs(cam.roll) < 0.02) cam.roll = 0;
  pivTarget(piv, cam.az, cam.el, cam.roll, cam.target);
  applyCam(); invalidate();
}

/* ouvintes de câmera: EVAPP.onCamera(fn) → fn(câmera, origem) a cada mudança; devolve a função que cancela.
   O objeto `câmera` é sempre o mesmo, reescrito a cada aviso (copie o que for guardar). */
const camListeners = [], camEvt = {az: 0, el: 0, dist: 0, fov: 0, roll: 0, target: [0, 0, 0]};
let camQuiet = 0, camTelling = false;
function camChanged(origem){
  if (!camQuiet){ if (origem === 'set') pedeDecisao(); else mkMexe(origem === 'anim' ? 0 : MK_PARADO); }   // números (rodada 9): parou × anda
  if (camQuiet || camTelling || !camListeners.length) return;
  camTelling = true;
  for (let i = 0; i < camListeners.length; i++){
    camEvt.az = cam.az; camEvt.el = cam.el; camEvt.dist = cam.dist; camEvt.fov = cam.fov; camEvt.roll = cam.roll; cam.target.toArray(camEvt.target);
    try { camListeners[i](camEvt, origem); } catch (e) { /* um ouvinte com erro não derruba a câmera */ }
  }
  camTelling = false;
}
APP.onCamera = fn => {
  if (typeof fn !== 'function') return () => {};
  camListeners.push(fn);
  return () => { const i = camListeners.indexOf(fn); if (i >= 0) camListeners.splice(i, 1); };
};

/* transição de câmera (EVAPP.setCamera(c, {animate: ms})): interpola ângulos (azimute pelo caminho curto), lente,
   TAMANHO aparente (a distância sai dele e do fov, para o modelo não "respirar" no caminho), o pivô e o
   deslocamento do alvo na tela — a coluna desliza em linha reta de onde está para onde vai ficar. */
let camAnim = null;
const voltaAz = d => ((d % 360) + 540) % 360 - 180;
const camPose = () => ({az: cam.az, el: cam.el, roll: cam.roll, fov: cam.fov, dist: cam.dist, size: cam.dist * Math.tan(cam.fov * DEG / 2),
  y: piv.y, d: piv.d, h: piv.h, f: piv.f, target: cam.target.toArray()});
function camRestore(p){
  cam.az = p.az; cam.el = p.el; cam.roll = p.roll; cam.fov = p.fov; cam.dist = p.dist; cam.target.set(p.target[0], p.target[1], p.target[2]);
  piv.y = p.y; piv.d = p.d; piv.h = p.h; piv.f = p.f;
}
function stopCamAnim(){ if (camAnim){ camAnim = null; invalidate(); } }       // parou no meio: o quadro seguinte vê (números)
function stepCamAnim(t){
  const A = camAnim, a = A.a, b = A.b, k = EV.clamp((t - A.t0) / A.ms, 0, 1);
  if (k >= 1){ camAnim = null; camRestore(b); applyCam(); invalidate(); camChanged('anim'); if (A.done) A.done(); return; }
  const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2;
  cam.az = a.az + A.daz * e; cam.el = EV.lerp(a.el, b.el, e); cam.roll = EV.lerp(a.roll, b.roll, e); cam.fov = EV.lerp(a.fov, b.fov, e);
  cam.dist = a.size * Math.pow(b.size / a.size, e) / Math.tan(cam.fov * DEG / 2);
  piv.y = EV.lerp(a.y, b.y, e); piv.d = EV.lerp(a.d, b.d, e); piv.h = EV.lerp(a.h, b.h, e); piv.f = EV.lerp(a.f, b.f, e);
  pivTarget(piv, cam.az, cam.el, cam.roll, cam.target);
  applyCam(); invalidate(); camChanged('anim');
}
/* EVAPP.setCamera(c[, {animate: ms | true}]): c = nome de vista ou {az, el, dist, target, fov, roll} (parcial). */
APP.setCamera = (c, opts) => {
  const nomeada = typeof c === 'string';
  c = camFrom(c);
  let ms = opts && opts.animate ? (opts.animate === true ? 650 : Number(opts.animate) || 0) : 0;
  if (camQuiet) ms = 0;                                             // dentro de shot(): sempre imediato
  stopCamAnim();
  if (ms > 0){
    const a = camPose();
    setCamNow(c, nomeada);                                          // resolve o destino…
    const b = camPose();
    camRestore(a); applyCam();                                      // …e volta ao ponto de partida
    camAnim = {a, b, daz: voltaAz(b.az - a.az), t0: now(), ms, done: opts && typeof opts.done === 'function' ? opts.done : null};
    invalidate(); return;
  }
  setCamNow(c, nomeada); camChanged('set');
};
/* EVAPP.orbit(daz, del): gira em torno do eixo do corpo (graus; daz > 0 leva a câmera para a direita do corpo).
   EVAPP.zoom(k): multiplica a distância (k < 1 aproxima), dentro dos limites do arraste. */
APP.orbit = (daz, del) => { stopCamAnim(); orbitBy(Number(daz) || 0, Number(del) || 0, 0.6); camChanged('orbit'); };
APP.zoom = k => { stopCamAnim(); cam.dist = EV.clamp(cam.dist * (Number(k) > 0 ? Number(k) : 1), D_MIN, D_MAX); applyCam(); invalidate(); camChanged('zoom'); };
/* EVAPP.getCamera(): cópia da câmera. O campo `target` é VIVO: enquanto ninguém o sobrescrever, ele acompanha os
   ângulos do próprio objeto — quem faz `c = getCamera(); c.az += 6; setCamera(c)` (as setas do teclado) gira em
   torno do eixo do corpo, como o arraste, e não em torno do alvo. Lido sem mexer nos ângulos, é o alvo atual. */
APP.getCamera = () => {
  const o = {az: cam.az, el: cam.el, dist: cam.dist, fov: cam.fov, roll: cam.roll};
  const p = {y: piv.y, d: piv.d, h: piv.h, f: piv.f};
  let az = cam.az, el = cam.el, roll = cam.roll, val = cam.target.toArray();
  Object.defineProperty(o, 'target', {enumerable: true, configurable: true,
    get(){
      const r = o.roll || 0;
      if (o.az !== az || o.el !== el || r !== roll){
        if (isFinite(o.az) && isFinite(o.el) && isFinite(r)) val = pivTarget(p, o.az, o.el, r, [0, 0, 0]);
        az = o.az; el = o.el; roll = r;
      }
      return val;
    },
    set(v){ Object.defineProperty(o, 'target', {value: v, writable: true, enumerable: true, configurable: true}); }});
  return o;
};

/* ---------------------------------------------------------- tamanho da tela
   viewW × viewH: tamanho lógico da imagem (pixels de CSS); pixelRatio: densidade do buffer em uso.
   Densidade em dois tempos (o desenho é sob demanda): PARADO, o quadro sai na densidade cheia — até 2,5× e até
   PX_MAX pixels de buffer —, para contornos, fibras e números ficarem tão nítidos quanto o texto da página num
   celular de DPR 3; EM MOVIMENTO (quadros seguidos: arraste, transição, respiração) cai para a econômica (1,5× em
   celular e tablet, 2× no computador) e volta à cheia ~170 ms depois do último quadro. A troca redimensiona o
   buffer e desenha no mesmo quadro, então não pisca. */
let pixelRatio = 1, prFull = 1, prMove = 1, viewW = 876, viewH = 1200, lastDrawT = -1e9, settleId = 0;
const PX_MAX = APP.quality < 1 ? 3.2e6 : 4.6e6, _sz = new T.Vector2();
/* espessura do traço de contorno dos materiais (EV.mats.look.px), proporcional à altura do canvas em pixels reais:
   1,3 px na prancha de 1200 px de altura; nunca abaixo de 0,9 px, para não sumir em telas pequenas */
function setLine(hpx){ if (EV.mats && EV.mats.look && EV.mats.look.px) EV.mats.look.px.value = Math.max(0.9, 1.3 * hpx / 1200); }
function setDensity(pr){ if (pr === pixelRatio) return; pixelRatio = pr; renderer.setPixelRatio(pr); setLine(viewH * pr); }
function fit(){
  const w = Math.max(2, canvas.clientWidth || 876), h = Math.max(2, canvas.clientHeight || Math.round(w * 1200 / 876));
  const dpr = window.devicePixelRatio || 1;
  const emMov = pixelRatio < prFull;                                // estava na densidade econômica: continua nela até assentar
  prFull = Math.min(dpr, 2.5, Math.max(1, Math.sqrt(PX_MAX / (w * h))));
  prMove = Math.min(prFull, APP.quality < 1 ? 1.5 : 2);
  viewW = w; viewH = h;
  setDensity(emMov ? prMove : prFull);
  if (pixelRatio < prFull && !settleId) settleId = setTimeout(settle, 170);
  renderer.getSize(_sz); if (_sz.x !== w || _sz.y !== h) renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix(); setLine(h * pixelRatio); fitMarkerDepth(); faceMarkers(); pedeDecisao(); invalidate();
}

/* -------------------------------------------------------------------- estado
   Desenho sob demanda: invalidate() pede UM quadro; sem mudança não há laço rodando. */
let dirty = true, rafId = 0, inFrame = false, lastAskT = -1e9;
function invalidate(){
  if (!dirty){ dirty = true; lastAskT = now(); }                     // hora do primeiro pedido depois do último desenho
  if (!rafId && !inFrame) rafId = requestAnimationFrame(frame);
}
APP.invalidate = invalidate;
const order = [];                                           // nomes das peças, na ordem de construção
const updErr = {};
/* estado DESENHADO (EVAPP.stateEff). Na respiração alta os ombros sobem a cada inspiração: elev += 0,45 × breath ×
   altaK (sem passar de 1; altaK = quanto da regra vale agora, 0..1, com rampa na troca de modo). Sem a regra (respiração
   baixa ou parada) as peças recebem o próprio EVAPP.state, como sempre; stEff é só o espelho dele. */
const ALTA_ELEV = 0.45, stEff = {elev: 0, retr: 0, rot: 0, breath: 0};
let altaK = 0, shotAlta = -1;                                // shotAlta ≥ 0: dentro de shot(), vale o pedido da foto
/* rampa de parada (ver setBreathing): desligar com a respiração andando leva o breath até 0 em PARA_RAMP ms */
let parando = false, paraB0 = 0, paraT0 = 0;
/* EVAPP.onState(fn): avisa quem lê o estado desenhado quando o PRÓPRIO app o muda (respiração andando, rampa de parada) */
const stateFns = new Set();
function avisaEstado(origem){
  if (!stateFns.size) return;
  const st = effState();
  for (const f of Array.from(stateFns)){ try { f(st, origem); } catch (e) { /* quem ouve não derruba o quadro */ } }
}
function effState(){
  const st = APP.state, k = shotAlta >= 0 ? shotAlta : altaK;
  for (const c in stEff) if (!(c in st)) delete stEff[c];
  for (const c in st) stEff[c] = st[c];
  if (!(k > 0)) return st;
  const e = Number(st.elev) || 0, b = Number(st.breath) || 0;
  stEff.elev = e + Math.max(0, Math.min(ALTA_ELEV * k * b, 1 - e));    // soma, mas não passa de 1 (e nunca abaixa a escolhida)
  return stEff;
}
/* camadas: peça com `inst.layer` só aparece com a camada ligada (EVAPP.setLayer). visReq guarda o que setVisible
   pediu para cada peça (sem contar a camada); a visibilidade final é as duas coisas juntas. */
const layerOn = {}, visReq = {}, partLayer = {};
let layersView = Object.freeze({});
const layerOff = n => partLayer[n] !== undefined && !layerOn[partLayer[n]];
function refreshVisible(n){ const p = APP.parts[n]; if (p && p.group) p.group.visible = visReq[n] !== false && !layerOff(n); }
function publishLayers(){ const o = {}; for (const n of order) if (partLayer[n] !== undefined) o[partLayer[n]] = !!layerOn[partLayer[n]]; layersView = Object.freeze(o); }
function applyState(semTinta){                                        // semTinta: passo animado de fora do desenho (C7-13)
  const st = effState();
  for (const n of order){
    const p = APP.parts[n];
    if (p && p.update && !layerOff(n)){ try { p.update(st); } catch (e) { if (!updErr[n]){ updErr[n] = 1; APP.errors.push(n + ' (update): ' + (e && e.message || e)); } } }
  }
  if (tintOn && !semTinta) applyTint();
  placeMarkers();
}
/* setState(parcial, {animado: true}) (rodada 8, C7-13): passo de uma transição ANIMADA de estado (a interface chama a
   cada quadro, ex. o deslize de um atalho) — no desenho desses quadros a tinta segue o alvo com o fade no tempo, como
   na respiração (ver tintVivo). Sem a opção: o alvo direto, como sempre (e um fade que ainda esteja andando para). */
APP.setState = (parcial, opts) => {
  if (parando && parcial && 'breath' in parcial){ parando = false; altaK = 0; }   // breath pedido à mão vence a rampa de parada
  animPed = !!(opts && opts.animado);
  const escolha = !!parcial && Object.keys(parcial).some(k => k !== 'breath' && APP.state[k] !== parcial[k]);   // o estado ESCOLHIDO mudou
  /* passo animado: a tinta fica com o que está na tela até o quadro, que a escreve já com o fade (fadeQuadro) */
  Object.assign(APP.state, parcial || {}); applyState(animPed && built && tintOn); invalidate();
  if (animPed) mkMexe(MK_ANIM); else if (escolha) pedeDecisao();     // números (rodada 9): o atalho anda × decisão
};
APP.onState = fn => { if (typeof fn !== 'function') return () => {}; stateFns.add(fn); return () => { stateFns.delete(fn); }; };
APP.setVisible = o => {
  o = o || {};
  for (const n of order){ const p = APP.parts[n]; if (p && p.group){ visReq[n] = (!o.only || o.only.indexOf(n) >= 0) && !(o.hide && o.hide.indexOf(n) >= 0); refreshVisible(n); } }
  placeMarkers(); pedeDecisao(); invalidate();
};
/* EVAPP.setLayer(nome, on): liga/desliga a camada. Ao ligar, a peça recebe o estado da hora (não era atualizada
   escondida) e a tinta é reescrita nela, antes do quadro em que aparece. */
APP.setLayer = (nome, on) => {
  nome = String(nome); on = !!on;
  const era = !!layerOn[nome]; layerOn[nome] = on;
  for (const n of order) if (partLayer[n] === nome) refreshVisible(n);
  publishLayers();
  if (on !== era){ applyState(); if (!tintOn) applyTint(); }
  else placeMarkers();
  pedeDecisao(); invalidate();
};
Object.defineProperty(APP, 'layers', {get: () => layersView, enumerable: true});
Object.defineProperty(APP, 'stateEff', {get: () => { effState(); return stEff; }, enumerable: true});

/* tinge os músculos pelo alongamento das fibras (strain): carmim = encurtado, azul = alongado.
   Materiais de EV.mats (têm userData.evTint) trocam de COR no shader conservando o claro-escuro (as fibras, as
   sombras e o contorno continuam por baixo; a faixa de tendão, creme, fica sem tinta). Outros materiais: emissive
   na cor da tinta + cor de base esmaecida.
   A rampa nunca passa pelo roxo. Há duas coisas separadas: a QUANTIDADE de tinta e o TOM, que vai de um matiz claro
   (3%) ao profundo (20% ou mais). Encurtando: laranja → vermelho-tomate → carmim. Alongando: o laranja primeiro perde
   a cor (cinza frio) e só então entra o azul, de azul-acinzentado a azul forte; laranja e azul nunca se misturam direto
   (daria vinho).
   A QUANTIDADE segue a legenda da página (rodada 5): o disco do número só ganha cor quando a leitura arredondada chega
   a 3% (Math.round(|s|·100) ≥ 3, isto é, |s| ≥ 2,5%) — e o músculo também não recebe NADA de tinta abaixo disso
   (a respiração sozinha não tinge). A partir de 2,5% ela entra numa rampa suave (smoothstep) curta: metade a 2,55%
   e toda (0,97) a 2,6% (rodada 7, C6-06: antes ia até 2,7%, e um músculo parado em 2,65–2,69%
   pulsava de leve a cada respiração com o disco parado em "3%"). O cinza frio do alongamento vem logo atrás: sai
   de 2,52% a ~2,61%. Acima de 2,6% (encurtando) / ~2,61% (alongando) a cor é a mesma de antes.
   FADE NO TEMPO (rodada 7, C6-04): como a rampa é curta, na respiração o músculo cruza 2,5% → 2,6% em 1 a 3 quadros
   (um estalo). Então, no desenho ao vivo enquanto o próprio app anda o estado (respiração, rampa de parada e os poucos
   quadros de assentar logo depois), a quantidade que a lâmina MOSTRA segue o alvo da rampa com uma exponencial no
   tempo (TINT_FADE = 60 ms: ~95% do caminho em ~180 ms), e no alongamento o cinza frio acompanha a quantidade
   mostrada (laranja → cinza → azul também no tempo, nunca laranja com azul). O limiar e a regra não mudam: a lâmina
   chega ao que o disco diz. (Rodada 8, C7-13) O mesmo vale nos quadros de uma transição animada de estado que a
   interface anda (setState com {animado: true}: o deslize de um atalho cruzava 2,5% num quadro só). Fora disso —
   shot(), setState() sem respiração nem animação, atalhos já parados, testes e EVAPP.tintFor chamado de fora do
   desenho — o valor é o alvo direto (ver tintVivo). */
let tintOn = false;
const _lin = h => { const c = new T.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; };
const TINT_R0 = _lin(TINT_HEX.shortSoft), TINT_R1 = _lin(TINT_HEX.short), TINT_B0 = _lin(TINT_HEX.longSoft), TINT_B1 = _lin(TINT_HEX.long);
const TINT_N = _lin('#86a3a6');                                                            // cinza frio da passagem laranja → azul
const TINT_MAX = 0.97, TINT_S1 = 0.03, TINT_S2 = 0.20;                                    // tom: claro (3%) → profundo (20%)
const TINT_Q0 = 0.025, TINT_Q1 = 0.026;                    // quantidade: 0 até o limiar da legenda (2,5% = "3%" arredondado), toda a 2,6%: o que a legenda chama de "3%" aparece pintado, sem pulsar entre 2,6% e 3,5%
const TINT_N0 = TINT_Q0 + 0.2 * (TINT_Q1 - TINT_Q0), TINT_N1 = TINT_Q1 + 0.14 * (TINT_Q1 - TINT_Q0);   // cinza frio: logo atrás da quantidade (2,52% → 2,614%)
const _tint = [0, 0, 0, 0], _c0 = new T.Color();
/* strain s (−1..1) → [r, g, b lineares, quantidade 0..1]. Devolve sempre o MESMO array (sem alocar).
   `cinza` (opcional, só para o fade no tempo): o quanto de cinza frio usar no alongamento, no lugar do que o strain dá. */
function tintFor(s, cinza){
  const a = Math.abs(s), deep = EV.smoothstep(TINT_S1, TINT_S2, a), lo = s < 0 ? TINT_R0 : TINT_B0, hi = s < 0 ? TINT_R1 : TINT_B1;
  const n = s < 0 ? 0 : cinza !== undefined ? cinza : 1 - EV.smoothstep(TINT_N0, TINT_N1, a);   // quanto de cinza frio (só no alongamento)
  for (let i = 0; i < 3; i++){ const c = lo[i] + (hi[i] - lo[i]) * deep; _tint[i] = c + (TINT_N[i] - c) * n; }
  _tint[3] = Math.round(a * 100) < 3 ? 0 : TINT_MAX * EV.smoothstep(TINT_Q0, TINT_Q1, a);   // a MESMA conta do disco da legenda
  return _tint;
}
/* ---- fade no tempo da quantidade (ver o comentário acima). Cada músculo tem a sua memória {k mostrado, quadro}:
   as peças de material único pela peça (applyTint, chave = nome); as que pintam por lâmina (romboides, trapézio)
   chamam EVAPP.tintFor no onBeforeRender das suas malhas, e o app embrulha esses onBeforeRender (fadeEmbrulha) para
   saber de quem é a chamada: chave = peça + ordem da chamada dentro daquele onBeforeRender (uma por lâmina/parte,
   sempre na mesma ordem). Memória que não foi usada no quadro de desenho anterior recomeça no alvo (nada de fade a
   partir de um valor velho: ligar a Cor, ligar a camada ou começar a respirar não animam). */
const TINT_FADE = 60;                                      // ms: constante de tempo da exponencial (~95% em 180 ms)
const fadeMem = new Map(), fadeEmb = new WeakSet();
let fadeVivo = false, fadeSeq = 0, fadeT = 0, fadeDt = 16, fadeFalta = false, fadeAndando = false, fadeCtx = null, fadeIdx = 0;
let animPed = false;                                       // houve setState(…, {animado: true}) desde o último quadro (C7-13)
/* cinza frio da rampa parada para uma quantidade k: k corresponde à posição x = smoothstep⁻¹(k / 0,97) na rampa da
   quantidade (de 2,5% a 2,6%), e o cinza dessa mesma posição é o que a tintFor daria ali (a mesma passagem
   laranja → cinza → azul, agora percorrida no tempo) */
function cinzaDe(k){
  const q = EV.clamp(k / TINT_MAX, 0, 1), x = 0.5 - Math.sin(Math.asin(1 - 2 * q) / 3);
  return 1 - EV.smoothstep(TINT_N0, TINT_N1, TINT_Q0 + (TINT_Q1 - TINT_Q0) * x);
}
/* a tinta que a lâmina MOSTRA neste quadro: fora do desenho ao vivo (ou sem chave) é o alvo direto da tintFor */
function tintVivo(s, chave){
  const c = tintFor(s);
  if (!fadeVivo || chave === null) return c;
  const alvo = c[3]; let m = fadeMem.get(chave);
  if (!m) fadeMem.set(chave, m = {k: alvo, seq: fadeSeq});
  else if (m.seq !== fadeSeq){                                        // a 1ª chamada do quadro anda o fade; as outras repetem
    m.k = m.seq === fadeSeq - 1 ? alvo + (m.k - alvo) * Math.exp(-fadeDt / TINT_FADE) : alvo;
    if (Math.abs(m.k - alvo) < 0.004) m.k = alvo;
    m.seq = fadeSeq;
  }
  if (m.k === alvo) return c;
  fadeFalta = true;
  /* alongamento: o cinza segue a quantidade mostrada (o do strain + o quanto a quantidade mostrada ainda está longe do
     alvo, na conta da rampa parada): igual ao do strain quando o fade chega, todo cinza perto de k = 0 */
  if (s > 0) tintFor(s, EV.clamp(1 - EV.smoothstep(TINT_N0, TINT_N1, s) + cinzaDe(m.k) - cinzaDe(alvo), 0, 1));
  c[3] = m.k; return c;
}
/* embrulha o onBeforeRender das malhas das peças que pintam (uma vez por função; refeito se a peça trocar a função) */
function fadeEmbrulha(){
  for (const n of order){
    const p = APP.parts[n]; if (!p || !p.tint || !p.group) continue;
    p.group.traverse(o => {
      const f = o.onBeforeRender;
      if (typeof f !== 'function' || f === T.Object3D.prototype.onBeforeRender || fadeEmb.has(f)) return;
      const g = function(){ const c0 = fadeCtx, i0 = fadeIdx; fadeCtx = n; fadeIdx = 0; try { return f.apply(this, arguments); } finally { fadeCtx = c0; fadeIdx = i0; } };
      fadeEmb.add(g); o.onBeforeRender = g;
    });
  }
}
/* começo de um quadro do laço: `anda` = o app mexe no estado neste quadro (respiração ou rampa de parada); `animado` =
   a interface mexeu nele por um passo de transição animada (setState com {animado: true}, rodada 8). Depois de parar,
   o fade ainda assenta por alguns quadros (fadeAndando) — só então o laço sob demanda para. */
function fadeQuadro(t, anda, animado){
  fadeVivo = anda || animado || fadeAndando;
  if (!fadeVivo){ fadeSeq++; return; }                                // quadro sem fade: a memória de antes fica velha (recomeça no alvo)
  fadeDt = EV.clamp(t - fadeT, 0, 100); fadeT = t; fadeSeq++; fadeFalta = false;
  fadeEmbrulha();
  if (!anda && tintOn){ applyTint(); dirty = true; }                   // passo animado ou só assentando: reescreve a tinta (com o fade) e desenha
}
function fadeFim(){ if (fadeVivo) fadeAndando = fadeFalta && tintOn; fadeVivo = false; }
function applyTint(){
  const st = effState();                                              // o estado desenhado (respiração alta: com os ombros)
  if (!fadeVivo && !breathing && !parando && !animPed) fadeAndando = false;   // mudança de fora sem respiração nem animação (setState, shot, Cor): alvo direto
  for (const n of order){
    const p = APP.parts[n]; if (!p || !p.tint) continue;
    let s = 0; if (tintOn && p.strain){ try { s = p.strain(st) || 0; } catch (e) { s = 0; } }
    const c = tintOn ? tintVivo(isFinite(s) ? s : 0, n) : tintFor(0), k = c[3];
    for (const m of p.tint){
      if (!m) continue;
      const u = m.userData && m.userData.evTint;
      if (u && u.value && u.value.isVector4){ u.value.set(c[0], c[1], c[2], k); continue; }
      if (!m.color) continue;
      const ud = m.userData || (m.userData = {});
      if (!ud.evBase) ud.evBase = {color: m.color.clone(), emissive: m.emissive ? m.emissive.clone() : null};
      m.color.copy(ud.evBase.color).multiplyScalar(1 - 0.7 * k);
      if (m.emissive) m.emissive.copy(ud.evBase.emissive).lerp(_c0.setRGB(c[0] * 0.7, c[1] * 0.7, c[2] * 0.7), k);
    }
  }
}
/* a chave Cor: o estado fica publicado em EVAPP.tintOn (só leitura) e cada peça que tiver setTint(on) é avisada —
   uma peça que pinta por conta própria (os romboides, uma tinta por lâmina) não precisa adivinhar pela tinta escrita */
APP.setTint = on => {
  tintOn = !!on;
  for (const n of order){ const p = APP.parts[n]; if (p && typeof p.setTint === 'function'){ try { p.setTint(tintOn); } catch (e) { /* a peça continua com a tinta escrita */ } } }
  applyTint(); invalidate();
};
Object.defineProperty(APP, 'tintOn', {get: () => tintOn, enumerable: true});
/* extra: a rampa, para testes e legendas (de fora do desenho: o alvo direto). Chamada pelas peças no onBeforeRender
   de uma malha durante o desenho ao vivo da respiração, devolve a tinta com o fade no tempo (ver tintVivo). */
APP.tintFor = s => tintVivo(Number(s) || 0, fadeCtx === null ? null : fadeCtx + '#' + (fadeIdx++)).slice();

/* ------------------------------------------------------- marcadores numerados
   Como na prancha: disco cinza-azulado escuro um pouco translúcido (o músculo aparece através dele), de borda
   macia, com o algarismo branco e leve. O sprite mede 1,5 cm (o disco ocupa 96% dele: ~2,6% da largura da prancha
   na vista ref) enquanto ninguém chamar EVAPP.setMarkerSize. A textura tem 256 px com mipmaps.
   TAMANHO NA TELA — EVAPP.setMarkerSize({frac, minPx[, maxPx]}): o DISCO passa a medir max(minPx, frac × largura do
   canvas) pixels de CSS, seja qual for a distância da câmera (refeito a cada mudança de câmera, de estado e de
   tamanho; shot() usa a largura pedida). setMarkerSize(null) volta aos 1,5 cm. EVAPP.markerSizeManaged = true
   avisa a interface de que este app sabe fazer isso (ela não precisa mexer em sprite.scale).
   SOME O QUE NÃO SE VÊ (números 1–4, os das peças comuns) — o número se apaga, com passagem suave, quando o ponto do
   músculo que ele marca não está à vista: (1) de costas: a normal para fora do tronco naquele ponto aponta para longe
   da câmera; (2) encoberto: uma passada extra e pequena grava a profundidade da cena (sem o corpo translúcido) numa
   textura, e o próprio sprite a consulta em 9 pontos em volta do seu centro — o que estiver mais de MK_GAP cm à frente
   da âncora encobre (se for músculo com número, só a partir de MK_GAPM cm: a textura diz de quem é a superfície, e de
   perfil a pele do próprio músculo já fica centímetros à frente da âncora); e se ali não houver superfície nenhuma até
   MK_FAR cm atrás dela (a âncora ficou solta sobre o fundo), também não há músculo à vista para marcar. A consulta é
   feita pelo ponto que fica MK_IN cm SOB a âncora, dentro do músculo: de frente dá no mesmo, e de perfil (o 4 visto de
   trás, no flanco) o número continua aceso enquanto houver músculo à vista ali. O teste comum de profundidade do
   sprite continua desligado (o disco afundaria no músculo). sprite.material.opacity continua livre para a interface
   (as duas coisas se multiplicam).
   CAMADA POR CIMA (rodada 4) — uma peça de camada (o trapézio) é uma lâmina fina deitada SOBRE os músculos que têm
   número: ela entra na textura numa terceira passada, com um código próprio no alfa (0,3, 0,4, …; mais 0,01 × o
   `userData.n` de cada malha, até 4, para a decisão saber de que parte é cada pixel); para os números dos OUTROS,
   qualquer coisa da camada além de MK_COVER cm à frente da âncora encobre — com o trapézio opaco por cima, o 1, o 2 e o
   3 se apagam onde ele os cobre. Malha translúcida da camada (setOpacity < 1: "ver o que está embaixo") não entra na
   passada: não encobre nada. Sem camada à mostra a passada não tem a terceira parte e tudo é como antes.
   NÚMEROS DE CAMADA (n ≥ 5; SPEC 12 'markers', rodada 9 — V1 a V6) — não há mais acende/apaga quadro a quadro. Eles
   aparecem por DECISÃO (decide), tomada só num "momento de decisão": a câmera parou depois de girar/arrastar/
   aproximar (MK_PARADO ms sem mudança e sem dedo na tela) ou no fim da transição; o estado ESCOLHIDO mudou (setState
   com elev/retr/rot, sem {animado}; o fim do deslize de um atalho); setLayer, setVisible, setMarkers, setMarkerSize,
   setBreathing, o fim da rampa de parada, a opacidade de uma camada (lida a cada quadro), o tamanho da tela ou dos
   elementos da página sobre o canvas; shot(). A respiração sozinha NUNCA acende nem apaga um deles (o disco só
   acompanha a lâmina: no quadro, o número de camada não passa pelo teste de profundidade do shader nem pelo de costas).
   A decisão avalia o CICLO: respirando (ou parando), o estado escolhido com breath 0 e com breath 1 (com a subida dos
   ombros da alta, se o modo for alta); sem respirar, o estado da hora; em shot(), o da foto. Em cada um ela atualiza
   as peças, refaz a passada e mede cada número de camada: de frente (m.fb ≥ 0,9), ≥ MK_MIN (60%) do disco visível e
   ≥ MK_MIN sobre a PRÓPRIA parte (a malha cujo userData.n = def.parte, ou a ordem do marcador na peça + 1; peça sem
   userData.n: a camada inteira), opacidade do sprite > 0,5, camada não translúcida ("ver embaixo": os números DELA
   saem do desenho, V2) e o disco fora dos elementos da página por cima do canvas (legenda, botões; não em shot).
   Depois, em ordem de numeral, cada um precisa ficar a ≥ MK_SEP (1,4) disco de todo número MENOR que vá aparecer
   naquele estado (o menor ganha; os 1–4 contam quando acesos pela conta do shader). As peças voltam ao estado da hora.
   O número de camada vai até a decisão numa rampa de MK_MS (150 ms); a troca da âncora principal × alternativa (que
   continua dependendo só da câmera) também só acontece na decisão.
   EM MOVIMENTO (V3: arraste, pinça, roda, orbit/zoom, transição de câmera, deslize de atalho com {animado}) qualquer
   número pode apagar mas nenhum acende: o desenho de cada um é um TETO que só desce. Ele parte do que o último quadro
   parado mostrava e, a cada quadro, vira o mínimo dele e de fb × a visibilidade lida da textura (a conta do shader,
   9 amostras) — o shader não testa a profundidade nesses quadros: a conta já está no fade —; se a âncora pedida pela
   câmera mudou, desce a 0 em MK_MS. No fim vem a decisão nova e o teto sobe em MK_MS. Parado, o teto é 1, o shader
   testa e os 1–4 são exatamente como antes.
   COM CAMADA NO DESENHO a decisão também segura os 1–4 (m.porta): cada um aparece só se, pela conta do shader, ficar
   aceso (fb × visibilidade ≥ 0,5) em todos os estados avaliados (respirando, também no meio do ciclo, breath 0,5 —
   só para eles) e vai até isso na rampa de MK_MS; aparecendo, o fade é mín(fb, rampa) e o shader NÃO testa a
   profundidade dele (evOwn = 1; visGPU mede sempre com o código de construção, m.ownU): um 1–4 no fio de uma borda
   não pisca com a respiração, e a legenda pode dizer a verdade (C7-15). Na foto (shot) e sem camada nenhuma, os
   1–4 são os de sempre (fade = fb, com o teste), idênticos ao HEAD.
   EVAPP.markersShown() → {n: true|false}: a decisão atual (5+; 1–4: passam o ciclo; sem camada à mostra: a peça à
   mostra). EVAPP.onMarkers(fn) → fn(o mesmo objeto) quando a decisão
   muda; devolve a função que cancela. Vale para qualquer camada nova (V6): prioridade pelo numeral, opacidade por
   camada, sem código novo. */
const markers = new T.Group(); markers.visible = false; scene.add(markers);
const markerList = [];
const MK_CM = 1.5, MK_DISC = 0.96, MK_GAP = 2.2, MK_GAPM = 7, MK_FAR = 6, MK_IN = 0.9, MK_COVER = 0.1;
const MK_MS = 150, MK_MIN = 0.6, MK_SEP = 1.4, MK_FB = 0.9, MK_PARADO = 180, MK_ANIM = 120;
let mkSize = null;                                                    // null = 1,5 cm · {frac, minPx, maxPx} = pixels na tela
let MK_ZC = -2.1; try { MK_ZC = EV.mats.look.cage.value.z; } catch (e) { /* fica o padrão */ }   // z do eixo do tronco
/* material da passada: profundidade LINEAR (0..1 = 0..far da câmera) nos canais RGB e, no alfa, de quem é a
   superfície: 0 = músculo que tem número, 1 = osso e o resto (e o fundo), 0,3…0,74 = camada (+ a parte) */
const mkFar = {value: 900};
const mkDepthMatOf = tag => new T.ShaderMaterial({side: T.DoubleSide, uniforms: {evFar: mkFar},
  vertexShader: 'varying float vEvZ;\nvoid main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vEvZ = -mv.z; gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform float evFar;\nvarying float vEvZ;\nvoid main(){ vec3 e = fract(clamp(vEvZ / evFar, 0.0, 0.99999) * vec3(1.0, 255.0, 65025.0)); e.xy -= e.yz / 255.0; gl_FragColor = vec4(e, ' + tag + '); }'});
const mkDepthMat = mkDepthMatOf('1.0'), mkDepthMatM = mkDepthMatOf('0.0');
const mkRT = new T.WebGLRenderTarget(8, 8, {minFilter: T.NearestFilter, magFilter: T.NearestFilter, format: T.RGBAFormat, depthBuffer: true, stencilBuffer: false});
mkRT.texture.generateMipmaps = false;
const mkU = {evDepth: {value: mkRT.texture}, evDP: {value: new T.Vector4(MK_GAPM, 900, MK_GAP, 0)}, evView: {value: camera.matrixWorldInverse}};   // evDP: folga à frente sobre músculo, longe, folga à frente sobre o resto (cm), folga atrás (0 = desligado)
mkU.evCov = {value: MK_COVER};                                        // folga à frente sobre uma camada por cima (números dos outros)
const mkGroups = [], mkKind = [], mkVis = [];                         // grupos das peças · 0 = translúcida (o corpo: não encobre nada), 1 = osso e o resto, 2 = músculo com número, 3 = camada (por cima)
const mkCode = [], mkCoverMats = {};                                  // código de cada camada no alfa da textura (0,3, 0,4, … 0,7) e os materiais da passada
const mkCoverMat = c => { const k = c.toFixed(2); return mkCoverMats[k] || (mkCoverMats[k] = mkDepthMatOf(k)); };
const _hid = [], _troca = [];                                         // malhas translúcidas escondidas / materiais trocados durante a passada de uma camada
const _mv = new T.Vector3(), _mf = new T.Vector3(), _cc = new T.Color();
function fitMarkerDepth(){
  const w = APP.quality < 1 ? 256 : 384, h = Math.max(8, Math.round(w * viewH / Math.max(1, viewW)));
  if (mkRT.width !== w || mkRT.height !== h) mkRT.setSize(w, h);
}
function markerSprite(n){
  const S = 256, R = S * MK_DISC / 2, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
  const g = x.createRadialGradient(S / 2, S / 2, R - 9, S / 2, S / 2, R + 4);          // borda esfumada
  g.addColorStop(0, 'rgba(66,80,88,.84)'); g.addColorStop(1, 'rgba(66,80,88,0)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.fillStyle = 'rgba(255,255,255,.95)'; x.font = '400 150px "Helvetica Neue", Helvetica, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const tx = String(n), mt = x.measureText(tx);
  /* centra pelo desenho real do número (não pela caixa da fonte) */
  const asc = mt.actualBoundingBoxAscent || 108, desc = mt.actualBoundingBoxDescent || 0;
  const esq = mt.actualBoundingBoxLeft || 0, dir = mt.actualBoundingBoxRight || mt.width;
  x.fillText(tx, S / 2 + (esq - dir) / 2, S / 2 + (asc - desc) / 2);
  const map = new T.CanvasTexture(cv); map.encoding = T.sRGBEncoding; map.anisotropy = 4;
  const mat = new T.SpriteMaterial({map, depthTest: false, depthWrite: false, transparent: true, toneMapped: false});
  const fade = mat.userData.evFade = {value: 1}, pt = mat.userData.evPt = {value: new T.Vector3()};
  const own = mat.userData.evOwn = {value: -1};                        // código da camada dona deste número (−1 = não é de camada)
  mat.onBeforeCompile = sh => {
    const V0 = 'vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );', V1 = 'vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;';
    const F0 = 'outgoingLight = diffuseColor.rgb;';
    if (sh.vertexShader.indexOf(V0) < 0 || sh.vertexShader.indexOf(V1) < 0 || sh.fragmentShader.indexOf(F0) < 0){ mat.userData.evPlain = true; return; }
    sh.uniforms.evDepth = mkU.evDepth; sh.uniforms.evDP = mkU.evDP; sh.uniforms.evFade = fade; sh.uniforms.evPt = pt; sh.uniforms.evView = mkU.evView;
    sh.uniforms.evCov = mkU.evCov; sh.uniforms.evOwn = own;
    /* vEvM = (uv na tela do ponto SOB a âncora — evPt, MK_IN cm para dentro do músculo —, profundidade da âncora em
       cm); vEvR = passo das amostras (um quarto do raio do disco). As 9 amostras pesam 4 (centro), 2 (lados) e 1
       (cantos): manda o que está sob o centro. Olhar pelo ponto de dentro não muda nada de frente (ele fica atrás
       da âncora, no mesmo pixel) e resolve o perfil: a âncora flutua uns milímetros fora da silhueta do seu músculo
       (o 4 visto de trás, no flanco) e o raio por ela não acharia superfície nenhuma. (evView = a matriz de vista
       da câmera: o three.js não entrega `viewMatrix` aos sprites.) evOwn ≥ 0 (número de camada; 1–4 que passou o
       ciclo com camada no desenho): sem teste — quem decide é a DECISÃO (rodada 9). */
    sh.vertexShader = 'uniform vec3 evPt;\nuniform mat4 evView;\nvarying vec3 vEvM;\nvarying vec2 vEvR;\n' + sh.vertexShader
      .replace(V0, V0 + '\n\tvec4 evCl = projectionMatrix * mvPosition;\n\tvec4 evC2 = projectionMatrix * evView * vec4(evPt, 1.0);\n\tvEvM = vec3(evC2.xy / evC2.w * 0.5 + 0.5, -mvPosition.z);')
      .replace(V1, V1 + '\n\tvEvR = 0.06 * scale * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) / evCl.w;');
    sh.fragmentShader = 'uniform sampler2D evDepth;\nuniform vec4 evDP;\nuniform float evFade;\nuniform float evCov;\nuniform float evOwn;\nvarying vec3 vEvM;\nvarying vec2 vEvR;\n' + sh.fragmentShader
      .replace(F0, [
        'float evVis = 1.0;',
        'if (evDP.w > 0.5 && evOwn < 0.0) {',
        '  float evS = 0.0;',
        '  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {',
        '    vec4 evT = texture2D(evDepth, vEvM.xy + vec2(float(i), float(j)) * vEvR);',
        '    float evD = dot(evT.rgb, vec3(1.0, 1.0 / 255.0, 1.0 / 65025.0)) * evDP.y;',
        '    float evG = mix(evDP.x, evDP.z, evT.a);',                                     // 0 = músculo com número, 1 = o resto
        '    if (evT.a > 0.25 && evT.a < 0.75) evG = evCov;',                              // camada por cima
        '    evS += step(vEvM.z - evG, evD) * step(evD, vEvM.z + evDP.w) * (2.0 - abs(float(i))) * (2.0 - abs(float(j)));',
        '  }',
        '  evVis = smoothstep(0.30, 0.70, evS / 16.0);',
        '}',
        'diffuseColor.a *= evVis * evFade;',
        F0].join('\n\t'));
  };
  mat.customProgramCacheKey = () => 'evmarker';
  const sp = new T.Sprite(mat);
  sp.map = map;
  sp.scale.set(MK_CM, MK_CM, 1); sp.renderOrder = 999;
  return sp;
}
/* posição (depende do estado) e normal para fora de cada âncora. A normal é a que a peça der (opcional:
   `normal(state) -> Vector3` ao lado de `pos` na definição do marcador); sem ela, a de um tronco de seção elíptica
   (28 cm de largura por 20 de fundo: as costas são quase planas, a normal dos romboides olha para trás) que vira
   círculo no pescoço (acima de y ≈ 47). `st`: o estado (sem ele, o desenhado). */
function placeMarkers(st){
  st = st || effState();
  for (const m of markerList){
    const g = APP.parts[m.part] && APP.parts[m.part].group;
    m.on = !g || g.visible;
    if (!m.on && !camQuiet) m.visto = false;                          // ao reaparecer, a âncora desta câmera, sem troca
    if (!m.on && layerOff(m.part)){ m.sprite.visible = false; continue; }   // camada desligada: nem calcula
    try {
      const p = m.def.pos(st);
      if (p){
        m.sprite.position.copy(p);
        const nn = typeof m.def.normal === 'function' ? m.def.normal(st) : null;
        if (nn && nn.isVector3 && nn.lengthSq() > 1e-8) m.n.copy(nn);
        else { const a = EV.lerp(14, 10, EV.smoothstep(41, 47, p.y)); m.n.set(p.x / (a * a), 0, (p.z - MK_ZC) / 100); }
        if (m.n.lengthSq() < 1e-12) m.n.set(0, 0, 1);
        m.n.normalize();
        m.pt.value.copy(p).addScaledVector(m.n, -MK_IN);            // o ponto sob a âncora, dentro do músculo
        if (m.def.alt) ancoraAlt(m, st);                              // com alternativa: guarda as duas (faceMarkers escolhe)
      }
    } catch (e) { m.on = false; }
    m.sprite.visible = m.on;
  }
  faceMarkers();
}
/* ÂNCORA ALTERNATIVA (SPEC 12 'markers', rodada 8, regras 1 e 2) — `alt: {pos(state), normal(state), ref?}` na
   definição do marcador: o mesmo número noutro ponto (no trapézio, a âncora da vista De lado; as duas escolhidas por
   medida, não precisam ser espelho). As posições e normais dependem do estado (placeMarkers/ancoraAlt); a ESCOLHA
   depende SÓ DA CÂMERA: cada âncora tem uma normal de referência constante (`ref: {pos, normal}` da peça — no trapézio,
   a do repouso, média num retalho de 2 cm, igual em q1 e q0,6 —; sem `ref`, a da primeira vez que a âncora foi posta) e
   d = s(alternativa) − s(principal), s = cosseno entre a normal de referência e a direção da câmera. A câmera PEDE a
   alternativa com d > MK_ON e a principal com d < MK_OFF (histerese, m.quer); a troca de verdade (m.usaAlt) só
   acontece numa decisão (rodada 9: durante o giro o número que quer trocar apaga, e a decisão o põe no outro ponto).
   shot() escolhe sem memória (d > MK_ON), pela câmera da foto, sem mexer na escolha da tela (m.altFoto guarda a escolha
   da última foto, para testes). Sem `alt`, nada disso roda. */
/* MK_ON/MK_OFF medidos com as âncoras do trapézio (out/trapezius-r8): d fica ≤ 0,26 em ref e ≤ −0,14 De trás, ≥ 0,47
   De lado, e a ≥ 0,07 de MK_ON nas outras vistas da prancha (mesma escolha em q1 e q0,6) */
const MK_ON = 0.40, MK_OFF = 0.32;
/* rampa no tempo: valor linear de v0 até o alvo em MK_MS ms por unidade, a partir de t0 */
const rampa = v => ({v0: v, alvo: v, t0: 0});
const rampaVal = (r, t) => { const s = (t - r.t0) / MK_MS; return r.alvo > r.v0 ? Math.min(r.alvo, r.v0 + s) : Math.max(r.alvo, r.v0 - s); };
function ancoraAlt(m, st){
  const A = m.anc || (m.anc = [0, 1].map(() => ({p: new T.Vector3(), n: new T.Vector3(), pt: new T.Vector3(), rp: null, rn: null})));
  A[0].p.copy(m.sprite.position); A[0].n.copy(m.n); A[0].pt.copy(m.pt.value);
  const d = m.def.alt, q = typeof d.pos === 'function' ? d.pos(st) : null;
  if (!q){ A[1].p.copy(A[0].p); A[1].n.copy(A[0].n); A[1].pt.copy(A[0].pt); }   // sem alternativa neste estado
  else {
    A[1].p.copy(q);
    const nn = typeof d.normal === 'function' ? d.normal(st) : null;
    if (nn && nn.isVector3 && nn.lengthSq() > 1e-8) A[1].n.copy(nn);
    else { const a = EV.lerp(14, 10, EV.smoothstep(41, 47, q.y)); A[1].n.set(q.x / (a * a), 0, (q.z - MK_ZC) / 100); }
    if (A[1].n.lengthSq() < 1e-12) A[1].n.set(0, 0, 1);
    A[1].n.normalize();
    A[1].pt.copy(q).addScaledVector(A[1].n, -MK_IN);
  }
  [m.def.ref, d.ref].forEach((r, i) => {                                // referência da escolha: constante
    const a = A[i]; if (a.rp) return;
    const ok = r && r.pos && r.pos.isVector3 && r.normal && r.normal.isVector3 && r.normal.lengthSq() > 1e-8;
    a.rp = (ok ? r.pos : a.p).clone(); a.rn = (ok ? r.normal : a.n).clone().normalize();
  });
}
const olha = a => { _mv.copy(camera.position).sub(a.rp); return _mv.dot(a.rn) / (_mv.length() || 1); };
function poeAncora(m, alt){
  const a = m.anc[alt ? 1 : 0]; m.sprite.position.copy(a.p); m.n.copy(a.n); m.pt.value.copy(a.pt);
}
/* a escolha desta câmera: põe no sprite a âncora em uso (na tela, m.usaAlt — trocada só em decide; m.quer = o que a
   câmera pede). Número que acaba de aparecer (camada ligada, peça à mostra) começa direto na âncora desta câmera. */
function escolheAncora(m){
  const A = m.anc, d = olha(A[1]) - olha(A[0]);
  m.dAnc = d;
  if (camQuiet){ m.altQ = d > MK_ON; poeAncora(m, m.altQ); return; }         // foto: sem memória
  m.quer = m.usaAlt ? d >= MK_OFF : d > MK_ON;
  if (!m.visto){ m.usaAlt = m.quer; m.visto = true; }
  poeAncora(m, m.usaAlt);
}
/* o que depende da câmera: a âncora, o tamanho na tela (se pedido) e o "de costas" (m.fb) */
function faceMarkers(){
  if (!markerList.length) return;
  camera.getWorldDirection(_mf);
  const px = mkSize ? Math.min(mkSize.maxPx, Math.max(mkSize.minPx, mkSize.frac * viewW)) : 0;
  const cmPorPx = 2 * Math.tan(cam.fov * DEG / 2) / viewH;            // a 1 cm de profundidade
  for (const m of markerList){
    const sp = m.sprite;
    if (m.anc && m.on) escolheAncora(m);                              // com alternativa: a âncora desta câmera
    _mv.copy(sp.position).sub(camera.position);
    if (px > 0){ const s = px / MK_DISC * cmPorPx * Math.max(1, _mv.dot(_mf)); sp.scale.set(s, s, 1); }
    m.face = -_mv.dot(m.n) / (_mv.length() || 1);
    m.fb = EV.smoothstep(-0.14, -0.04, m.face);                       // de perfil (na silhueta) ainda vale; de costas, não
  }
}
const ehCamada = m => partLayer[m.part] !== undefined;
/* o fade de base de cada número fora do movimento: de camada = a rampa da decisão; 1–4 = m.fb (a lógica deles, como
   sempre) e, com alguma camada no desenho (m.porta, posta pela decisão), também a rampa da decisão (rodada 9: com a
   camada por cima, a respiração não acende nem apaga o 1–4 — ele aparece só se passar o ciclo inteiro) */
const baseDe = (m, t) => ehCamada(m) ? rampaVal(m.rDec, t) : m.porta ? Math.min(m.fb, rampaVal(m.rDec, t)) : m.fb;
/* ---- movimento (V3): mkMove enquanto a câmera ou um atalho anda; termina MK_PARADO ms depois do último giro/arraste
   (sem dedo na tela), logo depois da transição, MK_ANIM ms depois do último passo animado de setState. Em movimento o
   desenho de cada número é o TETO dele (o shader não testa a profundidade: o app lê a mesma conta da textura, visGPU,
   e a põe no fade), e o teto só desce: começa no que o último quadro parado mostrava (mkIni: a conta com a câmera e a
   textura daquele quadro, _vAnt) e vira o mínimo de fb × visibilidade a cada quadro. Acende só no fim (decisão). */
let mkMove = false, mkMoveT = 0, mkWait = 0, decPedida = false, mkIni = false;
const _vAnt = {inv: new T.Matrix4(), proj: new T.Matrix4()};           // câmera da última passada da tela
/* teto de cada número: sobe (fora do movimento) em MK_MS até 1 a partir de onde está */
function tetoSobe(m, t){ if (m.teto < 1) m.teto = Math.min(1, m.teto + Math.max(0, t - m.tetoT) / MK_MS); m.tetoT = t; }
function mkMexe(espera){
  if (camQuiet) return;
  const t = now();
  if (!mkMove){ mkMove = true; mkIni = true; for (const m of markerList) tetoSobe(m, t); }
  mkMoveT = t; mkWait = espera; invalidate();
}
function pedeDecisao(){ if (camQuiet) return; decPedida = true; invalidate(); }
/* a cada quadro (fora de shot): o fade de cada número = mín(base, teto); base = m.fb (1–4) ou a rampa da decisão (5+) */
function mkFades(t){
  let anda = false;
  for (const m of markerList){
    const sp = m.sprite;
    const own = sp.material.userData.evOwn;
    if (camQuiet){ m.fade.value = ehCamada(m) ? (m.foto ? 1 : 0) : m.fb; own.value = m.ownU; }   // foto: os 1–4 com o teste de sempre
    else if (!m.on){ m.teto = 1; m.tetoT = t; if (m.rDec.v0 || m.rDec.alvo) m.rDec = rampa(0); m.fade.value = 0; own.value = m.ownU; }
    else {
      if (!mkMove) tetoSobe(m, t);
      const base = baseDe(m, t);
      m.fade.value = Math.min(base, m.teto);
      own.value = m.porta && m.rDec.alvo > 0 ? 1 : m.ownU;           // 1–4 que passaram o ciclo (camada no desenho): sem o teste do shader
      if ((!mkMove && m.teto < 1) || ((ehCamada(m) || m.porta) && rampaVal(m.rDec, t) !== m.rDec.alvo)) anda = true;   // em movimento o teto não sobe: sem quadros à toa
    }
    if (sp.material.userData.evPlain) sp.visible = m.on && m.fade.value > 0.5;   // sem o shader próprio: liga/desliga
  }
  if (anda) invalidate();
}
/* em movimento, depois da passada: o teto só desce — na hora até fb × a visibilidade lida da textura (a conta do
   shader); em MK_MS ms até 0 se o número quer trocar de âncora. O fade é o desenho inteiro (o shader não testa). */
function mkTeto(t){
  camera.getWorldDirection(_mf);
  let anda = false;
  for (const m of markerList){
    if (!m.on){ m.tetoT = t; continue; }
    const cam5 = ehCamada(m), base = baseDe(m, t);
    if (cam5 && base <= 0 && m.rDec.alvo <= 0){ m.tetoT = t; continue; }    // apagado pela decisão: o teto não importa
    let v = 0;
    if (m.teto > 0 && m.fb > 0 && m.sprite.visible) v = m.fb * visGPU(m);
    if (m.anc && m.quer !== m.usaAlt){ v = Math.min(v, Math.max(0, m.teto - Math.max(0, t - m.tetoT) / MK_MS)); if (v > 0) anda = true; }
    m.teto = Math.min(m.teto, v); m.tetoT = t;
    m.fade.value = Math.min(base, m.teto);
  }
  mkU.evDP.value.w = 0;                                               // o desenho deste quadro: o fade já tem a visibilidade
  if (anda) invalidate();
}
const _pj = new T.Vector3(), _v4 = new T.Vector4(), _rb = new Uint8Array(4 * 33 * 33);
let _rbd = new Uint8Array(4 * 48 * 48);
/* centro do disco na tela (m.sx, m.sy, pixels de CSS) e o diâmetro dele (m.dpx) */
function telaDe(m){
  _pj.copy(m.sprite.position).project(camera);
  m.sx = (_pj.x + 1) / 2 * viewW; m.sy = (1 - _pj.y) / 2 * viewH;
  _mv.copy(m.sprite.position).sub(camera.position);
  m.dpx = MK_DISC * m.sprite.scale.y * camera.projectionMatrix.elements[5] / Math.max(1e-3, _mv.dot(_mf)) * viewH / 2;
}
const profDe = (b, q, far) => (b[q] / 255 + b[q + 1] / 65025 + b[q + 2] / 16581375) * far;
/* visibilidade (0..1) do número k pela textura da passada de profundidade: a conta do shader do sprite (9 amostras) */
function visGPU(k, cam){
  const mat = k.sprite.material; if (mat.userData.evPlain) return 1;
  if (!(mkU.evDP.value.w > 0.5)) return 1;                           // sem a passada: o shader não testa nada
  const inv = cam ? cam.inv : camera.matrixWorldInverse, proj = cam ? cam.proj : camera.projectionMatrix;   // cam: a câmera de um quadro anterior (_vAnt)
  const W = mkRT.width, H = mkRT.height, P = proj.elements;
  _v4.set(k.pt.value.x, k.pt.value.y, k.pt.value.z, 1).applyMatrix4(inv).applyMatrix4(proj);
  if (!(_v4.w > 1e-6)) return 0;
  const ux = _v4.x / _v4.w * 0.5 + 0.5, uy = _v4.y / _v4.w * 0.5 + 0.5;
  _pj.copy(k.sprite.position).applyMatrix4(inv); const z = -_pj.z; if (!(z > 1e-6)) return 0;
  const rx = 0.06 * k.sprite.scale.x * P[0] / z, ry = 0.06 * k.sprite.scale.y * P[5] / z;
  const tx = u => Math.min(W - 1, Math.max(0, Math.floor(u * W))), ty = v => Math.min(H - 1, Math.max(0, Math.floor(v * H)));
  const x0 = tx(ux - rx), x1 = tx(ux + rx), y0 = ty(uy - ry), y1 = ty(uy + ry), w = x1 - x0 + 1, h = y1 - y0 + 1;
  if (w > 33 || h > 33) return 1;
  try { renderer.readRenderTargetPixels(mkRT, x0, y0, w, h, _rb); } catch (e) { return 1; }
  const dp = mkU.evDP.value, own = k.ownU, ev = own > 0 ? 1e4 : dp.w;   // a conta de sempre (o uniforme pode estar em "sem teste")
  let S = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++){
    const q = ((ty(uy + j * ry) - y0) * w + (tx(ux + i * rx) - x0)) * 4;
    const dd = profDe(_rb, q, dp.y), a = _rb[q + 3] / 255;
    let g = dp.x + (dp.z - dp.x) * a;
    if (a > 0.25 && a < 0.75) g = Math.abs(a - own) < 0.04 ? dp.x : mkU.evCov.value;
    if (dd >= z - g && dd <= z + ev) S += (2 - Math.abs(i)) * (2 - Math.abs(j));
  }
  return EV.smoothstep(0.3, 0.7, S / 16);
}
/* fração do DISCO do número de camada m (como aparece na tela) [visível, sobre a própria parte], pixel a pixel na
   textura da passada; o que cai fora da tela conta como não visível */
function cobertura(m){
  const W = mkRT.width, H = mkRT.height;
  _pj.copy(m.sprite.position).project(camera);
  const cx = (_pj.x + 1) / 2 * W, cy = (_pj.y + 1) / 2 * H, r = Math.max(1, 0.5 * m.dpx * W / Math.max(1, viewW));
  const X0 = Math.floor(cx - r), X1 = Math.ceil(cx + r), Y0 = Math.floor(cy - r), Y1 = Math.ceil(cy + r);
  const x0 = Math.max(0, X0), x1 = Math.min(W - 1, X1), y0 = Math.max(0, Y0), y1 = Math.min(H - 1, Y1), w = x1 - x0 + 1, h = y1 - y0 + 1;
  if (w > 0 && h > 0){
    if (_rbd.length < 4 * w * h) _rbd = new Uint8Array(4 * w * h);
    try { renderer.readRenderTargetPixels(mkRT, x0, y0, w, h, _rbd); } catch (e) { return [1, 1]; }
  }
  _pj.copy(m.sprite.position).applyMatrix4(camera.matrixWorldInverse);
  const z = -_pj.z, far = mkU.evDP.value.y;
  let n = 0, vis = 0, dono = 0;
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++){
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (dx * dx + dy * dy > r * r) continue;
    n++;
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const q = ((y - y0) * w + (x - x0)) * 4, dd = profDe(_rbd, q, far), a = _rbd[q + 3] / 255;
    const camada = a > 0.25 && a < 0.75, dela = camada && Math.abs(a - m.own) < 0.04;
    const g = dela ? MK_GAPM : camada ? MK_COVER : MK_GAPM + (MK_GAP - MK_GAPM) * a;
    if (dd < z - g) continue;                                         // algo na frente: encoberto
    vis++;
    if (m.temPartes ? Math.abs(a - m.cod) < 0.005 : dela) dono++;
  }
  return n ? [vis / n, dono / n] : [0, 0];
}
/* camada translúcida ("ver o que está embaixo", V2): alguma malha da PARTE do número m deixa ver através */
const seeThrough = m => !!m && m.transparent === true && m.opacity < 0.98;
function translucida(m){
  const g = APP.parts[m.part] && APP.parts[m.part].group; let t = false;
  if (g) g.traverse(o => {
    if (t || !o.isMesh || (m.temPartes ? o.userData.n !== m.parte : false)) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    if (ms.some(x => seeThrough(x) && x.opacity > 0.02)) t = true;
  });
  return t;
}
/* retângulos (pixels de CSS do canvas) dos elementos da página por cima do canvas: legenda, botões */
function tampas(){
  const fig = canvas.parentElement, out = [];
  if (!fig || !canvas.getBoundingClientRect) return out;
  const rc = canvas.getBoundingClientRect(), kx = viewW / Math.max(1, rc.width), ky = viewH / Math.max(1, rc.height);
  for (const el of Array.from(fig.children)){
    if (el === canvas || /^(SCRIPT|STYLE|TEMPLATE|LINK|META)$/.test(el.tagName)) continue;
    const r = el.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) continue;
    let cs = null; try { cs = getComputedStyle(el); } catch (e) { /* sem estilo: conta */ }
    if (cs && (cs.visibility === 'hidden' || Number(cs.opacity) < 0.05)) continue;
    out.push([(r.left - rc.left) * kx, (r.top - rc.top) * ky, (r.right - rc.left) * kx, (r.bottom - rc.top) * ky]);
  }
  return out;
}
function foraDe(m, rects){
  const R = 0.5 * m.dpx + 2;
  for (const q of rects){
    const x = Math.min(q[2], Math.max(q[0], m.sx)), y = Math.min(q[3], Math.max(q[1], m.sy));
    if (Math.hypot(m.sx - x, m.sy - y) < R) return false;
  }
  return true;
}
/* atualiza as peças (e os números) para o estado st, sem tinta: só para a decisão medir */
function pecasEm(st){
  for (const n of order){
    const p = APP.parts[n];
    if (p && p.update && !layerOff(n)){ try { p.update(st); } catch (e) { /* o quadro normal registra o erro */ } }
  }
  placeMarkers(st);
}
/* os estados que a decisão avalia (V1) */
function estadosDaDecisao(){
  const st = effState();
  if (camQuiet || !(breathing || parando)) return [st];
  const alta = breathMode === 'alta', e = Number(APP.state.elev) || 0;
  return [0, 1].map(b => cicloEm(b, alta, e));
}
function cicloEm(b, alta, e){
  const s = Object.assign({}, APP.state, {breath: b});
  if (alta) s.elev = e + Math.max(0, Math.min(ALTA_ELEV * b, 1 - e));
  return s;
}
/* só para os 1–4 (com camada no desenho): o meio do ciclo também — eles ficam sem o teste do shader */
function extrasDaDecisao(){
  if (camQuiet || !(breathing || parando)) return [];
  return [cicloEm(0.5, breathMode === 'alta', Number(APP.state.elev) || 0)];
}
/* mede todos os números em cada estado e resolve a distância pelo numeral. res[i] = {ok (5+: passa em tudo),
   ap[s] (1–4: aceso no estado s), x, y, d (centro e diâmetro na tela, por estado)}. extras: estados só para os 1–4
   (o meio do ciclo; os números de camada e a distância usam só os estados da decisão). legenda = a tela (conta a
   legenda e os botões; 1–4 aceso = fb × visibilidade ≥ 0,5, e só o que passa o ciclo afasta os maiores); sem ela,
   a foto (1–4 aceso ≥ 0,3, como o shader os desenha na foto) */
function avalia(estados, legenda, extras){
  const L = markerList, atual = effState(), res = L.map(() => ({ok: true, ap: [], x: [], y: [], d: [], motivo: '', cob: null}));
  const nDec = estados.length; estados = estados.concat(extras || []);
  const rects = legenda ? tampas() : [], fv = fadeVivo;
  fadeVivo = false;                                                   // a tinta das peças fora do fade no tempo enquanto mede
  try {
    estados.forEach((st, s) => {
      if (st !== atual) pecasEm(st); else faceMarkers();                  // m.fb da âncora em uso (decide pode ter acabado de trocá-la)
      passada();
      camera.getWorldDirection(_mf);
      L.forEach((m, i) => {
        const r = res[i], op = m.sprite.material.opacity, vis = m.on && m.sprite.visible;
        telaDe(m); r.x[s] = m.sx; r.y[s] = m.sy; r.d[s] = m.dpx;
        if (!ehCamada(m)){ r.ap[s] = vis && op >= 0.3 && m.fb * op * visGPU(m) >= (legenda ? 0.5 : 0.3); return; }   // 1–4: aceso pela conta do shader (na tela, mais que meio)
        if (!r.ok || s >= nDec) return;                                // números de camada: só os estados da decisão (V1)
        const por = !(vis && op > 0.5) ? 'oculto' : m.fb < MK_FB ? 'costas' : translucida(m) ? 'translúcida' : !foraDe(m, rects) ? 'legenda' : '';
        if (por){ r.ok = false; r.motivo = por + '@' + s; return; }
        const c = r.cob = cobertura(m);
        if (c[0] < MK_MIN || c[1] < MK_MIN){ r.ok = false; r.motivo = (c[0] < MK_MIN ? 'encoberto' : 'parte') + '@' + s; }
      });
    });
  } finally {
    if (estados.some(st => st !== atual)) pecasEm(effState());
    fadeVivo = fv;
  }
  const ordem = L.filter(ehCamada).sort((a, b) => a.def.n - b.def.n);
  for (const m of ordem){
    const r = res[L.indexOf(m)];
    for (let j = 0; j < L.length && r.ok; j++){
      const k = L[j], q = res[j];
      if (k === m || !(k.def.n < m.def.n)) continue;
      for (let s = 0; s < nDec; s++){
        if (!(ehCamada(k) ? q.ok : legenda ? q.ap.every(Boolean) : q.ap[s])) continue;    // só os que vão aparecer (na tela, os 1–4 que passam o ciclo)
        if (Math.hypot(r.x[s] - q.x[s], r.y[s] - q.y[s]) < MK_SEP * 0.5 * (r.d[s] + q.d[s])){ r.ok = false; r.motivo = 'perto do ' + k.def.n + '@' + s; break; }
      }
    }
  }
  return res;
}
/* a DECISÃO da tela (V1): troca as âncoras pedidas, mede e põe cada número de camada na rampa até ela */
let shown = {}, shownSig = '';
const mkFns = new Set();
function decide(t){
  decPedida = false;
  for (const m of markerList) if (m.anc && m.on && m.visto && m.quer !== m.usaAlt){ m.usaAlt = m.quer; m.trocou = true; poeAncora(m, m.usaAlt); }
  const tem = markers.visible && markerList.some(m => m.on && ehCamada(m));
  const res = tem ? avalia(estadosDaDecisao(), true, extrasDaDecisao()) : null, novo = {};
  markerList.forEach((m, i) => {
    const r = res && res[i], c5 = ehCamada(m);
    const vis = markers.visible && m.on && (c5 ? !!r && r.ok : !r || r.ap.every(Boolean));
    if (!c5){                                                         // 1–4: com camada no desenho, a decisão também os segura
      const agora = Math.min(baseDe(m, t), m.teto);
      m.porta = !!r; m.rDec = {v0: r ? agora : 1, alvo: vis || !r ? 1 : 0, t0: t};
    }
    if (c5){
      const agora = m.trocou ? 0 : Math.min(rampaVal(m.rDec, t), m.teto);
      m.rDec = {v0: agora, alvo: vis ? 1 : 0, t0: t}; m.teto = 1; m.tetoT = t; m.trocou = false;
      m.motivo = r ? r.motivo || '' : 'oculto'; m.cob = r && r.cob;     // (para testes) por que ficou de fora; a última cobertura medida
    }
    novo[m.def.n] = vis;
  });
  const sig = JSON.stringify(novo);
  if (sig === shownSig) return;
  shown = novo; shownSig = sig;
  for (const f of Array.from(mkFns)){ try { f(Object.assign({}, shown)); } catch (e) { /* quem ouve não derruba o quadro */ } }
}
APP.markersShown = () => Object.assign({}, shown);
APP.onMarkers = fn => { if (typeof fn !== 'function') return () => {}; mkFns.add(fn); return () => { mkFns.delete(fn); }; };
/* a passada de profundidade (para o shader dos 1–4 e para a decisão) */
function passada(){
  mkU.evDP.value.w = MK_FAR; mkU.evDP.value.y = mkFar.value = camera.far;
  const au = renderer.shadowMap.autoUpdate, ac = renderer.autoClear, ca = renderer.getClearAlpha(), mv = markers.visible; renderer.getClearColor(_cc);
  for (let i = 0; i < mkGroups.length; i++) mkVis[i] = mkGroups[i].visible;
  renderer.shadowMap.autoUpdate = false; markers.visible = false;
  renderer.setRenderTarget(mkRT); renderer.setClearColor(0xffffff, 1);
  try {
    /* 1: ossos e o resto; 2: por cima, sem limpar (a mesma profundidade), os músculos que têm número */
    for (let i = 0; i < mkGroups.length; i++) mkGroups[i].visible = mkVis[i] && mkKind[i] === 1;
    scene.overrideMaterial = mkDepthMat; renderer.render(scene, camera);
    for (let i = 0; i < mkGroups.length; i++) mkGroups[i].visible = mkVis[i] && mkKind[i] === 2;
    scene.overrideMaterial = mkDepthMatM; renderer.autoClear = false; renderer.render(scene, camera);
    /* 3: as camadas à mostra (só existe com uma ligada), cada malha com o código da camada + 0,01 × a parte dela, sem
       as malhas translúcidas */
    scene.overrideMaterial = null;
    for (let j = 0; j < mkGroups.length; j++){
      if (mkKind[j] !== 3 || !mkVis[j]) continue;
      for (let i = 0; i < mkGroups.length; i++) mkGroups[i].visible = i === j;
      mkGroups[j].traverse(hideSeeThrough);
      mkGroups[j].traverse(o => { if (o.isMesh){ _troca.push(o, o.material); o.material = mkCoverMat(mkCode[j] + 0.01 * Math.min(4, (o.userData && o.userData.n) | 0)); } });
      renderer.render(scene, camera);
      for (let i = 0; i < _troca.length; i += 2) _troca[i].material = _troca[i + 1];
      _troca.length = 0;
      for (const o of _hid) o.visible = true;
      _hid.length = 0;
    }
  } finally {
    for (let i = 0; i < _troca.length; i += 2) _troca[i].material = _troca[i + 1];
    _troca.length = 0;
    for (const o of _hid) o.visible = true;
    _hid.length = 0;
    renderer.autoClear = ac; renderer.setRenderTarget(null); renderer.setClearColor(_cc, ca);
    scene.overrideMaterial = null; markers.visible = mv; renderer.shadowMap.autoUpdate = au;
    for (let i = 0; i < mkGroups.length; i++) mkGroups[i].visible = mkVis[i];
    if (!camQuiet){ _vAnt.inv.copy(camera.matrixWorldInverse); _vAnt.proj.copy(camera.projectionMatrix); }
  }
}
/* antes de cada desenho: (na tela) o fim do movimento, a opacidade das camadas, a decisão pedida; os fades; a passada
   (só quando há algum número à mostra); em movimento, o teto */
function markerDepthPass(){
  const t = now();
  if (camQuiet){ for (const m of markerList) if (m.anc) m.altFoto = !!m.altQ; }   // a escolha da foto que se desenha agora
  else {
    for (const m of markerList) if (m.on && ehCamada(m)){ const tr = translucida(m); if (tr !== m.tr){ m.tr = tr; decPedida = true; } }
    if (mkMove){
      const espera = camAnim !== null || ptr.size > 0 || t - mkMoveT < mkWait || markerList.some(m => m.on && m.anc && m.quer !== m.usaAlt && m.fade.value > 0.01);
      if (espera){ if (!ptr.size) invalidate(); }                    // continua olhando (o dedo parado não pede quadros)
      else { mkMove = false; decPedida = true; }
    }
    if (decPedida && !mkMove) decide(t);
    if (mkMove && mkIni){                                             // 1º quadro do movimento: o teto parte do que estava desenhado
      mkIni = false;
      for (const m of markerList) if (m.on) m.teto = Math.min(m.teto, m.fade.value * (m.sprite.material.userData.evOwn.value >= 0 ? 1 : visGPU(m, _vAnt)));
    }
  }
  mkFades(t);
  let need = false;
  if (markers.visible) for (const m of markerList) if (m.sprite.visible && m.fade.value > 0 && !m.sprite.material.userData.evPlain){ need = true; break; }
  if (!need){ mkU.evDP.value.w = 0; return; }
  passada();
  if (!camQuiet && mkMove) mkTeto(t);
}
function hideSeeThrough(o){
  if (!o.isMesh || !o.visible) return;
  if (Array.isArray(o.material) ? o.material.some(seeThrough) : seeThrough(o.material)){ o.visible = false; _hid.push(o); }
}
APP.setMarkers = on => { markers.visible = !!on; pedeDecisao(); invalidate(); };
APP.setMarkerSize = o => {
  const f = o ? Number(o.frac) || 0 : 0, mn = o ? Number(o.minPx) || 0 : 0, mx = o && Number(o.maxPx) > 0 ? Number(o.maxPx) : Infinity;
  mkSize = f > 0 || mn > 0 ? {frac: f, minPx: mn, maxPx: mx} : null;
  if (!mkSize) for (const m of markerList) m.sprite.scale.set(MK_CM, MK_CM, 1);
  faceMarkers(); pedeDecisao(); invalidate();
};
APP.markerSizeManaged = true;
APP.markers = markerList;

/* --------------------------------------------------- construção das peças */
function prepare(group){
  let ghost = false;
  group.traverse(o => {
    if (!o.isMesh) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    if (ms.some(m => m && m.vertexColors)) EV.mesh.ensureColor(o.geometry);          // sem `color` a malha sairia preta
    if (ms.some(m => m && m.userData && m.userData.ghost)){ o.renderOrder = -10; o.castShadow = false; o.receiveShadow = false; ghost = true; }
  });
  return ghost;                                                       // a peça tem malha translúcida (corpo fantasma)
}
function buildPart(nome){
  const t0 = now();
  try {
    const inst = EV.parts[nome]({THREE: T, EV, quality: APP.quality});
    if (!inst || !inst.group) throw new Error('a fábrica não devolveu {group}');
    const fantasma = prepare(inst.group), codigo = 0.3 + 0.1 * (mkKind.filter(k => k === 3).length % 5);   // código da camada no alfa
    mkGroups.push(inst.group); mkKind.push(fantasma ? 0 : inst.layer ? 3 : inst.markers && inst.markers.length ? 2 : 1); mkCode.push(codigo);
    APP.parts[nome] = inst; order.push(nome); scene.add(inst.group);
    if (inst.layer){ partLayer[nome] = String(inst.layer); refreshVisible(nome); publishLayers(); }   // camada: começa escondida
    if (inst.update) inst.update(effState());
    let temPartes = false; inst.group.traverse(o => { if (o.isMesh && o.userData && o.userData.n) temPartes = true; });
    (inst.markers || []).forEach((def, i) => {
      const sprite = markerSprite(def.n); markers.add(sprite);
      if (inst.layer && !fantasma) sprite.material.userData.evOwn.value = codigo;   // número de camada: quem decide é decide()
      /* parte própria (rodada 9): a malha com userData.n = def.parte, ou a ordem do marcador na peça + 1 (código no alfa
         da passada: o da camada + 0,01 × a parte, até 4) */
      const parte = Number(def.parte) || i + 1;
      markerList.push({part: nome, def, sprite, on: true, n: new T.Vector3(0, 0, 1), fade: sprite.material.userData.evFade, pt: sprite.material.userData.evPt,
        own: codigo, parte, temPartes, cod: codigo + 0.01 * Math.min(4, temPartes ? parte : 0), teto: 1, tetoT: 0, rDec: rampa(0),
        ownU: sprite.material.userData.evOwn.value});                 // o evOwn de construção: o da medida (visGPU) e o da foto
    });
  } catch (e) {
    APP.errors.push(nome + ': ' + (e && (e.stack || e.message) || e).toString().split('\n').slice(0, 3).join(' | '));
  }
  APP.timings[nome] = Math.round(now() - t0);
}
/* Triângulos e malhas visíveis da cena (contados nas geometrias, sem a passada de sombra). Uma malha que só
   escreve profundidade (o pré-passo do corpo translúcido, colorWrite = false) redesenha uma geometria que já foi
   contada: entra em drawCalls, mas não soma triângulos de novo. */
APP.stats = () => {
  let tri = 0, calls = 0;
  scene.traverseVisible(o => {
    if (!o.isMesh || !o.geometry) return;
    calls++;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m && m.colorWrite === false) return;
    const g = o.geometry; tri += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });
  return {triangles: Math.round(tri), drawCalls: calls};
};

/* ----------------------------------------------------------------- animação */
let breathing = false, breathT0 = 0;
/* modo da respiração: 'baixa' (costelas; a de sempre) ou 'alta' (os ombros sobem a cada inspiração: ver effState).
   A regra entra/sai por uma rampa de ALTA_RAMP ms quando o modo troca com a respiração andando (altaK: rampA → rampB). */
let breathMode = 'baixa', rampA = 0, rampB = 0, rampT0 = 0;
const ALTA_RAMP = 700;
const altaAlvo = () => (breathing && breathMode === 'alta' ? 1 : 0);
function modoDe(o){
  const m = typeof o === 'string' ? o : o && (o.modo !== undefined ? o.modo : o.mode);
  if (typeof m !== 'string') return null;
  const s = m.trim().toLowerCase();
  return s === 'alta' ? 'alta' : s === 'baixa' ? 'baixa' : null;
}
function stepRamp(t){
  if (altaK === rampB) return;
  const k = EV.clamp((t - rampT0) / ALTA_RAMP, 0, 1);
  altaK = k >= 1 ? rampB : rampA + (rampB - rampA) * k * k * (3 - 2 * k);
}
/* parada: desligar com a respiração andando (ou ainda parando) NÃO zera o breath na hora — ele desce até 0 em
   PARA_RAMP ms (smoothstep, a mesma família da rampa de modo). Na alta os ombros descem junto (a regra vale até o breath
   chegar a 0; altaK só zera no fim); na baixa as costelas assentam sem o salto de antes. EVAPP.breathing já é false
   durante a rampa; EVAPP.state.breath e EVAPP.stateEff descem quadro a quadro; no fim, o laço sob demanda para. */
const PARA_RAMP = 700;                                     // a mesma duração da troca de modo (ALTA_RAMP)
function stepPara(t){
  const k = EV.clamp((t - paraT0) / PARA_RAMP, 0, 1);
  if (k >= 1){ parando = false; APP.state.breath = 0; altaK = rampA = rampB = 0; pedeDecisao(); return; }   // parou: decide de novo (só o repouso)
  APP.state.breath = paraB0 * (1 - k * k * (3 - 2 * k));
}
APP.setBreathing = (on, opts) => {
  on = !!on; pedeDecisao();                                          // números (rodada 9): o ciclo avaliado muda
  const pedido = modoDe(opts);
  if (on && breathing && pedido){                                    // troca de modo andando: o ciclo continua, sem salto
    breathMode = pedido; rampA = altaK; rampB = altaAlvo(); rampT0 = now(); invalidate(); return;
  }
  if (!on && (breathing || parando)){                                // desligou andando: rampa de parada (stepPara)
    if (pedido) breathMode = pedido;
    if (breathing){ breathing = false; parando = true; paraB0 = EV.clamp(Number(APP.state.breath) || 0, 0, 1); paraT0 = now(); }
    invalidate(); return;
  }
  if (on && parando){                                                // religou no meio da parada: segue do breath de agora
    const b = EV.clamp(Number(APP.state.breath) || 0, 0, 1);
    parando = false; breathing = true; breathMode = pedido || 'baixa';
    breathT0 = now() - BREATH_PERIOD * 0.4 * Math.acos(1 - 2 * b) / Math.PI;   // a inspiração que passa por b (breathCurve)
    rampA = altaK; rampB = altaAlvo(); rampT0 = now(); invalidate(); return;
  }
  breathing = on; breathT0 = now();
  breathMode = pedido || (on ? 'baixa' : breathMode);                 // ligar sem dizer o modo = baixa, como sempre
  altaK = rampA = rampB = altaAlvo();                                 // começa em breath = 0: entra direto, sem salto
  if (!breathing) APP.setState({breath: 0}); invalidate();
};
Object.defineProperty(APP, 'breathing', {get: () => breathing});
Object.defineProperty(APP, 'breathMode', {get: () => breathMode, enumerable: true});
const BREATH_PERIOD = 4600;                                // ms por ciclo (inspira ~40%, expira ~60%)
function breathCurve(ms){
  const u = (ms % BREATH_PERIOD) / BREATH_PERIOD;
  return u < 0.4 ? 0.5 - 0.5 * Math.cos(Math.PI * u / 0.4) : 0.5 + 0.5 * Math.cos(Math.PI * (u - 0.4) / 0.6);
}
function render(){ markerDepthPass(); renderer.render(scene, camera); }
/* um quadro na tela: escolhe a densidade (cheia se o quadro vem sozinho, econômica se vem em rajada) e desenha */
let wantFull = false;
function draw(t){
  /* em movimento: dedo ou botão arrastando, transição de câmera, respiração, ou um quadro logo depois do outro
     (transições de estado que a interface anima chamando setState a cada quadro) */
  const emRajada = !wantFull && prMove < prFull && (camAnim !== null || breathing || parando || fadeAndando || lastAskT - lastDrawT < 250);
  wantFull = false;
  setDensity(emRajada ? prMove : prFull);
  if (emRajada && !settleId) settleId = setTimeout(settle, 170);
  render();
  lastDrawT = now();                                                 // FIM do desenho: quadros lentos seguidos também são rajada
}
function settle(){
  settleId = 0;
  if (pixelRatio >= prFull) return;
  const t = now();
  if (dirty || t - lastAskT < 150 || t - lastDrawT < 150 || camAnim !== null || breathing || parando || fadeAndando){ settleId = setTimeout(settle, 170); return; }   // ainda em movimento
  wantFull = true; invalidate();                                     // parou: um quadro na densidade cheia
}
/* laço sob demanda: roda um quadro quando alguém chama invalidate() e continua só enquanto há animação */
function frame(){
  rafId = 0; inFrame = true;
  try {
    const t = now();
    if (camAnim) stepCamAnim(t);
    fadeQuadro(t, (breathing || parando) && built, animPed && built);   // a tinta deste quadro: com fade no tempo?
    animPed = false;
    if ((breathing || parando) && built){
      stepRamp(t);
      if (breathing) APP.state.breath = breathCurve(t - breathT0); else stepPara(t);
      applyState(); dirty = true;
      avisaEstado(breathing ? 'respirar' : parando ? 'parando' : 'parou');
    }
    if (dirty){ dirty = false; draw(t); }
  } finally { inFrame = false; fadeFim(); }
  if (dirty || camAnim || ((breathing || parando) && built) || fadeAndando) rafId = requestAnimationFrame(frame);
}

/* ---------------------------------------------------------------------- shot
   Síncrono: tamanho exato em pixels (pixelRatio 1), câmera/estado/visibilidade pedidos, um quadro sem animação.
   Depois restaura o que estava na tela. */
APP.shot = o => {
  o = o || {};
  const w = o.width || 876, h = o.height || 1200;
  const keep = {cam: camPose(), anim: camAnim, state: Object.assign({}, APP.state), vis: order.map(n => APP.parts[n].group.visible), mk: markers.visible,
    size: renderer.getSize(new T.Vector2()), pr: renderer.getPixelRatio(), vw: viewW, vh: viewH,
    req: order.map(n => visReq[n]), lay: Object.assign({}, layerOn)};
  camQuiet++;                                                        // a câmera da tela não muda: sem avisos nem transição
  let url = '';
  try {
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; setLine(h); viewW = w; viewH = h; fitMarkerDepth();
    APP.setCamera(o.cam || 'ref');
    Object.assign(APP.state, {elev: 0, retr: 0, rot: 0, breath: 0}, o.state || {});   // no lugar: EVAPP.state é sempre o mesmo objeto
    /* camadas da foto: só as pedidas em o.layers (sem o.layers, todas desligadas); respiração alta se o.breathMode pedir */
    for (const k in layerOn) layerOn[k] = false;
    for (const l of o.layers == null ? [] : [].concat(o.layers)) layerOn[String(l)] = true;
    shotAlta = modoDe(o.breathMode) === 'alta' ? 1 : 0;
    APP.setVisible({only: o.only, hide: o.hide});
    markers.visible = !!o.markers;
    applyState();
    /* números de camada da foto: a decisão no estado da foto, sem memória e sem a legenda (rodada 9) */
    const foto = markers.visible && markerList.some(m => m.on && ehCamada(m)) ? avalia([effState()], false) : null;
    markerList.forEach((m, i) => { m.foto = !!foto && ehCamada(m) && foto[i].ok; });
    render();
    url = canvas.toDataURL('image/png');
  } finally {
    /* restaura */
    renderer.setPixelRatio(keep.pr); renderer.setSize(keep.size.x, keep.size.y, false); camera.aspect = keep.size.x / Math.max(1, keep.size.y); setLine(keep.size.y * keep.pr);
    viewW = keep.vw; viewH = keep.vh; fitMarkerDepth();
    camRestore(keep.cam); camAnim = keep.anim; applyCam();
    for (const k in APP.state) if (!(k in keep.state)) delete APP.state[k];
    Object.assign(APP.state, keep.state);
    shotAlta = -1;
    for (const k in layerOn) if (!(k in keep.lay)) delete layerOn[k];
    Object.assign(layerOn, keep.lay);
    order.forEach((n, i) => { if (keep.req[i] === undefined) delete visReq[n]; else visReq[n] = keep.req[i]; APP.parts[n].group.visible = keep.vis[i]; });
    camQuiet--;                                                      // antes de pôr os números: a âncora da TELA volta
    markers.visible = keep.mk; applyState(); invalidate();
  }
  return url;
};

/* ------------------------------------------------- órbita (arraste) e zoom */
const ptr = new Map(); let pinch0 = 0, dist0 = 0, pmx = 0, pmy = 0;
/* o gesto no canvas é do app (touch-action: none), a não ser que a página tenha escolhido outro no CSS — com
   `pan-y`, por exemplo, o arraste que começa na vertical rola a página e o que começa na horizontal gira */
try { if (!window.getComputedStyle || getComputedStyle(canvas).touchAction === 'auto') canvas.style.touchAction = 'none'; } catch (e) { canvas.style.touchAction = 'none'; }
canvas.style.cursor = 'grab';
const _ray = new T.Vector3(), _hit = new T.Vector3(), _fwd = new T.Vector3();
/* muda a distância deixando parado o ponto do plano do alvo que está sob (clientX, clientY) */
function zoomAt(clientX, clientY, nd){
  const k = nd / cam.dist, r = canvas.getBoundingClientRect();
  _ray.set((clientX - r.left) / Math.max(1, r.width) * 2 - 1, -((clientY - r.top) / Math.max(1, r.height)) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
  camera.getWorldDirection(_fwd);
  _hit.copy(camera.position).addScaledVector(_ray, cam.dist / Math.max(0.2, _ray.dot(_fwd)));
  cam.target.sub(_hit).multiplyScalar(k).add(_hit); cam.dist = nd;
}
function pinchMid(){ let a = null, b = null; for (const v of ptr.values()){ if (!a) a = v; else b = v; } pmx = (a.x + b.x) / 2; pmy = (a.y + b.y) / 2; return Math.hypot(a.x - b.x, a.y - b.y); }
canvas.addEventListener('pointerdown', e => {
  stopCamAnim();                                                       // um toque interrompe a transição
  ptr.set(e.pointerId, {x: e.clientX, y: e.clientY});
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ }
  if (ptr.size === 2){ pinch0 = pinchMid(); dist0 = cam.dist; }
  canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptr.size === 1){
    const k = 180 / Math.max(240, canvas.clientWidth);                 // arrastar a largura inteira ≈ meia volta
    orbitBy(-dx * k, dy * k, 0.9);                                      // em torno do eixo do corpo; a câmera se endireita aos poucos
    camChanged('drag');
  } else if (ptr.size === 2 && pinch0 > 0){
    /* pinça: aproxima em torno do ponto entre os dedos, e esse ponto acompanha os dedos (dá para passear pelo modelo) */
    const ax = pmx, ay = pmy, d = pinchMid();
    zoomAt(pmx, pmy, EV.clamp(dist0 * pinch0 / Math.max(8, d), D_MIN, D_MAX));
    const s = 2 * cam.dist * Math.tan(cam.fov * DEG / 2) / Math.max(1, canvas.clientHeight);      // cm por pixel no plano do alvo
    camBasis(cam.az, cam.el, cam.roll);
    cam.target.addScaledVector(_bR, -(pmx - ax) * s).addScaledVector(_bU, (pmy - ay) * s);
    syncPiv(); applyCam(); invalidate(); camChanged('pinch');
  }
});
const pointerUp = e => { ptr.delete(e.pointerId); pinch0 = 0; if (!ptr.size){ canvas.style.cursor = 'grab'; if (mkMove) mkMexe(MK_PARADO); } };   // soltou: conta o MK_PARADO daqui
canvas.addEventListener('pointerup', pointerUp); canvas.addEventListener('pointercancel', pointerUp);
canvas.addEventListener('wheel', e => {
  e.preventDefault(); stopCamAnim();
  /* zoom na direção do ponteiro: o ponto sob o cursor (no plano do alvo) fica parado */
  zoomAt(e.clientX, e.clientY, EV.clamp(cam.dist * Math.exp(e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.0012)), D_MIN, D_MAX));
  syncPiv(); applyCam(); invalidate(); camChanged('wheel');
}, {passive: false});
let calmo = false; try { calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { /* fica falso */ }
canvas.addEventListener('dblclick', () => APP.setCamera('ref', {animate: calmo ? 0 : 650}));

/* --------------------------------------------------------------------- início */
let built = false;
APP.setCamera('ref');
fit();
if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas); else window.addEventListener('resize', fit);
window.addEventListener('resize', fit);                    // a densidade do aparelho pode mudar sem o canvas mudar de tamanho (zoom do navegador)
/* números de camada (rodada 9): a legenda e os botões por cima do canvas mudaram de tamanho (ou apareceram): decide de novo */
if (window.ResizeObserver && canvas.parentElement){
  const ro = new ResizeObserver(() => pedeDecisao());
  for (const el of Array.from(canvas.parentElement.children)) if (el !== canvas) ro.observe(el);
}
/* constrói uma peça por tarefa (a página não trava e dá para mostrar progresso em EVAPP.onProgress) */
const nomes = Object.keys(EV.parts);
let ni = 0;
(function next(){
  if (ni < nomes.length){
    buildPart(nomes[ni++]);
    if (typeof APP.onProgress === 'function'){ try { APP.onProgress(ni / nomes.length, nomes[ni - 1]); } catch (e) { /* ignora */ } }
    invalidate(); setTimeout(next, 0); return;
  }
  built = true; applyState(); pedeDecisao(); invalidate(); resolveReady();
})();
})();
