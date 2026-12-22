import test from 'node:test';
import assert from 'node:assert/strict';
import { PETS, restore, decay, care, stage, testGrowth, canMount, freshFlight, fly, canDismount, flightFov, cameraClearance } from './core.mjs';

test('all pets decay independently, even after reload, without negative values', () => {
  const initial = restore(null, 1000);
  initial.pets.lume.belly = 10;
  const later = restore(JSON.parse(JSON.stringify(initial)), 61000);
  assert.deepEqual(Object.keys(later.pets), PETS.map(pet => pet.id));
  assert.deepEqual(later.pets.lume, { belly: 8, joy: 66.5, energy: 79, growth: 0 });
  assert.equal(later.pets.lilas.belly, 70);
  assert.equal(decay(later, 1e9).pets.lume.belly, 0);
  assert.equal(restore(initial, 0).pets.lume.belly, 10);
});

test('care feeds, plays, rests and never overfills a bar', () => {
  const pet = restore(null, 0).pets.pingo;
  assert.equal(care(pet, 'feed', false).belly, 96);
  assert.deepEqual(care(pet, 'play', false), { ...pet, joy: 96, energy: 72 });
  assert.equal(care(pet, 'rest', false).energy, 100);
  assert.equal(care({ ...pet, energy: 7 }, 'play', false), null);
  assert.equal(care(pet, 'feed', false).growth, 0);
  assert.equal(care({ ...pet, belly: 100 }, 'feed', true).growth, 0);
});

test('care and the test button both grow Lilás; only adults can mount', () => {
  const pet = restore(null, 0).pets.lilas;
  const actions = ['feed', 'play', 'rest', 'feed', 'play', 'rest', 'play'];
  const adult = actions.reduce((current, action, i) => care(decay({
    pets: { ...restore(null, 0).pets, lilas: current }, at: 0,
  }, i * 300000).pets.lilas, action, true), pet);
  const young = testGrowth(pet);
  assert.equal(stage(young.growth), 1);
  assert.equal(canMount(young), false);
  assert.equal(canMount(testGrowth(young)), true);
  assert.equal(canMount(adult), true);
  assert.deepEqual(testGrowth(adult), adult);
});

test('flight accelerates, turns, banks and lands within the valley', () => {
  let flight = freshFlight();
  for (let i = 0; i < 60; i++) flight = fly(flight, { throttle: 1, turn: 0.4, lift: 1 }, 0.05);
  assert.ok(flight.x > 0 && flight.y > 0 && flight.bank < 0);
  assert.ok(flightFov(flight.speed) > flightFov(0));
  assert.equal(canDismount(flight), false);
  for (let i = 0; i < 300; i++) flight = fly(flight, { throttle: 1, turn: 0, lift: -1 }, 0.05);
  assert.equal(flight.y, 0);
  assert.ok(Math.abs(flight.x) <= 65 && Math.abs(flight.z) <= 65);
  assert.equal(canDismount(flight), true);
});

test('the landing camera clears outlined tree crowns and the ground without shifting in open air', () => {
  const low = { min: { x: 11, z: 20 }, max: { x: 15, y: 7.2, z: 24 } };
  const high = { min: { x: 11, z: 20 }, max: { x: 15, y: 9.1, z: 24 } };
  const position = { x: 12.2, y: 5.6, z: 21.8 };
  assert.equal(position.y + cameraClearance(position, [low, high]), 9.5);
  assert.ok(cameraClearance({ ...position, x: 15.2 }, [low]) > 0);
  assert.equal(cameraClearance({ ...position, x: 15.5 }, [low]), 0);
  assert.equal(cameraClearance({ ...position, y: 10 }, [high]), 0);
  assert.equal(cameraClearance({ x: 0, y: 0, z: 0 }, []), 0.4);
});
