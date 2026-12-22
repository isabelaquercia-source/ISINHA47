export function trackCanvases() {
  const contexts = new WeakMap();
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...args) {
    const context = Reflect.apply(getContext, this, [type, ...args]);
    if (context) contexts.set(this, { type, context });
    return context;
  };
  Object.defineProperty(window, '__artAuditContexts', { value: contexts });
}

export function inspectRendering({ expected, expectsDom }) {
  return new Promise(resolve => requestAnimationFrame(() => {
    const sample = document.createElement('canvas');
    sample.width = sample.height = 48;
    const ctx = sample.getContext('2d', { willReadFrequently: true });
    const canvases = [...document.querySelectorAll('canvas')].map((canvas, index) => {
      const entry = window.__artAuditContexts.get(canvas);
      const rect = canvas.getBoundingClientRect();
      const visible = rect.width > 0 && rect.height > 0 && canvas.checkVisibility({ checkVisibilityCSS: true });
      let nonBlank = false;
      let error = null;
      const lost = entry?.context.isContextLost?.() ?? false;
      if (entry && visible && !lost && canvas.width && canvas.height) {
        try {
          ctx.clearRect(0, 0, 48, 48);
          ctx.drawImage(canvas, 0, 0, 48, 48);
          const { data } = ctx.getImageData(0, 0, 48, 48);
          for (let i = 4; i < data.length && !nonBlank; i += 4) {
            nonBlank = [0, 1, 2, 3].some(channel => Math.abs(data[i + channel] - data[channel]) >= 8);
          }
        } catch (exception) {
          error = exception.message;
        }
      }
      return {
        selector: canvas.id ? '#' + canvas.id : 'canvas[' + index + ']',
        context: entry?.type ?? null,
        backingWidth: canvas.width, backingHeight: canvas.height, visible, lost, nonBlank, error,
      };
    });
    const domPainted = expectsDom ? Boolean(document.body.innerText.trim()) : null;
    const ok = expectsDom ? domPainted : expected.every(({ selector, type }) =>
      canvases.some(canvas => canvas.selector === selector && canvas.context?.startsWith(type) &&
        canvas.visible && !canvas.lost && canvas.nonBlank));
    resolve({ mode: expectsDom ? 'DOM' : 'canvas', ok, expected, domPainted, canvases });
  }));
}

export function inspectLayout({ width, extraTargets, framingSelectors, tapZones = [] }) {
  const root = document.documentElement;
  const viewportWidth = window.visualViewport.width;
  const viewportHeight = window.visualViewport.height;
  const meta = document.querySelector('meta[name="viewport"]')?.content ?? '';
  const deviceWidth = /\bwidth\s*=\s*device-width\b/i.test(meta);
  const cover = /\bviewport-fit\s*=\s*cover\b/i.test(meta);
  const edges = ['top', 'right', 'bottom', 'left'];
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none';
  for (const edge of edges) probe.style.setProperty('padding-' + edge, 'env(safe-area-inset-' + edge + ', 0px)');
  document.body.append(probe);
  const inset = Object.fromEntries(edges.map(edge => [edge, parseFloat(getComputedStyle(probe).getPropertyValue('padding-' + edge))]));
  probe.remove();
  const cssEdges = new Set();
  function collectSafeAreaRules(rules) {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule && !matchMedia(rule.conditionText).matches) continue;
      if (rule instanceof CSSSupportsRule && !CSS.supports(rule.conditionText)) continue;
      if (rule.selectorText && rule.style.cssText.includes('safe-area-inset-')) {
        try {
          if (document.querySelector(rule.selectorText)) {
            for (const edge of edges) if (rule.style.cssText.includes('safe-area-inset-' + edge)) cssEdges.add(edge);
          }
        } catch {} // CSS selectors with pseudo-elements need not be queryable.
      }
      if (rule.cssRules) collectSafeAreaRules(rule.cssRules);
    }
  }
  for (const sheet of document.styleSheets) {
    if (sheet.disabled || (sheet.media.length && !matchMedia(sheet.media.mediaText).matches)) continue;
    try { collectSafeAreaRules(sheet.cssRules); } catch (error) {
      if (error.name !== 'SecurityError') throw error;
    }
  }
  for (const element of document.querySelectorAll('[style*="safe-area-inset-"]')) {
    for (const edge of edges) if (element.style.cssText.includes('safe-area-inset-' + edge)) cssEdges.add(edge);
  }

  const round = value => Math.round(value * 100) / 100;
  function measure(element, { topFraction = 0, label } = {}) {
    const rect = element.getBoundingClientRect();
    const { x, width, right, bottom } = rect;
    const y = rect.y + rect.height * topFraction;
    const height = bottom - y;
    if (!width || !height || !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return null;
    const fitsX = x >= -1 && right <= viewportWidth + 1;
    const inViewport = fitsX && y >= -1 && bottom <= viewportHeight + 1;
    let inScrollFlow = false;
    if (!inViewport && fitsX) {
      for (let node = element; node; node = node.parentElement) {
        const css = getComputedStyle(node);
        if (css.position === 'fixed') break;
        if ((/^(auto|scroll)$/.test(css.overflowY) || (node === document.scrollingElement &&
          !['hidden', 'clip'].includes(css.overflowY) &&
          !['hidden', 'clip'].includes(getComputedStyle(document.body).overflowY))) &&
          node.scrollHeight > node.clientHeight &&
          (node === document.scrollingElement ? node.scrollHeight : node.clientHeight) >= height) {
          inScrollFlow = true;
          break;
        }
        if (['hidden', 'clip'].includes(css.overflowY)) break;
      }
    }
    const hit = inViewport ? document.elementFromPoint(x + width / 2, y + height / 2) : null;
    return {
      selector: element.id ? '#' + element.id : element.tagName.toLowerCase(),
      label: (label || element.getAttribute('aria-label') || element.innerText || element.title || '').trim().slice(0, 80),
      x: round(x), y: round(y), width: round(width), height: round(height),
      inViewport, inScrollFlow, centerHit: hit ? element.contains(hit) : false,
      withinSafeArea: x >= inset.left - 1 && y >= inset.top - 1 &&
        right <= viewportWidth - inset.right + 1 && bottom <= viewportHeight - inset.bottom + 1,
    };
  }
  const targets = [...document.querySelectorAll([
    'button:not(:disabled)', 'a[href]', 'input:not(:disabled):not([type=hidden])',
    'select:not(:disabled)', 'textarea:not(:disabled)', '[role=button]:not([aria-disabled=true])',
    ...extraTargets,
  ].join(','))].map(element => measure(element));
  for (const zone of tapZones) {
    for (const element of document.querySelectorAll(zone.selector)) targets.push(measure(element, zone));
  }
  const framingRegions = [...document.querySelectorAll(framingSelectors.join(',') || 'audit-no-region')]
    .map(element => measure(element)).filter(Boolean);
  const text = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  function rgb(color) {
    const match = /^rgba?\(([^)]+)\)$/.exec(color);
    return match ? match[1].split(',').map(Number) : [];
  }
  function luma(color) {
    return [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
      const c = color[i] / 255;
      return sum + weight * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    }, 0);
  }
  function contrast(element, color, rect) {
    const fg = rgb(color);
    if (fg.length < 3 || (fg[3] ?? 1) < 1) return null;
    for (let node = element; node; node = node.parentElement) {
      const css = getComputedStyle(node);
      const bg = rgb(css.backgroundColor);
      if (css.backgroundImage !== 'none' || (bg[3] > 0 && bg[3] < 1)) return null;
      if (bg.length >= 3 && (bg[3] ?? 1) === 1) {
        const x = (Math.max(0, rect.left) + Math.min(viewportWidth, rect.right)) / 2;
        const y = (Math.max(0, rect.top) + Math.min(viewportHeight, rect.bottom)) / 2;
        for (const layer of document.elementsFromPoint(x, y)) {
          if (layer === node) break;
          if (layer instanceof HTMLCanvasElement &&
            layer.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return null;
        }
        const a = luma(fg), b = luma(bg);
        return round((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
      }
    }
    return null;
  }
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement;
    if (!node.textContent.trim() || !element || element.closest('script, style, noscript, svg') ||
      !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rect = range.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= viewportHeight ||
      rect.right <= 0 || rect.left >= viewportWidth) continue;
    const css = getComputedStyle(element);
    const fontSize = parseFloat(css.fontSize);
    text.push({
      sample: node.textContent.trim().slice(0, 80), fontSize,
      fontFamily: css.fontFamily, large: fontSize >= 24 || (fontSize >= 18.67 && Number(css.fontWeight) >= 700),
      contrast: contrast(element, css.color, rect),
    });
  }
  return {
    viewport: { meta, deviceWidth, cover, width: round(viewportWidth), height: round(viewportHeight),
      matchesWidth: Math.abs(viewportWidth - width) <= 1 },
    horizontalOverflow: Math.max(0, root.scrollWidth - root.clientWidth),
    verticalOverflow: Math.max(0, root.scrollHeight - root.clientHeight),
    safeArea: { cssEdges: [...cssEdges].sort(), inset, emulatedInsetsAreZero: Object.values(inset).every(value => value === 0) },
    targets: targets.filter(Boolean), framingRegions, text,
  };
}
