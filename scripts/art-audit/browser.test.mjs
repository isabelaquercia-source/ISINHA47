import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { inspectLayout } from './browser.mjs';

let browser;
before(async () => { browser = await chromium.launch({ executablePath: process.env.ART_AUDIT_TEST_CHROMIUM }); });
after(async () => { await browser?.close(); });

test('text over a canvas is unknown unless an opaque label covers it', async () => {
  const page = await browser.newPage({ viewport: { width: 300, height: 150 } });
  try {
    await page.setContent(`
      <style>
        body { color: white; background: black; }
        canvas { position: absolute; left: 0; top: 0; }
        span { position: absolute; left: 10px; }
      </style>
      <canvas width="200" height="80"></canvas>
      <span style="top: 10px; pointer-events: none">Canvas label</span>
      <span style="top: 40px; background: black">Opaque label</span>
      <span style="top: 100px">Body label</span>
    `);
    const { text } = await page.evaluate(inspectLayout, { width: 300, extraTargets: [], framingSelectors: [] });
    assert.deepEqual(text.map(({ sample, contrast }) => [sample, contrast]), [
      ['Canvas label', null], ['Opaque label', 21], ['Body label', 21],
    ]);
  } finally {
    await page.close();
  }
});

test('an interactive canvas target uses its actual tap region', async () => {
  const page = await browser.newPage({ viewport: { width: 300, height: 150 } });
  try {
    await page.setContent('<canvas id="highway" width="200" height="100" style="position:absolute;inset:0"></canvas>');
    const { targets } = await page.evaluate(inspectLayout, {
      width: 300, extraTargets: [], framingSelectors: [],
      tapZones: [{ selector: '#highway', topFraction: 0.32, label: 'Strum tap zone' }],
    });
    assert.deepEqual(targets, [{
      selector: '#highway', label: 'Strum tap zone', x: 0, y: 32, width: 200, height: 68,
      inViewport: true, inScrollFlow: false, centerHit: true, withinSafeArea: true,
    }]);
  } finally {
    await page.close();
  }
});
