import { BEARS, createRound, drop, moveClaw, target, tick } from './core.mjs';
import { enableGestures } from './gesture.mjs';
import { createScene } from './scene.mjs';

const byId = id => document.getElementById(id);
const status = byId('status');
const shelf = byId('shelf');
const menu = byId('menu');
const camera = byId('camera');
const cameraNote = byId('camera-note');
const preview = byId('preview');
const dropButton = byId('drop');
const soundButton = byId('sound');
const directions = [...document.querySelectorAll('[data-dir]')];
const toast = byId('toast');
const keys = new Set();
const pointers = new Map();
const bindings = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
let round = createRound();
let scene;
let cameraController;
let detect;
let hand = null;
let handWasOpen = false;
let lastGesture = 0;
let audio;
let muted = false;
let nextNote = 0;
let nextMotor = 0;
let musicIndex = 0;
let toastUntil = 0;
let lastFrame;

function elapsedSinceFrame(now) {
  return lastFrame === undefined ? 0 : Math.max(0, (now - lastFrame) / 1000);
}

function play(notes, volume = .075, type = 'sine') {
  if (muted || !audio || audio.state !== 'running') return;
  for (const [i, hz] of notes.entries()) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime + i * .085;
    oscillator.type = type;
    oscillator.frequency.value = hz;
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + .013);
    gain.gain.exponentialRampToValueAtTime(.0001, start + .18);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + .19);
  }
}

function unlockAudio() {
  if (muted || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
  } catch {}
}

function playMotor(now) {
  if (now < nextMotor) return;
  play([111], .015, 'triangle');
  nextMotor = now + .135;
}

function clearMovement() {
  keys.clear();
  pointers.clear();
  for (const button of directions) button.classList.remove('is-held');
}

function announce(message, now) {
  toast.textContent = message;
  toast.hidden = false;
  toastUntil = now + 1.6;
}

function fillShelf() {
  shelf.replaceChildren(...BEARS.map((design, i) => {
    const slot = document.createElement('span');
    if (round.bears[i].won) {
      slot.className = 'won';
      slot.title = `${design.name} · ${design.rarity}`;
      slot.style.setProperty('--bear', design.color);
      slot.setAttribute('role', 'img');
      slot.setAttribute('aria-label', slot.title);
      slot.innerHTML = `<svg viewBox="0 0 40 32" aria-hidden="true"><g fill="${design.color}"><circle cx="9" cy="8" r="7"/><circle cx="31" cy="8" r="7"/><ellipse cx="20" cy="18" rx="15" ry="13"/></g><ellipse fill="${design.light}" cx="20" cy="23" rx="7" ry="5"/><path fill="#282139" d="M14 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0m16 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0m-7 4q-3 6-6 0Z"/></svg>`;
    } else {
      slot.textContent = '✧';
      slot.setAttribute('aria-hidden', 'true');
    }
    return slot;
  }));
}

function stopCamera() {
  cameraController?.abort();
  cameraController = undefined;
  detect = undefined;
  hand = null;
  handWasOpen = false;
  preview.hidden = true;
  camera.disabled = false;
  byId('controls-note').textContent = 'Use as setas, WASD ou os botões acima.';
}

function begin(usesCamera = false) {
  if (!scene) return;
  if (!usesCamera) stopCamera();
  round = createRound();
  round.phase = 'aim';
  clearMovement();
  lastFrame = performance.now();
  unlockAudio();
  menu.hidden = true;
  toast.hidden = true;
  document.activeElement?.blur();
  byId('collection-note').textContent = 'Capture um ursinho para revelar seu lugar na coleção.';
  fillShelf();
  play([523, 659, 784]);
}

async function beginWithCamera() {
  unlockAudio();
  stopCamera();
  const controller = new AbortController();
  cameraController = controller;
  camera.disabled = true;
  cameraNote.textContent = 'Preparando a câmera e o rastreamento…';
  cameraNote.hidden = false;
  try {
    detect = await enableGestures(preview, controller.signal);
    controller.signal.throwIfAborted();
    cameraNote.hidden = true;
    preview.hidden = false;
    byId('controls-note').textContent = 'Mão aberta para mover. Feche o punho para capturar.';
    begin(true);
  } catch {
    if (cameraController !== controller) return;
    stopCamera();
    cameraNote.textContent = 'A câmera ou o rastreamento não está disponível. Você ainda pode jogar com os botões ou o teclado.';
  }
}

function tryDrop() {
  if (!drop(round, elapsedSinceFrame(performance.now()))) return;
  unlockAudio();
  play([349, 262], .05, 'triangle');
}

function moveInput(now) {
  if (detect && now - lastGesture >= 65) {
    lastGesture = now;
    try {
      const found = detect(now);
      if (found !== undefined) hand = found;
      if (hand?.open && round.phase === 'aim') handWasOpen = true;
      else if (hand?.closed && handWasOpen) {
        handWasOpen = false;
        tryDrop();
      } else if (!hand) handWasOpen = false;
    } catch {
      stopCamera();
      byId('controls-note').textContent = 'Câmera desconectada. Use as setas, WASD ou os botões.';
    }
  }
  const dirs = new Set([...keys].map(key => bindings[key]));
  for (const dir of pointers.values()) dirs.add(dir);
  if (!dirs.size && hand?.open) return hand;
  return {
    x: Number(dirs.has('right')) - Number(dirs.has('left')),
    z: Number(dirs.has('down')) - Number(dirs.has('up')),
  };
}

function onEvent(event, now) {
  if (event === 'win') {
    const win = round.aim.bear;
    announce(`✨ ${win.name} na cesta!`, now);
    byId('collection-note').textContent = `Último resgate: ${win.name} · ${win.rarity}.`;
    scene.celebrate(now);
    fillShelf();
    play([523, 659, 784, 1046]);
  } else if (event === 'miss' || event === 'slip') {
    announce(event === 'slip' ? 'O ursinho escorregou!' : 'Quase! Mire no anel azul.', now);
    play([317, 240], .047, 'triangle');
  } else if (event === 'end') {
    stopCamera();
    clearMovement();
    menu.hidden = false;
    cameraNote.hidden = true;
    byId('menu-kicker').textContent = 'FIM DA PARTIDA';
    byId('menu-title').textContent = round.score === BEARS.length ? 'Coleção completa!' : endReason();
    byId('menu-copy').textContent = `Você capturou ${round.score} de ${BEARS.length} ursinhos. Quer tentar mais uma vez?`;
    byId('start').firstChild.textContent = 'Jogar de novo ';
    byId('start').focus();
  }
}

function endReason() {
  return round.time === 0 ? 'Tempo esgotado!' : 'Acabaram as fichas!';
}

function updateHud() {
  const remaining = Math.ceil(round.time);
  const time = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
  byId('time').textContent = time;
  byId('credits').textContent = String(round.credits).padStart(2, '0');
  byId('score').textContent = `${round.score} / ${BEARS.length}`;
  dropButton.disabled = round.phase !== 'aim';
  for (const button of directions) button.disabled = round.phase === 'menu' || round.phase === 'end' || round.time === 0;
  const ready = target(round);
  const text = {
    menu: 'Escolha como jogar para começar.',
    aim: ready ? `Na mira: ${ready.bear.name} · ${ready.bear.rarity}` : 'Mova a garra até o anel acender.',
    down: 'Descendo a garra…', close: 'Fechando as garras…', up: 'Puxando o cabo…',
    carry: 'Levando para a cesta…', release: 'Soltando na cesta…', return: 'Voltando para a vitrine…',
    end: endReason(),
  }[round.phase];
  if (status.textContent !== text) status.textContent = text;
}

byId('start').addEventListener('click', () => begin());
camera.addEventListener('click', beginWithCamera);
byId('restart').addEventListener('click', () => begin(Boolean(detect)));
dropButton.addEventListener('click', tryDrop);
byId('view').addEventListener('click', event => {
  scene?.orbit();
  if (event.detail > 0) event.currentTarget.blur();
});
soundButton.addEventListener('click', event => {
  if (event.detail > 0) event.currentTarget.blur();
  muted = !muted;
  soundButton.setAttribute('aria-pressed', String(!muted));
  soundButton.querySelector('span').textContent = muted ? 'Sem som' : 'Som';
  unlockAudio();
});
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || round.phase === 'menu' || round.phase === 'end') return;
  if (bindings[event.code]) {
    event.preventDefault();
    keys.add(event.code);
  } else if (event.code === 'Space' && !event.target.closest('button, a')) {
    event.preventDefault();
    if (!event.repeat) tryDrop();
  }
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', clearMovement);
window.addEventListener('pagehide', stopCamera);
for (const button of directions) {
  const endPress = event => {
    if (pointers.get(event.pointerId) !== button.dataset.dir) return;
    pointers.delete(event.pointerId);
    button.classList.toggle('is-held', [...pointers.values()].includes(button.dataset.dir));
  };
  button.addEventListener('pointerdown', event => {
    if (button.disabled || event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, button.dataset.dir);
    button.classList.add('is-held');
    event.preventDefault();
  });
  for (const event of ['pointerleave', 'pointercancel', 'pointerup', 'lostpointercapture']) {
    button.addEventListener(event, endPress);
  }
  button.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId)) return;
    const bounds = button.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX >= bounds.right ||
        event.clientY < bounds.top || event.clientY >= bounds.bottom) endPress(event);
  });
  button.addEventListener('click', event => {
    if (event.detail === 0 && round.phase === 'aim') {
      const dir = button.dataset.dir;
      const movement = { x: dir === 'right' ? 1 : dir === 'left' ? -1 : 0, z: dir === 'down' ? 1 : dir === 'up' ? -1 : 0 };
      const { x, z } = round;
      moveClaw(round, .08, movement);
      if (round.x !== x || round.z !== z) playMotor(performance.now() / 1000);
    }
  });
}

fillShelf();
try {
  scene = createScene(byId('scene'));
} catch {
  byId('menu-title').textContent = 'A vitrine não abriu';
  byId('menu-copy').textContent = 'Para jogar, abra esta página em um navegador com WebGL ativado.';
  for (const id of ['start', 'camera', 'restart', 'view']) byId(id).disabled = true;
}

function frame(now) {
  const elapsed = elapsedSinceFrame(now);
  const movement = moveInput(now);
  lastFrame = Math.max(lastFrame ?? now, now);
  const sec = now / 1000;
  const { x, z } = round;
  for (const event of tick(round, Math.min(.05, elapsed), movement, undefined, elapsed)) onEvent(event, sec);
  if (round.phase === 'aim' && (round.x !== x || round.z !== z)) playMotor(sec);
  if (sec > toastUntil) toast.hidden = true;
  if (round.phase === 'aim' && sec > nextNote) {
    const melody = [392, 523, 659, 587, 523, 440, 349, 440, 523, 587, 659, 523, 392, 494, 587, 523];
    play([melody[musicIndex++ % melody.length]], .022, 'triangle');
    nextNote = sec + .29;
  }
  updateHud();
  scene.render(round, sec);
  requestAnimationFrame(frame);
}
if (scene) requestAnimationFrame(frame);
