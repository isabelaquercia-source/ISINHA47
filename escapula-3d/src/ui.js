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
const MUSC = {1: 'levator', 2: 'rhomboids', 3: 'rhomboids', 4: 'serratus'};
const PECAS_MUSC = ['levator', 'rhomboids', 'serratus'];
let corpoOn = true, sel = 0;                                                            // sel: 0 = todos; 1..4 = só aquele músculo
function aplicarVisiveis(){
  const hide = [];
  if (!corpoOn) hide.push('body');
  if (sel) for (const p of PECAS_MUSC) if (p !== MUSC[sel]) hide.push(p);
  APP.setVisible({hide});
  soUmRomboide();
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
    for (const m of APP.markers || []) if (m.part === 'rhomboids' && m.def && (m.def.n === 2 || m.def.n === 3)) pt[m.def.n] = m.def.pos(APP.state).clone();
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
function strainDe(n, st, cache){
  const peca = MUSC[n], umRomboide = peca === 'rhomboids', chave = umRomboide ? peca + n : peca;
  if (chave in cache) return cache[chave];
  return (cache[chave] = strainPeca(peca, st, umRomboide ? n : 0));
}
function frase(s){
  const pct = Math.min(99, Math.round(Math.abs(s) * 100));
  return pct < 1 ? {pct, txt: 'em repouso', curto: 'repouso', cls: ''} :
    s < 0 ? {pct, txt: 'encurtado ' + pct + '%', curto: 'encurta ' + pct + '%', cls: 'is-short'} :
    {pct, txt: 'alongado ' + pct + '%', curto: 'alonga ' + pct + '%', cls: 'is-long'};
}
const foraDoRepouso = st => Math.max(Math.abs(st.elev || 0), Math.abs(st.retr || 0), Math.abs(st.rot || 0)) > 0.005;
const ultimo = {};
const KEY = {};
for (let n = 1; n <= 4; n++){ const b = $('ev-key-' + n); KEY[n] = {btn: b, num: b.querySelector('.num'), now: $('ev-key-now-' + n), leg: $('ev-now-' + n)}; }
function leituras(){
  const st = APP.state, cache = {}, movido = foraDoRepouso(st), todas = movido || tintOn;
  for (let n = 1; n <= 4; n++){
    const s = strainDe(n, st, cache), f = s === null ? null : frase(s);
    const mostra = !!f && (sel ? sel === n : todas);                                     // na legenda do canto
    const pinta = mostra && tintOn && f.pct >= 3 ? f.cls : '';                           // abaixo de 3% o músculo não é pintado
    const assinatura = (f ? f.txt : '-') + '|' + (mostra ? 1 : 0) + '|' + pinta;
    if (ultimo[n] === assinatura) continue;
    ultimo[n] = assinatura;
    const k = KEY[n];
    k.leg.hidden = !f; k.now.hidden = !mostra;
    k.btn.classList.toggle('has-read', mostra);
    k.num.className = 'num' + (pinta ? ' ' + pinta : '');
    if (!f) continue;
    k.leg.className = 'leg-now ' + f.cls; k.leg.lastElementChild.textContent = f.txt;
    k.now.className = 'key-now ' + f.cls; k.now.textContent = f.curto;
  }
  plate.classList.toggle('is-moved', movido);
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
}
for (const b of itens) b.addEventListener('click', () => selecionar(Number(b.dataset.muscle)));

/* ==================================================================== chaves */
function chave(id, inicial, fn){
  const b = $(id); let on = inicial;
  b.setAttribute('aria-pressed', String(on));
  b.addEventListener('click', () => { on = !on; b.setAttribute('aria-pressed', String(on)); fn(on); });
  return () => on;
}
const numerosOn = chave('ev-t-num', true, on => APP.setMarkers(on));
chave('ev-t-body', true, on => { corpoOn = on; aplicarVisiveis(); });
let respTimer = 0;
chave('ev-t-breath', false, on => {
  APP.setBreathing(on);
  clearInterval(respTimer); respTimer = 0;
  if (on) respTimer = setInterval(() => { leituras(); pedirDizer(); }, 250);           // a respiração mexe nas leituras (e na frase); só enquanto ligada
  else { pedirLeituras(); pedirDizer(); }
});
/* as amostras de cor da página seguem as cores finais da tinta, quando o app as publica (em sRGB) */
function coresDaTinta(){
  try {
    const c = APP.tintColors, cor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    if (!c) return;
    if (cor(c.short)) page.style.setProperty('--tint-red', c.short);
    if (cor(c.long)) page.style.setProperty('--tint-blue', c.long);
  } catch (e) { /* ficam as amostras do shell.html */ }
}
chave('ev-t-tint', false, on => { tintOn = on; APP.setTint(on); coresDaTinta(); $('ev-tint-key').hidden = !on; leituras(); });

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
  raise: {elev: 0.35, retr: 0, rot: 1}
};
/* A frase viva embaixo dos atalhos: quem faz o movimento. Ela cita exatamente os músculos que a legenda mostra com
   3% ou mais (os mesmos que a cor pinta), cada romboide pela sua própria leitura (2 menor, 3 maior; "os romboides"
   só quando os dois caem do mesmo lado). Cada atalho tem a sua oração escrita à mão (quem encurta e o que isso faz
   com a escápula); ela só aparece quando bate com as leituras mostradas: todos os da lista dela encurtam 3% ou mais
   e nenhum outro encurta 3% ou mais. Quem alonga vem sempre das leituras. Senão — e fora dos atalhos, nos controles
   deslizantes — entra a frase montada só com as leituras: a página nunca diz o contrário do que a legenda mostra,
   qualquer que seja a cinemática. */
const DIZ = {
  rest: {txt: 'Em repouso. Escolha um movimento e veja na prancha quem encurta e quem alonga.'},
  shrug: {faz: 'O elevador e os romboides encurtam e sobem a escápula', curto: [1, 2, 3]},
  retract: {faz: 'Os romboides encurtam e puxam a escápula para a coluna', curto: [2, 3]},
  push: {faz: 'O serrátil encurta e leva a escápula para a frente', curto: [4]},
  raise: {faz: 'O serrátil encurta e gira a escápula para cima', curto: [4]}
};
const QUEM = {1: 'o elevador', 2: 'o romboide menor', 3: 'o romboide maior', 4: 'o serrátil'};
const CITA = 3;                                         // % mostrado a partir do qual o músculo entra na frase (e é pintado)
const say = $('ev-move-say');
function oracao(quem, um, varios){                      // "o elevador e os romboides encurtam" · "o romboide maior alonga"
  if (!quem.length) return '';
  const juntos = quem.includes(2) && quem.includes(3), n = [];
  for (const i of quem){ if (juntos && i === 3) continue; n.push(juntos && i === 2 ? 'os romboides' : QUEM[i]); }
  const plural = n.length > 1 || juntos;
  return (n.length < 2 ? n[0] : n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1]) + ' ' + (plural ? varios : um);
}
function dizer(st, nome){
  if (!say) return;
  const cache = {}, curtos = [], longos = [];
  for (let i = 1; i <= 4; i++){                         // a mesma leitura e o mesmo arredondamento da legenda
    const s = strainDe(i, st, cache); if (s === null) continue;
    const f = frase(s); if (f.pct < CITA) continue;
    (s < 0 ? curtos : longos).push(i);
  }
  const alongam = oracao(longos, 'alonga', 'alongam'), d = DIZ[nome];
  let txt;
  if (nome === 'rest' && !curtos.length && !longos.length) txt = DIZ.rest.txt;
  else if (d && d.curto && d.curto.length === curtos.length && d.curto.every(i => curtos.includes(i))) txt = d.faz + (alongam ? '; ' + alongam : '') + '.';
  else {
    const t = [oracao(curtos, 'encurta', 'encurtam'), alongam].filter(Boolean).join('; ');
    txt = t ? t.charAt(0).toUpperCase() + t.slice(1) + '.' : 'Quase em repouso: ninguém encurta nem alonga muito.';
  }
  if (say.textContent !== txt) say.textContent = txt;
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
  dizer(alvo, nome);                                                                    // a frase já fala do movimento que começa
  estAnim = animar(t => {
    const k = dur ? clamp((t - t0) / dur, 0, 1) : 1, e = ease(k);
    APP.setState(k >= 1 ? alvo : {elev: lerp(de.elev, alvo.elev, e), retr: lerp(de.retr, alvo.retr, e), rot: lerp(de.rot, alvo.rot, e)});
    sincControles(); leituras();
    if (k >= 1){ estAnim = null; dizer(APP.state, nome); return false; }                   // e no fim confere com as leituras que ficaram
  });
}
for (const b of btnPresets) b.addEventListener('click', () => moverPara(Object.assign({}, PRESETS[b.dataset.preset]), b.dataset.preset));
/* no teclado cada seta anda 5% (o passo fino de 1% é para o arraste) e Page Up / Page Down andam 25% */
const PASSOS = new Map([['ArrowRight', 0.05], ['ArrowUp', 0.05], ['ArrowLeft', -0.05], ['ArrowDown', -0.05], ['PageUp', 0.25], ['PageDown', -0.25]]);
let dizerPedido = false;
function pedirDizer(){
  if (dizerPedido) return; dizerPedido = true;
  animar(() => { dizerPedido = false; if (!estAnim) dizer(APP.state, atalhoAtual()); return false; });
}
for (const k in EIXOS){
  const el = EIXOS[k].el, min = EIXOS[k].min;
  const mexer = v => { pararEstado(); const o = {}; o[k] = clamp(v, min, 1); APP.setState(o); sincControles(); pedirLeituras(); pedirDizer(); };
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
  APP.setMarkers(numerosOn()); aplicarVisiveis(); sincControles(); leituras(); sincVista();
  const mudouTamanho = () => { vistasCache = {}; gesto(); ajustarMarcadores(); sincVista(); };
  if (window.ResizeObserver) new ResizeObserver(mudouTamanho).observe(canvas); else window.addEventListener('resize', mudouTamanho);
  canvas.addEventListener('webglcontextrestored', () => { try { APP.setState({}); APP.invalidate(); } catch (e) { /* o app redesenha no próximo quadro */ } });
});
})();
