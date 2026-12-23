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

test("rever os sinais mantém a sequência e o progresso na rodada", async t => {
  class Controle extends EventTarget {
    dataset = {};
    setAttribute() {}
    click() {
      if (!this.disabled) this.dispatchEvent(new Event("click"));
    }
  }
  const ids = Object.fromEntries(["start", "sound", "replay", "status", "round", "progress"].map(id => [id, new Controle()]));
  const notas = Array.from({ length: 4 }, () => new Controle());
  const document = Object.assign(new EventTarget(), {
    getElementById: id => ids[id],
    querySelectorAll: () => notas,
  });
  const origDocumento = Object.getOwnPropertyDescriptor(globalThis, "document");
  const origJanela = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "document", { configurable: true, value: document });
  Object.defineProperty(globalThis, "window", { configurable: true, value: {} });
  t.after(() => {
    for (const [nome, original] of [["document", origDocumento], ["window", origJanela]]) {
      if (original) Object.defineProperty(globalThis, nome, original);
      else delete globalThis[nome];
    }
  });
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const sortear = t.mock.method(Math, "random", () => 0);
  await import("./game.mjs");
  const mostrar = () => {
    t.mock.timers.tick(550);
    assert.match(ids.status.textContent, /1 de 2: Estrela/);
    t.mock.timers.tick(770);
    assert.match(ids.status.textContent, /2 de 2: Estrela/);
    t.mock.timers.tick(770);
  };
  ids.start.click();
  mostrar();
  notas[0].click();
  ids.replay.click();
  assert.equal(ids.replay.disabled, true);
  assert.equal(ids.round.textContent, "1/5");
  assert.equal(ids.progress.textContent, "1/2");
  mostrar();
  assert.equal(ids.replay.disabled, false);
  assert.equal(sortear.mock.callCount(), 2);
  notas[0].click();
  t.mock.timers.tick(900);
  assert.equal(ids.round.textContent, "2/5");
});
