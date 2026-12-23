import assert from "node:assert/strict";
import { test } from "node:test";
import { CARGA, INTEGRIDADE, SETORES, atualizar, projetar, pulso, setor } from "./core.mjs";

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
  assert.equal(proximo.vida, INTEGRIDADE);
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

test("cada guardião tem um padrão próprio de disparo", () => {
  for (const [indice, primeira, segunda] of [[0, 3, 3], [1, 5, 5], [2, 10, 3]]) {
    const s = setor(indice);
    s.ondas = SETORES[indice].ondas;
    atualizar(s, 0, quieto, 1);
    const chefe = s.inimigos[0];
    chefe.z = chefe.tiro = 0;
    atualizar(s, .01, quieto, 1);
    assert.equal(s.perigos.length, primeira);
    if (indice === 2) assert.ok(s.perigos.some(p => p.dy < 0));
    else assert.ok(s.perigos.every(p => p.dy > 0));
    s.perigos = [];
    chefe.tiro = 0;
    atualizar(s, .01, quieto, 1);
    assert.equal(s.perigos.length, segunda);
  }
});

test("rochas causam dano, mas o escudo absorve um impacto", () => {
  const s = setor(1);
  s.bonus.push({ x: s.x, y: s.y, tipo: "escudo" });
  atualizar(s, .01, quieto, 1);
  const pedra = { x: s.x - .025, y: s.y, dx: 0, raio: .05 };
  s.rochas.push({ ...pedra });
  assert.ok(atualizar(s, .01, quieto, 1).some(e => e.tipo === "bloqueio"));
  assert.equal(s.escudo, false);
  assert.equal(s.vida, INTEGRIDADE);
  s.invencivel = 0;
  s.rochas.push({ ...pedra });
  const hit = atualizar(s, .01, quieto, 1).find(e => e.tipo === "dano");
  assert.ok(hit.angulo > 2.9);
  assert.equal(s.vida, INTEGRIDADE - 1);
});

test("o bônus expira e a nave respeita a margem superior", () => {
  const s = setor();
  s.bonus.push({ x: s.x, y: s.y, tipo: "dispersao" });
  atualizar(s, 0, quieto, 1);
  s.y = .05;
  atualizar(s, .01, { ...quieto, tiro: true, margem: .19 }, 1);
  assert.equal(s.y, .19);
  assert.deepEqual(s.tiros.map(t => t.dx), [-.38, 0, .38]);
  s.dispersao = .01;
  s.recarga = 0;
  s.tiros = [];
  atualizar(s, .02, { ...quieto, tiro: true }, 1);
  assert.deepEqual(s.tiros.map(t => t.dx), [0]);
});

test("a margem inferior deixa espaço para o rastro sem reduzir a altura de voo no topo", () => {
  const s = setor();
  s.y = 1;
  atualizar(s, 0, { ...quieto, margem: .17, margemInferior: .26 }, 1);
  assert.equal(s.y, .74);
  s.y = 0;
  atualizar(s, 0, { ...quieto, margem: .17, margemInferior: .26 }, 1);
  assert.equal(s.y, .17);
});

test("um impacto custa um coração e a chegada do guardião repara um coração", () => {
  const s = setor();
  const acertar = () => {
    s.perigos.push({ x: s.x, y: s.y, dx: 0, dy: 0 });
    atualizar(s, .01, quieto, 1);
  };
  acertar();
  acertar();
  assert.equal(s.vida, INTEGRIDADE - 1);
  s.ondas = SETORES[0].ondas;
  assert.deepEqual(atualizar(s, .01, quieto, 1), [{ tipo: "chefe", reparo: true }]);
  assert.equal(s.vida, INTEGRIDADE);
});
