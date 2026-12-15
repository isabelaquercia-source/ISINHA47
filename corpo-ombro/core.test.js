import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { FONTE, DESVIO_X, MARCOS_OSSEOS } from "./data.js";
import {
  clonarFonte,
  marcoPorId,
  distanciaEntreMarcos,
  formatarUnidades,
  paresOsseosSemRepeticao,
  aplicarDesvioEscapula,
  deslocarPathX,
  compararCaminhosComFonte,
  todosCaminhosIguais,
  criarEstadoInicial,
  empilharHistorico,
  desfazer,
  rotuloEscolhas,
  contornoPorId,
} from "./core.js";

describe("fonte imutável", () => {
  it("tem seis contornos e quatro marcos", () => {
    assert.equal(FONTE.contornos.length, 6);
    assert.equal(FONTE.marcos.length, 4);
  });

  it("preserva ids e paths originais", () => {
    const ids = FONTE.contornos.map((c) => c.id);
    assert.deepEqual(ids, ["coluna", "umerR", "escR", "trap", "apo", "costelas"]);
    const esc = FONTE.contornos.find((c) => c.id === "escR");
    assert.match(esc.d, /^M834 550/);
  });
});

describe("medição", () => {
  const copia = clonarFonte();

  it("medR–infR = 233,31 u", () => {
    const d = distanciaEntreMarcos(copia, "medR", "infR");
    assert.equal(formatarUnidades(d), "233,31");
  });

  it("os três pares ósseos sem repetição", () => {
    const pares = paresOsseosSemRepeticao();
    assert.equal(pares.length, 3);
    assert.deepEqual(pares, [
      ["medR", "infR"],
      ["medR", "acrR"],
      ["infR", "acrR"],
    ]);
  });

  it("rejeita pontos iguais", () => {
    assert.equal(distanciaEntreMarcos(copia, "medR", "medR"), null);
  });

  it("distâncias dos outros pares", () => {
    assert.equal(formatarUnidades(distanciaEntreMarcos(copia, "medR", "acrR")), "160,25");
    assert.equal(formatarUnidades(distanciaEntreMarcos(copia, "infR", "acrR")), "283,67");
  });
});

describe("desvio artificial de escR", () => {
  it("move só a cópia e realinha a zero", () => {
    const copia = clonarFonte();
    const original = FONTE.contornos.find((c) => c.id === "escR").d;
    aplicarDesvioEscapula(copia, true);
    const desviado = contornoPorId(copia, "escR").d;
    assert.notEqual(desviado, original);
    assert.match(desviado, /^M\s*846\s/);
    const cmp = compararCaminhosComFonte(copia);
    assert.equal(cmp.filter((c) => c.igual).length, 5);
    assert.equal(cmp.find((c) => c.id === "escR").igual, false);

    aplicarDesvioEscapula(copia, false);
    assert.equal(contornoPorId(copia, "escR").d, original);
    assert.equal(todosCaminhosIguais(copia), true);
  });

  it("deslocarPathX soma DESVIO_X em coordenadas absolutas", () => {
    assert.equal(deslocarPathX("M10 20 L30 40 Z", DESVIO_X), "M 22 20 L 42 40 Z");
  });
});

describe("estado e escolhas", () => {
  it("começa em infR", () => {
    const e = criarEstadoInicial();
    assert.equal(e.marcoAtivo, "infR");
    assert.equal(e.pontoA, "medR");
    assert.equal(e.pontoB, "infR");
    assert.equal(e.escolhaTecnico, true);
  });

  it("guarda e desfaz", () => {
    let e = criarEstadoInicial();
    e.marcoAtivo = "acrR";
    empilharHistorico(e);
    e.marcoAtivo = "medR";
    const r = desfazer(e);
    assert.equal(r.mudou, true);
    assert.equal(r.estado.marcoAtivo, "acrR");
  });

  it("rótulo das escolhas", () => {
    const e = criarEstadoInicial();
    assert.match(rotuloEscolhas(e), /régua e lupa/);
    e.escolhaAtlas = true;
    e.escolhaRelevo = true;
    assert.match(rotuloEscolhas(e), /Legendas do Atlas/i);
  });
});

describe("marcos", () => {
  it("infR nas coordenadas da prancha", () => {
    const m = marcoPorId(clonarFonte(), "infR");
    assert.deepEqual([m.x, m.y], [847, 783]);
    assert.equal(m.tipo, "osseo");
  });

  it("MARCOS_OSSEOS tem três ids", () => {
    assert.deepEqual([...MARCOS_OSSEOS], ["medR", "infR", "acrR"]);
  });
});
