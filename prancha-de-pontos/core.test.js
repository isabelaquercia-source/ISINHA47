const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const core = require('./core.js');
const path = overrides => ({id:1, name:'Contorno', curve:false, closed:false,
  points:[[20,30],[90,30],[90,100]], stroke:'#2563eb', fill:'#c7d7fe', strokeWidth:2, ...overrides});
const project = paths => ({version:1, width:300, height:200,
  reference:{type:'none', opacity:0.55, src:''}, paths:paths || [path()]});

test('open lines and closed shapes export explicit paint, not default SVG fill', () => {
  assert.equal(core.pathData(path()), 'M 20 30 L 90 30 L 90 100');
  assert.match(core.svg(project()), /fill="none" stroke="#2563eb"/);
  assert.match(core.svg(project([path({closed:true})])), /L 90 100 Z" fill="#c7d7fe"/);
  assert.equal(core.fill(path({closed:true, points:[[20,30],[90,30]]})), 'none');
});

test('curves pass through anchors and closed curves wrap smoothly to first point', () => {
  const curve = path({curve:true});
  assert.deepEqual(core.segments(curve), [[31.67,30,78.33,18.33,90,30],[101.67,41.67,90,88.33,90,100]]);
  const closed = path({curve:true, closed:true});
  assert.equal(core.segments(closed).length, 3);
  assert.deepEqual(core.segments(closed).at(-1).slice(-2), [20,30]);
  assert.match(core.pathData(closed), /C .*20 30 Z$/);
});

test('empty and single-point curves are safe', () => {
  assert.equal(core.pathData(path({points:[], curve:true, closed:true})), '');
  assert.equal(core.pathData(path({points:[[1,2]], curve:true, closed:true})), 'M 1 2');
  assert.doesNotMatch(core.svg(project([path({points:[]})])), /<path /);
});

function capture() {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (_, name) => (...args) => calls.push([name, ...args]),
    set: (_, name, value) => { calls.push([name, value]); return true; }
  });
  return {ctx, calls};
}

test('generated Canvas function executes the exact preview geometry for multiple paths', () => {
  const paths = [path({curve:true, closed:true}), path({id:2, name:'Linha', fill:'none'})];
  const expected = capture(), actual = capture();
  core.draw(expected.ctx, paths);
  const context = vm.createContext({ctx:actual.ctx});
  vm.runInContext(core.canvas(project(paths)) + '\ndesenharPrancha(ctx, 10, 20, 2);', context);
  assert.deepEqual(actual.calls.slice(0,3), [['save'],['translate',10,20],['scale',2,2]]);
  const geometry = calls => calls.filter(([name]) => ['beginPath','moveTo','lineTo','bezierCurveTo','closePath','fill','stroke','fillStyle','strokeStyle','lineWidth'].includes(name));
  assert.deepEqual(geometry(actual.calls), geometry(expected.calls));
  assert.equal(actual.calls.filter(c => c[0] === 'beginPath').length, 2);
  assert.deepEqual(actual.calls.at(-1), ['restore']);
});

test('labels cannot inject XML or generated JavaScript', () => {
  const name = '</title><script>alert(1)</script>"\n}; throw new Error("oops"); //';
  const data = project([path({name})]);
  assert.doesNotMatch(core.svg(data), /<script>/);
  assert.match(core.svg(data), /&lt;script&gt;/);
  const context = vm.createContext({ctx:capture().ctx});
  assert.doesNotThrow(() => vm.runInContext(core.canvas(data) + '\ndesenharPrancha(ctx);', context));
});

test('SVG export retains all layers or only selected paths with original viewBox', () => {
  const paths = [path(), path({id:2, name:'Detalhe'})], data = project(paths);
  assert.equal((core.svg(data).match(/<path /g) || []).length, 2);
  const selected = core.svg(data, [paths[1]]);
  assert.match(selected, /viewBox="0 0 300 200"/);
  assert.match(selected, /id="path-2"/); assert.doesNotMatch(selected, /id="path-1"/);
});

test('project JSON round-trips dimensions, styles, paths and embedded reference', () => {
  const data = project([path({closed:true, curve:true}), path({id:2})]);
  data.reference = {type:'image', opacity:0.35, src:'data:image/png;base64,iVBORw0KGgo='};
  const restored = core.validateProject(JSON.parse(JSON.stringify(data)));
  assert.deepEqual(restored, data);
  restored.paths[0].points[0][0] = 100;
  assert.equal(data.paths[0].points[0][0], 20);
});

test('invalid projects reject nonfinite coordinates, duplicate IDs, unsafe sources and paint', () => {
  const mutations = [
    p => {p.width = 0;}, p => {p.height = 3.5;}, p => {p.paths = [];},
    p => {p.paths.push(path());}, p => {p.paths[0].points[0][0] = NaN;},
    p => {p.paths[0].points[0][1] = 201;}, p => {p.paths[0].strokeWidth = -1;},
    p => {p.paths[0].stroke = 'url(https://example.com/a)';},
    p => {p.reference = {type:'image', opacity:1, src:'https://example.com/a.png'};},
    p => {p.reference.opacity = 2;}, p => {p.paths[0].curve = 'yes';}
  ];
  mutations.forEach(mutate => { const data = project(); mutate(data); assert.throws(() => core.validateProject(data), /Projeto inválido/); });
});

test('reopening with a built-in reference preserves the hidden custom image', () => {
  const data = project();
  data.reference = {type:'pick', opacity:0.55, src:'data:image/png;base64,iVBORw0KGgo='};
  assert.deepEqual(core.validateProject(JSON.parse(JSON.stringify(data))).reference, data.reference);
  data.reference.src = 'https://example.com/hidden.png';
  assert.throws(() => core.validateProject(data), /Projeto inválido/);
});

test('resizing a non-square reference scales points on both axes without changing styles', () => {
  const data = project(); core.resize(data, 600, 100);
  assert.deepEqual(data.paths[0].points, [[40,15],[180,15],[180,50]]);
  assert.equal(data.paths[0].stroke, '#2563eb');
  assert.match(core.svg(data), /viewBox="0 0 600 100"/);
});

test('largest allowed compact project remains inside the shared reopening size limit', () => {
  const data = project(); data.width = data.height = 10000;
  const points = Array.from({length:10000}, () => [9999.99,9999.99]);
  data.paths = Array.from({length:100}, (_, i) => path({id:i + 1, points, name:'🖊'.repeat(40)}));
  data.reference = {type:'image', opacity:0.5, src:'data:image/png;base64,' + 'A'.repeat(14000000)};
  const json = core.serializeProject(data), bytes = Buffer.byteLength(json);
  assert.ok(bytes > 20 * 1024 * 1024, 'regression: saved projects could exceed the old import limit');
  assert.ok(bytes < core.MAX_PROJECT_BYTES);
  const restored = core.validateProject(JSON.parse(json));
  assert.equal(restored.paths.length, 100);
  assert.equal(restored.paths[99].points.length, 10000);
});
