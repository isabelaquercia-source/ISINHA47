import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, readFile, realpath, stat, writeFile } from 'node:fs/promises';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { inspectLayout, inspectRendering, trackCanvases } from './browser.mjs';
import { imageMetrics, rubric, scoreView, summarize } from './score.mjs';

const viewports = [
  { id: 'desktop', width: 1280, height: 800, mobile: false },
  { id: 'mobile-portrait', width: 390, height: 844, mobile: true },
  { id: 'mobile-landscape', width: 667, height: 375, mobile: true },
];
const state = (id, path, more = {}) => ({ id, path, ...more });
const webgl = id => [{ selector: id, type: 'webgl' }];
const designs = ['01-horizonte', '02-palco', '03-atlas', '04-pulse', '05-vinil', '06-pista'];
const games = [
  {
    id: 'auralis', name: 'Auralis',
    states: [
      state('entry', 'auralis/index.html', { expected: webgl('#world') }),
      state('play', 'auralis/index.html', {
        expected: [...webgl('#world'), { selector: '#minimap', type: '2d' }],
        extraTargets: ['#pad'], framingSelectors: ['#player-panel', '.map'],
        prepare: async page => {
          await page.locator('#name').fill('Liora');
          await page.locator('#enter').click();
          await page.locator('#hud').waitFor();
        },
      }),
    ],
  },
  {
    id: 'dq-heroes-jrpg', name: 'DQ Heroes JRPG',
    states: [
      state('entry', 'dq-heroes-jrpg/index.html', { expected: webgl('#game') }),
      state('play', 'dq-heroes-jrpg/index.html', {
        expected: [...webgl('#game'), { selector: '#minimap', type: '2d' }],
        extraTargets: ['#joyZone'], framingSelectors: ['#vitals', '#minimapWrap', '#hint'],
        prepare: async page => {
          await page.locator('.class-card[data-class=paladin]').click();
          await page.locator('#startBtn').click();
          await page.locator('#minimap').waitFor();
        },
      }),
    ],
  },
  {
    id: 'camera-distante', name: 'Câmera Distante',
    states: [
      state('index', 'camera-distante/', { ready: '#list .card:last-child' }),
      ...designs.flatMap(id => [
        state(id + '-play', 'camera-distante/designs/' + id + '.html', { prepare: async page => {
          await page.locator('#btnPlay').click();
          await page.locator('body.is-playing').waitFor();
        } }),
        state(id + '-speed', 'camera-distante/designs/' + id + '.html', { mobileOnly: true, prepare: async page => {
          await page.locator('#btnSpeed').click();
          await page.locator('#speedPanel.open').waitFor();
        } }),
      ].map(scenario => ({
        ...scenario,
        expected: [{ selector: '#highway', type: '2d' }, { selector: '#minimap', type: '2d' }],
        tapZones: [{ selector: '#highway', topFraction: 0.32, label: 'Strum tap zone' }],
        framingSelectors: ['.lyrics', '.bottom', '.hint', '#speedPanel'],
        ready: '#btnPlay',
      }))),
    ],
  },
  {
    id: 'ui-lab', name: 'Queen UI Lab',
    states: [state('index', 'ui-lab/', { ready: '#stage > *' })],
  },
];

const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

function inside(root, path) {
  const name = relative(root, path);
  return !isAbsolute(name) && name !== '..' && !name.startsWith('..' + sep) &&
    !name.split(sep).some(part => part.startsWith('.') || part === 'node_modules');
}

async function serve(root) {
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      let file = resolve(root, '.' + pathname);
      if (!inside(root, file)) { response.writeHead(403).end(); return; }
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      file = await realpath(file);
      if (!inside(root, file)) { response.writeHead(403).end(); return; }
      const data = await readFile(file);
      response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' });
      response.end(request.method === 'HEAD' ? undefined : data);
    } catch (error) {
      if (error.code === 'ENOENT' && request.url === '/favicon.ico') response.writeHead(204).end();
      else response.writeHead(error instanceof URIError ? 400 : error.code === 'ENOENT' ? 404 : 500).end();
    }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  return { server, origin: 'http://127.0.0.1:' + server.address().port };
}

async function auditView(browser, origin, output, game, scenario, viewport) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1, isMobile: viewport.mobile, hasTouch: viewport.mobile,
    locale: 'pt-BR', reducedMotion: 'reduce',
  });
  try {
    await context.addInitScript(trackCanvases);
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    const view = {
      state: scenario.id, path: '/' + scenario.path, viewport: viewport.id, mobile: viewport.mobile,
      size: { width: viewport.width, height: viewport.height },
      loaded: false, stateReady: false, issues: [], screenshot: null, image: null, layout: null, rendering: null,
    };
    const clean = message => message.replaceAll(origin, '<local>');
    const issue = (type, message) => view.issues.push({ type, message: clean(message) });
    page.on('console', message => {
      if (['warning', 'error'].includes(message.type())) issue('console-' + message.type(), message.text());
    });
    page.on('pageerror', error => issue('page-error', error.message));
    page.on('requestfailed', request => {
      const reason = request.failure()?.errorText;
      if (reason !== 'net::ERR_ABORTED') issue('request-failed', request.url() + ' — ' + reason);
    });
    page.on('response', response => {
      if (response.status() >= 400) issue('http-error', response.status() + ' ' + response.url());
    });
    try {
      const response = await page.goto(origin + view.path, { waitUntil: 'domcontentloaded' });
      view.loaded = Boolean(response?.ok());
      await page.waitForLoadState('load');
      if (scenario.ready) await page.locator(scenario.ready).first().waitFor();
      if (scenario.prepare) await scenario.prepare(page);
      view.stateReady = view.loaded;
    } catch (error) {
      issue('state-error', error.message);
    }
    try {
      await page.evaluate(() => Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 2000))]));
      view.layout = await page.evaluate(inspectLayout, {
        width: viewport.width, extraTargets: scenario.extraTargets ?? [], framingSelectors: scenario.framingSelectors ?? [],
        tapZones: viewport.mobile ? scenario.tapZones : undefined,
      });
      const expected = scenario.expected ?? [];
      view.rendering = await page.evaluate(inspectRendering, { expected, expectsDom: !expected.length });
    } catch (error) {
      issue('inspection-error', error.message);
    }
    try {
      const file = 'screenshots/' + game.id + '/' + viewport.id + '-' + scenario.id + '.png';
      const screenshot = await page.screenshot({ path: join(output, file), animations: 'disabled' });
      view.screenshot = file;
      view.image = imageMetrics(screenshot);
    } catch (error) {
      issue('screenshot-error', error.message);
    }
    if (!view.layout || !view.rendering) view.stateReady = false;
    view.scores = scoreView(view);
    console.log(game.id + ' / ' + viewport.id + ' / ' + scenario.id + ': ' +
      (view.stateReady && view.screenshot && view.rendering?.ok ? 'captured' : 'check failed') +
      ' (' + view.issues.length + ' issue(s))');
    return view;
  } finally {
    await context.close();
  }
}

function markdown(report) {
  const scoreRow = ({ name, categories, total }) => '| ' +
    [name, ...Object.keys(rubric).map(key => categories[key].toFixed(2)), total.toFixed(2)].join(' | ') + ' |';
  const lines = [
    '# ISINHA47 art audit', '', 'Revision: `' + (report.revision ?? 'unknown') + '` · Chromium ' + report.chromium, '',
    'Scores are automated heuristics, not a substitute for art direction or a physical-device safe-area check.', '',
    '| Game | ' + Object.values(rubric).map(label => label + ' /25').join(' | ') + ' | Total /100 |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
    ...report.summary.games.map(scoreRow),
    scoreRow({ name: report.games.length === games.length ? '**Average across 4 games**' : '**Average (selected games)**', ...report.summary.average }),
    '', 'See [report.json](report.json) for raw measurements, target bounds and diagnostics.', '',
  ];
  for (const game of report.games) {
    lines.push('## ' + game.name, '',
      '| Viewport / state | Screenshot | Rendering | Errors / warnings | Mobile checks: 44px / clipped / overflow / safe CSS |',
      '| --- | --- | --- | ---: | --- |');
    for (const view of game.views) {
      const info = view.layout;
      const large = info?.targets.filter(t => t.width >= 44 && t.height >= 44).length;
      const clipped = info?.targets.filter(t => !t.inViewport && !t.inScrollFlow).length;
      const safe = info?.viewport.cover && info.safeArea.cssEdges.length === 4;
      const warnings = view.issues.filter(issue => issue.type === 'console-warning').length;
      lines.push('| ' + [view.viewport + ' / ' + view.state,
        view.screenshot ? '[PNG](' + view.screenshot + ')' : 'Missing',
        view.rendering ? view.rendering.mode + ': ' + (view.rendering.ok ? 'OK' : 'FAIL') : 'Not checked',
        (view.issues.length - warnings) + ' / ' + warnings,
        view.mobile && info ? large + '/' + info.targets.length + ' / ' + clipped + ' / ' +
          info.horizontalOverflow + 'px / ' + (safe ? 'yes' : 'no') : '—',
      ].join(' | ') + ' |');
    }
    const errors = new Set(game.views.flatMap(view => view.issues.filter(i => i.type !== 'console-warning')
      .map(i => i.type + ': ' + i.message.split('\n')[0])));
    lines.push('', ...[...errors].map(error => '- ' + error), '');
  }
  return lines.join('\n');
}

const { values } = parseArgs({ options: {
  root: { type: 'string' }, output: { type: 'string' }, game: { type: 'string' },
  chromium: { type: 'string' }, strict: { type: 'boolean' },
} });
const selected = values.game ? games.filter(game => game.id === values.game) : games;
if (!selected.length) throw new Error('Unknown game: ' + values.game);
const root = await realpath(values.root ?? fileURLToPath(new URL('../../', import.meta.url)));
const output = resolve(values.output ?? fileURLToPath(new URL('./output/', import.meta.url)));
await mkdir(output, { recursive: true });
const commit = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' });
const { server, origin } = await serve(root);
try {
  const browser = await chromium.launch({
    headless: true, executablePath: values.chromium,
    args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const report = { schemaVersion: 1, revision: commit.stdout?.trim() || null, chromium: browser.version(), rubric, games: [] };
    for (const game of selected) {
      const result = { id: game.id, name: game.name, views: [] };
      for (const viewport of viewports) {
        for (const scenario of game.states) {
          if (!scenario.mobileOnly || viewport.mobile) result.views.push(await auditView(browser, origin, output, game, scenario, viewport));
        }
      }
      report.games.push(result);
    }
    report.summary = summarize(report.games);
    await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    await writeFile(join(output, 'report.md'), markdown(report));
    console.log('Average: ' + report.summary.average.total.toFixed(2) + '/100. Reports: ' + output);
    const views = report.games.flatMap(game => game.views);
    if (views.some(view => !view.loaded || !view.stateReady || !view.image || !view.rendering?.ok ||
      (values.strict && view.issues.some(issue => issue.type !== 'console-warning')))) process.exitCode = 1;
  } finally {
    await browser.close();
  }
} finally {
  await new Promise(resolve => server.close(resolve));
}
