import { SETORES } from "./core.mjs";

const TAU = Math.PI * 2;
const path = (g, desenho, cor) => {
  g.fillStyle = cor;
  g.fill(new Path2D(desenho));
};
const oval = (g, x, y, rx, ry, cor) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  g.fillStyle = cor;
  g.fill();
};
function brilho(g, x, y, raio, cor) {
  const grad = g.createRadialGradient(x, y, 0, x, y, raio);
  grad.addColorStop(0, cor);
  grad.addColorStop(1, "transparent");
  oval(g, x, y, raio, raio, grad);
}
function linha(g, y, fim, ...cores) {
  const grad = g.createLinearGradient(0, y, 0, fim);
  cores.forEach((cor, i) => grad.addColorStop(i / (cores.length - 1), cor));
  return grad;
}
function estrela(g, x, y, r, cor) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  path(g, "M0-1 0.21-0.22 1 0 .21 .22 0 1-.21 .22-1 0-.21-.22Z", cor);
  g.restore();
}

function galaxia() {
  const mapa = document.createElement("canvas");
  mapa.width = 1440;
  mapa.height = 1000;
  const g = mapa.getContext("2d");
  let semente = 17;
  const rng = () => ((semente = Math.imul(1664525, semente) + 1013904223 | 0) >>> 0) / 4294967296;
  g.translate(750, 474);
  g.rotate(-.40);
  g.scale(1, .20);
  const grad = g.createRadialGradient(0, 0, 26, 0, 0, 900);
  grad.addColorStop(0, "#fff8f6b5");
  grad.addColorStop(.36, "#e7e6ff8c");
  grad.addColorStop(.72, "#a4b9fb38");
  grad.addColorStop(1, "#a6aaff00");
  oval(g, 0, 0, 900, 900, grad);
  for (let i = 0; i < 145; i++) {
    const x = (rng() - .5) * 1620;
    const faixa = Math.sin(x / 180) * 100;
    const y = faixa + (rng() - .5) * 1020;
    brilho(g, x, y, 45 + rng() * 128, i % 4 === 0 ? "#4942705d" : "#ececff36");
  }
  g.resetTransform();
  g.translate(750, 474);
  g.rotate(-.40);
  for (let i = 0; i < 3450; i++) {
    const x = (rng() - .5) * 1670;
    const y = (rng() + rng() + rng() - 1.5) * (70 + Math.abs(x) / 16) + Math.sin(x / 200) * 20;
    g.globalAlpha = .12 + rng() * .48;
    const raio = .25 + rng() ** 3 * 1.5;
    oval(g, x, y, raio, raio, i % 9 ? "#fffffc" : "#b7d7ff");
  }
  return mapa;
}

function planeta(g, x, y, r, fase) {
  g.save();
  g.translate(x, y);
  g.rotate(-.38);
  g.scale(r, r);
  brilho(g, 0, 0, 1.4, "#abbbff58");
  g.strokeStyle = "#f3d8fa55";
  g.lineWidth = .025;
  g.beginPath();
  g.ellipse(0, 0, 1.65, .42, 0, 0, TAU);
  g.stroke();
  const grad = g.createRadialGradient(-.47, -.46, .02, -.15, -.16, 1.18);
  grad.addColorStop(0, "#ffedfb");
  grad.addColorStop(.40, fase.cor);
  grad.addColorStop(.75, fase.ceu);
  grad.addColorStop(1, "#14122f");
  oval(g, 0, 0, 1, 1, grad);
  g.save();
  g.clip();
  g.globalAlpha = .25;
  path(g, "M-1.2-.16Q-.34.24 1.1-.03L1.1.18Q-.1.46-1.2.03ZM-1.2.51Q.0.66 1.2.40v.21Q.2.9-1.2.64Z", "#ffdef6");
  g.restore();
  g.strokeStyle = "#f7e4ffa5";
  g.lineWidth = .04;
  g.beginPath();
  g.ellipse(0, 0, 1.65, .42, 0, 0, Math.PI);
  g.stroke();
  g.restore();
}

function nave(g, x, y, r, inclinacao, tempo, cor) {
  g.save();
  g.translate(x, y);
  g.rotate(inclinacao);
  g.scale(r, r);
  brilho(g, 0, .22, 1.68, "#b49bff68");
  for (const lado of [-1, 1]) {
    g.save();
    g.scale(lado, 1);
    path(g, "M.42.25Q.60.69 .54 " + (1.22 + Math.sin(tempo * 33 + lado) * .15) + "Q.29.75 .30.32Z", linha(g, .27, 1.32, "#fffbff", "#b7c7ffbc", "#ae8dff00"));
    path(g, "M.16-.27Q.70-.30 1 .22L.96.41Q.72.40.42.57L.19.46Z", linha(g, -.3, .57, "#fff3fa", "#dbbbed", "#765893"));
    path(g, "M.42.32Q.68.15.95.25L.96.40Q.73.40.54.50Z", "#9d78bd");
    oval(g, .44, .38, .12, .08, "#fff2ff");
    oval(g, .81, .23, .052, .034, "#fbe7ad");
    g.restore();
  }
  path(g, "M0-.80Q.37-.64.48-.06Q.54.25.37.54Q0 .73-.37.54Q-.54.25-.48-.06Q-.37-.64 0-.80Z", linha(g, -.8, .6, "#ffffff", "#f6dffb", "#b2a1dd"));
  g.save();
  const vidro = new Path2D("M0-.63Q.28-.53.36-.12Q.37.17.23.24Q0 .36-.23.24Q-.37.17-.36-.12Q-.28-.53 0-.63Z");
  g.clip(vidro);
  oval(g, 0, -.15, .39, .55, linha(g, -.65, .3, "#6485ac", "#251e48"));
  oval(g, -.02, .16, .28, .13, "#f7efff");
  oval(g, -.02, -.19, .237, .25, "#221a37");
  oval(g, .004, -.17, .157, .16, "#fae3e3");
  path(g, "M-.18-.24Q-.17-.47.08-.40Q.20-.37.20-.21L.11-.24 .11-.20 .02-.24-.02-.21-.09-.25-.16-.20Z", "#261d36");
  path(g, "M-.15-.27Q-.1-.4.06-.38L.10-.34Q-.05-.36-.15-.27Z", "#635371");
  oval(g, -.049, -.165, .018, .025, "#2c213c");
  oval(g, .069, -.163, .018, .025, "#2c213c");
  oval(g, .104, -.128, .026, .013, "#eaa7be");
  oval(g, -.085, -.128, .026, .013, "#eaa7be");
  path(g, "M.004-.115Q.026-.099.047-.116Q.027-.080.004-.115Z", "#96566f");
  path(g, "M-.4-.24Q-.24-.65.0-.64Q-.10-.54-.31-.21ZM.2-.57Q.37-.44.4-.27L.37-.27Q.31-.43.2-.57Z", "#def8ff6b");
  g.restore();
  g.strokeStyle = "#fff5ff89";
  g.lineWidth = .018;
  g.stroke(vidro);
  estrela(g, 0, .448, .083, cor);
  path(g, "M-.10.54Q0 .58.10.54L.07.58-.07.58Z", "#fff5ff");
  g.restore();
}

function sentinela(g, x, y, r, chefe, tempo) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  brilho(g, 0, 0, 1.8, chefe ? "#ff95ae8f" : "#9862ef7c");
  for (const lado of [-1, 1]) {
    g.save();
    g.scale(lado, 1);
    g.rotate(Math.sin(tempo * 8) * .12);
    path(g, "M.22-.45Q.60-.88 1.14-.60L.94-.10.76-.16.61.30.32.36Z", linha(g, -.9, .4, "#f9a9c8", "#925a94", "#50366e"));
    path(g, "M.47-.39Q.7-.68.98-.57L.63-.26Z", "#ffe0f0");
    g.restore();
  }
  path(g, "M0-.85.55-.30.47.35 0 .67-.47.35-.55-.30Z", linha(g, -.85, .65, "#fff2fc", "#d096da", "#754b91"));
  oval(g, 0, -.07, .32, .26, "#352041");
  oval(g, 0, -.07, .15, .13, "#ff9ab5");
  estrela(g, 0, -.07, .16, "#ffe9f3");
  if (chefe) {
    estrela(g, 0, -.96, .18, "#ffdfbd");
    estrela(g, -.62, .46, .15, "#ffacc8");
    estrela(g, .62, .46, .15, "#ffacc8");
  }
  g.restore();
}

export function criarArte(canvas, reduzido) {
  const g = canvas.getContext("2d");
  const faixa = galaxia();
  const estrelas = Array.from({ length: 260 }, (_, i) => ({
    x: (i * .61803398875) % 1, y: (i * .41421356237) % 1,
    plano: 1 + i % 3, brilho: (i * .728) % 1,
  }));
  let w, h, escala, densidade;

  function medir() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    escala = Math.min(w, h);
    densidade = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * densidade);
    canvas.height = Math.round(h * densidade);
  }
  function desenhar(s, visual) {
    const fase = SETORES[s.indice];
    const t = visual.tempo;
    const movimento = reduzido.matches ? 0 : t;
    const camX = reduzido.matches ? 0 : (s.x - .5);
    const camY = reduzido.matches ? 0 : (s.y - .5);
    const { modo, particulas, ondas, tremor } = visual;
    g.setTransform(densidade, 0, 0, densidade, 0, 0);
    g.fillStyle = linha(g, 0, h, "#08091f", fase.ceu, "#171232");
    g.fillRect(0, 0, w, h);
    brilho(g, w * (.67 - camX * .07), h * .36, Math.max(w, h) * .52, "#b5aef846");
    brilho(g, w * (.33 - camX * .16), h * .69, Math.max(w, h) * .38, "#e399d343");
    const faixaW = w * 1.34;
    const faixaH = Math.max(h * .86, w * .66);
    g.drawImage(faixa, w * (-.17 - camX * .07), (h - faixaH) * .48 + Math.sin(movimento * .15) * 14 - camY * 17, faixaW, faixaH);

    for (const e of estrelas) {
      const velocidade = e.plano ** 2;
      const x = ((e.x - camX * velocidade * .027 + 1) % 1) * w;
      const y = ((e.y + movimento * velocidade * .006 - camY * velocidade * .018 + 1) % 1) * h;
      const r = .35 + e.brilho * e.plano * .62;
      g.globalAlpha = .28 + (.5 + Math.sin(movimento * (1 + e.brilho) + e.x * 49) * .5) * .55;
      if (e.plano === 3 && e.brilho > .87) estrela(g, x, y, r * 3, "#fff9ff");
      else oval(g, x, y, r, r, e.plano === 1 ? "#dedaff" : "#fffaff");
    }
    g.globalAlpha = 1;
    const centro = w < 570 ? .76 : .83;
    planeta(g, w * (centro - camX * .13) + Math.sin(movimento * .20) * 12,
      h * (.28 - camY * .14) + Math.sin(movimento * .17) * 16, escala * .137, fase);
    for (let i = 0; i < 11; i++) {
      const p = (movimento * (.08 + i * .002) + i * .348) % 1;
      const lado = i % 2 ? 1 : -1;
      const x = w * (.5 + lado * (.13 + p * .58) - camX * .21 * p);
      const y = h * (.37 + .56 * p - camY * .2 * p);
      g.globalAlpha = p * .49;
      estrela(g, x, y, escala * p * (.008 + i % 3 * .003), fase.cor);
    }
    g.globalAlpha = 1;

    g.save();
    if (!reduzido.matches && tremor > 0) g.translate(Math.sin(t * 134) * tremor * 12, Math.cos(t * 109) * tremor * 9);
    for (const a of particulas) {
      g.globalAlpha = Math.max(0, a.vida / a.total);
      oval(g, a.x * w, a.y * h, a.raio * escala, a.raio * escala, a.cor);
    }
    g.globalAlpha = 1;
    for (const a of ondas) {
      g.globalAlpha = Math.max(0, a.vida / a.total);
      g.strokeStyle = a.cor;
      g.lineWidth = 2 + a.vida * 4;
      g.beginPath();
      g.arc(a.x * w, a.y * h, (.05 + (1 - a.vida / a.total) * a.alcance) * escala, 0, TAU);
      g.stroke();
    }
    g.globalAlpha = 1;

    if (modo === "title") {
      const compacto = w < 570;
      const x = w * (compacto ? .66 : .76);
      const y = h * (compacto ? .27 : .53) + Math.sin(movimento * 1.75) * 7;
      nave(g, x, y, escala * (compacto ? .22 : .255), .27, movimento, "#fff3c4");
    } else {
      for (const e of s.inimigos) sentinela(g, e.px * w, e.py * h, e.raio * h, e.chefe, movimento);
      for (const c of s.cristais) {
        brilho(g, c.x * w, c.y * h, 19, "#8ef3ffb5");
        estrela(g, c.x * w, c.y * h, 9 + Math.sin(movimento * 7) * 2, "#c8fbff");
      }
      for (const p of s.perigos) {
        brilho(g, p.x * w, p.y * h, 11, "#ff7aabce");
        oval(g, p.x * w, p.y * h, 3, 4, "#ffb3c8");
      }
      for (const a of s.tiros) {
        brilho(g, a.x * w, a.y * h, 10, "#98d5ffc4");
        oval(g, a.x * w, a.y * h, 2, 8, "#f1f8ff");
      }
      if (s.vida) {
        if (s.invencivel) g.globalAlpha = reduzido.matches ? .72 : .55 + Math.sin(t * 27) * .32;
        nave(g, s.x * w, s.y * h, escala * .063, visual.inclinacao, movimento, fase.cor);
      }
    }
    g.restore();
  }
  medir();
  return { medir, desenhar, proporcao: () => w / h };
}
