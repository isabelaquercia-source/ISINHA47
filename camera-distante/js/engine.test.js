const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { runInNewContext } = require("node:vm");

test("the standalone minimap paints section markers and missed notes without shared CSS", () => {
  const fills = [];
  const listeners = {};
  const noop = () => {};
  const highwayContext = new Proxy({
    createLinearGradient: () => ({ addColorStop: noop }),
  }, { get: (context, key) => context[key] ?? noop });
  const mapContext = {
    save: noop, scale: noop, clearRect: noop, restore: noop,
    fillRect() { fills.push(this.fillStyle); },
  };
  const canvases = {
    highway: { clientWidth: 800, clientHeight: 500, getContext: () => highwayContext, addEventListener: noop },
    minimap: { clientWidth: 240, clientHeight: 22, getContext: () => mapContext },
  };
  const window = { addEventListener: (type, fn) => { listeners[type] = fn; } };
  runInNewContext(readFileSync(join(__dirname, "engine.js"), "utf8"), {
    window,
    document: { getElementById: (id) => canvases[id], querySelectorAll: () => [] },
    getComputedStyle: () => ({ getPropertyValue: () => "" }),
    performance: { now: () => 0 },
    devicePixelRatio: 1,
    requestAnimationFrame: noop,
  });
  listeners.load();
  Object.assign(window.CD.state, {
    total: 16,
    sections: [{ a: 4 }],
    events: [{ beat: 4, dur: 1, chord: "F", status: "missed" }],
  });
  listeners.resize();
  assert.deepEqual(fills.slice(0, 2), ["#ffd78e", "#ff8993"]);
});
