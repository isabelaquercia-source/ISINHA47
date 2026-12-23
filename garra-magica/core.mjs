export const ROUND_SECONDS = 180;
export const TOP = 4.42;
export const CHUTE = { x: -1.55, z: .96, halfWidth: .42, floor: -1.30 };
export const BOUNDS = { x: 1.62, z: 1.10 };
export const GRAB_RADIUS = .57;
export const GRAVITY = 9.8;

export const BEARS = [
  { name: 'Mirtilo', color: '#a7baff', light: '#e5ecff', accent: '#ff659c', outfit: 'bow', rarity: 'Clássico', x: -.61, z: .81 },
  { name: 'Chiclete', color: '#f6a8c3', light: '#ffe3ee', accent: '#4773d8', outfit: 'hat', rarity: 'Especial', x: .13, z: .75 },
  { name: 'Melzinho', color: '#f7cb72', light: '#fff0bb', accent: '#e96da7', outfit: 'bow', rarity: 'Clássico', x: 1.20, z: .78 },
  { name: 'Menta', color: '#97dcc4', light: '#d9fff1', accent: '#43d9ef', outfit: 'scarf', rarity: 'Clássico', x: -.89, z: -.04 },
  { name: 'Pêssego', color: '#f9aa83', light: '#ffdfc3', accent: '#60def1', outfit: 'scarf', rarity: 'Clássico', x: .79, z: -.06 },
  { name: 'Luar', color: '#c6a4ec', light: '#f2deff', accent: '#6665ec', outfit: 'hat', rarity: 'Especial', x: -1.41, z: -.84 },
  { name: 'Baunilha', color: '#f4dfb0', light: '#fff5dc', accent: '#ed7299', outfit: 'bow', rarity: 'Clássico', x: -.48, z: -.87 },
  { name: 'Nuvem', color: '#aad8ec', light: '#ecfaff', accent: '#4beced', outfit: 'scarf', rarity: 'Especial', x: .47, z: -.87 },
  { name: 'Estrelinha', color: '#d0b5ff', light: '#f8e9ff', accent: '#f8c86c', outfit: 'hat', rarity: 'Raro', x: 1.40, z: -.82 },
];

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const TIMES = { down: .86, close: .25, up: .92, carry: 1.0, release: 1.04, return: .78 };

export function createRound() {
  return {
    phase: 'menu', age: 0, time: ROUND_SECONDS, score: 0, credits: BEARS.length,
    x: .13, z: .75, y: TOP, grip: 0, held: null, aim: null,
    bears: BEARS.map((bear, index) => ({ ...bear, index, y: 0, vy: 0, binned: false, won: false })),
  };
}

export function target(game) {
  let closest = null;
  let distance = GRAB_RADIUS;
  for (const bear of game.bears) {
    if (bear.binned || bear.y > .35) continue;
    const d = Math.hypot(game.x - bear.x, game.z - bear.z);
    if (d < distance) {
      closest = bear;
      distance = d;
    }
  }
  return closest && { bear: closest, distance };
}

export function drop(game, elapsed = 0) {
  if (game.phase !== 'aim' || game.credits === 0 || game.time <= elapsed) return false;
  game.credits--;
  game.aim = target(game);
  game.low = .88;
  for (const bear of game.bears) {
    if (bear.binned || Math.hypot(game.x - bear.x, game.z - bear.z) > .73) continue;
    const crown = bear.outfit === 'hat' ? 1.27 : 1.14;
    game.low = Math.max(game.low, bear.y + crown + .52);
  }
  game.phase = 'down';
  game.age = 0;
  return true;
}

function advance(game, events, random) {
  game.age = 0;
  switch (game.phase) {
    case 'down':
      game.phase = 'close';
      break;
    case 'close':
      if (game.aim) {
        const { bear, distance } = game.aim;
        game.held = bear;
        game.hang = { x: bear.x - game.x, y: game.y - bear.y, z: bear.z - game.z };
        game.slip = distance > .29 && random() < (distance - .25) * 2.6;
      }
      game.phase = 'up';
      break;
    case 'up':
      game.fromX = game.x;
      game.fromZ = game.z;
      game.phase = game.held ? 'carry' : 'return';
      if (!game.held && !game.slip) events.push('miss');
      break;
    case 'carry':
      game.x = CHUTE.x;
      game.z = CHUTE.z;
      game.phase = 'release';
      break;
    case 'release':
      game.held.binned = true;
      if (game.time > 0) {
        game.held.won = true;
        game.score++;
        events.push('win');
      }
      game.held = null;
      game.fromX = game.x;
      game.fromZ = game.z;
      game.phase = 'return';
      break;
    case 'return':
      game.aim = null;
      game.slip = false;
      game.phase = game.credits && game.time ? 'aim' : 'end';
      if (game.phase === 'end') events.push('end');
      break;
  }
}

function carryBear(game, center = 1, fall = 0) {
  const { held, hang } = game;
  held.x = game.x + hang.x * (1 - center);
  held.y = game.y - hang.y - fall;
  held.z = game.z + hang.z * (1 - center);
}

export function moveClaw(game, dt, movement) {
  if (game.phase !== 'aim' || game.time === 0) return;
  const x = movement.x || 0, z = movement.z || 0;
  const speed = 2.15 * dt / Math.max(1, Math.hypot(x, z));
  game.x = clamp(game.x + x * speed, -BOUNDS.x, BOUNDS.x);
  game.z = clamp(game.z + z * speed, -BOUNDS.z, BOUNDS.z);
}

export function tick(game, dt, movement = {}, random = Math.random, elapsed = dt) {
  const events = [];
  if (game.phase === 'menu' || game.phase === 'end') return events;
  game.time = Math.max(0, game.time - elapsed);
  for (const bear of game.bears) {
    if (bear === game.held || bear.binned || (bear.y === 0 && bear.vy === 0)) continue;
    bear.vy -= GRAVITY * dt;
    bear.y += bear.vy * dt;
    if (bear.y <= 0) {
      bear.y = 0;
      bear.vy = bear.vy < -1.6 ? -bear.vy * .21 : 0;
    }
  }
  if (game.phase === 'aim') {
    if (!game.time) {
      game.phase = 'end';
      return ['end'];
    }
    moveClaw(game, dt, movement);
    return events;
  }
  const t = clamp((game.age += dt) / TIMES[game.phase], 0, 1);
  const low = game.low;
  switch (game.phase) {
    case 'down':
      game.y = lerp(TOP, low, ease(t));
      break;
    case 'close':
      game.grip = ease(t);
      break;
    case 'up':
      game.y = lerp(low, TOP, ease(t));
      if (game.held) {
        carryBear(game, ease(clamp(t * 2.5, 0, 1)));
        if (game.slip && t > .57) {
          game.held.vy = .6;
          game.held = null;
          events.push('slip');
        }
      }
      break;
    case 'carry':
      game.x = lerp(game.fromX, CHUTE.x, ease(t));
      game.z = lerp(game.fromZ, CHUTE.z, ease(t));
      carryBear(game);
      break;
    case 'release': {
      const fallTime = Math.max(0, game.age - .10);
      game.grip = 1 - ease(clamp(game.age / .18, 0, 1));
      carryBear(game, 1, GRAVITY * fallTime ** 2 / 2);
      game.held.y = Math.max(CHUTE.floor, game.held.y);
      break;
    }
    case 'return':
      game.x = lerp(game.fromX, .13, ease(t));
      game.z = lerp(game.fromZ, .75, ease(t));
      game.grip = 1 - ease(t);
      break;
  }
  if (t === 1) advance(game, events, random);
  return events;
}
