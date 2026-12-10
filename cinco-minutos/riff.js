/* Verse Riff — Drop D (E B G D A D), da tablatura enviada */
window.CINCO_RIFF = (() => {
  "use strict";

  const TUNING = ["E", "B", "G", "D", "A", "D"];
  // Open-string Hz high→low (Drop D)
  const OPEN = [329.63, 246.94, 196.0, 146.83, 110.0, 73.42];

  // ASCII blocks for display (monospace). Each block is 6 lines high→low.
  const BLOCKS = [
    [
      "E|-------------------|",
      "B|-------3-----2h3---|",
      "G|-------------------|",
      "D|-------4-----2h4---|",
      "A|-----------0-------|",
      "D|-0-----------------|",
    ],
    [
      "E|---------5-----5---|",
      "B|-------3-----3-----|",
      "G|---2-----2-----2---|",
      "D|-------4-----4-----|",
      "A|-----------0-------|",
      "D|-0-----------------|",
    ],
    [
      "E|-------------------|",
      "B|---3p2-------5-----|",
      "G|-------------------|",
      "D|---4p2-------5-----|",
      "A|-----------0-------|",
      "D|-0-----------------|",
    ],
    [
      "E|---------5-----5---|",
      "B|---3-----3-----3---|",
      "G|-----2-----2-------|",
      "D|-------4-----4-----|",
      "A|-----------0-------|",
      "D|-0-----------------|",
    ],
    [
      "E|-2-----2-----2-----|",
      "B|---5-----5-----5---|",
      "G|-----2-----2-------|",
      "D|-------5-----5-----|",
      "A|-0---------0-------|",
      "D|-------------------|",
    ],
    [
      "E|---2-----2-----2---|",
      "B|-----5-----5-------|",
      "G|-------2-----2-----|",
      "D|---------5-----5---|",
      "A|-0---------0-------|",
      "D|-------------------|",
    ],
    [
      "E|-------------------|",
      "B|-3-----5/7---5-----|",
      "G|---2---------------|",
      "D|-------4-5/7---5---|",
      "A|-----------0-------|",
      "D|-0-----------------|",
    ],
    [
      "E|---------5---------|",
      "B|---3-------------3-|",
      "G|-------------2-----|",
      "D|-------4-----4-----|",
      "A|-----------0-------|",
      "D|-0-----------------|",
    ],
  ];

  /**
   * Timed pluck events for one loop of the verse riff.
   * beat: quarter-note position from start
   * string: 0=high E … 5=low D
   * fret: fret number
   */
  const EVENTS = [
    // Bar 1 — open D drone + dyad + hammer
    { beat: 0.0, string: 5, fret: 0 },
    { beat: 1.0, string: 3, fret: 4 },
    { beat: 1.0, string: 1, fret: 3 },
    { beat: 2.0, string: 4, fret: 0 },
    { beat: 2.5, string: 3, fret: 2 },
    { beat: 2.5, string: 1, fret: 2 },
    { beat: 2.75, string: 3, fret: 4 }, // h
    { beat: 2.75, string: 1, fret: 3 }, // h

    // Bar 2 — arpeggio with 5 on high E
    { beat: 4.0, string: 5, fret: 0 },
    { beat: 4.5, string: 2, fret: 2 },
    { beat: 5.0, string: 3, fret: 4 },
    { beat: 5.0, string: 1, fret: 3 },
    { beat: 5.5, string: 0, fret: 5 },
    { beat: 5.5, string: 2, fret: 2 },
    { beat: 6.0, string: 4, fret: 0 },
    { beat: 6.5, string: 3, fret: 4 },
    { beat: 6.5, string: 1, fret: 3 },
    { beat: 7.0, string: 0, fret: 5 },
    { beat: 7.0, string: 2, fret: 2 },

    // Bar 3 — pull-offs then 5ths
    { beat: 8.0, string: 5, fret: 0 },
    { beat: 8.5, string: 3, fret: 4 },
    { beat: 8.5, string: 1, fret: 3 },
    { beat: 8.75, string: 3, fret: 2 }, // p
    { beat: 8.75, string: 1, fret: 2 }, // p
    { beat: 10.0, string: 4, fret: 0 },
    { beat: 10.5, string: 3, fret: 5 },
    { beat: 10.5, string: 1, fret: 5 },

    // Bar 4 — same arpeggio flavor
    { beat: 12.0, string: 5, fret: 0 },
    { beat: 12.5, string: 1, fret: 3 },
    { beat: 13.0, string: 2, fret: 2 },
    { beat: 13.5, string: 3, fret: 4 },
    { beat: 13.5, string: 0, fret: 5 },
    { beat: 14.0, string: 4, fret: 0 },
    { beat: 14.5, string: 1, fret: 3 },
    { beat: 14.5, string: 2, fret: 2 },
    { beat: 15.0, string: 3, fret: 4 },
    { beat: 15.0, string: 0, fret: 5 },

    // Bar 5 — D-shape arpeggio
    { beat: 16.0, string: 4, fret: 0 },
    { beat: 16.0, string: 0, fret: 2 },
    { beat: 16.5, string: 1, fret: 5 },
    { beat: 17.0, string: 2, fret: 2 },
    { beat: 17.5, string: 3, fret: 5 },
    { beat: 18.0, string: 4, fret: 0 },
    { beat: 18.0, string: 0, fret: 2 },
    { beat: 18.5, string: 1, fret: 5 },
    { beat: 19.0, string: 2, fret: 2 },
    { beat: 19.5, string: 3, fret: 5 },

    // Bar 6 — continue arpeggio
    { beat: 20.0, string: 4, fret: 0 },
    { beat: 20.5, string: 0, fret: 2 },
    { beat: 21.0, string: 1, fret: 5 },
    { beat: 21.5, string: 2, fret: 2 },
    { beat: 22.0, string: 4, fret: 0 },
    { beat: 22.0, string: 3, fret: 5 },
    { beat: 22.5, string: 0, fret: 2 },
    { beat: 23.0, string: 1, fret: 5 },
    { beat: 23.5, string: 2, fret: 2 },
    { beat: 23.75, string: 3, fret: 5 },

    // Bar 7 — slides 5/7
    { beat: 24.0, string: 5, fret: 0 },
    { beat: 24.0, string: 1, fret: 3 },
    { beat: 24.5, string: 2, fret: 2 },
    { beat: 25.0, string: 3, fret: 4 },
    { beat: 25.5, string: 1, fret: 5 },
    { beat: 25.5, string: 3, fret: 5 },
    { beat: 26.0, string: 1, fret: 7 }, // /
    { beat: 26.0, string: 3, fret: 7 }, // /
    { beat: 26.0, string: 4, fret: 0 },
    { beat: 26.5, string: 1, fret: 5 },
    { beat: 26.5, string: 3, fret: 5 },

    // Bar 8 — resolve
    { beat: 28.0, string: 5, fret: 0 },
    { beat: 28.5, string: 1, fret: 3 },
    { beat: 29.0, string: 3, fret: 4 },
    { beat: 29.5, string: 0, fret: 5 },
    { beat: 30.0, string: 4, fret: 0 },
    { beat: 30.5, string: 2, fret: 2 },
    { beat: 30.5, string: 3, fret: 4 },
    { beat: 31.5, string: 1, fret: 3 },
  ];

  const TOTAL_BEATS = 32;
  const LOOPS = 2;

  function freq(string, fret) {
    return OPEN[string] * Math.pow(2, fret / 12);
  }

  function buildSequence() {
    const seq = [];
    for (let loop = 0; loop < LOOPS; loop++) {
      const offset = loop * TOTAL_BEATS;
      EVENTS.forEach((ev) => {
        seq.push({
          beat: offset + ev.beat,
          string: ev.string,
          fret: ev.fret,
          hz: freq(ev.string, ev.fret),
          loop,
        });
      });
    }
    return seq.sort((a, b) => a.beat - b.beat);
  }

  function blockIndexForBeat(beatInLoop) {
    const bar = Math.floor(beatInLoop / 4) % BLOCKS.length;
    return bar;
  }

  function asciiForBeat(beatAbsolute) {
    const inLoop = ((beatAbsolute % TOTAL_BEATS) + TOTAL_BEATS) % TOTAL_BEATS;
    const idx = blockIndexForBeat(inLoop);
    return {
      index: idx,
      lines: BLOCKS[idx],
      bar: idx + 1,
      bars: BLOCKS.length,
    };
  }

  return {
    TUNING,
    BLOCKS,
    EVENTS,
    TOTAL_BEATS,
    LOOPS,
    buildSequence,
    asciiForBeat,
    freq,
    label: "Verse Riff · Drop D",
  };
})();
