/* ============================================================================
   Escápula Viva 3D — src/ui.js
   Os controles da página em volta do canvas. Conversa com o 3D só pela API `window.EVAPP` (src/app.js):
   câmera (getCamera/setCamera), estado (setState), visibilidade (setVisible), números, respiração e tinta.
   Nada aqui roda em laço contínuo: os quadros só são pedidos enquanto existe uma transição em curso.

   Contrato novo do app, usado SE existir (senão vale a reserva que está aqui mesmo):
     EVAPP.setMarkerSize({frac, minPx}) + EVAPP.markerSizeManaged  → reserva: ajustarMarcadores()
     EVAPP.onCamera(fn)                                            → reserva: ouvintes de ponteiro/roda/teclado no canvas
     EVAPP.setCamera(c, {animate, done})                           → reserva: a transição feita aqui (irPara)
     EVAPP.orbit(daz, del) · EVAPP.zoom(k)                         → reserva: girar() + setCamera nas teclas
     EVAPP.tintColors = {short, long}                              → reserva: --tint-red / --tint-blue do shell.html
     malha.userData.n (2 | 3) e strain(state, n) em `rhomboids`    → reserva: separação pelos marcadores e strain médio
   Rodada 4 (SPEC 12) — trapézio e respiração alta, usados SE existirem (sem eles a página fica como antes):
     EVAPP.setLayer('trapezius', on) · EVAPP.layers                → chave "Trapézio" (desligada de início), itens 5, 6, 7
     parts.trapezius: strain(state, n) n = 1|2|3 · malha.userData.n · marcadores 5|6|7 · setOpacity(a)
     EVAPP.setBreathing(on, {modo: 'baixa'|'alta'}) · EVAPP.breathMode → escolha baixa × alta
     EVAPP.stateEff (estado DESENHADO)                             → é dele que saem as leituras e a frase
   Rodada 5: EVAPP.onState(fn) (o app avisa os quadros em que ele mesmo muda o estado desenhado; ao desligar a
     respiração o breath desce numa rampa de 0,7 s) → as leituras e a frase acompanham a rampa até 'parou'. Sem ele
     (app antigo), a parada é na hora, como antes.
   Rodada 7: respirando, as leituras seguem os mesmos avisos (onState 'respirar'): o número que cruza o limiar do disco
     muda no quadro em que a lâmina muda. Sem onState: 250 ms.
   Rodada 8: respirando, a frase do movimento conta o CICLO (o que muda ao inspirar, do ponto de partida ao pico, e que
     ao soltar o ar tudo volta), fixa até a pessoa mudar atalho, controle, modo ou camada (textoCiclo). O deslize de um
     atalho chama EVAPP.setState(parcial, {animado: true}): o app passa a tinta no tempo, como na respiração (app antigo
     ignora o segundo argumento).
   ============================================================================ */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const plate = $('ev-plate'), canvas = $('ev-canvas'), page = $('ev-page');
if (!plate || !canvas || !page) return;
const APP = window.EVAPP;
const DEG = Math.PI / 180;
const now = () => (window.performance && performance.now ? performance.now() : Date.now());
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);          // entra e sai suave
const calmo = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

/* ------------------------------------------------------------ sem 3D
   `rede` = o three.js nem chegou (a página foi aberta sem conexão); senão, o aparelho não abriu o WebGL. */
function semTresD(rede){
  plate.classList.add('is-fail'); plate.removeAttribute('aria-busy');
  page.classList.add('no3d');
  $('ev-fail').hidden = false;
  if (rede){ $('ev-fail-tit').textContent = 'O modelo 3D não carregou.'; $('ev-fail-txt').textContent = 'Confira a conexão e abra a página de novo.'; }
  for (const id of ['ev-sec-keys', 'ev-sec-move']) $(id).hidden = true;                // sem modelo, não há o que mexer
  for (const b of document.querySelectorAll('.leg-head')){ b.disabled = true; b.style.cursor = 'default'; const a = b.querySelector('.leg-act'); if (a) a.hidden = true; }
  for (const p of document.querySelectorAll('.leg-now')) p.hidden = true;
  $('ev-hint').hidden = true;
}
if (!APP || !APP.ready || !window.EV || !window.THREE){ semTresD(true); return; }
const webglFalhou = () => !!APP.noWebGL || (APP.errors || []).some(e => /^webgl:/.test(e));
if (webglFalhou()){ semTresD(false); return; }

/* ------------------------------------------------------- quadros sob demanda */
const anims = new Set(); let raf = 0;
function quadro(){
  raf = 0; const t = now();
  for (const a of Array.from(anims)) if (a(t) === false) anims.delete(a);
  if (anims.size) raf = requestAnimationFrame(quadro);
}
function animar(a){ anims.add(a); if (!raf) raf = requestAnimationFrame(quadro); return a; }

/* ---------------------------------------------------------- gesto de um dedo
   Numa coluna só (celular em pé) a prancha presa ocupa quase a tela inteira: se o canvas engolisse todo arraste, não
   sobraria onde rolar a página. Ali o arraste que começa na VERTICAL rola a página (`pan-y`); o que começa na
   horizontal gira o modelo e, depois de começado, o dedo pode subir e descer. Em duas colunas há a coluna do lado para
   rolar e o arraste é todo do modelo. O app respeita o `touch-action` que a página escolhe (e o app antigo punha `none`
   em linha no canvas): por isso a escolha é escrita aqui, no próprio canvas, e refeita quando o layout muda. */
function duasColunas(){ try { return getComputedStyle(page).getPropertyValue('--cols').trim() === '2'; } catch (e) { return false; } }
function gesto(){ const g = duasColunas() ? 'none' : 'pan-y'; if (canvas.style.touchAction !== g) canvas.style.touchAction = g; }
gesto();
window.addEventListener('resize', gesto);
/* Com `pan-y` o navegador só decide que o dedo está rolando a página depois de alguns pixels, e até lá o app já teria
   girado o modelo (uns 10° de inclinação a cada rolagem, e a "Vista original" aparecendo à toa). Aqui o começo do
   toque fica retido (na fase de captura, antes do canvas): se os primeiros 10 px são mais verticais, é rolagem e o
   app não vê o gesto; se são mais horizontais, o gesto é do modelo dali em diante, sem salto (o primeiro passo do app,
   que cobriria o trecho retido, é desfeito). Se o navegador não assumir a rolagem (o dedo segue além de 28 px e os
   eventos continuam chegando), o gesto volta para o modelo. Dois dedos (pinça): passa tudo. */
const toquesCanvas = new Map();
plate.addEventListener('pointerdown', e => {
  if (e.target !== canvas || e.pointerType === 'mouse') return;                        // dedo ou caneta
  const livre = toquesCanvas.size > 0 || canvas.style.touchAction !== 'pan-y';
  if (toquesCanvas.size) for (const t of toquesCanvas.values()) t.modo = 'livre';
  toquesCanvas.set(e.pointerId, {x: e.clientX, y: e.clientY, modo: livre ? 'livre' : '', desfaz: null});
}, true);
plate.addEventListener('pointermove', e => {
  const t = toquesCanvas.get(e.pointerId); if (!t || t.modo === 'livre') return;
  const dx = Math.abs(e.clientX - t.x), dy = Math.abs(e.clientY - t.y);
  if (!t.modo && Math.max(dx, dy) >= 10) t.modo = dy > dx ? 'rola' : 'livre';
  else if (t.modo === 'rola' && Math.max(dx, dy) > 28) t.modo = 'livre';
  if (t.modo === 'livre'){ try { t.desfaz = APP.getCamera(); } catch (err) { t.desfaz = null; } return; }
  e.stopPropagation();
}, true);
plate.addEventListener('pointermove', e => {                                            // depois do app: desfaz o salto do trecho retido
  const t = toquesCanvas.get(e.pointerId); if (!t || !t.desfaz) return;
  const c = t.desfaz; t.desfaz = null;
  try { APP.setCamera(c); } catch (err) { /* fica o pequeno salto */ }
});
const fimToque = e => { toquesCanvas.delete(e.pointerId); };
plate.addEventListener('pointerup', fimToque, true); plate.addEventListener('pointercancel', fimToque, true);

/* ===================================================================== câmera */
const CAMS = APP.cameras || {};
const EL_MIN = -35, EL_MAX = 89, D_MIN = 35, D_MAX = 420;                              // os mesmos limites do arraste (app.js)
const btnRef = $('ev-view-ref'), boxViews = $('ev-views');
const btnViews = Array.from(boxViews.querySelectorAll('[data-view]'));
const voltaAz = d => ((d % 360) + 540) % 360 - 180;                                    // diferença de azimute pelo caminho curto
function perto(c, v){
  if (!v) return false;
  const t = v.target || [0, 0, 0];
  return Math.abs(voltaAz(c.az - v.az)) < 0.6 && Math.abs(c.el - v.el) < 0.6 && Math.abs(c.dist - v.dist) < 1.2 &&
    Math.abs(c.fov - v.fov) < 0.3 && Math.abs((c.roll || 0) - (v.roll || 0)) < 0.4 &&
    Math.hypot(c.target[0] - t[0], c.target[1] - t[1], c.target[2] - t[2]) < 0.8;
}
let pronto = false, camAnim = null, camAlvo = '';
/* contrato novo de câmera: o próprio app faz a transição entre vistas (setCamera com {animate}) e avisa cada mudança */
const camDoApp = typeof APP.onCamera === 'function' && APP.setCamera.length >= 2;
const DO_APP = {};                                                                      // camAnim === DO_APP: a transição em curso é a do app

/* O alvo da câmera escrito como deslocamento em relação ao EIXO DO CORPO (x = 0, z = 0), nos eixos da própria câmera:
   d para a direita da tela, f para o fundo. Mudar o azimute guardando d e f gira o modelo em torno do próprio eixo — a
   coluna fica no mesmo lugar da prancha, em vez de varrer a tela em volta de um alvo que está no ombro (o da vista
   original). É assim que giram as setas do teclado e as transições entre vistas. */
function desloc(c){ const a = c.az * DEG, ca = Math.cos(a), sa = Math.sin(a), t = c.target || [0, 0, 0]; return {d: t[0] * ca - t[2] * sa, f: t[0] * sa + t[2] * ca}; }
function alvoDe(az, d, f, y){ const a = az * DEG, ca = Math.cos(a), sa = Math.sin(a); return [d * ca + f * sa, y, f * ca - d * sa]; }

/* As vistas "De trás" e "De lado" do app centram o modelo, e a cabeça cairia por baixo da legenda do canto. Aqui o alvo
   da câmera desliza para o lado o bastante para a cabeça ficar à esquerda da legenda (o tamanho do modelo não muda).
   A conta usa a caixa do crânio e a posição real da legenda na tela; é refeita quando a prancha muda de tamanho. */
const keyBox = $('ev-key');
let caixaCabeca = null, vistasCache = {};
function inicioLegenda(){                              // fração da largura do canvas onde a legenda começa (1 = não cobre o desenho)
  try {
    const k = keyBox.getBoundingClientRect(), c = canvas.getBoundingClientRect();
    if (!k.width || !c.width || k.left >= c.right - 4 || k.top >= c.bottom) return 1;
    return clamp((k.left - c.left) / c.width, 0, 1);
  } catch (e) { return 1; }
}
function vista(nome){
  const v = CAMS[nome];
  if (!v || nome === 'ref') return v;
  if (vistasCache[nome]) return vistasCache[nome];
  let r = v;
  try {
    const ini = inicioLegenda();
    if (ini < 1){
      const a = v.az * DEG, dx = Math.cos(a), dz = -Math.sin(a), t = v.target || [0, 0, 0];          // direita da tela, no mundo
      const larg = 2 * v.dist * Math.tan(v.fov * DEG / 2) * canvas.clientWidth / Math.max(1, canvas.clientHeight);
      let cab = 8;                                                                       // sem crânio: meia largura de uma cabeça
      const g = APP.parts.skull && APP.parts.skull.group;
      if (g){
        if (!caixaCabeca){ g.updateMatrixWorld(true); caixaCabeca = new window.THREE.Box3().setFromObject(g); }
        const b = caixaCabeca, m = Math.max((b.min.x - t[0]) * dx, (b.max.x - t[0]) * dx) + Math.max((b.min.z - t[2]) * dz, (b.max.z - t[2]) * dz);
        if (isFinite(m)) cab = m;
      }
      const d = clamp(cab + 1.5 - (ini - 0.5) * larg, 0, 0.2 * larg);
      if (d > 0.5) r = Object.assign({}, v, {target: [t[0] + dx * d, t[1], t[2] + dz * d]});
    }
  } catch (e) { r = v; }
  return (vistasCache[nome] = r);
}

/* Números legíveis. Contrato novo: o próprio app dimensiona os marcadores na tela (setMarkerSize: o disco mede
   3,15% da largura do canvas, nunca menos de 19 px nem mais de 26) e avisa com markerSizeManaged. Reserva (app
   antigo): ele desenha os marcadores com tamanho fixo em centímetros e, numa prancha estreita ou com a câmera longe,
   eles ficam com uns 9 px; aqui eles só AUMENTAM, até o mesmo mínimo legível, conforme o tamanho real do canvas e a
   distância da câmera. As duas coisas nunca rodam juntas. */
const marcBase = new Map();
let marcPedido = false;
function marcadoresDoApp(){
  if (typeof APP.setMarkerSize !== 'function') return false;
  if (!marcPedido){ marcPedido = true; try { APP.setMarkerSize({frac: 0.0315, minPx: 19, maxPx: 26}); } catch (e) { /* fica a reserva */ } }
  return !!APP.markerSizeManaged;
}
function ajustarMarcadores(){
  if (marcadoresDoApp()) return;
  try {
    const lista = APP.markers, h = canvas.clientHeight;
    if (!lista || !lista.length || !h) return;
    const c = APP.getCamera(), pxPorCm = h / (2 * c.dist * Math.tan(c.fov * DEG / 2));
    const minPx = clamp(canvas.clientWidth * 0.036, 22, 30);                             // lado do sprite; o disco visível tem ~87% disso
    let mudou = false;
    for (const m of lista){
      const sp = m && m.sprite; if (!sp || !sp.scale) continue;
      if (!marcBase.has(sp)) marcBase.set(sp, sp.scale.x);
      const b = marcBase.get(sp), s = clamp(minPx / pxPorCm, b, b * 3);
      if (Math.abs(sp.scale.x - s) > 0.004){ sp.scale.set(s, s, 1); mudou = true; }
    }
    if (mudou) APP.invalidate();
  } catch (e) { /* os marcadores ficam como o app os fez */ }
}
function sincVista(){
  if (!pronto) return;
  const c = APP.getCamera();
  const naRef = perto(c, CAMS.ref);
  btnRef.hidden = naRef || (!!camAnim && camAlvo === 'ref');
  plate.classList.toggle('is-away', !naRef);
  ajustarMarcadores();
  for (const b of btnViews) b.setAttribute('aria-pressed', String(camAlvo === b.dataset.view || (!camAnim && perto(c, vista(b.dataset.view)))));
}
let vistaPedida = false;
function pedirVista(){ if (vistaPedida) return; vistaPedida = true; animar(() => { vistaPedida = false; sincVista(); return false; }); }
function pararCam(){
  if (!camAnim) return;
  if (camAnim === DO_APP){ try { APP.setCamera(APP.getCamera()); } catch (e) { /* o app para sozinho no arraste */ } }   // sem {animate}: fica onde está
  else anims.delete(camAnim);
  camAnim = null; camAlvo = '';
}
/* Vai para uma vista nomeada com transição. Com o contrato novo, a transição é do app. Reserva: interpola-se aqui
   az, el, fov, roll, o deslocamento do alvo em relação ao eixo do corpo e o TAMANHO aparente (a distância sai dele e
   do fov: assim o modelo não "respira" no meio do caminho quando a vista de chegada tem outra lente). */
function irPara(nome){
  const v = vista(nome); if (!v) return;
  if (camAnim && camAlvo === nome) return;
  pararCam();
  const a = APP.getCamera(), dur = calmo() ? 0 : 650;
  if (!dur){ APP.setCamera(Object.assign({roll: 0}, v)); sincVista(); return; }
  if (camDoApp){
    const fim = () => { if (camAnim === DO_APP && camAlvo === nome){ camAnim = null; camAlvo = ''; } sincVista(); };
    camAnim = DO_APP; camAlvo = nome;
    APP.setCamera(Object.assign({roll: 0}, v), {animate: dur, done: fim});
    setTimeout(fim, dur + 300);                                                         // se o app parar a transição por conta própria
    sincVista(); return;
  }
  const daz = voltaAz(v.az - a.az), rollB = v.roll || 0, tB = v.target || [0, 0, 0];
  const hA = a.dist * Math.tan(a.fov * DEG / 2), hB = v.dist * Math.tan(v.fov * DEG / 2);
  const oA = desloc(a), oB = desloc({az: v.az, target: tB});
  const t0 = now();
  camAlvo = nome;
  camAnim = animar(t => {
    const k = clamp((t - t0) / dur, 0, 1);
    if (k >= 1){ APP.setCamera(Object.assign({roll: 0}, v)); camAnim = null; camAlvo = ''; sincVista(); return false; }
    const e = ease(k), fov = lerp(a.fov, v.fov, e), h = hA * Math.pow(hB / hA, e), az = a.az + daz * e;
    APP.setCamera({az, el: lerp(a.el, v.el, e), fov, dist: h / Math.tan(fov * DEG / 2), roll: lerp(a.roll || 0, rollB, e),
      target: alvoDe(az, lerp(oA.d, oB.d, e), lerp(oA.f, oB.f, e), lerp(a.target[1], tB[1], e))});
    sincVista();
  });
  sincVista();
}
btnRef.addEventListener('click', () => { irPara('ref'); canvas.focus({preventScroll: true}); });
for (const b of btnViews) b.addEventListener('click', () => irPara(b.dataset.view));

/* o arraste, a pinça e a roda são do app.js; aqui só se acompanha o resultado (e um arraste interrompe a transição).
   Se o app avisa as mudanças de câmera (onCamera), vale o aviso; os ouvintes abaixo ficam como reserva. */
if (typeof APP.onCamera === 'function'){ try { APP.onCamera(pedirVista); } catch (e) { /* ficam os ouvintes */ } }
let toques = 0, tap = {t: 0, x: 0, y: 0}, down = null;
canvas.addEventListener('pointerdown', e => {
  pararCam(); toques++;
  down = toques === 1 ? {t: e.timeStamp || now(), x: e.clientX, y: e.clientY, tipo: e.pointerType} : null;
});
canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) sincVista(); });
const soltou = e => {
  toques = Math.max(0, toques - 1); sincVista();
  /* dois toques rápidos no mesmo lugar voltam à vista original (o dblclick do navegador não é confiável no toque).
     A hora é a do evento (e.timeStamp), não a de quando o código rodou: um quadro lento não estraga a contagem. */
  if (e.type !== 'pointerup' || !down || down.tipo === 'mouse'){ down = null; return; }
  const t = e.timeStamp || now(), curto = t - down.t < 300 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12;
  down = null;
  if (!curto){ tap.t = 0; return; }
  if (t - tap.t < 380 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 40){ tap.t = 0; irPara('ref'); }
  else tap = {t, x: e.clientX, y: e.clientY};
};
canvas.addEventListener('pointerup', soltou); canvas.addEventListener('pointercancel', soltou);
canvas.addEventListener('wheel', () => { pararCam(); sincVista(); }, {passive: true});
/* o duplo clique é interceptado aqui (na captura, antes do app, que no contrato antigo pulava direto para a vista):
   a volta passa por irPara, com transição e com os botões de vista em dia */
plate.addEventListener('dblclick', e => { if (e.target === canvas){ e.stopPropagation(); irPara('ref'); } }, true);

/* teclado no canvas: setas giram (em torno do eixo do corpo), + e − aproximam, 0 (ou Home) volta */
function girar(c, graus){ const o = desloc(c); c.az += graus; c.target = alvoDe(c.az, o.d, o.f, c.target[1]); }
canvas.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  let daz = 0, del = 0, zoom = 1;
  switch (e.key){
    case 'ArrowLeft': daz = 6; break;
    case 'ArrowRight': daz = -6; break;
    case 'ArrowUp': del = 4; break;
    case 'ArrowDown': del = -4; break;
    case '+': case '=': zoom = 1 / 1.1; break;
    case '-': case '_': zoom = 1.1; break;
    case '0': case 'Home': e.preventDefault(); irPara('ref'); return;
    default: return;
  }
  e.preventDefault(); pararCam();
  if (zoom !== 1 && typeof APP.zoom === 'function') APP.zoom(zoom);
  else if (zoom === 1 && typeof APP.orbit === 'function') APP.orbit(daz, del);
  else {                                                                                // reserva: o app só tem getCamera/setCamera
    const c = APP.getCamera();
    if (daz) girar(c, daz);
    c.el = clamp(c.el + del, EL_MIN, EL_MAX); c.dist = clamp(c.dist * zoom, D_MIN, D_MAX);
    c.roll = Math.abs(c.roll) < 0.3 ? 0 : c.roll * 0.6;                                // como no arraste: a câmera se endireita
    APP.setCamera(c);
  }
  sincVista();
});

/* ============================================================ peças escondidas */
const MUSC = {1: 'levator', 2: 'rhomboids', 3: 'rhomboids', 4: 'serratus', 5: 'trapezius', 6: 'trapezius', 7: 'trapezius'};
const PECAS_MUSC = ['levator', 'rhomboids', 'serratus', 'trapezius'];
let corpoOn = true, sel = 0;                                                            // sel: 0 = todos; 1..7 = só aquele músculo
/* a camada do trapézio (SPEC 12): começa desligada. temTrap() = o app sabe de camadas e a peça foi construída (as peças
   ficam prontas depois deste script: pergunte de novo); `trapOn` = a chave ligada */
const temTrap = () => typeof APP.setLayer === 'function' && !!(APP.parts && APP.parts.trapezius);
let trapOn = false;
const itensVisiveis = () => trapOn ? 7 : 4;
function aplicarVisiveis(){
  const hide = [];
  if (!corpoOn) hide.push('body');
  /* "ver só este": os outros músculos somem — o trapézio também (por cima, ele tamparia o 1, o 2 e o 3). Com a camada
     desligada, pôr o trapézio no `hide` não muda nada: ele já está escondido. */
  if (sel) for (const p of PECAS_MUSC) if (p !== MUSC[sel] && APP.parts[p]) hide.push(p);
  APP.setVisible({hide});
  soUmRomboide(); soUmaParte();
}
/* Trapézio superior × médio × inferior: a peça marca cada malha (userData.n = 1, 2, 3; a do lado esquerdo é a mesma
   espelhada). "Ver só este" no 5, 6 ou 7 deixa à mostra só a parte dele e só o número dele. */
let parteSep = false;
function soUmaParte(){
  const um = sel >= 5;
  if (!um && !parteSep) return;                                                         // nada foi separado: nada a desfazer
  try {
    const g = APP.parts.trapezius && APP.parts.trapezius.group; if (!g) return;
    g.traverse(o => { if (o.isMesh && o.userData && o.userData.n) o.visible = !um || o.userData.n === sel - 4; });
    for (const m of APP.markers) if (m.part === 'trapezius' && m.sprite && m.sprite.material) m.sprite.material.opacity = um && m.def.n !== sel ? 0 : 1;
    parteSep = um; APP.invalidate();
  } catch (e) { /* fica como o app mostrou */ }
}

/* Romboide menor × maior: a peça `rhomboids` traz as duas lâminas (direita e esquerda de cada uma) no mesmo grupo.
   Para o "ver só este" mostrar uma só:
   1) se a peça marca as malhas (malha.userData.n = 2 ou 3), vale a marca;
   2) senão, descobre-se a dona de cada número pelos marcadores, cujo ponto fica sobre a sua lâmina. As malhas que
      compartilham os mesmos vértices são a mesma lâmina (a esquerda é a direita espelhada), e cada lâmina é medida
      contra o marcador e contra o ESPELHO dele no plano mediano — assim o lado esquerdo entra junto. Uma lâmina só
      ganha dono se um marcador estiver sobre ela (< 2,5 cm) e bem mais perto que o outro; se alguma ficar em dúvida,
      as duas aparecem juntas (não se arrisca mostrar anatomia errada sob o nome de um músculo). */
let romb = null;                                                                        // {2: [malhas], 3: [malhas]} · false = não separa
function separarRomboides(){
  if (romb !== null) return romb;
  romb = false;
  try {
    const grupo = APP.parts.rhomboids.group, malhas = [], r = {2: [], 3: []};
    grupo.updateMatrixWorld(true);
    grupo.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position) malhas.push(o); });
    for (const o of malhas){ const n = o.userData && o.userData.n; if (n === 2 || n === 3) r[n].push(o); }
    if (r[2].length && r[3].length) return (romb = r);                                  // 1) a peça disse quem é quem
    r[2].length = r[3].length = 0;
    const pt = {};
    for (const m of APP.markers || []) if (m.part === 'rhomboids' && m.def && (m.def.n === 2 || m.def.n === 3)) pt[m.def.n] = m.def.pos(APP.stateEff || APP.state).clone();
    if (!pt[2] || !pt[3]) return romb;
    const laminas = [];
    for (const o of malhas){
      const a = o.geometry.attributes.position; let l = null;
      for (const x of laminas) if (x.pos === a) l = x;
      if (!l) laminas.push(l = {pos: a, malhas: [], d: {2: Infinity, 3: Infinity}});
      l.malhas.push(o);
    }
    const q = new window.THREE.Vector3();
    for (const l of laminas) for (const o of l.malhas) for (const n of [2, 3]) for (const lado of [1, -1]){
      q.set(pt[n].x * lado, pt[n].y, pt[n].z); o.worldToLocal(q);
      const a = l.pos; let d2 = Infinity;
      for (let i = 0; i < a.count; i++){ const dx = a.getX(i) - q.x, dy = a.getY(i) - q.y, dz = a.getZ(i) - q.z, d = dx * dx + dy * dy + dz * dz; if (d < d2) d2 = d; }
      l.d[n] = Math.min(l.d[n], Math.sqrt(d2));
    }
    for (const l of laminas){
      const n = l.d[2] * 1.5 < l.d[3] ? 2 : l.d[3] * 1.5 < l.d[2] ? 3 : 0;
      if (n && l.d[n] < 2.5) for (const o of l.malhas) r[n].push(o);
      else if (Math.min(l.d[2], l.d[3]) < 2.5) return romb;                              // perto dos dois e sem dono claro
    }
    if (r[2].length && r[3].length) romb = r;
  } catch (e) { romb = false; }
  return romb;
}
function soUmRomboide(){
  const um = sel === 2 || sel === 3;
  if (!um && !romb) return;                                                             // nada foi separado ainda: nada a desfazer
  const r = pronto ? separarRomboides() : false; if (!r) return;
  try {
    for (const n of [2, 3]) for (const o of r[n]) o.visible = !um || sel === n;
    for (const m of APP.markers) if (m.part === 'rhomboids' && m.sprite && m.sprite.material) m.sprite.material.opacity = um && m.def.n !== sel ? 0 : 1;
    APP.invalidate();
  } catch (e) { /* fica como o app mostrou */ }
}

/* ============================================================ leitura ao vivo
   Quanto cada músculo encurtou ou alongou em relação ao repouso (comprimento das fibras, pela peça). Aparece em dois
   lugares: na legenda completa ("agora: encurtado 12%") e, em forma curta, na legenda do canto da prancha
   ("encurta 12%") — ali nos quatro músculos sempre que a escápula sai do repouso ou a cor está ligada, para a leitura
   ficar junto do desenho enquanto a pessoa mexe num controle. Com a cor ligada, o disco do número toma a cor da tinta. */
let tintOn = false;
function strainPeca(peca, st, n){                       // n (2 ou 3) pede a leitura de UM romboide, quando a peça souber dar
  try {
    const p = APP.parts[peca]; if (!p || !p.strain) return null;
    const s = Number(n ? p.strain(st, n) : p.strain(st));
    return isFinite(s) ? s : null;
  } catch (e) { return null; }
}
function strainDe(n, st, cache){                       // n: número da legenda (1..7)
  const peca = MUSC[n], parte = peca === 'rhomboids' ? n : peca === 'trapezius' ? n - 4 : 0, chave = parte ? peca + n : peca;
  if (chave in cache) return cache[chave];
  return (cache[chave] = strainPeca(peca, st, parte));
}
/* o estado de onde saem as leituras: o DESENHADO (na respiração alta os ombros sobem a cada inspiração), copiado para
   as leituras, a frase e a cor do disco saírem do mesmo instante */
function estadoVisto(){
  const s = APP.stateEff || APP.state;
  return {elev: Number(s.elev) || 0, retr: Number(s.retr) || 0, rot: Number(s.rot) || 0, breath: Number(s.breath) || 0};
}
let respOn = false, respModo = 'baixa', respParando = false;
const respAlta = () => respOn && respModo === 'alta';
/* desligada a respiração alta, os ombros ainda descem por 0,7 s (a rampa do app): até lá a prancha não está em repouso */
const altaDescendo = () => respParando && respModo === 'alta';
function frase(s){
  const pct = Math.min(99, Math.round(Math.abs(s) * 100));
  return pct < 1 ? {pct, txt: 'em repouso', curto: 'repouso', cls: ''} :
    s < 0 ? {pct, txt: 'encurtado ' + pct + '%', curto: 'encurta ' + pct + '%', cls: 'is-short'} :
    {pct, txt: 'alongado ' + pct + '%', curto: 'alonga ' + pct + '%', cls: 'is-long'};
}
const foraDoRepouso = st => Math.max(Math.abs(st.elev || 0), Math.abs(st.retr || 0), Math.abs(st.rot || 0)) > 0.005;
const ultimo = {};
const KEY = {};
for (let n = 1; n <= 7; n++){ const b = $('ev-key-' + n); if (b) KEY[n] = {btn: b, num: b.querySelector('.num'), now: $('ev-key-now-' + n), leg: $('ev-now-' + n)}; }
/* lado do limiar do disco de cada número na última leitura mostrada: −1 / 1 = encurta / alonga 3% ou mais (o disco
   pinta, a lâmina pinta), 0 = abaixo. É o que a respiração confere a cada quadro (cruzouLimiar). */
const limiar = {};
const ladoDoLimiar = s => (s === null || Math.round(Math.abs(s) * 100) < 3 ? 0 : s < 0 ? -1 : 1);
function cruzouLimiar(st, cache){
  for (let n = 1; n <= itensVisiveis(); n++) if (KEY[n] && ladoDoLimiar(strainDe(n, st, cache)) !== (limiar[n] || 0)) return true;
  return false;
}
function leituras(st, cache){
  /* fora do repouso = a escápula escolhida fora do repouso, ou a respiração alta andando (os ombros sobem e descem:
     as leituras ficam à vista o ciclo inteiro, sem piscar no fim da expiração) */
  st = st || estadoVisto(); cache = cache || {};
  const movido = foraDoRepouso(APP.state) || respAlta() || altaDescendo(), todas = movido || tintOn;
  let mudou = false;
  for (let n = 1; n <= itensVisiveis(); n++){
    if (!KEY[n]) continue;
    const s = strainDe(n, st, cache), f = s === null ? null : frase(s);
    limiar[n] = ladoDoLimiar(s);
    const mostra = !!f && (sel ? sel === n : todas);                                     // na legenda do canto
    const pinta = mostra && tintOn && f.pct >= 3 ? f.cls : '';                           // abaixo de 3% o músculo não é pintado
    const assinatura = (f ? f.txt : '-') + '|' + (mostra ? 1 : 0) + '|' + pinta;
    if (ultimo[n] === assinatura) continue;
    ultimo[n] = assinatura; mudou = true;
    const k = KEY[n];
    k.leg.hidden = !f; k.now.hidden = !mostra;
    k.btn.classList.toggle('has-read', mostra);
    k.num.className = 'num' + (pinta ? ' ' + pinta : '') + (foraN[n] ? ' is-out' : '');           // vazado: fora do desenho (rodada 9)
    if (!f) continue;
    k.leg.className = 'leg-now ' + f.cls; k.leg.lastElementChild.textContent = f.txt;
    k.now.className = 'key-now ' + f.cls; k.now.textContent = f.curto;
  }
  plate.classList.toggle('is-moved', movido);
  if (mudou) alturaLegenda();                           // a altura das linhas pode ter mudado com as leituras
}
let leituraPedida = false;
function pedirLeituras(){
  if (leituraPedida) return; leituraPedida = true;
  animar(() => { leituraPedida = false; leituras(); return false; });
}

/* =================================================================== legenda */
const itens = Array.from(document.querySelectorAll('[data-muscle]'));
function selecionar(n){
  sel = sel === n ? 0 : n;
  for (const b of itens){
    const on = Number(b.dataset.muscle) === sel;
    b.setAttribute('aria-pressed', String(on));
    const a = b.querySelector('.leg-act'); if (a) a.textContent = on ? 'mostrar todos' : 'ver só este';
  }
  keyBox.classList.toggle('has-sel', !!sel);
  aplicarVisiveis(); leituras();
  if (sel) mostrarNaLegenda(sel, false);                 // escolhido na legenda completa: a do canto mostra o mesmo item
}
for (const b of itens) b.addEventListener('click', () => selecionar(Number(b.dataset.muscle)));

/* Legenda honesta (SPEC 12 'markers', rodada 9, V4): com alguma camada ligada e os números à mostra, a linha cujo número
   NÃO está no desenho (EVAPP.markersShown / onMarkers: a decisão do app, não o quadro) mostra o número vazado e o nome
   acessível ganha "(fora do desenho nesta vista)" — nas duas legendas. Vale para 5–7 que a decisão tirou e para 1–4
   encobertos pela camada opaca. Com as camadas desligadas, a legenda é a de antes (nada muda nela). */
const FORA = ' (fora do desenho nesta vista)', foraN = {};
let mostrados = null;
const algumaCamada = () => { try { const l = APP.layers || {}; return Object.keys(l).some(k => l[k]); } catch (e) { return false; } };
function legendaHonesta(){
  const vale = !!mostrados && algumaCamada() && numerosOn();
  for (const b of itens){
    const n = Number(b.dataset.muscle), fora = vale && mostrados[n] === false, num = b.querySelector('.num');
    foraN[n] = fora;
    if (num) num.classList.toggle('is-out', fora);
    let x = b.querySelector('.fora-txt');
    if (!x && fora){
      x = document.createElement('span'); x.className = 'fora-txt'; x.textContent = FORA;
      const nome = b.querySelector('.key-name, .leg-name'); b.insertBefore(x, nome ? nome.nextSibling : null);
    }
    if (x) x.hidden = !fora;
  }
}
if (typeof APP.onMarkers === 'function') APP.onMarkers(o => { mostrados = o; legendaHonesta(); });

/* Legenda do canto com 7 itens (trapézio ligado). Ela fica presa no canto de cima, por cima do desenho: com 7 linhas
   desceria até o meio do ombro. Então a caixa não passa de onde os 4 itens de sempre terminam (medido a cada mudança
   de tamanho ou de leitura) e rola por dentro; a borda esmaece do lado em que ainda há itens. Nos layouts em que a
   legenda não fica por cima do desenho (janela larga, celular deitado) vale o CSS deles. */
const KEY_LI = n => KEY[n] && KEY[n].btn.closest('li');
/* Na respiração alta com o trapézio ligado, a janela ganha UMA linha (vai até o fim do item 5): a explicação da alta
   cita o elevador (1), os romboides (2 e 3) e o trapézio superior (5), e a legenda mostra os quatro juntos, com as
   leituras (C4-03). Fora disso, os 4 itens de sempre. */
const linhasJanela = () => trapOn && respAlta() ? 5 : 4;
let rolaveis = false, janela5 = false;
function alturaLegenda(){
  try {
    const sobre = trapOn && getComputedStyle(keyBox).position === 'absolute', liN = KEY_LI(linhasJanela());
    if (sobre && liN){
      const h = Math.ceil(liN.offsetTop + liN.offsetHeight);
      if (keyBox.style.maxHeight !== h + 'px') keyBox.style.maxHeight = h + 'px';
    } else if (keyBox.style.maxHeight) keyBox.style.maxHeight = '';
    const rola = trapOn && keyBox.scrollHeight > keyBox.clientHeight + 2;
    if (rola !== rolaveis){ rolaveis = rola; keyBox.classList.toggle('is-scroll', rola); }
    if (legAlvo) mostrarNaLegenda(legAlvo.n, legAlvo.topo, true);                        // as linhas mudaram de altura: o item pedido continua à vista
    bordasLegenda();
  } catch (e) { /* fica a legenda como o CSS a pôs */ }
}
function bordasLegenda(){
  const sobe = rolaveis && keyBox.scrollTop > 2, desce = rolaveis && keyBox.scrollTop + keyBox.clientHeight < keyBox.scrollHeight - 2;
  keyBox.classList.toggle('fade-up', sobe); keyBox.classList.toggle('fade-down', desce);
}
keyBox.addEventListener('scroll', bordasLegenda, {passive: true});
/* rola a legenda do canto (só ela, nunca a página) até o item n aparecer inteiro; `topo` = pôr o item no alto. O pedido
   fica valendo (legAlvo) enquanto as leituras mudam a altura das linhas, até a pessoa rolar a legenda com a mão. */
let legAlvo = null, sobra = 0;
for (const ev of ['pointerdown', 'wheel', 'touchstart', 'keydown']) keyBox.addEventListener(ev, () => { legAlvo = null; }, {passive: true});
/* `sobra`: espaço em branco posto embaixo da lista (padding) para a janela poder começar no início de um item */
function porSobra(px){
  if (px === sobra) return;
  keyBox.style.paddingBottom = '';
  if (px > 0){ const base = parseFloat(getComputedStyle(keyBox).paddingBottom) || 0; keyBox.style.paddingBottom = (base + px) + 'px'; }
  sobra = px;
}
function mostrarNaLegenda(n, topo, ja){
  legAlvo = trapOn ? {n, topo} : null;
  const li = KEY_LI(n); if (!li || !rolaveis) return;
  const v = keyBox.scrollTop, h = keyBox.clientHeight, k0 = keyBox.getBoundingClientRect().top + keyBox.clientTop;
  const ini = el => el.getBoundingClientRect().top - k0 + v;                             // posição dentro da caixa, em qualquer layout
  const a = ini(li), b = a + li.getBoundingClientRect().height, max = keyBox.scrollHeight - h - sobra;   // fim da rolagem sem a sobra
  let alvo = topo ? a : a < v ? a : b > v + h ? b - h : v, px = 0;
  if (alvo <= ini(KEY_LI(1)) + 1) alvo = 0;                                              // o 1º item no alto: a rolagem volta ao começo (sem esmaecer o nome dele)
  /* O item pedido no alto não chega lá (está entre os últimos): a rolagem pararia no meio de um item acima dele, com o
     título cortado sob o esmaecido (C4-20). Então a janela começa no início de um item — o primeiro, de n para cima, que
     fica no fim da rolagem ou abaixo dele — e a lista ganha embaixo a sobra exata para chegar lá: do item escolhido
     ao último, tudo inteiro. */
  if (topo && a > max + 1){
    for (let k = n; k >= 1; k--){ const l = KEY_LI(k); if (!l || l.hidden) continue; const x = ini(l); if (x >= max - 1) alvo = x; else break; }
    px = Math.max(0, Math.ceil(alvo - max));
  }
  porSobra(px);
  /* sempre pede (mesmo já estando lá): um pedido novo vence o deslize que ainda estiver em curso */
  if (ja){ if (Math.abs(keyBox.scrollTop - alvo) > 1) keyBox.scrollTop = alvo; return; }   // reajuste: sem deslize
  try { keyBox.scrollTo({top: alvo, behavior: calmo() ? 'auto' : 'smooth'}); } catch (e) { keyBox.scrollTop = alvo; }
}
/* a janela de 4 ou 5 linhas acompanha a respiração alta com o trapézio: ao abrir a quinta linha, a legenda mostra 1 a 5
   (ou o item escolhido em "ver só este"); ao fechar, volta a valer o último pedido (legAlvo) */
function sincJanela(){
  const cinco = linhasJanela() === 5;
  if (cinco === janela5) return;
  janela5 = cinco; alturaLegenda();
  if (cinco) mostrarNaLegenda(sel || 1, !sel);
}

/* ==================================================================== chaves */
function chave(id, inicial, fn){
  const b = $(id); let on = inicial;
  b.setAttribute('aria-pressed', String(on));
  const muda = v => { on = !!v; b.setAttribute('aria-pressed', String(on)); fn(on); };
  b.addEventListener('click', () => muda(!on));
  const ler = () => on;
  ler.set = v => { if (!!v !== on) muda(v); };                                          // ligar/desligar pelo código (atalhos)
  return ler;
}
const numerosOn = chave('ev-t-num', true, on => { APP.setMarkers(on); legendaHonesta(); });
chave('ev-t-body', true, on => { corpoOn = on; aplicarVisiveis(); });

/* Respirar: baixa (costelas; a de sempre) ou alta (os ombros sobem a cada inspiração). A escolha aparece com a
   respiração ligada; trocar com ela andando não reinicia o ciclo (o app faz a passagem aos poucos). Enquanto a
   respiração anda, as leituras seguem os quadros do app (ver respQuadro; app antigo, sem onState: a cada 250 ms) e a
   frase conta o ciclo inteiro, fixa até a pessoa mudar alguma coisa (textoCiclo, rodada 8). */
let respTimer = 0, paradaTimer = 0, ultVivo = 0;
const boxResp = $('ev-breath'), btnModos = Array.from(document.querySelectorAll('[data-modo]'));
function vivo(){
  ultVivo = now();
  const st = estadoVisto();
  leituras(st);
  if (!estAnim) dizer(st, atalhoAtual());
}
function mostrarModo(){
  for (const b of btnModos) b.setAttribute('aria-pressed', String(b.dataset.modo === respModo));
  $('ev-b-txt-baixa').hidden = respModo !== 'baixa';
  $('ev-b-txt-alta').hidden = respModo !== 'alta';
}
/* Desligar a respiração: o app desce o breath até 0 numa rampa de 0,7 s e avisa cada quadro (onState). As leituras
   seguem a rampa (respQuadro) e, no último quadro ('parou'), as leituras e a frase ficam com o repouso de verdade — sem
   isso elas congelariam no primeiro quadro da rampa ("encurta 3%" com o modelo já parado). App sem onState: na hora. */
const avisaEstado = typeof APP.onState === 'function';
function fimParada(){
  clearTimeout(paradaTimer); paradaTimer = 0;
  if (respOn || !respParando) return;                                                 // religou no meio, ou já acabou
  respParando = false;
  if (say) say.setAttribute('aria-live', 'polite');
  soltarFrase(); vivo();
}
/* Respirando, com o app que avisa os quadros (onState; rodada 7, C6-04): as leituras seguem o QUADRO do app, não um
   relógio à parte. A cada quadro confere se algum número cruzou o limiar do disco (3% arredondado: o disco muda de cor
   e a lâmina começa a pintar) e, se cruzou, refaz as leituras ali mesmo, no quadro em que a lâmina muda; fora disso,
   refaz a cada ~250 ms, como antes. A frase do movimento não segue os quadros (rodada 8, C7-10): respirando, ela conta o
   ciclo inteiro (textoCiclo) e só muda quando a pessoa muda alguma coisa. Na rampa de parada as leituras seguem igual e
   a frase espera o último quadro ('parou') para voltar à do estado parado. */
function respQuadro(){
  const st = estadoVisto(), cache = {}, t = now();
  if (cruzouLimiar(st, cache) || t - ultVivo >= 240){ ultVivo = t; leituras(st, cache); }
}
if (avisaEstado){
  try {
    APP.onState((st, origem) => {
      if (origem === 'respirar'){ if (respOn) respQuadro(); return; }
      if (respOn || !respParando) return;
      if (origem === 'parou') fimParada();
      else respQuadro();
    });
  } catch (e) { /* fica a parada na hora */ }
}
const respirar = chave('ev-t-breath', false, on => {
  respOn = on;
  if (typeof APP.breathMode === 'string') APP.setBreathing(on, on ? {modo: respModo} : undefined);
  else APP.setBreathing(on);                                                           // app antigo: só a baixa
  boxResp.hidden = !on || typeof APP.breathMode !== 'string';
  clearInterval(respTimer); respTimer = 0;
  if (on){
    respParando = false; clearTimeout(paradaTimer); paradaTimer = 0;
    if (say) say.setAttribute('aria-live', 'polite');                                   // a frase do ciclo é fixa: pode ser anunciada (rodada 8)
    if (!avisaEstado) respTimer = setInterval(vivo, 250);                              // app antigo: leituras e frase a cada 250 ms, só enquanto ligada
    reservarFrase(); pedirDizer();                                                      // a frase do ciclo
  } else {
    respParando = true;                                                                 // a frase guarda a altura até a rampa acabar
    if (avisaEstado) paradaTimer = setTimeout(fimParada, 1500);                         // se o 'parou' não vier, fecha assim mesmo
    else fimParada();
    pedirLeituras();
  }
  sincJanela();
});
for (const b of btnModos) b.addEventListener('click', () => {
  if (respModo === b.dataset.modo) return;
  respModo = b.dataset.modo; mostrarModo();
  if (respOn) APP.setBreathing(true, {modo: respModo});
  pedirLeituras(); pedirDizer(); reservarFrase(); sincJanela();
});
mostrarModo();

/* as amostras de cor da página seguem as cores finais da tinta, quando o app as publica (em sRGB) */
function coresDaTinta(){
  try {
    const c = APP.tintColors, cor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    if (!c) return;
    if (cor(c.short)) page.style.setProperty('--tint-red', c.short);
    if (cor(c.long)) page.style.setProperty('--tint-blue', c.long);
  } catch (e) { /* ficam as amostras do shell.html */ }
}
const corOn = chave('ev-t-tint', false, on => { tintOn = on; APP.setTint(on); coresDaTinta(); $('ev-tint-key').hidden = !on; leituras(); });

/* Trapézio: a camada de cima (SPEC 12). Ligado, aparecem o trapézio no desenho, os itens 5, 6 e 7 nas duas legendas,
   a opção de deixá-lo transparente e a nota de que ele cobre o 1, o 2 e o 3 (o app apaga esses números onde ele os
   cobre). Desligado, a página volta a ser a de antes. */
const ROTULO = canvas.getAttribute('aria-label') || '';
const btnTrap = $('ev-t-trap'), btnBaixo = $('ev-t-under');
const trapezio = chave('ev-t-trap', false, on => {
  trapOn = on;
  if (!on && sel >= 5) selecionar(sel);                                                 // "ver só este" de uma parte que some: volta a todos
  if (typeof APP.setLayer === 'function') APP.setLayer('trapezius', on);               // antes de a peça existir o app guarda o pedido
  for (const el of document.querySelectorAll('.trap')) el.hidden = !on;
  btnBaixo.hidden = !on; $('ev-trap-note').hidden = !on; keyBox.classList.toggle('has-trap', on);
  $('ev-under-note').hidden = !(on && transparente()); legendaHonesta();             // rodada 9 (V4)
  if (sel && sel < 5) aplicarVisiveis();                                                // "ver só este" de 1 a 4 continua só com ele
  canvas.setAttribute('aria-label', on ? ROTULO.replace('e o serrátil anterior.', 'e o serrátil anterior, com o trapézio por cima.') : ROTULO);
  for (let n = 5; n <= 7; n++) delete ultimo[n];
  const off = $('ev-b-trap-off'); if (off) off.hidden = on;                             // a explicação da alta diz se o trapézio está desligado
  leituras(); pedirDizer(); reservarFrase();
  janela5 = linhasJanela() === 5;
  /* ligado: a legenda mostra 4 a 7 (1 a 3 ficam encobertos); com um item escolhido em "ver só este", esse item continua
     à vista (C4-05); na respiração alta, 1 a 5 (os que a explicação cita) */
  if (on){ alturaLegenda(); if (sel) mostrarNaLegenda(sel, false); else if (janela5) mostrarNaLegenda(1, true); else mostrarNaLegenda(4, true); }
  else { legAlvo = null; porSobra(0); alturaLegenda(); keyBox.scrollTop = 0; }
  vistasCache = {};
});
const transparente = chave('ev-t-under', false, on => {
  try { APP.parts.trapezius.setOpacity(on ? 0.4 : 1); } catch (e) { /* fica opaco */ }
  $('ev-under-note').hidden = !(on && trapOn);                                           // os números do trapézio saem do desenho (rodada 9, V2)
  if (on){ if (sel) mostrarNaLegenda(sel, false); else mostrarNaLegenda(1, true); }     // transparente: 1 a 3 voltam ao desenho
});
/* "Ver na prancha" (respiração alta): prepara a prancha para o que a explicação descreve — todos os músculos e os
   números à mostra, a escápula em repouso (só a respiração a move), a vista original, o trapézio transparente e a cor —
   e a legenda mostra 1 a 5: a cada inspiração o elevador e os romboides ficam vermelhos por baixo do véu do trapézio, e
   o trapézio superior ganha um contorno vermelho (com a lâmina translúcida, a cor dela fica só na borda). */
$('ev-b-show').addEventListener('click', () => {
  if (sel) selecionar(sel);
  numerosOn.set(true);
  trapezio.set(true); transparente.set(true); corOn.set(true);
  if (atalhoAtual() !== 'rest') moverPara(Object.assign({}, PRESETS.rest), 'rest');
  if (!perto(APP.getCamera(), CAMS.ref)) irPara('ref');
  alturaLegenda(); mostrarNaLegenda(1, true);
});

/* ========================================================== mover a escápula */
const EIXOS = {
  elev: {min: -1, pos: 'sobe', neg: 'desce'},
  retr: {min: -1, pos: 'junta', neg: 'afasta'},
  rot: {min: 0, pos: 'gira', neg: ''}
};
const PRESETS = {
  rest: {elev: 0, retr: 0, rot: 0},
  shrug: {elev: 1, retr: 0.1, rot: 0.1},
  retract: {elev: 0, retr: 1, rot: 0},
  push: {elev: 0, retr: -1, rot: 0.25},
  raise: {elev: 0.35, retr: 0, rot: 1},
  tense: {elev: 0.6, retr: 0.15, rot: 0}                 // ombros tensos: escápula elevada e um pouco puxada para trás (liga o trapézio)
};
/* A frase viva embaixo dos atalhos: quem faz o movimento. Ela cita exatamente os músculos que a legenda mostra com
   3% ou mais (os mesmos que a cor pinta), cada romboide pela sua própria leitura (2 menor, 3 maior; "os romboides"
   só quando os dois caem do mesmo lado). Cada atalho tem a sua oração escrita à mão (quem encurta e o que isso faz
   com a escápula); ela só aparece quando bate com as leituras mostradas: todos os da lista dela encurtam 3% ou mais
   e nenhum outro encurta 3% ou mais. Quem alonga vem sempre das leituras. Senão — e fora dos atalhos, nos controles
   deslizantes — entra a frase montada só com as leituras: a página nunca diz o contrário do que a legenda mostra,
   qualquer que seja a cinemática.
   Com o trapézio ligado, as três partes dele (5, 6, 7) entram na conta como músculos à parte, e cada atalho tem a
   sua oração para essa legenda de 7 itens (DIZ7), com a mesma regra. Na frase montada, duas ou três partes que caem
   do mesmo lado viram "as partes superior e média do trapézio" / "as três partes do trapézio". */
const DIZ = {
  rest: {txt: 'Em repouso. Escolha um movimento e veja na prancha quem encurta e quem alonga.'},
  shrug: {faz: 'O elevador e os romboides encurtam e sobem a escápula', curto: [1, 2, 3]},
  retract: {faz: 'Os romboides encurtam e puxam a escápula para a coluna', curto: [2, 3]},
  push: {faz: 'O serrátil encurta e leva a escápula para a frente', curto: [4]},
  raise: {faz: 'O serrátil encurta e gira a escápula para cima', curto: [4]},
  tense: {faz: 'O elevador e os romboides encurtam e seguram a escápula no alto e para trás', curto: [1, 2, 3]}
};
const DIZ7 = {
  shrug: {faz: 'O elevador, os romboides e o trapézio superior encurtam e sobem a escápula', curto: [1, 2, 3, 5]},
  retract: {faz: 'Os romboides e as três partes do trapézio encurtam e puxam a escápula para a coluna', curto: [2, 3, 5, 6, 7]},
  push: {faz: 'O serrátil encurta e leva a escápula para a frente', curto: [4]},
  raise: {faz: 'O serrátil e as partes superior e média do trapézio encurtam enquanto a escápula gira para cima', curto: [4, 5, 6]},
  tense: {faz: 'O elevador, os romboides e as partes superior e média do trapézio encurtam e seguram a escápula no alto e para trás', curto: [1, 2, 3, 5, 6]}
};
const QUEM = {1: 'o elevador', 2: 'o romboide menor', 3: 'o romboide maior', 4: 'o serrátil', 5: 'o trapézio superior', 6: 'o trapézio médio', 7: 'o trapézio inferior'};
const PARTE = {5: 'superior', 6: 'média', 7: 'inferior'};
const QUASE = 'Quase em repouso: ninguém encurta nem alonga muito.';
const CITA = 3;                                         // % mostrado a partir do qual o músculo entra na frase (e é pintado)
const say = $('ev-move-say');
function oracao(quem, um, varios){                      // "o elevador e os romboides encurtam" · "o romboide maior alonga"
  if (!quem.length) return '';
  const juntos = quem.includes(2) && quem.includes(3), trap = quem.filter(i => i >= 5), n = [];
  let plural = juntos;
  for (const i of quem){
    if (juntos && i === 3) continue;
    if (i >= 5 && trap.length > 1){                     // duas ou três partes do trapézio do mesmo lado: um só sujeito, no plural
      if (i === trap[0]) n.push(trap.length === 3 ? 'as três partes do trapézio' : 'as partes ' + PARTE[trap[0]] + ' e ' + PARTE[trap[1]] + ' do trapézio');
      plural = true; continue;
    }
    n.push(juntos && i === 2 ? 'os romboides' : QUEM[i]);
  }
  plural = plural || n.length > 1;
  return (n.length < 2 ? n[0] : n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1]) + ' ' + (plural ? varios : um);
}
function textoDe(st, nome){                            // a frase para o estado desenhado `st` (sem mexer na página)
  const cache = {}, curtos = [], longos = [];
  for (let i = 1; i <= itensVisiveis(); i++){           // a mesma leitura e o mesmo arredondamento da legenda
    const s = strainDe(i, st, cache); if (s === null) continue;
    const f = frase(s); if (f.pct < CITA) continue;
    (s < 0 ? curtos : longos).push(i);
  }
  const alongam = oracao(longos, 'alonga', 'alongam'), d = (trapOn ? DIZ7 : DIZ)[nome];
  if (nome === 'rest' && !curtos.length && !longos.length) return respAlta() || altaDescendo() ? QUASE : DIZ.rest.txt;   // respirando alto, "em repouso" não cabe
  if (d && d.curto && d.curto.length === curtos.length && d.curto.every(i => curtos.includes(i))) return d.faz + (alongam ? '; ' + alongam : '') + '.';
  const t = [oracao(curtos, 'encurta', 'encurtam'), alongam].filter(Boolean).join('; ');
  return t ? t.charAt(0).toUpperCase() + t.slice(1) + '.' : QUASE;
}
/* A FRASE NA RESPIRAÇÃO (rodada 8, C7-10). Trocando só no pico e no vale, a frase contava o último extremo e ficava meio
   ciclo atrasada ("Quase em repouso" com os discos vermelhos na subida). Respirando, ela agora conta o CICLO e fica fixa
   enquanto o atalho (ou os controles), o modo e a camada não mudam: o que muda ao inspirar e que, ao soltar o ar, tudo
   volta ao ponto de partida. A conta usa as MESMAS leituras arredondadas da legenda em dois estados — o ponto de
   partida (o estado escolhido, breath 0) e o pico (breath 1; na alta, com a subida dos ombros pela regra do app: elev +
   0,45, sem passar de 1). O número que acende entre os dois entra como "encurta"/"alonga"; o que apaga, como "deixa de
   encurtar/alongar"; o que troca de lado, como "passa a …"; um número aceso nos dois só entra se a leitura CRESCER 3
   pontos ou mais ("encurta mais", "alonga mais"); o que só DIMINUI 3 pontos ou mais com o disco aceso ("alonga menos")
   entra só quando não há mais nada a dizer (a frase fica curta: a legenda mostra o número). "Estes músculos mal mudam
   de comprimento" só quando nenhuma leitura muda 3 pontos. Só contam os números da legenda (o trapézio só com a camada
   ligada). Ao desligar, no fim da rampa de parada volta a frase do estado parado (fimParada). */
const ALTA_SOBE = 0.45;                                 // a regra da respiração alta do app (EVAPP: elev + 0,45 × breath)
const lido = s => { const p = s === null ? 0 : Math.min(99, Math.round(Math.abs(s) * 100)); return {p, lado: p < CITA ? 0 : s < 0 ? -1 : 1}; };
const VERBOS = [['enc', 'encurta', 'encurtam'], ['encM', 'encurta mais', 'encurtam mais'], ['pEnc', 'passa a encurtar', 'passam a encurtar'],
  ['alo', 'alonga', 'alongam'], ['aloM', 'alonga mais', 'alongam mais'], ['pAlo', 'passa a alongar', 'passam a alongar'],
  ['dEnc', 'deixa de encurtar', 'deixam de encurtar'], ['dAlo', 'deixa de alongar', 'deixam de alongar']];
const MENOS = [['encm', 'encurta menos', 'encurtam menos'], ['alom', 'alonga menos', 'alongam menos']];
const juntaOracoes = partes => partes.length < 2 ? partes[0] || '' : partes.slice(0, -1).join(', ') + ' e ' + partes[partes.length - 1];
function textoCiclo(base){                              // a frase do ciclo a partir do estado escolhido `base`
  const alta = respModo === 'alta' && typeof APP.breathMode === 'string', e0 = Number(base.elev) || 0;
  const ini = {elev: e0, retr: Number(base.retr) || 0, rot: Number(base.rot) || 0, breath: 0};
  const pico = Object.assign({}, ini, {elev: alta ? e0 + Math.max(0, Math.min(ALTA_SOBE, 1 - e0)) : e0, breath: 1});
  const c0 = {}, c1 = {}, G = {}, poe = (k, n) => (G[k] || (G[k] = [])).push(n);
  for (let n = 1; n <= itensVisiveis(); n++){
    const a = lido(strainDe(n, ini, c0)), b = lido(strainDe(n, pico, c1));
    if (!a.lado && b.lado) poe(b.lado < 0 ? 'enc' : 'alo', n);                           // acende no pico
    else if (a.lado && !b.lado) poe(a.lado < 0 ? 'dEnc' : 'dAlo', n);                    // apaga no pico
    else if (a.lado && b.lado !== a.lado) poe(b.lado < 0 ? 'pEnc' : 'pAlo', n);          // troca de lado
    else if (a.lado && b.p - a.p >= 3) poe(a.lado < 0 ? 'encM' : 'aloM', n);             // aceso nos dois, cresce 3 pontos ou mais
    else if (a.lado && a.p - b.p >= 3) poe(a.lado < 0 ? 'encm' : 'alom', n);             // aceso nos dois, diminui 3 pontos ou mais
  }
  const em = L => L.filter(v => G[v[0]]).map(v => oracao(G[v[0]], v[1], v[2]));
  const lista = juntaOracoes(em(VERBOS)) || juntaOracoes(em(MENOS)), mal = 'estes músculos mal mudam de comprimento';
  if (alta && pico.elev - e0 > 0.005) return 'A cada inspiração os ombros sobem' + (e0 > 0.05 ? ' ainda mais' : '') + (lista ? ': ' + lista : ', mas ' + mal) + '; ao soltar o ar, voltam ao ponto de partida.';
  if (alta) return 'Os ombros já estão no alto e não têm para onde subir: a cada inspiração só as costelas se abrem, e ' + (lista || mal) + '; ao soltar o ar, tudo volta ao ponto de partida.';
  return 'A cada inspiração as costelas se abrem e a escápula ' + (lista ? 'se mexe um pouco: ' + lista : 'fica quase parada: ' + mal) + '; ao soltar o ar, tudo volta ao ponto de partida.';
}
/* a frase da página: respirando (e até o fim da rampa de parada), a do ciclo a partir de `base` (o estado escolhido;
   moverPara passa o alvo do atalho); parado, a do estado desenhado `st` */
function dizer(st, nome, base){
  if (!say) return;
  const txt = respOn || respParando ? textoCiclo(base || APP.state) : textoDe(st, nome);
  if (say.textContent !== txt) say.textContent = txt;
  if (reservaH && say.offsetHeight > reservaH + 0.5) fixarReserva(say.offsetHeight);   // catraca: uma frase não prevista, mais alta
}
/* A frase não pula durante a respiração (C4-06). Enquanto a respiração anda — e até a rampa de parada terminar —, a
   frase guarda uma altura reservada, medida antes num molde invisível da mesma largura. Desde a rodada 8 a frase
   respirando é uma só (a do ciclo, textoCiclo), então a reserva é a altura dela; se ainda assim sair uma mais alta, a
   reserva sobe até ela e fica. A reserva só muda quando a pessoa muda alguma coisa (atalho, controle, modo, camada,
   largura). */
let reservaH = 0, molde = null, minCss = 0, reservaPedida = 0;
function fixarReserva(h){
  reservaH = Math.ceil(h);
  const v = reservaH > minCss + 0.5 ? reservaH + 'px' : '';
  if (say.style.minHeight !== v) say.style.minHeight = v;
}
function soltarFrase(){
  clearTimeout(reservaPedida); reservaPedida = 0;
  reservaH = 0; if (say && say.style.minHeight) say.style.minHeight = '';
}
/* (rodada 8) respirando, a frase é UMA só — a do ciclo (textoCiclo) —, então a reserva é a altura dela */
function frasesDoCiclo(base){ return [textoCiclo(base)]; }
function reservarFrase(base, nome){
  clearTimeout(reservaPedida); reservaPedida = 0;
  if (!say) return;
  if (!respOn && !respParando){ soltarFrase(); return; }
  try {
    if (!molde){
      say.style.minHeight = ''; minCss = parseFloat(getComputedStyle(say).minHeight) || 0;
      molde = say.cloneNode(false);
      for (const a of ['id', 'role', 'aria-live']) molde.removeAttribute(a);
      molde.setAttribute('aria-hidden', 'true');
      say.parentNode.appendChild(molde);
    }
    const w = say.getBoundingClientRect().width;
    if (!(w > 0)){ soltarFrase(); return; }                                              // frase fora da tela (sem 3D): nada a reservar
    molde.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;min-height:0;width:' + w + 'px';
    let h = 0;
    for (const t of frasesDoCiclo(base || APP.state)){ molde.textContent = t; h = Math.max(h, molde.getBoundingClientRect().height); }
    molde.textContent = ''; molde.style.cssText = 'display:none';
    fixarReserva(h);
  } catch (e) { soltarFrase(); }
}
function pedirReserva(){                               // nos controles deslizantes: uma vez, quando o arraste para
  if (!respOn && !respParando) return;
  clearTimeout(reservaPedida); reservaPedida = setTimeout(() => reservarFrase(), 140);
}
const btnPresets = Array.from(document.querySelectorAll('[data-preset]'));
for (const k in EIXOS){ EIXOS[k].el = $('ev-' + k); EIXOS[k].out = $('ev-' + k + '-out'); }
const bate = (st, p) => Math.abs(st.elev - p.elev) < 0.006 && Math.abs(st.retr - p.retr) < 0.006 && Math.abs(st.rot - p.rot) < 0.006;
function atalhoAtual(){ const st = APP.state; for (const nome in PRESETS) if (bate(st, PRESETS[nome])) return nome; return ''; }
function sincControles(){
  const st = APP.state;
  for (const k in EIXOS){
    const x = EIXOS[k], v = clamp(Number(st[k]) || 0, x.min, 1), f = (v - x.min) / (1 - x.min), f0 = (0 - x.min) / (1 - x.min);
    if (Number(x.el.value) !== v) x.el.value = String(v);
    x.el.style.setProperty('--lo', Math.min(f, f0).toFixed(4)); x.el.style.setProperty('--hi', Math.max(f, f0).toFixed(4));
    const pct = Math.round(Math.abs(v) * 100), txt = pct < 1 ? 'repouso' : (v > 0 ? x.pos : x.neg) + ' ' + pct + '%';
    if (x.out.textContent !== txt) x.out.textContent = txt;
    x.el.setAttribute('aria-valuetext', txt);
  }
  for (const b of btnPresets) b.setAttribute('aria-pressed', String(bate(st, PRESETS[b.dataset.preset])));
}
let estAnim = null;
function pararEstado(){ if (estAnim){ anims.delete(estAnim); estAnim = null; } }
function moverPara(alvo, nome){
  pararEstado();
  const de = {elev: APP.state.elev, retr: APP.state.retr, rot: APP.state.rot}, dur = calmo() ? 0 : 700, t0 = now();
  const v = estadoVisto(), sobe = Math.max(0, v.elev - (Number(APP.state.elev) || 0));   // o que a respiração alta soma agora
  if (respOn || respParando) reservarFrase(alvo, nome);                                 // respirando: a altura reservada já é a do ciclo que vem
  dizer({elev: alvo.elev + Math.min(sobe, Math.max(0, 1 - alvo.elev)), retr: alvo.retr, rot: alvo.rot, breath: v.breath}, nome, alvo);   // a frase já fala do movimento que começa (respirando: o ciclo a partir do alvo)
  const passo = dur ? {animado: true} : undefined;                                        // transição animada: a tinta acompanha no tempo (o app)
  estAnim = animar(t => {
    const k = dur ? clamp((t - t0) / dur, 0, 1) : 1, e = ease(k);
    APP.setState(k >= 1 ? alvo : {elev: lerp(de.elev, alvo.elev, e), retr: lerp(de.retr, alvo.retr, e), rot: lerp(de.rot, alvo.rot, e)}, passo);
    sincControles(); leituras();
    if (k >= 1){ estAnim = null; dizer(estadoVisto(), nome); return false; }                // e no fim confere com as leituras que ficaram
  });
}
for (const b of btnPresets) b.addEventListener('click', () => {
  const nome = b.dataset.preset;
  if (nome === 'tense') trapezio.set(true);                                             // "Ombros tensos" mostra o trapézio superior encurtado
  moverPara(Object.assign({}, PRESETS[nome]), nome);
});
/* no teclado cada seta anda 5% (o passo fino de 1% é para o arraste) e Page Up / Page Down andam 25% */
const PASSOS = new Map([['ArrowRight', 0.05], ['ArrowUp', 0.05], ['ArrowLeft', -0.05], ['ArrowDown', -0.05], ['PageUp', 0.25], ['PageDown', -0.25]]);
let dizerPedido = false;
function pedirDizer(){
  if (dizerPedido) return; dizerPedido = true;
  animar(() => { dizerPedido = false; if (!estAnim) dizer(estadoVisto(), atalhoAtual()); return false; });
}
for (const k in EIXOS){
  const el = EIXOS[k].el, min = EIXOS[k].min;
  const mexer = v => { pararEstado(); const o = {}; o[k] = clamp(v, min, 1); APP.setState(o); sincControles(); pedirLeituras(); pedirDizer(); pedirReserva(); };
  el.addEventListener('input', () => mexer(Number(el.value) || 0));
  el.addEventListener('keydown', e => {
    const passo = PASSOS.get(e.key);
    if (!passo || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    mexer(Math.round(((Number(el.value) || 0) + passo) * 20) / 20);                    // cai sempre num múltiplo de 5%
  });
}

/* ================================================================== montagem */
const barra = $('ev-bar'), faixa = $('ev-loading');
const total = Math.max(1, Object.keys((window.EV && window.EV.parts) || {}).length);
function progresso(f){ barra.style.transform = 'scaleX(' + clamp(f, 0.04, 1).toFixed(3) + ')'; }
progresso(Object.keys(APP.timings || {}).length / total);                               // o app já pode ter começado
APP.onProgress = f => { progresso(f); aplicarVisiveis(); ajustarMarcadores(); };       // peça nova: segue o que já foi escolhido
APP.setMarkers(numerosOn());
sincControles();
APP.ready.then(() => {
  if (webglFalhou()){ semTresD(false); return; }
  pronto = true;
  plate.removeAttribute('aria-busy');
  progresso(1); faixa.classList.add('is-done');
  setTimeout(() => { faixa.hidden = true; }, calmo() ? 0 : 380);
  boxViews.hidden = false;
  gesto(); coresDaTinta();
  if (!temTrap()){ trapezio.set(false); btnTrap.hidden = true; }                       // sem a peça (ou app antigo): a página de antes
  else if (transparente()) APP.parts.trapezius.setOpacity(0.4);
  APP.setMarkers(numerosOn()); aplicarVisiveis(); sincControles(); leituras(); sincVista();
  const mudouTamanho = () => { vistasCache = {}; gesto(); ajustarMarcadores(); sincVista(); alturaLegenda(); pedirReserva(); };
  if (window.ResizeObserver) new ResizeObserver(mudouTamanho).observe(canvas); else window.addEventListener('resize', mudouTamanho);
  canvas.addEventListener('webglcontextrestored', () => { try { APP.setState({}); APP.invalidate(); } catch (e) { /* o app redesenha no próximo quadro */ } });
});
})();
