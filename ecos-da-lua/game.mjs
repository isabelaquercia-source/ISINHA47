import { ampliar, responder, RODADAS } from "./core.mjs";
import { criarSom } from "../hub/arcade-sound.mjs";

const $ = id => document.getElementById(id);
const botoes = [...document.querySelectorAll(".note")];
const nomes = ["Estrela", "Lua", "Cristal", "Órbita"];
const tons = [523, 659, 784, 1047];
const status = $("status");
const start = $("start");
const replay = $("replay");
const tocarSom = criarSom($("sound"), "isinha-ecos-som");
let sequencia = [];
let etapa = 0;
let modo = "parado";
let fila;
let luz;

function mostrar() {
  $("round").textContent = sequencia.length ? sequencia.length - 1 + "/" + RODADAS : "—";
  $("progress").textContent = sequencia.length ? etapa + "/" + sequencia.length : "—";
  replay.disabled = modo !== "resposta";
  for (const b of botoes) b.setAttribute("aria-disabled", String(modo !== "resposta"));
}

function acender(i) {
  clearTimeout(luz);
  for (const b of botoes) delete b.dataset.lit;
  botoes[i].dataset.lit = "";
  luz = setTimeout(() => delete botoes[i].dataset.lit, 350);
}

function mostrarSequencia(rever = false) {
  modo = "sequencia";
  if (!rever) etapa = 0;
  mostrar();
  status.dataset.result = "";
  status.textContent = "Observe os sinais…";
  const mostrarNota = i => {
    if (i === sequencia.length) {
      modo = "resposta";
      mostrar();
      status.textContent = rever && etapa > 0 ? "Sua vez! Continue do sinal " + (etapa + 1) + "." : "Sua vez! Repita os sinais na ordem certa.";
      return;
    }
    acender(sequencia[i]);
    tocarSom([tons[sequencia[i]]], .26);
    status.textContent = (i + 1) + " de " + sequencia.length + ": " + nomes[sequencia[i]];
    fila = setTimeout(() => mostrarNota(i + 1), 770);
  };
  fila = setTimeout(() => mostrarNota(0), 550);
}

function jogar(i) {
  if (modo !== "resposta") return;
  acender(i);
  const resultado = responder(sequencia, etapa, i);
  if (resultado === "erro") {
    tocarSom([247, 165], .23, "triangle");
    modo = "parado";
    status.dataset.result = "loss";
    status.textContent = "Era " + nomes[sequencia[etapa]] + ". Você chegou à rodada " + (sequencia.length - 1) + "!";
    start.textContent = "Tentar de novo";
    mostrar();
    return;
  }
  etapa++;
  if (resultado === "vitoria") {
    tocarSom([523, 659, 784, 1047], .28);
    modo = "parado";
    status.dataset.result = "win";
    status.textContent = "Você repetiu todos os sinais nas cinco rodadas!";
    start.textContent = "Jogar de novo";
  } else if (resultado === "proxima") {
    tocarSom([tons[i], 1047]);
    modo = "intervalo";
    status.dataset.result = "win";
    status.textContent = "Isso! Agora a Lua vai adicionar um sinal.";
    fila = setTimeout(() => {
      sequencia = ampliar(sequencia, botoes.length);
      mostrarSequencia();
    }, 900);
  } else {
    tocarSom([tons[i]]);
    const faltam = sequencia.length - etapa;
    status.textContent = faltam === 1 ? "Certo! Falta 1 sinal." : "Certo! Faltam " + faltam + " sinais.";
  }
  mostrar();
}

botoes.forEach((b, i) => b.addEventListener("click", () => jogar(i)));
replay.addEventListener("click", () => {
  if (modo === "resposta") mostrarSequencia(true);
});
start.addEventListener("click", () => {
  tocarSom([392], .1);
  clearTimeout(fila);
  clearTimeout(luz);
  for (const b of botoes) delete b.dataset.lit;
  sequencia = ampliar(ampliar([], botoes.length), botoes.length);
  start.textContent = "Reiniciar partida";
  mostrarSequencia();
});
document.addEventListener("keydown", e => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || !/^[1-4]$/.test(e.key)) return;
  jogar(Number(e.key) - 1);
});
