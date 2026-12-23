import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('aventura-da-dupla.html',import.meta.url),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];

function hub(code){
 const elements=new Map();
 const document={getElementById:id=>{
  if(!elements.has(id)){
   const listeners={};
   const element={
    addEventListener(type,callback){listeners[type]=callback;},getContext(){return {setTransform(){}};},setAttribute(){},
    classList:{add(){},remove(){},toggle(){}},
    focus(){document.activeElement=this;},click(){listeners.click?.();}
   };
   elements.set(id,element);
  }
  return elements.get(id);
 },querySelectorAll:()=>[],documentElement:{dataset:{}}};
 const windowListeners={};
 const window={innerWidth:1280,innerHeight:720,
  addEventListener(type,callback){windowListeners[type]=callback;},
  emit(type,event){windowListeners[type](event);}
 };
 return runInNewContext(source.replace(/\}\)\(\);\s*$/,`sfx.muted=true; ${code} })();`),{window,document,setTimeout(){}});
}

test('Garden stage one: both players can leave the plate and reach the star',()=>{
 const result=hub(`
  initGardenLevel(0);
  const idle={dx:0,dy:0},right={dx:1,dy:0},up={dx:0,dy:-1},down={dx:0,dy:1};
  function move(n,a,b=idle){for(let i=0;i<n;i++)updateGarden(1/60,a,b);}
  move(24,up);move(36,right);move(12,{dx:-1,dy:0});move(24,down);move(187,right);move(24,idle,up);move(215,idle,right);
  return gardenState;
 `);
 assert.equal(result.won,true,JSON.stringify(result));
});

test('Island: both players recover from a shared fall without losing stars',()=>{
 const state=hub(`
  initPlatformerLevel(0);
  platState.score=1; platState.stars[0].taken=true;
  for(const p of platState.players){p.x=610;p.y=799;p.vy=14;}
  const still={dx:0,dy:0};
  updatePlatformer(1/60,still,still);
  return platState;
 `);
 assert(state.players.every(p=>!p.inBubble&&p.y===480));
 assert.equal(state.score,1);
 assert.equal(state.stars[0].taken,true);
});

test('Café: a player can return an ingredient to pick up a prepared order',()=>{
 const state=hub(`
  initCafeGame();
  const prep=cafeState.stations.find(s=>s.kind==='prep');
  const [a,b]=cafeState.players;
  a.holding='morango'; b.holding='leite'; prep.output='suco';
  const action={dx:0,dy:0,actionPressed:true},still={dx:0,dy:0};
  a.x=220;a.y=255;updateCafe(1/60,action,still);
  a.x=640;a.y=270;updateCafe(1/60,action,still);
  return {holding:a.holding,other:b.holding,output:prep.output};
 `);
 assert.equal(state.holding,'suco');
 assert.equal(state.other,'leite');
 assert.equal(state.output,null);
});

test('Gamepad: a held action does not dismiss results; a new press can select either button',()=>{
 const result=hub(`
  const gamepad=(x,pressed)=>[{connected:true,axes:[x],buttons:[{pressed}]}];
  const show=()=>showModal({onPrimary:()=>next++});
  let next=0;
  currentMode='cafe';
  updateModalPad(gamepad(0,true));show();updateModalPad(gamepad(0,true));
  const remainedOpen=modalActive;
  updateModalPad(gamepad(0,false));updateModalPad(gamepad(0,true));
  show();updateModalPad(gamepad(1,false));updateModalPad(gamepad(1,true));
  return {remainedOpen,next,currentMode,modalActive};
 `);
 assert.equal(result.remainedOpen,true);
 assert.equal(result.next,1);
 assert.equal(result.currentMode,'hub');
 assert.equal(result.modalActive,false);
});

test('Keyboard: repeating Enter cannot dismiss results, but a fresh press can',()=>{
 const result=hub(`
  function pressEnter(repeat,target){
   let prevented=false;
   window.emit('keydown',{key:'Enter',repeat,target,preventDefault(){prevented=true;}});
   if(!prevented&&target===modalPrimary)modalPrimary.click();
  }
  let next=0;
  pressEnter(false,{});
  showModal({onPrimary:()=>next++});
  modalPrimary.closest=()=>modalPrimary;
  pressEnter(true,modalPrimary);
  const remainedOpen=modalActive;
  window.emit('keyup',{key:'Enter'});
  pressEnter(false,modalPrimary);
  return {remainedOpen,next,modalActive};
 `);
 assert.equal(result.remainedOpen,true);
 assert.equal(result.next,1);
 assert.equal(result.modalActive,false);
});
