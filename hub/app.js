import { GRUPOS, SALAS } from "./data.js";
import {
  adicionarAtividade,
  adicionarLembrete,
  adicionarMarca,
  adicionarNota,
  alternarAtividade,
  alternarLembrete,
  alternarMarca,
  atualizarNota,
  carregarEstado,
  filtrarPortais,
  grupoPorId,
  removerAtividade,
  removerLembrete,
  removerMarca,
  removerNota,
  resumoDoDia,
  salvarEstado,
  saudacao,
} from "./core.js";

const ICONES = {
  rocket: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 15c0-6 3-10 10-10 0 7-4 10-10 10zm0 0-3 3m4-8-5 1-2 4 6 0m5-1-1 5-4 2v-6"/><circle cx="15" cy="9" r="1.3"/></svg>`,
  lantern: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2v4m0 12v4M8 6h8l2 3v6l-2 3H8l-2-3V9l2-3zm2 1v10m4-10v10"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3zM19 3v6m-3-3h6"/></svg>`,
  spark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l1.6 5.2L19 10l-5.4 1.8L12 17l-1.6-5.2L5 10l5.4-1.8L12 3z"/></svg>`,
  crown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 16l2-9 4 4 2-6 2 6 4-4 2 9H4z"/><path d="M5 19h14"/></svg>`,
  body: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="5" r="2.2"/><path d="M8 21v-6l-2-4 6-2 6 2-2 4v6"/><path d="M9 11h6"/></svg>`,
  book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 5h7a3 3 0 013 3v12H8a3 3 0 00-3 3V5z"/><path d="M19 5h-7a3 3 0 00-3 3v12h7a3 3 0 013 3V5z"/></svg>`,
  shoulder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 18c3-8 6-11 14-12"/><path d="M8 18c2-5 5-7 11-8"/><circle cx="17" cy="8" r="2"/></svg>`,
  path: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="6" cy="17" r="2"/><circle cx="12" cy="8" r="2"/><circle cx="18" cy="14" r="2"/><path d="M8 16l3-6 5 3"/></svg>`,
  brush: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 4l6 6-9 9H5v-6l9-9z"/><path d="M13 7l4 4"/></svg>`,
  sword: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 4l6 6-9 9-3 1 1-3 9-9z"/><path d="M8 16l-3 3"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l8 3v6c0 5-3.4 8.2-8 9-4.6-.8-8-4-8-9V6l8-3z"/></svg>`,
  wave: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 14c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/><path d="M3 9c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/></svg>`,
};

const ui = {
  view: "painel",
  grupo: "todos",
  busca: "",
  notaAtiva: null,
};

let estado = carregarEstado();

const $ = (sel) => document.querySelector(sel);
const main = $("#main");

function escapar(valor) {
  return String(valor)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("is-on");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("is-on"), 1600);
}

function persistir() {
  salvarEstado(estado);
}

function dataHoje() {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
}

function renderSalas() {
  $("#salas").innerHTML = SALAS.filter((s) => s.status === "proxima")
    .map(
      (s) =>
        `<li><button class="sala" type="button" disabled>${escapar(s.nome)}<small>${escapar(s.resumo)}</small></button></li>`,
    )
    .join("");
}

function portaisHtml(grupo = ui.grupo) {
  const lista = filtrarPortais({ grupo, busca: ui.busca });
  if (!lista.length) {
    return `<p class="empty" data-testid="portais-vazio">Nenhum portal combina com essa busca.</p>`;
  }
  return `<div class="portais" data-testid="portais">${lista
    .map((p) => {
      const g = grupoPorId(p.grupo);
      return `<a class="portal${p.capa ? " portal-ilustrado" : ""}" href="${escapar(p.href)}" data-portal="${escapar(p.id)}">
        ${p.capa ? `<img class="portal-cover" src="${escapar(p.capa)}" alt="" width="360" height="240">` : ""}
        <div class="portal-top">
          <span class="icon" style="background:${g.cor}" aria-hidden="true">${ICONES[p.icone] || ""}</span>
          <span class="badge">${escapar(g.nome)}</span>
        </div>
        <h3>${escapar(p.nome)}</h3>
        <p>${escapar(p.resumo)}</p>
        <p class="encaixa">${escapar(p.tipo)} · ${escapar(p.encaixa)}</p>
      </a>`;
    })
    .join("")}</div>`;
}

function chipsHtml() {
  const todos = [{ id: "todos", nome: "Todos" }, ...GRUPOS];
  return `<div class="chips" role="tablist" aria-label="Grupos">${todos
    .map(
      (g) =>
        `<button type="button" class="chip${ui.grupo === g.id ? " is-on" : ""}" data-grupo="${g.id}">${escapar(g.nome)}</button>`,
    )
    .join("")}</div>`;
}

function notasHtml() {
  const ativa = estado.notas.find((n) => n.id === ui.notaAtiva) || estado.notas[0];
  const lista = estado.notas.length
    ? estado.notas
        .map(
          (n) => `<button type="button" class="note-card${ativa?.id === n.id ? " is-on" : ""}" data-nota="${escapar(n.id)}">
            <strong data-nota-card-titulo="${escapar(n.id)}">${escapar(n.titulo || "Sem título")}</strong>
            <small data-nota-card-texto="${escapar(n.id)}">${escapar((n.texto || "").slice(0, 72) || "Sem texto")}</small>
          </button>`,
        )
        .join("")
    : `<p class="empty">Nenhuma nota ainda.</p>`;

  const editor = ativa
    ? `<div class="note-editor">
        <input data-nota-titulo value="${escapar(ativa.titulo)}" maxlength="80" />
        <textarea data-nota-texto maxlength="4000">${escapar(ativa.texto)}</textarea>
        <div>
          <button type="button" class="ghost" data-apagar-nota="${escapar(ativa.id)}">Apagar nota</button>
        </div>
      </div>`
    : "";

  return `${lista}${editor}`;
}

function marcasHtml() {
  if (!estado.marcas.length) return `<p class="empty">Nada marcado ainda.</p>`;
  return `<ul class="list">${estado.marcas
    .map(
      (m) => `<li class="item${m.feito ? " is-done" : ""}">
        <input type="checkbox" data-marca="${escapar(m.id)}" ${m.feito ? "checked" : ""} aria-label="Marcar ${escapar(m.texto)}" />
        <p>${escapar(m.texto)}</p>
        <button type="button" class="ghost" data-apagar-marca="${escapar(m.id)}" aria-label="Apagar marcação">×</button>
      </li>`,
    )
    .join("")}</ul>`;
}

function lembretesHtml() {
  if (!estado.lembretes.length) return `<p class="empty">Sem lembretes.</p>`;
  return `<ul class="list">${estado.lembretes
    .map(
      (l) => `<li class="item${l.feito ? " is-done" : ""}">
        <input type="checkbox" data-lembrete="${escapar(l.id)}" ${l.feito ? "checked" : ""} aria-label="Concluir lembrete" />
        <div><p>${escapar(l.texto)}</p><small>${escapar(l.quando)}</small></div>
        <button type="button" class="ghost" data-apagar-lembrete="${escapar(l.id)}" aria-label="Apagar lembrete">×</button>
      </li>`,
    )
    .join("")}</ul>`;
}

function atividadesHtml() {
  if (!estado.atividades.length) return `<p class="empty">Crie a primeira atividade.</p>`;
  return `<ul class="list">${estado.atividades
    .map((a) => {
      const g = grupoPorId(a.area);
      return `<li class="item${a.status === "feita" ? " is-done" : ""}">
        <input type="checkbox" data-atividade="${escapar(a.id)}" ${a.status === "feita" ? "checked" : ""} aria-label="Concluir atividade" />
        <div><p>${escapar(a.titulo)}</p><small>${escapar(g.nome)}</small></div>
        <button type="button" class="ghost" data-apagar-atividade="${escapar(a.id)}" aria-label="Apagar atividade">×</button>
      </li>`;
    })
    .join("")}</ul>`;
}

function areaOptions() {
  return GRUPOS.map((g) => `<option value="${g.id}">${escapar(g.nome)}</option>`).join("");
}

function renderPainel() {
  const r = resumoDoDia(estado);
  main.innerHTML = `
    <section class="stats" aria-label="Resumo do dia">
      <article class="stat"><strong data-testid="stat-notas">${r.notas}</strong><span>notas</span></article>
      <article class="stat"><strong data-testid="stat-marcas">${r.marcasAbertas}</strong><span>marcações abertas</span></article>
      <article class="stat"><strong data-testid="stat-lembretes">${r.lembretesAbertos}</strong><span>lembretes abertos</span></article>
      <article class="stat"><strong data-testid="stat-atividades">${r.atividadesAbertas}</strong><span>atividades abertas</span></article>
    </section>
    <div class="grid">
      <section class="widget" data-widget="notas">
        <h2>Anotar</h2>
        <p class="hint">Títulos curtos e o que não pode se perder.</p>
        <form class="row-form" data-form="nota">
          <input name="titulo" placeholder="Nova nota" maxlength="80" />
          <button class="primary" type="submit">Guardar</button>
        </form>
        ${notasHtml()}
      </section>
      <section class="widget" data-widget="marcas">
        <h2>Marcar</h2>
        <p class="hint">Checks rápidos do dia.</p>
        <form class="row-form" data-form="marca">
          <input name="texto" placeholder="O que marcar?" maxlength="200" />
          <button class="primary" type="submit">Somar</button>
        </form>
        ${marcasHtml()}
      </section>
      <section class="widget" data-widget="lembretes">
        <h2>Lembretes</h2>
        <p class="hint">Aqueles post-its de “não esquece”.</p>
        <form class="row-form triple" data-form="lembrete">
          <input name="texto" placeholder="Lembrar de…" maxlength="200" />
          <input name="quando" placeholder="quando" maxlength="40" />
          <button class="primary" type="submit">Fixar</button>
        </form>
        ${lembretesHtml()}
      </section>
      <section class="widget" data-widget="atividades">
        <h2>Atividades</h2>
        <p class="hint">O que você está fazendo, e em qual sala.</p>
        <form class="row-form triple" data-form="atividade">
          <input name="titulo" placeholder="Nova atividade" maxlength="120" />
          <select name="area">${areaOptions()}</select>
          <button class="primary" type="submit">Criar</button>
        </form>
        ${atividadesHtml()}
      </section>
      <section class="widget wide" data-widget="portais">
        <h2>Portais</h2>
        <p class="hint">Cada interface com símbolo, grupo e lugar na casa.</p>
        ${chipsHtml()}
        ${portaisHtml()}
      </section>
    </div>`;
}

function renderPortais() {
  main.innerHTML = `
    <section class="widget wide">
      <h2>Todas as interfaces</h2>
      <p class="hint">Filtra por grupo, abre o portal e volta para o painel.</p>
      ${chipsHtml()}
      ${portaisHtml()}
    </section>`;
}

function renderArena() {
  main.innerHTML = `
    <section class="widget wide arena" aria-labelledby="titulo-view">
      <p class="hint">Escolha um jogo para abrir.</p>
      ${portaisHtml("arena")}
    </section>`;
}

function render() {
  $("#saudacao").textContent = `${saudacao(new Date().getHours())} · ${dataHoje()}`;
  $("#titulo-view").textContent = { painel: "Painel do dia", portais: "Portais da casa", arena: "Arena" }[ui.view];
  document.querySelectorAll("[data-view]").forEach((link) => {
    const ativa = link.dataset.view === ui.view;
    link.classList.toggle("is-on", ativa);
    if (ativa) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (ui.view === "portais") renderPortais();
  else if (ui.view === "arena") renderArena();
  else renderPainel();
}

function sincronizarRota() {
  const view = location.hash.slice(1) || "painel";
  if (!["painel", "portais", "arena"].includes(view)) return false;
  ui.view = view;
  ui.busca = "";
  $("#busca").value = "";
  render();
  return true;
}

function aplicarBusca(valor) {
  ui.busca = valor;
  render();
}

main.addEventListener("submit", (ev) => {
  const form = ev.target.closest("form");
  if (!form) return;
  ev.preventDefault();
  const data = new FormData(form);
  if (form.dataset.form === "nota") {
    estado = adicionarNota(estado, data.get("titulo"), "");
    ui.notaAtiva = estado.notas[0]?.id || null;
    toast("Nota guardada");
  }
  if (form.dataset.form === "marca") {
    estado = adicionarMarca(estado, data.get("texto"));
    toast("Marcado");
  }
  if (form.dataset.form === "lembrete") {
    estado = adicionarLembrete(estado, data.get("texto"), data.get("quando"));
    toast("Lembrete fixado");
  }
  if (form.dataset.form === "atividade") {
    estado = adicionarAtividade(estado, data.get("titulo"), data.get("area"));
    toast("Atividade criada");
  }
  persistir();
  render();
});

main.addEventListener("click", (ev) => {
  const t = ev.target;
  const grupo = t.closest("[data-grupo]");
  if (grupo) {
    ui.grupo = grupo.dataset.grupo;
    render();
    return;
  }
  const nota = t.closest("[data-nota]");
  if (nota) {
    ui.notaAtiva = nota.dataset.nota;
    render();
    return;
  }
  if (t.dataset.apagarNota) {
    estado = removerNota(estado, t.dataset.apagarNota);
    ui.notaAtiva = estado.notas[0]?.id || null;
    persistir();
    render();
    return;
  }
  if (t.dataset.apagarMarca) {
    estado = removerMarca(estado, t.dataset.apagarMarca);
    persistir();
    render();
    return;
  }
  if (t.dataset.apagarLembrete) {
    estado = removerLembrete(estado, t.dataset.apagarLembrete);
    persistir();
    render();
    return;
  }
  if (t.dataset.apagarAtividade) {
    estado = removerAtividade(estado, t.dataset.apagarAtividade);
    persistir();
    render();
  }
});

main.addEventListener("change", (ev) => {
  const t = ev.target;
  if (t.dataset.marca) {
    estado = alternarMarca(estado, t.dataset.marca);
    persistir();
    render();
  }
  if (t.dataset.lembrete) {
    estado = alternarLembrete(estado, t.dataset.lembrete);
    persistir();
    render();
  }
  if (t.dataset.atividade) {
    estado = alternarAtividade(estado, t.dataset.atividade);
    persistir();
    render();
  }
});

main.addEventListener("input", (ev) => {
  const t = ev.target;
  const ativa = estado.notas.find((n) => n.id === ui.notaAtiva) || estado.notas[0];
  if (!ativa) return;
  if (t.matches("[data-nota-titulo]")) {
    estado = atualizarNota(estado, ativa.id, { titulo: t.value });
    persistir();
    const cardTitulo = document.querySelector(`[data-nota-card-titulo="${CSS.escape(ativa.id)}"]`);
    if (cardTitulo) cardTitulo.textContent = t.value.trim() || "Sem título";
  }
  if (t.matches("[data-nota-texto]")) {
    estado = atualizarNota(estado, ativa.id, { texto: t.value });
    persistir();
    const cardTexto = document.querySelector(`[data-nota-card-texto="${CSS.escape(ativa.id)}"]`);
    if (cardTexto) cardTexto.textContent = t.value.trim().slice(0, 72) || "Sem texto";
  }
});

document.querySelectorAll("[data-view]").forEach((link) => {
  link.addEventListener("click", () => {
    document.body.classList.remove("menu-open");
    $("#menu-btn").setAttribute("aria-expanded", "false");
  });
});
window.addEventListener("hashchange", sincronizarRota);

$(".skip").addEventListener("click", (ev) => {
  ev.preventDefault();
  main.focus();
});

$("#busca").addEventListener("input", (ev) => aplicarBusca(ev.target.value));

$("#menu-btn").addEventListener("click", () => {
  const open = document.body.classList.toggle("menu-open");
  $("#menu-btn").setAttribute("aria-expanded", String(open));
});

renderSalas();
if (!sincronizarRota()) render();
