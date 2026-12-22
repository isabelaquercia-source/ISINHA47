# ISINHA47 art audit

From this directory, with Node.js 20+:

```sh
npm ci
npx playwright install chromium
npm test
npm run audit
```

The audit serves the repository on an ephemeral loopback port and writes
`output/report.json`, `output/report.md`, and viewport-sized PNGs under
`output/screenshots/`. Serve another checkout without installing there:

```sh
npm run audit -- --root /path/to/checkout --output output/comparison --game camera-distante
```

Omit `--game` to audit all four titles. Use `--chromium /path/to/chrome`
if using an installed Chromium instead of Playwright's bundled browser.
Set `ART_AUDIT_TEST_CHROMIUM` to the same executable path for `npm test`.
The browser needs network access for the games' existing CDN assets, including
DQ Heroes' Three.js. No app assets are rewritten or mocked.

## Coverage

- Desktop **1280×800** and touch-enabled **390×844** portrait and **667×375**
  landscape. Each state starts with a fresh browser context.
- Auralis and DQ Heroes: entry screens, then enter gameplay and inspect the
  WebGL scene and 2D minimap. Câmera Distante: landing page and all six 2D
  variants in playback, plus the open speed panel on phones. Queen UI Lab:
  landing screen. DOM-only screens are labeled as such.
- Canvas checks observe the contexts the app actually creates and read
  downsampled pixels during an animation frame. A missing/lost context or
  uniform pixels on an expected canvas fail the rendering probe.
- The JSON includes page and console diagnostics, failed requests, viewport
  dimensions, horizontal overflow, measured touch targets, framing regions,
  center hit-tests, and safe-area CSS/insets. An offscreen item in a native
  scroll flow is not counted as clipped; scroll reachability and hit-testing
  are heuristics, not exhaustive interaction tests.
- Missing screenshots, failed navigation/state setup, or failed rendering
  exit nonzero **after writing reports**. `--strict` also fails on recorded
  errors; console warnings and low rubric scores are reported, not gated.

## Rubric

Scores are repeatable **proxies**, not an aesthetic or accessibility
certification. The report averages states within a viewport, then gives each
viewport equal weight. Mobile framing uses only the two mobile viewports.
The overall score gives each game equal weight.

| Category | Points |
| --- | --- |
| Palette & coherence | 10 for ≥8 quantized RGB bins; 10 if the eight largest bins cover 60–98% of sampled pixels; 5 for ≥16 bins |
| Lighting/shaders & materials | 10 for rendering; 10 for a 5th–95th percentile luminance spread ≥0.25; 5 for horizontal luminance edge density ≥0.02 |
| HUD & typography | 10 × share of sampled text ≥12 CSS px; 10 × share of measurable text passing the 4.5:1 (3:1 large text) contrast proxy; 5 × reachable-target share |
| Mobile framing | 4 for a matching device-width viewport; 4 for no horizontal overflow (1px tolerance); 4 for safe-area CSS and in-bounds visible targets; 7 × share of targets ≥44×44 CSS px; 6 × share of targets and key regions in view or in scroll flow |

Text over canvas, gradients or translucent layers does not have a reliable
computed contrast ratio; the JSON records that as unknown. Chromium's generic
mobile emulation does not simulate a physical notch or browser chrome. Safe-area
scoring checks for `viewport-fit=cover`, CSS references to all four inset
variables in applicable styles, and target bounds against the measured insets
(typically zero); a real phone check is still needed. Animated frames, fonts
and software-GPU output can vary slightly across runs or platforms. Compare
screenshots alongside scores rather than treating small deltas as decisive.
