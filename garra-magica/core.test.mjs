import test from 'node:test';
import assert from 'node:assert/strict';
import { BEARS, BOUNDS, CHUTE, GRAB_RADIUS, ROUND_SECONDS, createRound, drop, moveClaw, target, tick } from './core.mjs';
import { readHand } from './gesture.mjs';

function start() {
  const round = createRound();
  round.phase = 'aim';
  return round;
}

function playTurn(round, random = () => 0) {
  const events = [];
  const phases = [];
  for (let i = 0; i < 280 && !['aim', 'end'].includes(round.phase); i++) {
    if (phases.at(-1) !== round.phase) phases.push(round.phase);
    if (round.phase === 'release') {
      assert.equal(round.x, CHUTE.x);
      assert.equal(round.z, CHUTE.z);
    }
    events.push(...tick(round, .02, {}, random));
  }
  return { events, phases };
}

test('centered drop captures, carries and awards exactly one bear at the chute', () => {
  const round = start();
  const expected = target(round).bear;
  assert.equal(expected.name, 'Chiclete');
  assert.equal(drop(round), true);
  assert.equal(drop(round), false);
  assert.deepEqual(playTurn(round), {
    events: ['win'],
    phases: ['down', 'close', 'up', 'carry', 'release', 'return'],
  });
  assert.equal(round.credits, BEARS.length - 1);
  assert.equal(round.score, 1);
  assert.equal(round.phase, 'aim');
  assert.equal(expected.won, true);
  assert.equal(expected.y, CHUTE.floor);
  assert.equal(target(round), null);
});

test('miss and slipped bear spend a token without scoring', () => {
  const round = start();
  [round.x, round.z] = [-1.55, 1.1];
  assert.equal(target(round), null);
  assert.equal(drop(round), true);
  assert.deepEqual(playTurn(round).events, ['miss']);
  round.x = .49;
  const bear = target(round).bear;
  assert.equal(drop(round), true);
  assert.deepEqual(playTurn(round).events, ['slip']);
  for (let i = 0; i < 100; i++) tick(round, .02);
  assert.equal(round.score, 0);
  assert.equal(round.credits, BEARS.length - 2);
  assert.equal(bear.y, 0);
  assert.equal(bear.x, .49);
  assert.equal(bear.won, false);
});

test('aiming is bounded and the timer or last credit ends the round', () => {
  const round = start();
  assert.equal(round.time, ROUND_SECONDS);
  tick(round, 4, { x: 1, z: -1 });
  assert.equal(round.x, BOUNDS.x);
  assert.equal(round.z, -BOUNDS.z);
  assert.deepEqual(tick(round, ROUND_SECONDS), ['end']);
  assert.equal(drop(round), false);

  const fresh = start();
  fresh.credits = 1;
  assert.equal(drop(fresh), true);
  assert.deepEqual(playTurn(fresh).events, ['win', 'end']);
});

test('every plushie has a reachable center and all nine fit in the collection', () => {
  const round = start();
  for (const bear of round.bears) {
    assert.ok(Math.abs(bear.x) < BOUNDS.x && Math.abs(bear.z) < BOUNDS.z);
    [round.x, round.z] = [bear.x, bear.z];
    assert.equal(target(round).bear, bear);
    assert.equal(drop(round), true);
    assert.ok(playTurn(round).events.includes('win'));
  }
  assert.equal(round.phase, 'end');
  assert.equal(round.score, 9);
  assert.equal(round.credits, 0);
});

test('elapsed time is independent of clamped simulation and direction button nudges', () => {
  const round = start();
  const x = round.x;
  tick(round, .05, { x: 1 }, undefined, 2);
  assert.equal(round.time, ROUND_SECONDS - 2);
  assert.ok(Math.abs(round.x - x - 2.15 * .05) < 1e-9);
  const afterFrame = round.x;
  moveClaw(round, .08, { x: 1 });
  assert.ok(round.x > afterFrame);
  assert.equal(round.time, ROUND_SECONDS - 2);
  assert.deepEqual(tick(round, .05, {}, undefined, ROUND_SECONDS), ['end']);
});

test('an expired drop is rejected before the next frame updates the timer', () => {
  const round = start();
  round.time = .03;
  assert.equal(drop(round, .03), false);
  assert.equal(drop(round, .04), false);
  assert.equal(round.credits, BEARS.length);
  assert.equal(round.phase, 'aim');
  assert.equal(round.time, .03);
  assert.equal(drop(round, .02), true);
  assert.deepEqual(playTurn(round).events, ['end']);
  assert.equal(round.score, 0);
  assert.equal(round.bears[1].binned, true);
  assert.equal(round.bears[1].won, false);
});

test('aim uses the ring radius and keeps even near misses above nearby hats', () => {
  const round = start();
  const bear = round.bears[1];
  round.bears = [bear];
  round.x = bear.x + GRAB_RADIUS + .001;
  assert.equal(target(round), null);
  round.x = bear.x + GRAB_RADIUS - .001;
  assert.equal(target(round).bear, bear);
  round.x += .002;
  assert.equal(drop(round), true);
  assert.equal(round.aim, null);
  assert.ok(round.low - .47 > 1.27);
});

test('gesture recognition mirrors horizontal steering and identifies a closing hand', () => {
  const points = Array.from({ length: 21 }, () => ({ x: .3, y: .65 }));
  points[0] = { x: .3, y: .85 };
  for (const i of [8, 12, 16, 20]) points[i] = { x: .3, y: .3 };
  const open = readHand(points);
  assert.equal(open.open, true);
  assert.equal(open.closed, false);
  assert.ok(open.x > 0 && open.z > 0);
  for (const i of [8, 12, 16, 20]) points[i] = { x: .3, y: .65 };
  assert.equal(readHand(points).closed, true);
  assert.equal(readHand([]), null);
});
