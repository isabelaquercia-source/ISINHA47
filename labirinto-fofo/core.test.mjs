import assert from "node:assert/strict";
import { test } from "node:test";
import { chegou, criarLabirinto, DIRECOES, mover, recuperarProgresso, TAMANHOS } from "./core.mjs";

test("mesma semente recria as paredes; sementes distintas mudam o desenho", () => {
  assert.deepEqual(criarLabirinto(2, 23), criarLabirinto(2, 23));
  assert.notDeepEqual(criarLabirinto(2, 23), criarLabirinto(2, 79));
});

test("fases crescem e a estrela fica cada vez mais longe; todas as casas são alcançáveis", () => {
  let ladoAnterior = 0;
  let distanciaAnterior = 0;
  for (let fase = 1; fase <= TAMANHOS.length; fase++) {
    const labirinto = criarLabirinto(fase);
    const { lado, paredes, estrela } = labirinto;
    assert.ok(lado > ladoAnterior);
    const fila = [0];
    const distancias = new Map([[0, 0]]);
    let caminhos = 0;
    for (const posicao of fila) {
      for (const [nome, [dx, dy, saida, entrada]] of Object.entries(DIRECOES)) {
        const x = posicao % lado + dx;
        const y = Math.floor(posicao / lado) + dy;
        const proxima = mover(labirinto, posicao, nome);
        if (x < 0 || x >= lado || y < 0 || y >= lado) assert.equal(proxima, posicao);
        if (paredes[posicao] & saida) assert.equal(proxima, posicao);
        if (proxima === posicao) continue;
        assert.equal(proxima, y * lado + x);
        assert.equal(paredes[proxima] & entrada, 0);
        caminhos++;
        if (distancias.has(proxima)) continue;
        distancias.set(proxima, distancias.get(posicao) + 1);
        fila.push(proxima);
      }
    }
    assert.equal(fila.length, lado ** 2);
    assert.equal(caminhos, 2 * (lado ** 2 - 1));
    assert.equal(distancias.get(estrela), Math.max(...distancias.values()));
    assert.ok(distancias.get(estrela) > distanciaAnterior);
    assert.equal(chegou(labirinto, 0), false);
    assert.equal(chegou(labirinto, estrela), true);
    ladoAnterior = lado;
    distanciaAnterior = distancias.get(estrela);
  }
});

test("direção desconhecida não move o bichinho", () => {
  assert.equal(mover(criarLabirinto(1), 0, "toString"), 0);
});

test("recupera fase e posição salvas, com opção inicial para dados inválidos", () => {
  assert.deepEqual(recuperarProgresso(null), { fase: 1, posicao: 0 });
  assert.deepEqual(recuperarProgresso({ fase: 0, posicao: 3 }), { fase: 1, posicao: 0 });
  assert.deepEqual(recuperarProgresso({ fase: 99, posicao: 3 }), { fase: 1, posicao: 0 });
  assert.deepEqual(recuperarProgresso({ fase: 2, posicao: 49 }), { fase: 2, posicao: 0 });
  assert.deepEqual(recuperarProgresso({ fase: 2, posicao: 35 }), { fase: 2, posicao: 35 });
});
