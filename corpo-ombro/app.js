import {
  FONTE,
  ORDEM_DESENHO,
  MARCOS_OSSEOS,
  VIEWBOX,
  PRESERVE,
  DESVIO_X,
} from "./data.js";
import {
  clonarFonte,
  contornoPorId,
  marcoPorId,
  marcosComoObjetos,
  distanciaEntreMarcos,
  formatarUnidades,
  paresOsseosSemRepeticao,
  aplicarDesvioEscapula,
  compararCaminhosComFonte,
  todosCaminhosIguais,
  criarEstadoInicial,
  empilharHistorico,
  desfazer,
  rotuloEscolhas,
} from "./core.js";

/** Cópia de teste — única mutável; a fonte permanece congelada. */
let copia = clonarFonte(FONTE);
/** Estado único da interface (persiste ao trocar de versão). */
let estado = criarEstadoInicial();

const $ = (sel, root = document) => root.querySelector(sel);

function contornoEscAtual() {
  return contornoPorId(copia, "escR");
}

function sincronizarCopiaComDesvio() {
  aplicarDesvioEscapula(copia, estado.desvioArtificial);
}

function opacTrapEfetiva() {
  if (estado.isolarEsc) return 0;
  return estado.opacTrap;
}

function nomesCurtos(id) {
  const mapa = {
    escR: "Escápula",
    trap: "Trapézio",
    umerR: "Úmero",
    coluna: "Coluna",
    apo: "Aponeurose",
    costelas: "Costelas",
    medR: "Âng. superior",
    infR: "Âng. inferior",
    acrR: "Acrômio",
    gR: "Centro umeral",
  };
  return mapa[id] ?? id;
}

function defsComuns(prefix) {
  return `
    <clipPath id="${prefix}-clip-esc"><path d="${escPathFonte()}" /></clipPath>
    <clipPath id="${prefix}-clip-trap"><path d="${pathId("trap")}" /></clipPath>
    <clipPath id="${prefix}-clip-umer"><path d="${pathId("umerR")}" /></clipPath>
    <clipPath id="${prefix}-clip-apo"><path d="${pathId("apo")}" /></clipPath>
    <clipPath id="${prefix}-clip-cost"><path d="${pathId("costelas")}" /></clipPath>
    <clipPath id="${prefix}-clip-col"><path d="${pathId("coluna")}" /></clipPath>
  `;
}

function pathId(id) {
  return contornoPorId(copia, id)?.d ?? "";
}

function escPathFonte() {
  return FONTE.contornos.find((c) => c.id === "escR").d;
}

function escPathCopia() {
  return contornoEscAtual()?.d ?? escPathFonte();
}

function overlayTracado(prefix) {
  if (!estado.tracadoOriginal) return "";
  return `<path id="${prefix}-tracado-escR" class="tracado-original" d="${escPathFonte()}" fill="none" stroke="#1a1a1a" stroke-width="1.4" stroke-dasharray="5 4" opacity="0.85" pointer-events="none" />`;
}

function camadaMarcos(prefix, estilo = "atlas") {
  const marcos = marcosComoObjetos(copia).filter((m) => MARCOS_OSSEOS.includes(m.id) || m.id === "gR");
  return marcos
    .map((m) => {
      const ativo = m.id === estado.marcoAtivo;
      const r = ativo ? 4.2 : 3;
      const fill =
        estilo === "tecnico"
          ? ativo
            ? "#111"
            : m.tipo === "estimado"
              ? "#777"
              : "#333"
          : ativo
            ? "#6b2e1c"
            : m.tipo === "estimado"
              ? "#9a8068"
              : "#4a3828";
      const stroke = estilo === "tecnico" ? "#fff" : "#f6ecdc";
      return `<g class="marco" data-id="${m.id}">
        <circle id="${prefix}-marco-${m.id}" cx="${m.x}" cy="${m.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.2" />
        ${ativo ? `<circle cx="${m.x}" cy="${m.y}" r="8" fill="none" stroke="${fill}" stroke-width="1" opacity="0.55" />` : ""}
      </g>`;
    })
    .join("");
}

/* ========== A · Atlas editorial ========== */
function renderAtlas() {
  const p = "atlas";
  const destaque = estado.destaqueAtlas;
  const opac = (id) => {
    if (!destaque) return 1;
    return id === destaque ? 1 : 0.22;
  };

  const hachura = `
    <pattern id="${p}-hatch-osso" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
      <line x1="0" y1="0" x2="0" y2="6" stroke="#8a6b4a" stroke-width="0.55" opacity="0.45" />
    </pattern>
    <pattern id="${p}-hatch-musc" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
      <line x1="0" y1="0" x2="0" y2="5" stroke="#8f4a35" stroke-width="0.7" opacity="0.4" />
    </pattern>
  `;

  const pecas = {
    costelas: `<g opacity="${opac("costelas")}"><path d="${pathId("costelas")}" fill="#e8d9c4" stroke="#a89070" stroke-width="0.8" /><g clip-path="url(#${p}-clip-cost)"><rect x="450" y="450" width="500" height="700" fill="url(#${p}-hatch-osso)" /></g></g>`,
    coluna: `<g opacity="${opac("coluna")}"><path d="${pathId("coluna")}" fill="#d9c4a8" stroke="#7a6248" stroke-width="1.05" stroke-linejoin="round" /><g clip-path="url(#${p}-clip-col)"><rect x="560" y="300" width="140" height="900" fill="url(#${p}-hatch-osso)" /></g></g>`,
    apo: `<g opacity="${opac("apo")}"><path d="${pathId("apo")}" fill="#c9a08a" stroke="#8a5a45" stroke-width="0.7" opacity="0.85" /></g>`,
    umerR: `<g opacity="${opac("umerR")}"><path d="${pathId("umerR")}" fill="#cbb396" stroke="#6e5640" stroke-width="1.15" stroke-linejoin="round" /><g clip-path="url(#${p}-clip-umer)"><rect x="960" y="540" width="200" height="600" fill="url(#${p}-hatch-osso)" /></g></g>`,
    escR: `<g opacity="${opac("escR")}"><path d="${escPathCopia()}" fill="#bfa078" stroke="#5c4330" stroke-width="1.35" stroke-linejoin="round" /><g clip-path="url(#${p}-clip-esc)"><rect x="800" y="520" width="250" height="300" fill="url(#${p}-hatch-osso)" /></g></g>`,
    trap: `<g opacity="${opac("trap")}"><path d="${pathId("trap")}" fill="#b56a4e" stroke="#7a3d2c" stroke-width="0.95" opacity="0.88" /><g clip-path="url(#${p}-clip-trap)"><rect x="670" y="280" width="350" height="760" fill="url(#${p}-hatch-musc)" /></g></g>`,
  };

  const corpo = ORDEM_DESENHO.map((id) => pecas[id]).join("");

  // Nomes curtos na margem — parte do Atlas editorial
  const itemsLegenda = [
    { id: "escR", x: 1105, y: 640, tx: 1120, ty: 636 },
    { id: "trap", x: 760, y: 380, tx: 620, ty: 360 },
    { id: "umerR", x: 1090, y: 900, tx: 1105, ty: 920 },
  ];
  const legendas = itemsLegenda
    .map((it) => {
      const m = marcoAncora(it.id);
      const x1 = m ? m.x : it.x;
      const y1 = m ? m.y : it.y;
      return `<g class="legenda-atlas" data-peca="${it.id}">
        <line x1="${x1}" y1="${y1}" x2="${it.tx}" y2="${it.ty}" stroke="#7a6248" stroke-width="0.6" />
        <circle cx="${x1}" cy="${y1}" r="2" fill="#7a6248" />
        <text class="atlas-legenda" x="${it.tx}" y="${it.ty}" ${it.tx < 700 ? 'text-anchor="end"' : ""}>${nomesCurtos(it.id)}</text>
      </g>`;
    })
    .join("");

  const marcoLabels = MARCOS_OSSEOS.map((id) => {
    const m = marcoPorId(copia, id);
    if (!m) return "";
    const dx = id === "acrR" ? 10 : -10;
    const anchor = id === "acrR" ? "start" : "end";
    return `<text class="marco-label" x="${m.x + dx}" y="${m.y - 8}" text-anchor="${anchor}">${nomesCurtos(id)}</text>`;
  }).join("");

  return `
    <svg class="prancha" viewBox="${VIEWBOX}" preserveAspectRatio="${PRESERVE}" role="img" aria-label="Atlas editorial: ombro direito visto de costas">
      <defs>
        ${defsComuns(p)}
        ${hachura}
        <filter id="${p}-papel" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.92  0 0 0 0 0.88  0 0 0 0 0.8  0 0 0 0.04 0" />
        </filter>
      </defs>
      <rect x="593" y="411" width="514" height="435" fill="#f6ecdc" />
      <rect x="593" y="411" width="514" height="435" filter="url(#${p}-papel)" opacity="0.35" />
      ${corpo}
      ${overlayTracado(p)}
      ${legendas}
      ${marcoLabels}
      ${camadaMarcos(p, "atlas")}
    </svg>
  `;
}

function marcoAncora(pecaId) {
  if (pecaId === "escR") return marcoPorId(copia, estado.marcoAtivo) || marcoPorId(copia, "infR");
  if (pecaId === "trap") return { x: 740, y: 420 };
  if (pecaId === "umerR") return marcoPorId(copia, "gR");
  return null;
}

/* ========== B · Relevo 2,5D ========== */
function renderRelevo() {
  const p = "relevo";
  const luzEsq = estado.luzRelevo === "esquerda";
  const ox = luzEsq ? -3.5 : 3.5;
  const gradDir = luzEsq ? "0%" : "100%";
  const gradOpp = luzEsq ? "100%" : "0%";
  const opacT = opacTrapEfetiva() / 100;
  const soEsc = estado.isolarEsc;

  // Sombras suaves nas bordas — efeito gráfico, não modelo 3D
  const pecaRelevo = (id, stroke, d, opacity = 1) => {
    if (soEsc && id !== "escR") return "";
    return `<g opacity="${opacity}" class="peca-relevo" data-id="${id}">
      <path d="${d}" fill="#0a0e12" opacity="0.28" transform="translate(${ox} 3.5)" />
      <path d="${d}" fill="url(#${p}-mat-${id})" stroke="${stroke}" stroke-width="1.1" stroke-linejoin="round" />
      <path d="${d}" fill="none" stroke="url(#${p}-borda-${id})" stroke-width="2.2" opacity="0.55" />
    </g>`;
  };

  const matDefs = `
    <linearGradient id="${p}-mat-costelas" x1="${gradDir}" y1="0%" x2="${gradOpp}" y2="100%">
      <stop offset="0%" stop-color="#c8b89a"/><stop offset="45%" stop-color="#a89478"/><stop offset="100%" stop-color="#7d6a52"/>
    </linearGradient>
    <linearGradient id="${p}-mat-coluna" x1="${gradDir}" y1="0%" x2="${gradOpp}" y2="80%">
      <stop offset="0%" stop-color="#e0d0b8"/><stop offset="50%" stop-color="#b9a488"/><stop offset="100%" stop-color="#8a7458"/>
    </linearGradient>
    <linearGradient id="${p}-mat-apo" x1="${gradDir}" y1="0%" x2="${gradOpp}" y2="100%">
      <stop offset="0%" stop-color="#b88870"/><stop offset="100%" stop-color="#7a5040"/>
    </linearGradient>
    <linearGradient id="${p}-mat-umerR" x1="${gradDir}" y1="20%" x2="${gradOpp}" y2="100%">
      <stop offset="0%" stop-color="#e6d4b8"/><stop offset="55%" stop-color="#c4ad8c"/><stop offset="100%" stop-color="#8f7858"/>
    </linearGradient>
    <linearGradient id="${p}-mat-escR" x1="${gradDir}" y1="0%" x2="${gradOpp}" y2="100%">
      <stop offset="0%" stop-color="#f0e0c4"/><stop offset="40%" stop-color="#d2b892"/><stop offset="100%" stop-color="#9a7e58"/>
    </linearGradient>
    <linearGradient id="${p}-mat-trap" x1="${gradDir}" y1="0%" x2="${gradOpp}" y2="100%">
      <stop offset="0%" stop-color="#d4785c"/><stop offset="50%" stop-color="#a85038"/><stop offset="100%" stop-color="#6e3020"/>
    </linearGradient>
    <linearGradient id="${p}-borda-costelas" x1="${gradDir}" y1="0%" x2="${gradOpp}" y2="0%">
      <stop offset="0%" stop-color="#fff6e8" stop-opacity="0.5"/><stop offset="100%" stop-color="#000" stop-opacity="0.35"/>
    </linearGradient>
    <linearGradient id="${p}-borda-coluna" x1="${gradDir}" y1="0%" x2="${gradOpp}" y2="0%">
      <stop offset="0%" stop-color="#fff6e8" stop-opacity="0.45"/><stop offset="100%" stop-color="#000" stop-opacity="0.3"/>
    </linearGradient>
    <linearGradient id="${p}-borda-apo" x1="${gradDir}" y1="0%" x2="${gradOpp}" y2="0%">
      <stop offset="0%" stop-color="#ffd0b8" stop-opacity="0.35"/><stop offset="100%" stop-color="#000" stop-opacity="0.3"/>
    </linearGradient>
    <linearGradient id="${p}-borda-umerR" x1="${gradDir}" y1="0%" x2="${gradOpp}" y2="0%">
      <stop offset="0%" stop-color="#fff8ea" stop-opacity="0.55"/><stop offset="100%" stop-color="#000" stop-opacity="0.35"/>
    </linearGradient>
    <linearGradient id="${p}-borda-escR" x1="${gradDir}" y1="0%" x2="${gradOpp}" y2="0%">
      <stop offset="0%" stop-color="#fffaf0" stop-opacity="0.6"/><stop offset="100%" stop-color="#000" stop-opacity="0.4"/>
    </linearGradient>
    <linearGradient id="${p}-borda-trap" x1="${gradDir}" y1="0%" x2="${gradOpp}" y2="0%">
      <stop offset="0%" stop-color="#ffc8b0" stop-opacity="0.4"/><stop offset="100%" stop-color="#000" stop-opacity="0.45"/>
    </linearGradient>
    ${
      estado.escolhaRelevo
        ? `<filter id="${p}-fosco" x="-8%" y="-8%" width="116%" height="116%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.2" result="b"/>
      <feOffset dx="${ox * 0.4}" dy="1" result="o"/>
      <feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>`
        : ""
    }
  `;

  const filtro = estado.escolhaRelevo ? `filter="url(#${p}-fosco)"` : "";

  const corpo = `
    ${pecaRelevo("costelas", "#6a5a45", pathId("costelas"))}
    ${pecaRelevo("coluna", "#5a4a38", pathId("coluna"))}
    ${pecaRelevo("apo", "#5a3830", pathId("apo"), soEsc ? 0 : 0.9)}
    ${pecaRelevo("umerR", "#4a3a28", pathId("umerR"))}
    <g ${filtro}>${pecaRelevo("escR", "#3a2a18", escPathCopia())}</g>
    ${pecaRelevo("trap", "#4a2018", pathId("trap"), opacT)}
  `;

  return `
    <svg class="prancha" viewBox="${VIEWBOX}" preserveAspectRatio="${PRESERVE}" role="img" aria-label="Relevo 2,5D: camadas de tecido do ombro direito">
      <defs>
        ${defsComuns(p)}
        ${matDefs}
        <!-- clip da escápula usa o path original para manter recorte fixo -->
        <clipPath id="${p}-clip-esc-fix"><path d="${escPathFonte()}" /></clipPath>
      </defs>
      <rect x="593" y="411" width="514" height="435" fill="#1c2228" />
      ${corpo}
      ${overlayTracado(p)}
      ${camadaMarcos(p, "atlas")}
    </svg>
  `;
}

/* ========== C · Estudo técnico ========== */
function renderTecnico(prefix = "tec", comExtrasCombinados = false) {
  const p = prefix;
  const a = marcoPorId(copia, estado.pontoA);
  const b = marcoPorId(copia, estado.pontoB);
  const dist = a && b ? distanciaEntreMarcos(copia, estado.pontoA, estado.pontoB) : null;
  const distTxt = formatarUnidades(dist);

  const grade = `
    <pattern id="${p}-grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M20 0H0V20" fill="none" stroke="#d5dae0" stroke-width="0.5"/>
    </pattern>
    <pattern id="${p}-grid-fine" width="5" height="5" patternUnits="userSpaceOnUse">
      <path d="M5 0H0V5" fill="none" stroke="#e8ebef" stroke-width="0.35"/>
    </pattern>
  `;

  const desvioNota = estado.desvioArtificial
    ? `<text x="1020" y="820" class="tec-coord" fill="#8b3a2a" text-anchor="end">Desvio artificial +${DESVIO_X} u X</text>`
    : "";

  const segmento =
    a && b
      ? (() => {
          const ticks = graduacao(a.x, a.y, b.x, b.y, 8);
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          return `
          <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#111" stroke-width="1.2" />
          ${ticks}
          <circle cx="${a.x}" cy="${a.y}" r="3.5" fill="#111" />
          <circle cx="${b.x}" cy="${b.y}" r="3.5" fill="#111" />
          <text class="tec-medida" x="${mx + 8}" y="${my - 8}">${distTxt} u</text>
          <text class="tec-coord" x="${a.x + 6}" y="${a.y - 10}">A · ${estado.pontoA}</text>
          <text class="tec-coord" x="${b.x + 6}" y="${b.y - 10}">B · ${estado.pontoB}</text>
        `;
        })()
      : "";

  const coords = MARCOS_OSSEOS.map((id) => {
    const m = marcoPorId(copia, id);
    const aDireita = id === "acrR";
    const x = aDireita ? m.x - 10 : m.x + 8;
    const anchor = aDireita ? "end" : "start";
    const y = aDireita ? m.y - 10 : m.y + 16;
    return `<text class="tec-coord" x="${x}" y="${y}" text-anchor="${anchor}">${id} (${m.x}, ${m.y})</text>`;
  }).join("");

  const escOriginalTracejado = estado.desvioArtificial
    ? `<path d="${escPathFonte()}" fill="none" stroke="#555" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.9" />`
    : "";

  const relevoExtra =
    comExtrasCombinados && estado.escolhaRelevo
      ? `<path d="${escPathCopia()}" fill="#d2b892" opacity="0.35" />`
      : "";

  const atlasExtra =
    comExtrasCombinados && estado.escolhaAtlas
      ? MARCOS_OSSEOS.map((id) => {
          const m = marcoPorId(copia, id);
          return `<text class="atlas-legenda" x="${m.x - 8}" y="${m.y - 12}" text-anchor="end">${nomesCurtos(id)}</text>`;
        }).join("")
      : "";

  return `
    <svg class="prancha" viewBox="${VIEWBOX}" preserveAspectRatio="${PRESERVE}" role="img" aria-label="Estudo técnico: medição entre marcos ósseos">
      <defs>
        ${defsComuns(p)}
        ${grade}
      </defs>
      <rect x="593" y="411" width="514" height="435" fill="#fafafa" />
      <rect x="593" y="411" width="514" height="435" fill="url(#${p}-grid-fine)" />
      <rect x="593" y="411" width="514" height="435" fill="url(#${p}-grid)" />
      ${relevoExtra}
      <path d="${pathId("costelas")}" fill="none" stroke="#b0b6be" stroke-width="0.8" />
      <path d="${pathId("coluna")}" fill="none" stroke="#8a9098" stroke-width="1" />
      <path d="${pathId("apo")}" fill="none" stroke="#a8a0a0" stroke-width="0.7" stroke-dasharray="2 2" />
      <path d="${pathId("umerR")}" fill="none" stroke="#555" stroke-width="1.15" />
      ${escOriginalTracejado}
      <path d="${escPathCopia()}" fill="${estado.desvioArtificial ? "rgba(180,80,60,0.12)" : "none"}" stroke="#111" stroke-width="1.4" />
      <path d="${pathId("trap")}" fill="none" stroke="#888" stroke-width="0.9" opacity="0.7" />
      ${overlayTracado(p)}
      ${segmento}
      ${coords}
      ${atlasExtra}
      ${camadaMarcos(p, "tecnico")}
      ${desvioNota}
    </svg>
  `;
}

function graduacao(x1, y1, x2, y2, n) {
  const parts = [];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x1 + dx * t;
    const y = y1 + dy * t;
    const major = i === 0 || i === n || i === n / 2;
    const h = major ? 5 : 3;
    parts.push(
      `<line x1="${x - nx * h}" y1="${y - ny * h}" x2="${x + nx * h}" y2="${y + ny * h}" stroke="#111" stroke-width="${major ? 1.1 : 0.7}" />`
    );
  }
  return parts.join("");
}

function renderCombinada() {
  // Combinação: base técnica (régua/lupa) + opcionais Atlas/Relevo
  return renderTecnico("comb", true);
}

function renderLupa() {
  const m = marcoPorId(copia, estado.marcoAtivo);
  if (!m) return "";
  const zoom = 3;
  const half = 36;
  const vb = `${m.x - half / zoom} ${m.y - half / zoom} ${(half * 2) / zoom} ${(half * 2) / zoom}`;
  const p = "lupa";
  return `
    <figure class="lupa-wrap">
      <svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Lupa 3× centrada em ${m.id}">
        <defs>
          <clipPath id="${p}-circ"><circle cx="${m.x}" cy="${m.y}" r="${half / zoom}" /></clipPath>
        </defs>
        <circle cx="${m.x}" cy="${m.y}" r="${half / zoom}" fill="#fff" stroke="#333" stroke-width="${0.4 / zoom}" />
        <g clip-path="url(#${p}-circ)">
          <path d="${pathId("coluna")}" fill="none" stroke="#999" stroke-width="${0.5 / zoom}" />
          <path d="${pathId("umerR")}" fill="none" stroke="#666" stroke-width="${0.55 / zoom}" />
          <path d="${escPathCopia()}" fill="none" stroke="#111" stroke-width="${0.7 / zoom}" />
          <path d="${pathId("trap")}" fill="none" stroke="#888" stroke-width="${0.45 / zoom}" />
          <circle cx="${m.x}" cy="${m.y}" r="${1.2 / zoom}" fill="#c0392b" />
        </g>
        <circle cx="${m.x}" cy="${m.y}" r="${half / zoom}" fill="none" stroke="#222" stroke-width="${0.5 / zoom}" />
      </svg>
      <figcaption>Lupa 3× · ${m.id} (${m.x}, ${m.y}) · medida independente do zoom</figcaption>
    </figure>
  `;
}

function captionVersao() {
  if (estado.versao === "atlas") {
    return "Atlas editorial · escápula direita, vista posterior · nomes na margem";
  }
  if (estado.versao === "relevo") {
    return "Relevo 2,5D · recortes por tecido · efeitos gráficos (não é modelo 3D)";
  }
  if (estado.versao === "combinada") {
    return "Combinação · base técnica com régua e lupa · Atlas/Relevo opcionais";
  }
  return "Estudo técnico · unidades da prancha (não calibradas) · vista geral";
}

function renderBoard() {
  sincronizarCopiaComDesvio();
  const shell = $("#board");
  shell.dataset.versao = estado.versao;
  let svg = "";
  if (estado.versao === "atlas") svg = renderAtlas();
  else if (estado.versao === "relevo") svg = renderRelevo();
  else if (estado.versao === "combinada") svg = renderCombinada();
  else svg = renderTecnico();
  shell.innerHTML = `<p class="board-caption">${captionVersao()}</p>${svg}`;
}

function painelControles() {
  const marcoOpts = MARCOS_OSSEOS.map(
    (id) =>
      `<option value="${id}" ${estado.marcoAtivo === id ? "selected" : ""}>${nomesCurtos(id)} (${id})</option>`
  ).join("");

  const pares = paresOsseosSemRepeticao();
  const parAtual = `${estado.pontoA}|${estado.pontoB}`;
  const parOpts = pares
    .map(([a, b]) => {
      const val = `${a}|${b}`;
      const alt = `${b}|${a}`;
      const sel = parAtual === val || parAtual === alt ? "selected" : "";
      return `<option value="${val}" ${sel}>${a} ↔ ${b}</option>`;
    })
    .join("");

  const dist = distanciaEntreMarcos(copia, estado.pontoA, estado.pontoB);
  const caminhos = compararCaminhosComFonte(copia);
  const iguais = caminhos.filter((c) => c.igual).length;

  const blocoComum = `
    <div class="grupo">
      <h2>Marcos</h2>
      <label class="campo">Marco ativo
        <select id="sel-marco" aria-label="Selecionar marco ósseo">${marcoOpts}</select>
      </label>
      <label class="check"><input type="checkbox" id="chk-tracado" ${estado.tracadoOriginal ? "checked" : ""}> Traçado original (escR)</label>
    </div>
  `;

  let especifico = "";

  if (estado.versao === "atlas") {
    especifico = `
      <div class="grupo">
        <h2>Peças</h2>
        <div class="grupo-row" role="group" aria-label="Destacar peça">
          <button type="button" data-destaque="escR" aria-pressed="${estado.destaqueAtlas === "escR"}">Escápula</button>
          <button type="button" data-destaque="trap" aria-pressed="${estado.destaqueAtlas === "trap"}">Trapézio</button>
          <button type="button" data-destaque="umerR" aria-pressed="${estado.destaqueAtlas === "umerR"}">Úmero</button>
          <button type="button" data-destaque="" aria-pressed="${estado.destaqueAtlas == null}">Conjunto</button>
        </div>
      </div>
    `;
  }

  if (estado.versao === "relevo") {
    especifico = `
      <div class="grupo">
        <h2>Luz e camadas</h2>
        <div class="grupo-row" role="group" aria-label="Direção da luz">
          <button type="button" data-luz="esquerda" aria-pressed="${estado.luzRelevo === "esquerda"}">Luz esquerda</button>
          <button type="button" data-luz="direita" aria-pressed="${estado.luzRelevo === "direita"}">Luz direita</button>
        </div>
        <label class="campo">Opacidade do trapézio <output id="out-trap">${estado.opacTrap}%</output>
          <input type="range" id="rng-trap" min="0" max="100" value="${estado.opacTrap}" ${estado.isolarEsc ? "disabled" : ""} aria-valuetext="${estado.opacTrap} por cento">
        </label>
        <label class="check"><input type="checkbox" id="chk-isolar" ${estado.isolarEsc ? "checked" : ""}> Isolar escápula</label>
        <p class="aviso">Efeitos de material e sombra são gráficos. Não é modelo 3D.</p>
      </div>
    `;
  }

  if (estado.versao === "tecnico" || estado.versao === "combinada") {
    especifico = `
      <div class="grupo">
        <h2>Medição</h2>
        <label class="campo">Par de marcos ósseos
          <select id="sel-par" aria-label="Par para medir">${parOpts}</select>
        </label>
        <p class="leitura" id="leitura-dist" role="status">Distância: <strong>${formatarUnidades(dist)} u</strong></p>
        <p class="aviso">Espaço original da prancha. A lupa não altera o resultado.</p>
        ${estado.versao === "tecnico" || estado.escolhaTecnico ? renderLupa() : ""}
      </div>
      <div class="grupo">
        <h2>Teste de desvio</h2>
        <div class="grupo-row">
          <button type="button" id="btn-desvio" aria-pressed="${estado.desvioArtificial}">Simular desvio (+${DESVIO_X} u)</button>
          <button type="button" id="btn-realinhar">Realinhar</button>
        </div>
        <p class="${estado.desvioArtificial ? "aviso artificial" : "aviso"}" role="status">
          ${estado.desvioArtificial ? `Deslocamento artificial ativo (+${DESVIO_X} u em X). Não valida anatomia.` : "Desvio zero. Original preservado."}
        </p>
      </div>
    `;
  }

  if (estado.versao === "combinada") {
    especifico += `
      <div class="grupo">
        <h2>Combinação</h2>
        <p class="aviso">Base: régua e lupa do Técnico. Atlas e Relevo são opcionais via escolhas abaixo.</p>
      </div>
    `;
  }

  return `
    ${blocoComum}
    ${especifico}
    <details class="detalhes">
      <summary>Detalhes e limites</summary>
      <p class="aviso">Vista: ${FONTE.vista}. Matriz ${FONTE.espaco[0]}×${FONTE.espaco[1]}. Recorte ${VIEWBOX}.</p>
      <p class="aviso">Faltam calibração física, superfície 3D real, orientação de fibras e eixos validados. gR é estimado.</p>
      <p class="aviso">Caminhos vs fonte: ${iguais}/6 idênticos${estado.desvioArtificial ? " (escR diverge de propósito)" : ""}.</p>
    </details>
  `;
}

function renderTudo() {
  sincronizarCopiaComDesvio();
  renderBoard();
  $("#controles").innerHTML = painelControles();
  $("#status-escolhas").textContent = rotuloEscolhas(estado);
  $("#chk-atlas").checked = estado.escolhaAtlas;
  $("#chk-relevo").checked = estado.escolhaRelevo;
  $("#chk-tecnico").checked = estado.escolhaTecnico;
  document.querySelectorAll(".versoes button").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.versao === estado.versao));
  });
  ligarControles();
}

function ligarControles() {
  const selMarco = $("#sel-marco");
  if (selMarco) {
    selMarco.addEventListener("change", () => {
      estado.marcoAtivo = selMarco.value;
      renderTudo();
    });
  }

  const chkTr = $("#chk-tracado");
  if (chkTr) {
    chkTr.addEventListener("change", () => {
      estado.tracadoOriginal = chkTr.checked;
      renderBoard();
    });
  }

  document.querySelectorAll("[data-destaque]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const v = btn.dataset.destaque;
      estado.destaqueAtlas = v === "" ? null : v;
      renderTudo();
    });
  });

  document.querySelectorAll("[data-luz]").forEach((btn) => {
    btn.addEventListener("click", () => {
      estado.luzRelevo = btn.dataset.luz;
      renderTudo();
    });
  });

  const rng = $("#rng-trap");
  if (rng) {
    rng.addEventListener("input", () => {
      estado.opacTrap = Number(rng.value);
      const out = $("#out-trap");
      if (out) out.textContent = `${estado.opacTrap}%`;
      renderBoard();
    });
  }

  const iso = $("#chk-isolar");
  if (iso) {
    iso.addEventListener("change", () => {
      if (iso.checked) {
        estado.opacTrapAntesIsolar = estado.opacTrap;
        estado.isolarEsc = true;
      } else {
        estado.isolarEsc = false;
        estado.opacTrap = estado.opacTrapAntesIsolar;
      }
      renderTudo();
    });
  }

  const selPar = $("#sel-par");
  if (selPar) {
    selPar.addEventListener("change", () => {
      const [a, b] = selPar.value.split("|");
      estado.pontoA = a;
      estado.pontoB = b;
      renderTudo();
    });
  }

  const btnDesvio = $("#btn-desvio");
  if (btnDesvio) {
    btnDesvio.addEventListener("click", () => {
      estado.desvioArtificial = true;
      sincronizarCopiaComDesvio();
      renderTudo();
    });
  }

  const btnReal = $("#btn-realinhar");
  if (btnReal) {
    btnReal.addEventListener("click", () => {
      estado.desvioArtificial = false;
      sincronizarCopiaComDesvio();
      renderTudo();
    });
  }
}

function montarShell() {
  $("#app").innerHTML = `
    <header class="brand-bar">
      <div>
        <h1>CORPO <span>· Ombro</span></h1>
        <p class="pergunta">Consigo localizar a escápula, ver as camadas e conferir a distância entre os mesmos dois pontos?</p>
      </div>
      <nav class="versoes" aria-label="Versões da prancha">
        <button type="button" data-versao="atlas" aria-pressed="true">Atlas editorial</button>
        <button type="button" data-versao="relevo" aria-pressed="false">Relevo 2,5D</button>
        <button type="button" data-versao="tecnico" aria-pressed="false">Estudo técnico</button>
        <button type="button" data-versao="combinada" aria-pressed="false">Combinação</button>
      </nav>
    </header>
    <div class="stage">
      <div id="board" class="board-shell" data-versao="atlas"></div>
      <aside id="controles" class="controles" aria-label="Controles da prancha"></aside>
    </div>
    <footer class="rodape-escolhas">
      <div class="escolhas-checks" role="group" aria-label="Melhorias a guardar">
        <label class="check"><input type="checkbox" id="chk-atlas"> Legendas do Atlas</label>
        <label class="check"><input type="checkbox" id="chk-relevo"> Acabamento do Relevo</label>
        <label class="check"><input type="checkbox" id="chk-tecnico"> Régua e lupa do Técnico</label>
      </div>
      <p class="status-linha" id="status-escolhas"></p>
      <div class="grupo-row">
        <button type="button" id="btn-guardar">Guardar comparação</button>
        <button type="button" id="btn-desfazer">Desfazer</button>
      </div>
    </footer>
  `;

  document.querySelectorAll(".versoes button").forEach((btn) => {
    btn.addEventListener("click", () => {
      estado.versao = btn.dataset.versao;
      renderTudo();
    });
  });

  $("#chk-atlas").addEventListener("change", (e) => {
    estado.escolhaAtlas = e.target.checked;
    $("#status-escolhas").textContent = rotuloEscolhas(estado);
    if (estado.versao === "combinada") renderTudo();
  });
  $("#chk-relevo").addEventListener("change", (e) => {
    estado.escolhaRelevo = e.target.checked;
    $("#status-escolhas").textContent = rotuloEscolhas(estado);
    if (estado.versao === "combinada" || estado.versao === "relevo") renderTudo();
  });
  $("#chk-tecnico").addEventListener("change", (e) => {
    estado.escolhaTecnico = e.target.checked;
    $("#status-escolhas").textContent = rotuloEscolhas(estado);
    if (estado.versao === "combinada" || estado.versao === "tecnico") renderTudo();
  });

  $("#btn-guardar").addEventListener("click", () => {
    empilharHistorico(estado);
    $("#status-escolhas").textContent = rotuloEscolhas(estado) + " · estado guardado.";
  });

  $("#btn-desfazer").addEventListener("click", () => {
    const r = desfazer(estado);
    if (!r.mudou) {
      $("#status-escolhas").textContent = "Nada a desfazer.";
      return;
    }
    estado = r.estado;
    sincronizarCopiaComDesvio();
    renderTudo();
    $("#status-escolhas").textContent = rotuloEscolhas(estado) + " · desfeito.";
  });

  renderTudo();
}

montarShell();

/** Exporta para testes manuais no console */
window.CORPO_OMBRO = {
  FONTE,
  get copia() {
    return copia;
  },
  get estado() {
    return estado;
  },
  compararCaminhosComFonte: () => compararCaminhosComFonte(copia),
  todosCaminhosIguais: () => todosCaminhosIguais(copia),
  distancia: (a, b) => formatarUnidades(distanciaEntreMarcos(copia, a, b)),
};
