import { alternar, CANTEIROS, iniciar } from "./core.mjs";
import { criarSom } from "../hub/arcade-sound.mjs";

const $ = id => document.getElementById(id);
const board = $("board");
const status = $("status");
const next = $("next");
const tocarSom = criarSom($("sound"), "isinha-jardim-som");
let fase = 0;
let luzes, botoes, jogadas, ganhou;

function mostrar() {
  for (const [i, b] of botoes.entries()) {
    b.textContent = luzes[i] ? "☀" : "○";
    b.setAttribute("aria-pressed", String(luzes[i]));
    b.setAttribute("aria-disabled", String(ganhou));
  }
  $("lights").textContent = luzes.filter(Boolean).length + "/" + luzes.length;
  $("moves").textContent = jogadas;
  next.hidden = !ganhou;
  status.dataset.result = ganhou ? "win" : "";
}

function jogar(i) {
  if (ganhou) return;
  luzes = alternar(luzes, CANTEIROS[fase].lado, i);
  jogadas++;
  ganhou = luzes.every(Boolean);
  tocarSom([luzes[i] ? 660 : 392]);
  mostrar();
  if (ganhou) {
    tocarSom([523, 659, 784, 1047], .26);
    status.textContent = fase + 1 === CANTEIROS.length ? "Você acendeu os três canteiros!" : "Canteiro aceso! O próximo está esperando.";
    next.focus({ preventScroll: true });
  } else {
    status.textContent = luzes.filter(Boolean).length + " de " + luzes.length + " lanternas acesas.";
  }
}

function montar() {
  const { nome, lado } = CANTEIROS[fase];
  luzes = iniciar(CANTEIROS[fase]);
  jogadas = 0;
  ganhou = false;
  $("stage").textContent = "Canteiro " + (fase + 1) + " de " + CANTEIROS.length;
  $("level").textContent = nome;
  status.textContent = "Acenda todas as lanternas.";
  next.textContent = fase + 1 === CANTEIROS.length ? "Jogar de novo" : "Próximo canteiro";
  board.style.setProperty("--columns", lado);
  botoes = luzes.map((_, i) => {
    const b = document.createElement("button");
    b.className = "tile lantern";
    b.type = "button";
    b.setAttribute("aria-label", "Lanterna, linha " + (Math.floor(i / lado) + 1) + ", coluna " + (i % lado + 1));
    b.addEventListener("click", () => jogar(i));
    return b;
  });
  board.replaceChildren(...botoes);
  mostrar();
}

$("reset").addEventListener("click", montar);
next.addEventListener("click", () => {
  fase = (fase + 1) % CANTEIROS.length;
  montar();
  botoes[0].focus({ preventScroll: true });
});
montar();
