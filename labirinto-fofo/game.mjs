import { chegou, criarLabirinto, mover, recuperarProgresso, TAMANHOS } from "./core.mjs";

const CHAVE = "isinha47-labirinto-fofo-v1";
const CELULA = 48;
const TECLAS = new Map([
  ["arrowup", "cima"], ["w", "cima"],
  ["arrowright", "direita"], ["d", "direita"],
  ["arrowdown", "baixo"], ["s", "baixo"],
  ["arrowleft", "esquerda"], ["a", "esquerda"],
]);

const porId = (id) => document.getElementById(id);
const tabuleiro = porId("maze");
const bichinho = porId("player");
const rastro = porId("trail");
const brilhos = porId("sparkles");
const avancar = porId("avancar");
const visitadas = new Set();
let { fase, posicao } = lerProgresso();
let labirinto;
let gesto;

function lerProgresso() {
  try {
    return recuperarProgresso(JSON.parse(localStorage.getItem(CHAVE)));
  } catch {
    return recuperarProgresso(null);
  }
}

function salvarProgresso() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ fase, posicao }));
  } catch {
  }
}

function centro(casa) {
  const { lado } = labirinto;
  return [(casa % lado + .5) * CELULA, (Math.floor(casa / lado) + .5) * CELULA];
}

function desenharParedes() {
  const { lado, paredes } = labirinto;
  const linhas = [];
  tabuleiro.setAttribute("viewBox", `0 0 ${lado * CELULA} ${lado * CELULA}`);
  paredes.forEach((mascara, casa) => {
    const x = (casa % lado) * CELULA;
    const y = Math.floor(casa / lado) * CELULA;
    if (mascara & 1) linhas.push(`M${x} ${y}h${CELULA}`);
    if (mascara & 8) linhas.push(`M${x} ${y}v${CELULA}`);
    if (casa % lado === lado - 1) linhas.push(`M${x + CELULA} ${y}v${CELULA}`);
    if (casa >= lado * (lado - 1)) linhas.push(`M${x} ${y + CELULA}h${CELULA}`);
  });
  porId("walls").setAttribute("d", linhas.join(""));
}

function marcarRastro(casa) {
  if (visitadas.has(casa)) return;
  visitadas.add(casa);
  const [x, y] = centro(casa);
  const ponto = document.createElementNS(tabuleiro.namespaceURI, "circle");
  ponto.setAttribute("cx", x);
  ponto.setAttribute("cy", y);
  ponto.setAttribute("r", 3);
  rastro.append(ponto);
}

function atualizar(animar = false) {
  const [x, y] = centro(posicao);
  bichinho.classList.toggle("walking", animar);
  bichinho.style.transform = `translate(${x}px, ${y}px)`;
  const venceu = chegou(labirinto, posicao);
  const ultima = fase === TAMANHOS.length;
  tabuleiro.classList.toggle("won", venceu);
  porId("goal").toggleAttribute("hidden", venceu);
  brilhos.toggleAttribute("hidden", !venceu);
  avancar.hidden = !venceu;
  avancar.textContent = ultima ? "Jogar de novo" : "Próxima fase →";
  const status = venceu ? (ultima ? "Você encontrou todas as estrelas!" : "Oba! Você encontrou a estrela!") : "";
  if (porId("status").textContent !== status) porId("status").textContent = status;
}

function abrirFase() {
  labirinto = criarLabirinto(fase);
  desenharParedes();
  const [x, y] = centro(labirinto.estrela);
  porId("goal").setAttribute("transform", `translate(${x} ${y})`);
  brilhos.setAttribute("transform", `translate(${x} ${y})`);
  porId("fase").textContent = `Fase ${fase} de ${TAMANHOS.length}`;
  porId("tamanho").textContent = `${labirinto.lado} × ${labirinto.lado}`;
  rastro.replaceChildren();
  visitadas.clear();
  atualizar();
}

function andar(direcao) {
  if (chegou(labirinto, posicao)) return;
  const destino = mover(labirinto, posicao, direcao);
  if (destino === posicao) return;
  marcarRastro(posicao);
  posicao = destino;
  atualizar(true);
  salvarProgresso();
}

window.addEventListener("keydown", (evento) => {
  if (evento.altKey || evento.ctrlKey || evento.metaKey) return;
  const direcao = TECLAS.get(evento.key.toLowerCase());
  if (!direcao) return;
  evento.preventDefault();
  andar(direcao);
});

porId("pad").addEventListener("click", (evento) => {
  const botao = evento.target.closest("[data-direcao]");
  if (botao) andar(botao.dataset.direcao);
});

tabuleiro.addEventListener("pointerdown", (evento) => {
  if (!evento.isPrimary || evento.button !== 0) return;
  tabuleiro.setPointerCapture(evento.pointerId);
  gesto = { id: evento.pointerId, x: evento.clientX, y: evento.clientY };
});

tabuleiro.addEventListener("pointerup", (evento) => {
  if (gesto?.id !== evento.pointerId) return;
  const dx = evento.clientX - gesto.x;
  const dy = evento.clientY - gesto.y;
  gesto = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
  andar(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "direita" : "esquerda") : (dy > 0 ? "baixo" : "cima"));
});

for (const nome of ["pointercancel", "lostpointercapture"]) {
  tabuleiro.addEventListener(nome, (evento) => {
    if (gesto?.id === evento.pointerId) gesto = null;
  });
}

porId("reiniciar").addEventListener("click", () => {
  posicao = 0;
  abrirFase();
  salvarProgresso();
});

avancar.addEventListener("click", () => {
  if (!chegou(labirinto, posicao)) return;
  fase = fase === TAMANHOS.length ? 1 : fase + 1;
  posicao = 0;
  abrirFase();
  salvarProgresso();
  tabuleiro.focus({ preventScroll: true });
});

abrirFase();
