import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {spawnSync} from 'node:child_process';
import * as T from '../auralis/vendor/three.module.min.js';
const read=p=>readFile(new URL(p,import.meta.url));
const prepare=runInNewContext((await read('model.js')).toString()+';preparePaladin');
test('os GLBs originais são autocontidos e o segundo preserva a textura',async()=>{
 for(const [name,painted,count] of [['paladino-texturizado.glb',true,25462],['paladino-geometria.glb',false,20000]]){
  const b=await read('assets/'+name);assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
  const d=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  assert.equal((d.images||[]).length>0,painted);
  assert.ok([...(d.buffers||[]),...(d.images||[])].every(v=>!v.uri));
  const p=d.meshes[0].primitives[0];assert.equal(d.accessors[p.indices].count/3,count);
  assert.equal((d.skins||[]).length,0);assert.equal((d.animations||[]).length,0);
 }
});
test('normalizar e trocar a pintura preserva geometria, UVs e imagem original',()=>{
 const geo=new T.BoxGeometry(2,6,1.5),positions=Array.from(geo.attributes.position.array),uvs=Array.from(geo.attributes.uv.array),map=new T.DataTexture(new Uint8Array([100,150,200,255]),1,1);
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map})),root=new T.Group();root.position.set(3,2,-4);root.add(mesh);
 const model=prepare(T,root),box=new T.Box3().setFromObject(model.root);assert.ok(Math.abs(box.min.y)<.0001);assert.ok(Math.abs(box.max.y-3.2)<.0001);
 const camera=new T.PerspectiveCamera(32);camera.updateMatrixWorld();
 for(const mode of ['original','anime','cel','soft']){model.style(mode,camera);assert.deepEqual(Array.from(geo.attributes.position.array),positions);assert.deepEqual(Array.from(geo.attributes.uv.array),uvs);const study=mesh.userData.studies;assert.equal(study.unlit.map,map);assert.equal(study.toon.uniforms.colorMap.value,map);assert.equal(study.outline.visible,mode==='anime');}
 model.style('anime',camera,0);assert.equal(mesh.userData.studies.outline.visible,false);
 for(const aspect of [.68,1.25,2]){const frame=model.frame(aspect);assert.ok(Number.isFinite(frame.distance)&&frame.distance>0);assert.equal(frame.target.y,1.58);assert.ok(frame.distance>3.2/(2*Math.tan(T.MathUtils.degToRad(16))));}
});
test('a geometria enviada sem NORMAL recebe normais válidas sem alterar sua forma',async()=>{
 const b=await read('assets/paladino-geometria.glb'),jsonLength=b.readUInt32LE(12),d=JSON.parse(b.toString('utf8',20,20+jsonLength)),bin=28+jsonLength,p=d.meshes[0].primitives[0];
 const readAccessor=(index,components)=>{const a=d.accessors[index],v=d.bufferViews[a.bufferView],start=bin+(v.byteOffset||0)+(a.byteOffset||0);return Array.from({length:a.count*components},(_,i)=>a.componentType===5126?b.readFloatLE(start+4*i):b.readUInt32LE(start+4*i));};
 const positions=readAccessor(p.attributes.POSITION,3),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(readAccessor(p.indices,1));
 assert.equal(geo.attributes.normal,undefined);const root=new T.Group(),mesh=new T.Mesh(geo,new T.MeshStandardMaterial());root.add(mesh);const model=prepare(T,root);
 const n=geo.attributes.normal;assert.equal(n.count,positions.length/3);assert.ok(Array.from(n.array).every(Number.isFinite));let valid=0;for(let i=0;i<n.count;i++)if(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))>.99)valid++;assert.ok(valid/n.count>.99);assert.deepEqual(Array.from(geo.attributes.position.array),positions);
 // The actual untextured export has a long sword. Side views must not bring
 // a boot in front of the height-only camera fit and clip it at default zoom.
 model.root.updateMatrixWorld(true);
 for(const aspect of [.68,1.25,2])for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(const pitch of [-.5,.04,.75]){
  const f=model.frame(aspect),camera=new T.PerspectiveCamera(32,aspect,.05,100),v=new T.Vector3();camera.position.set(f.target.x+Math.sin(yaw)*f.distance*Math.cos(pitch),f.target.y+Math.sin(pitch)*f.distance,Math.cos(yaw)*f.distance*Math.cos(pitch));camera.lookAt(f.target);camera.updateMatrixWorld();
  for(let i=0;i<positions.length;i+=3){v.set(positions[i],positions[i+1],positions[i+2]).applyMatrix4(mesh.matrixWorld).project(camera);assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1,`clipped vertex at aspect=${aspect}, yaw=${yaw}, pitch=${pitch}: ${v.toArray()}`);}
 }
});
test('le HTML embarque bibliotecas, GLBs, licença e módulo sintaticamente válido',async()=>{
 const html=(await read('index.html')).toString();assert.ok(!html.includes('/* BUNDLED_APP */'));assert.ok(html.includes('Copyright 2010-2025 Three.js Authors'));assert.ok(!/<(?:script|link|img)[^>]+(?:src|href)=["']https?:/i.test(html));
 for(const name of ['paladino-texturizado.glb','paladino-geometria.glb'])assert.ok(html.includes((await read('assets/'+name)).toString('base64')));
 const inline=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];const check=spawnSync(process.execPath,['--check','--input-type=module'],{input:inline,encoding:'utf8'});assert.equal(check.status,0,check.stderr);
});
