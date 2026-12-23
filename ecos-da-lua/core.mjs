export const RODADAS = 5;

export function ampliar(sequencia, total, sorteio = Math.random) {
  return [...sequencia, Math.floor(sorteio() * total)];
}

export function responder(sequencia, etapa, nota) {
  if (sequencia[etapa] !== nota) return "erro";
  if (etapa + 1 < sequencia.length) return "continua";
  return sequencia.length === RODADAS + 1 ? "vitoria" : "proxima";
}
