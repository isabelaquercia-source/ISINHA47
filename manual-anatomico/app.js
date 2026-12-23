import { criarAtlas, pelveLarga, ANTRO } from "./atlas.js";
import { pranchas } from "./pranchas.js";
import {
  CAMADAS, anguloQ, bounds, circle, cmdsToD, comandosCanvas, contarComandos,
  cubicToQuad, escapeXml, estadoMuscular, figuraSvg, KAPPA, marcha,
  passo,
} from "./geometry.js";

const atlas = criarAtlas();
const placas = pranchas();
const todas = [
  ...atlas.estruturas,
  ...placas.flatMap(p => p.estruturas.map(e => ({ ...e, prancha: p.id }))),
];
const porId = Object.fromEntries(todas.map(e => [e.id, e]));
const placaPorId = Object.fromEntries(placas.map(p => [p.id, p]));
const contagem = contarComandos(atlas.estruturas);
const eixosQ = atlas.estruturas.reduce((n, e) => n + (e.eixo || []).filter(c => c.t === "Q").length, 0);

const TINTA = {
  pele: ["none", "#202124"],
  rosto: ["none", "#202124"],
  "osso-axial": ["#f3efe6", "#7d766c"],
  osso: ["#f7f3ea", "#8a8175"],
  cartilagem: ["#d7ebf6", "#3d6f8f"],
  liquido: ["#e5f4f8", "#5d8aa8"],
  ligamento: ["#f4e2c4", "#8a5a2b"],
  "musculo-profundo": ["#eaddec", "#6d4c78"],
  musculo: ["#f8e4de", "#a85a4e"],
  fascia: ["#e6e9f2", "#5c657a"],
  tendao: ["#f7f1e4", "#8a7352"],
  marco: ["#0b57d0", "#0b57d0"],
  cota: ["none", "#0b57d0"],
};
const ESTADO = {
  concentrico: ["#c5221f", "encurtando · concêntrico"],
  excentrico: ["#7b61ff", "alongando · excêntrico"],
  isometrico: ["#5f6368", "segurando · isométrico"],
  desligado: ["#dadce0", "desligado"],
};
const QUADROS = {
  corpo: [-270, -28, 540, 1060],
  cabeca: [-90, -20, 180, 210],
  tronco: [-190, 150, 380, 420],
  mao: [140, 490, 180, 210],
  joelho: [0, 660, 150, 170],
  pe: [10, 900, 120, 130],
};
const NAV = [
  ["Consulta", [["inicio", "Início"], ["atlas", "Atlas"], ["indice", "Índice"]]],
  ["Pranchas", [["joelho", "Joelho"], ["cranio", "Crânio"], ["pe", "Pé"], ["arcada", "Arcada"], ["marcha", "Marcha"], ["passo", "Passo"]]],
  ["Referência", [["gramatica", "Gramática"]]],
];

const state = {
  pagina: "inicio",
  vista: "anterior",
  modo: "sobreposicao",
  camadas: new Set(["pele", "rosto", "osso", "osso-axial"]),
  selecao: null,
  comando: null,
  busca: "",
  quadro: "corpo",
  zoom: 1,
  pan: [0, 0],
  t: 0.1,
  playing: false,
  pelve: "referencia",
  ponteiro: null,
};
let raf = 0;

const $ = id => document.getElementById(id);
const esc = escapeXml;
const br = (n, d = 1) => Number(n).toFixed(d).replace(".", ",");

function nomeLado(e) {
  if (!e.lado || e.lado === "medio") return e.nome;
  return `${e.nome} ${e.lado}`;
}

function caixa(e) {
  return e.caixa || bounds(e.comandos);
}

function visiveis() {
  return atlas.estruturas
    .filter(e => (e.vista === state.vista || e.vista === "ambas") && state.camadas.has(e.camada))
    .slice()
    .sort((a, b) => a.profundidade - b.profundidade || a.id.localeCompare(b.id));
}

function quadroAtlas() {
  if (state.quadro === "selecao" && state.selecao && porId[state.selecao] && !porId[state.selecao].prancha) {
    const b = caixa(porId[state.selecao]);
    const pad = Math.max(24, Math.max(b.w, b.h) * 0.35);
    return [b.x - pad, b.y - pad, Math.max(80, b.w + pad * 2), Math.max(80, b.h + pad * 2)];
  }
  return QUADROS[state.quadro] || QUADROS.corpo;
}

function quadroZoom(box) {
  const [x, y, w, h] = box;
  const cx = x + w / 2 + state.pan[0];
  const cy = y + h / 2 + state.pan[1];
  return [cx - w / 2 / state.zoom, cy - h / 2 / state.zoom, w / state.zoom, h / state.zoom];
}

function grade(box) {
  const [x, y, w, h] = box;
  let d = "";
  for (let gx = Math.floor(x / 50) * 50; gx <= x + w; gx += 50) d += `M ${gx} ${y} V ${y + h} `;
  for (let gy = Math.floor(y / 50) * 50; gy <= y + h; gy += 50) d += `M ${x} ${gy} H ${x + w} `;
  return `<path class="grade" d="${d}" fill="none" stroke="#e7eaee" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
}

function pathDe(e, extra = "") {
  const [fill, stroke] = TINTA[e.camada] || ["none", "#202124"];
  const regra = e.preenchimentoRegra === "evenodd" ? ' fill-rule="evenodd"' : "";
  const op = e.opacidade != null ? ` fill-opacity="${e.opacidade}"` : "";
  const traco = e.tracejado ? ' stroke-dasharray="4 3"' : "";
  const on = state.selecao === e.id ? " selecionado" : "";
  return `<path class="forma camada-${e.camada}${on}" data-id="${esc(e.id)}" d="${cmdsToD(e.comandos)}" fill="${fill}" stroke="${stroke}" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round"${regra}${op}${traco}${extra}><title>${esc(nomeLado(e))}</title></path>`;
}

function alcas(e) {
  if (state.selecao !== e.id || state.modo === "renderizado") return "";
  const partes = [];
  let prev = null;
  e.comandos.forEach((c, i) => {
    const ativo = state.comando === i;
    if (c.t === "C") {
      partes.push(`<path d="M ${prev[0]} ${prev[1]} L ${c.c1[0]} ${c.c1[1]} M ${c.p[0]} ${c.p[1]} L ${c.c2[0]} ${c.c2[1]}" fill="none" stroke="#0b57d0" stroke-width="1" opacity=".7"/>`);
      for (const p of [c.c1, c.c2]) partes.push(`<circle cx="${p[0]}" cy="${p[1]}" r="2.2" fill="#fff" stroke="#0b57d0" stroke-width="1"/>`);
    } else if (c.t === "Q") {
      partes.push(`<path d="M ${prev[0]} ${prev[1]} L ${c.c[0]} ${c.c[1]} L ${c.p[0]} ${c.p[1]}" fill="none" stroke="#0b57d0" stroke-width="1" opacity=".7"/>`);
      partes.push(`<circle cx="${c.c[0]}" cy="${c.c[1]}" r="2.2" fill="#fff" stroke="#0b57d0" stroke-width="1"/>`);
    }
    if (c.p) {
      partes.push(`<rect data-comando="${i}" x="${c.p[0] - 2.2}" y="${c.p[1] - 2.2}" width="4.4" height="4.4" fill="${ativo ? "#0b57d0" : "#fff"}" stroke="#0b57d0" stroke-width="1"/>`);
      prev = c.p;
    }
  });
  if (e.eixo) {
    partes.push(`<path d="${cmdsToD(e.eixo)}" fill="none" stroke="#0b57d0" stroke-width="1" stroke-dasharray="3 2" opacity=".8"/>`);
  }
  return partes.join("");
}

function svgAtlas() {
  const box = quadroZoom(quadroAtlas());
  const lista = visiveis();
  const marcas = state.camadas.has("marco") ? atlas.marcos.filter(m => m.vista === state.vista || m.vista === "ambas").map(m =>
    `<circle class="marco" data-marco="${esc(m.id)}" cx="${m.p[0]}" cy="${m.p[1]}" r="2.4" fill="#0b57d0"><title>${esc(m.nome)}</title></circle>`).join("") : "";
  const sel = porId[state.selecao];
  return `<svg viewBox="${box.join(" ")}" role="img" aria-label="Figura ${state.vista}">${grade(box)}${lista.map(e => pathDe(e)).join("")}${sel && !sel.prancha ? alcas(sel) : ""}${marcas}</svg>`;
}

function rotulosSvg(p) {
  return p.rotulos.filter(r => {
    const e = p.estruturas.find(s => s.id === r.alvo);
    return e && (p.id !== "joelho" || e.etapa <= etapaJoelho());
  }).map(r => {
    const left = r.textoEm[0] < 340;
    const linha = r.sobre ? "" : `<path d="M ${r.textoEm[0]} ${r.textoEm[1]} L ${r.cotovelo ? `${r.cotovelo[0]} ${r.cotovelo[1]} L ` : ""}${r.ancora[0]} ${r.ancora[1]}" fill="none" stroke="#5f6368" stroke-width="1"/>`;
    const ancora = r.sobre ? "middle" : left ? "end" : "start";
    const dx = r.sobre ? 0 : left ? -6 : 6;
    return `${linha}<text x="${r.textoEm[0] + dx}" y="${r.textoEm[1]}" text-anchor="${ancora}" dominant-baseline="middle" font-family="Inter, sans-serif" font-size="${r.sobre ? 11 : 16}" fill="#1f1f1f" stroke="#fbfcfe" stroke-width="${r.sobre ? 0 : 4}" paint-order="stroke">${esc(r.texto)}</text>`;
  }).join("");
}

function etapaJoelho() {
  return Math.min(7, Math.floor(state.t * 7) + 1);
}

function svgPrancha(p) {
  const [x, y, w, h] = p.viewBox;
  const box = p.id === "arcada" ? [x - 16, y - 12, w + 32, h + 24] : [x - 160, y - 16, w + 240, h + 32];
  const zoomed = quadroZoom(box);
  const lista = p.estruturas
    .filter(e => p.id !== "joelho" || e.etapa <= etapaJoelho())
    .slice()
    .sort((a, b) => a.profundidade - b.profundidade || a.id.localeCompare(b.id));
  return `<svg viewBox="${zoomed.join(" ")}" role="img" aria-label="${esc(p.titulo)}">${grade(zoomed)}${lista.map(e => pathDe(e)).join("")}${state.selecao && porId[state.selecao]?.prancha === p.id ? alcas(porId[state.selecao]) : ""}${rotulosSvg(p)}</svg>`;
}

function pose(quadro) {
  const rad = g => g * Math.PI / 180;
  const hip = [0, 30];
  const knee = [hip[0] + Math.sin(rad(quadro.quadril)) * 245, hip[1] + Math.cos(rad(quadro.quadril)) * 245];
  const sa = quadro.quadril - quadro.joelho;
  const ankle = [knee[0] + Math.sin(rad(sa)) * 242, knee[1] + Math.cos(rad(sa)) * 242];
  const fa = sa + 70 - quadro.tornozelo;
  const toe = [ankle[0] + Math.sin(rad(fa)) * 78, ankle[1] + Math.cos(rad(fa)) * 78];
  const heel = [ankle[0] + Math.sin(rad(fa - 50)) * 22, ankle[1] + Math.cos(rad(fa - 50)) * 22];
  return { hip, knee, ankle, toe, heel };
}

function svgMarcha() {
  const q = marcha(state.t);
  const p = pose(q);
  const osso = (a, b, r) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len * r, ny = dx / len * r;
    return `M ${a[0] + nx} ${a[1] + ny} L ${b[0] + nx} ${b[1] + ny} L ${b[0] - nx} ${b[1] - ny} L ${a[0] - nx} ${a[1] - ny} Z`;
  };
  const flex = [];
  const forc = [];
  for (let i = 0; i <= 48; i++) {
    const m = marcha(i / 48);
    flex.push(`${20 + (i / 48) * 360},${150 - m.joelho}`);
    forc.push(`${20 + (i / 48) * 360},${150 - m.forca * 28}`);
  }
  const mark = 20 + state.t * 360;
  return `<svg viewBox="-280 -20 760 700" role="img" aria-label="Marcha da perna direita">
    <path d="M -200 560 H 220" stroke="#e3e5e8" stroke-width="1"/>
    <path d="${osso(p.hip, p.knee, 16)} ${osso(p.knee, p.ankle, 12)} ${osso(p.ankle, p.toe, 6)} ${osso(p.ankle, p.heel, 5)}" fill="#f7f3ea" stroke="#8a8175" stroke-width="1.2"/>
    ${[p.hip, p.knee, p.ankle].map(c => `<circle cx="${c[0]}" cy="${c[1]}" r="5" fill="#0b57d0"/>`).join("")}
    <g transform="translate(250,40)">
      <text x="20" y="12" font-family="Inter,sans-serif" font-size="13" fill="#5f6368">flexão do joelho · força</text>
      <polyline points="${flex.join(" ")}" fill="none" stroke="#0b57d0" stroke-width="1.4"/>
      <polyline points="${forc.join(" ")}" fill="none" stroke="#a85a4e" stroke-width="1.4"/>
      <path d="M ${mark} 20 V 150" stroke="#1f1f1f" stroke-width="1"/>
    </g>
  </svg>`;
}

function leituraMarcha() {
  const q = marcha(state.t);
  const musc = estadoMuscular(state.t);
  return `<div class="fase"><strong>${esc(q.nome)}</strong><span>perna direita · ${Math.round(q.t * 100)}% do ciclo · ${esc(q.fase)}</span></div>
    <div class="bar" aria-hidden="true"><i class="apoio" style="width:62%"></i><i class="balanco" style="width:38%"></i></div>
    <div class="fase"><span>Apoio · 62% do ciclo</span><span>Balanço · 38%</span></div>
    <div class="legend"><b style="color:#0b57d0">flexão ${br(q.joelho)}°</b><b style="color:#a85a4e">força no joelho ${br(q.forca)}× o peso</b><span>medial ${Math.round(q.medial * 100)}% · lateral ${Math.round(q.lateral * 100)}%</span></div>
    <div class="estados">${musc.map(m => `<span class="estado"><i style="background:${ESTADO[m.estado][0]}"></i>${esc(m.nome)}</span>`).join("")}</div>
    <p class="aviso">Curva didática. Na marcha, a reação do joelho fica em geral entre 2 e 3 vezes o peso do corpo no apoio. Não é medição de uma pessoa.</p>`;
}

function svgPasso() {
  const p = passo(state.t);
  const pts = [];
  for (let i = 0; i <= 40; i++) pts.push(`${40 + (i / 40) * 520},${86 - passo(i / 40).forcaFrente * 28}`);
  const x = 40 + state.t * 520;
  const perna = (ox, flex, forca, titulo) => {
    const rad = flex * Math.PI / 180;
    const ax = 70 + Math.sin(rad) * 78;
    const ay = 118 + Math.cos(rad) * 78;
    return `<g transform="translate(${ox},0)">
      <text x="24" y="16" font-family="Inter,sans-serif" font-size="14" fill="#1f1f1f">${titulo}</text>
      <path d="M70 42 V118 L ${ax.toFixed(1)} ${ay.toFixed(1)}" fill="none" stroke="#8a8175" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="70" cy="118" r="7" fill="#fff" stroke="#8a8175" stroke-width="1.4"/>
      <text x="24" y="230" font-family="Inter,sans-serif" font-size="13" fill="#0b57d0">flexão ${br(flex, 0)}°</text>
      <text x="24" y="248" font-family="Inter,sans-serif" font-size="13" fill="#a85a4e">${br(forca)}× o peso</text>
    </g>`;
  };
  return `<svg viewBox="0 0 640 430" role="img" aria-label="Passo à frente">
    ${perna(20, p.frente, p.forcaFrente, "Joelho da frente")}
    ${perna(250, p.tras, p.forcaTras, "Joelho de trás")}
    <g transform="translate(0,268)">
      <text x="40" y="16" font-family="Inter,sans-serif" font-size="13" fill="#5f6368">força no joelho da frente, ao longo da repetição</text>
      <path d="M40 92 H560" stroke="#e3e5e8"/>
      <polyline points="${pts.join(" ")}" fill="none" stroke="#a85a4e" stroke-width="1.6"/>
      <circle cx="${x}" cy="${86 - p.forcaFrente * 28}" r="4" fill="#1f1f1f"/>
      <text x="40" y="116" font-family="Inter,sans-serif" font-size="12" fill="#5f6368">${esc(p.fase)} · ${Math.round(p.t * 100)}% · fundo em 47%</text>
    </g>
  </svg>`;
}

function leituraPasso() {
  const p = passo(state.t);
  return `<div class="fase"><strong>${esc(p.fase)}</strong><span>${Math.round(p.t * 100)}% da repetição</span></div>
    <div class="legend"><span>medial ${Math.round(p.medial * 100)}% · lateral ${Math.round(p.lateral * 100)}%</span><span>Descida até 47% · subida 53%</span></div>
    <p class="aviso">Modelo didático de um passo à frente, sem carga extra. No alto a força fica perto de 0,7× o peso; no fundo, perto de 2,3× no joelho da frente. A 25% da repetição a flexão fica na casa dos 45°.</p>`;
}

function paginaInicio() {
  return `<p class="kicker">Manual de renderização</p>
    <h1>O corpo, comando por comando.</h1>
    <p class="lede">SVG e Canvas do corpo inteiro. Cada osso, músculo e articulação sai de um marco nomeado: o path, a Bézier e a profundidade ficam para consulta. O ângulo Q e a marcha são medidos nesses pontos.</p>
    <div class="stats">
      <span class="stat"><b>${atlas.marcos.length}</b> marcos</span>
      <span class="stat"><b>${atlas.estruturas.length}</b> paths</span>
      <span class="stat"><b>${contagem.C}</b> cúbicas C</span>
      <span class="stat"><b>${eixosQ + contagem.Q}</b> parábolas Q</span>
      <span class="stat"><b>${contagem.Z}</b> fechamentos Z</span>
      <span class="stat"><b>${br(atlas.anguloQ)}°</b> ângulo Q</span>
    </div>
    <div class="cards">
      ${[
        ["atlas", "contorno", "Contorno", "A linha de fora, em cúbicas que passam pelos pontos da silhueta."],
        ["atlas", "femur", "Fêmur", "Cabeça, colo, arco lateral e côndilos. As alças aparecem ao selecionar."],
        ["joelho", "q", "Ângulo Q", "EIAS, centro da patela e tuberosidade. O grau é a conta, não um rótulo."],
        ["marcha", "marcha", "Marcha", "Apoio 62%, balanço 38%. O joelho e a força seguem a fase."],
      ].map(([pagina, kind, titulo, texto]) => `<button class="card" data-pagina="${pagina}" data-mini="${kind}"><canvas data-mini="${kind}"></canvas><div><h3>${titulo}</h3><p>${texto}</p></div></button>`).join("")}
    </div>
    <div class="passos">
      <div class="passo"><strong>01 · Profundidade</strong><span>Osso pinta antes do músculo, o músculo antes da pele. O número é a ordem, não um efeito.</span></div>
      <div class="passo"><strong>02 · Comandos</strong><span>C é cúbica, Q é parábola, Z fecha. O ventre do músculo é uma Q; o contorno, porque a largura muda, vira C.</span></div>
      <div class="passo"><strong>03 · Marco</strong><span>O ponto tem nome, lado e definição. O path nasce dele. 1 unidade é 0,1% da estatura.</span></div>
    </div>`;
}

function paginaAtlas() {
  const camadas = CAMADAS.map(c => `<button data-camada="${c.id}" aria-pressed="${state.camadas.has(c.id)}">${esc(c.nome)}</button>`).join("");
  return `<div class="toolbar">
      <div class="segment" role="group" aria-label="Vista">${["anterior", "posterior"].map(v => `<button data-vista="${v}" aria-pressed="${state.vista === v}">${v}</button>`).join("")}</div>
      <div class="segment" role="group" aria-label="Modo">${[["sobreposicao", "Sobreposição"], ["renderizado", "Renderizado"], ["paths", "Paths"], ["raiox", "Raio-X"]].map(([id, nome]) => `<button data-modo="${id}" aria-pressed="${state.modo === id}">${nome}</button>`).join("")}</div>
      <div class="chips">${Object.keys(QUADROS).map(q => `<button data-quadro="${q}" aria-pressed="${state.quadro === q}">${q}</button>`).join("")}</div>
      <button class="text-btn" data-zoom="in" aria-label="Aproximar">+</button>
      <button class="text-btn" data-zoom="out" aria-label="Afastar">−</button>
      <button class="text-btn" id="baixar-svg">Baixar SVG</button>
    </div>
    <div class="chips" style="margin-bottom:10px">${camadas}</div>
    <div class="stage"><div class="board" data-modo="${state.modo}">${svgAtlas()}</div>
      <div class="status"><span id="xy">${state.ponteiro ? `X ${state.ponteiro[0]} · Y ${state.ponteiro[1]}` : "passe o cursor"}</span><span>${visiveis().length}/${atlas.estruturas.length} paths · vista ${state.vista}</span></div>
    </div>`;
}

function paginaPrancha(id) {
  const p = placaPorId[id];
  const joelho = id === "joelho";
  const etapa = joelho ? p.etapas[etapaJoelho() - 1] : null;
  const q = anguloQAtlas();
  return `<div class="page-head"><div><p class="kicker">${esc(p.kicker)}</p><h1>${esc(p.titulo)}</h1><p class="nota">${esc(p.nota)}</p></div>
      ${joelho ? `<button class="primary" id="tocar">${state.playing ? "Pausar" : "Animar"}</button>` : ""}</div>
    ${joelho ? `<div class="fase"><strong>${etapa.n}/7 · ${esc(etapa.nome)}</strong><span>arraste para montar as camadas</span></div><input id="tempo" class="slider" type="range" min="0" max="1000" value="${Math.round(state.t * 1000)}">` : ""}
    <div class="stage${joelho ? " com-controle" : ""}"><div class="board" id="demo" data-modo="renderizado">${svgPrancha(p)}</div></div>
    ${joelho ? `<div class="q-row"><div class="q-card"><p class="kicker">Ângulo Q</p><p class="q-numero">${q.graus.toFixed(1).replace(".", ",")}°</p><p>${esc(q.legenda)}</p><button class="text-btn" id="pelve">${state.pelve === "referencia" ? "Pelve mais larga" : "Voltar à referência"}</button></div><div class="panel"><p>Três marcos do atlas, lado esquerdo: EIAS (${q.eias.map(n => n.toFixed(0)).join(", ")}), patela (${q.patela.map(n => n.toFixed(0)).join(", ")}), tuberosidade (${q.tub.map(n => n.toFixed(0)).join(", ")}). Duas retas L. O grau é o desvio entre elas.</p><p class="aviso">Na referência masculina deste desenho o ângulo fica em 13°. A pelve mais larga empurra a EIAS 12 unidades para fora e o ângulo sobe. É variação ilustrativa, não um segundo esqueleto.</p></div></div>` : ""}`;
}

function anguloQAtlas() {
  const eias = atlas.porMarco["eias-esquerdo"].p;
  const patela = atlas.porMarco["patela-esquerdo"].p;
  const tub = atlas.porMarco["tuberosidade-tibial-esquerdo"].p;
  if (state.pelve === "larga") {
    const larga = pelveLarga(eias, patela, tub);
    return { graus: larga.anguloQ, eias: larga.eias, patela, tub, legenda: "EIAS deslocada para fora. O resto dos pontos fica." };
  }
  return { graus: atlas.anguloQ, eias, patela, tub, legenda: "Referência deste atlas, medida agora." };
}

function paginaMarcha() {
  return `<div class="page-head"><div><p class="kicker">Demonstração</p><h1>Marcha</h1><p class="nota">Perna direita, comprimentos do atlas (coxa 245, perna 242). O ciclo de apoio dura 62%.</p></div><button class="primary" id="tocar">${state.playing ? "Pausar" : "Animar"}</button></div>
    <div class="stage com-controle"><div class="board" id="demo">${svgMarcha()}</div>
      <input id="tempo" class="slider" type="range" min="0" max="1000" value="${Math.round(state.t * 1000)}" aria-label="Fase do ciclo">
      <div id="leitura">${leituraMarcha()}</div>
      <div class="legend">${Object.entries(ESTADO).map(([, v]) => `<span><b style="color:${v[0]}">●</b> ${v[1]}</span>`).join("")}</div>
    </div>`;
}

function paginaPasso() {
  return `<div class="page-head"><div><p class="kicker">Demonstração</p><h1>Passo à frente</h1><p class="nota">Descida até 47% da repetição, subida no resto. Os dois joelhos não fletem igual.</p></div><button class="primary" id="tocar">${state.playing ? "Pausar" : "Animar"}</button></div>
    <div class="stage com-controle"><div class="board" id="demo">${svgPasso()}</div>
      <input id="tempo" class="slider" type="range" min="0" max="1000" value="${Math.round(state.t * 1000)}" aria-label="Fase da repetição">
      <div id="leitura">${leituraPasso()}</div>
    </div>`;
}

function paginaGramatica() {
  const reto = porId["reto-femoral-esquerdo"];
  const femur = porId["femur-esquerdo"];
  const cubica = femur.comandos.find(c => c.t === "C");
  const prev = femur.comandos[0].p;
  const q = cubicToQuad(prev, cubica.c1, cubica.c2, cubica.p);
  const circ = circle(80, 80, 56);
  return `<p class="kicker">Referência</p><h1>Gramática do path</h1>
    <p class="lede">O mesmo desenho vale em SVG e em Canvas. A unidade do atlas é o milésimo da estatura: y = 0 no vértex, y = 1000 na sola, x positivo no lado esquerdo de quem é desenhado.</p>
    <div class="grama" style="margin-top:16px">
      <div>${`<svg viewBox="0 0 160 160">${pathDe({ id: "circ", camada: "osso", comandos: circ, preenchimentoRegra: "nonzero" })}</svg>`}
        <p class="aviso">Círculo em quatro cúbicas. κ = ${KAPPA.toFixed(4)}. O meio do quarto de círculo cai no ponto certo do raio.</p>
      </div>
      <div>
        <table class="tabela">
          <tr><td><code>M</code></td><td>move sem traçar. Começa um subcaminho.</td></tr>
          <tr><td><code>L</code></td><td>reta até o ponto. Os eixos e o ângulo Q são L.</td></tr>
          <tr><td><code>Q</code></td><td>parábola com um controle. Ventre do músculo, costela, clavícula, cartilagem costal.</td></tr>
          <tr><td><code>C</code></td><td>cúbica com dois controles. Contorno, osso fechado, círculo. O círculo não fecha direito com Q.</td></tr>
          <tr><td><code>Z</code></td><td>fecha no último M. Osso, músculo e pele usam Z. Ligamento e eixo ficam abertos.</td></tr>
        </table>
        <p style="margin-top:12px">Reto femoral, eixo: <code>${esc(cmdsToD(reto.eixo))}</code></p>
        <p class="aviso">Uma C do fêmur, reduzida a Q, desvia no máximo ${q.erro} unidades. Por isso o contorno guardado é C e a Q fica como leitura do eixo.</p>
        <div class="pilha">${CAMADAS.map(c => `<div><b>${c.profundidade}</b> · ${esc(c.nome)}</div>`).join("")}</div>
      </div>
    </div>
    <p class="nota" style="margin-top:16px">${esc(ANTRO)}</p>`;
}

function filtrar(lista, campos) {
  const q = state.busca.trim().toLowerCase();
  if (!q) return lista;
  return lista.filter(item => campos.some(c => String(item[c] || "").toLowerCase().includes(q)));
}

function paginaIndice() {
  const marcos = filtrar(atlas.marcos, ["nome", "latim", "id", "definicao"]);
  const estruturas = filtrar(todas, ["nome", "latim", "id", "nota", "camada"]);
  const linhasM = marcos.slice(0, 120).map(m => `<tr><td><button data-marco="${esc(m.id)}">${esc(m.nome)}</button></td><td>${esc(m.latim)}</td><td>${m.p[0].toFixed(1)}, ${m.p[1].toFixed(1)}</td><td>${esc(m.lado)}</td></tr>`).join("");
  const linhasE = estruturas.slice(0, 160).map(e => `<tr><td><button data-id="${esc(e.id)}">${esc(nomeLado(e))}</button></td><td>${esc(e.camada)}</td><td>${e.profundidade}</td><td>${e.prancha || e.vista}</td></tr>`).join("");
  return `<p class="kicker">Índice</p><h1>Tudo o que está marcado</h1>
    <p class="nota">${marcos.length} marcos · ${estruturas.length} paths${state.busca ? ` para “${esc(state.busca)}”` : ""}.</p>
    <h2 style="margin:16px 0 8px;font-size:16px">Marcos</h2>
    <table class="indice"><thead><tr><th>Nome</th><th>Latim</th><th>x, y</th><th>Lado</th></tr></thead><tbody>${linhasM}</tbody></table>
    <h2 style="margin:16px 0 8px;font-size:16px">Paths</h2>
    <table class="indice"><thead><tr><th>Nome</th><th>Camada</th><th>z</th><th>Onde</th></tr></thead><tbody>${linhasE}</tbody></table>`;
}

function renderNav() {
  $("nav").innerHTML = NAV.map(([grupo, itens]) => `<div class="nav-grupo">${grupo}</div>${itens.map(([id, nome]) =>
    `<button data-pagina="${id}" aria-current="${state.pagina === id ? "page" : "false"}">${nome}</button>`).join("")}`).join("");
  $("contagem").textContent = `${atlas.marcos.length} marcos · ${atlas.estruturas.length} paths`;
}

function renderMain() {
  const html = {
    inicio: paginaInicio,
    atlas: paginaAtlas,
    indice: paginaIndice,
    gramatica: paginaGramatica,
    marcha: paginaMarcha,
    passo: paginaPasso,
  }[state.pagina];
  $("main").innerHTML = faixaBusca() + (html ? html() : paginaPrancha(state.pagina));
  if (state.pagina === "inicio") requestAnimationFrame(pintarMinis);
}

function renderInspector() {
  const busca = state.busca.trim().toLowerCase();
  const achados = busca ? todas.filter(e => `${e.nome} ${e.latim} ${e.id}`.toLowerCase().includes(busca)).slice(0, 8) : [];
  const marco = state.selecao && atlas.porMarco[state.selecao];
  const e = porId[state.selecao];
  let corpo = "";
  if (marco && !e) {
    const mm = (marco.p[1] / 1000 * 1750).toFixed(0);
    corpo = `<p class="kicker">Marco</p><h2>${esc(marco.nome)}</h2><p class="latin">${esc(marco.latim)}</p>
      <div class="meta"><span>${esc(marco.lado)}</span><span>x ${marco.p[0]}</span><span>y ${marco.p[1]}</span><span>${mm} mm do vértex em 1,75 m</span></div>
      <p>${esc(marco.definicao)}</p><p class="aviso">${esc(marco.referencia)}</p>`;
  } else if (e) {
    const cmds = e.comandos.map((c, i) => `<li><button data-comando="${i}" aria-pressed="${state.comando === i}">${linhaComando(c)}</button></li>`).join("");
    corpo = `<p class="kicker">${esc(e.camada)} · z ${e.profundidade}</p><h2>${esc(nomeLado(e))}</h2><p class="latin">${esc(e.latim || "")}</p>
      <div class="meta"><span>${esc(e.vista)}</span><span>${e.fechado ? "fechado com Z" : "aberto"}</span><span>${e.comandos.length} comandos</span></div>
      ${e.funcao ? `<p>${esc(e.funcao)}</p>` : ""}
      ${e.origem ? `<p>Origem: ${esc(e.origem)}. Inserção: ${esc(e.insercao)}.</p>` : ""}
      <p>${esc(e.nota || "")}</p>
      ${e.medidas?.anguloQ ? `<p class="q-numero" style="font-size:28px">${br(e.medidas.anguloQ)}°</p>` : ""}
      ${e.eixo ? `<p>Eixo Q<br><code>${esc(cmdsToD(e.eixo))}</code></p>` : ""}
      <ol class="comandos">${cmds}</ol>
      <div class="acoes"><button class="text-btn" id="copiar-d">Copiar path</button><button class="text-btn" id="copiar-canvas">Copiar Canvas</button></div>
      <p class="aviso">${esc(e.referencia || "")}</p>`;
  } else {
    corpo = `<p class="kicker">Consulta</p><h2>Nada selecionado</h2><p class="nota">Escolha um path na figura ou no índice. As alças de C e Q aparecem no modo Paths e na Sobreposição.</p>
      <p class="aviso">x = 0 na linha média. x positivo é o lado anatômico esquerdo, à direita de quem olha a vista anterior. y cresce do vértex para a sola.</p>`;
  }
  const lista = achados.length ? `<div class="meta" style="margin-bottom:12px">${achados.map(item => `<button class="text-btn" data-id="${esc(item.id)}">${esc(ondeBusca(item))}</button>`).join("")}</div>` : "";
  $("inspector").innerHTML = lista + corpo;
}

function linhaComando(c) {
  if (c.t === "Z") return `<span class="cmd">Z</span>`;
  if (c.t === "M" || c.t === "L") return `<span class="cmd">${c.t}</span> ${c.p[0]} ${c.p[1]}`;
  if (c.t === "Q") return `<span class="cmd">Q</span> ${c.c[0]} ${c.c[1]} · ${c.p[0]} ${c.p[1]}`;
  return `<span class="cmd">C</span> ${c.c1[0]} ${c.c1[1]} · ${c.c2[0]} ${c.c2[1]} · ${c.p[0]} ${c.p[1]}`;
}

function ondeBusca(item) {
  const onde = item.prancha ? `prancha ${item.prancha}` : item.vista;
  return `${nomeLado(item)} · ${onde}`;
}

function faixaBusca() {
  const q = state.busca.trim();
  if (!q) return "";
  const achados = todas.filter(e => `${e.nome} ${e.latim} ${e.id}`.toLowerCase().includes(q.toLowerCase())).slice(0, 8);
  if (!achados.length) return `<p class="faixa-busca nota">Nenhum path para “${esc(q)}”.</p>`;
  return `<div class="faixa-busca">${achados.map(item => `<button class="text-btn" data-id="${esc(item.id)}">${esc(ondeBusca(item))}</button>`).join("")}</div>`;
}

function render() {
  const mesmo = render.pagina === state.pagina;
  const y = mesmo ? ($("main")?.scrollTop || 0) : 0;
  render.pagina = state.pagina;
  renderNav();
  renderMain();
  renderInspector();
  if (mesmo && y) $("main").scrollTop = y;
}

function selecionar(id, comando = null) {
  const e = porId[id];
  state.selecao = id;
  state.comando = comando;
  if (!e) return render();
  state.camadas.add(e.camada);
  if (e.vista === "posterior" || e.vista === "anterior") state.vista = e.vista === "ambas" ? state.vista : e.vista;
  if (e.prancha) {
    state.quadro = "corpo";
    if (state.pagina !== e.prancha) { location.hash = e.prancha; return; }
  } else if (state.pagina !== "atlas" && state.pagina !== "gramatica") {
    state.quadro = "selecao";
    location.hash = "atlas";
    return;
  }
  render();
}

function parar() {
  state.playing = false;
  cancelAnimationFrame(raf);
}

function tocar() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  state.playing = true;
  const t0 = performance.now();
  const inicio = state.t;
  const quadro = now => {
    if (!state.playing) return;
    state.t = (inicio + (now - t0) / 9000) % 1;
    const demo = $("demo");
    if (demo) {
      if (state.pagina === "marcha") demo.innerHTML = svgMarcha();
      else if (state.pagina === "passo") demo.innerHTML = svgPasso();
      else if (state.pagina === "joelho") demo.innerHTML = svgPrancha(placaPorId.joelho);
    }
    const leitura = $("leitura");
    if (leitura) leitura.innerHTML = state.pagina === "passo" ? leituraPasso() : leituraMarcha();
    const tempo = $("tempo");
    if (tempo) tempo.value = String(Math.round(state.t * 1000));
    const fase = document.querySelector(".fase strong");
    if (fase && state.pagina === "joelho") {
      const etapa = placaPorId.joelho.etapas[etapaJoelho() - 1];
      fase.textContent = `${etapa.n}/7 · ${etapa.nome}`;
    }
    raf = requestAnimationFrame(quadro);
  };
  raf = requestAnimationFrame(quadro);
  const botao = $("tocar");
  if (botao) botao.textContent = "Pausar";
}

function pintarMinis() {
  document.querySelectorAll("canvas[data-mini]").forEach(canvas => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 320;
    const h = canvas.clientHeight || 168;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = "#202124";
    ctx.lineWidth = 1.15;
    const kind = canvas.dataset.mini;
    if (kind === "contorno") traçar(ctx, porId["contorno-anterior"].comandos, [-180, -10, 360, 1040], w, h);
    if (kind === "femur") traçar(ctx, porId["femur-esquerdo"].comandos, [30, 470, 90, 270], w, h);
    if (kind === "q") traçar(ctx, porId["angulo-q-esquerdo"].comandos, [36, 680, 46, 80], w, h, false);
    if (kind === "marcha") {
      ctx.strokeStyle = "#8a8175";
      ctx.fillStyle = "#f7f3ea";
      const q = marcha(0.1);
      const p = pose(q);
      const s = Math.min(w, h) / 700;
      const ox = w * 0.35, oy = 16;
      ctx.beginPath();
      [p.hip, p.knee, p.ankle, p.toe].forEach((pt, i) => i ? ctx.lineTo(ox + pt[0] * s, oy + pt[1] * s) : ctx.moveTo(ox + pt[0] * s, oy + pt[1] * s));
      ctx.stroke();
    }
  });
}

function traçar(ctx, cmds, box, w, h, fechar = true) {
  const [x, y, bw, bh] = box;
  const s = Math.min((w - 24) / bw, (h - 24) / bh);
  const ox = 12 + (w - 24 - bw * s) / 2 - x * s;
  const oy = 12 + (h - 24 - bh * s) / 2 - y * s;
  const X = v => ox + v * s;
  const Y = v => oy + v * s;
  ctx.beginPath();
  for (const c of cmds) {
    if (c.t === "M") ctx.moveTo(X(c.p[0]), Y(c.p[1]));
    else if (c.t === "L") ctx.lineTo(X(c.p[0]), Y(c.p[1]));
    else if (c.t === "Q") ctx.quadraticCurveTo(X(c.c[0]), Y(c.c[1]), X(c.p[0]), Y(c.p[1]));
    else if (c.t === "C") ctx.bezierCurveTo(X(c.c1[0]), Y(c.c1[1]), X(c.c2[0]), Y(c.c2[1]), X(c.p[0]), Y(c.p[1]));
    else if (c.t === "Z" && fechar) ctx.closePath();
  }
  ctx.stroke();
}

function baixar(nome, texto, tipo) {
  const blob = new Blob([texto], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
}

function copiar(texto) {
  navigator.clipboard?.writeText(texto).catch(() => {});
}

function ponteiro(evento) {
  const svg = evento.target.closest?.(".board")?.querySelector("svg");
  if (!svg) return;
  const pt = svg.createSVGPoint();
  pt.x = evento.clientX;
  pt.y = evento.clientY;
  const ctm = svg.getScreenCTM();
  if (!ctm) return;
  const p = pt.matrixTransform(ctm.inverse());
  state.ponteiro = [Math.round(p.x), Math.round(p.y)];
  const xy = $("xy");
  if (xy) xy.textContent = `X ${state.ponteiro[0]} · Y ${state.ponteiro[1]}`;
}

document.body.addEventListener("click", evento => {
  const pagina = evento.target.closest("[data-pagina]")?.dataset.pagina;
  if (pagina) {
    parar();
    state.zoom = 1;
    state.pan = [0, 0];
    state.selecao = null;
    state.comando = null;
    if (pagina === "joelho") state.t = 1;
    if (pagina === "marcha") state.t = 0.1;
    if (pagina === "passo") state.t = 0.25;
    if (location.hash === `#${pagina}`) render();
    else location.hash = pagina;
    return;
  }
  const camada = evento.target.closest("[data-camada]")?.dataset.camada;
  if (camada) {
    state.camadas.has(camada) ? state.camadas.delete(camada) : state.camadas.add(camada);
    render();
    return;
  }
  const modo = evento.target.closest("button[data-modo]")?.dataset.modo;
  if (modo) { state.modo = modo; render(); return; }
  const vista = evento.target.closest("[data-vista]")?.dataset.vista;
  if (vista) { state.vista = vista; state.quadro = "corpo"; render(); return; }
  const quadro = evento.target.closest("[data-quadro]")?.dataset.quadro;
  if (quadro) { state.quadro = quadro; state.zoom = 1; state.pan = [0, 0]; render(); return; }
  const zoom = evento.target.closest("[data-zoom]")?.dataset.zoom;
  if (zoom) { state.zoom = Math.min(8, Math.max(0.5, state.zoom * (zoom === "in" ? 1.25 : 0.8))); render(); return; }
  if (evento.target.id === "tocar") { state.playing ? (parar(), render()) : tocar(); return; }
  if (evento.target.id === "pelve") { state.pelve = state.pelve === "referencia" ? "larga" : "referencia"; render(); return; }
  const comando = evento.target.closest("[data-comando]")?.dataset.comando;
  if (comando != null && state.selecao) { state.comando = Number(comando); render(); return; }
  const marco = evento.target.closest("[data-marco]")?.dataset.marco;
  if (marco) { state.selecao = marco; renderInspector(); return; }
  const id = evento.target.closest("[data-id]")?.dataset.id;
  if (id) selecionar(id);
  if (evento.target.id === "copiar-d" && porId[state.selecao]) copiar(cmdsToD(porId[state.selecao].comandos));
  if (evento.target.id === "copiar-canvas" && porId[state.selecao]) copiar(comandosCanvas(porId[state.selecao].comandos));
  if (evento.target.id === "baixar-svg") {
    const lista = visiveis();
    baixar(`corpo-${state.vista}.svg`, figuraSvg(lista, quadroZoom(quadroAtlas()), { fill: state.modo !== "paths" }), "image/svg+xml");
  }
});

$("busca").addEventListener("input", evento => {
  state.busca = evento.target.value;
  if (state.pagina === "indice") renderMain();
  else $("main").querySelector(".faixa-busca")?.remove(), $("main").insertAdjacentHTML("afterbegin", faixaBusca());
  renderInspector();
  if (window.innerWidth <= 1100) document.querySelector(".faixa-busca")?.scrollIntoView({ block: "nearest" });
});

document.body.addEventListener("input", evento => {
  if (evento.target.id !== "tempo") return;
  parar();
  state.t = Number(evento.target.value) / 1000;
  const demo = $("demo");
  if (!demo) return;
  if (state.pagina === "marcha") { demo.innerHTML = svgMarcha(); $("leitura").innerHTML = leituraMarcha(); }
  else if (state.pagina === "passo") { demo.innerHTML = svgPasso(); $("leitura").innerHTML = leituraPasso(); }
  else if (state.pagina === "joelho") demo.innerHTML = svgPrancha(placaPorId.joelho);
});

document.body.addEventListener("pointermove", ponteiro);
document.body.addEventListener("wheel", evento => {
  if (!evento.target.closest(".board")) return;
  evento.preventDefault();
  state.zoom = Math.min(8, Math.max(0.45, state.zoom * (evento.deltaY > 0 ? 0.94 : 1.06)));
  const demo = $("demo") || document.querySelector(".board");
  if (!demo) return;
  if (state.pagina === "atlas") demo.innerHTML = svgAtlas();
  else if (placaPorId[state.pagina]) demo.innerHTML = svgPrancha(placaPorId[state.pagina]);
}, { passive: false });

function tempoDaPagina(id) {
  if (id === "joelho") state.t = 1;
  else if (id === "marcha") state.t = 0.1;
  else if (id === "passo") state.t = 0.25;
}

window.addEventListener("hashchange", () => {
  parar();
  state.zoom = 1;
  state.pan = [0, 0];
  state.pagina = (location.hash || "#inicio").slice(1);
  if (!NAV.some(([, itens]) => itens.some(([id]) => id === state.pagina))) state.pagina = "inicio";
  tempoDaPagina(state.pagina);
  render();
});

window.addEventListener("keydown", evento => {
  if (evento.key === "/" && document.activeElement !== $("busca")) { evento.preventDefault(); $("busca").focus(); }
  if (evento.key === "Escape") { state.selecao = null; state.comando = null; render(); }
});

if (!location.hash) location.hash = "inicio";
else {
  state.pagina = location.hash.slice(1);
  if (!NAV.some(([, itens]) => itens.some(([id]) => id === state.pagina))) state.pagina = "inicio";
  tempoDaPagina(state.pagina);
  render();
}
