import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('aventura-da-dupla.html',import.meta.url),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const idle={dx:0,dy:0};

function hub(code){
 const element={
  addEventListener(){},getContext(){return {setTransform(){}};},
  classList:{add(){},remove(){},toggle(){}}
 };
 const document={getElementById:()=>({...element}),querySelectorAll:()=>[]};
 const window={innerWidth:1280,innerHeight:720,addEventListener(){}};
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
