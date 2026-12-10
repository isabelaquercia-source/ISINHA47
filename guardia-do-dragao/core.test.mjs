import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,restoreState,collect,defeat,finishQuest,castSpell,hurt,groundHeight} from './core.mjs';

test('a full quest requires acceptance and three unique pickups',()=>{
  const s=freshState();assert.equal(finishQuest(s,0),false);s.quests[0]=1;
  assert.equal(collect(s,'flower-0'),true);assert.equal(collect(s,'flower-0'),false);
  assert.equal(collect(s,'flower-8'),false);assert.equal(finishQuest(s,0),false);
  collect(s,'flower-1');collect(s,'flower-2');assert.equal(finishQuest(s,0),true);
  assert.equal(s.quests[0],2);assert.equal(finishQuest(s,0),false);
});
test('defeated enemies cannot grant duplicate quest progress',()=>{
  const s=freshState();s.quests[1]=1;assert.equal(defeat(s,-1),false);
  for(let i=0;i<3;i++){assert.equal(defeat(s,i),true);assert.equal(defeat(s,i),false);}
  assert.equal(s.counts[1],3);assert.equal(finishQuest(s,1),true);
});
test('mana and cooldown jointly gate magic, shields block damage',()=>{
  const s=freshState(),timers=[0,0,0,0];assert.equal(castSpell(s,timers,1),true);
  assert.equal(s.mana,76);assert.equal(castSpell(s,timers,1),false);assert.equal(s.mana,76);
  assert.equal(hurt(s,14,true),false);assert.equal(s.health,100);hurt(s,14,false);assert.equal(s.health,86);
  s.mana=0;assert.equal(castSpell(s,timers,0),false);assert.equal(timers[0],0);
});
test('corrupt and old saves recover safely without invented progress',()=>{
  assert.deepEqual(restoreState('not json'),freshState());assert.deepEqual(restoreState({version:0}),freshState());
  const s=restoreState({version:1,x:999,z:NaN,health:-3,mana:500,quests:[7,1,2],counts:[99,99,99],collected:['flower-0','flower-0','wrong'],defeated:[0,0,4],bonded:true,beacon:true});
  assert.equal(s.x,0);assert.equal(s.z,46);assert.equal(s.health,1);assert.equal(s.mana,100);
  assert.deepEqual(s.counts,[1,1,0]);assert.equal(s.bonded,false);assert.equal(s.beacon,false);
});
test('earned friendship and ending survive a save round trip',()=>{
  const s=freshState();s.quests[0]=1;for(let i=0;i<3;i++)collect(s,`flower-${i}`);finishQuest(s,0);s.bonded=true;s.beacon=true;s.x=105;s.z=-105;
  assert.deepEqual(restoreState(JSON.stringify(s)),s);
});
test('heightfield remains finite across the traversable world and has a real mountain',()=>{
  for(let x=-240;x<=240;x+=16)for(let z=-240;z<=240;z+=16)assert.ok(Number.isFinite(groundHeight(x,z)));
  assert.ok(groundHeight(105,-105)>60);assert.ok(groundHeight(0,28)<5);assert.ok(groundHeight(-82,0)<0);
});
