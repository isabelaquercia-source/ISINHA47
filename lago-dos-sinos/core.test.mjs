import test from "node:test";
import assert from "node:assert/strict";
import { LAGOS, tracarLuz } from "./core.mjs";

test("o espelho muda o rumo do raio sem apagar a flor anterior", () => {
  const lago = LAGOS[0];
  const sul = tracarLuz(lago, [false]);
  const norte = tracarLuz(lago, [true]);
  assert.deepEqual(sul.pontos[0], [-0.5, 3]);
  assert.deepEqual(sul.pontos.at(-1), [4, 5.5]);
  assert.deepEqual(norte.pontos.at(-1), [4, -0.5]);
  assert.deepEqual(sul.acesas, [true, false]);
  assert.deepEqual(norte.acesas, [true, true]);
});

test("cada lago começa incompleto e tem uma solução que ilumina todos os lótus", () => {
  for (const lago of LAGOS) {
    const inicial = lago.espelhos.map(([, , inclinacao]) => inclinacao);
    assert.ok(tracarLuz(lago, inicial).acesas.includes(false), lago.nome);
    const solucoes = [];
    for (let estado = 0; estado < 2 ** inicial.length; estado++) {
      const orientacoes = inicial.map((_, i) => Boolean(estado & (1 << i)));
      if (tracarLuz(lago, orientacoes).acesas.every(Boolean)) solucoes.push(orientacoes);
    }
    assert.equal(solucoes.length, 1, lago.nome);
  }
});
