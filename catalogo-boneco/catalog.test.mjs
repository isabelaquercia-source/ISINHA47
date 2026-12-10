import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {spawnSync} from 'node:child_process';
import * as T from '../auralis/vendor/three.module.min.js';
const read=name=>readFile(new URL(name,import.meta.url),'utf8');
const source=await read('character.js');
const create=runInNewContext(source+';makeAdventurer');
test('a malha original tem geometria finita e todos os acabamentos preservam a forma',()=>{
 const hero=create(T),camera=new T.PerspectiveCamera();camera.position.set(1,3,7);camera.lookAt(0,1.5,0);camera.updateMatrixWorld();
 const bounds=new T.Box3().setFromObject(hero.root),size=bounds.getSize(new T.Vector3());
 assert.ok(size.y>3 && size.y<4);assert.ok(size.x>1 && size.x<3);
 for(const mode of [0,1,2,3,4,5,6,7,8,9,10,11]){
   hero.style(mode,camera);hero.animate(2,true);hero.root.updateMatrixWorld(true);
   let count=0;hero.root.traverse(o=>{if(!o.isMesh)return;count++;
     for(const n of o.geometry.attributes.position.array)assert.ok(Number.isFinite(n));
     for(const n of o.matrixWorld.elements)assert.ok(Number.isFinite(n));
   });assert.ok(count>0);
 }
 hero.animate(0,false);assert.equal(hero.body.position.y,0);
});
test('cada técnica escolhe seu material e o contorno não vaza para os estudos isolados',()=>{
 const hero=create(T),camera=new T.PerspectiveCamera();camera.updateMatrixWorld();
 hero.style(10,camera);hero.root.traverse(o=>{if(o.userData.key)assert.equal(o.material.type,'MeshStandardMaterial');});
 hero.style(1,camera);hero.root.traverse(o=>{if(o.material?.side===T.BackSide)assert.equal(o.visible,false);});
 hero.style(5,camera);hero.root.traverse(o=>{if(o.material?.side===T.BackSide)assert.equal(o.visible,false);});
 hero.style(4,camera);hero.root.traverse(o=>{if(o.material?.side===T.BackSide)assert.equal(o.visible,true);});
});
test('a casca de contorno permanece fechada nas emendas da geometria',()=>{
 const hero=create(T);hero.root.traverse(o=>{
   if(o.material?.side!==T.BackSide)return;
   const p=o.geometry.attributes.position,n=o.geometry.attributes.normal,seen=new Map();
   for(let i=0;i<p.count;i++){
     const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*10000)).join(',');
     const normal=[n.getX(i),n.getY(i),n.getZ(i)];
     if(seen.has(key))assert.deepEqual(normal,seen.get(key));else seen.set(key,normal);
   }
 });
});
test('o HTML distribuído é autocontido e contém os 11 estudos e créditos MIT',async()=>{
 const html=await read('index.html'),app=await read('app.js');
 assert.ok(html.includes('Copyright 2010-2025 Three.js Authors'));
 assert.ok(!html.includes('/* BUNDLED_APP */'));
 assert.equal((app.match(/\{id:\d+,title:/g)||[]).length,11);
 assert.ok(!/<(?:script|link|img)[^>]+(?:src|href)=["']https?:/i.test(html));
 assert.ok(!/\b(?:fetch|XMLHttpRequest)\s*\(/.test(app));
 assert.ok(html.includes("URL.createObjectURL(new Blob"));
 const inline=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
 const check=spawnSync(process.execPath,['--check','--input-type=module'],{input:inline,encoding:'utf8'});
 assert.equal(check.status,0,check.stderr);
});
test('o giro acumula o tempo dos frames descartados em telas de 60 e 120 Hz',async()=>{
 const app=await read('app.js'),loop=app.match(/function loop\(now\)\{[\s\S]*?\n\}/)[0];
 const simulate=hz=>{
   const ctx={generatingPreviews:false,requestAnimationFrame:()=>{},document:{hidden:false},viewport:{getBoundingClientRect:()=>({top:0,bottom:100})},innerHeight:800,hero:{animate:()=>{}},clock:{getElapsedTime:()=>0},motes:{rotation:{y:0}},render:()=>{}};
   runInNewContext('let lastDraw=0,auto=true,yaw=0,motion=false;'+loop+';this.tick=loop;this.angle=()=>yaw;',ctx);
   for(let i=0;i<=hz*4;i++)ctx.tick(i*1000/hz);
   return ctx.angle();
 };
 assert.ok(Math.abs(simulate(60)-simulate(120))<.012);
 assert.ok(simulate(120)>.89);
});
test('cinco classes preservam volume finito ao variar proporção, rosto, detalhe e traço',()=>{
 for(const classId of ['mago','barbaro','paladino','arqueiro','cavaleiro']){
   const hero=create(T,{classId});
   for(const proportion of [2,4.5,6,7])for(const anatomy of ['toy','fantasy','hero'])for(const face of ['sweet','anime','resolute']){
     hero.setDesign({proportion,anatomy,face,detail:Math.floor(proportion)%3,stroke:Math.floor(proportion)%3});
     const box=new T.Box3().setFromObject(hero.root),size=box.getSize(new T.Vector3());
     assert.ok(Math.abs(size.y-3.25)<.001,`${classId}: ${size.y}`);
     assert.ok(Number.isFinite(size.x)&&size.x>0&&size.x<5);
     assert.equal(hero.design.face,face);
     const frame=hero.faceFrame();assert.ok(frame.height>0&&frame.height<3.25);
     assert.ok(frame.target.toArray().every(Number.isFinite));
   }
 }
});
test('a anatomia madura é reversível e sete cabeças reduzem a cabeça sem esticar a equipe',()=>{
 const hero=create(T,{classId:'cavaleiro'});
 const signature=()=>{const rows=[];hero.root.traverse(o=>{rows.push([o.visible,...o.position.toArray(),...o.scale.toArray()]);});return rows;};
 hero.setDesign({proportion:2,anatomy:'toy',face:'sweet'});
 const chibiFrame=hero.faceFrame(),before=signature();
 hero.setDesign({proportion:7,anatomy:'hero',face:'resolute'});
 const adultFrame=hero.faceFrame();
 assert.ok(adultFrame.height<chibiFrame.height*.55);
 assert.ok(adultFrame.target.y>chibiFrame.target.y);
 assert.ok(Math.abs(new T.Box3().setFromObject(hero.root).getSize(new T.Vector3()).y-3.25)<.001);
 hero.setDesign({proportion:2,anatomy:'toy',face:'sweet'});
 assert.deepEqual(signature(),before);
});
test('a equipe restaura modelos ocultos pelo HD-2D antes de capturar os retratos',async()=>{
 const app=await read('app.js'),renderLineup=app.match(/function renderLineup\(\)\{[\s\S]*?\n\}/)[0];
 const classDefinitions=['mago','barbaro','paladino','arqueiro','cavaleiro'].map(id=>({id}));
 const cast=new Map(classDefinitions.map(c=>[c.id,create(T,{classId:c.id})]));
 const scene=new T.Scene(),lineupScene=new T.Scene(),lineupCamera=new T.PerspectiveCamera();lineupCamera.updateMatrixWorld();
 const hero=cast.get('cavaleiro');scene.add(hero.root);
 const captures=[],classCards=classDefinitions.map(()=>({querySelector:()=>({})}));
 const renderer={setPixelRatio(){},setScissorTest(){},setViewport(){},setSize(){},setClearColor(){},render(){captures.push(lineupScene.children.filter(o=>o.visible).length);},domElement:{toDataURL:()=>''}};
 const ctx={renderer,classDefinitions,cast,hero,scene,lineupScene,lineupCamera,classCards,lineupFinish:0};
 // HD-2D hides the selected mesh while displaying its sprite. Editing it, then
 // switching classes, must never carry that hidden flag into a team portrait.
 hero.root.visible=false;
 runInNewContext(renderLineup+';renderLineup();',ctx);
 cast.get('mago').root.visible=false;ctx.hero=cast.get('barbaro');
 runInNewContext(renderLineup+';renderLineup();',ctx);
 assert.deepEqual(captures,Array(10).fill(1));
 assert.equal(ctx.hero.root.parent,scene);
});
