import assert from "node:assert/strict";
import { test } from "node:test";
import { CARGA, SETORES, atualizar, projetar, pulso, setor } from "./core.mjs";

const quieto = { dx: 0, dy: 0, tiro: false };

test("sentinelas distantes se projetam perto do ponto de fuga", () => {
  const alvo = { x: .8, y: .7, z: 1 };
  assert.ok(projetar(alvo).escala < .5);
  assert.ok(projetar(alvo).x < alvo.x);
  assert.equal(projetar({ ...alvo, z: 0 }).y, alvo.y);
});

test("o pulso remove disparos e recarrega sem poder ser repetido imediatamente", () => {
  const s = setor();
  s.perigos.push({ x: .5, y: .5 });
  assert.equal(pulso(s), true);
  assert.equal(s.perigos.length, 0);
  assert.equal(s.pontos, 10);
  assert.equal(pulso(s), false);
  s.proximaOnda = Infinity;
  for (let i = 0; i < CARGA * 100; i++) atualizar(s, .01, quieto, 1, () => .5);
  atualizar(s, .01, quieto, 1);
  assert.equal(s.carga, CARGA);
});

test("um projétil pode derrubar uma sentinela, liberar cristal e somar pontos", () => {
  const s = setor();
  s.inimigos.push({ x: .5, y: .61, z: 0, vida: 1, tiro: 5, fase: 0, idade: 0 });
  s.tiros.push({ x: .5, y: .62 });
  assert.ok(atualizar(s, .01, quieto, 1).some(e => e.tipo === "explosao"));
  assert.equal(s.inimigos.length, 0);
  assert.equal(s.pontos, 100);
  s.x = s.cristais[0].x;
  s.y = s.cristais[0].y;
  assert.ok(atualizar(s, .01, quieto, 1).some(e => e.tipo === "cristal"));
  assert.equal(s.pontos, 175);
});

test("o chefe conclui um setor e o próximo restaura a nave sem apagar pontos", () => {
  const s = setor();
  s.ondas = SETORES[0].ondas;
  assert.ok(atualizar(s, .01, quieto, 1).some(e => e.tipo === "chefe"));
  assert.equal(s.inimigos[0].vida, SETORES[0].vida);
  s.inimigos[0].vida = 1;
  pulso(s);
  atualizar(s, .01, quieto, 1);
  assert.equal(s.resultado, "completo");
  const proximo = setor(1, s.pontos);
  assert.equal(proximo.vida, 3);
  assert.equal(proximo.pontos, 600);
  assert.equal(proximo.indice, 1);
});

test("perder o último coração encerra o voo", () => {
  const s = setor();
  s.vida = 1;
  s.perigos.push({ x: s.x, y: s.y, dx: 0, dy: 0 });
  assert.ok(atualizar(s, .01, quieto, 1).some(e => e.tipo === "dano"));
  assert.equal(s.resultado, "perdeu");
  assert.deepEqual(atualizar(s, .01, { ...quieto, tiro: true }, 1), []);
});
