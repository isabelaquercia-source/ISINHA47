export function criarSom(botao, chave) {
  let ligado = true;
  let audio, saida;
  try { ligado = localStorage.getItem(chave) !== "off"; } catch {}

  function mostrar() {
    botao.textContent = ligado ? "Som: ligado" : "Som: desligado";
    botao.setAttribute("aria-pressed", String(ligado));
    if (saida) saida.gain.value = Number(ligado);
  }

  botao.addEventListener("click", () => {
    ligado = !ligado;
    try { localStorage.setItem(chave, ligado ? "on" : "off"); } catch {}
    mostrar();
    if (ligado) tocar([440], .1);
  });
  mostrar();

  async function tocar(frequencias, duracao = .17, tipo = "sine") {
    if (!ligado || !window.AudioContext) return;
    try {
      if (!audio) {
        audio = new AudioContext();
        saida = audio.createGain();
        saida.connect(audio.destination);
      }
      if (audio.state !== "running") await audio.resume();
    } catch { return; }
    if (!ligado) return;
    frequencias.forEach((frequencia, i) => {
      const tempo = audio.currentTime + i * .11;
      const nota = audio.createOscillator();
      const envelope = audio.createGain();
      nota.type = tipo;
      nota.frequency.value = frequencia;
      envelope.gain.setValueAtTime(.001, tempo);
      envelope.gain.linearRampToValueAtTime(.13, tempo + .02);
      envelope.gain.exponentialRampToValueAtTime(.001, tempo + duracao);
      nota.connect(envelope).connect(saida);
      nota.start(tempo);
      nota.stop(tempo + duracao);
    });
  }
  return tocar;
}
