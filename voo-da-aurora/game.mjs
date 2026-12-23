import { CARGA, INTEGRIDADE, SETORES, atualizar, limitar, pulso, raioNave, setor } from "./core.mjs";
import { criarArte } from "./art.mjs";

const $ = id => document.getElementById(id);
const canvas = $("space");
const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
const arte = criarArte(canvas, $("portrait"), reduzido);
const recordKey = "isinha-voo-da-aurora-recorde";
const teclas = new Set();
const comandos = new Set(["arrowleft", "arrowright", "arrowup", "arrowdown", "a", "d", "w", "s", " ", "x", "escape"]);
const visual = { modo: "title", tempo: 0, inclinacao: 0, particulas: [], ondas: [], tremor: 0, alegriaAte: 0 };
let s = setor();
let pontosDoSetor = 0;
let recorde = 0;
let alvo = null;
let ponteiro = null;
let avisoAte = 0;
let motor = 0;
let acao = comecar;
let audio;
let som = true;
try { recorde = Number(localStorage.getItem(recordKey)) || 0; } catch { /* Voo também funciona sem armazenamento. */ }
$("record").textContent = recorde;

function destravarSom() {
  if (!som || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume().catch(() => {});
}

function nota(inicio, fim, duracao, volume, atraso = 0, onda = "sine") {
  if (!som || audio?.state !== "running") return;
  const t = audio.currentTime + atraso;
  const osc = audio.createOscillator();
  const ganho = audio.createGain();
  osc.type = onda;
  osc.frequency.setValueAtTime(inicio, t);
  osc.frequency.exponentialRampToValueAtTime(fim, t + duracao);
  ganho.gain.setValueAtTime(.001, t);
  ganho.gain.linearRampToValueAtTime(volume, t + .012);
  ganho.gain.exponentialRampToValueAtTime(.001, t + duracao);
  osc.connect(ganho).connect(audio.destination);
  osc.start(t);
  osc.stop(t + duracao);
}

function acorde() {
  [392, 523, 659, 784].forEach((f, i) => nota(f, f * 1.01, .32, .075, i * .095));
}

function limparControles() {
  teclas.clear();
  alvo = null;
  ponteiro = null;
}

function salvarRecorde() {
  try {
    const salvo = Number(localStorage.getItem(recordKey)) || 0;
    recorde = Math.max(recorde, salvo, s.pontos);
    if (recorde > salvo) localStorage.setItem(recordKey, String(recorde));
  } catch {
    recorde = Math.max(recorde, s.pontos);
  }
}

function painel() {
  const fase = SETORES[s.indice];
  $("health").textContent = "♥".repeat(s.vida) + "♡".repeat(INTEGRIDADE - s.vida);
  $("health").setAttribute("aria-label", s.vida + " de " + INTEGRIDADE + " corações");
  $("sector").textContent = "Setor " + (s.indice + 1) + " de " + SETORES.length;
  $("sector-name").textContent = fase.nome;
  $("waves").max = fase.ondas;
  $("waves").value = s.ondas;
  $("waves").setAttribute("aria-valuetext", s.ondas + " de " + fase.ondas + " ondas");
  $("score").textContent = s.pontos;
  $("charge").textContent = s.carga >= CARGA ? "Pronto" : Math.ceil(CARGA - s.carga) + " s";
  $("pulse").disabled = visual.modo !== "play" || s.carga < CARGA;
  const chefe = s.inimigos.find(e => e.chefe);
  $("boss").hidden = !chefe;
  if (chefe) {
    $("boss-name").textContent = fase.chefe;
    $("boss-life").max = fase.vida;
    $("boss-life").value = chefe.vida;
  }
  $("warning").hidden = visual.tempo > avisoAte || visual.modo !== "play";
}

function tela(modo, tag, titulo, texto, botao, proxima) {
  visual.modo = modo;
  limparControles();
  $("brief").dataset.screen = modo;
  $("brief").hidden = false;
  $("brief-tag").textContent = tag;
  $("brief-title").hidden = false;
  $("brief-title").textContent = titulo;
  $("brief-text").hidden = false;
  $("brief-text").textContent = texto;
  $("record").textContent = recorde;
  $("start").textContent = botao;
  $("pause").disabled = modo !== "paused";
  $("pause").textContent = modo === "paused" ? "Continuar" : "Pausar";
  acao = proxima;
  painel();
  $("start").focus({ preventScroll: true });
}

function continuar() {
  visual.modo = "play";
  $("brief").hidden = true;
  $("hud").hidden = false;
  $("pause").disabled = false;
  $("pause").textContent = "Pausar";
  canvas.focus({ preventScroll: true });
  painel();
}

function comecar(indice = 0, pontos = 0) {
  pontosDoSetor = pontos;
  s = setor(indice, pontos);
  avisoAte = -1;
  visual.particulas = [];
  visual.ondas = [];
  visual.inclinacao = visual.tremor = 0;
  visual.alegriaAte = 0;
  visual.impacto = null;
  limparControles();
  continuar();
  acorde();
}

function pausar() {
  if (visual.modo === "paused") continuar();
  else if (visual.modo === "play") tela("paused", "Diário de bordo", "Voo em pausa", "Sua posição, a pontuação e o pulso ficam guardados até você voltar.", "Voltar ao voo", continuar);
}

function particulas(x, y, cor, total, rapidez) {
  const proporcao = arte.proporcao();
  for (let i = 0; i < total; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = rapidez * (.30 + Math.random() * .70);
    const vida = .25 + Math.random() * .48;
    visual.particulas.push({ x, y, dx: Math.cos(a) * v / proporcao, dy: Math.sin(a) * v, vida, total: vida, cor, raio: .002 + Math.random() * .005 });
  }
}

function onda(x, y, cor, alcance, duracao) {
  visual.ondas.push({ x, y, cor, alcance, vida: duracao, total: duracao });
}

function dispararPulso() {
  if (visual.modo !== "play" || !pulso(s)) return;
  visual.alegriaAte = visual.tempo + 1;
  onda(s.x, s.y, "#dfcdff", 2.25, .68);
  particulas(s.x, s.y, "#c9d7ff", 24, .72);
  visual.tremor = .32;
  nota(145, 450, .48, .11, 0, "triangle");
  painel();
  canvas.focus({ preventScroll: true });
}

function efeitos(eventos) {
  for (const { tipo, x, y, grande, angulo, reparo } of eventos) {
    if (tipo === "tiro") nota(430, 193, .12, .028, 0, "triangle");
    if (tipo === "acerto") particulas(x, y, "#fff0bc", 5, .23);
    if (tipo === "cristal") {
      visual.alegriaAte = visual.tempo + 1;
      particulas(x, y, "#b7f5ff", 12, .23);
      nota(660, 880, .20, .07);
    }
    if (tipo === "escudo" || tipo === "dispersao" || tipo === "bloqueio") {
      visual.alegriaAte = visual.tempo + 1;
      onda(x, y, "#a5f8ff", .33, .52);
      nota(440, 880, .28, .085);
      if (tipo !== "bloqueio") {
        avisoAte = visual.tempo + 1.4;
        $("warning").textContent = tipo === "escudo" ? "Escudo equipado!" : "Tiro triplo por 7 segundos!";
      }
    }
    if (tipo === "explosao") {
      particulas(x, y, "#ffc5df", grande ? 58 : 17, grande ? .79 : .36);
      particulas(x, y, "#fff0ca", grande ? 28 : 7, grande ? .46 : .28);
      onda(x, y, "#ffdbed", grande ? .65 : .22, .48);
      visual.tremor = grande ? .7 : .13;
      nota(118, 41, .28, .11, 0, "triangle");
    }
    if (tipo === "dano") {
      visual.impacto = { angulo, ate: visual.tempo + .65 };
      particulas(x, y, "#ff8cac", 26, .40);
      onda(x, y, "#ff98a6", .25, .40);
      visual.tremor = .72;
      nota(170, 44, .30, .13, 0, "sawtooth");
    }
    if (tipo === "chefe") {
      avisoAte = visual.tempo + 2;
      $("warning").textContent = SETORES[s.indice].chefe + " à vista!" + (reparo ? " +1 coração" : "");
      nota(98, 118, .5, .11, 0, "triangle");
    }
  }
}

function desfecho() {
  salvarRecorde();
  if (s.resultado === "perdeu") {
    tela("over", "Sinal interrompido", "Paola volta à base", "Paola fez " + s.pontos + " pontos. Tente de novo do início deste setor.", "Tentar o setor de novo", () => comecar(s.indice, pontosDoSetor));
  } else if (s.indice + 1 < SETORES.length) {
    acorde();
    tela("clear", "Setor concluído", "Passagem livre!", "Próximo destino: " + SETORES[s.indice + 1].nome + ". A nave decola com a integridade restaurada.", "Ir ao próximo setor", () => comecar(s.indice + 1, s.pontos));
  } else {
    acorde();
    tela("clear", "Expedição concluída", "A galáxia é sua!", "Paola cruzou os três setores com a Aurora e voltou com " + s.pontos + " pontos.", "Nova expedição", comecar);
  }
}

function comando() {
  const tem = (...ids) => ids.some(id => teclas.has(id));
  const altura = canvas.clientHeight || 1;
  const escala = raioNave(canvas.clientWidth, altura) / altura;
  return {
    dx: Number(tem("arrowright", "d")) - Number(tem("arrowleft", "a")),
    dy: Number(tem("arrowdown", "s")) - Number(tem("arrowup", "w")),
    tiro: tem(" ") || Boolean(alvo),
    alvo,
    margem: 1.04 * escala,
    margemInferior: Math.max(.12, 1.5 * escala) + 8 / altura,
  };
}

let anterior;
let proximoPainel = 0;
function quadro(agora) {
  const dt = Math.min((agora - (anterior ?? agora)) / 1000, .033);
  anterior = agora;
  if (visual.modo !== "paused") {
    visual.tempo += dt;
    visual.tremor = Math.max(0, visual.tremor - dt * 1.8);
    visual.particulas = visual.particulas.filter(p => {
      p.vida -= dt;
      p.x += dt * p.dx;
      p.y += dt * p.dy;
      return p.vida > 0;
    });
    visual.ondas = visual.ondas.filter(p => (p.vida -= dt) > 0);
  }
  if (visual.modo === "play") {
    const x = s.x;
    const entrada = comando();
    const passos = Math.max(1, Math.ceil(dt * 100));
    for (let i = 0; i < passos; i++) efeitos(atualizar(s, dt / passos, entrada, arte.proporcao()));
    const giro = dt ? limitar((s.x - x) / dt * .52, -.26, .26) : 0;
    visual.inclinacao += (giro - visual.inclinacao) * Math.min(1, dt * 8);
    motor += dt;
    if (motor > .046 && !reduzido.matches) {
      const vida = .22 + Math.random() * .22;
      visual.particulas.push({ x: s.x, y: s.y + .036, dx: (Math.random() - .5) * .06, dy: .18, vida, total: vida, raio: .0036, cor: "#ccbbff" });
      motor = 0;
    }
    if (s.resultado !== "voando") desfecho();
    else if (visual.tempo >= proximoPainel) {
      painel();
      proximoPainel = visual.tempo + .08;
    }
  }
  arte.desenhar(s, visual);
  requestAnimationFrame(quadro);
}

function direcionar(e) {
  const r = canvas.getBoundingClientRect();
  alvo = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height - (e.pointerType === "touch" ? .095 : 0) };
}

canvas.addEventListener("pointerdown", e => {
  if (visual.modo !== "play" || ponteiro !== null || e.button !== 0) return;
  destravarSom();
  canvas.setPointerCapture(e.pointerId);
  ponteiro = e.pointerId;
  direcionar(e);
});
canvas.addEventListener("pointermove", e => { if (e.pointerId === ponteiro) direcionar(e); });
for (const tipo of ["pointerup", "pointercancel", "lostpointercapture"]) {
  canvas.addEventListener(tipo, e => {
    if (e.pointerId !== ponteiro) return;
    ponteiro = null;
    alvo = null;
  });
}

document.addEventListener("keydown", e => {
  const tecla = e.key.toLowerCase();
  if (!comandos.has(tecla) || e.altKey || e.ctrlKey || e.metaKey) return;
  if (tecla === "escape" && ["play", "paused"].includes(visual.modo)) {
    e.preventDefault();
    if (!e.repeat) pausar();
  } else if (visual.modo === "play") {
    e.preventDefault();
    if (tecla === "x") {
      if (!e.repeat) dispararPulso();
    } else teclas.add(tecla);
  }
});
document.addEventListener("keyup", e => teclas.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => { if (visual.modo === "play") pausar(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && visual.modo === "play") pausar(); });
$("start").addEventListener("click", () => { destravarSom(); acao(); });
$("pulse").addEventListener("pointerdown", e => {
  if (e.pointerType === "touch" && e.button === 0) dispararPulso();
});
$("pulse").addEventListener("click", e => {
  if (e.pointerType !== "touch") dispararPulso();
});
$("pause").addEventListener("click", pausar);
$("sound").addEventListener("click", () => {
  som = !som;
  $("sound").textContent = som ? "Som: ligado" : "Som: desligado";
  $("sound").setAttribute("aria-pressed", String(som));
  destravarSom();
  if (som) nota(523, 659, .17, .08);
});
new ResizeObserver(arte.medir).observe(canvas);
requestAnimationFrame(quadro);
