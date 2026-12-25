import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PNG } from 'pngjs';
import { imageMetrics, scoreView, summarize } from './score.mjs';

test('flat screenshots have no luminosity range or edge detail', () => {
  const png = new PNG({ width: 20, height: 20 });
  png.data.fill(255);
  assert.deepEqual(imageMetrics(PNG.sync.write(png)), {
    colorBins: 1, dominantCoverage: 1, tonalRange: 0, edgeDensity: 0,
  });
});

test('edge density stays below the lighting threshold instead of rounding up to it', () => {
  const png = new PNG({ width: 125, height: 2 });
  for (let y = 0; y < png.height; y++) {
    const i = (y * png.width + 1) * 4;
    png.data.fill(255, i, i + 4);
  }
  const image = imageMetrics(PNG.sync.write(png));
  assert.equal(image.edgeDensity, 0.016);
  const view = {
    loaded: true, stateReady: true, image, rendering: { ok: true },
    layout: { text: [], targets: [], framingRegions: [], viewport: {}, safeArea: { cssEdges: [] } },
  };
  assert.equal(scoreView(view).lighting, 10);
});

test('rubric scores a passing view out of 25 per category and penalizes framing failures', () => {
  const target = { width: 44, height: 44, inViewport: true, withinSafeArea: true, centerHit: true };
  const view = {
    loaded: true, stateReady: true,
    image: { colorBins: 20, dominantCoverage: 0.75, tonalRange: 0.5, edgeDensity: 0.04 },
    rendering: { ok: true },
    layout: {
      text: [{ fontSize: 12, contrast: 4.5 }], targets: [target], framingRegions: [],
      viewport: { cover: true, matchesWidth: true, deviceWidth: true },
      horizontalOverflow: 0, safeArea: { cssEdges: ['left', 'right', 'top', 'bottom'] },
    },
  };
  assert.deepEqual(scoreView(view), { palette: 25, lighting: 25, hud: 25, mobile: 25 });
  Object.assign(target, { width: 43, inViewport: false, inScrollFlow: false });
  view.rendering.ok = false;
  view.layout.viewport.cover = false;
  assert.deepEqual(scoreView(view), { palette: 25, lighting: 15, hud: 20, mobile: 8 });
  view.stateReady = false;
  assert.deepEqual(scoreView(view), { palette: 0, lighting: 0, hud: 0, mobile: 0 });
});

test('states are averaged within each viewport and games have equal overall weight', () => {
  const view = (viewport, mobile, score) => ({
    viewport, mobile, scores: { palette: score, lighting: score, hud: score, mobile: score },
  });
  const games = [
    { id: 'a', views: [view('desktop', false, 5), view('portrait', true, 20),
      view('landscape', true, 20), view('landscape', true, 0)] },
    { id: 'b', views: [view('desktop', false, 25), view('portrait', true, 25), view('landscape', true, 25)] },
  ];
  const summary = summarize(games);
  assert.deepEqual(summary.games[0].categories, { palette: 11.67, lighting: 11.67, hud: 11.67, mobile: 15 });
  assert.equal(summary.average.total, 75.01);
});
