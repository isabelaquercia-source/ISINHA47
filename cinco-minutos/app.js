(() => {
  "use strict";

  const BPM = 77;
  const BEATS_PER_CHORD = 4;
  const RIFF = window.CINCO_RIFF;

  const CHORDS = {
    Am: { name: "Am", freqs: [329.63, 261.63, 220, 164.81, 110, null] },
    F: { name: "F", freqs: [329.63, 261.63, 220, 174.61, null, null] },
    C: { name: "C", freqs: [329.63, 261.63, 196, 164.81, 130.81, null] },
  };

  const PARTS = [
    { id: "intro", name: "Intro", chords: ["Am", "F"], loops: 2 },
    { id: "verso", name: "Verso", chords: ["Am", "F"], loops: 2 },
    { id: "pre", name: "Pré-refrão", chords: ["C", "F"], loops: 2 },
    { id: "refrao", name: "Refrão", chords: ["Am", "F"], loops: 2 },
    { id: "final", name: "Final", chords: ["Am"], loops: 2 },
  ];

  const app = document.getElementById("app");

  const state = {
    view: "home", // home | play | done
    mode: "passada", // passada | riff
    partIndex: 0,
    sequence: [],
    step: 0,
    beat: 0,
    timer: null,
    audio: null,
    // riff playback
    riffEvents: [],
    riffBeat: 0,
    riffCursor: 0,
    riffRaf: null,
    riffStartMs: 0,
  };

  function buildPassadaSequence(fromPart) {
    const start = typeof fromPart === "number" ? fromPart : 0;
    const seq = [];
    PARTS.slice(start).forEach((part, offset) => {
      for (let i = 0; i < part.loops; i++) {
        part.chords.forEach((chord) => {
          seq.push({
            section: part.name,
            chord,
            partIndex: start + offset,
          });
        });
      }
    });
    return seq;
  }

  function ensureAudio() {
    if (!state.audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) state.audio = new AC();
    }
    if (state.audio && state.audio.state === "suspended") {
      state.audio.resume().catch(() => {});
    }
    return state.audio;
  }

  function tone(freq, t0, dur, gain) {
    const ac = ensureAudio();
    if (!ac || !freq) return;
    const o1 = ac.createOscillator();
    const o2 = ac.createOscillator();
    const f = ac.createBiquadFilter();
    const g = ac.createGain();
    o1.type = "triangle";
    o2.type = "sine";
    o1.frequency.setValueAtTime(freq, t0);
    o2.frequency.setValueAtTime(freq * 2, t0);
    f.type = "lowpass";
    f.frequency.setValueAtTime(2800, t0);
    f.frequency.exponentialRampToValueAtTime(550, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o1.connect(f);
    o2.connect(f);
    f.connect(g);
    g.connect(ac.destination);
    o1.start(t0);
    o2.start(t0);
    o1.stop(t0 + dur + 0.02);
    o2.stop(t0 + dur + 0.02);
  }

  function pluck(hz, gain = 0.12, dur = 0.55) {
    const ac = ensureAudio();
    if (!ac || !hz) return;
    tone(hz, ac.currentTime, dur, gain);
  }

  function click(soft) {
    const ac = ensureAudio();
    if (!ac) return;
    const t0 = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(soft ? 880 : 1320, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(soft ? 0.03 : 0.05, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t0);
    o.stop(t0 + 0.06);
  }

  function strum(key) {
    const ac = ensureAudio();
    const ch = CHORDS[key];
    if (!ac || !ch) return;
    const now = ac.currentTime;
    const order = [5, 4, 3, 2, 1, 0];
    let step = 0;
    order.forEach((s) => {
      if (!ch.freqs[s]) return;
      tone(ch.freqs[s], now + step * 0.014, 1.05, 0.11);
      step += 1;
    });
  }

  function stopTimer() {
    if (state.timer) {
      clearInterval(state.timer);
      state.timer = null;
    }
    if (state.riffRaf) {
      cancelAnimationFrame(state.riffRaf);
      state.riffRaf = null;
    }
  }

  function currentStep() {
    return state.sequence[state.step] || null;
  }

  function nextStep() {
    return state.sequence[state.step + 1] || null;
  }

  function progressPct() {
    if (state.mode === "riff") {
      const total = RIFF.TOTAL_BEATS * RIFF.LOOPS;
      return Math.min(100, (state.riffBeat / total) * 100);
    }
    if (!state.sequence.length) return 0;
    const totalBeats = state.sequence.length * BEATS_PER_CHORD;
    const done = state.step * BEATS_PER_CHORD + state.beat;
    return Math.min(100, (done / totalBeats) * 100);
  }

  function renderBeats(activeBeat) {
    return Array.from({ length: BEATS_PER_CHORD }, (_, i) => {
      const on = i < activeBeat ? " on" : "";
      return `<span class="beat${on}" aria-hidden="true"></span>`;
    }).join("");
  }

  function stageMarkup(nowChord, nextChord, pulse) {
    const next = nextChord
      ? `<div class="chord-block next">
           <span class="chord-kicker">Próximo</span>
           <p class="chord-name">${nextChord}</p>
         </div>`
      : `<div class="chord-block next">
           <span class="chord-kicker">Próximo</span>
           <p class="chord-name" style="font-size:1.4rem">—</p>
         </div>`;

    return `<div class="stage${pulse ? " pulse" : ""}" id="chordStage">
      <div class="chord-block">
        <span class="chord-kicker">Agora</span>
        <p class="chord-name">${nowChord}</p>
      </div>
      ${next}
    </div>`;
  }

  function tabPreviewMarkup(activeBar) {
    const block = RIFF.BLOCKS[activeBar] || RIFF.BLOCKS[0];
    return `<pre class="tab" aria-label="Tablatura Verse Riff">${block
      .map((line) => line.replace(/</g, "&lt;"))
      .join("\n")}</pre>`;
  }

  function renderHome() {
    const part = PARTS[state.partIndex];
    const now = part.chords[0];
    const next = part.chords[1] || null;
    const cta = state.mode === "riff" ? "Fazer o riff" : "Fazer a passada";

    if (state.mode === "riff") {
      app.innerHTML = `
        <p class="meta">Rhiannon · Drop D · ${RIFF.TUNING.join(" ")}</p>
        <h1 class="brand">Cinco minutos antes da aula</h1>
        <p class="lead">Verse Riff da tablatura: lê o compasso, escuta o padrão, toca junto no seu andamento.</p>

        <div class="part-row">
          <div>
            <p class="part-label">${RIFF.label}</p>
            <h2 class="part-name">Riff</h2>
          </div>
          <div class="beats" aria-hidden="true">${renderBeats(0)}</div>
        </div>

        <div class="tab-card">
          <p class="tab-kicker">Compasso 1 de ${RIFF.BLOCKS.length}</p>
          ${tabPreviewMarkup(0)}
        </div>

        <div class="tempo">
          <p class="tempo-label">Andamento</p>
          <p class="tempo-value">${BPM} bpm</p>
        </div>

        <div class="modes" role="group" aria-label="Modo">
          <button type="button" class="mode" data-mode="passada">Passada</button>
          <button type="button" class="mode active" data-mode="riff">Riff</button>
        </div>

        <button type="button" class="cta" id="startBtn">${cta}</button>
      `;
    } else {
      app.innerHTML = `
        <p class="meta">Rhiannon · sem capo · Am F C</p>
        <h1 class="brand">Cinco minutos antes da aula</h1>
        <p class="lead">Uma passada pelas partes treinadas na semana, na ordem da música, no seu andamento.</p>

        <div class="part-row">
          <div>
            <p class="part-label">Parte ${state.partIndex + 1} de ${PARTS.length}</p>
            <h2 class="part-name">${part.name}</h2>
          </div>
          <div class="beats" aria-hidden="true">${renderBeats(0)}</div>
        </div>

        ${stageMarkup(now, next, false)}

        <div class="sections" role="tablist" aria-label="Partes da música">
          ${PARTS.map(
            (p, i) => `
            <button type="button" class="chip${i === state.partIndex ? " active" : ""}" data-part="${i}" role="tab" aria-selected="${i === state.partIndex}">
              ${i + 1}. ${p.name} <span class="dims">${p.chords.join(" ")}</span>
            </button>`
          ).join("")}
        </div>

        <div class="tempo">
          <p class="tempo-label">Andamento</p>
          <p class="tempo-value">${BPM} bpm</p>
        </div>

        <div class="modes" role="group" aria-label="Modo">
          <button type="button" class="mode active" data-mode="passada">Passada</button>
          <button type="button" class="mode" data-mode="riff">Riff</button>
        </div>

        <button type="button" class="cta" id="startBtn">${cta}</button>
      `;
    }

    app.querySelectorAll("[data-part]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.partIndex = Number(btn.dataset.part);
        render();
      });
    });

    app.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        render();
      });
    });

    document.getElementById("startBtn").addEventListener("click", startPlay);
  }

  function renderPassadaPlay() {
    const cur = currentStep();
    const nxt = nextStep();
    if (!cur) {
      finishPlay();
      return;
    }

    const partNum = cur.partIndex + 1;
    const partTotal = PARTS.length;

    app.innerHTML = `
      <div class="play-top">
        <button type="button" class="back" id="stopBtn">← Parar</button>
        <div class="play-status">
          <p class="eyebrow">Parte ${partNum} de ${partTotal}</p>
          <strong>${cur.section}</strong>
        </div>
      </div>

      <div class="play-stage">
        <div class="part-row">
          <div>
            <p class="part-label">Na ordem da música</p>
            <h2 class="part-name">${cur.section}</h2>
          </div>
          <div class="beats" id="beatRow" aria-label="Batidas">${renderBeats(state.beat)}</div>
        </div>

        ${stageMarkup(cur.chord, nxt ? nxt.chord : null, true)}

        <div class="progress" aria-hidden="true"><span style="width:${progressPct()}%"></span></div>
        <p class="hint">Toque no acorde pra avançar · ${BPM} bpm</p>
      </div>

      <button type="button" class="cta ghost" id="skipBtn">Próximo acorde</button>
    `;

    document.getElementById("stopBtn").addEventListener("click", () => {
      stopTimer();
      state.view = "home";
      render();
    });

    document.getElementById("skipBtn").addEventListener("click", () => advanceChord(true));
    document.getElementById("chordStage").addEventListener("click", () => advanceChord(true));
  }

  function renderRiffPlay() {
    const view = RIFF.asciiForBeat(state.riffBeat);
    const loopNum = Math.min(RIFF.LOOPS, Math.floor(state.riffBeat / RIFF.TOTAL_BEATS) + 1);

    app.innerHTML = `
      <div class="play-top">
        <button type="button" class="back" id="stopBtn">← Parar</button>
        <div class="play-status">
          <p class="eyebrow">Loop ${loopNum} de ${RIFF.LOOPS}</p>
          <strong>Verse Riff</strong>
        </div>
      </div>

      <div class="play-stage">
        <div class="part-row">
          <div>
            <p class="part-label">Drop D · ${RIFF.TUNING.join(" ")}</p>
            <h2 class="part-name">Compasso ${view.bar}</h2>
          </div>
          <div class="beats" id="beatRow" aria-label="Batidas">${renderBeats((Math.floor(state.riffBeat) % 4) + 1)}</div>
        </div>

        <div class="tab-card live" id="tabCard">
          <p class="tab-kicker">Compasso ${view.bar} de ${view.bars}</p>
          ${tabPreviewMarkup(view.index)}
        </div>

        <div class="progress" aria-hidden="true"><span id="riffProgress" style="width:${progressPct()}%"></span></div>
        <p class="hint">Segue a tab · ${BPM} bpm · toque pra pular o compasso</p>
      </div>

      <button type="button" class="cta ghost" id="skipBtn">Próximo compasso</button>
    `;

    document.getElementById("stopBtn").addEventListener("click", () => {
      stopTimer();
      state.view = "home";
      render();
    });

    document.getElementById("skipBtn").addEventListener("click", skipRiffBar);
    document.getElementById("tabCard").addEventListener("click", skipRiffBar);
  }

  function updateRiffDom() {
    const view = RIFF.asciiForBeat(state.riffBeat);
    const card = document.getElementById("tabCard");
    const row = document.getElementById("beatRow");
    const bar = document.getElementById("riffProgress");
    const title = app.querySelector(".part-name");
    const kicker = app.querySelector(".tab-kicker");
    const loopLabel = app.querySelector(".play-status .eyebrow");

    if (title) title.textContent = `Compasso ${view.bar}`;
    if (kicker) kicker.textContent = `Compasso ${view.bar} de ${view.bars}`;
    if (card) {
      const pre = card.querySelector(".tab");
      if (pre) pre.textContent = view.lines.join("\n");
    }
    if (row) row.innerHTML = renderBeats((Math.floor(state.riffBeat) % 4) + 1);
    if (bar) bar.style.width = `${progressPct()}%`;
    if (loopLabel) {
      const loopNum = Math.min(RIFF.LOOPS, Math.floor(state.riffBeat / RIFF.TOTAL_BEATS) + 1);
      loopLabel.textContent = `Loop ${loopNum} de ${RIFF.LOOPS}`;
    }
  }

  function renderDone() {
    const label = state.mode === "riff" ? "Riff completo" : "Passada completa";
    app.innerHTML = `
      <div class="done">
        <p class="meta">Rhiannon · ${BPM} bpm</p>
        <h2>${label}</h2>
        <p>Bom aquecimento. Se sobrar um minuto, faz o outro modo.</p>
        <button type="button" class="cta" id="againBtn">De novo</button>
        <button type="button" class="cta ghost" id="homeBtn">Voltar ao início</button>
      </div>
    `;

    document.getElementById("againBtn").addEventListener("click", () => startPlay());
    document.getElementById("homeBtn").addEventListener("click", () => {
      state.view = "home";
      render();
    });
  }

  function render() {
    if (state.view === "home") renderHome();
    else if (state.view === "play") {
      if (state.mode === "riff") renderRiffPlay();
      else renderPassadaPlay();
    } else renderDone();
  }

  function tickBeat() {
    const cur = currentStep();
    if (!cur) {
      finishPlay();
      return;
    }

    state.beat += 1;
    click(state.beat !== 1);
    if (state.beat === 1) strum(cur.chord);

    if (state.beat >= BEATS_PER_CHORD) {
      advanceChord(false);
      return;
    }

    const row = document.getElementById("beatRow");
    if (row) row.innerHTML = renderBeats(state.beat);
    const bar = app.querySelector(".progress > span");
    if (bar) bar.style.width = `${progressPct()}%`;
  }

  function advanceChord(manual) {
    if (state.view !== "play" || state.mode !== "passada") return;
    state.step += 1;

    if (state.step >= state.sequence.length) {
      finishPlay();
      return;
    }

    const cur = currentStep();
    state.beat = 1;
    if (manual) click(false);
    strum(cur.chord);
    renderPassadaPlay();
  }

  function skipRiffBar() {
    if (state.view !== "play" || state.mode !== "riff") return;
    const nextBarStart = (Math.floor(state.riffBeat / 4) + 1) * 4;
    const elapsedBeats = nextBarStart;
    // Jump timeline: recompute start so current beat lands on nextBarStart
    const msPerBeat = (60 / BPM) * 1000;
    state.riffStartMs = performance.now() - elapsedBeats * msPerBeat;
    state.riffBeat = nextBarStart;
    // Fast-forward cursor past events before this beat
    while (
      state.riffCursor < state.riffEvents.length &&
      state.riffEvents[state.riffCursor].beat < state.riffBeat - 0.001
    ) {
      state.riffCursor += 1;
    }
    if (state.riffBeat >= RIFF.TOTAL_BEATS * RIFF.LOOPS) {
      finishPlay();
      return;
    }
    updateRiffDom();
  }

  function riffFrame(now) {
    if (state.view !== "play" || state.mode !== "riff") return;

    const msPerBeat = (60 / BPM) * 1000;
    const beat = (now - state.riffStartMs) / msPerBeat;
    state.riffBeat = beat;

    if (beat >= RIFF.TOTAL_BEATS * RIFF.LOOPS) {
      finishPlay();
      return;
    }

    while (
      state.riffCursor < state.riffEvents.length &&
      state.riffEvents[state.riffCursor].beat <= beat + 0.02
    ) {
      const ev = state.riffEvents[state.riffCursor];
      pluck(ev.hz, 0.13, 0.5);
      state.riffCursor += 1;
    }

    updateRiffDom();
    state.riffRaf = requestAnimationFrame(riffFrame);
  }

  function finishPlay() {
    stopTimer();
    state.view = "done";
    render();
  }

  function startPlay() {
    ensureAudio();
    stopTimer();
    state.view = "play";

    if (state.mode === "riff") {
      state.riffEvents = RIFF.buildSequence();
      state.riffCursor = 0;
      state.riffBeat = 0;
      state.riffStartMs = performance.now();
      renderRiffPlay();
      state.riffRaf = requestAnimationFrame(riffFrame);
      return;
    }

    state.sequence = buildPassadaSequence(state.partIndex);
    state.step = 0;
    state.beat = 0;
    renderPassadaPlay();

    const ms = (60 / BPM) * 1000;
    tickBeat();
    state.timer = setInterval(tickBeat, ms);
  }

  render();
})();
