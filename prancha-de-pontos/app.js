/* Extends the supplied prancha prototype: multiple paths and reusable projects. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), core = window.Prancha;
  const NS = 'http://www.w3.org/2000/svg';
  const makePath = id => ({id, name:`Path ${id}`, points:[], curve:false, closed:false,
    stroke:['#2563eb','#c45f38','#2f876c','#9466b7'][(id - 1) % 4], fill:'none', strokeWidth:2});
  let project = {version:1, width:300, height:300, reference:{type:'metronome', opacity:0.55, src:''}, paths:[makePath(1)]};
  let activeId = 1, selectedPoint = -1, tab = 'svg', drag = null, loadSequence = 0;
  const past = [], future = [];
  const active = () => project.paths.find(p => p.id === activeId);
  const snapshot = () => ({...project, reference:{...project.reference},
    paths:project.paths.map(p => ({...p, points:p.points.map(pt => [...pt])}))});
  function remember(before = snapshot()) {
    past.push(before); if (past.length > 40) past.shift(); future.length = 0;
  }
  function change(fn) { remember(); fn(); render(); }
  function notice(message, error = false) {
    $('notice').textContent = message; $('notice').classList.toggle('error', error);
  }
  function node(tag, attributes) {
    const element = document.createElementNS(NS, tag);
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
    return element;
  }
  function exportPaths() { return $('scope').value === 'selected' ? [active()] : project.paths; }
  function output() {
    const paths = exportPaths();
    if (tab === 'svg') return core.svg(project, paths);
    if (tab === 'canvas') return core.canvas(project, paths);
    return JSON.stringify({width:project.width, height:project.height,
      paths:paths.map(p => ({name:p.name, points:p.points, curve:p.curve, closed:p.closed}))}, null, 2);
  }
  function renderOutput() {
    $('code').textContent = output();
    const hasPoints = exportPaths().some(p => p.points.length);
    $('copy').disabled = !hasPoints; $('download').disabled = !hasPoints;
    const canvas = $('preview'), ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1, size = 400;
    if (canvas.width !== size * dpr) canvas.width = canvas.height = size * dpr;
    ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height);
    const scale = Math.min((size - 32) / project.width, (size - 32) / project.height);
    ctx.setTransform(scale * dpr,0,0,scale * dpr,
      (size - project.width * scale) / 2 * dpr, (size - project.height * scale) / 2 * dpr);
    core.draw(ctx, exportPaths());
  }
  function renderPoint() {
    const pt = active().points[selectedPoint];
    ['point-x','point-y','delete-point'].forEach(id => { $(id).disabled = !pt; });
    $('point-x').value = pt ? pt[0] : ''; $('point-y').value = pt ? pt[1] : '';
    $('point-x').max = project.width; $('point-y').max = project.height;
    $('point-x').min = $('point-y').min = 0;
  }
  function renderBoard() {
    const {width, height, reference} = project, unit = Math.max(width, height) / 300;
    $('board').setAttribute('viewBox', `0 0 ${width} ${height}`);
    $('dimensions').textContent = `${width} × ${height}`;
    $('reference-layer').setAttribute('opacity', reference.opacity);
    $('demo-reference').setAttribute('transform', `scale(${width / 300} ${height / 300})`);
    $('metronome').style.display = reference.type === 'metronome' ? '' : 'none';
    $('pick').style.display = reference.type === 'pick' ? '' : 'none';
    const image = $('reference-image');
    image.style.display = reference.type === 'image' ? '' : 'none';
    if (image.getAttribute('href') !== reference.src) image.setAttribute('href', reference.src);
    image.setAttribute('width', width); image.setAttribute('height', height);
    $('paths-layer').replaceChildren(...project.paths.map(p => node('path', {
      d:core.pathData(p), fill:core.fill(p), stroke:p.stroke, 'stroke-width':p.strokeWidth,
      'stroke-linecap':'round', 'stroke-linejoin':'round'
    })));
    const points = [];
    active().points.forEach(([x,y], index) => {
      points.push(node('circle', {cx:x, cy:y, r:(index === selectedPoint ? 5 : 4) * unit,
        fill:index === selectedPoint ? active().stroke : '#ffffff', stroke:active().stroke, 'stroke-width':1.5 * unit, 'pointer-events':'none'}));
      const label = node('text', {x:x > width - 22 * unit ? x - 17 * unit : x + 8 * unit,
        y:y < 20 * unit ? y + 18 * unit : y - 8 * unit,
        'font-size':11 * unit, fill:active().stroke, 'pointer-events':'none'});
      label.textContent = index + 1; points.push(label);
      points.push(node('circle', {cx:x, cy:y, r:12 * unit, fill:'transparent', 'data-point':index, cursor:'grab'}));
    });
    $('points-layer').replaceChildren(...points);
    const count = active().points.length;
    $('board-status').textContent = count ? `${active().name} · ${count} ${count === 1 ? 'ponto' : 'pontos'} · ${active().curve ? 'curva suave' : 'retas'}` : 'Clique na prancha para marcar o primeiro ponto.';
    renderPoint(); renderOutput();
  }
  function render() {
    if (!active()) activeId = project.paths[0].id;
    const path = active();
    if (!path.points[selectedPoint]) selectedPoint = -1;
    $('width').value = project.width; $('height').value = project.height;
    const refSelect = $('reference');
    const option = refSelect.querySelector('[value="image"]');
    if (project.reference.src && !option) {
      const imageOption = document.createElement('option'); imageOption.value = 'image';
      imageOption.textContent = 'Minha imagem'; refSelect.append(imageOption);
    } else if (!project.reference.src && option) option.remove();
    refSelect.value = project.reference.type;
    $('opacity').value = project.reference.opacity * 100;
    $('opacity-value').value = `${Math.round(project.reference.opacity * 100)}%`;
    $('path-list').replaceChildren(...project.paths.map(p => {
      const button = document.createElement('button'); button.type = 'button';
      button.className = 'path-item'; button.setAttribute('aria-pressed', p.id === activeId);
      const swatch = document.createElement('i'); swatch.style.background = p.stroke;
      const name = document.createElement('span'); name.textContent = p.name;
      const count = document.createElement('small'); count.textContent = p.points.length;
      button.append(swatch, name, count);
      button.addEventListener('click', () => { activeId = p.id; selectedPoint = -1; render(); });
      return button;
    }));
    $('path-name').value = path.name; $('connection').value = path.curve ? 'curve' : 'line';
    $('stroke').value = path.stroke; $('fill').value = path.fill === 'none' ? '#c7d7fe' : path.fill;
    $('stroke-width').value = path.strokeWidth; $('closed').checked = path.closed;
    $('filled').checked = path.fill !== 'none';
    $('delete-path').disabled = project.paths.length === 1;
    $('clear-path').disabled = !path.points.length;
    $('undo').disabled = !past.length; $('redo').disabled = !future.length;
    renderBoard();
  }

  const board = $('board');
  function position(event) {
    const point = board.createSVGPoint(); point.x = event.clientX; point.y = event.clientY;
    const local = point.matrixTransform(board.getScreenCTM().inverse());
    return [Math.max(0, Math.min(project.width, Math.round(local.x * 100) / 100)),
      Math.max(0, Math.min(project.height, Math.round(local.y * 100) / 100))];
  }
  board.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag || !event.isPrimary) return;
    event.preventDefault();
    // Commit pending field changes before a redraw can replace their values.
    const focused = document.activeElement;
    if (focused && /^(INPUT|TEXTAREA|SELECT)$/.test(focused.tagName)) focused.blur();
    const index = event.target.getAttribute('data-point'), before = snapshot();
    if (index === null && active().points.length >= 10000) return notice('Limite de 10000 pontos por path.', true);
    selectedPoint = index === null ? active().points.length : Number(index);
    if (index === null) active().points.push(position(event));
    drag = {pointer:event.pointerId, before, changed:index === null};
    board.setPointerCapture(event.pointerId); renderBoard();
  });
  board.addEventListener('pointermove', event => {
    if (!drag || drag.pointer !== event.pointerId) return;
    const pt = position(event), old = active().points[selectedPoint];
    if (pt[0] === old[0] && pt[1] === old[1]) return;
    drag.changed = true; active().points[selectedPoint] = pt; renderBoard();
  });
  function endDrag(event) {
    if (!drag || event.pointerId !== drag.pointer) return;
    if (drag.changed) remember(drag.before);
    drag = null; render();
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(type => board.addEventListener(type, endDrag));

  $('add-path').addEventListener('click', () => {
    if (project.paths.length >= 100) return notice('Limite de 100 paths por projeto.', true);
    change(() => { activeId = 1; while (project.paths.some(p => p.id === activeId)) activeId++;
      project.paths.push(makePath(activeId)); selectedPoint = -1; });
  });
  $('delete-path').addEventListener('click', () => {
    if (project.paths.length < 2) return;
    change(() => { project.paths = project.paths.filter(p => p.id !== activeId);
      activeId = project.paths[0].id; selectedPoint = -1; });
  });
  $('clear-path').addEventListener('click', () => change(() => { active().points = []; selectedPoint = -1; }));
  $('path-name').addEventListener('change', event => change(() => { active().name = event.target.value.trim() || `Path ${activeId}`; }));
  $('connection').addEventListener('change', event => change(() => { active().curve = event.target.value === 'curve'; }));
  $('closed').addEventListener('change', event => change(() => { active().closed = event.target.checked; }));
  $('filled').addEventListener('change', event => change(() => { active().fill = event.target.checked ? $('fill').value : 'none'; }));
  $('stroke').addEventListener('change', event => change(() => { active().stroke = event.target.value; }));
  $('fill').addEventListener('change', event => change(() => { active().fill = event.target.value; }));
  $('stroke-width').addEventListener('change', event => {
    const value = Number(event.target.value);
    if (!event.target.value || !Number.isFinite(value) || value < 0.1 || value > 100) {
      notice('A espessura deve ficar entre 0,1 e 100.', true); render(); return;
    }
    change(() => { active().strokeWidth = value; });
  });
  ['point-x','point-y'].forEach((id, axis) => $(id).addEventListener('change', event => {
    const value = Number(event.target.value), max = axis ? project.height : project.width;
    if (!event.target.value || !Number.isFinite(value) || value < 0 || value > max) {
      notice(`Use uma coordenada entre 0 e ${max}.`, true); renderPoint(); return;
    }
    if (selectedPoint < 0) return;
    change(() => { active().points[selectedPoint][axis] = Math.round(value * 100) / 100; });
  }));
  function deletePoint() {
    if (selectedPoint < 0) return;
    change(() => { active().points.splice(selectedPoint, 1); selectedPoint = -1; });
  }
  $('delete-point').addEventListener('click', deletePoint);
  function travel(from, to) {
    if (!from.length || drag) return;
    to.push(snapshot()); project = from.pop(); selectedPoint = -1; render();
  }
  $('undo').addEventListener('click', () => travel(past, future));
  $('redo').addEventListener('click', () => travel(future, past));
  document.addEventListener('keydown', event => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || event.target.isContentEditable) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault(); event.shiftKey ? travel(future, past) : travel(past, future);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault(); deletePoint();
    }
  });
  $('reference').addEventListener('change', event => change(() => { project.reference.type = event.target.value; }));
  let opacityBefore;
  $('opacity').addEventListener('input', event => {
    if (!opacityBefore) opacityBefore = snapshot();
    project.reference.opacity = Number(event.target.value) / 100;
    $('opacity-value').value = `${event.target.value}%`;
    $('reference-layer').setAttribute('opacity', project.reference.opacity);
  });
  $('opacity').addEventListener('change', () => { if (opacityBefore) remember(opacityBefore); opacityBefore = null; render(); });
  $('resize').addEventListener('click', () => {
    const width = Number($('width').value), height = Number($('height').value);
    if (![width, height].every(n => Number.isInteger(n) && n >= 1 && n <= 10000)) {
      notice('Use dimensões inteiras entre 1 e 10000.', true); render(); return;
    }
    change(() => core.resize(project, width, height));
  });
  function readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader(); reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
      reader.onload = () => resolve(reader.result);
      if (file.type.startsWith('image/')) reader.readAsDataURL(file); else reader.readAsText(file);
    });
  }
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image(); image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Imagem inválida ou formato não suportado. Use PNG, JPEG, WebP ou SVG.'));
      image.src = src;
    });
  }
  $('image-file').addEventListener('change', async event => {
    const file = event.target.files[0]; event.target.value = ''; if (!file) return;
    const sequence = ++loadSequence;
    try {
      if (!/^image\/(png|jpeg|jpg|gif|webp|svg\+xml|avif|bmp)$/i.test(file.type)) throw new Error('Use PNG, JPEG, GIF, WebP, SVG, AVIF ou BMP.');
      if (file.size > 10 * 1024 * 1024) throw new Error('Escolha uma imagem de até 10 MB.');
      const src = await readFile(file), image = await loadImage(src);
      if (sequence !== loadSequence) return;
      if (!image.naturalWidth || !image.naturalHeight) throw new Error('A imagem precisa ter largura e altura.');
      const scale = Math.min(1, 10000 / Math.max(image.naturalWidth, image.naturalHeight));
      change(() => {
        core.resize(project, Math.max(1, Math.round(image.naturalWidth * scale)), Math.max(1, Math.round(image.naturalHeight * scale)));
        project.reference = {type:'image', src, opacity:project.reference.opacity};
      });
      notice('Imagem carregada. Os paths existentes acompanharam a proporção; crie um novo para começar outro traçado.');
    } catch (error) { notice(error.message, true); }
  });
  $('open-project').addEventListener('change', async event => {
    const file = event.target.files[0]; event.target.value = ''; if (!file) return;
    const sequence = ++loadSequence;
    try {
      if (file.size > core.MAX_PROJECT_BYTES) throw new Error('O projeto deve ter até 64 MB.');
      const next = core.validateProject(JSON.parse(await readFile(file)));
      // A hidden image may use a format this browser cannot decode; keep its
      // data for later without preventing access to the editable paths.
      if (next.reference.type === 'image') await loadImage(next.reference.src);
      if (sequence !== loadSequence) return;
      change(() => { project = next; activeId = next.paths[0].id; selectedPoint = -1; });
      notice('Projeto aberto. Para voltar ao anterior, use Desfazer.');
    } catch (error) { notice(error instanceof SyntaxError ? 'JSON inválido. Escolha um projeto salvo pela prancha.' : error.message, true); }
  });
  function download(content, type, name) {
    const url = URL.createObjectURL(new Blob([content], {type}));
    const link = document.createElement('a'); link.href = url; link.download = name;
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $('save-project').addEventListener('click', () => download(core.serializeProject(project), 'application/json', 'prancha-projeto.json'));
  $('download').addEventListener('click', () => download(core.svg(project, exportPaths()), 'image/svg+xml', 'prancha.svg'));
  document.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => {
    tab = button.dataset.tab;
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b === button));
    renderOutput();
  }));
  $('scope').addEventListener('change', renderOutput);
  $('copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(output()); notice('Código copiado.'); }
    catch {
      const range = document.createRange(); range.selectNodeContents($('code'));
      const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
      notice('Código selecionado. Use Ctrl/Cmd + C para copiar.');
    }
  });
  window.addEventListener('resize', renderOutput);
  render();
})();
