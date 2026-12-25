export const COLUNAS = 8;
export const LINHAS = 6;

export const LAGOS = [
  {
    nome: "Primeiro reflexo",
    sol: [0, 3, 0],
    espelhos: [[4, 3, false]],
    lotus: [[2, 3], [4, 1]],
  },
  {
    nome: "Curva das águas",
    sol: [0, 4, 0],
    espelhos: [[2, 4, false], [2, 1, true], [6, 1, true]],
    lotus: [[1, 4], [2, 2], [4, 1], [6, 4]],
  },
  {
    nome: "O lago ao avesso",
    sol: [7, 4, 2],
    espelhos: [[5, 4, true], [5, 1, false], [2, 1, false], [2, 3, true], [6, 3, false]],
    lotus: [[6, 4], [5, 2], [3, 1], [2, 2], [4, 3], [6, 5]],
  },
  {
    nome: "Concerto do sol",
    sol: [0, 2, 0],
    espelhos: [[1, 2, true], [1, 4, false], [4, 4, false], [4, 1, false], [6, 1, true], [6, 5, false]],
    lotus: [[1, 3], [3, 4], [4, 2], [5, 1], [6, 3], [3, 5]],
  },
];

const PASSOS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const chave = (x, y) => y * COLUNAS + x;

export function tracarLuz(lago, orientacoes) {
  const [x0, y0, d0] = lago.sol;
  const [dx, dy] = PASSOS[d0];
  const pontos = [[x0 - dx * 0.5, y0 - dy * 0.5]];
  const espelhos = new Map(lago.espelhos.map(([x, y], i) => [chave(x, y), orientacoes[i]]));
  const visitados = new Set();
  const iluminadas = new Set();
  let [x, y, direcao] = lago.sol;
  while (x >= 0 && x < COLUNAS && y >= 0 && y < LINHAS) {
    const celula = chave(x, y);
    const estado = celula * PASSOS.length + direcao;
    pontos.push([x, y]);
    if (visitados.has(estado)) break;
    visitados.add(estado);
    iluminadas.add(celula);
    if (espelhos.has(celula)) {
      direcao = espelhos.get(celula) ? 3 - direcao : direcao ^ 1;
    }
    const [px, py] = PASSOS[direcao];
    x += px;
    y += py;
  }
  if (x < 0 || x >= COLUNAS || y < 0 || y >= LINHAS) {
    const [px, py] = PASSOS[direcao];
    pontos.push([x - px * 0.5, y - py * 0.5]);
  }
  return { pontos, acesas: lago.lotus.map(([lx, ly]) => iluminadas.has(chave(lx, ly))) };
}
