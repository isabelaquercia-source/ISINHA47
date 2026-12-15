import test from "node:test";
import assert from "node:assert/strict";
import { criarAtlas, pelveLarga } from "./atlas.js";
import { pranchas } from "./pranchas.js";
import {
  KAPPA, anguloQ, cubicMidErrorToCircle, cmdsToD, comandosCanvas, dist, marcha, mirrorX,
  nearestOnPath, parseD, passo,
} from "./geometry.js";

const atlas = criarAtlas();
const placas = pranchas();
const P = id => atlas.porMarco[id].p;

test("o quarto de círculo com kappa passa no meio certo", () => {
  assert.ok(cubicMidErrorToCircle(100) < 0.001);
  assert.ok(Math.abs(KAPPA - 0.5522847498) < 1e-9);
});

test("path fecha o ciclo entre texto e comandos", () => {
  const d = cmdsToD(atlas.porEstrutura["patela-esquerdo"].comandos);
  assert.equal(cmdsToD(parseD(d)), d);
  assert.match(comandosCanvas(atlas.porEstrutura["clavicula-esquerdo"].comandos), /quadraticCurveTo|bezierCurveTo/);
});

test("segmentos batem com o comprimento de Winter e o eixo mecânico", () => {
  assert.ok(Math.abs(dist(P("quadril-esquerdo"), P("joelho-esquerdo")) - 245) < 8);
  assert.ok(Math.abs(dist(P("joelho-esquerdo"), P("tornozelo-esquerdo")) - 246) < 12);
  assert.ok(Math.abs(dist(P("glenoide-esquerdo"), P("cotovelo-esquerdo")) - 186) < 8);
  assert.ok(Math.abs(dist(P("cotovelo-esquerdo"), P("punho-esquerdo")) - 146) < 4);
  assert.ok(Math.abs(P("joelho-esquerdo")[0] - P("quadril-esquerdo")[0]) < 8);
  assert.ok(Math.abs(P("tornozelo-esquerdo")[0] - P("joelho-esquerdo")[0]) < 6);
});

test("o ângulo Q é medido nos três marcos e cresce com a pelve larga", () => {
  const q = anguloQ(P("eias-esquerdo"), P("patela-esquerdo"), P("tuberosidade-tibial-esquerdo"));
  assert.equal(q, atlas.anguloQ);
  assert.ok(q > 10 && q < 16);
  const larga = pelveLarga(P("eias-esquerdo"), P("patela-esquerdo"), P("tuberosidade-tibial-esquerdo"));
  assert.ok(larga.anguloQ > q);
});

test("maléolo lateral desce mais, hálux é medial e polegar é lateral", () => {
  assert.ok(P("maleolo-lateral-esquerdo")[1] > P("maleolo-medial-esquerdo")[1]);
  assert.ok(P("halux-esquerdo")[0] < P("ponta-dedo-5-esquerdo")[0]);
  assert.ok(P("ponta-polegar-esquerdo")[0] > P("ponta-minimo-esquerdo")[0]);
});

test("cada path esquerdo tem o direito espelhado e coordenadas finitas", () => {
  for (const e of atlas.estruturas) {
    assert.equal(e.comandos[0].t, "M");
    assert.ok(Number.isFinite(e.profundidade), e.id);
    if (e.fechado) assert.equal(e.comandos.at(-1).t, "Z");
    for (const c of e.comandos) {
      for (const p of [c.p, c.c, c.c1, c.c2]) {
        if (p) assert.ok(Number.isFinite(p[0]) && Number.isFinite(p[1]), e.id);
      }
    }
    if (!e.id.endsWith("-esquerdo")) continue;
    const direito = atlas.porEstrutura[e.id.replaceAll("esquerdo", "direito")];
    assert.ok(direito, e.id);
    assert.equal(cmdsToD(direito.comandos), cmdsToD(mirrorX(e.comandos)), e.id);
  }
});

test("coluna, costelas e carpo estão completos", () => {
  const vertebras = atlas.estruturas.filter(e => e.id.startsWith("vertebra-"));
  assert.equal(vertebras.length, 24);
  assert.ok(atlas.porEstrutura["sacro-osso"]);
  assert.ok(atlas.porEstrutura["coccix-osso"]);
  for (let i = 1; i <= 12; i++) assert.ok(atlas.porEstrutura[`costela-${i}-esquerdo`], `costela ${i}`);
  for (const osso of ["escafoide", "semilunar", "piramidal", "pisiforme", "trapezio", "trapezoide", "capitato", "hamato"]) {
    assert.ok(atlas.porEstrutura[`${osso}-osso-esquerdo`]);
    assert.ok(atlas.porEstrutura[`${osso}-osso-direito`]);
  }
  assert.equal(atlas.porEstrutura["pisiforme-osso-esquerdo"].vista, "anterior");
});

test("músculo fusiforme guarda a parábola Q do ventre", () => {
  const reto = atlas.porEstrutura["reto-femoral-esquerdo"];
  assert.equal(reto.eixo[1].t, "Q");
  assert.match(reto.d, / Z$/);
});

test("marcha aos 61% ainda é pré-balanço de apoio e o passo fecha 2,3×", () => {
  const em61 = marcha(0.61);
  assert.equal(em61.nome, "Pré-balanço");
  assert.equal(em61.apoio, true);
  assert.equal(marcha(0.8).apoio, false);
  assert.ok(marcha(0.1).forca > 2);
  const no25 = passo(0.25);
  assert.equal(no25.fase, "Descida");
  assert.ok(no25.frente > 40 && no25.frente < 55);
  assert.ok(no25.forcaFrente > 1.1 && no25.forcaFrente < 1.7);
  const fundo = passo(0.47);
  assert.ok(Math.abs(fundo.forcaFrente - 2.3) < 0.05);
  assert.ok(fundo.frente > 80);
});

test("rótulo de prancha encosta na forma ou senta em cima do dente", () => {
  for (const p of placas) {
    for (const r of p.rotulos) {
      const e = p.estruturas.find(s => s.id === r.alvo);
      assert.ok(e, r.texto);
      if (r.sobre) {
        const b = e.comandos[0].p;
        assert.ok(Math.hypot(r.ancora[0] - b[0], r.ancora[1] - b[1]) < 20 || nearestOnPath(r.ancora, e.comandos).d < 16);
      } else {
        assert.ok(nearestOnPath(r.ancora, e.comandos).d < 8, `${p.id} ${r.texto}`);
      }
    }
  }
  const arcada = placas.find(p => p.id === "arcada");
  assert.equal(arcada.estruturas.length, 32);
  const centro = n => arcada.rotulos.find(r => r.alvo === `dente-${n}`).ancora;
  assert.ok(centro(18)[0] < centro(11)[0] && centro(11)[0] < centro(21)[0] && centro(21)[0] < centro(28)[0]);
  assert.ok(centro(48)[0] < centro(41)[0] && centro(41)[0] < centro(31)[0] && centro(31)[0] < centro(38)[0]);
  assert.ok(centro(11)[1] < centro(41)[1]);
  assert.ok(centro(18)[1] < centro(48)[1]);
  const joelho = placas.find(p => p.id === "joelho");
  assert.ok(joelho.rotulos.some(r => r.texto === "Cruzado anterior"));
  assert.ok(joelho.rotulos.some(r => r.texto === "Cruzado posterior"));
  assert.equal(joelho.estruturas.find(e => e.id === "capsula-sagital").opacidade, 0.28);
});
