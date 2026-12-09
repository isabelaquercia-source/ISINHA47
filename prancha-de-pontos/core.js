/* Geometry shared by the editor, SVG export and generated Canvas functions.
   Smooth curves use the same Catmull–Rom conversion as the supplied prototype. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Prancha = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const round = n => Math.round(n * 100) / 100;
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));

  function segments(path) {
    const points = path.points, n = points.length, result = [];
    const closed = path.closed && n > 2;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = closed ? points[(i - 1 + n) % n] : (points[i - 1] || points[i]);
      const p1 = points[i], p2 = points[(i + 1) % n];
      const p3 = closed ? points[(i + 2) % n] : (points[i + 2] || p2);
      result.push([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, ...p2].map(round));
    }
    return result;
  }

  function commands(path) {
    if (!path.points.length) return [];
    const result = [['M', ...path.points[0]]];
    if (path.curve) segments(path).forEach(s => result.push(['C', ...s]));
    else path.points.slice(1).forEach(p => result.push(['L', ...p]));
    if (path.closed && path.points.length > 2) result.push(['Z']);
    return result;
  }

  function pathData(path) { return commands(path).map(c => c.join(' ')).join(' '); }
  function fill(path) { return path.closed && path.points.length > 2 ? path.fill : 'none'; }

  function svg(project, paths = project.paths) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${project.width} ${project.height}">\n` +
      paths.filter(p => p.points.length).map(p => `  <path id="path-${p.id}" d="${pathData(p)}" fill="${fill(p)}" stroke="${p.stroke}" stroke-width="${p.strokeWidth}" stroke-linejoin="round" stroke-linecap="round"><title>${escape(p.name)}</title></path>`).join('\n') + '\n</svg>';
  }

  function canvas(project, paths = project.paths) {
    const lines = [`// Coordenadas da prancha: ${project.width} × ${project.height}.`,
      '// Uso: desenharPrancha(canvas.getContext("2d"));',
      'function desenharPrancha(ctx, x = 0, y = 0, escala = 1) {',
      '  ctx.save();', '  ctx.translate(x, y);', '  ctx.scale(escala, escala);',
      '  ctx.lineJoin = "round";', '  ctx.lineCap = "round";'];
    paths.filter(p => p.points.length).forEach(p => {
      // JSON string encoding keeps user-supplied labels out of executable syntax.
      lines.push(`  void ${JSON.stringify(p.name)};`, '  ctx.beginPath();');
      const methods = { M:'moveTo', L:'lineTo', C:'bezierCurveTo', Z:'closePath' };
      commands(p).forEach(([cmd, ...args]) => lines.push(`  ctx.${methods[cmd]}(${args.join(', ')});`));
      if (fill(p) !== 'none') lines.push(`  ctx.fillStyle = ${JSON.stringify(p.fill)};`, '  ctx.fill();');
      lines.push(`  ctx.strokeStyle = ${JSON.stringify(p.stroke)};`, `  ctx.lineWidth = ${p.strokeWidth};`, '  ctx.stroke();');
    });
    lines.push('  ctx.restore();', '}');
    return lines.join('\n');
  }

  function draw(ctx, paths) {
    paths.forEach(p => {
      ctx.beginPath();
      const methods = { M:'moveTo', L:'lineTo', C:'bezierCurveTo', Z:'closePath' };
      commands(p).forEach(([cmd, ...args]) => ctx[methods[cmd]](...args));
      if (fill(p) !== 'none') { ctx.fillStyle = p.fill; ctx.fill(); }
      ctx.strokeStyle = p.stroke; ctx.lineWidth = p.strokeWidth;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
    });
  }

  function validateProject(data) {
    const fail = () => { throw new Error('Projeto inválido. Abra um JSON salvo pela prancha.'); };
    const number = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
    const color = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    if (!data || data.version !== 1 || !Number.isInteger(data.width) || !Number.isInteger(data.height) ||
        !number(data.width, 1, 10000) || !number(data.height, 1, 10000) ||
        !Array.isArray(data.paths) || !data.paths.length || data.paths.length > 100) fail();
    const ids = new Set();
    const paths = data.paths.map(p => {
      if (!p || !Number.isSafeInteger(p.id) || p.id < 1 || ids.has(p.id) ||
          typeof p.name !== 'string' || p.name.length > 80 || typeof p.curve !== 'boolean' ||
          typeof p.closed !== 'boolean' || !color(p.stroke) || !(color(p.fill) || p.fill === 'none') ||
          !number(p.strokeWidth, 0.1, 100) || !Array.isArray(p.points) || p.points.length > 10000) fail();
      ids.add(p.id);
      const points = p.points.map(pt => {
        if (!Array.isArray(pt) || pt.length !== 2 || !number(pt[0], 0, data.width) || !number(pt[1], 0, data.height)) fail();
        return pt.map(round);
      });
      return {id:p.id, name:p.name, curve:p.curve, closed:p.closed, stroke:p.stroke, fill:p.fill, strokeWidth:p.strokeWidth, points};
    });
    const ref = data.reference;
    if (!ref || !['metronome', 'pick', 'none', 'image'].includes(ref.type) || !number(ref.opacity, 0, 1)) fail();
    if (typeof ref.src !== 'string' || (ref.type === 'image' && !ref.src)) fail();
    if (ref.src && (ref.src.length > 15000000 ||
        !/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml|avif|bmp);base64,[a-z0-9+/=\s]+$/i.test(ref.src))) fail();
    return {version:1, width:data.width, height:data.height, paths,
      reference:{type:ref.type, opacity:ref.opacity, src:ref.src}};
  }

  function resize(project, width, height) {
    project.paths.forEach(p => { p.points = p.points.map(([x, y]) => [round(x * width / project.width), round(y * height / project.height)]); });
    project.width = width; project.height = height;
  }
  // Compact output at the maximum 100 × 10000 anchors plus a 15 MB image is
  // below 64 MB; the same bound is used by the importer.
  const MAX_PROJECT_BYTES = 64 * 1024 * 1024;
  function serializeProject(project) { return JSON.stringify(project); }
  return { segments, commands, pathData, fill, svg, canvas, draw, validateProject, resize,
    serializeProject, MAX_PROJECT_BYTES };
});
