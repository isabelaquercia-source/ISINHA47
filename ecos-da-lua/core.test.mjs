import assert from "node:assert/strict";
import { test } from "node:test";
import { ampliar, responder, RODADAS } from "./core.mjs";

test("cada rodada mantém a ordem e acrescenta um sinal", () => {
  const anterior = [2, 0];
  assert.deepEqual(ampliar(anterior, 4, () => .99), [2, 0, 3]);
  assert.deepEqual(anterior, [2, 0]);
});

test("só aceita o sinal esperado e vence depois da última rodada", () => {
  assert.equal(responder([2, 0], 0, 1), "erro");
  assert.equal(responder([2, 0], 0, 2), "continua");
  assert.equal(responder([2, 0], 1, 0), "proxima");
  assert.equal(responder(Array(RODADAS + 1).fill(0), RODADAS, 0), "vitoria");
});
