import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { GRUPOS, PORTAIS, STORAGE_KEY } from "./data.js";
import {
  adicionarAtividade,
  adicionarLembrete,
  adicionarMarca,
  adicionarNota,
  alternarAtividade,
  alternarLembrete,
  alternarMarca,
  carregarEstado,
  criarEstadoInicial,
  filtrarPortais,
  normalizarEstado,
  resumoDoDia,
  salvarEstado,
  saudacao,
} from "./core.js";

describe("catálogo", () => {
  it("tem dez grupos e quatorze portais", () => {
    assert.equal(GRUPOS.length, 10);
    assert.equal(PORTAIS.length, 14);
  });

  it("cada portal aponta para uma pasta do repo", () => {
    for (const portal of PORTAIS) {
      assert.match(portal.href, /^\.\.\/[a-z0-9-]+\/$/);
      assert.ok(portal.grupos.length >= 1);
      assert.ok(GRUPOS.some((g) => g.id === portal.grupo));
    }
  });
});

describe("estado", () => {
  it("semente tem as quatro famílias de widget", () => {
    const e = criarEstadoInicial();
    assert.ok(e.notas.length >= 1);
    assert.ok(e.marcas.length >= 1);
    assert.ok(e.lembretes.length >= 1);
    assert.ok(e.atividades.length >= 1);
  });

  it("normaliza lixo e preserva o que é válido", () => {
    const n = normalizarEstado({
      notas: [{ id: "x", titulo: "Oi", texto: "corpo" }],
      marcas: "não é lista",
    });
    assert.equal(n.notas[0].titulo, "Oi");
    assert.ok(Array.isArray(n.marcas));
  });
});

describe("widgets", () => {
  it("adiciona, marca e resume", () => {
    let e = criarEstadoInicial();
    e = adicionarNota(e, "Estudo", "Ler o atlas");
    e = adicionarMarca(e, "Revisar ombro");
    e = adicionarLembrete(e, "Abrir AURALIS", "depois");
    e = adicionarAtividade(e, "Desenhar paths", "prancha");
    assert.equal(e.notas[0].titulo, "Estudo");
    e = alternarMarca(e, e.marcas[0].id);
    e = alternarLembrete(e, e.lembretes[0].id);
    e = alternarAtividade(e, e.atividades[0].id);
    const r = resumoDoDia(e);
    assert.equal(r.marcasAbertas, e.marcas.filter((m) => !m.feito).length);
    assert.equal(e.atividades[0].status, "feita");
  });

  it("ignora texto vazio", () => {
    const e = criarEstadoInicial();
    assert.equal(adicionarMarca(e, "   ").marcas.length, e.marcas.length);
    assert.equal(adicionarLembrete(e, "", "hoje").lembretes.length, e.lembretes.length);
    assert.equal(adicionarAtividade(e, "  ", "hub").atividades.length, e.atividades.length);
  });
});

describe("portais", () => {
  it("filtra por grupo e busca sem acento", () => {
    const arena = filtrarPortais({ grupo: "arena" });
    assert.equal(arena.length, 6);
    assert.equal(arena.find((portal) => portal.id === "labirinto-fofo")?.href, "../labirinto-fofo/");
    const corpo = filtrarPortais({ busca: "anatomico" });
    assert.ok(corpo.some((p) => p.id === "manual-anatomico"));
    const vazio = filtrarPortais({ busca: "xyz-inexistente" });
    assert.equal(vazio.length, 0);
  });

  it("abre os três novos jogos da Arena, começando pelo Space Flight", () => {
    const arena = filtrarPortais({ grupo: "arena" });
    assert.equal(filtrarPortais({ grupo: "arena", busca: "space flight" })[0]?.id, "voo-da-aurora");
    assert.deepEqual(arena.slice(0, 3).map(p => p.id), ["voo-da-aurora", "jardim-das-lanternas", "ecos-da-lua"]);
    for (const { href, capa } of arena.slice(0, 3)) {
      assert.ok(existsSync(new URL(href + "index.html", import.meta.url)), href);
      assert.ok(existsSync(new URL(capa, import.meta.url)), capa);
    }
  });
});

describe("persistência", () => {
  it("grava e lê no storage", () => {
    const mem = new Map();
    const storage = {
      getItem: (k) => (mem.has(k) ? mem.get(k) : null),
      setItem: (k, v) => mem.set(k, v),
    };
    const e = adicionarNota(criarEstadoInicial(), "Fica", "salvo");
    salvarEstado(e, storage);
    assert.ok(mem.has(STORAGE_KEY));
    const lido = carregarEstado(storage);
    assert.equal(lido.notas[0].titulo, "Fica");
  });

  it("storage quebrado volta à semente", () => {
    const storage = { getItem: () => "{nao-json" };
    const e = carregarEstado(storage);
    assert.equal(e.notas[0].id, "n1");
  });
});

describe("saudação", () => {
  it("muda com a hora", () => {
    assert.equal(saudacao(8), "Bom dia");
    assert.equal(saudacao(15), "Boa tarde");
    assert.equal(saudacao(21), "Boa noite");
  });
});
