"use strict";

const roundLabel = document.querySelector("#round-label");
const progress = document.querySelector("#progress");
const question = document.querySelector("#question");
const stars = document.querySelector("#stars");
const star = document.querySelector("#star-template");
const answers = document.querySelector("#answers");
const feedback = document.querySelector("#feedback");
const next = document.querySelector("#next");

let index = 0;
let correct = false;
progress.max = totalRodadas;

function renderRound() {
  const { quantidade, opcoes } = criarRodada(index);
  correct = false;
  progress.value = index;
  roundLabel.textContent = `Rodada ${index + 1} de ${totalRodadas}`;
  question.textContent = "Quantas estrelas você vê?";
  feedback.textContent = "";
  next.hidden = true;
  stars.replaceChildren(...Array.from({ length: quantidade }, () => star.content.cloneNode(true)));
  answers.replaceChildren();
  for (const option of opcoes) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = option;
    button.addEventListener("click", () => answer(button, option === quantidade));
    answers.append(button);
  }
}

function answer(button, matches) {
  if (correct) return;
  if (!matches) {
    button.classList.add("incorrect");
    feedback.textContent = `${button.textContent} não é a resposta. Conte mais uma vez!`;
    return;
  }
  correct = true;
  button.classList.add("correct");
  progress.value = index + 1;
  feedback.textContent = `Isso! Você contou ${button.textContent} estrelas.`;
  next.textContent = index + 1 === totalRodadas ? "Ver resultado" : "Próxima rodada";
  next.hidden = false;
  next.focus();
  for (const choice of answers.children) choice.disabled = true;
}

next.addEventListener("click", () => {
  index = (index + 1) % (totalRodadas + 1);
  if (index === totalRodadas) {
    roundLabel.textContent = "Jogo completo";
    question.textContent = "Você contou todas as estrelas!";
    answers.replaceChildren();
    feedback.textContent = "Cinco rodadas concluídas. Muito bem!";
    next.textContent = "Jogar de novo";
  } else {
    renderRound();
  }
  question.focus();
});

renderRound();
