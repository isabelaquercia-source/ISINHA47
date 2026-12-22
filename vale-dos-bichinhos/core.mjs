export const PETS = [
  { id: 'lilas', name: 'Lilás', kind: 'Dragão das nuvens', icon: '🐉' },
  { id: 'pingo', name: 'Pingo', kind: 'Coelho-pétala', icon: '🐰' },
  { id: 'lume', name: 'Lume', kind: 'Raposa-lanterna', icon: '🦊' },
];
export const STAGES = ['Filhote', 'Jovem', 'Adulto'];
const marks = [0, 3, 7];
const rates = { belly: 2, joy: 1.5, energy: 1 };
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const finite = (n, fallback) => Number.isFinite(n) ? n : fallback;
export const stage = growth => marks.findLastIndex(mark => growth >= mark);
export const canMount = pet => stage(pet.growth) === 2;
export const testGrowth = pet => ({ ...pet, growth: marks[Math.min(2, stage(pet.growth) + 1)] });

export function restore(raw, now = Date.now()) {
  const pets = Object.fromEntries(PETS.map(({ id }) => {
    const pet = raw?.pets?.[id];
    return [id, {
      belly: clamp(finite(pet?.belly, 72), 0, 100),
      joy: clamp(finite(pet?.joy, 68), 0, 100),
      energy: clamp(finite(pet?.energy, 80), 0, 100),
      growth: clamp(finite(pet?.growth, 0), 0, marks[2]),
    }];
  }));
  const checked = Array.isArray(raw?.checked) ? [...new Set(raw.checked.filter(key => typeof key === 'string'))] : [];
  return decay({ pets, checked, at: finite(raw?.at, now) }, now);
}

export function decay(state, now) {
  const minutes = Math.max(0, now - state.at) / 60000;
  const pets = Object.fromEntries(PETS.map(({ id }) => {
    const pet = { ...state.pets[id] };
    for (const [key, rate] of Object.entries(rates)) pet[key] = clamp(pet[key] - rate * minutes, 0, 100);
    return [id, pet];
  }));
  return { ...state, pets, at: now };
}

export function care(pet, action, grows) {
  const values = { feed: ['belly', 24], play: ['joy', 28], rest: ['energy', 30] };
  if (!Object.hasOwn(values, action)) return null;
  if (action === 'play' && pet.energy < 8) return null;
  const [key, amount] = values[action];
  const updated = { ...pet, [key]: clamp(pet[key] + amount, 0, 100) };
  if (action === 'play') updated.energy -= 8;
  if (grows && updated[key] > pet[key]) updated.growth = Math.min(marks[2], pet.growth + 1);
  return updated;
}

export const freshFlight = () => ({ x: 0, y: 0, z: 0, yaw: 0, speed: 0, bank: 0 });
export const canDismount = flight => flight.y <= 0.35;
export const smooth = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

export function fly(flight, { throttle, turn, lift }, seconds) {
  const dt = clamp(seconds, 0, 0.05);
  const speed = smooth(flight.speed, throttle * 19, 3, dt);
  const yaw = flight.yaw + turn * dt * 1.8;
  return {
    x: clamp(flight.x + Math.sin(yaw) * speed * dt, -65, 65),
    y: clamp(flight.y + lift * 8 * dt, 0, 28),
    z: clamp(flight.z + Math.cos(yaw) * speed * dt, -65, 65),
    yaw, speed,
    bank: smooth(flight.bank, -turn * Math.min(0.42, Math.abs(speed) / 21), 5, dt),
  };
}

export const flightFov = speed => 49 + Math.min(14, Math.abs(speed) * 0.74);

export function cameraClearance({ x, y, z }, crowns) {
  const margin = 0.4;
  let height = Math.max(y, margin);
  for (const crown of crowns) {
    if (x >= crown.min.x - margin && x <= crown.max.x + margin &&
        z >= crown.min.z - margin && z <= crown.max.z + margin) {
      height = Math.max(height, crown.max.y + margin);
    }
  }
  return height - y;
}
