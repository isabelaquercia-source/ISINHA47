export const TAMANHOS = [5, 7, 9, 11, 13, 15];
export const DIRECOES = {
  cima: [0, -1, 1, 4],
  direita: [1, 0, 2, 8],
  baixo: [0, 1, 4, 1],
  esquerda: [-1, 0, 8, 2],
};

function aleatorio(semente) {
  let estado = semente >>> 0;
  return () => {
    estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0;
    return estado / 2 ** 32;
  };
}

export function criarLabirinto(fase, semente = fase) {
  const lado = TAMANHOS[fase - 1];
  const paredes = Array(lado * lado).fill(15);
  const vistos = new Set([0]);
  const pilha = [0];
  const sortear = aleatorio(semente);
  let estrela = 0;
  let distancia = 0;

  while (pilha.length) {
    const atual = pilha.at(-1);
    const x = atual % lado;
    const y = Math.floor(atual / lado);
    const opcoes = Object.values(DIRECOES).filter(([dx, dy]) => {
      const nx = x + dx;
      const ny = y + dy;
      return nx >= 0 && nx < lado && ny >= 0 && ny < lado && !vistos.has(ny * lado + nx);
    });
    if (!opcoes.length) {
      pilha.pop();
      continue;
    }
    const [dx, dy, saida, entrada] = opcoes[Math.floor(sortear() * opcoes.length)];
    const proxima = (y + dy) * lado + x + dx;
    paredes[atual] &= ~saida;
    paredes[proxima] &= ~entrada;
    vistos.add(proxima);
    pilha.push(proxima);
    if (pilha.length - 1 > distancia) {
      distancia = pilha.length - 1;
      estrela = proxima;
    }
  }

  return { lado, paredes, estrela };
}

export function mover({ lado, paredes }, posicao, direcao) {
  if (!Object.hasOwn(DIRECOES, direcao)) return posicao;
  const [dx, dy, saida] = DIRECOES[direcao];
  return paredes[posicao] & saida ? posicao : posicao + dx + dy * lado;
}

export function chegou(labirinto, posicao) {
  return posicao === labirinto.estrela;
}

export function recuperarProgresso(progresso) {
  const fase = progresso?.fase;
  if (!Number.isInteger(fase) || fase < 1 || fase > TAMANHOS.length) return { fase: 1, posicao: 0 };
  const posicao = progresso.posicao;
  return {
    fase,
    posicao: Number.isInteger(posicao) && posicao >= 0 && posicao < TAMANHOS[fase - 1] ** 2 ? posicao : 0,
  };
}
