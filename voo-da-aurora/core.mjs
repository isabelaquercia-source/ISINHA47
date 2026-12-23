export const SETORES = [
  { nome: "Mar de Madrepérola", cor: "#d8c3ff", ceu: "#1d1745", chefe: "Sentinela de opala", ondas: 12, vida: 6 },
  { nome: "Jardim das Nebulosas", cor: "#83e6df", ceu: "#0d3047", chefe: "Guardião do véu", ondas: 15, vida: 8 },
  { nome: "Coroa da Via Láctea", cor: "#ffc8df", ceu: "#331a48", chefe: "Coração da aurora", ondas: 17, vida: 10 },
];

export const CARGA = 8;
export const INTEGRIDADE = 5;
export const limitar = (valor, min, max) => Math.max(min, Math.min(max, valor));
export const raioNave = (largura, altura) => Math.min(Math.min(largura, altura) * .17, 81);

export function projetar({ x, y, z }) {
  const escala = 1 / (1 + Math.max(0, z) * 2.2);
  return { x: .5 + (x - .5) * escala, y: .38 + (y - .38) * escala, escala };
}

export function setor(indice = 0, pontos = 0) {
  return {
    indice, pontos, tempo: 0, vida: INTEGRIDADE, carga: CARGA, invencivel: 0,
    x: .5, y: .76, inimigos: [], tiros: [], perigos: [], cristais: [],
    rochas: [], bonus: [], escudo: false, dispersao: 0,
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

function ataque(e, s, proporcao, mira) {
  const disparo = (angulo, v, cor) => {
    const velocidade = v * .72;
    s.perigos.push({ x: e.px, y: e.py, dx: Math.cos(angulo) * velocidade / proporcao, dy: Math.sin(angulo) * velocidade, cor });
  };
  if (e.chefe && s.indice === 1) {
    e.salva = (e.salva ?? 0) + 1;
    const abertura = e.salva % 2 ? -.23 : .23;
    for (const i of [-2, -1, 0, 1, 2]) disparo(Math.PI / 2 + abertura + i * .32, .31, "#ffbc57");
    return 1.35;
  }
  if (e.chefe && s.indice === 2) {
    e.salva = (e.salva ?? 0) + 1;
    if (e.salva % 2) {
      for (let i = 0; i < 10; i++) disparo(i * Math.PI / 5 + e.salva * .13, .27, "#ff77eb");
    } else {
      for (const delta of [-.12, 0, .12]) disparo(mira + delta, .56, "#ff677a");
    }
    return e.salva % 2 ? .65 : 1.3;
  }
  const desvios = e.chefe ? [-.3, 0, .3] : e.tipo === "batedor" ? [-.16, .16] : [0];
  for (const delta of desvios) disparo(mira + delta, e.tipo === "batedor" ? .38 : .28 + .055 * s.indice, "#ff758f");
  return e.chefe ? 1.1 : 1.8 - s.indice * .16;
}

export function atualizar(s, dt, input, proporcao, sorteio = Math.random) {
  if (s.resultado !== "voando") return [];
  const eventos = [];
  const fase = SETORES[s.indice];
  s.tempo += dt;
  s.carga = Math.min(CARGA, s.carga + dt);
  s.invencivel = Math.max(0, s.invencivel - dt);
  s.dispersao = Math.max(0, s.dispersao - dt);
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
  const margem = input.margem ?? .12;
  const margemX = Math.min(.45, margem / proporcao);
  s.x = limitar(s.x, margemX, 1 - margemX);
  s.y = limitar(s.y, margem, 1 - (input.margemInferior ?? margem));

  if (input.tiro && s.recarga <= 0) {
    s.recarga = .13;
    for (const dx of s.dispersao > 0 ? [-.38, 0, .38] : [0]) {
      s.tiros.push({ x: s.x, y: s.y - .035, dx });
    }
    eventos.push({ tipo: "tiro" });
  }
  if (s.tempo >= s.proximaOnda && s.ondas < fase.ondas) {
    const lado = s.ondas % 2 ? 1 : -1;
    const x = s.ondas === 0 ? .5 : .5 + lado * (.085 + sorteio() * .32);
    const tipo = s.indice > 0 && s.ondas % 4 === 3 ? "pesado" : s.ondas % 3 === 2 ? "batedor" : "sentinela";
    s.inimigos.push({ x, y: .69, z: 1.2, vida: tipo === "pesado" ? 3 : s.indice === 2 ? 2 : 1, tipo, tiro: 1.35 + sorteio() * .9, fase: sorteio() * 6, idade: 0 });
    s.ondas++;
    if (s.indice > 0 && s.ondas % 3 === 0) {
      s.rochas.push({ x: .5 - lado * (.13 + sorteio() * .21), y: -.08, dx: lado * .045, raio: .046 + sorteio() * .018 });
    }
    if (s.ondas === 4 || s.ondas === 9) {
      s.bonus.push({ x: s.ondas === 4 ? .42 : .63, y: .22, tipo: s.ondas === 4 ? "dispersao" : "escudo" });
    }
    s.proximaOnda += Math.max(.68, 1.3 - s.indice * .16 - s.ondas * .022);
  }
  if (s.ondas === fase.ondas && !s.inimigos.length && !s.chefeCriado) {
    s.chefeCriado = true;
    s.inimigos.push({ x: .5, y: .32, z: 1.4, vida: fase.vida, tiro: 2, fase: 0, idade: 0, chefe: true });
    const reparo = s.vida < INTEGRIDADE;
    if (reparo) s.vida++;
    eventos.push({ tipo: "chefe", reparo });
  }

  const dano = (ponto, dx = 0, dy = 1) => {
    if (s.invencivel > 0 || s.vida === 0) return;
    const bloqueado = s.escudo;
    if (bloqueado) s.escudo = false;
    else s.vida--;
    s.invencivel = 2.1;
    const x = (ponto.x - s.x) * proporcao;
    const y = ponto.y - s.y;
    const angulo = Math.hypot(x, y) > .008 ? Math.atan2(y, x) : Math.atan2(-dy, -dx * proporcao);
    eventos.push({ tipo: bloqueado ? "bloqueio" : "dano", x: ponto.x, y: ponto.y, angulo });
  };

  for (const e of s.inimigos) {
    e.idade += dt;
    e.z = e.chefe ? Math.max(0, e.z - dt * .62) : e.z - dt * (e.tipo === "batedor" ? .67 : e.tipo === "pesado" ? .39 : .46 + s.indice * .055);
    const p = projetar(e);
    e.px = p.x + Math.sin(e.idade * (e.chefe ? 1.6 : e.tipo === "batedor" ? 5 : 3) + e.fase)
      * (e.chefe ? .21 : e.tipo === "batedor" ? .09 : .045) * p.escala;
    e.py = p.y + (e.chefe ? Math.sin(e.idade * 2) * .055 : Math.max(0, -e.z) * .8);
    e.raio = (e.chefe ? .104 : e.tipo === "pesado" ? .055 : .038) * p.escala;
    if (e.vida <= 0) continue;
    e.tiro -= dt;
    if (e.tiro <= 0 && p.escala > .55 && e.py < .82) {
      e.tiro = 1.35 * ataque(e, s, proporcao, Math.atan2(s.y - e.py, (s.x - e.px) * proporcao));
    }
  }

  for (const tiro of s.tiros) {
    tiro.x += (tiro.dx ?? 0) * dt / proporcao;
    tiro.y -= dt * 1.48;
    const alvo = s.inimigos.find(e => e.vida > 0 && perto(tiro, { x: e.px, y: e.py }, e.raio + .014, proporcao));
    if (alvo) {
      alvo.vida--;
      tiro.y = -1;
      eventos.push({ tipo: "acerto", x: alvo.px, y: alvo.py });
    }
  }
  s.tiros = s.tiros.filter(tiro => tiro.y > -.06 && tiro.x > -.08 && tiro.x < 1.08);

  for (const e of s.inimigos) {
    if (e.vida <= 0) {
      s.pontos += e.chefe ? 600 : 100;
      if (!e.chefe) s.cristais.push({ x: e.px, y: e.py });
      eventos.push({ tipo: "explosao", x: e.px, y: e.py, grande: e.chefe });
      if (e.chefe) s.resultado = "completo";
    } else if (perto(s, { x: e.px, y: e.py }, e.raio * .75 + .022, proporcao)) {
      dano({ x: e.px, y: e.py });
    }
  }
  s.inimigos = s.inimigos.filter(e => e.vida > 0 && e.py < 1.08);

  for (const p of s.perigos) {
    p.x += p.dx * dt;
    p.y += p.dy * dt;
    if (perto(s, p, .03, proporcao)) {
      dano(p, p.dx, p.dy);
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
  for (const pedra of s.rochas) {
    pedra.x += pedra.dx * dt / proporcao;
    pedra.y += .36 * dt;
    if (perto(s, pedra, pedra.raio + .02, proporcao)) {
      dano(pedra, pedra.dx, .36);
      pedra.y = 2;
    }
  }
  s.rochas = s.rochas.filter(pedra => pedra.y < 1.12);
  for (const item of s.bonus) {
    item.y += .20 * dt;
    if (perto(s, item, .083, proporcao)) {
      if (item.tipo === "escudo") s.escudo = true;
      else s.dispersao = 7;
      eventos.push({ tipo: item.tipo, x: item.x, y: item.y });
      item.y = 2;
    }
  }
  s.bonus = s.bonus.filter(item => item.y < 1.08);
  if (!s.vida && s.resultado === "voando") s.resultado = "perdeu";
  return eventos;
}
