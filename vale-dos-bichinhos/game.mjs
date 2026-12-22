import { PETS, STAGES, restore, decay, care, stage, testGrowth, canMount, freshFlight, canDismount, fly } from './core.mjs';
import { PROJECTS } from './book.mjs';
import { createWorld } from './world.mjs';

const $ = id => document.getElementById(id);
const storageKey = 'vale-dos-bichinhos-v1';
let saved;
try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
let state = restore(saved);
let selected = PETS[0].id, mounted = false, flight = freshFlight(), action, page = 0, toastTimer;
let draw;
try { draw = createWorld($('world')); } catch (error) {
  $('graphics-note').hidden = false;
  console.warn('O Vale não conseguiu iniciar o WebGL.', error);
}
const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {} };
const durations = { feed: 1.35, play: 2.4, rest: 1.55 };
const actions = {
  feed: name => name + ' comeu uma frutinha!',
  play: name => name + ' brincou com a bola de luz!',
  rest: name => name + ' tirou uma soneca!',
};
const keys = new Set(), pointers = new Map();
const bindings = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  Space: 'up', ShiftLeft: 'down', ShiftRight: 'down',
};

function announce(message) {
  $('status').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('status').textContent = ''; }, 3200);
}

const petButtons = PETS.map(pet => {
  const button = document.createElement('button');
  const icon = document.createElement('span');
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = pet.icon;
  button.append(icon, pet.name);
  button.addEventListener('click', () => {
    if (selected === pet.id) return;
    selected = pet.id;
    action = undefined;
    renderCare();
  });
  $('pets').append(button);
  return button;
});
const careButtons = [...document.querySelectorAll('[data-care]')];

function renderCare() {
  const pet = state.pets[selected], dragon = selected === 'lilas', adult = canMount(pet);
  PETS.forEach((entry, i) => petButtons[i].setAttribute('aria-pressed', String(entry.id === selected)));
  const entry = PETS.find(p => p.id === selected);
  $('pet-name').textContent = entry.name;
  $('pet-kind').textContent = entry.kind;
  $('growth').textContent = dragon ? STAGES[stage(pet.growth)] : '';
  for (const key of ['belly', 'joy', 'energy']) {
    const value = Math.round(pet[key]);
    $(key).value = value;
    $(key + '-value').textContent = value + '%';
  }
  for (const button of careButtons) button.disabled = !!action;
  $('dragon-tools').hidden = !dragon;
  $('grow').disabled = !dragon || adult;
  $('mount').disabled = !dragon || !adult || !draw;
  $('growth-hint').textContent = adult ? 'Lilás já pode levar você para voar!' :
    'Cada cuidado que melhora uma barrinha ajuda Lilás a crescer. A montaria abre na fase adulta.';
}

for (const button of careButtons) button.addEventListener('click', () => {
  if (action || mounted) return;
  state = decay(state, Date.now());
  const kind = button.dataset.care;
  const previous = state.pets[selected];
  const pet = care(previous, kind, selected === 'lilas');
  if (!pet) {
    announce('A energia está baixinha. Descanse antes de brincar!');
    return;
  }
  state.pets[selected] = pet;
  action = { kind, start: performance.now() };
  renderCare();
  save();
  const name = PETS.find(p => p.id === selected).name;
  announce(stage(previous.growth) < stage(pet.growth) ? 'Lilás cresceu: ' + STAGES[stage(pet.growth)] + '!' : actions[kind](name));
});

$('grow').addEventListener('click', () => {
  if (selected !== 'lilas' || mounted || canMount(state.pets.lilas)) return;
  state.pets.lilas = testGrowth(state.pets.lilas);
  renderCare();
  save();
  announce('Lilás cresceu: ' + STAGES[stage(state.pets.lilas.growth)] + '!');
});

const clearInputs = () => { keys.clear(); pointers.clear(); };
function setMounted(next) {
  mounted = next;
  clearInputs();
  $('care-panel').hidden = mounted;
  $('flight-panel').hidden = !mounted;
  $('flight-buttons').hidden = !mounted;
  (mounted ? $('land') : $('mount')).focus();
}
$('mount').addEventListener('click', () => {
  if (!draw || !canMount(state.pets.lilas) || selected !== 'lilas') return;
  action = undefined;
  flight = freshFlight();
  setMounted(true);
  announce('Suba para começar o voo!');
});
$('land').addEventListener('click', () => {
  if (!canDismount(flight)) {
    announce('Desça com Shift ou − para pousar antes de desmontar.');
    return;
  }
  setMounted(false);
  renderCare();
  announce('De volta à clareira!');
});

addEventListener('keydown', event => {
  if (!mounted || $('book').open || !Object.hasOwn(bindings, event.code) ||
    (event.code === 'Space' && event.target.matches('button:not(#land):not([data-flight])'))) return;
  event.preventDefault();
  keys.add(event.code);
});
addEventListener('keyup', event => keys.delete(event.code));
addEventListener('blur', clearInputs);
for (const button of document.querySelectorAll('[data-flight]')) {
  button.addEventListener('pointerdown', event => {
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, button.dataset.flight);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(event, event => pointers.delete(event.pointerId));
  }
}

function renderPage() {
  const project = PROJECTS[page];
  $('page').innerHTML = `<article class="spread">
    <div><svg viewBox="0 0 240 160" role="img" aria-label="Ilustração de ${project.title}">
      <rect width="240" height="160" rx="12" fill="#696078"/>
      <path d="M20 32v14m-7-7h14m186 74v14m-7-7h14" stroke="#f5d691" stroke-width="3"/>
      ${project.art}</svg><h3>${project.title}</h3><p>${project.intro}</p><p><strong>Separe:</strong> ${project.materials}</p></div>
    <div><strong>Passo a passo</strong>${project.steps.map((step, index) => {
      const key = project.id + ':' + index;
      return `<label class="step"><input type="checkbox" value="${key}"${state.checked.includes(key) ? ' checked' : ''}><span>${step}</span></label>`;
    }).join('')}<p class="challenge"><strong>Desafio extra:</strong> ${project.challenge}</p></div>
  </article>`;
  $('page').classList.remove('page');
  void $('page').offsetWidth;
  $('page').classList.add('page');
  $('page-number').textContent = `Página ${page + 1} de ${PROJECTS.length}`;
  $('prev-page').disabled = page === 0;
  $('next-page').disabled = page === PROJECTS.length - 1;
}
$('open-book').addEventListener('click', () => {
  clearInputs();
  renderPage();
  $('book').showModal();
});
$('close-book').addEventListener('click', () => $('book').close());
$('prev-page').addEventListener('click', () => { if (page > 0) { page--; renderPage(); } });
$('next-page').addEventListener('click', () => { if (page < PROJECTS.length - 1) { page++; renderPage(); } });
$('page').addEventListener('change', event => {
  const { value, checked } = event.target;
  state.checked = checked ? [...new Set([...state.checked, value])] : state.checked.filter(key => key !== value);
  save();
});

setInterval(() => {
  state = decay(state, Date.now());
  if (!mounted) renderCare();
}, 5000);
addEventListener('pagehide', save);
renderCare();
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
  last = now;
  let animation;
  if (action) {
    const elapsed = (now - action.start) / 1000;
    if (elapsed >= durations[action.kind]) {
      action = undefined;
      renderCare();
    } else animation = { kind: action.kind, elapsed };
  }
  if (mounted && !$('book').open) {
    const active = new Set([...Array.from(keys, key => bindings[key]), ...pointers.values()]);
    const axis = (positive, negative) => Number(active.has(positive)) - Number(active.has(negative));
    flight = fly(flight, { throttle: axis('forward', 'back'), turn: axis('right', 'left'), lift: axis('up', 'down') }, dt);
    const altitude = 'Altitude ' + Math.ceil(flight.y) + ' m';
    if ($('altitude').textContent !== altitude) $('altitude').textContent = altitude;
  }
  draw?.({ selected, stage: stage(state.pets[selected].growth), mounted, flight, action: animation, time: now / 1000, dt });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
