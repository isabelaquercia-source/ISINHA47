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
               da âncora. A escolha depende SÓ da câmera: d = s(alt) − s(principal), s = cosseno entre `ref.normal` e
               a direção da câmera; a tela passa para a alternativa com d > MK_ON e volta com d < MK_OFF (histerese;
               câmera parada não troca, respirar e animar atalho não trocam); shot() usa a mesma regra, sem memória
               (d > MK_ON). Na troca o disco que sai se apaga em MK_MS e só muda de lugar depois de um quadro
               desenhado apagado (m.tk). Colisão (só 5–7, camadas): um 5–7 a < 1,25 disco de um 1–4 aceso se apaga
               em ~150 ms e só volta acima de 1,4 disco (m.col; m.dCol guarda a distância); os 1–4 nunca mudam.
               Marcador sem `alt`: escolha nenhuma. Detalhes junto de escolheAncora e mkColisao.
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
function stopCamAnim(){ camAnim = null; }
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
  camera.aspect = w / h; camera.updateProjectionMatrix(); setLine(h * pixelRatio); fitMarkerDepth(); faceMarkers(); invalidate();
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
  /* passo animado: a tinta fica com o que está na tela até o quadro, que a escreve já com o fade (fadeQuadro) */
  Object.assign(APP.state, parcial || {}); applyState(animPed && built && tintOn); invalidate();
};
APP.onState = fn => { if (typeof fn !== 'function') return () => {}; stateFns.add(fn); return () => { stateFns.delete(fn); }; };
APP.setVisible = o => {
  o = o || {};
  for (const n of order){ const p = APP.parts[n]; if (p && p.group){ visReq[n] = (!o.only || o.only.indexOf(n) >= 0) && !(o.hide && o.hide.indexOf(n) >= 0); refreshVisible(n); } }
  placeMarkers(); invalidate();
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
  invalidate();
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
   SOME O QUE NÃO SE VÊ — o número se apaga, com passagem suave, quando o ponto do músculo que ele marca não está
   à vista: (1) de costas: a normal para fora do tronco naquele ponto aponta para longe da câmera; (2) encoberto:
   uma passada extra e pequena grava a profundidade da cena (sem o corpo translúcido) numa textura, e o próprio
   sprite a consulta em 9 pontos em volta do seu centro — o que estiver mais de MK_GAP cm à frente da âncora
   encobre (se for músculo com número, só a partir de MK_GAPM cm: a textura diz de quem é a superfície, e de
   perfil a pele do próprio músculo já fica centímetros à frente da âncora); e se ali não houver superfície
   nenhuma até MK_FAR cm atrás dela (a âncora ficou solta sobre o fundo), também não há músculo à vista para
   marcar. A consulta é feita pelo ponto que fica MK_IN cm SOB a âncora, dentro do músculo: de frente dá no mesmo,
   e de perfil (o 4 visto de trás, no flanco) o número continua aceso enquanto houver músculo à vista ali. Tudo na GPU, sem ler pixels; o teste de profundidade comum
   do sprite continua desligado (o disco afundaria no músculo). sprite.material.opacity continua livre para a
   interface (as duas coisas se multiplicam).
   CAMADA POR CIMA (rodada 4) — uma peça de camada (o trapézio) é uma lâmina fina deitada SOBRE os músculos que têm
   número: a folga de 7 cm dos músculos não a deixaria encobrir nada. Ela entra na textura numa terceira passada,
   com um código próprio no alfa (0,3, 0,4, …): para os números DELA vale a folga dos músculos (7 cm); para os números
   dos OUTROS, qualquer coisa além de MK_COVER cm à frente da âncora encobre — com o trapézio opaco por cima, o 1, o 2 e
   o 3 se apagam onde ele os cobre. Malha translúcida da camada (setOpacity < 1: "ver o que está embaixo") não entra na
   passada: não encobre nada. Os números da própria camada só se apagam encobertos (ou de costas): para eles não vale
   o "nada atrás até MK_FAR cm" (translúcida, ela não está na textura e atrás do alto do ombro pode não haver nada).
   Sem camada à mostra a passada não existe e o shader faz a mesma conta de antes (tudo como antes). */
const markers = new T.Group(); markers.visible = false; scene.add(markers);
const markerList = [];
const MK_CM = 1.5, MK_DISC = 0.96, MK_GAP = 2.2, MK_GAPM = 7, MK_FAR = 6, MK_IN = 0.9, MK_COVER = 0.1;
let mkSize = null;                                                    // null = 1,5 cm · {frac, minPx, maxPx} = pixels na tela
let MK_ZC = -2.1; try { MK_ZC = EV.mats.look.cage.value.z; } catch (e) { /* fica o padrão */ }   // z do eixo do tronco
/* material da passada: profundidade LINEAR (0..1 = 0..far da câmera) nos canais RGB e, no alfa, de quem é a
   superfície: 0 = músculo que tem número, 1 = osso e o resto (e o fundo) */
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
const mkCode = [], mkCoverMats = {};                                  // código de cada camada no alfa da textura (0,3, 0,4, … 0,7) e o material da passada dela
const mkCoverMat = c => mkCoverMats[c] || (mkCoverMats[c] = mkDepthMatOf(c.toFixed(2)));
const _hid = [];                                                      // malhas translúcidas de uma camada, escondidas durante a passada dela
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
       da câmera: o three.js não entrega `viewMatrix` aos sprites.) */
    sh.vertexShader = 'uniform vec3 evPt;\nuniform mat4 evView;\nvarying vec3 vEvM;\nvarying vec2 vEvR;\n' + sh.vertexShader
      .replace(V0, V0 + '\n\tvec4 evCl = projectionMatrix * mvPosition;\n\tvec4 evC2 = projectionMatrix * evView * vec4(evPt, 1.0);\n\tvEvM = vec3(evC2.xy / evC2.w * 0.5 + 0.5, -mvPosition.z);')
      .replace(V1, V1 + '\n\tvEvR = 0.06 * scale * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) / evCl.w;');
    sh.fragmentShader = 'uniform sampler2D evDepth;\nuniform vec4 evDP;\nuniform float evFade;\nuniform float evCov;\nuniform float evOwn;\nvarying vec3 vEvM;\nvarying vec2 vEvR;\n' + sh.fragmentShader
      .replace(F0, [
        'float evVis = 1.0;',
        'if (evDP.w > 0.5) {',
        '  float evS = 0.0;',
        '  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {',
        '    vec4 evT = texture2D(evDepth, vEvM.xy + vec2(float(i), float(j)) * vEvR);',
        '    float evD = dot(evT.rgb, vec3(1.0, 1.0 / 255.0, 1.0 / 65025.0)) * evDP.y;',
        '    float evG = mix(evDP.x, evDP.z, evT.a);',                                     // 0 = músculo com número, 1 = o resto
        '    if (evT.a > 0.25 && evT.a < 0.75) evG = abs(evT.a - evOwn) < 0.04 ? evDP.x : evCov;',   // camada por cima: a dona ou os outros
        '    float evW = evOwn > 0.0 ? 1.0e4 : evDP.w;',                                  // número de camada: só o "encoberto" vale (translúcida, ela não entra na textura e atrás pode não haver nada; de costas, apaga pela normal)
        '    evS += step(vEvM.z - evG, evD) * step(evD, vEvM.z + evW) * (2.0 - abs(float(i))) * (2.0 - abs(float(j)));',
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
   círculo no pescoço (acima de y ≈ 47). */
function placeMarkers(){
  const st = effState();                                              // o estado desenhado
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
/* ÂNCORA ALTERNATIVA E A ESCOLHA (SPEC 12 'markers', rodada 8, regras 1 e 2) — `alt: {pos(state), normal(state), ref?}`
   na definição do marcador: o mesmo número noutro ponto (no trapézio, a âncora da vista De lado; as duas escolhidas por
   medida, não precisam ser espelho). As posições e normais dependem do estado (placeMarkers/ancoraAlt); a ESCOLHA
   depende SÓ DA CÂMERA: cada âncora tem uma normal de referência constante (`ref: {pos, normal}` da peça — no trapézio,
   a do repouso, média num retalho de 2 cm, igual em q1 e q0,6 —; sem `ref`, a da primeira vez que a âncora foi posta) e
   d = s(alternativa) − s(principal), s = cosseno entre a normal de referência e a direção da câmera. A tela passa para
   a alternativa com d > MK_ON e volta com d < MK_OFF (histerese no giro). Respirando ou animando um atalho a câmera não
   anda: d não muda e a escolha não muda (nada de piscar). Na troca, o disco que sai se apaga no tempo (MK_MS) e o
   número só muda de lugar depois de um quadro DESENHADO com ele apagado (mesmo com a câmera rápida ou um quadro lento);
   o que entra acende no tempo. shot() escolhe sem memória (d > MK_ON), pela câmera da foto, sem mexer na escolha da
   tela (m.altFoto guarda a escolha da última foto, para testes). O apagar de quem está de costas (faceMarkers) usa a
   normal(state) da peça — no trapézio, suavizada num retalho (regra 2). Sem `alt`, nada disso roda. */
/* MK_ON/MK_OFF medidos com as âncoras do trapézio (out/trapezius-r8): d fica ≤ 0,26 em ref e ≤ −0,14 De trás, ≥ 0,47
   De lado, e a ≥ 0,07 de MK_ON nas outras vistas da prancha (mesma escolha em q1 e q0,6) */
const MK_ON = 0.40, MK_OFF = 0.32, MK_MS = 150;
/* rampas no tempo (troca de âncora, colisão): valor linear de v0 até o alvo em MK_MS ms por unidade, a partir de t0 */
const rampa = v => ({v0: v, alvo: v, t0: 0});
const rampaVal = (r, t) => { const s = (t - r.t0) / MK_MS; return r.alvo > r.v0 ? Math.min(r.alvo, r.v0 + s) : Math.max(r.alvo, r.v0 - s); };
const rampaPara = (r, alvo, t) => { if (r.alvo !== alvo){ r.v0 = rampaVal(r, t); r.t0 = t; r.alvo = alvo; } };
const fatorTempo = (m, t) => (m.tk ? rampaVal(m.tk, t) : 1) * (m.col ? rampaVal(m.col, t) : 1);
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
  _mv.copy(a.p).sub(camera.position); m.fb = EV.smoothstep(-0.14, -0.04, -_mv.dot(a.n) / (_mv.length() || 1));   // de costas: apaga
}
/* a escolha desta câmera (só dela): põe no sprite a âncora em uso. Na tela, uma troca pedida (m.quer ≠ m.usaAlt) só
   apaga o disco de agora (m.tk → 0); quem troca é mkTempo, no quadro seguinte ao desenhado com ele apagado. Número que
   acaba de aparecer (camada ligada, peça à mostra) começa direto na âncora desta câmera. */
function escolheAncora(m){
  const A = m.anc, d = olha(A[1]) - olha(A[0]);
  m.dAnc = d;
  if (camQuiet){ m.altQ = d > MK_ON; poeAncora(m, m.altQ); return; }         // foto: sem memória
  m.quer = m.usaAlt ? d >= MK_OFF : d > MK_ON;
  if (!m.visto){ m.usaAlt = m.quer; m.tk = rampa(1); m.d0 = false; m.visto = true; }
  else rampaPara(m.tk, m.quer === m.usaAlt ? 1 : 0, now());
  poeAncora(m, m.usaAlt);
}
/* o que depende da câmera: tamanho na tela (se pedido) e o apagar de quem está de costas */
function faceMarkers(){
  if (!markerList.length) return;
  camera.getWorldDirection(_mf);
  const px = mkSize ? Math.min(mkSize.maxPx, Math.max(mkSize.minPx, mkSize.frac * viewW)) : 0;
  const cmPorPx = 2 * Math.tan(cam.fov * DEG / 2) / viewH;            // a 1 cm de profundidade
  const t = now();
  for (const m of markerList){
    const sp = m.sprite;
    if (m.anc && m.on) escolheAncora(m);                              // com alternativa: a âncora desta câmera
    _mv.copy(sp.position).sub(camera.position);
    if (px > 0){ const s = px / MK_DISC * cmPorPx * Math.max(1, _mv.dot(_mf)); sp.scale.set(s, s, 1); }
    const face = -_mv.dot(m.n) / (_mv.length() || 1);
    m.fb = EV.smoothstep(-0.14, -0.04, face);                         // de perfil (na silhueta) ainda vale; de costas, não
    if (m.anc) m.face = face;
    const k = camQuiet ? 1 : fatorTempo(m, t);                        // troca de âncora e colisão (só números de camada)
    m.fade.value = m.fb * k;
    if (sp.material.userData.evPlain) sp.visible = m.on && face > -0.09 && k > 0.5;   // sem o shader próprio: liga/desliga
  }
}
/* a cada quadro desenhado (não em shot): anda as rampas no tempo, faz as trocas de âncora pendentes (o disco que sai já
   foi desenhado apagado) e pede outro quadro enquanto alguma rampa anda. Números sem `alt` e fora de camada: nada. */
function mkTempo(){
  if (camQuiet) return;
  const t = now(); let anda = false;
  for (const m of markerList){
    if (!m.tk && !m.col) continue;
    if (!m.on){ if (m.col){ m.col = rampa(1); m.colOn = false; } continue; }
    if (m.tk && m.anc) poeAncora(m, m.usaAlt);                        // a da tela (uma foto pode ter posto outra)
    if (m.tk && m.anc){
      if (m.quer !== m.usaAlt){
        if (m.fb * (m.col ? rampaVal(m.col, t) : 1) < 0.01) m.tk = {v0: 0, alvo: 0, t0: t};   // já apagado (de costas): não espera
        if (rampaVal(m.tk, t) <= 0){
          if (m.d0){                                                  // o quadro de antes já o desenhou apagado: troca
            m.usaAlt = m.quer; m.d0 = false; m.tk = {v0: 0, alvo: 1, t0: t}; poeAncora(m, m.usaAlt);
          } else m.d0 = true;                                         // este quadro o desenha apagado
        } else m.d0 = false;
        anda = true;
      } else { m.d0 = false; if (rampaVal(m.tk, t) < 1) anda = true; }
    }
    if (m.col && rampaVal(m.col, t) !== m.col.alvo) anda = true;
    m.fade.value = m.fb * fatorTempo(m, t);
  }
  if (anda) invalidate();
}
/* COLISÃO (SPEC 12 'markers', regra 3; rodada 8): um número de CAMADA (5–7) a menos de MK_COL_IN discos de um número
   aceso de peça comum (1–4) se apaga no tempo (MK_MS) e só volta acima de MK_COL_OUT discos (histerese). Medido em
   pixels da tela no quadro: centros projetados, disco = média dos dois. "Aceso" = o que o sprite desenha (fade ×
   opacidade do material × visibilidade da passada de profundidade, a MESMA conta do shader, lida da textura só quando
   há um par perto: com o trapézio opaco por cima, o 1–3 encoberto não conta). Os números 1–4 nunca mudam; sem número de
   camada à mostra nada disso roda. Durante a transição animada entre vistas (camAnim) a colisão só apaga, não solta:
   o número volta no fim, senão um 5–7 que passa perto de um 1–4 no caminho acende e apaga de novo na troca de âncora.
   Em shot(): sem memória (apaga abaixo de MK_COL_IN). m.dCol = a menor distância (discos) a um 1–4 aceso, para testes. */
const MK_COL_IN = 1.25, MK_COL_OUT = 1.4;
const ehCamada = m => partLayer[m.part] !== undefined;
const _pj = new T.Vector3(), _v4 = new T.Vector4(), _rb = new Uint8Array(4 * 33 * 33);
function telaDe(m){
  _pj.copy(m.sprite.position).project(camera);
  m.sx = (_pj.x + 1) / 2 * viewW; m.sy = (1 - _pj.y) / 2 * viewH;
  _mv.copy(m.sprite.position).sub(camera.position);
  m.dpx = MK_DISC * m.sprite.scale.y * camera.projectionMatrix.elements[5] / Math.max(1e-3, _mv.dot(_mf)) * viewH / 2;
}
/* visibilidade (0..1) do número k pela textura da passada de profundidade: a conta do shader do sprite (9 amostras) */
function visGPU(k){
  const mat = k.sprite.material; if (mat.userData.evPlain) return 1;
  if (!(mkU.evDP.value.w > 0.5)) return 1;                           // sem a passada: o shader não testa nada
  const W = mkRT.width, H = mkRT.height, P = camera.projectionMatrix.elements;
  _v4.set(k.pt.value.x, k.pt.value.y, k.pt.value.z, 1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
  if (!(_v4.w > 1e-6)) return 0;
  const ux = _v4.x / _v4.w * 0.5 + 0.5, uy = _v4.y / _v4.w * 0.5 + 0.5;
  _pj.copy(k.sprite.position).applyMatrix4(camera.matrixWorldInverse); const z = -_pj.z; if (!(z > 1e-6)) return 0;
  const rx = 0.06 * k.sprite.scale.x * P[0] / z, ry = 0.06 * k.sprite.scale.y * P[5] / z;
  const tx = u => Math.min(W - 1, Math.max(0, Math.floor(u * W))), ty = v => Math.min(H - 1, Math.max(0, Math.floor(v * H)));
  const x0 = tx(ux - rx), x1 = tx(ux + rx), y0 = ty(uy - ry), y1 = ty(uy + ry), w = x1 - x0 + 1, h = y1 - y0 + 1;
  if (w > 33 || h > 33) return 1;
  try { renderer.readRenderTargetPixels(mkRT, x0, y0, w, h, _rb); } catch (e) { return 1; }
  const dp = mkU.evDP.value, own = mat.userData.evOwn.value, ev = own > 0 ? 1e4 : dp.w;
  let S = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++){
    const q = ((ty(uy + j * ry) - y0) * w + (tx(ux + i * rx) - x0)) * 4;
    const dd = (_rb[q] / 255 + _rb[q + 1] / 65025 + _rb[q + 2] / 16581375) * dp.y, a = _rb[q + 3] / 255;
    let g = dp.x + (dp.z - dp.x) * a;
    if (a > 0.25 && a < 0.75) g = Math.abs(a - own) < 0.04 ? dp.x : mkU.evCov.value;
    if (dd >= z - g && dd <= z + ev) S += (2 - Math.abs(i)) * (2 - Math.abs(j));
  }
  return EV.smoothstep(0.3, 0.7, S / 16);
}
function mkColisao(){
  if (!markers.visible) return;
  let algum = false;
  for (const m of markerList) if (m.on && m.fb > 0 && ehCamada(m)){ algum = true; break; }
  if (!algum) return;
  const t = now(), quieto = camQuiet > 0, vis = new Map();
  camera.getWorldDirection(_mf);
  for (const m of markerList) if (m.on) telaDe(m);
  for (const m of markerList){
    if (!ehCamada(m) || !m.on) continue;
    let dmin = 99;
    if (m.fb > 0) for (const k of markerList){
      if (ehCamada(k) || !k.on || !k.sprite.visible) continue;
      const f = k.fade.value * k.sprite.material.opacity; if (f < 0.3) continue;
      const d = Math.hypot(m.sx - k.sx, m.sy - k.sy) / Math.max(1e-3, 0.5 * (m.dpx + k.dpx));
      if (d >= dmin || d >= MK_COL_OUT + 0.1) continue;
      let v = vis.get(k); if (v === undefined){ v = visGPU(k); vis.set(k, v); }
      if (f * v >= 0.3) dmin = d;
    }
    m.dCol = dmin;
    if (quieto){ if (dmin < MK_COL_IN) m.fade.value = 0; continue; }
    if (!m.col) m.col = rampa(1);
    const bate = m.colOn ? (dmin < MK_COL_OUT || camAnim !== null) : dmin < MK_COL_IN;   // na transição de vista só apaga
    if (bate !== !!m.colOn){ m.colOn = bate; rampaPara(m.col, bate ? 0 : 1, t); invalidate(); }
  }
}
/* passada de profundidade para os marcadores (só quando há algum à mostra) */
function markerDepthPass(){
  mkTempo();                                                          // (rodada 8) rampas no tempo dos números de camada
  if (camQuiet) for (const m of markerList) if (m.anc) m.altFoto = !!m.altQ;   // a escolha da foto que se desenha agora
  let need = false;
  if (markers.visible) for (const m of markerList) if (m.sprite.visible && m.fade.value > 0 && !m.sprite.material.userData.evPlain){ need = true; break; }
  mkU.evDP.value.w = need ? MK_FAR : 0;
  if (!need){ mkColisao(); return; }
  mkU.evDP.value.y = mkFar.value = camera.far;
  const au = renderer.shadowMap.autoUpdate, ac = renderer.autoClear, ca = renderer.getClearAlpha(); renderer.getClearColor(_cc);
  for (let i = 0; i < mkGroups.length; i++) mkVis[i] = mkGroups[i].visible;
  renderer.shadowMap.autoUpdate = false; markers.visible = false;
  renderer.setRenderTarget(mkRT); renderer.setClearColor(0xffffff, 1);
  try {
    /* 1: ossos e o resto; 2: por cima, sem limpar (a mesma profundidade), os músculos que têm número */
    for (let i = 0; i < mkGroups.length; i++) mkGroups[i].visible = mkVis[i] && mkKind[i] === 1;
    scene.overrideMaterial = mkDepthMat; renderer.render(scene, camera);
    for (let i = 0; i < mkGroups.length; i++) mkGroups[i].visible = mkVis[i] && mkKind[i] === 2;
    scene.overrideMaterial = mkDepthMatM; renderer.autoClear = false; renderer.render(scene, camera);
    /* 3: as camadas à mostra (só existe com uma ligada), cada uma com o seu código, sem as malhas translúcidas */
    for (let j = 0; j < mkGroups.length; j++){
      if (mkKind[j] !== 3 || !mkVis[j]) continue;
      for (let i = 0; i < mkGroups.length; i++) mkGroups[i].visible = i === j;
      mkGroups[j].traverse(hideSeeThrough);
      scene.overrideMaterial = mkCoverMat(mkCode[j]); renderer.render(scene, camera);
      for (const o of _hid) o.visible = true;
      _hid.length = 0;
    }
  } finally {
    for (const o of _hid) o.visible = true;
    _hid.length = 0;
    renderer.autoClear = ac; renderer.setRenderTarget(null); renderer.setClearColor(_cc, ca);
    scene.overrideMaterial = null; markers.visible = true; renderer.shadowMap.autoUpdate = au;
    for (let i = 0; i < mkGroups.length; i++) mkGroups[i].visible = mkVis[i];
  }
  mkColisao();                                                        // (rodada 8) 5–7 perto de um 1–4 aceso: apaga
}
const seeThrough = m => !!m && m.transparent === true && m.opacity < 0.98;
function hideSeeThrough(o){
  if (!o.isMesh || !o.visible) return;
  if (Array.isArray(o.material) ? o.material.some(seeThrough) : seeThrough(o.material)){ o.visible = false; _hid.push(o); }
}
APP.setMarkers = on => { markers.visible = !!on; invalidate(); };
APP.setMarkerSize = o => {
  const f = o ? Number(o.frac) || 0 : 0, mn = o ? Number(o.minPx) || 0 : 0, mx = o && Number(o.maxPx) > 0 ? Number(o.maxPx) : Infinity;
  mkSize = f > 0 || mn > 0 ? {frac: f, minPx: mn, maxPx: mx} : null;
  if (!mkSize) for (const m of markerList) m.sprite.scale.set(MK_CM, MK_CM, 1);
  faceMarkers(); invalidate();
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
    for (const def of inst.markers || []){
      const sprite = markerSprite(def.n); markers.add(sprite);
      if (inst.layer && !fantasma) sprite.material.userData.evOwn.value = codigo;   // os números da camada não são encobertos por ela
      markerList.push({part: nome, def, sprite, on: true, n: new T.Vector3(0, 0, 1), fade: sprite.material.userData.evFade, pt: sprite.material.userData.evPt});
    }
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
  if (k >= 1){ parando = false; APP.state.breath = 0; altaK = rampA = rampB = 0; return; }
  APP.state.breath = paraB0 * (1 - k * k * (3 - 2 * k));
}
APP.setBreathing = (on, opts) => {
  on = !!on;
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
    applyState(); render();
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
    markers.visible = keep.mk; applyState(); invalidate();
    camQuiet--;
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
const pointerUp = e => { ptr.delete(e.pointerId); pinch0 = 0; if (!ptr.size) canvas.style.cursor = 'grab'; };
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
/* constrói uma peça por tarefa (a página não trava e dá para mostrar progresso em EVAPP.onProgress) */
const nomes = Object.keys(EV.parts);
let ni = 0;
(function next(){
  if (ni < nomes.length){
    buildPart(nomes[ni++]);
    if (typeof APP.onProgress === 'function'){ try { APP.onProgress(ni / nomes.length, nomes[ni - 1]); } catch (e) { /* ignora */ } }
    invalidate(); setTimeout(next, 0); return;
  }
  built = true; applyState(); invalidate(); resolveReady();
})();
})();
