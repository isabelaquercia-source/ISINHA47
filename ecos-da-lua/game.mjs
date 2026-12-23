import { ampliar, responder, RODADAS } from "./core.mjs";

const $ = id => document.getElementById(id);
const botoes = [...document.querySelectorAll(".note")];
const nomes = ["Estrela", "Lua", "Cristal", "Órbita"];
const status = $("status");
const start = $("start");
let sequencia = [];
let etapa = 0;
let modo = "parado";
let fila;
let luz;

function mostrar() {
  $("round").textContent = sequencia.length ? sequencia.length - 1 + "/" + RODADAS : "—";
  $("progress").textContent = sequencia.length ? etapa + "/" + sequencia.length : "—";
  for (const b of botoes) b.setAttribute("aria-disabled", String(modo !== "resposta"));
}

function acender(i) {
  clearTimeout(luz);
  for (const b of botoes) delete b.dataset.lit;
  botoes[i].dataset.lit = "";
  luz = setTimeout(() => delete botoes[i].dataset.lit, 350);
}

function mostrarSequencia() {
  modo = "sequencia";
  etapa = 0;
  mostrar();
  status.dataset.result = "";
  status.textContent = "Observe os sinais…";
  const mostrarNota = i => {
    if (i === sequencia.length) {
      modo = "resposta";
      mostrar();
      status.textContent = "Sua vez! Repita os sinais na ordem certa.";
      return;
    }
    acender(sequencia[i]);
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
    modo = "parado";
    status.dataset.result = "loss";
    status.textContent = "Era " + nomes[sequencia[etapa]] + ". Você chegou à rodada " + (sequencia.length - 1) + "!";
    start.textContent = "Tentar de novo";
    mostrar();
    return;
  }
  etapa++;
  if (resultado === "vitoria") {
    modo = "parado";
    status.dataset.result = "win";
    status.textContent = "Você repetiu todos os sinais nas cinco rodadas!";
    start.textContent = "Jogar de novo";
  } else if (resultado === "proxima") {
    modo = "intervalo";
    status.dataset.result = "win";
    status.textContent = "Isso! Agora a Lua vai adicionar um sinal.";
    fila = setTimeout(() => {
      sequencia = ampliar(sequencia, botoes.length);
      mostrarSequencia();
    }, 900);
  } else {
    const faltam = sequencia.length - etapa;
    status.textContent = faltam === 1 ? "Certo! Falta 1 sinal." : "Certo! Faltam " + faltam + " sinais.";
  }
  mostrar();
}

botoes.forEach((b, i) => b.addEventListener("click", () => jogar(i)));
start.addEventListener("click", () => {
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
