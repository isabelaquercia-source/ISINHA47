const { test } = require("node:test");
const assert = require("node:assert/strict");
const { totalRodadas, criarRodada } = require("./core.js");

test("cinco rodadas fáceis, com duas a seis estrelas e três opções únicas", () => {
  assert.equal(totalRodadas, 5);
  for (let index = 0; index < totalRodadas; index += 1) {
    const { quantidade, opcoes } = criarRodada(index, () => 0);
    assert.equal(quantidade, index + 2);
    assert.equal(new Set(opcoes).size, 3);
    assert.deepEqual(opcoes.toSorted((a, b) => a - b), [quantidade - 1, quantidade, quantidade + 1]);
  }
});

test("a ordem das respostas muda com o sorteio", () => {
  assert.notDeepEqual(criarRodada(0, () => 0).opcoes, criarRodada(0, () => 0.99).opcoes);
});
