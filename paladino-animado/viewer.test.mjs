import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {spawnSync} from 'node:child_process';
import * as T from '../auralis/vendor/three.module.min.js';
const read=p=>readFile(new URL(p,import.meta.url));
const prepare=runInNewContext((await read('model.js')).toString()+';prepareAnimatedPaladin');
const threeURL=new URL('../auralis/vendor/three.module.min.js',import.meta.url).href;
const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const replaceThree=s=>s.replaceAll("from 'three'",'from '+JSON.stringify(threeURL));
const utilsURL=data(replaceThree((await read('vendor/NURBSUtils.js')).toString()));
const nurbsURL=data(replaceThree((await read('vendor/NURBSCurve.js')).toString()).replaceAll('../curves/NURBSUtils.js',utilsURL));
const loaderURL=data(replaceThree((await read('vendor/FBXLoader.js')).toString()).replaceAll('../libs/fflate.module.js',new URL('vendor/fflate.module.js',import.meta.url).href).replaceAll('../curves/NURBSCurve.js',nurbsURL));
const {FBXLoader}=await import(loaderURL);
// Node has no image decoder. Keep the actual loader and embedded PNG path;
// pixel decoding and visible texture are checked in the offline browser test.
globalThis.window={URL};
globalThis.document={createElementNS(){const handlers=new Map();return{width:1,height:1,addEventListener:(k,v)=>handlers.set(k,v),removeEventListener:k=>handlers.delete(k),set src(value){this.currentSrc=value;queueMicrotask(()=>handlers.get('load')?.call(this));}};}};
const file=await read('assets/Zombie_Punching.fbx');
const root=new FBXLoader().parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
const model=prepare(T,root);
console.log({clip:model.clip.name,duration:model.clip.duration,bones:model.bones,triangles:model.triangles,textured:model.textured,meshes:model.meshes.map(m=>({name:m.name,skinned:m.isSkinnedMesh,count:m.geometry.attributes.position.count}))});
test('o FBX fornecido tem textura embutida, esqueleto e um clipe que deforma a malha',()=>{
 assert.equal(file.toString('ascii',0,18),'Kaydara FBX Binary');assert.equal(root.animations.length,1);assert.ok(model.clip.duration>1);assert.ok(model.bones>0);assert.ok(model.textured);assert.ok(model.triangles>10000);
 const mesh=model.meshes.find(m=>m.isSkinnedMesh),count=mesh.geometry.attributes.position.count,points=[];
 model.setTime(0);for(let i=0;i<count;i+=Math.ceil(count/100))points.push([i,mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld)]);
 model.setTime(model.clip.duration*.55);let moved=0;for(const [i,v] of points)moved=Math.max(moved,v.distanceTo(mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld)));
 assert.ok(moved>.05,`expected visible skin deformation, got ${moved}`);
 console.log({clip:model.clip.name,duration:model.clip.duration,bones:model.bones,triangles:model.triangles,maxVertexMovement:moved});
});
test('as pinturas preservam textura, UVs, vértices e pesos; o contorno usa o mesmo esqueleto',()=>{
 for(const mesh of model.meshes){
  const g=mesh.geometry,p=Array.from(g.attributes.position.array),uv=Array.from(g.attributes.uv.array),s=mesh.userData.paintings;
  assert.equal(s.original[0].map,s.toon[0].map);assert.ok(s.original[0].map.image.currentSrc.startsWith('blob:'));
  for(const mode of ['original','anime','cel']){model.style(mode);assert.equal(s.hull.visible,mode==='anime');assert.deepEqual(Array.from(g.attributes.position.array),p);assert.deepEqual(Array.from(g.attributes.uv.array),uv);}
  if(!mesh.isSkinnedMesh)continue;
  assert.equal(s.hull.skeleton,mesh.skeleton);assert.deepEqual(s.hull.bindMatrix.elements,mesh.bindMatrix.elements);
  assert.deepEqual(Array.from(s.hull.geometry.attributes.skinIndex.array),Array.from(g.attributes.skinIndex.array));assert.deepEqual(Array.from(s.hull.geometry.attributes.skinWeight.array),Array.from(g.attributes.skinWeight.array));
  for(const t of [0,.3,.8]){model.setTime(t*model.clip.duration);for(let i=0;i<g.attributes.position.count;i+=Math.ceil(g.attributes.position.count/30))assert.ok(mesh.getVertexPosition(i,new T.Vector3()).distanceTo(s.hull.getVertexPosition(i,new T.Vector3()))<1e-5);}
 }
 model.style('anime',0);assert.ok(model.meshes.every(m=>!m.userData.paintings.hull.visible));model.style('anime');
});
test('corpo e soco cabem no enquadramento padrão também em giros e tela estreita',()=>{
 for(const aspect of [.68,1.25,2])for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(const pitch of [-.5,.035,.75]){
  const f=model.frame(aspect),c=new T.PerspectiveCamera(32,aspect,.05,150),d=f.distance;c.position.set(Math.sin(yaw)*Math.cos(pitch)*d,f.target.y+Math.sin(pitch)*d,Math.cos(yaw)*Math.cos(pitch)*d);c.lookAt(f.target);c.updateMatrixWorld();
  for(const t of [0,.17,.33,.5,.67,.83,.999]){model.setTime(t*model.clip.duration);for(const mesh of model.meshes){const count=mesh.geometry.attributes.position.count;for(let i=0;i<count;i+=Math.ceil(count/80)){const p=mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld).project(c);assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1,`clipped at aspect=${aspect} yaw=${yaw} pitch=${pitch} t=${t}: ${p.toArray()}`);}}}
 }
});
test('o HTML distribui o FBX original e os módulos sem recursos externos e com sintaxe válida',async()=>{
 const html=(await read('index.html')).toString();assert.ok(html.includes(file.toString('base64')));assert.ok(html.includes('Copyright 2010-2025 Three.js Authors'));assert.ok(!html.includes('/* BUNDLED_APP */'));assert.ok(!/<(?:script|link|img)[^>]+(?:src|href)=["']https?:/i.test(html));
 const inline=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1],check=spawnSync(process.execPath,['--check','--input-type=module'],{input:inline,encoding:'utf8'});assert.equal(check.status,0,check.stderr);
});
