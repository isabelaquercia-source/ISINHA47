import { GRUPOS, PORTAIS, STORAGE_KEY, estadoSemente } from "./data.js";

export function novoId(prefixo = "id") {
  return `${prefixo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function clonar(valor) {
  return JSON.parse(JSON.stringify(valor));
}

export function criarEstadoInicial() {
  return clonar(estadoSemente());
}

function listaSegura(valor, fallback) {
  return Array.isArray(valor) ? valor : fallback;
}

export function normalizarEstado(bruto) {
  const base = criarEstadoInicial();
  if (!bruto || typeof bruto !== "object") return base;
  return {
    notas: listaSegura(bruto.notas, base.notas).map((n, i) => ({
      id: String(n?.id || `n-${i}`),
      titulo: String(n?.titulo || "").slice(0, 80),
      texto: String(n?.texto || "").slice(0, 4000),
      atualizadoEm: Number(n?.atualizadoEm) || 0,
    })),
    marcas: listaSegura(bruto.marcas, base.marcas).map((m, i) => ({
      id: String(m?.id || `m-${i}`),
      texto: String(m?.texto || "").slice(0, 200),
      feito: Boolean(m?.feito),
    })),
    lembretes: listaSegura(bruto.lembretes, base.lembretes).map((l, i) => ({
      id: String(l?.id || `l-${i}`),
      texto: String(l?.texto || "").slice(0, 200),
      quando: String(l?.quando || "hoje").slice(0, 40),
      feito: Boolean(l?.feito),
    })),
    atividades: listaSegura(bruto.atividades, base.atividades).map((a, i) => ({
      id: String(a?.id || `a-${i}`),
      titulo: String(a?.titulo || "").slice(0, 120),
      status: a?.status === "feita" ? "feita" : "aberta",
      area: GRUPOS.some((g) => g.id === a?.area) ? a.area : "hub",
    })),
  };
}

export function carregarEstado(storage = globalThis.localStorage) {
  try {
    const cru = storage?.getItem?.(STORAGE_KEY);
    if (!cru) return criarEstadoInicial();
    return normalizarEstado(JSON.parse(cru));
  } catch {
    return criarEstadoInicial();
  }
}

export function salvarEstado(estado, storage = globalThis.localStorage) {
  storage?.setItem?.(STORAGE_KEY, JSON.stringify(normalizarEstado(estado)));
}

export function textoLimpo(valor) {
  return String(valor || "").trim();
}

export function adicionarNota(estado, titulo, texto) {
  const t = textoLimpo(titulo) || "Nota sem título";
  const corpo = textoLimpo(texto);
  if (!corpo && t === "Nota sem título") return estado;
  return {
    ...estado,
    notas: [
      { id: novoId("n"), titulo: t.slice(0, 80), texto: corpo.slice(0, 4000), atualizadoEm: Date.now() },
      ...estado.notas,
    ],
  };
}

export function atualizarNota(estado, id, campos) {
  return {
    ...estado,
    notas: estado.notas.map((n) =>
      n.id === id
        ? {
            ...n,
            titulo: campos.titulo != null ? String(campos.titulo).slice(0, 80) : n.titulo,
            texto: campos.texto != null ? String(campos.texto).slice(0, 4000) : n.texto,
            atualizadoEm: Date.now(),
          }
        : n,
    ),
  };
}

export function removerNota(estado, id) {
  return { ...estado, notas: estado.notas.filter((n) => n.id !== id) };
}

export function adicionarMarca(estado, texto) {
  const t = textoLimpo(texto);
  if (!t) return estado;
  return { ...estado, marcas: [{ id: novoId("m"), texto: t.slice(0, 200), feito: false }, ...estado.marcas] };
}

export function alternarMarca(estado, id) {
  return {
    ...estado,
    marcas: estado.marcas.map((m) => (m.id === id ? { ...m, feito: !m.feito } : m)),
  };
}

export function removerMarca(estado, id) {
  return { ...estado, marcas: estado.marcas.filter((m) => m.id !== id) };
}

export function adicionarLembrete(estado, texto, quando) {
  const t = textoLimpo(texto);
  if (!t) return estado;
  return {
    ...estado,
    lembretes: [
      { id: novoId("l"), texto: t.slice(0, 200), quando: textoLimpo(quando) || "hoje", feito: false },
      ...estado.lembretes,
    ],
  };
}

export function alternarLembrete(estado, id) {
  return {
    ...estado,
    lembretes: estado.lembretes.map((l) => (l.id === id ? { ...l, feito: !l.feito } : l)),
  };
}

export function removerLembrete(estado, id) {
  return { ...estado, lembretes: estado.lembretes.filter((l) => l.id !== id) };
}

export function adicionarAtividade(estado, titulo, area) {
  const t = textoLimpo(titulo);
  if (!t) return estado;
  return {
    ...estado,
    atividades: [
      {
        id: novoId("a"),
        titulo: t.slice(0, 120),
        status: "aberta",
        area: GRUPOS.some((g) => g.id === area) ? area : "hub",
      },
      ...estado.atividades,
    ],
  };
}

export function alternarAtividade(estado, id) {
  return {
    ...estado,
    atividades: estado.atividades.map((a) =>
      a.id === id ? { ...a, status: a.status === "feita" ? "aberta" : "feita" } : a,
    ),
  };
}

export function removerAtividade(estado, id) {
  return { ...estado, atividades: estado.atividades.filter((a) => a.id !== id) };
}

export function grupoPorId(id) {
  return GRUPOS.find((g) => g.id === id) || GRUPOS[0];
}

export function normalizarBusca(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

export function filtrarPortais({ grupo = "todos", busca = "" } = {}) {
  const q = normalizarBusca(busca);
  return PORTAIS.filter((p) => {
    const noGrupo = grupo === "todos" || p.grupos.includes(grupo);
    if (!noGrupo) return false;
    if (!q) return true;
    const hay = normalizarBusca([p.id, p.nome, p.tipo, p.resumo, p.encaixa, p.href, ...p.grupos].join(" "));
    return hay.includes(q);
  });
}

export function resumoDoDia(estado) {
  return {
    notas: estado.notas.length,
    marcasAbertas: estado.marcas.filter((m) => !m.feito).length,
    lembretesAbertos: estado.lembretes.filter((l) => !l.feito).length,
    atividadesAbertas: estado.atividades.filter((a) => a.status !== "feita").length,
  };
}

export function saudacao(hora) {
  const h = Number(hora);
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}
