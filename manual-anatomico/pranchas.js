/* Pranchas fora da escala da estatura. Cada rótulo aponta para um ponto
   da própria curva, ou senta em cima da forma quando o texto é o número do dente. */

import {
  arcCubic, circle, ellipse, muscle, nearestOnPath, norm, perp, pt, ribbon,
  roundRect, smoothClosed, sub, add, mul,
} from "./geometry.js";

const NOMES = ["incisivo central", "incisivo lateral", "canino", "primeiro pré-molar", "segundo pré-molar", "primeiro molar", "segundo molar", "terceiro molar"];

function snap(cmds, preferido) {
  return nearestOnPath(preferido, cmds).p;
}

function base(spec) {
  const ancora = spec.ancora || snap(spec.comandos, spec.preferida || spec.comandos[0].p);
  return {
    vista: spec.vista || "prancha",
    lado: spec.lado || "medio",
    regiao: spec.regiao || "prancha",
    referencia: spec.referencia || "Esquema de consulta. Fora da escala da estatura; a vizinhança e o nome é que são o registro.",
    marcos: [],
    funcao: "",
    nota: "",
    origem: "",
    insercao: "",
    latim: "",
    preenchimentoRegra: "nonzero",
    ...spec,
    ancora,
    fechado: spec.comandos.at(-1)?.t === "Z",
  };
}

function seta(from, to) {
  const d = norm(sub(to, from));
  const n = perp(d);
  const back = add(to, mul(d, -9));
  return [
    { t: "M", p: pt(from[0], from[1]) },
    { t: "L", p: pt(to[0], to[1]) },
    { t: "M", p: pt(back[0] + n[0] * 3.2, back[1] + n[1] * 3.2) },
    { t: "L", p: pt(to[0], to[1]) },
    { t: "L", p: pt(back[0] - n[0] * 3.2, back[1] - n[1] * 3.2) },
  ];
}

function rotulo(texto, estrutura, textoEm, cotovelo, preferida) {
  const ancora = snap(estrutura.comandos, preferida || estrutura.ancora);
  return { texto, alvo: estrutura.id, ancora, textoEm: pt(textoEm[0], textoEm[1]), cotovelo: cotovelo ? pt(cotovelo[0], cotovelo[1]) : null, sobre: false };
}

export function pranchaJoelho() {
  const femur = base({
    id: "femur-sagital", nome: "Fêmur", latim: "Femur", camada: "osso", profundidade: 20, etapa: 1,
    regiao: "membro-inferior",
    comandos: smoothClosed([[312, 36], [368, 36], [378, 150], [404, 196], [408, 248], [372, 292], [340, 300], [308, 292], [272, 248], [276, 196], [302, 150]], 0.15),
    preferida: [340, 80],
    nota: "Extremidade distal em corte de lado. O côndilo é o arco de baixo. Anterior fica à direita.",
  });
  const tibia = base({
    id: "tibia-sagital", nome: "Tíbia", latim: "Tibia", camada: "osso", profundidade: 20, etapa: 1,
    regiao: "membro-inferior",
    comandos: smoothClosed([[292, 328], [392, 324], [408, 352], [396, 392], [368, 530], [312, 530], [286, 360]], 0.14),
    preferida: [340, 460],
    nota: "Platô em cima, tuberosidade à frente (direita), diáfise descendo.",
  });
  const fibula = base({
    id: "fibula-sagital", nome: "Fíbula", latim: "Fibula", camada: "osso", profundidade: 18, etapa: 1,
    regiao: "membro-inferior",
    comandos: ribbon([{ p: [262, 360], r: 8 }, { p: [248, 500], r: 7 }], { resample: false, cap: true }),
    preferida: [250, 430],
    nota: "Atrás e ao lado da tíbia. No corte sagital aparece como uma faixa posterior.",
  });
  const patela = base({
    id: "patela-sagital", nome: "Patela", latim: "Patella", camada: "osso", profundidade: 22, etapa: 1,
    regiao: "membro-inferior",
    comandos: ellipse(438, 262, 18, 26),
    preferida: [456, 262],
    nota: "Sesamoide à frente do côndilo. Base em cima, ápice embaixo.",
  });
  const cartFem = base({
    id: "cartilagem-femur-sagital", nome: "Cartilagem femoral", latim: "Cartilago articularis", camada: "cartilagem", profundidade: 30, etapa: 2,
    comandos: ribbon([
      { p: [300, 268], r: 3.2 }, { p: [340, 292], r: 3.4 }, { p: [386, 260], r: 3.2 },
    ], { resample: false, cap: true }),
    preferida: [340, 292],
    nota: "Reveste o côndilo. É o arco liso onde o fêmur rola.",
  });
  const cartTib = base({
    id: "cartilagem-tibia-sagital", nome: "Cartilagem tibial", latim: "Cartilago articularis", camada: "cartilagem", profundidade: 30, etapa: 2,
    comandos: ribbon([{ p: [300, 326], r: 2.4 }, { p: [390, 322], r: 2.4 }], { resample: false, cap: true }),
    preferida: [345, 324],
    nota: "Reveste o platô, quase plano neste corte.",
  });
  const liquido = base({
    id: "liquido-sagital", nome: "Líquido sinovial", latim: "Synovia", camada: "liquido", profundidade: 35, etapa: 3,
    comandos: ellipse(348, 312, 26, 12),
    preferida: [374, 312],
    nota: "Filme entre as cartilagens. Não é uma cavidade vazia.",
  });
  const meniscoAnt = base({
    id: "menisco-anterior-sagital", nome: "Corno anterior do menisco", latim: "Cornu anterius", camada: "cartilagem", profundidade: 32, etapa: 4,
    comandos: smoothClosed([[352, 308], [392, 314], [378, 332], [346, 326]], 0.16),
    preferida: [370, 318],
    nota: "Cunha da frente, entre o côndilo e o platô. O menisco inteiro é um anel; o corte mostra os cornos.",
  });
  const meniscoPos = base({
    id: "menisco-posterior-sagital", nome: "Corno posterior do menisco", latim: "Cornu posterius", camada: "cartilagem", profundidade: 32, etapa: 4,
    comandos: smoothClosed([[292, 312], [332, 306], [338, 326], [296, 330]], 0.16),
    preferida: [310, 318],
    nota: "Cunha de trás. O corno posterior do menisco medial é o que mais prende.",
  });
  const lcaBuilt = muscle([392, 336], [292, 198], { w0: 2.4, w1: 4.2, w2: 2.6 });
  const lca = base({
    id: "lca-sagital", nome: "Cruzado anterior", latim: "Ligamentum cruciatum anterius", camada: "ligamento", profundidade: 40, etapa: 5,
    comandos: lcaBuilt.cmds, eixo: lcaBuilt.linha,
    preferida: [340, 270],
    nota: "Da tíbia anterior sobe para trás, até o côndilo. Segura a tíbia que iria escorregar para a frente.",
  });
  const lcpBuilt = muscle([300, 348], [378, 188], { w0: 2.6, w1: 4.6, w2: 2.8 });
  const lcp = base({
    id: "lcp-sagital", nome: "Cruzado posterior", latim: "Ligamentum cruciatum posterius", camada: "ligamento", profundidade: 40, etapa: 5,
    comandos: lcpBuilt.cmds, eixo: lcpBuilt.linha,
    preferida: [340, 250],
    nota: "Da tíbia posterior sobe para a frente. Cruza o anterior. Segura a tíbia que iria escorregar para trás.",
  });
  const capsula = base({
    id: "capsula-sagital", nome: "Cápsula", latim: "Capsula articularis", camada: "ligamento", profundidade: 48, etapa: 6,
    comandos: smoothClosed([[300, 150], [390, 156], [470, 230], [456, 300], [410, 372], [300, 386], [246, 300], [258, 190]], 0.15),
    preferida: [470, 230],
    opacidade: 0.28,
    nota: "Manga fibrosa em volta da articulação. O preenchimento é claro para o cruzado continuar legível por baixo.",
  });
  const quad = base({
    id: "quadriceps-sagital", nome: "Quadríceps", latim: "Musculus quadriceps femoris", camada: "musculo", profundidade: 60, etapa: 7,
    comandos: smoothClosed([[392, 28], [486, 48], [470, 150], [446, 210], [420, 188], [400, 70]], 0.15),
    preferida: [450, 100],
    nota: "Ventre à frente do fêmur. Desce até o tendão, que envolve a patela.",
  });
  const tq = muscle([430, 196], [438, 236], { w0: 5, w1: 5.5, w2: 4 });
  const tendaoQuad = base({
    id: "tendao-quad-sagital", nome: "Tendão do quadríceps", latim: "Tendo quadriceps", camada: "tendao", profundidade: 75, etapa: 7,
    comandos: tq.cmds, eixo: tq.linha, preferida: [434, 216],
    nota: "Da ponta do ventre à base da patela.",
  });
  const tp = muscle([438, 288], [404, 360], { w0: 4, w1: 4.4, w2: 3.4 });
  const tendaoPat = base({
    id: "tendao-patela-sagital", nome: "Tendão patelar", latim: "Ligamentum patellae", camada: "tendao", profundidade: 75, etapa: 7,
    comandos: tp.cmds, eixo: tp.linha, preferida: [422, 324],
    nota: "Do ápice da patela à tuberosidade da tíbia.",
  });
  const rolaCmds = [...arcCubic(340, 230, 86, -2.2, -0.55).slice(1).reduce((acc, c, i, arr) => {
    if (i === 0) acc.push({ t: "M", p: arcCubic(340, 230, 86, -2.2, -0.55)[0].p });
    acc.push(c);
    return acc;
  }, [])];
  const rolaFim = rolaCmds.at(-1).p;
  const rola = base({
    id: "seta-rola", nome: "Rola", latim: "", camada: "cota", profundidade: 100, etapa: 7,
    comandos: [...rolaCmds, ...seta(rolaFim, [rolaFim[0] + 2, rolaFim[1] + 1]).slice(2)],
    preferida: rolaCmds[0].p,
    nota: "Na flexão o côndilo rola para trás sobre o platô. A seta segue o arco do osso.",
  });
  const desliza = base({
    id: "seta-desliza", nome: "Desliza", latim: "", camada: "cota", profundidade: 100, etapa: 7,
    comandos: seta([392, 348], [304, 352]),
    preferida: [350, 350],
    nota: "Junto com o rolamento, o fêmur desliza para a frente em relação à tíbia. Sem o deslize o côndilo cairia do platô.",
  });

  const estruturas = [femur, tibia, fibula, patela, cartFem, cartTib, liquido, meniscoAnt, meniscoPos, lca, lcp, capsula, quad, tendaoQuad, tendaoPat, rola, desliza];
  const rotulos = [
    rotulo("Fêmur", femur, [78, 78], [150, 78], [340, 70]),
    rotulo("Tíbia", tibia, [78, 470], [200, 470], [330, 480]),
    rotulo("Fíbula", fibula, [78, 400], [180, 400], [252, 430]),
    rotulo("Patela", patela, [600, 248], [520, 250], [456, 262]),
    rotulo("Cartilagem", cartFem, [600, 150], [500, 180], [340, 292]),
    rotulo("Líquido sinovial", liquido, [600, 198], [490, 230], [374, 312]),
    rotulo("Menisco", meniscoAnt, [600, 360], [500, 340], [370, 318]),
    rotulo("Cruzado anterior", lca, [78, 250], [200, 250], [340, 270]),
    rotulo("Cruzado posterior", lcp, [78, 210], [220, 210], [340, 250]),
    rotulo("Cápsula", capsula, [600, 96], [520, 150], [470, 230]),
    rotulo("Músculo", quad, [600, 40], [510, 70], [450, 100]),
    rotulo("Tendão", tendaoPat, [600, 420], [510, 370], [422, 324]),
    rotulo("rola", rola, [200, 130], [250, 150], rolaCmds[0].p),
    rotulo("desliza", desliza, [470, 390], [400, 370], [350, 350]),
  ];
  return {
    id: "joelho",
    titulo: "Joelho de lado",
    kicker: "Prancha",
    nota: "Corte sagital esquemático, anterior à direita. Cada nome tem uma linha até a forma. O rolamento e o deslize acontecem juntos na flexão.",
    viewBox: [0, 0, 680, 580],
    estruturas,
    rotulos,
    etapas: [
      { n: 1, nome: "Osso" },
      { n: 2, nome: "Cartilagem" },
      { n: 3, nome: "Líquido sinovial" },
      { n: 4, nome: "Menisco" },
      { n: 5, nome: "Ligamento" },
      { n: 6, nome: "Cápsula" },
      { n: 7, nome: "Músculo e tendão" },
    ],
  };
}

export function pranchaCranio() {
  const parietal = base({
    id: "parietal-lateral", nome: "Parietal", latim: "Os parietale", camada: "osso", profundidade: 20, etapa: 1,
    regiao: "cabeca",
    comandos: smoothClosed([[120, 70], [210, 36], [300, 58], [286, 120], [210, 108], [130, 112]], 0.16),
    preferida: [210, 60],
    nota: "Teto do crânio. A sutura coronal separa o parietal do frontal; a lambdóidea, do occipital.",
  });
  const frontal = base({
    id: "frontal-lateral", nome: "Frontal", latim: "Os frontale", camada: "osso", profundidade: 20, etapa: 1,
    regiao: "cabeca",
    comandos: smoothClosed([[286, 70], [340, 78], [368, 120], [352, 168], [300, 150], [286, 110]], 0.15),
    preferida: [340, 110],
    nota: "Testa e teto da órbita. Na frente do parietal.",
  });
  const occipital = base({
    id: "occipital-lateral", nome: "Occipital", latim: "Os occipitale", camada: "osso", profundidade: 20, etapa: 1,
    regiao: "cabeca",
    comandos: smoothClosed([[70, 120], [130, 100], [150, 160], [130, 230], [70, 220], [48, 170]], 0.15),
    preferida: [90, 170],
    nota: "Osso de trás. O forame magno fica na base, fora deste perfil.",
  });
  const temporal = base({
    id: "temporal-lateral", nome: "Temporal", latim: "Os temporale", camada: "osso", profundidade: 20, etapa: 1,
    regiao: "cabeca",
    comandos: smoothClosed([[150, 150], [230, 140], [268, 170], [250, 230], [160, 240], [130, 190]], 0.15),
    preferida: [200, 190],
    nota: "Osso da orelha. A mastoide é a ponta de baixo; o arco zigomático sai para a frente.",
  });
  const esfenoide = base({
    id: "esfenoide-lateral", nome: "Esfenoide", latim: "Os sphenoidale", camada: "osso", profundidade: 20, etapa: 1,
    regiao: "cabeca",
    comandos: smoothClosed([[250, 160], [300, 156], [310, 196], [270, 206], [248, 184]], 0.16),
    preferida: [280, 176],
    nota: "Atrás da órbita, entre o frontal e o temporal.",
  });
  const nasal = base({
    id: "nasal-lateral", nome: "Nasal", latim: "Os nasale", camada: "osso", profundidade: 21, etapa: 1,
    regiao: "cabeca",
    comandos: smoothClosed([[348, 168], [366, 166], [370, 196], [350, 200]], 0.16),
    preferida: [360, 180],
    nota: "Dorso do nariz, na frente do frontal.",
  });
  const zigoma = base({
    id: "zigomatico-lateral", nome: "Zigomático", latim: "Os zygomaticum", camada: "osso", profundidade: 21, etapa: 1,
    regiao: "cabeca",
    comandos: smoothClosed([[318, 176], [356, 184], [348, 214], [316, 206]], 0.16),
    preferida: [340, 196],
    nota: "Maçã do rosto. Fecha a órbita pela frente e por baixo.",
  });
  const maxila = base({
    id: "maxila-lateral", nome: "Maxila", latim: "Maxilla", camada: "osso", profundidade: 21, etapa: 1,
    regiao: "cabeca",
    comandos: smoothClosed([[330, 206], [372, 210], [376, 248], [340, 256], [318, 230]], 0.15),
    preferida: [354, 232],
    nota: "Osso da face. Carrega a arcada de cima.",
  });
  const mandibula = base({
    id: "mandibula-lateral", nome: "Mandíbula", latim: "Mandibula", camada: "osso", profundidade: 21, etapa: 1,
    regiao: "cabeca",
    comandos: smoothClosed([[300, 188], [318, 176], [332, 210], [360, 268], [372, 292], [330, 300], [300, 270], [292, 220]], 0.14),
    preferida: [350, 286],
    nota: "Ramo sobe até a frente da orelha. O corpo carrega a arcada de baixo. O ângulo é o gônio.",
  });
  const coronal = base({
    id: "sutura-coronal", nome: "Sutura coronal", latim: "Sutura coronalis", camada: "cota", profundidade: 90, etapa: 1,
    comandos: [{ t: "M", p: pt(286, 58) }, { t: "Q", c: pt(300, 110), p: pt(286, 150) }],
    preferida: [292, 100], tracejado: true,
    nota: "Entre frontal e parietal.",
  });
  const lambdoide = base({
    id: "sutura-lambdoide", nome: "Sutura lambdóidea", latim: "Sutura lambdoidea", camada: "cota", profundidade: 90, etapa: 1,
    comandos: [{ t: "M", p: pt(130, 70) }, { t: "Q", c: pt(150, 130), p: pt(140, 180) }],
    preferida: [142, 120], tracejado: true,
    nota: "Entre parietal e occipital.",
  });
  const estruturas = [occipital, parietal, frontal, temporal, esfenoide, nasal, zigoma, maxila, mandibula, coronal, lambdoide];
  const rotulos = [
    rotulo("Occipital", occipital, [24, 180], [70, 180], [90, 170]),
    rotulo("Parietal", parietal, [200, 24], [210, 50], [210, 60]),
    rotulo("Frontal", frontal, [470, 70], [400, 100], [340, 110]),
    rotulo("Temporal", temporal, [24, 230], [120, 220], [200, 200]),
    rotulo("Esfenoide", esfenoide, [470, 140], [360, 160], [280, 176]),
    rotulo("Nasal", nasal, [470, 180], [400, 180], [360, 180]),
    rotulo("Zigomático", zigoma, [470, 210], [400, 200], [340, 196]),
    rotulo("Maxila", maxila, [470, 250], [410, 240], [354, 232]),
    rotulo("Mandíbula", mandibula, [470, 310], [410, 300], [350, 286]),
    rotulo("Coronal", coronal, [360, 36], [320, 50], [292, 100]),
    rotulo("Lambdóidea", lambdoide, [24, 80], [80, 90], [142, 120]),
  ];
  return {
    id: "cranio",
    titulo: "Crânio de lado",
    kicker: "Prancha",
    nota: "Perfil esquemático, face para a direita. Parietal e occipital não aparecem na vista anterior do atlas; estão aqui, cada um com a sua linha.",
    viewBox: [0, 0, 560, 360],
    estruturas,
    rotulos,
    etapas: [],
  };
}

export function pranchaPe() {
  const peças = [];
  function osso(id, nome, latim, cmds, preferida, nota) {
    peças.push(base({
      id, nome, latim, camada: "osso", profundidade: 20, etapa: 1,
      regiao: "membro-inferior", comandos: cmds, preferida, nota,
    }));
  }
  osso("calcaneo-dorsal", "Calcâneo", "Calcaneus", ellipse(180, 430, 46, 36), [180, 450], "Calcanhar. Recebe o tendão calcâneo por trás.");
  osso("talus-dorsal", "Tálus", "Talus", ellipse(180, 360, 34, 26), [180, 350], "Em cima do calcâneo, debaixo da tíbia.");
  osso("navicular-dorsal", "Navicular", "Os naviculare", ellipse(128, 318, 20, 14), [128, 318], "Medial, entre o tálus e os cuneiformes.");
  osso("cuboide-dorsal", "Cuboide", "Os cuboideum", ellipse(232, 324, 22, 16), [232, 324], "Lateral. O fibular longo usa o sulco de baixo.");
  osso("cuneiforme-medial-dorsal", "Cuneiforme medial", "Os cuneiforme mediale", ellipse(108, 278, 16, 12), [108, 278], "O maior dos três. Base do primeiro metatarso.");
  osso("cuneiforme-intermedio-dorsal", "Cuneiforme intermédio", "Os cuneiforme intermedium", ellipse(142, 270, 12, 11), [142, 270], "Entre o medial e o lateral.");
  osso("cuneiforme-lateral-dorsal", "Cuneiforme lateral", "Os cuneiforme laterale", ellipse(172, 276, 13, 11), [172, 276], "Entre o intermédio e o cuboide.");
  const raios = [
    { n: 1, nome: "primeiro metatarso", base: [108, 262], ponta: [78, 150], dedo: "hálux" },
    { n: 2, nome: "segundo metatarso", base: [142, 256], ponta: [128, 132], dedo: "segundo dedo" },
    { n: 3, nome: "terceiro metatarso", base: [168, 262], ponta: [168, 138], dedo: "terceiro dedo" },
    { n: 4, nome: "quarto metatarso", base: [196, 280], ponta: [206, 150], dedo: "quarto dedo" },
    { n: 5, nome: "quinto metatarso", base: [230, 300], ponta: [248, 176], dedo: "quinto dedo" },
  ];
  raios.forEach(r => {
    const meio = [(r.base[0] + r.ponta[0]) / 2, (r.base[1] + r.ponta[1]) / 2];
    osso(`metatarso-${r.n}-dorsal`, `${r.n}º metatarso`, `Os metatarsi ${r.n}`,
      ribbon([{ p: r.base, r: 5 }, { p: meio, r: 4.2 }], { resample: false, cap: true }),
      meio, r.n === 1 ? "O mais curto e o mais forte. Dois sesamoides ficam debaixo da cabeça, na planta." : `Eixo do ${r.dedo}.`);
    osso(`falanges-${r.n}-dorsal`, r.n === 1 ? "Falanges do hálux" : `Falanges do ${r.n}º dedo`, "Phalanges pedis",
      ribbon([{ p: meio, r: 3.4 }, { p: r.ponta, r: 2.6 }], { resample: false, cap: true }),
      r.ponta, r.n === 1 ? "Duas falanges. Os outros dedos têm três; aqui elas seguem no mesmo eixo." : "Falange proximal, média e distal no mesmo eixo.");
  });
  const sesamoide = base({
    id: "sesamoides-halux", nome: "Sesamoides do hálux", latim: "Ossa sesamoidea", camada: "osso", profundidade: 21, etapa: 1,
    regiao: "membro-inferior",
    comandos: [...circle(86, 168, 4).slice(0, -1), { t: "Z" }, ...circle(98, 174, 3.4)],
    preferida: [90, 168],
    nota: "Dois ossos pequenos debaixo da cabeça do primeiro metatarso, dentro dos tendões. São da planta; estão marcados aqui porque no dorso ficam encobertos.",
    preenchimentoRegra: "nonzero",
  });
  peças.push(sesamoide);
  const rotulos = [
    ["Calcâneo", "calcaneo-dorsal", [24, 450], [100, 440]],
    ["Tálus", "talus-dorsal", [24, 360], [110, 350]],
    ["Navicular", "navicular-dorsal", [24, 310], [90, 318]],
    ["Cuboide", "cuboide-dorsal", [300, 360], [260, 340]],
    ["Cuneiforme medial", "cuneiforme-medial-dorsal", [24, 270], [80, 278]],
    ["Cuneiforme intermédio", "cuneiforme-intermedio-dorsal", [24, 230], [110, 250]],
    ["Cuneiforme lateral", "cuneiforme-lateral-dorsal", [300, 250], [210, 270]],
    ["1º metatarso", "metatarso-1-dorsal", [24, 180], [90, 200]],
    ["5º metatarso", "metatarso-5-dorsal", [300, 200], [240, 230]],
    ["Hálux", "falanges-1-dorsal", [24, 120], [70, 140]],
    ["Sesamoides", "sesamoides-halux", [300, 140], [140, 160]],
  ].map(([texto, id, textoEm, cotovelo]) => {
    const estrutura = peças.find(p => p.id === id);
    return rotulo(texto, estrutura, textoEm, cotovelo, estrutura.ancora);
  });
  return {
    id: "pe",
    titulo: "Pé por cima",
    kicker: "Prancha",
    nota: "Pé esquerdo, vista dorsal, dedos para cima e hálux à esquerda da prancha. O comprimento aqui é o do pé, não o encurtamento da vista anterior do atlas.",
    viewBox: [0, 0, 420, 520],
    estruturas: peças,
    rotulos,
    etapas: [],
  };
}

export function pranchaArcada() {
  const superior = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
  const inferior = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
  const estruturas = [];
  const rotulos = [];
  function dente(numero, i, cy, sinal) {
    const a = Math.PI - (i / 15) * Math.PI;
    const x = 320 + Math.cos(a) * 210;
    const y = cy + sinal * Math.sin(a) * 62;
    const ordem = numero % 10;
    const nome = NOMES[ordem - 1];
    const lado = numero < 30 ? (numero >= 20 ? "esquerdo" : "direito") : (numero >= 40 ? "direito" : "esquerdo");
    const id = `dente-${numero}`;
    estruturas.push(base({
      id, nome: `${numero} · ${nome}`, latim: "Dens", camada: "osso", profundidade: 20, etapa: 1,
      regiao: "cabeca", lado, comandos: roundRect(x - 11, y - 8, 22, 16, 3),
      preferida: [x, y],
      nota: `Notação FDI ${numero}. ${nome[0].toUpperCase()}${nome.slice(1)}, lado ${lado}. Na vista oclusal, o lado direito de quem olha é o lado esquerdo do paciente.`,
    }));
    rotulos.push({ texto: String(numero), alvo: id, ancora: pt(x, y), textoEm: pt(x, y), cotovelo: null, sobre: true });
  }
  superior.forEach((n, i) => dente(n, i, 108, 1));
  inferior.forEach((n, i) => dente(n, i, 292, -1));
  return {
    id: "arcada",
    titulo: "Arcada, numeração FDI",
    kicker: "Prancha",
    nota: "Vista oclusal. O número está em cima do dente. 11 é o incisivo central superior direito; 21, o esquerdo. A contagem segue até o terceiro molar, 18 e 28 em cima, 48 e 38 embaixo.",
    viewBox: [0, 0, 640, 440],
    estruturas,
    rotulos,
    etapas: [],
  };
}

export function pranchas() {
  return [pranchaJoelho(), pranchaCranio(), pranchaPe(), pranchaArcada()];
}
