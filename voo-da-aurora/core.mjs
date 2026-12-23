export const SETORES = [
  { nome: "Mar de Madrepérola", cor: "#d8c3ff", ceu: "#1d1745", chefe: "Sentinela de opala", ondas: 12, vida: 9 },
  { nome: "Jardim das Nebulosas", cor: "#83e6df", ceu: "#0d3047", chefe: "Guardião do véu", ondas: 15, vida: 13 },
  { nome: "Coroa da Via Láctea", cor: "#ffc8df", ceu: "#331a48", chefe: "Coração da aurora", ondas: 17, vida: 16 },
];

export const CARGA = 8;
export const limitar = (valor, min, max) => Math.max(min, Math.min(max, valor));

export function projetar({ x, y, z }) {
  const escala = 1 / (1 + Math.max(0, z) * 2.2);
  return { x: .5 + (x - .5) * escala, y: .38 + (y - .38) * escala, escala };
}

export function setor(indice = 0, pontos = 0) {
  return {
    indice, pontos, tempo: 0, vida: 3, carga: CARGA, invencivel: 0,
    x: .5, y: .76, inimigos: [], tiros: [], perigos: [], cristais: [],
    proximaOnda: .75, ondas: 0, chefeCriado: false, recarga: 0, resultado: "voando",
  };
}

export function pulso(s) {
  if (s.carga < CARGA || s.resultado !== "voando") return false;
  s.carga = 0;
  s.pontos += s.perigos.length * 10;
  s.perigos = [];
  for (const alvo of s.inimigos) alvo.vida -= alvo.chefe ? 3 : 2;
  return true;
}

function perto(a, b, raio, proporcao) {
  return Math.hypot((a.x - b.x) * proporcao, a.y - b.y) < raio;
}

export function atualizar(s, dt, input, proporcao, sorteio = Math.random) {
  if (s.resultado !== "voando") return [];
  const eventos = [];
  const fase = SETORES[s.indice];
  s.tempo += dt;
  s.carga = Math.min(CARGA, s.carga + dt);
  s.invencivel = Math.max(0, s.invencivel - dt);
  s.recarga -= dt;
  const comprimento = Math.hypot(input.dx, input.dy) || 1;
  if (input.alvo) {
    const suavidade = 1 - Math.exp(-12 * dt);
    s.x += (input.alvo.x - s.x) * suavidade;
    s.y += (input.alvo.y - s.y) * suavidade;
  } else {
    s.x += input.dx * .70 * dt / comprimento / proporcao;
    s.y += input.dy * .70 * dt / comprimento;
  }
  s.x = limitar(s.x, .045, .955);
  s.y = limitar(s.y, .12, .92);

  if (input.tiro && s.recarga <= 0) {
    s.recarga = .13;
    s.tiros.push({ x: s.x, y: s.y - .035 });
    eventos.push({ tipo: "tiro" });
  }
  if (s.tempo >= s.proximaOnda && s.ondas < fase.ondas) {
    const lado = s.ondas % 2 ? 1 : -1;
    const x = s.ondas === 0 ? .5 : .5 + lado * (.085 + sorteio() * .32);
    s.inimigos.push({ x, y: .69, z: 1.2, vida: s.indice === 2 ? 2 : 1, tiro: 1.35 + sorteio() * .9, fase: sorteio() * 6, idade: 0 });
    s.ondas++;
    s.proximaOnda += Math.max(.68, 1.3 - s.indice * .16 - s.ondas * .022);
  }
  if (s.ondas === fase.ondas && !s.inimigos.length && !s.chefeCriado) {
    s.chefeCriado = true;
    s.inimigos.push({ x: .5, y: .32, z: 1.4, vida: fase.vida, tiro: 2, fase: 0, idade: 0, chefe: true });
    eventos.push({ tipo: "chefe" });
  }

  const dano = ponto => {
    if (s.invencivel > 0 || s.vida === 0) return;
    s.vida--;
    s.invencivel = 1.4;
    eventos.push({ tipo: "dano", x: ponto.x, y: ponto.y });
  };

  for (const e of s.inimigos) {
    e.idade += dt;
    e.z = e.chefe ? Math.max(0, e.z - dt * .62) : e.z - dt * (.46 + s.indice * .055);
    const p = projetar(e);
    e.px = p.x + Math.sin(e.idade * (e.chefe ? 1.6 : 3) + e.fase) * (e.chefe ? .28 * p.escala : .045 * p.escala);
    e.py = p.y + (e.chefe ? Math.sin(e.idade * 2) * .055 : Math.max(0, -e.z) * .8);
    e.raio = (e.chefe ? .104 : .038) * p.escala;
    if (e.vida <= 0) continue;
    e.tiro -= dt;
    if (e.tiro <= 0 && p.escala > .55 && e.py < .82) {
      e.tiro = e.chefe ? 1.10 - s.indice * .15 : 1.8 - s.indice * .16;
      const angulo = Math.atan2(s.y - e.py, (s.x - e.px) * proporcao);
      for (const delta of e.chefe ? [-.30, 0, .30] : [0]) {
        const v = .28 + .055 * s.indice;
        s.perigos.push({ x: e.px, y: e.py, dx: Math.cos(angulo + delta) * v / proporcao, dy: Math.sin(angulo + delta) * v });
      }
    }
  }

  for (const tiro of s.tiros) {
    tiro.y -= dt * 1.48;
    const alvo = s.inimigos.find(e => e.vida > 0 && perto(tiro, { x: e.px, y: e.py }, e.raio + .014, proporcao));
    if (alvo) {
      alvo.vida--;
      tiro.y = -1;
      eventos.push({ tipo: "acerto", x: alvo.px, y: alvo.py });
    }
  }
  s.tiros = s.tiros.filter(tiro => tiro.y > -.06);

  for (const e of s.inimigos) {
    if (e.vida <= 0) {
      s.pontos += e.chefe ? 600 : 100;
      if (!e.chefe) s.cristais.push({ x: e.px, y: e.py });
      eventos.push({ tipo: "explosao", x: e.px, y: e.py, grande: e.chefe });
      if (e.chefe) s.resultado = "completo";
    } else if (perto(s, { x: e.px, y: e.py }, e.raio * .75 + .022, proporcao)) {
      dano(s);
    }
  }
  s.inimigos = s.inimigos.filter(e => e.vida > 0 && e.py < 1.08);

  for (const p of s.perigos) {
    p.x += p.dx * dt;
    p.y += p.dy * dt;
    if (perto(s, p, .041, proporcao)) {
      dano(p);
      p.y = 2;
    }
  }
  s.perigos = s.perigos.filter(p => p.x > -.08 && p.x < 1.08 && p.y > -.08 && p.y < 1.08);
  for (const c of s.cristais) {
    c.y += dt * .20;
    if (perto(s, c, .073, proporcao)) {
      s.pontos += 75;
      s.carga = Math.min(CARGA, s.carga + 2);
      eventos.push({ tipo: "cristal", x: c.x, y: c.y });
      c.y = 2;
    }
  }
  s.cristais = s.cristais.filter(c => c.y < 1.08);
  if (!s.vida && s.resultado === "voando") s.resultado = "perdeu";
  return eventos;
}
