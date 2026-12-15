/* Atlas do corpo em unidades de estatura. Cada estrutura nasce de um marco
   nomeado: o path é consequência do ponto, não um traço solto. */

import {
  CAMADAS, anguloQ, bounds, circle, cmdsToD, ellipse, lerp, mirrorX, mul, muscle,
  norm, perp, pt, ribbon, round, roundRect, samples, smoothClosed, smoothOpen, sub, symmetricLoop,
} from "./geometry.js";

export const ANTRO = "Alturas e comprimentos na ordem das médias usadas em biomecânica (Dempster 1955; Drillis, Contini e Bluestein 1964; segmentos de Winter). Definições no sentido dos marcos ANSUR e do Gray's Anatomy.";
export const GRAY = "Origem, inserção e relações conforme a descrição clássica do Gray's Anatomy.";
export const ESQUEMA = "Contorno esquemático na escala do corpo; a ordem anatômica e o ponto de ancoragem é que são a consulta.";

const Z = Object.fromEntries(CAMADAS.map(c => [c.id, c.profundidade]));

const CARPAIS = [
  ["escafoide", "Escafoide", "Os scaphoideum", 10, 9, "Primeiro da fileira proximal, do lado do polegar. Palpável na tabaqueira anatômica."],
  ["semilunar", "Semilunar", "Os lunatum", 10, 3, "Entre o escafoide e o piramidal, sob o rádio."],
  ["piramidal", "Piramidal", "Os triquetrum", 10, -3, "Fileira proximal, do lado da ulna."],
  ["pisiforme", "Pisiforme", "Os pisiforme", 6, -8, "Sesamoide palmar sobre o piramidal. Inserção do flexor ulnar do carpo. Não aparece na vista dorsal."],
  ["trapezio", "Trapézio", "Os trapezium", 20, 11, "Fileira distal, sob o polegar."],
  ["trapezoide", "Trapezoide", "Os trapezoideum", 20, 5, "Entre o trapézio e o capitato."],
  ["capitato", "Capitato", "Os capitatum", 20, -1, "O maior do carpo, no eixo do terceiro metacarpo."],
  ["hamato", "Hamato", "Os hamatum", 20, -7, "Fileira distal, do lado do mínimo. O gancho fica na face palmar."],
];

function eixo(prox, dist) {
  const dir = norm(sub(dist, prox));
  const medial = perp(dir);
  return { dir, medial, lateral: mul(medial, -1) };
}

function aoLongo(origem, dir, lateral, along, side) {
  return pt(origem[0] + dir[0] * along + lateral[0] * side, origem[1] + dir[1] * along + lateral[1] * side);
}

function niveis(n, y0, y1) {
  return Array.from({ length: n }, (_, i) => round(y0 + (y1 - y0) * (i / (n - 1)), 2));
}

function marco(id, nome, latim, p, extra) {
  return {
    id, nome, latim, p: pt(p[0], p[1]), lado: "medio", vista: "ambas", regiao: "tronco",
    definicao: "", referencia: ANTRO, ...extra,
  };
}

export function criarMarcos() {
  const lista = [];
  const por = {};
  const porId = id => por[id];

  function add(m) {
    if (por[m.id]) throw new Error(`marco duplicado ${m.id}`);
    const item = { vista: "ambas", regiao: "tronco", referencia: ANTRO, definicao: "", ...m, p: pt(m.p[0], m.p[1]) };
    por[m.id] = item;
    lista.push(item);
  }

  function par(id, nome, latim, p, extra) {
    add({ id: `${id}-esquerdo`, nome, latim, p, lado: "esquerdo", ...extra });
    add({ id: `${id}-direito`, nome, latim, p: [-p[0], p[1]], lado: "direito", ...extra });
  }

  add(marco("vertex", "Vértex", "Vertex", [0, 0], { regiao: "cabeca", definicao: "Ponto mais alto da calota, na linha média." }));
  add(marco("glabela", "Glabela", "Glabella", [0, 40], { regiao: "cabeca", definicao: "Ponto mais anterior do frontal, entre as sobrancelhas." }));
  add(marco("nasio", "Násio", "Nasion", [0, 52], { regiao: "cabeca", definicao: "Encontro do frontal com os ossos nasais." }));
  add(marco("ponta-nasal", "Ponta do nariz", "Apex nasi", [0, 78], { regiao: "cabeca", definicao: "Ponto mais anterior do nariz na vista de frente." }));
  add(marco("subnasal", "Subnasal", "Subnasale", [0, 90], { regiao: "cabeca", definicao: "Base da columela, onde o nariz encontra o lábio." }));
  add(marco("estomio", "Estômio", "Stomion", [0, 104], { regiao: "cabeca", definicao: "Encontro dos lábios na linha média." }));
  add(marco("mento", "Mento", "Menton", [0, 132], { regiao: "cabeca", definicao: "Ponto mais baixo da mandíbula na linha média." }));
  add(marco("cervical", "Cervical (C7)", "Vertebra prominens", [0, 158], { regiao: "pescoco", definicao: "Ponta do processo espinhoso de C7, base posterior do pescoço." }));
  add(marco("supraesternal", "Incisura supraesternal", "Incisura jugularis", [0, 180], { regiao: "tronco", definicao: "Borda superior do manúbrio, entre as clavículas." }));
  add(marco("xifoide", "Processo xifoide", "Processus xiphoideus", [0, 300], { regiao: "tronco", definicao: "Ponta inferior do esterno." }));
  add(marco("umbilico", "Umbigo", "Umbilicus", [0, 402], { regiao: "tronco", definicao: "Cicatriz umbilical, referência de superfície do abdome." }));
  add(marco("sinfise", "Sínfise púbica", "Symphysis pubica", [0, 512], { regiao: "pelve", definicao: "Encontro anterior dos dois púbis." }));
  add(marco("perineo", "Períneo", "Perineum", [0, 548], { regiao: "pelve", definicao: "Ponto inferior do tronco entre as coxas, na linha média do contorno." }));

  const cerv = niveis(7, 118, 158);
  const tor = niveis(12, 170, 346);
  const lom = niveis(5, 368, 456);
  cerv.forEach((y, i) => add(marco(`c${i + 1}`, `Vértebra C${i + 1}`, `Vertebra cervicalis ${i + 1}`, [0, y], {
    regiao: "pescoco",
    definicao: i === 0 ? "Atlas. Sustenta o occipital." : i === 1 ? "Áxis. O dente sobe por dentro do atlas." : `Corpo de C${i + 1}, na linha média.`,
  })));
  tor.forEach((y, i) => add(marco(`t${i + 1}`, `Vértebra T${i + 1}`, `Vertebra thoracica ${i + 1}`, [0, y], {
    definicao: `Corpo de T${i + 1}. As costelas deste nível saem daqui.`,
  })));
  lom.forEach((y, i) => add(marco(`l${i + 1}`, `Vértebra L${i + 1}`, `Vertebra lumbalis ${i + 1}`, [0, y], {
    definicao: `Corpo de L${i + 1}. Os corpos lombares são os mais largos.`,
  })));
  add(marco("sacro", "Sacro", "Os sacrum", [0, 492], { regiao: "pelve", definicao: "Centro do sacro, entre as asas e o cóccix." }));
  add(marco("coccix", "Cóccix", "Os coccygis", [0, 534], { regiao: "pelve", definicao: "Ponta inferior da coluna." }));

  par("ectocantio", "Ectocântio", "Ectocanthion", [34, 64], { regiao: "cabeca", definicao: "Canto lateral da fissura palpebral." });
  par("endocantio", "Endocântio", "Endocanthion", [12, 66], { regiao: "cabeca", definicao: "Canto medial da fissura palpebral." });
  par("zigio", "Zígio", "Zygion", [44, 76], { regiao: "cabeca", definicao: "Ponto mais lateral do arco zigomático." });
  par("gonion", "Gônio", "Gonion", [34, 116], { regiao: "cabeca", definicao: "Ângulo da mandíbula." });
  par("mastoide", "Processo mastoide", "Processus mastoideus", [30, 108], { regiao: "cabeca", definicao: "Ponta da mastoide, atrás da orelha. Inserção do esternocleidomastóideo." });
  par("frontotemporal", "Frontotemporal", "Frontotemporale", [36, 48], { regiao: "cabeca", definicao: "Limite lateral da testa, na linha temporal." });

  par("acromio", "Acrômio", "Acromion", [118, 184], { regiao: "membro-superior", definicao: "Ponto mais lateral da cintura escapular." });
  par("glenoide", "Cabeça do úmero", "Caput humeri", [104, 202], { regiao: "membro-superior", definicao: "Centro da articulação glenoumeral." });
  par("coracoide", "Processo coracoide", "Processus coracoideus", [88, 210], { regiao: "membro-superior", definicao: "Origem da cabeça curta do bíceps e do peitoral menor." });
  par("cotovelo", "Centro do cotovelo", "Articulatio cubiti", [154, 382], { regiao: "membro-superior", definicao: "Centro da articulação do cotovelo, entre os epicôndilos." });

  const braco = eixo(por["glenoide-esquerdo"].p, por["cotovelo-esquerdo"].p);
  const punho = aoLongo(por["cotovelo-esquerdo"].p, braco.dir, braco.lateral, 146, 0);
  par("punho", "Centro do punho", "Articulatio radiocarpalis", punho, { regiao: "membro-superior", definicao: "Centro da articulação radiocarpal. O antebraço mede 146 unidades, o comprimento de segmento de Winter." });

  const lateral = braco.lateral;
  const dir = braco.dir;
  const cot = por["cotovelo-esquerdo"].p;
  par("epicondilo-lateral-umero", "Epicôndilo lateral do úmero", "Epicondylus lateralis humeri", aoLongo(cot, dir, lateral, -4, 16), { regiao: "membro-superior", definicao: "Origem comum dos extensores do punho e dos dedos." });
  par("epicondilo-medial-umero", "Epicôndilo medial do úmero", "Epicondylus medialis humeri", aoLongo(cot, dir, lateral, 6, -16), { regiao: "membro-superior", definicao: "Origem comum dos flexores. O nervo ulnar passa atrás." });
  par("cabeca-radio", "Cabeça do rádio", "Caput radii", aoLongo(cot, dir, lateral, 10, 7), { regiao: "membro-superior", definicao: "Disco proximal do rádio, sob o capítulo do úmero." });
  par("olecrano", "Olécrano", "Olecranon", aoLongo(cot, dir, lateral, -6, -4), { regiao: "membro-superior", definicao: "Ponta posterior da ulna. Inserção do tríceps." });
  par("estiloide-radial", "Processo estiloide do rádio", "Processus styloideus radii", aoLongo(punho, dir, lateral, -2, 10), { regiao: "membro-superior", definicao: "Ponta lateral do rádio, do lado do polegar." });
  par("estiloide-ulnar", "Processo estiloide da ulna", "Processus styloideus ulnae", aoLongo(punho, dir, lateral, 6, -9), { regiao: "membro-superior", definicao: "Ponta medial da ulna, do lado do mínimo." });
  par("tuberosidade-deltoide", "Tuberosidade deltóidea", "Tuberositas deltoidea", aoLongo(por["glenoide-esquerdo"].p, dir, lateral, 78, 5), { regiao: "membro-superior", definicao: "Inserção do deltoide, na face lateral do úmero." });
  par("tuberosidade-radial", "Tuberosidade do rádio", "Tuberositas radii", aoLongo(cot, dir, lateral, 28, 6), { regiao: "membro-superior", definicao: "Inserção do tendão do bíceps." });
  par("tuberosidade-ulnar", "Tuberosidade da ulna", "Tuberositas ulnae", aoLongo(cot, dir, lateral, 26, -6), { regiao: "membro-superior", definicao: "Inserção do braquial." });
  par("crista-tubercular", "Crista do tubérculo maior", "Crista tuberculi majoris", aoLongo(por["glenoide-esquerdo"].p, dir, lateral, 24, 8), { regiao: "membro-superior", definicao: "Inserção do peitoral maior, na borda lateral do sulco intertubercular." });
  par("radio-medio", "Diáfise média do rádio", "Corpus radii", aoLongo(punho, dir, lateral, -70, 8), { regiao: "membro-superior", definicao: "Face lateral do meio do rádio. Inserção do pronador redondo." });

  CARPAIS.forEach(([id, nome, latim, along, side, definicao]) => {
    par(id, nome, latim, aoLongo(punho, dir, lateral, along, side), {
      regiao: "membro-superior", definicao, vista: id === "pisiforme" ? "anterior" : "ambas",
    });
  });

  const dedos = [
    ["polegar", "Polegar", 62, 24],
    ["indicador", "Indicador", 100, 11],
    ["medio", "Médio", 110, 3],
    ["anelar", "Anelar", 104, -5],
    ["minimo", "Mínimo", 90, -13],
  ];
  dedos.forEach(([id, nome, along, side]) => {
    par(`ponta-${id}`, `Ponta do ${nome.toLowerCase()}`, `Apex digiti`, aoLongo(punho, dir, lateral, along, side), {
      regiao: "membro-superior", definicao: `Extremidade distal do ${nome.toLowerCase()}, palma para a frente.`,
    });
    par(`base-${id}`, `Base do metacarpo do ${nome.toLowerCase()}`, `Basis metacarpi`, aoLongo(punho, dir, lateral, along * 0.22, side * 0.7), {
      regiao: "membro-superior", definicao: `Base do metacarpo do ${nome.toLowerCase()}, na fileira distal do carpo.`,
    });
  });
  par("palma", "Centro da palma", "Palma manus", aoLongo(punho, dir, lateral, 36, 0), { regiao: "membro-superior", definicao: "Centro da palma, referência do palmar longo." });

  par("mamilo", "Mamilo", "Papilla mammaria", [80, 252], { regiao: "tronco", definicao: "Referência de superfície da parede anterior do tórax. Varia; aqui fica sobre a 4ª costela." });
  par("crista-iliaca", "Tubérculo da crista ilíaca", "Tuberculum iliacum", [102, 418], { regiao: "pelve", definicao: "Ponto mais lateral da crista ilíaca." });
  par("eias", "Espinha ilíaca anterossuperior", "Spina iliaca anterior superior", [70, 452], { regiao: "pelve", definicao: "Ponta anterior da crista. Origem do sartório e extremo proximal do ângulo Q." });
  par("eiai", "Espinha ilíaca anteroinferior", "Spina iliaca anterior inferior", [60, 470], { regiao: "pelve", definicao: "Abaixo da EIAS. Origem do reto femoral." });
  par("quadril", "Centro do quadril", "Caput femoris", [52, 475], { regiao: "pelve", definicao: "Centro da cabeça femoral. Extremidade proximal do eixo mecânico do membro." });
  par("trocanter-maior", "Trocanter maior", "Trochanter major", [98, 488], { regiao: "membro-inferior", definicao: "Massa lateral do fêmur. Inserção dos glúteos médio e mínimo." });
  par("trocanter-menor", "Trocanter menor", "Trochanter minor", [58, 508], { regiao: "membro-inferior", definicao: "Inserção do iliopsoas, na face póstero-medial." });
  par("pube", "Ramo púbico", "Ramus superior ossis pubis", [18, 514], { regiao: "pelve", definicao: "Origem dos adutores e do grácil, ao lado da sínfise." });
  par("isquio", "Tuberosidade isquiática", "Tuber ischiadicum", [44, 556], { regiao: "pelve", definicao: "Apoio sentado. Origem dos isquiotibiais." });
  par("reto-superior", "Inserção superior do reto", "Cartilago costalis", [22, 308], { regiao: "tronco", definicao: "Extremidade de cima do reto abdominal, no xifoide e nas cartilagens costais." });
  par("reto-inferior", "Inserção inferior do reto", "Crista pubica", [14, 508], { regiao: "tronco", definicao: "Extremidade de baixo do reto, na crista púbica." });

  par("joelho", "Centro do joelho", "Articulatio genus", [54, 720], { regiao: "membro-inferior", definicao: "Interlinha femorotibial, sobre o eixo mecânico." });
  par("epicondilo-femoral-medial", "Epicôndilo medial do fêmur", "Epicondylus medialis femoris", [38, 712], { regiao: "membro-inferior", definicao: "Origem do ligamento colateral medial." });
  par("epicondilo-femoral-lateral", "Epicôndilo lateral do fêmur", "Epicondylus lateralis femoris", [72, 712], { regiao: "membro-inferior", definicao: "Origem do ligamento colateral lateral." });
  par("patela", "Centro da patela", "Patella", [58, 704], { regiao: "membro-inferior", definicao: "Centro do sesamoide. Vértice do ângulo Q." });
  par("base-patela", "Base da patela", "Basis patellae", [58, 690], { regiao: "membro-inferior", definicao: "Borda superior. Recebe o tendão do quadríceps." });
  par("apice-patela", "Ápice da patela", "Apex patellae", [58, 718], { regiao: "membro-inferior", definicao: "Ponta inferior. Origem do tendão patelar." });
  par("patela-medial", "Borda medial da patela", "Margo medialis patellae", [49, 706], { regiao: "membro-inferior", definicao: "Entrada das fibras oblíquas do vasto medial." });
  par("patela-lateral", "Borda lateral da patela", "Margo lateralis patellae", [67, 702], { regiao: "membro-inferior", definicao: "Entrada do vasto lateral e do retináculo lateral." });
  par("tuberosidade-tibial", "Tuberosidade da tíbia", "Tuberositas tibiae", [65, 742], { regiao: "membro-inferior", definicao: "Inserção do tendão patelar, um pouco lateral ao centro da patela. Extremidade distal do ângulo Q." });
  par("gerdy", "Tubérculo de Gerdy", "Tuberculum anterolateralis tibiae", [78, 736], { regiao: "membro-inferior", definicao: "Face anterolateral da tíbia. Inserção do trato iliotibial." });
  par("cabeca-fibula", "Cabeça da fíbula", "Caput fibulae", [76, 750], { regiao: "membro-inferior", definicao: "Ponta proximal da fíbula. Inserção do bíceps femoral e do colateral lateral." });
  par("pes-anserino", "Pata de ganso", "Pes anserinus", [40, 770], { regiao: "membro-inferior", definicao: "Face medial da tíbia proximal. Inserção do sartório, do grácil e do semitendíneo." });
  par("linha-aspera", "Linha áspera", "Linea aspera", [62, 600], { regiao: "membro-inferior", definicao: "Lábio posterior do fêmur, no terço médio. Origem dos vastos e inserção dos adutores." });
  par("linha-aspera-lateral", "Lábio lateral da linha áspera", "Labium laterale", [74, 590], { regiao: "membro-inferior", definicao: "Origem do vasto lateral, na face lateral da diáfise." });

  par("tornozelo", "Centro do tornozelo", "Articulatio talocruralis", [54, 962], { regiao: "membro-inferior", definicao: "Centro da pinça maleolar sobre o tálus." });
  par("maleolo-medial", "Maléolo medial", "Malleolus medialis", [40, 950], { regiao: "membro-inferior", definicao: "Ponta distal da tíbia. Fica mais proximal que o maléolo lateral." });
  par("maleolo-lateral", "Maléolo lateral", "Malleolus lateralis", [70, 970], { regiao: "membro-inferior", definicao: "Ponta distal da fíbula. Desce mais que o maléolo medial." });
  par("halux", "Hálux", "Hallux", [38, 1000], { regiao: "membro-inferior", definicao: "Ponta do primeiro dedo, do lado medial." });
  par("ponta-dedo-2", "Segundo dedo do pé", "Digitus secundus", [48, 1004], { regiao: "membro-inferior", definicao: "Costuma ser o dedo mais longo." });
  par("ponta-dedo-3", "Terceiro dedo do pé", "Digitus tertius", [58, 1002], { regiao: "membro-inferior", definicao: "Terceiro raio do pé." });
  par("ponta-dedo-4", "Quarto dedo do pé", "Digitus quartus", [66, 998], { regiao: "membro-inferior", definicao: "Quarto raio do pé." });
  par("ponta-dedo-5", "Quinto dedo do pé", "Digitus quintus", [76, 992], { regiao: "membro-inferior", definicao: "Dedo mínimo, lateral." });
  par("cuneiforme-medial", "Cuneiforme medial", "Os cuneiforme mediale", [42, 986], { regiao: "membro-inferior", definicao: "Entre o navicular e o primeiro metatarso." });
  par("cuboide", "Cuboide", "Os cuboideum", [70, 984], { regiao: "membro-inferior", definicao: "Lateral no mediopé. O fibular longo usa o sulco plantar." });

  par("psis", "Espinha ilíaca posterossuperior", "Spina iliaca posterior superior", [36, 448], { regiao: "pelve", vista: "posterior", definicao: "Fosseta da pele, ao lado do sacro." });
  par("borda-medial-escapula", "Borda medial da escápula", "Margo medialis scapulae", [56, 240], { regiao: "membro-superior", vista: "posterior", definicao: "Borda vertebral da escápula, voltada para a coluna." });
  par("angulo-inferior-escapula", "Ângulo inferior da escápula", "Angulus inferior scapulae", [70, 286], { regiao: "membro-superior", vista: "posterior", definicao: "Ponta inferior da escápula, perto de T7." });
  par("prega-glutea", "Prega glútea", "Sulcus glutealis", [78, 572], { regiao: "membro-inferior", vista: "posterior", definicao: "Sulco horizontal sob o glúteo máximo. Não é a borda do músculo." });
  par("aquiles", "Tendão calcâneo", "Tendo calcaneus", [54, 930], { regiao: "membro-inferior", vista: "posterior", definicao: "Tendão comum do tríceps sural, acima do calcâneo." });
  par("calcaneo", "Calcâneo", "Calcaneus", [54, 988], { regiao: "membro-inferior", vista: "posterior", definicao: "Osso do calcanhar. Encoberto na vista anterior." });
  par("eretor-superior", "Eretor superior", "Erector spinae", [18, 176], { regiao: "tronco", vista: "posterior", definicao: "Extremidade de cima do eretor da espinha, ao lado da coluna torácica alta." });
  par("eretor-inferior", "Eretor inferior", "Erector spinae", [22, 500], { regiao: "tronco", vista: "posterior", definicao: "Base do eretor, sobre o sacro." });

  return { lista, por: porId, mapa: por, punho, braco };
}

function finalizar(spec) {
  const comandos = spec.comandos;
  if (!comandos?.length || comandos[0].t !== "M") throw new Error(`path inválido ${spec.id}`);
  for (const c of comandos) {
    for (const p of [c.p, c.c, c.c1, c.c2]) {
      if (p && (!Number.isFinite(p[0]) || !Number.isFinite(p[1]))) throw new Error(`coordenada inválida ${spec.id}`);
    }
  }
  const caixa = bounds(comandos);
  const amostra = samples(comandos, 3);
  const ancora = spec.ancora || amostra[Math.floor(amostra.length / 2)] || [caixa.cx, caixa.cy];
  return {
    preenchimentoRegra: "nonzero",
    vista: "anterior",
    referencia: GRAY,
    marcos: [],
    funcao: "",
    nota: "",
    origem: "",
    insercao: "",
    latim: "",
    ...spec,
    profundidade: Z[spec.camada],
    fechado: comandos.at(-1)?.t === "Z",
    ancora: pt(ancora[0], ancora[1]),
    caixa,
    d: cmdsToD(comandos),
  };
}

function ossoCurto(a, b, r) {
  return ribbon([{ p: a, r }, { p: b, r: r * 0.82 }], { resample: false, cap: true, tension: 0.22 });
}

export function criarAtlas() {
  const { lista, mapa: por } = criarMarcos();
  const estruturas = [];

  function add(spec) {
    estruturas.push(finalizar(spec));
  }

  function parDe(spec) {
    add(spec);
    add({
      ...spec,
      id: spec.id.replaceAll("esquerdo", "direito"),
      lado: "direito",
      comandos: mirrorX(spec.comandos),
      eixo: spec.eixo ? mirrorX(spec.eixo) : undefined,
      ancora: spec.ancora ? pt(-spec.ancora[0], spec.ancora[1]) : undefined,
      marcos: (spec.marcos || []).map(id => id.replaceAll("esquerdo", "direito")),
    });
  }

  const P = id => por[id].p;

  /* ——— contorno ——— */
  const punho = P("punho-esquerdo");
  const cotovelo = P("cotovelo-esquerdo");
  const { dir, lateral } = eixo(cotovelo, punho);
  const pele = (along, side) => aoLongo(punho, dir, lateral, along, side);

  const metade = [
    [0, 0], [18, 6], [34, 24], [46, 52], [50, 78], [46, 104], [36, 122], [24, 140], [22, 162], [34, 184],
    [70, 198], [104, 190], [128, 204], [146, 236], [154, 300], [160, 360],
    pele(0, 16), pele(22, 28), pele(58, 30), pele(46, 16),
    pele(98, 16), pele(78, 8), pele(112, 8), pele(86, 0), pele(106, -4), pele(78, -10), pele(92, -16), pele(52, -18),
    pele(0, -14),
  ];
  metade[metade.length - 8].corner = true;

  const antebracoMedial = [
    pele(-8, -12),
    aoLongo(cotovelo, dir, lateral, 20, -18),
    aoLongo(cotovelo, dir, lateral, -8, -20),
    aoLongo(P("glenoide-esquerdo"), dir, lateral, 30, -16),
  ];
  antebracoMedial[antebracoMedial.length - 1].corner = true;

  const tronco = [
    [112, 250], [106, 310], [90, 370], [84, 408], [104, 436], [112, 490],
    [116, 560], [108, 640], [86, 710], [78, 760], [84, 840], [76, 930], [82, 968],
    [86, 988], [78, 998], [68, 1004], [58, 1006], [48, 1004], [38, 996], [34, 980],
    [40, 956], [46, 900], [50, 820], [46, 740], [42, 660], [36, 590], [28, 540], [14, 536], [0, 548],
  ];

  add({
    id: "contorno-anterior",
    nome: "Contorno da pele",
    latim: "Integumentum",
    lado: "medio",
    vista: "anterior",
    regiao: "corpo",
    camada: "pele",
    comandos: symmetricLoop([...metade, ...antebracoMedial, ...tronco], 0.15),
    nota: "Silhueta anterior em posição anatômica, braços a cerca de 15°. Os dedos da mão estão no contorno; os dedos do pé fecham a sola. A espessura de tecido mole fica fora dos marcos ósseos.",
    referencia: ANTRO,
  });

  const metadePosterior = [
    [0, 0], [22, 8], [42, 36], [48, 78], [42, 120], [28, 148], [26, 168], [48, 186], [86, 196], [118, 190],
    [136, 214], [150, 270], [158, 350], [166, 420],
    pele(0, 14), pele(40, 22), pele(70, 16), pele(48, -16), pele(0, -12),
  ];
  const troncoPosterior = [
    aoLongo(cotovelo, dir, lateral, 10, -18),
    [124, 236],
    [108, 280], [100, 360], [92, 420], [108, 470], [116, 530],
    [112, 600], [100, 700], [88, 780], [92, 860], [80, 940], [74, 980], [48, 1000], [36, 978],
    [42, 930], [48, 840], [44, 740], [38, 640], [30, 560], [16, 548], [0, 560],
  ];
  troncoPosterior[1].corner = true;
  add({
    id: "contorno-posterior",
    nome: "Contorno da pele",
    latim: "Integumentum",
    lado: "medio",
    vista: "posterior",
    regiao: "corpo",
    camada: "pele",
    comandos: symmetricLoop([...metadePosterior, ...troncoPosterior], 0.15),
    nota: "Silhueta posterior. O calcanhar fecha o pé; a fenda interglútea é um sulco interno, não um corte da silhueta.",
    referencia: ANTRO,
  });

  /* ——— rosto ——— */
  add({
    id: "orelha-esquerda", nome: "Orelha", latim: "Auricula", lado: "esquerdo", regiao: "cabeca", camada: "rosto", vista: "anterior",
    comandos: smoothClosed([[46, 66], [58, 74], [60, 96], [52, 116], [42, 108], [40, 86]], 0.18),
    nota: "Pavilhão à frente do mastoide. A orelha direita é o espelho.",
  });
  add({
    id: "orelha-direita", nome: "Orelha", latim: "Auricula", lado: "direito", regiao: "cabeca", camada: "rosto", vista: "anterior",
    comandos: mirrorX(estruturas.at(-1).comandos),
  });
  parDe({
    id: "olho-esquerdo", nome: "Fissura palpebral", latim: "Rima palpebrarum", lado: "esquerdo", regiao: "cabeca", camada: "rosto",
    comandos: ellipse(23, 65, 13, 6),
    marcos: ["endocantio-esquerdo", "ectocantio-esquerdo"],
    nota: "Do endocântio ao ectocântio. A íris fica no meio. O lado direito é o espelho comando a comando.",
  });
  parDe({
    id: "iris-esquerdo", nome: "Íris", latim: "Iris", lado: "esquerdo", regiao: "cabeca", camada: "rosto",
    comandos: circle(23, 65, 3.2),
  });
  parDe({
    id: "sobrancelha-esquerdo", nome: "Sobrancelha", latim: "Supercilium", lado: "esquerdo", regiao: "cabeca", camada: "rosto",
    comandos: smoothOpen([[10, 54], [22, 48], [36, 52]], 0.2),
  });
  add({
    id: "nariz", nome: "Nariz", latim: "Nasus", lado: "medio", regiao: "cabeca", camada: "rosto",
    comandos: [
      { t: "M", p: pt(0, 52) }, { t: "L", p: pt(0, 78) },
      { t: "Q", c: pt(-12, 84), p: pt(-9, 92) },
      { t: "M", p: pt(0, 78) },
      { t: "Q", c: pt(12, 84), p: pt(9, 92) },
      { t: "M", p: pt(-9, 92) }, { t: "Q", c: pt(0, 96), p: pt(9, 92) },
    ],
    marcos: ["nasio", "ponta-nasal", "subnasal"],
    nota: "Dorso reto, asas em parábola Q e base curva. Três subcaminhos, um para cada aba.",
  });
  add({
    id: "boca", nome: "Lábios", latim: "Labia oris", lado: "medio", regiao: "cabeca", camada: "rosto",
    comandos: ellipse(0, 104, 16, 7),
    marcos: ["estomio"],
  });
  add({
    id: "fenda-oral", nome: "Fenda oral", latim: "Rima oris", lado: "medio", regiao: "cabeca", camada: "rosto",
    comandos: [{ t: "M", p: pt(-12, 104) }, { t: "Q", c: pt(0, 106), p: pt(12, 104) }],
    nota: "A fenda é uma parábola Q aberta, dentro do contorno dos lábios.",
  });

  /* ——— coluna, esterno, sacro ——— */
  const corpos = [
    ...Array.from({ length: 7 }, (_, i) => ({ id: `c${i + 1}`, w: 14 + i * 0.4, h: 4.2 })),
    ...Array.from({ length: 12 }, (_, i) => ({ id: `t${i + 1}`, w: 16 + i * 0.35, h: 10 })),
    ...Array.from({ length: 5 }, (_, i) => ({ id: `l${i + 1}`, w: 22 + i * 1.1, h: 14 })),
  ];
  corpos.forEach(v => {
    const y = P(v.id)[1];
    add({
      id: `vertebra-${v.id}`,
      nome: por[v.id].nome,
      latim: por[v.id].latim,
      lado: "medio",
      regiao: v.id.startsWith("c") ? "pescoco" : "tronco",
      camada: "osso-axial",
      comandos: roundRect(-v.w / 2, y - v.h / 2, v.w, v.h, Math.min(2.4, v.h / 3)),
      ancora: [0, y],
      marcos: [v.id],
      nota: por[v.id].definicao,
      referencia: ANTRO,
    });
  });
  for (let i = 0; i < corpos.length - 1; i++) {
    const a = P(corpos[i].id)[1];
    const b = P(corpos[i + 1].id)[1];
    const y = (a + b) / 2;
    const h = Math.max(1.2, (b - a) * 0.22);
    const w = (corpos[i].w + corpos[i + 1].w) * 0.32;
    add({
      id: `disco-${corpos[i].id}-${corpos[i + 1].id}`,
      nome: `Disco ${corpos[i].id.toUpperCase()}–${corpos[i + 1].id.toUpperCase()}`,
      latim: "Discus intervertebralis",
      lado: "medio",
      regiao: "tronco",
      camada: "cartilagem",
      comandos: roundRect(-w / 2, y - h / 2, w, h, h / 2),
      nota: "Disco entre os corpos. Na vista anterior é uma faixa; o núcleo não aparece.",
      referencia: ESQUEMA,
    });
  }
  add({
    id: "sacro-osso", nome: "Sacro", latim: "Os sacrum", lado: "medio", regiao: "pelve", camada: "osso-axial", vista: "ambas",
    comandos: smoothClosed([[-30, 462], [30, 462], [24, 524], [0, 534], [-24, 524]], 0.16),
    marcos: ["sacro"],
    nota: "Cinco vértebras fundidas. A base olha para L5; o ápice, para o cóccix.",
  });
  add({
    id: "coccix-osso", nome: "Cóccix", latim: "Os coccygis", lado: "medio", regiao: "pelve", camada: "osso-axial",
    comandos: smoothClosed([[-8, 528], [8, 528], [3, 548], [-3, 548]], 0.2),
    marcos: ["coccix"],
  });
  add({
    id: "manubrio", nome: "Manúbrio", latim: "Manubrium sterni", lado: "medio", regiao: "tronco", camada: "osso",
    comandos: smoothClosed([[-16, 180], [16, 180], [14, 214], [-14, 214]], 0.14),
    marcos: ["supraesternal"],
    nota: "Peça de cima do esterno. As clavículas e a primeira costela chegam aqui.",
  });
  add({
    id: "corpo-esterno", nome: "Corpo do esterno", latim: "Corpus sterni", lado: "medio", regiao: "tronco", camada: "osso",
    comandos: roundRect(-13, 214, 26, 74, 3),
    nota: "As cartilagens das costelas verdadeiras 2 a 7 encontram o corpo.",
  });
  add({
    id: "xifoide-osso", nome: "Processo xifoide", latim: "Processus xiphoideus", lado: "medio", regiao: "tronco", camada: "osso",
    comandos: smoothClosed([[-6, 288], [6, 288], [2, 308], [0, 314], [-2, 308]], 0.16),
    marcos: ["xifoide"],
  });
  add({
    id: "sinfise-cartilagem", nome: "Disco da sínfise", latim: "Discus interpubicus", lado: "medio", regiao: "pelve", camada: "cartilagem",
    comandos: roundRect(-3, 500, 6, 22, 2),
    marcos: ["sinfise"],
    nota: "Cartilagem entre os púbis.",
  });

  /* ——— pelve ——— */
  const asa = [
    [70, 452], [98, 424], [88, 398], [48, 408], [34, 448], [24, 492], [16, 512],
    [22, 528], [40, 558], [62, 528], [78, 496], [64, 470],
  ];
  const forame = ellipse(40, 528, 13, 16).slice(0, -1);
  parDe({
    id: "osso-do-quadril-esquerdo",
    nome: "Osso do quadril",
    latim: "Os coxae",
    lado: "esquerdo",
    regiao: "pelve",
    camada: "osso",
    vista: "ambas",
    preenchimentoRegra: "evenodd",
    comandos: [...smoothClosed(asa, 0.15).slice(0, -1), { t: "Z" }, { t: "M", p: forame[0].p }, ...forame.slice(1), { t: "Z" }],
    marcos: ["eias-esquerdo", "quadril-esquerdo", "isquio-esquerdo", "pube-esquerdo"],
    nota: "Ilíaco, ísquio e púbis fundidos. O furo é o forame obturado, desenhado como segundo subcaminho com fill-rule evenodd.",
  });
  parDe({
    id: "acetabulo-esquerdo",
    nome: "Acetábulo",
    latim: "Acetabulum",
    lado: "esquerdo",
    regiao: "pelve",
    camada: "cartilagem",
    vista: "ambas",
    comandos: circle(P("quadril-esquerdo")[0], P("quadril-esquerdo")[1], 18),
    marcos: ["quadril-esquerdo"],
    nota: "Cavidade que recebe a cabeça do fêmur. O anel marca o lábio; a cabeça é o extremo do fêmur.",
  });

  /* ——— membros: ossos longos ——— */
  function parOsso(spec) {
    parDe(spec);
  }

  const quadril = P("quadril-esquerdo");
  const joelho = P("joelho-esquerdo");
  const lateralPerna = [1, 0];
  parOsso({
    id: "femur-esquerdo",
    nome: "Fêmur",
    latim: "Femur",
    lado: "esquerdo",
    regiao: "membro-inferior",
    camada: "osso",
    vista: "ambas",
    comandos: ribbon([
      { p: quadril, r: 14 },
      { p: lerp(quadril, P("trocanter-maior-esquerdo"), 0.45), r: 7 },
      { p: P("trocanter-maior-esquerdo"), r: 13 },
      { p: lerp(quadril, joelho, 0.38), r: 8, bow: 7 },
      { p: lerp(quadril, joelho, 0.68), r: 7.4, bow: 3 },
      { p: [joelho[0], joelho[1] - 18], r: 11 },
      { p: joelho, r: 16 },
    ], { tension: 0.16 }),
    marcos: ["quadril-esquerdo", "trocanter-maior-esquerdo", "joelho-esquerdo"],
    nota: "Cabeça no centro do quadril, colo até o trocanter, diáfise com arco lateral e côndilos na interlinha. O arco (bow) é a convexidade lateral do osso.",
  });
  parOsso({
    id: "patela-esquerdo",
    nome: "Patela",
    latim: "Patella",
    lado: "esquerdo",
    regiao: "membro-inferior",
    camada: "osso",
    vista: "anterior",
    comandos: smoothClosed([
      [58, 690], [67, 698], [64, 712], [58, 720], [52, 712], [49, 698],
    ], 0.18),
    marcos: ["patela-esquerdo", "base-patela-esquerdo", "apice-patela-esquerdo"],
    nota: "Sesamoide do quadríceps. Base em cima, ápice embaixo, voltado para a tuberosidade.",
  });
  parOsso({
    id: "tibia-esquerdo",
    nome: "Tíbia",
    latim: "Tibia",
    lado: "esquerdo",
    regiao: "membro-inferior",
    camada: "osso",
    vista: "ambas",
    comandos: ribbon([
      { p: [54, 728], r: 15 },
      { p: [58, 770], r: 8 },
      { p: [54, 860], r: 7 },
      { p: [46, 930], r: 6.5 },
      { p: P("maleolo-medial-esquerdo"), r: 6 },
    ], { tension: 0.16 }),
    marcos: ["joelho-esquerdo", "tuberosidade-tibial-esquerdo", "maleolo-medial-esquerdo"],
    nota: "Platô largo, diáfise e maléolo medial. A tuberosidade fica na face anterior, marcada à parte.",
  });
  parOsso({
    id: "fibula-esquerdo",
    nome: "Fíbula",
    latim: "Fibula",
    lado: "esquerdo",
    regiao: "membro-inferior",
    camada: "osso",
    vista: "ambas",
    comandos: ribbon([
      { p: P("cabeca-fibula-esquerdo"), r: 4.6 },
      { p: [80, 860], r: 3.1 },
      { p: P("maleolo-lateral-esquerdo"), r: 5 },
    ], { tension: 0.18 }),
    marcos: ["cabeca-fibula-esquerdo", "maleolo-lateral-esquerdo"],
    nota: "Osso lateral da perna. A cabeça fica abaixo do joelho; o maléolo lateral desce mais que o medial.",
  });

  const glen = P("glenoide-esquerdo");
  parOsso({
    id: "umero-esquerdo",
    nome: "Úmero",
    latim: "Humerus",
    lado: "esquerdo",
    regiao: "membro-superior",
    camada: "osso",
    vista: "ambas",
    comandos: ribbon([
      { p: glen, r: 13 },
      { p: aoLongo(glen, dir, lateral, 22, 0), r: 7 },
      { p: P("tuberosidade-deltoide-esquerdo"), r: 8 },
      { p: aoLongo(glen, dir, lateral, 120, 2), r: 6.6 },
      { p: cotovelo, r: 12 },
    ], { tension: 0.16 }),
    marcos: ["glenoide-esquerdo", "tuberosidade-deltoide-esquerdo", "cotovelo-esquerdo"],
    nota: "Cabeça na glenoide, colo cirúrgico, tuberosidade deltóidea e paleta na altura dos epicôndilos.",
  });
  parOsso({
    id: "radio-esquerdo",
    nome: "Rádio",
    latim: "Radius",
    lado: "esquerdo",
    regiao: "membro-superior",
    camada: "osso",
    vista: "ambas",
    comandos: ribbon([
      { p: P("cabeca-radio-esquerdo"), r: 4.4 },
      { p: P("radio-medio-esquerdo"), r: 4.8 },
      { p: P("estiloide-radial-esquerdo"), r: 5.4 },
    ], { tension: 0.18 }),
    marcos: ["cabeca-radio-esquerdo", "estiloide-radial-esquerdo"],
    nota: "Lateral na posição anatômica, do lado do polegar. A cabeça é um disco; a extremidade distal é larga.",
  });
  parOsso({
    id: "ulna-esquerdo",
    nome: "Ulna",
    latim: "Ulna",
    lado: "esquerdo",
    regiao: "membro-superior",
    camada: "osso",
    vista: "ambas",
    comandos: ribbon([
      { p: P("olecrano-esquerdo"), r: 6 },
      { p: aoLongo(cotovelo, dir, lateral, 70, -7), r: 4.2 },
      { p: P("estiloide-ulnar-esquerdo"), r: 3.6 },
    ], { tension: 0.18 }),
    marcos: ["olecrano-esquerdo", "estiloide-ulnar-esquerdo"],
    nota: "Medial na posição anatômica. O olécrano fica atrás do cotovelo; o corpo afina em direção ao punho.",
  });

  /* clavícula e escápula */
  parOsso({
    id: "clavicula-esquerdo",
    nome: "Clavícula",
    latim: "Clavicula",
    lado: "esquerdo",
    regiao: "membro-superior",
    camada: "osso",
    vista: "anterior",
    ...(() => {
      const built = muscle([16, 188], P("acromio-esquerdo"), { w0: 4, w1: 5, w2: 3.5, controle: [62, 174] });
      return { comandos: built.cmds, eixo: built.linha };
    })(),
    marcos: ["acromio-esquerdo"],
    nota: "S deitado. O controle da parábola Q sobe no terço medial: a convexidade anterior clássica aparece, na vista de frente, como essa curva.",
  });
  parOsso({
    id: "escapula-esquerdo",
    nome: "Escápula",
    latim: "Scapula",
    lado: "esquerdo",
    regiao: "membro-superior",
    camada: "osso",
    vista: "ambas",
    comandos: smoothClosed([
      [118, 184], [104, 194], [86, 200], [60, 214], [54, 250], [62, 286], [78, 278], [100, 236], [112, 214], [96, 206],
    ], 0.15),
    marcos: ["acromio-esquerdo", "coracoide-esquerdo", "angulo-inferior-escapula-esquerdo"],
    nota: "Acrômio lateral, coracoide à frente, borda medial junto à coluna e ângulo inferior perto de T7. Na vista anterior o corpo fica atrás das costelas.",
  });

  /* costelas */
  const perfil = [
    [48, 16, 10], [64, 18, 14], [78, 20, 18], [90, 22, 22], [100, 24, 26], [106, 26, 30],
    [104, 30, 32], [96, 46, 28], [86, 60, 24], [74, 68, 18], [60, 54, 14], [50, 42, 12],
  ];
  perfil.forEach(([lateralX, anteriorX, drop], i) => {
    const y = P(`t${i + 1}`)[1];
    const flutuante = i >= 10;
    const verdadeira = i < 7;
    const fim = flutuante ? [lateralX * 0.72, y + drop] : [anteriorX, y + drop];
    const built = muscle([11, y], fim, { w0: 2, w1: 3.1, w2: 2, controle: [lateralX, y + drop * 0.35] });
    parDe({
      id: `costela-${i + 1}-esquerdo`,
      nome: `${i + 1}ª costela`,
      latim: `Costa ${["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][i]}`,
      lado: "esquerdo",
      regiao: "tronco",
      camada: "osso",
      vista: "anterior",
      comandos: built.cmds,
      eixo: built.linha,
      nota: verdadeira
        ? "Costela verdadeira: o osso chega na cartilagem, e a cartilagem chega no esterno."
        : flutuante
          ? "Costela flutuante: termina na parede, sem cartilagem até o esterno."
          : "Costela falsa: a cartilagem sobe pela margem costal, sem tocar o esterno direto.",
    });
    if (verdadeira) {
      parDe({
        id: `cartilagem-costal-${i + 1}-esquerdo`,
        nome: `Cartilagem da ${i + 1}ª costela`,
        latim: "Cartilago costalis",
        lado: "esquerdo",
        regiao: "tronco",
        camada: "cartilagem",
        vista: "anterior",
        comandos: [
          { t: "M", p: pt(fim[0], fim[1]) },
          { t: "Q", c: pt((fim[0] + 14) / 2, fim[1] + 4), p: pt(14, Math.min(300, fim[1] + 6)) },
        ],
        nota: "Barra de cartilagem entre a extremidade anterior da costela e o esterno. Uma parábola Q.",
      });
    }
  });

  /* carpo, metacarpos, falanges */
  CARPAIS.forEach(([id, nome, latim]) => {
    const p = P(`${id}-esquerdo`);
    parDe({
      id: `${id}-osso-esquerdo`,
      nome, latim, lado: "esquerdo", regiao: "membro-superior", camada: "osso",
      vista: id === "pisiforme" ? "anterior" : "ambas",
      comandos: circle(p[0], p[1], id === "pisiforme" ? 2.4 : 3.3),
      marcos: [`${id}-esquerdo`],
      nota: por[`${id}-esquerdo`].definicao,
      referencia: ORDEM_OSSO,
    });
  });

  const falanges = [
    ["polegar", "Polegar", ["metacarpo", "falange proximal", "falange distal"], [0.34, 0.62, 1]],
    ["indicador", "Indicador", ["metacarpo", "falange proximal", "falange média", "falange distal"], [0.4, 0.62, 0.82, 1]],
    ["medio", "Médio", ["metacarpo", "falange proximal", "falange média", "falange distal"], [0.4, 0.6, 0.8, 1]],
    ["anelar", "Anelar", ["metacarpo", "falange proximal", "falange média", "falange distal"], [0.4, 0.61, 0.81, 1]],
    ["minimo", "Mínimo", ["metacarpo", "falange proximal", "falange média", "falange distal"], [0.42, 0.64, 0.84, 1]],
  ];
  falanges.forEach(([id, nome, partes, cortes]) => {
    const ponta = P(`ponta-${id}-esquerdo`);
    let anterior = punho;
    partes.forEach((parte, i) => {
      const fim = lerp(punho, ponta, cortes[i]);
      parDe({
        id: `${parte.replaceAll(" ", "-")}-${id}-esquerdo`,
        nome: `${parte[0].toUpperCase()}${parte.slice(1)} do ${nome.toLowerCase()}`,
        latim: parte.startsWith("meta") ? `Os metacarpi` : "Phalanx",
        lado: "esquerdo",
        regiao: "membro-superior",
        camada: "osso",
        vista: "ambas",
        comandos: ossoCurto(anterior, fim, parte.startsWith("meta") ? 3.1 : 2.3 - i * 0.25),
        nota: parte.startsWith("meta")
          ? `Metacarpo do ${nome.toLowerCase()}. O polegar tem duas falanges; os outros dedos têm três.`
          : `${parte[0].toUpperCase()}${parte.slice(1)} do ${nome.toLowerCase()}.`,
        referencia: ORDEM_OSSO,
      });
      anterior = fim;
    });
  });

  /* pé: tálus, metatarsos, falanges curtas */
  parDe({
    id: "talus-esquerdo", nome: "Tálus", latim: "Talus", lado: "esquerdo", regiao: "membro-inferior", camada: "osso", vista: "anterior",
    comandos: ellipse(P("tornozelo-esquerdo")[0], P("tornozelo-esquerdo")[1] + 8, 10, 6),
    marcos: ["tornozelo-esquerdo"],
    nota: "Encaixa na pinça dos maléolos. O calcâneo fica atrás e só entra na vista posterior.",
  });
  parDe({
    id: "calcaneo-esquerdo", nome: "Calcâneo", latim: "Calcaneus", lado: "esquerdo", regiao: "membro-inferior", camada: "osso", vista: "posterior",
    comandos: ellipse(54, 986, 16, 12),
    marcos: ["calcaneo-esquerdo"],
    nota: "Calcanhar. Recebe o tendão calcâneo.",
  });
  ["halux", "dedo-2", "dedo-3", "dedo-4", "dedo-5"].forEach((id, index) => {
    const ponta = P(id === "halux" ? "halux-esquerdo" : `ponta-${id}-esquerdo`);
    const base = lerp(P("tornozelo-esquerdo"), ponta, 0.35);
    const meio = lerp(base, ponta, 0.62);
    parDe({
      id: `metatarso-${index + 1}-esquerdo`,
      nome: `${index + 1}º metatarso`,
      latim: `Os metatarsi ${index + 1}`,
      lado: "esquerdo", regiao: "membro-inferior", camada: "osso", vista: "anterior",
      comandos: ossoCurto(base, meio, 2.6),
      nota: "Na vista anterior o metatarso está encurtado. O comprimento real está na prancha dorsal do pé.",
      referencia: ESQUEMA,
    });
    parDe({
      id: `falange-pe-${index + 1}-esquerdo`,
      nome: `Falanges do ${index === 0 ? "hálux" : `${index + 1}º dedo`}`,
      latim: "Phalanges pedis",
      lado: "esquerdo", regiao: "membro-inferior", camada: "osso", vista: "anterior",
      comandos: ossoCurto(meio, ponta, 2),
      nota: index === 0 ? "O hálux tem duas falanges, desenhadas juntas neste encurtamento." : "Falanges médias e distais reunidas no encurtamento anterior.",
      referencia: ESQUEMA,
    });
  });

  /* crânio anterior */
  add({
    id: "frontal", nome: "Frontal", latim: "Os frontale", lado: "medio", regiao: "cabeca", camada: "osso", vista: "anterior",
    comandos: smoothClosed([[-34, 16], [0, 6], [34, 16], [40, 46], [22, 56], [0, 50], [-22, 56], [-40, 46]], 0.16),
    nota: "Osso da testa na vista anterior. Parietal e occipital estão na prancha lateral do crânio.",
  });
  add({
    id: "nasais", nome: "Ossos nasais", latim: "Os nasale", lado: "medio", regiao: "cabeca", camada: "osso", vista: "anterior",
    comandos: smoothClosed([[-6, 54], [0, 50], [6, 54], [4, 74], [0, 78], [-4, 74]], 0.16),
    marcos: ["nasio"],
  });
  add({
    id: "mandibula", nome: "Mandíbula", latim: "Mandibula", lado: "medio", regiao: "cabeca", camada: "osso", vista: "anterior",
    comandos: smoothClosed([[-36, 108], [-22, 124], [-8, 132], [0, 134], [8, 132], [22, 124], [36, 108], [28, 116], [8, 124], [0, 126], [-8, 124], [-28, 116]], 0.14),
    marcos: ["gonion-esquerdo", "mento", "gonion-direito"],
    nota: "Corpo em arco e ângulos no gônio. Os ramos sobem atrás da bochecha.",
  });
  parDe({
    id: "zigomatico-esquerdo", nome: "Zigomático", latim: "Os zygomaticum", lado: "esquerdo", regiao: "cabeca", camada: "osso", vista: "anterior",
    comandos: smoothClosed([[26, 70], [44, 68], [48, 84], [36, 96], [24, 86]], 0.16),
    marcos: ["zigio-esquerdo"],
    nota: "Maçã do rosto. Forma a borda lateral da órbita.",
  });
  parDe({
    id: "maxila-esquerdo", nome: "Maxila", latim: "Maxilla", lado: "esquerdo", regiao: "cabeca", camada: "osso", vista: "anterior",
    comandos: smoothClosed([[4, 86], [20, 88], [28, 104], [22, 118], [6, 116], [2, 98]], 0.16),
    nota: "Osso da face entre a órbita e a arcada superior.",
  });
  parDe({
    id: "orbita-esquerdo", nome: "Órbita", latim: "Orbita", lado: "esquerdo", regiao: "cabeca", camada: "osso", vista: "anterior",
    comandos: ellipse(23, 66, 16, 14),
    nota: "Abertura orbitária. O globo fica dentro; a fissura palpebral é mais estreita e está na camada do rosto.",
  });
  add({
    id: "arcada-superior", nome: "Arcada superior", latim: "Arcus dentalis superior", lado: "medio", regiao: "cabeca", camada: "osso", vista: "anterior",
    comandos: smoothOpen([[-32, 116], [-16, 120], [0, 122], [16, 120], [32, 116]], 0.2),
    nota: "Borda da arcada vista de frente. Cada dente, com a numeração FDI, está na prancha da arcada.",
    referencia: ESQUEMA,
  });
  add({
    id: "arcada-inferior", nome: "Arcada inferior", latim: "Arcus dentalis inferior", lado: "medio", regiao: "cabeca", camada: "osso", vista: "anterior",
    comandos: smoothOpen([[-30, 128], [-14, 132], [0, 133], [14, 132], [30, 128]], 0.2),
    referencia: ESQUEMA,
  });

  /* joelho em detalhe, no mesmo espaço da figura */
  parDe({
    id: "menisco-medial-esquerdo", nome: "Menisco medial", latim: "Meniscus medialis", lado: "esquerdo",
    regiao: "membro-inferior", camada: "cartilagem", vista: "anterior",
    comandos: crescente(44, 732, 12, 7, Math.PI * 0.4, Math.PI * 1.6, 1.5),
    nota: "C aberto para a incisura, do lado de dentro. Mais fechado em C do que o lateral.",
  });
  parDe({
    id: "menisco-lateral-esquerdo", nome: "Menisco lateral", latim: "Meniscus lateralis", lado: "esquerdo",
    regiao: "membro-inferior", camada: "cartilagem", vista: "anterior",
    comandos: crescente(68, 732, 10, 6.2, -Math.PI * 0.72, Math.PI * 0.72, 1.4),
    nota: "Quase um O, aberto para a incisura. Cobre mais o platô do que o medial em circunferência.",
  });
  parDe({
    id: "cartilagem-femoral-esquerdo", nome: "Cartilagem dos côndilos", latim: "Cartilago articularis", lado: "esquerdo",
    regiao: "membro-inferior", camada: "cartilagem", vista: "anterior",
    comandos: ellipse(54, 718, 20, 6),
    nota: "Faixa articular distal do fêmur, sobre a interlinha.",
  });
  parDe({
    id: "lca-esquerdo", nome: "Ligamento cruzado anterior", latim: "Ligamentum cruciatum anterius", lado: "esquerdo",
    regiao: "membro-inferior", camada: "ligamento", vista: "anterior",
    comandos: [{ t: "M", p: pt(50, 714) }, { t: "L", p: pt(60, 734) }],
    nota: "Na vista de frente é um traço na incisura. A origem femoral e a inserção tibial anterior estão na prancha sagital, onde o cruzamento se lê.",
  });
  parDe({
    id: "lcp-esquerdo", nome: "Ligamento cruzado posterior", latim: "Ligamentum cruciatum posterius", lado: "esquerdo",
    regiao: "membro-inferior", camada: "ligamento", vista: "anterior",
    comandos: [{ t: "M", p: pt(60, 714) }, { t: "L", p: pt(50, 732) }],
    nota: "Cruza o anterior. Na vista de frente os dois ocupam a incisura; o sagital separa frente e trás.",
  });
  const colateral = (a, b, bend) => muscle(a, b, { w0: 1.8, w1: 2.8, w2: 1.6, bend });
  {
    const mcl = colateral(P("epicondilo-femoral-medial-esquerdo"), [36, 760], [-3, 4]);
    parDe({
      id: "lct-medial-esquerdo", nome: "Colateral medial", latim: "Ligamentum collaterale tibiale", lado: "esquerdo",
      regiao: "membro-inferior", camada: "ligamento", vista: "anterior",
      comandos: mcl.cmds, eixo: mcl.linha,
      marcos: ["epicondilo-femoral-medial-esquerdo"],
      nota: "Faixa larga do epicôndilo medial à tíbia. Prende-se também ao menisco medial.",
    });
    const lcl = colateral(P("epicondilo-femoral-lateral-esquerdo"), P("cabeca-fibula-esquerdo"), [4, 2]);
    parDe({
      id: "lct-lateral-esquerdo", nome: "Colateral lateral", latim: "Ligamentum collaterale fibulare", lado: "esquerdo",
      regiao: "membro-inferior", camada: "ligamento", vista: "anterior",
      comandos: lcl.cmds, eixo: lcl.linha,
      marcos: ["epicondilo-femoral-lateral-esquerdo", "cabeca-fibula-esquerdo"],
      nota: "Cordoalha do epicôndilo lateral à cabeça da fíbula. Não prende no menisco lateral.",
    });
  }
  {
    const tendao = muscle(P("apice-patela-esquerdo"), P("tuberosidade-tibial-esquerdo"), { w0: 4, w1: 4.4, w2: 3.4 });
    parDe({
      id: "tendao-patelar-esquerdo", nome: "Tendão patelar", latim: "Ligamentum patellae", lado: "esquerdo",
      regiao: "membro-inferior", camada: "tendao", vista: "anterior",
      comandos: tendao.cmds, eixo: tendao.linha,
      marcos: ["apice-patela-esquerdo", "tuberosidade-tibial-esquerdo"],
      nota: "Do ápice da patela à tuberosidade. É o lado de baixo do ângulo Q.",
    });
    const quad = muscle(P("base-patela-esquerdo"), [58, 660], { w0: 6, w1: 5, w2: 4 });
    parDe({
      id: "tendao-quadricipital-esquerdo", nome: "Tendão do quadríceps", latim: "Tendo quadriceps", lado: "esquerdo",
      regiao: "membro-inferior", camada: "tendao", vista: "anterior",
      comandos: quad.cmds, eixo: quad.linha,
      marcos: ["base-patela-esquerdo"],
      nota: "Tendão comum acima da patela. O reto e os vastos chegam nele.",
    });
  }

  /* músculos fusiformes */
  const fusiformes = [
    ["ecm", "Esternocleidomastóideo", "Musculus sternocleidomastoideus", "pescoco", "musculo", "mastoide", "manubrio-lateral", [3, 7, 3], null, "Gira a face para o lado oposto e flete o pescoço.", "Da mastoide ao manúbrio e à clavícula medial."],
    ["masseter", "Masseter", "Musculus masseter", "cabeca", "musculo", "zigio", "gonion", [3, 6, 3], null, "Fecha a mandíbula.", "Do arco zigomático ao ângulo da mandíbula."],
    ["biceps-curta", "Bíceps, cabeça curta", "Caput breve", "membro-superior", "musculo", "coracoide", "tuberosidade-radial", [4, 8, 3], [6, 0], "Flete o cotovelo e supina.", "Origem no coracoide."],
    ["biceps-longa", "Bíceps, cabeça longa", "Caput longum", "membro-superior", "musculo", "glenoide", "tuberosidade-radial", [3, 7, 3], [-4, 0], "Flete o cotovelo.", "Origem no tubérculo supraglenoidal; o ventre se junta à cabeça curta."],
    ["braquial", "Braquial", "Musculus brachialis", "membro-superior", "musculo-profundo", "tuberosidade-deltoide", "tuberosidade-ulnar", [4, 8, 3], [0, 0], "Flete o cotovelo.", "Profundo ao bíceps, da diáfise do úmero à tuberosidade da ulna."],
    ["braquiorradial", "Braquiorradial", "Musculus brachioradialis", "membro-superior", "musculo", "epicondilo-lateral-umero", "estiloide-radial", [3, 6, 2.4], [6, 0], "Flete o cotovelo com o polegar para cima.", "Da crista supracondilar lateral ao estiloide do rádio."],
    ["triceps-lateral", "Tríceps, cabeça lateral", "Caput laterale", "membro-superior", "musculo", "tuberosidade-deltoide", "olecrano", [4, 8, 3], [8, 0], "Estende o cotovelo.", "A cabeça lateral é a que aparece de lado. A longa e a medial estão na vista posterior."],
    ["pronador-redondo", "Pronador redondo", "Musculus pronator teres", "membro-superior", "musculo", "epicondilo-medial-umero", "radio-medio", [2.4, 4.5, 2], [0, 0], "Prona o antebraço.", "Do epicôndilo medial ao meio do rádio."],
    ["flexor-radial", "Flexor radial do carpo", "Musculus flexor carpi radialis", "membro-superior", "musculo", "epicondilo-medial-umero", "base-indicador", [2.2, 4, 1.8], [2, 4], "Flete e desvia o punho para o rádio.", "Do epicôndilo medial à base do 2º metacarpo."],
    ["palmar-longo", "Palmar longo", "Musculus palmaris longus", "membro-superior", "musculo", "epicondilo-medial-umero", "palma", [1.4, 2.4, 1.2], [0, 0], "Flete o punho. Falta em muita gente.", "Tendão fino no meio do punho."],
    ["flexor-ulnar", "Flexor ulnar do carpo", "Musculus flexor carpi ulnaris", "membro-superior", "musculo", "epicondilo-medial-umero", "pisiforme", [2.4, 4.2, 2], [-3, 2], "Flete e desvia o punho para a ulna.", "Insere no pisiforme."],
    ["flexor-superficial", "Flexor superficial dos dedos", "Musculus flexor digitorum superficialis", "membro-superior", "musculo-profundo", "epicondilo-medial-umero", "palma", [3, 6, 2.4], [0, 2], "Flete as falanges médias.", "Profundo aos flexores de punho. Os quatro tendões seguem para os dedos."],
    ["extensor-radial", "Extensor radial do carpo", "Musculus extensor carpi radialis longus", "membro-superior", "musculo", "epicondilo-lateral-umero", "base-indicador", [2.2, 4, 1.8], [4, 0], "Estende e desvia o punho para o rádio.", "Do epicôndilo lateral à base do 2º metacarpo."],
    ["extensor-dedos", "Extensor dos dedos", "Musculus extensor digitorum", "membro-superior", "musculo", "epicondilo-lateral-umero", "base-medio", [2.4, 5, 2], [2, 4], "Estende os quatro dedos.", "Do epicôndilo lateral ao dorso dos dedos. Aqui o ventre termina na base do médio; os tendões se separam depois."],
    ["extensor-ulnar", "Extensor ulnar do carpo", "Musculus extensor carpi ulnaris", "membro-superior", "musculo", "epicondilo-lateral-umero", "base-minimo", [2, 3.6, 1.6], [-2, 2], "Estende e desvia o punho para a ulna.", "À base do 5º metacarpo."],
    ["sartorio", "Sartório", "Musculus sartorius", "membro-inferior", "musculo", "eias", "pes-anserino", [1.6, 3.2, 1.6], [-18, 10], "Flete o quadril e o joelho e roda a coxa para fora.", "Faixa da EIAS à pata de ganso. Cruza a coxa de cima para baixo e para dentro."],
    ["reto-femoral", "Reto femoral", "Musculus rectus femoris", "membro-inferior", "musculo", "eiai", "base-patela", [4, 12, 5], [2, 0], "Flete o quadril e estende o joelho.", "Único do quadríceps que cruza o quadril. Origem na EIAI."],
    ["vasto-lateral", "Vasto lateral", "Musculus vastus lateralis", "membro-inferior", "musculo", "linha-aspera-lateral", "patela-lateral", [5, 16, 5], [8, 6], "Estende o joelho.", "Ventre lateral da coxa. Puxa a patela para fora, com o trato iliotibial."],
    ["vasto-medial", "Vasto medial", "Musculus vastus medialis", "membro-inferior", "musculo", "linha-aspera", "patela-medial", [4, 13, 5], null, "Estende o joelho. As fibras de baixo (VMO) entram oblíquas na patela.", "O ventre desce mais que o lateral e segura a patela contra o puxão para fora."],
    ["vasto-intermedio", "Vasto intermédio", "Musculus vastus intermedius", "membro-inferior", "musculo-profundo", "linha-aspera", "base-patela", [4, 10, 4], [0, 0], "Estende o joelho.", "Profundo ao reto, na frente do fêmur."],
    ["adutor-longo", "Adutor longo", "Musculus adductor longus", "membro-inferior", "musculo", "pube", "linha-aspera", [4, 9, 3], [-6, 0], "Aduz a coxa.", "Do púbis à linha áspera."],
    ["gracil", "Grácil", "Musculus gracilis", "membro-inferior", "musculo", "pube", "pes-anserino", [2, 3.4, 1.6], [-8, 0], "Aduz a coxa e ajuda a fletir o joelho.", "Faixa medial até a pata de ganso."],
    ["tibial-anterior", "Tibial anterior", "Musculus tibialis anterior", "membro-inferior", "musculo", "tuberosidade-tibial", "cuneiforme-medial", [3, 6, 2], [-4, 0], "Dorsiflete e inverte o pé.", "Na face anterolateral da tíbia até o cuneiforme medial."],
    ["extensor-halux", "Extensor longo do hálux", "Musculus extensor hallucis longus", "membro-inferior", "musculo", "cabeca-fibula", "halux", [1.6, 2.8, 1.2], [0, 0], "Estende o hálux e dorsiflete o pé.", "Tendão no dorso do primeiro dedo."],
    ["extensor-dedos-pe", "Extensor longo dos dedos", "Musculus extensor digitorum longus", "membro-inferior", "musculo", "cabeca-fibula", "ponta-dedo-3", [2, 4, 1.4], [4, 0], "Estende os quatro dedos laterais.", "Um ventre, quatro tendões. O desenho leva o eixo ao terceiro dedo."],
    ["fibular-longo", "Fibular longo", "Musculus fibularis longus", "membro-inferior", "musculo", "cabeca-fibula", "cuboide", [2.4, 4.4, 1.8], [8, 0], "Everte o pé. O tendão cruza a planta.", "Desce lateral à fíbula até o cuboide; dali segue por baixo até o cuneiforme medial."],
    ["iliopsoas", "Iliopsoas", "Musculus iliopsoas", "membro-inferior", "musculo-profundo", "l2", "trocanter-menor", [5, 10, 4], [6, 8], "Flete o quadril.", "Do lombo e da fossa ilíaca ao trocanter menor. Aqui a origem está em L2."],
    ["gluteo-medio", "Glúteo médio", "Musculus gluteus medius", "membro-inferior", "musculo", "crista-iliaca", "trocanter-maior", [6, 14, 5], [0, -6], "Abduz o quadril e segura a pelve na marcha.", "Da face externa do ilíaco ao trocanter maior."],
    ["biceps-femoral", "Bíceps femoral", "Musculus biceps femoris", "membro-inferior", "musculo", "isquio", "cabeca-fibula", [4, 9, 3], [6, 0], "Estende o quadril e flete o joelho.", "Cabeça longa no ísquio; a curta nasce no fêmur e se junta antes da fíbula. Vista posterior."],
    ["semitendineo", "Semitendíneo", "Musculus semitendinosus", "membro-inferior", "musculo", "isquio", "pes-anserino", [3, 6, 2], [-4, 4], "Estende o quadril e flete o joelho.", "Tendão longo até a pata de ganso. Vista posterior."],
    ["semimembranoso", "Semimembranoso", "Musculus semimembranosus", "membro-inferior", "musculo-profundo", "isquio", "epicondilo-femoral-medial", [4, 8, 3], [-2, 0], "Estende o quadril e flete o joelho.", "Profundo ao semitendíneo, até a tíbia medial. Vista posterior."],
    ["gastrocnemio-medial", "Gastrocnêmio medial", "Caput mediale", "membro-inferior", "musculo", "epicondilo-femoral-medial", "aquiles", [4, 10, 3], [-4, 0], "Flete o joelho e faz flexão plantar.", "Cabeça medial, a mais volumosa. Vista posterior."],
    ["gastrocnemio-lateral", "Gastrocnêmio lateral", "Caput laterale", "membro-inferior", "musculo", "epicondilo-femoral-lateral", "aquiles", [4, 9, 3], [5, 0], "Flete o joelho e faz flexão plantar.", "Cabeça lateral. Vista posterior."],
    ["soleo", "Sóleo", "Musculus soleus", "membro-inferior", "musculo-profundo", "cabeca-fibula", "aquiles", [5, 11, 4], [0, 4], "Flexão plantar. Não cruza o joelho.", "Profundo ao gastrocnêmio. Vista posterior."],
    ["eretor", "Eretor da espinha", "Musculus erector spinae", "tronco", "musculo", "eretor-inferior", "eretor-superior", [5, 9, 4], [0, 0], "Estende a coluna.", "Massa paravertebral. Vista posterior."],
    ["infraespinhal", "Infraespinhal", "Musculus infraspinatus", "membro-superior", "musculo", "borda-medial-escapula", "glenoide", [4, 10, 3], [0, 8], "Roda o braço para fora.", "Fossa infraespinhal até o tubérculo maior. Vista posterior."],
    ["redondo-maior", "Redondo maior", "Musculus teres major", "membro-superior", "musculo", "angulo-inferior-escapula", "crista-tubercular", [3, 6, 2.4], [4, 6], "Estende e roda o braço para dentro.", "Do ângulo inferior ao úmero. Vista posterior."],
  ];

  /* manubrio lateral landmark was referenced — add it if missing by using a point through a fake? 
     I need the landmark. I'll create the attachment inline if por doesn't have it. */
  if (!por["manubrio-lateral-esquerdo"]) {
    /* created below before the loop runs — this check is after marcos were built.
       The landmark must exist. Add it now into `por` for the muscle lookup only if I add it to lista too. */
  }

  const posteriorIds = new Set(["biceps-femoral", "semitendineo", "semimembranoso", "gastrocnemio-medial", "gastrocnemio-lateral", "soleo", "eretor", "infraespinhal", "redondo-maior"]);

  /* Ensure manubrio-lateral exists */
  if (!por["manubrio-lateral-esquerdo"]) {
    const extra = [
      ["manubrio-lateral", "Borda do manúbrio", "Manubrium", [16, 196], "Origem medial do esternocleidomastóideo, ao lado da incisura."],
    ];
    extra.forEach(([id, nome, latim, p, definicao]) => {
      const e = { id: `${id}-esquerdo`, nome, latim, p: pt(p[0], p[1]), lado: "esquerdo", vista: "anterior", regiao: "pescoco", definicao, referencia: ANTRO };
      const d = { ...e, id: `${id}-direito`, p: pt(-p[0], p[1]), lado: "direito" };
      lista.push(e, d);
      por[e.id] = e;
      por[d.id] = d;
    });
  }

  fusiformes.forEach(([id, nome, latim, regiao, camada, origem, insercao, w, bend, funcao, nota]) => {
    const o = por[`${origem}-esquerdo`] || por[origem];
    const i = por[`${insercao}-esquerdo`] || por[insercao];
    if (!o || !i) throw new Error(`músculo ${id}: ${origem} / ${insercao}`);
    let controle = null;
    if (id === "vasto-medial") controle = pt(lerp(o.p, i.p, 0.78)[0] - 14, lerp(o.p, i.p, 0.78)[1] + 6);
    const built = muscle(o.p, i.p, { w0: w[0], w1: w[1], w2: w[2], bend: bend || [0, 0], controle });
    parDe({
      id: `${id}-esquerdo`,
      nome, latim, regiao, camada,
      lado: "esquerdo",
      vista: posteriorIds.has(id) ? "posterior" : (id === "eretor" ? "posterior" : "anterior"),
      comandos: built.cmds,
      eixo: built.linha,
      marcos: [o.id, i.id],
      origem: o.nome,
      insercao: i.nome,
      funcao, nota,
    });
  });

  /* fáscia e leques */
  {
    const tfl = muscle(P("crista-iliaca-esquerdo"), P("trocanter-maior-esquerdo"), { w0: 6, w1: 8, w2: 3, bend: [4, 8] });
    parDe({
      id: "tensor-esquerdo", nome: "Tensor da fáscia lata", latim: "Musculus tensor fasciae latae", lado: "esquerdo",
      regiao: "membro-inferior", camada: "musculo", vista: "anterior",
      comandos: tfl.cmds, eixo: tfl.linha,
      marcos: ["crista-iliaca-esquerdo", "trocanter-maior-esquerdo"],
      origem: "Crista ilíaca", insercao: "Trato iliotibial",
      funcao: "Tensa o trato e abduz o quadril.",
      nota: "Músculo curto na face lateral do quadril. Continua como trato, não como ventre, até o Gerdy.",
    });
    const trato = muscle([100, 500], P("gerdy-esquerdo"), { w0: 3.2, w1: 4.6, w2: 2.6, bend: [6, 0] });
    parDe({
      id: "trato-iliotibial-esquerdo", nome: "Trato iliotibial", latim: "Tractus iliotibialis", lado: "esquerdo",
      regiao: "membro-inferior", camada: "fascia", vista: "anterior",
      comandos: trato.cmds, eixo: trato.linha,
      marcos: ["gerdy-esquerdo"],
      funcao: "Estabiliza o joelho em varo. Puxa a patela para fora junto com o vasto lateral.",
      nota: "Espessamento da fáscia lata, do tensor e do glúteo máximo até o tubérculo de Gerdy.",
    });
  }
  {
    const aquiles = muscle(P("aquiles-esquerdo"), P("calcaneo-esquerdo"), { w0: 4.5, w1: 5, w2: 6 });
    parDe({
      id: "tendao-calcaneo-esquerdo", nome: "Tendão calcâneo", latim: "Tendo calcaneus", lado: "esquerdo",
      regiao: "membro-inferior", camada: "tendao", vista: "posterior",
      comandos: aquiles.cmds, eixo: aquiles.linha,
      marcos: ["aquiles-esquerdo", "calcaneo-esquerdo"],
      nota: "Aquiles. Gastrocnêmio e sóleo descem juntos até o calcâneo.",
    });
  }

  parDe({
    id: "deltoide-esquerdo", nome: "Deltoide", latim: "Musculus deltoideus", lado: "esquerdo",
    regiao: "membro-superior", camada: "musculo", vista: "anterior",
    comandos: smoothClosed([
      [82, 188], [104, 176], [120, 186], [116, 208],
      [...aoLongo(P("tuberosidade-deltoide-esquerdo"), dir, lateral, 0, 8)],
      P("tuberosidade-deltoide-esquerdo"),
      [...aoLongo(P("tuberosidade-deltoide-esquerdo"), dir, lateral, -6, -8)],
      [90, 214],
    ], 0.15),
    marcos: ["acromio-esquerdo", "tuberosidade-deltoide-esquerdo"],
    origem: "Clavícula, acrômio e espinha", insercao: "Tuberosidade deltóidea",
    funcao: "Abduz o braço. As fibras da frente fletem; as de trás estendem.",
    nota: "Três origens, um tendão. O desenho anterior mostra a porção clavicular e a acromial.",
  });
  parDe({
    id: "peitoral-esquerdo", nome: "Peitoral maior", latim: "Musculus pectoralis major", lado: "esquerdo",
    regiao: "tronco", camada: "musculo", vista: "anterior",
    comandos: smoothClosed([[30, 190], [16, 214], [14, 256], [24, 292], [52, 270], P("crista-tubercular-esquerdo"), [96, 214]], 0.14),
    marcos: ["crista-tubercular-esquerdo"],
    origem: "Clavícula, esterno e cartilagens", insercao: "Crista do tubérculo maior",
    funcao: "Aduz e roda o braço para dentro.",
    nota: "Leque. As fibras de baixo torcem antes de inserir no úmero.",
  });
  parDe({
    id: "obliquo-esquerdo", nome: "Oblíquo externo", latim: "Musculus obliquus externus abdominis", lado: "esquerdo",
    regiao: "tronco", camada: "musculo", vista: "anterior",
    comandos: smoothClosed([[98, 268], [110, 318], [100, 378], [108, 432], [70, 452], [40, 392], [36, 328], [62, 286]], 0.14),
    marcos: ["eias-esquerdo"],
    origem: "Costelas inferiores", insercao: "Crista ilíaca e linha alba",
    funcao: "Flete e roda o tronco.",
    nota: "Fibras para baixo e para dentro. A linha semilunar é a borda medial deste desenho.",
  });
  parDe({
    id: "reto-abdominal-esquerdo", nome: "Reto abdominal", latim: "Musculus rectus abdominis", lado: "esquerdo",
    regiao: "tronco", camada: "musculo", vista: "anterior",
    comandos: roundRect(5, 310, 22, 196, 6),
    marcos: ["reto-superior-esquerdo", "reto-inferior-esquerdo"],
    origem: "Crista púbica", insercao: "Xifoide e cartilagens",
    funcao: "Flete o tronco.",
    nota: "Uma barriga de cada lado da linha alba. As interseções tendíneas cruzam por cima.",
  });
  [338, 372, 406].forEach((y, i) => {
    add({
      id: `intersecao-tendinea-${i + 1}`,
      nome: `${i + 1}ª interseção tendínea`,
      latim: "Intersectio tendinea",
      lado: "medio", regiao: "tronco", camada: "tendao", vista: "anterior",
      comandos: [{ t: "M", p: pt(-26, y) }, { t: "L", p: pt(26, y) }],
      nota: "Faixa transversal do reto. A do meio fica perto do umbigo.",
    });
  });
  add({
    id: "linha-alba", nome: "Linha alba", latim: "Linea alba", lado: "medio", regiao: "tronco", camada: "fascia", vista: "anterior",
    comandos: [{ t: "M", p: pt(0, 304) }, { t: "L", p: pt(0, 512) }],
    marcos: ["xifoide", "sinfise"],
    nota: "Rafe mediana, do xifoide à sínfise.",
  });

  [[5, 252, 78, 236], [6, 274, 90, 250], [7, 296, 96, 266], [8, 318, 88, 280]].forEach(([n, y, x, ye], i) => {
    const built = muscle([x, y], [56, ye], { w0: 2, w1: 3.4, w2: 1.8 });
    parDe({
      id: `serratil-${n}-esquerdo`,
      nome: `Serrátil, digitação ${n}`,
      latim: "Musculus serratus anterior",
      lado: "esquerdo", regiao: "tronco", camada: "musculo", vista: "anterior",
      comandos: built.cmds, eixo: built.linha,
      funcao: "Projeta a escápula e a fixa no tórax.",
      nota: `Digitações visíveis nas costelas de baixo. O músculo inteiro vai da 1ª à 8ª ou 9ª costela até a borda medial da escápula. Esta é a ${i + 1}ª faixa desenhada.`,
    });
  });

  parDe({
    id: "trapezio-esquerdo", nome: "Trapézio", latim: "Musculus trapezius", lado: "esquerdo",
    regiao: "tronco", camada: "musculo", vista: "posterior",
    comandos: smoothClosed([[8, 146], [28, 168], [70, 186], [118, 184], [100, 208], [48, 228], [18, 206], [8, 176]], 0.14),
    marcos: ["acromio-esquerdo", "cervical"],
    origem: "Occipital, ligamento nucal e espinhosos", insercao: "Clavícula, acrômio e espinha",
    funcao: "Eleva, retrai e roda a escápula.",
    nota: "As fibras de cima sobem o ombro; as do meio retraem; as de baixo abaixam a escápula.",
  });
  parDe({
    id: "latissimo-esquerdo", nome: "Latíssimo do dorso", latim: "Musculus latissimus dorsi", lado: "esquerdo",
    regiao: "tronco", camada: "musculo", vista: "posterior",
    comandos: smoothClosed([[20, 260], [46, 300], [30, 430], [56, 490], [100, 430], [108, 300], [86, 248], [70, 236]], 0.14),
    origem: "Fáscia tóracolombar, ilíaco e costelas", insercao: "Sulco intertubercular",
    funcao: "Estende, aduz e roda o braço para dentro.",
    nota: "Leque largo das costas até o úmero.",
  });
  parDe({
    id: "gluteo-maximo-esquerdo", nome: "Glúteo máximo", latim: "Musculus gluteus maximus", lado: "esquerdo",
    regiao: "membro-inferior", camada: "musculo", vista: "posterior",
    comandos: smoothClosed([[30, 468], [52, 452], [104, 478], [114, 530], [86, 574], [40, 576], [22, 530]], 0.14),
    marcos: ["prega-glutea-esquerdo", "psis-esquerdo"],
    origem: "Ilíaco, sacro e cóccix", insercao: "Trato iliotibial e tuberosidade glútea",
    funcao: "Estende o quadril.",
    nota: "A prega da pele fica abaixo da borda inferior do músculo.",
  });
  add({
    id: "fenda-glutea", nome: "Fenda interglútea", latim: "Crena analis", lado: "medio", regiao: "membro-inferior", camada: "pele", vista: "posterior",
    comandos: [{ t: "M", p: pt(0, 490) }, { t: "L", p: pt(0, 560) }],
    nota: "Sulco mediano. Não é borda de músculo.",
  });

  /* eixos e ângulo Q */
  const q = anguloQ(P("eias-esquerdo"), P("patela-esquerdo"), P("tuberosidade-tibial-esquerdo"));
  parDe({
    id: "eixo-mecanico-esquerdo", nome: "Eixo mecânico", latim: "Axis mechanicus", lado: "esquerdo",
    regiao: "membro-inferior", camada: "cota", vista: "ambas",
    comandos: [{ t: "M", p: pt(...P("quadril-esquerdo")) }, { t: "L", p: pt(...P("tornozelo-esquerdo")) }],
    marcos: ["quadril-esquerdo", "joelho-esquerdo", "tornozelo-esquerdo"],
    nota: "Da cabeça do fêmur ao centro do tornozelo. No alinhamento neutro a interlinha do joelho cai sobre esta reta.",
    referencia: ANTRO,
  });
  parDe({
    id: "angulo-q-esquerdo", nome: "Ângulo Q", latim: "Angulus Q", lado: "esquerdo",
    regiao: "membro-inferior", camada: "cota", vista: "anterior",
    comandos: [
      { t: "M", p: pt(...P("eias-esquerdo")) },
      { t: "L", p: pt(...P("patela-esquerdo")) },
      { t: "L", p: pt(...P("tuberosidade-tibial-esquerdo")) },
    ],
    marcos: ["eias-esquerdo", "patela-esquerdo", "tuberosidade-tibial-esquerdo"],
    medidas: { anguloQ: q },
    nota: `Duas retas L: EIAS → centro da patela → tuberosidade da tíbia. O ângulo entre elas, medido nestes pontos, é ${q}°. Não é um número digitado.`,
    referencia: ANTRO,
  });
  add({
    id: "linha-media", nome: "Linha média", latim: "Linea mediana", lado: "medio", regiao: "corpo", camada: "cota", vista: "ambas",
    comandos: [{ t: "M", p: pt(0, 0) }, { t: "L", p: pt(0, 1000) }],
    nota: "Do vértex à sola. x = 0.",
    referencia: ANTRO,
  });

  /* lábios da glenoide */
  parDe({
    id: "labio-glenoide-esquerdo", nome: "Lábio da glenoide", latim: "Labrum glenoidale", lado: "esquerdo",
    regiao: "membro-superior", camada: "cartilagem", vista: "ambas",
    comandos: circle(glen[0], glen[1], 16),
    marcos: ["glenoide-esquerdo"],
    nota: "Anel de fibrocartilagem em volta da cavidade glenoide.",
  });

  void lateralPerna;

  const porEstrutura = Object.fromEntries(estruturas.map(e => [e.id, e]));
  return {
    marcos: lista,
    estruturas,
    porMarco: por,
    porEstrutura,
    anguloQ: q,
    base: ANTRO,
  };
}

function crescente(cx, cy, rx, ry, a0, a1, espessura) {
  const n = 7;
  const stations = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * (i / n);
    stations.push({ p: [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry], r: espessura });
  }
  return ribbon(stations, { resample: false, cap: true, tension: 0.2 });
}

const ORDEM_OSSO = "Ordem anatômica clássica do carpo e dos raios. O tamanho na escala do corpo é esquemático; o nome e a vizinhança é que são a consulta.";

export function pelveLarga(eias, patela, tuberosidade) {
  const deslocada = [eias[0] + Math.sign(eias[0] || 1) * 12, eias[1]];
  return { eias: deslocada, anguloQ: anguloQ(deslocada, patela, tuberosidade) };
}

export function resumoAtlas(atlas) {
  const camadas = {};
  for (const e of atlas.estruturas) camadas[e.camada] = (camadas[e.camada] || 0) + 1;
  return { marcos: atlas.marcos.length, estruturas: atlas.estruturas.length, camadas, anguloQ: atlas.anguloQ };
}
