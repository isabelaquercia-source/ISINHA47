/**
 * Núcleo puro: cópia de teste, geometria e verificação de caminhos.
 * Sem DOM — a interface e a renderização ficam em app.js.
 */
import { FONTE, DESVIO_X, MARCOS_OSSEOS } from "./data.js";

export function clonarFonte(fonte = FONTE) {
  return {
    fonte: fonte.fonte,
    espaco: [...fonte.espaco],
    recorte: [...fonte.recorte],
    vista: fonte.vista,
    contornos: fonte.contornos.map((c) => ({ ...c })),
    marcos: fonte.marcos.map((m) => [...m]),
  };
}

export function contornoPorId(copia, id) {
  return copia.contornos.find((c) => c.id === id) ?? null;
}

export function marcoPorId(copia, id) {
  const row = copia.marcos.find((m) => m[0] === id);
  if (!row) return null;
  return { id: row[0], nome: row[1], x: row[2], y: row[3], tipo: row[4] };
}

export function marcosComoObjetos(copia) {
  return copia.marcos.map(([id, nome, x, y, tipo]) => ({ id, nome, x, y, tipo }));
}

/** Distância euclidiana no espaço original da prancha (unidades de desenho). */
export function distanciaEuclidiana(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.hypot(dx, dy);
}

export function distanciaEntreMarcos(copia, idA, idB) {
  const a = marcoPorId(copia, idA);
  const b = marcoPorId(copia, idB);
  if (!a || !b) return null;
  if (a.id === b.id) return null;
  return distanciaEuclidiana(a.x, a.y, b.x, b.y);
}

/** Formato brasileiro com duas casas: 233,31 */
export function formatarUnidades(valor) {
  if (valor == null || Number.isNaN(valor)) return "—";
  return valor.toFixed(2).replace(".", ",");
}

export function paresOsseosSemRepeticao() {
  const ids = [...MARCOS_OSSEOS];
  const pares = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      pares.push([ids[i], ids[j]]);
    }
  }
  return pares;
}

/**
 * Desloca só a cópia de escR em +DESVIO_X no eixo X.
 * O path original em FONTE permanece intacto.
 */
export function aplicarDesvioEscapula(copia, ativo) {
  const original = FONTE.contornos.find((c) => c.id === "escR");
  const alvo = contornoPorId(copia, "escR");
  if (!original || !alvo) return copia;
  if (!ativo) {
    alvo.d = original.d;
    return copia;
  }
  alvo.d = deslocarPathX(original.d, DESVIO_X);
  return copia;
}

/** Desloca comandos numéricos de um path SVG no eixo X (cópia artificial). */
export function deslocarPathX(d, deltaX) {
  const tokens = d.match(/[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g);
  if (!tokens) return d;
  const out = [];
  let cmd = null;
  let nums = [];
  const flush = () => {
    if (!cmd) return;
    if (cmd === "Z" || cmd === "z") {
      out.push(cmd);
      nums = [];
      return;
    }
    const absolute = cmd === cmd.toUpperCase();
    const c = cmd.toUpperCase();
    const pairs = [];
    if (c === "H") {
      for (const n of nums) pairs.push(absolute ? n + deltaX : n);
      out.push(cmd, ...pairs.map(strNum));
    } else if (c === "V") {
      out.push(cmd, ...nums.map(strNum));
    } else if (c === "A") {
      for (let i = 0; i + 6 < nums.length || i < nums.length; i += 7) {
        const slice = nums.slice(i, i + 7);
        if (slice.length < 7) break;
        if (absolute) slice[5] += deltaX;
        out.push(i === 0 ? cmd : "", ...slice.map(strNum));
      }
    } else {
      for (let i = 0; i < nums.length; i += 2) {
        if (i + 1 >= nums.length) break;
        let x = nums[i];
        const y = nums[i + 1];
        if (absolute) x += deltaX;
        pairs.push(x, y);
      }
      out.push(cmd, ...pairs.map(strNum));
    }
    nums = [];
  };

  for (const t of tokens) {
    if (/^[MmLlHhVvCcSsQqTtAaZz]$/.test(t)) {
      flush();
      cmd = t;
    } else {
      nums.push(Number(t));
    }
  }
  flush();
  return out.join(" ").replace(/\s+/g, " ").trim();
}

function strNum(n) {
  if (Number.isInteger(n)) return String(n);
  return String(Math.round(n * 1000) / 1000);
}

/** Compara os seis caminhos da cópia com a fonte imutável. */
export function compararCaminhosComFonte(copia, fonte = FONTE) {
  return fonte.contornos.map((orig) => {
    const atual = contornoPorId(copia, orig.id);
    return {
      id: orig.id,
      igual: atual != null && atual.d === orig.d,
      dFonte: orig.d,
      dCopia: atual?.d ?? null,
    };
  });
}

export function todosCaminhosIguais(copia, fonte = FONTE) {
  return compararCaminhosComFonte(copia, fonte).every((r) => r.igual);
}

export function criarEstadoInicial() {
  return {
    versao: "atlas",
    marcoAtivo: "infR",
    pose: "padrao",
    recorte: [...FONTE.recorte],
    tracadoOriginal: false,
    destaqueAtlas: null,
    luzRelevo: "esquerda",
    opacTrap: 100,
    isolarEsc: false,
    opacTrapAntesIsolar: 100,
    pontoA: "medR",
    pontoB: "infR",
    desvioArtificial: false,
    escolhaAtlas: false,
    escolhaRelevo: false,
    escolhaTecnico: true,
    historico: [],
  };
}

export function instantaneo(estado) {
  return JSON.parse(JSON.stringify({
    versao: estado.versao,
    marcoAtivo: estado.marcoAtivo,
    pose: estado.pose,
    recorte: estado.recorte,
    tracadoOriginal: estado.tracadoOriginal,
    destaqueAtlas: estado.destaqueAtlas,
    luzRelevo: estado.luzRelevo,
    opacTrap: estado.opacTrap,
    isolarEsc: estado.isolarEsc,
    opacTrapAntesIsolar: estado.opacTrapAntesIsolar,
    pontoA: estado.pontoA,
    pontoB: estado.pontoB,
    desvioArtificial: estado.desvioArtificial,
    escolhaAtlas: estado.escolhaAtlas,
    escolhaRelevo: estado.escolhaRelevo,
    escolhaTecnico: estado.escolhaTecnico,
  }));
}

export function empilharHistorico(estado) {
  const snap = instantaneo(estado);
  estado.historico.push(snap);
  if (estado.historico.length > 20) estado.historico.shift();
  return estado;
}

export function desfazer(estado) {
  const prev = estado.historico.pop();
  if (!prev) return { estado, mudou: false };
  return {
    estado: { ...prev, historico: estado.historico },
    mudou: true,
  };
}

export function rotuloEscolhas(estado) {
  const itens = [];
  if (estado.escolhaAtlas) itens.push("legendas do Atlas");
  if (estado.escolhaRelevo) itens.push("acabamento do Relevo");
  if (estado.escolhaTecnico) itens.push("régua e lupa do Técnico");
  if (itens.length === 0) return "Nenhuma melhoria marcada.";
  return "Escolhido: " + itens.join(" · ") + ".";
}
