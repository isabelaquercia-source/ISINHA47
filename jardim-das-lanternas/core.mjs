export const CANTEIROS = [
  { nome: "Pátio do orvalho", lado: 3, sementes: [0, 4, 8] },
  { nome: "Viveiro de âmbar", lado: 4, sementes: [1, 4, 10, 15] },
  { nome: "Jardim da aurora", lado: 5, sementes: [0, 3, 7, 11, 14, 18, 22] },
];

export function vizinhas(lado, indice) {
  const coluna = indice % lado;
  return [
    indice,
    ...(coluna > 0 ? [indice - 1] : []),
    ...(coluna < lado - 1 ? [indice + 1] : []),
    ...(indice >= lado ? [indice - lado] : []),
    ...(indice < lado * (lado - 1) ? [indice + lado] : []),
  ];
}

export function alternar(luzes, lado, indice) {
  const afetadas = new Set(vizinhas(lado, indice));
  return luzes.map((acesa, i) => afetadas.has(i) ? !acesa : acesa);
}

export function iniciar({ lado, sementes }) {
  return sementes.reduce((luzes, i) => alternar(luzes, lado, i), Array(lado ** 2).fill(true));
}
