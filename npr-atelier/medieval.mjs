import * as THREE from 'three';
import {characters} from './characters.mjs';
import {variantSVG} from './variants.mjs';

const finishes=new Map(),requests=new Map();
export function prepareCharacters(){return prepareVariant('original');}
export function prepareVariant(id){
 if(requests.has(id))return requests.get(id);
 const textures=new Map();finishes.set(id,textures);
 const assets=id==='original'?characters:[{id:'drawing',svg:variantSVG('',id)}];
 const pending=Promise.all(assets.map(async c=>{
  const image=new Image();
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error(`Falha ao desenhar ${c.id}`));image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(c.svg);});
  const hd=document.createElement('canvas');hd.width=880;hd.height=1280;hd.getContext('2d').drawImage(image,0,0);
  const low=document.createElement('canvas');low.width=44;low.height=64;low.getContext('2d').drawImage(hd,0,0,44,64);
  const smooth=new THREE.CanvasTexture(hd);smooth.colorSpace=THREE.SRGBColorSpace;smooth.anisotropy=2;
  const pixel=new THREE.CanvasTexture(low);pixel.colorSpace=THREE.SRGBColorSpace;pixel.magFilter=THREE.NearestFilter;pixel.minFilter=THREE.NearestFilter;
  textures.set(c.id,{smooth,pixel});
  if(id!=='original')characters.forEach(member=>textures.set(member.id,{smooth,pixel}));
 }));requests.set(id,pending);return pending;
}

export function createMedievalStudy(style,member){
 const scene=new THREE.Scene();scene.fog=new THREE.Fog('#283c37',13,25);
 const camera=new THREE.PerspectiveCamera(34,1,.1,60);camera.position.set(1.2,3.4,10.6);camera.lookAt(0,1.8,0);
 const root=new THREE.Group();scene.add(root);
 const materials=new Set(),geometries=new Set();
 const mat=(color,extra={})=>{const m=new THREE.MeshStandardMaterial({color,roughness:.9,...extra});materials.add(m);return m;};
 const stone=mat('#8a9488'),darkStone=mat('#56675f'),moss=mat('#6e8a65'),grass=mat('#638764'),wood=mat('#69574a');
 const foliage=[mat('#314e46'),mat('#476d56'),mat('#73946a'),mat('#a6af79')];
 function mesh(geometry,material,position,scale=null,parent=root){geometries.add(geometry);const m=new THREE.Mesh(geometry,material);m.position.set(...position);if(scale)m.scale.set(...scale);parent.add(m);return m;}
 scene.add(new THREE.HemisphereLight('#f3e6c7','#334c59',2.5));
 const sun=new THREE.DirectionalLight('#ffe6b5',3.5);sun.position.set(-4,7,5);scene.add(sun);
 const moon=new THREE.DirectionalLight('#a5bdf1',1.7);moon.position.set(4,4,-3);scene.add(moon);
 // Floating, stepped island, with an actual 3D cobbled path and plants.
 mesh(new THREE.CylinderGeometry(3.3,2.85,.45,10),darkStone,[0,-.13,0]);
 mesh(new THREE.CylinderGeometry(3.32,3.3,.16,10),moss,[0,.17,0]);
 mesh(new THREE.CylinderGeometry(2.55,2.7,.36,9),mat('#3b514d'),[0,-.5,0]);
 for(let z=-2.2;z<=2.3;z+=.52)for(let x=-.7;x<=.8;x+=.53){const tile=mesh(new THREE.BoxGeometry(.48,.06,.43),((Math.round((x+z)*20)%3)===0)?darkStone:stone,[x+Math.sin(z*2)*.12,.29,z]);tile.rotation.y=Math.sin(z+x)*.12;}
 // Broken portal, built from individual weathered stones.
 const ruin=new THREE.Group();ruin.position.set(-.18,.27,-1.65);root.add(ruin);
 for(const x of [-1.18,1.18]){
  mesh(new THREE.BoxGeometry(.7,.18,.7),darkStone,[x,.1,0],null,ruin);
  for(let i=0;i<6;i++){const block=mesh(new THREE.BoxGeometry(.48,.43,.53),i%3?stone:darkStone,[x,.4+i*.44,0],null,ruin);block.rotation.y=Math.sin(i*5+x)*.045;}
  mesh(new THREE.BoxGeometry(.65,.16,.7),moss,[x,2.96,0],null,ruin);
 }
 const arch=mesh(new THREE.TorusGeometry(1.18,.25,5,16,Math.PI),stone,[0,2.89,0],null,ruin);
 for(let i=0;i<9;i++){const a=i*Math.PI/8;const seam=mesh(new THREE.BoxGeometry(.045,.4,.56),darkStone,[Math.cos(a)*1.18,2.89+Math.sin(a)*1.18,0],null,ruin);seam.rotation.z=a-Math.PI/2;}
 const keystone=mesh(new THREE.BoxGeometry(.4,.5,.65),mat('#bcc4a6'),[0,4.04,.02],null,ruin);keystone.rotation.z=.05;
 // The rune is embedded geometry, not a text label.
 const runeMat=new THREE.MeshBasicMaterial({color:'#a6e3c7'});materials.add(runeMat);
 const rune=mesh(new THREE.TorusGeometry(.105,.012,4,4),runeMat,[0,4.04,.355],null,ruin);rune.rotation.z=Math.PI/4;
 function tree(x,z,size){const group=new THREE.Group();root.add(group);group.position.set(x,.22,z);group.scale.setScalar(size);
  mesh(new THREE.CylinderGeometry(.10,.19,1.8,7),wood,[0,.9,0],null,group);
  for(let i=0;i<3;i++){const crown=mesh(new THREE.IcosahedronGeometry(1,1),foliage[i],[Math.sin(i*2)*.12,1.55+i*.56,0],[.83-i*.12,.9,.77-i*.1],group);crown.rotation.y=i*.7;}
 }
 tree(-2.75,-1.75,.72);tree(2.75,-1.8,.7);tree(-2.45,-2.3,.4);tree(2.4,-2.3,.35);
 for(const [x,z,s]of[[-2,1.9,.25],[1.9,1.9,.2],[-2.5,-.1,.3],[2.7,-.05,.22],[-1.65,-2.0,.28]]){mesh(new THREE.IcosahedronGeometry(s,0),darkStone,[x,.3,z],[1,.65,1]);}
 for(let i=0;i<28;i++){const a=i*2.399,r=1.3+(i%7)*.23,x=Math.cos(a)*r,z=Math.sin(a)*r;
  for(let j=0;j<2;j++){const blade=mesh(new THREE.ConeGeometry(.035,.25+(i%3)*.06,3),grass,[x+j*.07,.36,z]);blade.rotation.z=(j?1:-1)*.22;}
 }
 // Blue glass crystals and a few mushrooms add small scale cues.
 for(const [x,z]of[[-1.9,.3],[1.8,1.4],[-.9,-2.5]]){const crystal=mesh(new THREE.OctahedronGeometry(.17,0),mat('#88d5c0',{emissive:'#1d685b',emissiveIntensity:.35}),[x,.45,z],[.6,1.5,.65]);crystal.rotation.z=.2;}
 for(const [x,z]of[[-1.65,1.7],[1.7,-.8],[-2.1,1.4]]){mesh(new THREE.CylinderGeometry(.03,.035,.18,6),mat('#d4cdb1'),[x,.35,z]);mesh(new THREE.SphereGeometry(.14,10,6,0,Math.PI*2,0,Math.PI/2),mat('#b87560'),[x,.43,z],[1,.5,1]);}
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;const ctx=shadowCanvas.getContext('2d');const gradient=ctx.createRadialGradient(32,32,0,32,32,31);gradient.addColorStop(0,'#132e29bb');gradient.addColorStop(1,'#132e2900');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);const shadowTexture=new THREE.CanvasTexture(shadowCanvas);
 const shadows=[];
 const poses={paladin:[0,.72],archer:[-1.75,.05],mage:[1.73,.05]};
 const members=characters.map((c,index)=>{
  const spriteMaterial=new THREE.SpriteMaterial({map:finishes.get('original').get(c.id).smooth,transparent:true,alphaTest:.015,depthWrite:false,toneMapped:false});materials.add(spriteMaterial);
  const sprite=new THREE.Sprite(spriteMaterial);const height=c.id==='mage'?3.65:3.5;sprite.scale.set(height*440/640,height,1);sprite.center.set(.5,0);sprite.position.set(poses[c.id][0],.3,poses[c.id][1]);root.add(sprite);
  const shadowMaterial=new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,opacity:.8});materials.add(shadowMaterial);const shadow=mesh(new THREE.PlaneGeometry(1.2,.7),shadowMaterial,[sprite.position.x,.305,sprite.position.z]);shadow.rotation.x=-Math.PI/2;shadows.push(shadow);
  return{id:c.id,sprite,index,baseY:.3,height};
 });
 // Fireflies stay subtle, and pause together with the rest of the catalog.
 const dustGeometry=new THREE.BufferGeometry();geometries.add(dustGeometry);const points=[];for(let i=0;i<24;i++)points.push(Math.sin(i*8.1)*2.9,.6+(i%7)*.49,Math.cos(i*5.6)*2.2);
 dustGeometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
 const dustMaterial=new THREE.PointsMaterial({color:'#d5e9a6',size:.038,transparent:true,opacity:.6,depthWrite:false});materials.add(dustMaterial);const dust=new THREE.Points(dustGeometry,dustMaterial);root.add(dust);
 const state={member:member||(style==='illustrated'?'paladin':'party'),pixel:['medieval-pixel','hd2d'].includes(style),dusk:false,variant:'original'};
 function update(options){Object.assign(state,options);
  members.forEach((m,i)=>{const visible=state.variant!=='original'?i===0:state.member==='party'||state.member===m.id;m.sprite.visible=visible;shadows[i].visible=visible;
   m.sprite.material.map=(finishes.get(state.variant)||finishes.get('original')).get(m.id)[state.pixel?'pixel':'smooth'];m.sprite.material.needsUpdate=true;
   m.sprite.position.x=state.member==='party'?poses[m.id][0]:0;m.sprite.position.z=state.member==='party'?poses[m.id][1]:.6;
   shadows[i].position.x=m.sprite.position.x;shadows[i].position.z=m.sprite.position.z;
  });
  sun.intensity=state.dusk?1.0:3.5;sun.color.set(state.dusk?'#ffc48e':'#ffe6b5');moon.intensity=state.dusk?3.0:1.7;dustMaterial.opacity=state.dusk?.95:.5;
 }
 update({});let clock=0;
 return {scene,camera,root,angle:-.1,update,setLight(){},resize(aspect){camera.zoom=state.member==='party'?Math.min(1.14,aspect*.92):Math.min(1.28,aspect*1.35);},tick(delta,moving=true){if(!moving)return false;clock+=delta;members.forEach(m=>m.sprite.position.y=m.baseY+Math.sin(clock*1.8+m.index)*.012);dust.rotation.y=clock*.035;return true;},dispose(){materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());shadowTexture.dispose();}};
}
