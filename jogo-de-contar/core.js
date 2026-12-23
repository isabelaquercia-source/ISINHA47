"use strict";

const totalRodadas = 5;

function criarRodada(indice, aleatorio = Math.random) {
  const quantidade = indice + 2;
  const opcoes = [quantidade - 1, quantidade, quantidade + 1];
  for (let i = opcoes.length - 1; i > 0; i -= 1) {
    const j = Math.floor(aleatorio() * (i + 1));
    [opcoes[i], opcoes[j]] = [opcoes[j], opcoes[i]];
  }
  return { quantidade, opcoes };
}

if (typeof module !== "undefined") module.exports = { totalRodadas, criarRodada };
