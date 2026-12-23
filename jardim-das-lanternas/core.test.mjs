import assert from "node:assert/strict";
import { test } from "node:test";
import { CANTEIROS, alternar, iniciar, vizinhas } from "./core.mjs";

test("alterna só a própria lanterna e as vizinhas ortogonais", () => {
  assert.deepEqual(vizinhas(3, 4), [4, 3, 5, 1, 7]);
  assert.deepEqual(vizinhas(3, 2), [2, 1, 5]);
  assert.deepEqual(vizinhas(3, 3), [3, 4, 0, 6]);
});

test("todos os canteiros começam apagados em parte e têm solução", () => {
  for (const canteiro of CANTEIROS) {
    const inicio = iniciar(canteiro);
    assert.ok(inicio.includes(false));
    const fim = canteiro.sementes.reduce((luzes, i) => alternar(luzes, canteiro.lado, i), inicio);
    assert.ok(fim.every(Boolean));
  }
});
