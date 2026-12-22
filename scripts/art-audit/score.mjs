import { PNG } from 'pngjs';

export const rubric = {
  palette: 'Palette & coherence',
  lighting: 'Lighting/shaders & materials',
  hud: 'HUD & typography',
  mobile: 'Mobile framing',
};

const mean = values => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
const round = value => Math.round(value * 100) / 100;

export function imageMetrics(png) {
  const { width, height, data } = PNG.sync.read(png);
  const bins = new Map();
  const levels = [];
  let edges = 0;
  let count = 0;
  const luma = i => (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
  const step = Math.max(1, Math.floor(Math.min(width, height) / 100));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      const key = (data[i] >> 5) * 64 + (data[i + 1] >> 5) * 8 + (data[i + 2] >> 5);
      bins.set(key, (bins.get(key) ?? 0) + 1);
      const level = luma(i);
      levels.push(level);
      if (x + step < width && Math.abs(level - luma(i + step * 4)) >= 0.06) edges++;
      count++;
    }
  }
  levels.sort((a, b) => a - b);
  const coverage = [...bins.values()].sort((a, b) => b - a).slice(0, 8);
  return {
    colorBins: bins.size,
    dominantCoverage: round(coverage.reduce((a, b) => a + b, 0) / count),
    tonalRange: round(levels[Math.floor(count * 0.95)] - levels[Math.floor(count * 0.05)]),
    edgeDensity: round(edges / count),
  };
}

export function scoreView(view) {
  if (!view.loaded || !view.stateReady || !view.image) {
    return Object.fromEntries(Object.keys(rubric).map(key => [key, 0]));
  }
  const { image, layout, rendering } = view;
  const readable = layout.text.length
    ? mean(layout.text.map(t => t.fontSize >= 12)) : 0;
  const knownContrast = layout.text.filter(t => t.contrast !== null);
  const legible = knownContrast.length
    ? mean(knownContrast.map(t => t.contrast >= (t.large ? 3 : 4.5))) : 0;
  const inBounds = target => target.inViewport || target.inScrollFlow;
  const framed = mean([...layout.targets, ...layout.framingRegions].map(inBounds));
  const targetSize = mean(layout.targets.map(t => t.width >= 44 && t.height >= 44));
  const reachable = mean(layout.targets.map(t => t.inViewport ? t.centerHit : t.inScrollFlow));
  const safe = layout.viewport.cover && layout.safeArea.cssEdges.length === 4 &&
    layout.targets.filter(t => t.inViewport).every(t => t.withinSafeArea);
  return {
    palette: (image.colorBins >= 8 ? 10 : 0) +
      (image.dominantCoverage >= 0.60 && image.dominantCoverage <= 0.98 ? 10 : 0) +
      (image.colorBins >= 16 ? 5 : 0),
    lighting: (rendering.ok ? 10 : 0) + (image.tonalRange >= 0.25 ? 10 : 0) +
      (image.edgeDensity >= 0.02 ? 5 : 0),
    hud: round(10 * readable + 10 * legible + 5 * reachable),
    mobile: round((layout.viewport.deviceWidth && layout.viewport.matchesWidth ? 4 : 0) +
      (layout.horizontalOverflow <= 1 ? 4 : 0) + (safe ? 4 : 0) +
      7 * targetSize + 6 * framed),
  };
}

export function summarize(games) {
  const scores = games.map(game => {
    const categories = Object.fromEntries(Object.keys(rubric).map(key => {
      const viewports = new Map();
      for (const view of game.views) {
        if (!view.mobile && key === 'mobile') continue;
        const scores = viewports.get(view.viewport) ?? [];
        scores.push(view.scores[key]);
        viewports.set(view.viewport, scores);
      }
      return [key, round(mean([...viewports.values()].map(mean)))];
    }));
    return { id: game.id, name: game.name, categories, total: round(Object.values(categories).reduce((a, b) => a + b, 0)) };
  });
  return {
    games: scores,
    average: {
      categories: Object.fromEntries(Object.keys(rubric).map(key => [key, round(mean(scores.map(game => game.categories[key])))])),
      total: round(mean(scores.map(game => game.total))),
    },
  };
}
