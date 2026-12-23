import { SETORES, raioNave } from "./core.mjs";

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

function paola(g, tempo, expressao, inclinacao) {
  const vento = Math.sin(tempo * 6) * .07 + inclinacao * .25;
  g.save();
  g.rotate(vento);
  path(g, "M-.55.31Q-.77-.08-.52-.40Q-.34-.68 .02-.65Q.54-.67 .59-.20Q.67.10.56.38L.33.27.1.43-.25.36-.51.44Z", "#261d3b");
  path(g, "M-.52-.06Q-.56-.42-.22-.55Q.02-.66.30-.52Q-.14-.58-.35-.19Z", "#624780");
  oval(g, 0, .62, .49, .32, linha(g, .32, 1, "#fff4ff", "#ceacfa", "#8064b4"));
  oval(g, 0, .49, .20, .145, "#ae83ca");
  oval(g, 0, .435, .155, .105, "#ebb9c3");
  oval(g, 0, -.025, .39, .445, linha(g, -.44, .43, "#ffeef0", "#fce2e7", "#efb5bd"));
  path(g, "M-.39-.03Q-.52-.51-.12-.58Q.31-.65.42-.22L.35.01 .27-.15 .19-.07 .12-.26 .02-.12-.04-.22-.15-.075-.22-.205-.38.035Z", "#271e38");
  path(g, "M-.34-.20Q-.23-.52.12-.51Q.30-.49.35-.37Q-.02-.49-.34-.20Z", "#544064");
  for (const lado of [-1, 1]) {
    oval(g, lado * .365, .10, .072, .125, "#b99be1");
    oval(g, lado * .371, .085, .038, .073, "#fff0f9");
    oval(g, lado * .235, .215, .068, .039, "#ef9eb6");
    if (expressao === "susto" || tempo % 3.7 > 3.55) {
      oval(g, lado * .165, .074, .061, .013, "#301c42");
    } else {
      oval(g, lado * .165, .061, .048, .073, "#291c3d");
      oval(g, lado * .165 - .015, .039, .015, .019, "#fffbff");
    }
  }
  if (expressao === "susto") oval(g, 0, .255, .052, .060, "#944864");
  else path(g, expressao === "feliz" ? "M-.113.212Q0 .257.113.212Q.04.400 0 .355Q-.078.343-.113.212Z" : "M-.075.242Q0 .281.075.235Q.005.343-.075.242Z", "#994b69");
  estrela(g, 0, .69, .075, "#fff1a2");
  g.restore();
}

function nave(g, x, y, r, inclinacao, tempo, cor, expressao) {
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
  path(g, "M0-.92Q.57-.91.62-.17Q.68.29.40.56Q0 .76-.40.56Q-.68.29-.62-.17Q-.57-.91 0-.92Z", linha(g, -.92, .63, "#ffffff", "#f6dffb", "#b2a1dd"));
  g.save();
  const vidro = new Path2D("M0-.81Q.49-.78.52-.18Q.53.11.39.28Q0 .45-.39.28Q-.53.11-.52-.18Q-.49-.78 0-.81Z");
  g.clip(vidro);
  oval(g, 0, -.18, .54, .69, linha(g, -.78, .41, "#9ce2ff", "#4b5198", "#281e58"));
  g.save();
  g.translate(0, -.18);
  g.scale(.8, .80);
  paola(g, tempo, expressao, inclinacao);
  g.restore();
  path(g, "M-.53-.29Q-.40-.75-.05-.80Q-.31-.72-.46-.27ZM.28-.70Q.49-.56.54-.22L.49-.22Q.43-.55.28-.70Z", "#def8ff90");
  g.restore();
  g.strokeStyle = "#fff5ff89";
  g.lineWidth = .018;
  g.stroke(vidro);
  estrela(g, 0, .448, .083, cor);
  path(g, "M-.10.54Q0 .58.10.54L.07.58-.07.58Z", "#fff5ff");
  g.restore();
}

function sentinela(g, x, y, r, chefe, tempo, tipo, setor) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  if ((chefe && setor > 0) || tipo === "batedor" || tipo === "pesado") {
    const azul = chefe ? setor === 1 : tipo === "batedor";
    const cor = azul ? "#a9fff2" : "#ffb978";
    brilho(g, 0, 0, 1.8, azul ? "#46e9e38c" : "#ffa58090");
    if (chefe && setor === 2) {
      g.save();
      g.rotate(tempo * .65);
      for (let i = 0; i < 6; i++) {
        path(g, "M0-.32.34-.74.24-1.19 0-1.3-.24-1.19-.34-.74Z", linha(g, -1.3, -.32, "#fff4c5", "#e8869c", "#682850"));
        g.rotate(TAU / 6);
      }
      g.restore();
      oval(g, 0, 0, .49, .49, "#2c193e");
    } else {
      const casco = chefe ? "M-1.22-.71-.56-.44 0-.92.56-.44 1.22-.71 1.03.28.61.49 0 .88-.61.49-1.03.28Z"
        : azul ? "M0-.88.35-.29.94.51.29.37 0 .77-.29.37-.94.51-.35-.29Z"
          : "M-.58-.70H.58L.88-.28V.48L.49.74H-.49L-.88.48V-.28Z";
      path(g, casco, azul ? linha(g, -.8, .7, "#d7fff5", "#47a6b6", "#263d70") : linha(g, -.8, .7, "#ffe2bc", "#a15274", "#472744"));
      path(g, azul ? "M-.8.14-.4-.13-.30.23ZM.8.14.4-.13.30.23Z" : "M-.76-.18H-.42V.43H-.76ZM.76-.18H.42V.43H.76Z", cor);
    }
    oval(g, 0, 0, .30, .26, "#221a38");
    estrela(g, 0, 0, .22, cor);
    g.restore();
    return;
  }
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

function pintarRetrato(g, tempo, expressao) {
  g.setTransform(48, 0, 0, 48, 48, 48);
  oval(g, 0, 0, 1, 1, linha(g, -1, 1, "#ffe0f8", "#8e7be5", "#464695"));
  estrela(g, .72, -.38, .16, "#fff7d0");
  estrela(g, -.72, -.12, .09, "#fff7d0");
  paola(g, tempo, expressao, 0);
}

function rocha(g, x, y, r, tom) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  path(g, "M-.93-.18-.36-.62.31-.56.9-.2.68.39.13.7-.58.47Z", linha(g, -.62, .7, tom, "#63539a", "#282548"));
  path(g, "M-.93-.18-.36-.62.31-.56.9-.2.3.02-.14-.13-.53.06Z", "#e5d7ff55");
  path(g, "M.3.02.9-.2.68.39.13.7Z", "#34214f83");
  path(g, "M-.53.06-.14-.13.3.02.13.7-.12.38Z", "#b3a3dd59");
  g.restore();
}

export function criarArte(canvas, retrato, reduzido) {
  const g = canvas.getContext("2d");
  const retratoCtx = retrato.getContext("2d");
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
    g.fillStyle = linha(g, 0, h, "#0c102f", fase.ceu, "#23165c", "#100b2d");
    g.fillRect(0, 0, w, h);
    brilho(g, w * (.67 - camX * .07), h * .36, Math.max(w, h) * .52, "#7b88f76c");
    brilho(g, w * (.33 - camX * .16), h * .69, Math.max(w, h) * .38, "#d078e668");
    brilho(g, w * (.48 - camX * .09), h * .42, Math.max(w, h) * .30, "#74e7fb42");
    const faixaW = w * 1.34;
    const faixaH = Math.max(h * .86, w * .66);
    g.drawImage(faixa, w * (-.17 - camX * .07), (h - faixaH) * .48 + Math.sin(movimento * .15) * 14 - camY * 17, faixaW, faixaH);

    for (const e of estrelas) {
      const velocidade = [0, 1, 5, 16][e.plano];
      const x = ((e.x - camX * velocidade * .019 + 1) % 1) * w;
      const y = ((e.y + movimento * velocidade * .006 - camY * velocidade * .014 + 1) % 1) * h;
      const r = .35 + e.brilho * e.plano * .62;
      g.globalAlpha = (.24 + (.5 + Math.sin(movimento * (1 + e.brilho) + e.x * 49) * .5) * .58) * (.40 + e.plano * .20);
      if (e.plano === 3 && e.brilho > .87) estrela(g, x, y, r * 3, "#fff9ff");
      else oval(g, x, y, r, r, e.plano === 1 ? "#aabaff" : e.plano === 2 ? "#cbdfff" : "#fffaff");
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
    for (let i = 0; i < 10; i++) {
      const p = (movimento * .052 + i * .29) % 1;
      const lado = i % 2 ? 1 : -1;
      const x = w * (.5 + lado * (.28 + p * .32) - camX * .13 * p);
      const y = h * (.38 + (i % 3 - .4) * (.125 + p * .31) - camY * .18 * p);
      g.globalAlpha = Math.sin(p * Math.PI / 2) * .66;
      rocha(g, x, y, escala * (.02 + p ** 2 * .15), i % 2 ? "#9a9bd8" : "#d89bde");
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
      const compacto = w < 610;
      const x = w * (compacto ? .51 : .34);
      const y = h * (compacto ? .47 : .63) + Math.sin(movimento * 1.75) * 6;
      nave(g, x, y, escala * (compacto ? .37 : .33), .23, movimento, "#fff3c4", "feliz");
      if (!compacto) sentinela(g, w * .77, h * .52, escala * .16, true, movimento);
    } else {
      for (const e of s.inimigos) sentinela(g, e.px * w, e.py * h, e.raio * h, e.chefe, movimento, e.tipo, s.indice);
      for (const pedra of s.rochas) {
        brilho(g, pedra.x * w, pedra.y * h, pedra.raio * h * 1.45, "#ffca755b");
        rocha(g, pedra.x * w, pedra.y * h, pedra.raio * h, "#eeb285");
      }
      for (const item of s.bonus) {
        const x = item.x * w, y = item.y * h;
        const cor = item.tipo === "escudo" ? "#96faff" : "#f5d3ff";
        oval(g, x, y, 13, 13, cor);
        oval(g, x, y, 11, 11, "#202244");
        if (item.tipo === "escudo") {
          g.save();
          g.translate(x, y);
          path(g, "M-6-4 0-7 6-4 4 3 0 7-4 3Z", cor);
          g.restore();
        } else {
          for (const i of [-1, 0, 1]) oval(g, x + i * 4, y + Math.abs(i) * 3, 1.4, 4, cor);
        }
      }
      for (const c of s.cristais) {
        brilho(g, c.x * w, c.y * h, 19, "#8ef3ffb5");
        estrela(g, c.x * w, c.y * h, 9 + Math.sin(movimento * 7) * 2, "#c8fbff");
      }
      for (const p of s.perigos) {
        brilho(g, p.x * w, p.y * h, 15, "#ff4974ad");
        oval(g, p.x * w, p.y * h, 6, 6, "#311029");
        oval(g, p.x * w, p.y * h, 4.4, 4.4, p.cor);
        oval(g, p.x * w, p.y * h, 1.9, 1.9, "#fff3ed");
      }
      for (const a of s.tiros) {
        oval(g, a.x * w, a.y * h, 4, 10, "#143b56");
        oval(g, a.x * w, a.y * h, 2, 8, "#9af5ff");
      }
      const expressao = !s.vida || s.invencivel > .75 ? "susto" : s.resultado === "completo" || visual.alegriaAte > t ? "feliz" : "normal";
      pintarRetrato(retratoCtx, movimento, expressao);
      if (s.vida) {
        if (s.invencivel && !reduzido.matches) g.globalAlpha = .84 + Math.sin(t * 27) * .15;
        const raio = raioNave(w, h);
        nave(g, s.x * w, s.y * h, raio, visual.inclinacao, movimento, fase.cor, expressao);
        g.globalAlpha = 1;
        if (s.escudo) {
          g.beginPath();
          g.arc(s.x * w, s.y * h, raio * 1.07, 0, TAU);
          g.lineWidth = 2;
          g.strokeStyle = "#94f8ffbc";
          g.stroke();
        }
        if (visual.impacto?.ate > t) {
          g.save();
          g.translate(s.x * w, s.y * h);
          g.rotate(visual.impacto.angulo);
          g.globalAlpha = (visual.impacto.ate - t) / .65;
          g.scale(raio, raio);
          const indicador = new Path2D("M.92 0 1.24-.22 1.18 0 1.24.22Z");
          g.fillStyle = "#ff90ac";
          g.strokeStyle = "#311029";
          g.lineWidth = .06;
          g.stroke(indicador);
          g.fill(indicador);
          g.restore();
        }
      }
    }
    g.restore();
    for (let i = 0; i < 7; i++) {
      const p = (movimento * (.41 + i * .017) + i * .225) % 1;
      const lado = i % 2 ? 1 : -1;
      const x = w * (.5 + lado * (.13 + i % 3 * .09 + p ** 2 * .33) - camX * .25 * p);
      const y = h * (.31 + p ** 2 * .82 - camY * .26 * p);
      g.globalAlpha = Math.sin(p * Math.PI) * .40;
      rocha(g, x, y, escala * (.01 + p ** 2 * .21), "#d9a7ee");
    }
    g.globalAlpha = 1;
  }
  medir();
  return { medir, desenhar, proporcao: () => w / h };
}
