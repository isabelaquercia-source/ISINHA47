'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {createProject,validateProject,GameEngine} = require('./engine.js');

// Physics tests run the real fixed-step update without a DOM or animation loop.
function simulation(project) {
  const game=Object.create(GameEngine.prototype);
  Object.assign(game,{project:structuredClone(project),running:true,paused:false,keys:new Set(),collected:new Set(),total:project.grid.flat().filter(n=>n===2).length,jumpQueued:false,events:[],player:{x:project.spawn.x*40+7,y:project.spawn.y*40+5,w:26,h:34,vx:0,vy:0,grounded:false,facing:1}});
  game.onState=event=>game.events.push(event);
  return game;
}
test('all templates are valid independent projects with five stars and one arrival',()=>{
  for(const theme of ['cloud','forest','space']){
    const p=createProject(theme);assert.ok(validateProject(p));assert.equal(p.grid.flat().filter(n=>n===2).length,5);assert.equal(p.grid.flat().filter(n=>n===4).length,1);assert.equal(p.grid[p.spawn.y][p.spawn.x],0);
    const copy=validateProject(p);copy.grid[0][0]=4;assert.equal(p.grid[0][0],0);
  }
});
test('stored projects reject corrupt geometry and normalize untrusted settings',()=>{
  assert.equal(validateProject({version:1,grid:[]}),null);
  const p=createProject();p.grid[0][0]='1';assert.equal(validateProject(p),null);
  const q=createProject();q.spawn.x=24;assert.equal(validateProject(q),null);
  const r=createProject();r.theme='unknown';r.color='url(https://example.com)';r.difficulty='impossible';
  const valid=validateProject(r);assert.equal(valid.theme,'cloud');assert.equal(valid.color,'#ed7152');assert.equal(valid.difficulty,'normal');
});
test('gravity lands the hero on a platform and a jump lifts it',()=>{
  const g=simulation(createProject());for(let i=0;i<60;i++)g.update();assert.equal(g.player.y,520-34);assert.equal(g.player.grounded,true);
  g.jumpQueued=true;g.update();assert.ok(g.player.y<486);assert.ok(g.player.vy<0);
});
test('walls block horizontal movement and world edges clamp the player',()=>{
  const p=createProject();p.grid[12][2]=1;const g=simulation(p);g.keys.add('ArrowRight');for(let i=0;i<60;i++)g.update();assert.ok(g.player.x+g.player.w<=80);
  g.keys.clear();g.keys.add('ArrowLeft');for(let i=0;i<60;i++)g.update();assert.equal(g.player.x,0);
});
test('each star is counted once and the flag waits for all stars',()=>{
  const p=createProject();const g=simulation(p);g.player.x=4*40+7;g.player.y=10*40+5;g.update();g.update();assert.equal(g.collected.size,1);assert.equal(g.events.filter(e=>e.type==='score').length,1);
  g.player.x=23*40+7;g.player.y=9*40+5;g.player.vy=0;g.update();assert.equal(g.running,true);assert.ok(g.events.some(e=>e.type==='hint'));
  p.grid.forEach((row,y)=>row.forEach((n,x)=>{if(n===2)g.collected.add(`${x},${y}`);}));g.update();assert.equal(g.running,false);assert.equal(g.events.at(-1).won,true);
});
test('spikes and falling end a game, while pause stops all physics',()=>{
  const g=simulation(createProject());g.player.x=13*40+7;g.player.y=12*40+5;g.update();assert.equal(g.events.at(-1).won,false);
  const fall=simulation(createProject());fall.player.y=610;fall.update();assert.equal(fall.running,false);
  const paused=simulation(createProject());paused.paused=true;const before=structuredClone(paused.player);paused.update();assert.deepEqual(paused.player,before);
});
test('space has lower gravity and selected difficulty changes running speed',()=>{
  const cloud=simulation(createProject()),space=simulation(createProject('space'));cloud.update();space.update();assert.ok(space.player.vy<cloud.player.vy);
  const slow=simulation(createProject()),fast=simulation(createProject());slow.project.difficulty='easy';fast.project.difficulty='hard';slow.keys.add('ArrowRight');fast.keys.add('ArrowRight');slow.update();fast.update();assert.ok(fast.player.x>slow.player.x);
});
test('mouse resume returns keyboard focus to the canvas for studio and exports',()=>{
  const oldWindow=global.window,oldDocument=global.document;
  let active={tagName:'BUTTON'};
  global.window={addEventListener(){}};global.document={querySelector(){return null;}};
  try{
    const canvas={tagName:'CANVAS',getContext(){return {};},focus(){active=this;}};
    const game=new GameEngine(canvas);Object.assign(game,simulation(createProject()));game.canvas=canvas;game.mode='play';
    game.togglePause();assert.equal(game.paused,true);assert.equal(active.tagName,'BUTTON');
    game.togglePause();assert.equal(game.paused,false);assert.equal(active,canvas);
    const before=game.player.x;game.keyDown({target:active,code:'ArrowRight',preventDefault(){}});game.update();assert.ok(game.player.x>before);
  }finally{global.window=oldWindow;global.document=oldDocument;}
});
