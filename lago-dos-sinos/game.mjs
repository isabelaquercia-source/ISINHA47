import { LAGOS, tracarLuz } from "./core.mjs";

const porId = (id) => document.getElementById(id);
const espelhos = porId("espelhos");
const flores = porId("flores");
const sementes = porId("sementes");
const solar = porId("sol");
const raio = porId("raio");
const halo = porId("halo");
const contador = porId("contador");
const mensagem = porId("mensagem");
const guia = document.querySelector(".guide");
const titulo = porId("fase-nome");
const avancar = porId("avancar");
const som = porId("som");

let fase = 0;
let orientacoes;
let acesas;
let completo;
let audio;
let comSom = false;

const centro = (n) => n * 100 + 50;
const posicao = ([x, y]) => `translate(${centro(x)} ${centro(y)})`;

function tocarSinos(indices, vitoria) {
  if (!comSom || audio.state !== "running") return;
  const escala = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const notas = vitoria ? [0, 2, 4, 5] : indices;
  notas.forEach((nota, i) => {
    const inicio = audio.currentTime + i * .087;
    const oscilador = audio.createOscillator();
    const volume = audio.createGain();
    oscilador.type = "sine";
    oscilador.frequency.setValueAtTime(escala[nota % escala.length], inicio);
    volume.gain.setValueAtTime(.001, inicio);
    volume.gain.exponentialRampToValueAtTime(.13, inicio + .018);
    volume.gain.exponentialRampToValueAtTime(.001, inicio + .62);
    oscilador.connect(volume).connect(audio.destination);
    oscilador.start(inicio);
    oscilador.stop(inicio + .63);
  });
}

function atualizarLuz(anunciar = false) {
  const resultado = tracarLuz(LAGOS[fase], orientacoes);
  const caminho = resultado.pontos.map(([x, y]) => `${centro(x)},${centro(y)}`).join(" ");
  raio.setAttribute("points", caminho);
  halo.setAttribute("points", caminho);
  const novas = [];
  resultado.acesas.forEach((acesa, i) => {
    flores.children[i].classList.toggle("acesa", acesa);
    sementes.children[i].classList.toggle("acesa", acesa);
    if (acesa && !acesas[i]) novas.push(i);
  });
  acesas = resultado.acesas;
  const total = acesas.filter(Boolean).length;
  const venceu = total === acesas.length;
  const ultima = fase === LAGOS.length - 1;
  const texto = venceu
    ? (ultima ? "O lago inteiro floresceu. Você concluiu todas as fases!" : "Todos os lótus floresceram!")
    : (fase === 0 ? "Dica: vire o espelho para levar luz ao lótus rosa." : "Siga o raio e procure os lótus que ainda estão apagados.");
  const contagem = `${total} / ${acesas.length}`;
  if (contador.textContent !== contagem) contador.textContent = contagem;
  if (mensagem.textContent !== texto) mensagem.textContent = texto;
  if (anunciar && novas.length) tocarSinos(novas, venceu && !completo);
  completo = venceu;
  guia.toggleAttribute("data-completo", completo);
  avancar.hidden = !completo;
}

function iniciarFase() {
  const lago = LAGOS[fase];
  orientacoes = lago.espelhos.map(([, , inclinacao]) => inclinacao);
  acesas = [];
  completo = false;
  porId("fase-numero").textContent = `Lago ${fase + 1} de ${LAGOS.length}`;
  titulo.textContent = lago.nome;
  porId("etapas").innerHTML = LAGOS.map((_, i) => `<i class="${i < fase ? "anterior" : i === fase ? "atual" : ""}"></i>`).join("");
  avancar.textContent = fase === LAGOS.length - 1 ? "Jogar novamente" : "Próximo lago →";

  solar.setAttribute("transform", posicao(lago.sol));
  flores.innerHTML = lago.lotus.map((ponto) => `
    <g transform="${posicao(ponto)}">
      <circle class="bloom" r="47" fill="url(#ouro)"/>
      <use href="#flor"/>
    </g>`).join("");
  sementes.innerHTML = lago.lotus.map(() => "<i></i>").join("");
  espelhos.innerHTML = lago.espelhos.map(([x, y, inclinacao], i) => `
    <button type="button" class="mirror-button" aria-label="Girar espelho ${i + 1}, linha ${y + 1}, coluna ${x + 1}"
      aria-pressed="${inclinacao}" style="grid-area:${y + 1}/${x + 1}">
      <svg viewBox="-34 -34 68 68" aria-hidden="true">
        <circle class="rim" r="26"/>
        <g class="glass">
          <rect x="-27" y="-7" width="54" height="14" rx="5" fill="#c99ef3" stroke="#20143e" stroke-width="2"/>
          <rect x="-23" y="-4" width="46" height="8" rx="3" fill="#8ce8f5"/>
          <path d="M-18-2h31" stroke="#f1fbff" stroke-width="2" stroke-linecap="round"/>
        </g>
      </svg>
    </button>`).join("");
  [...espelhos.children].forEach((botao, i) => {
    botao.addEventListener("click", () => {
      orientacoes[i] = !orientacoes[i];
      botao.setAttribute("aria-pressed", orientacoes[i]);
      atualizarLuz(true);
    });
  });
  atualizarLuz();
}

porId("reiniciar").addEventListener("click", iniciarFase);
avancar.addEventListener("click", () => {
  if (!completo) return;
  fase = (fase + 1) % LAGOS.length;
  iniciarFase();
  titulo.focus();
});

if (window.AudioContext) {
  som.addEventListener("click", async () => {
    comSom = !comSom;
    som.setAttribute("aria-pressed", comSom);
    som.textContent = comSom ? "Som ligado" : "Som";
    if (!comSom) return;
    try {
      audio ??= new AudioContext();
      await audio.resume();
    } catch {
      comSom = false;
      som.setAttribute("aria-pressed", false);
      som.textContent = "Som";
    }
  });
} else {
  som.hidden = true;
}

iniciarFase();
