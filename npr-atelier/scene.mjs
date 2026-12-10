import * as THREE from 'three';
import {palettes} from './styles.mjs';
import {createMedievalStudy,prepareCharacters} from './medieval.mjs';
import {buildHero,studyCharacters,heroPalettes} from './models.mjs';
import {preparePaladin,createPaladin} from './paladin.mjs';

await Promise.all([prepareCharacters(),preparePaladin()]);

const vertex = `
#include <common>
#include <skinning_pars_vertex>
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
varying vec2 vUv;
void main(){
 #include <skinbase_vertex>
 #include <beginnormal_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 mv = modelViewMatrix * vec4(transformed,1.0);
 vNormal = normalize(normalMatrix * objectNormal);
 vView = -mv.xyz;
 vWorld = (modelMatrix * vec4(transformed,1.0)).xyz;
 vUv = uv;
 gl_Position = projectionMatrix * mv;
}`;
const fragment = `
uniform vec3 uColor;
uniform vec3 uLight;
uniform float uMode;
uniform float uCel;
uniform float uRim;
uniform sampler2D uPaint;
uniform sampler2D uMap;
uniform float uUseMap;
uniform sampler2D uNormalMap;
uniform vec2 uNormalScale;
uniform float uUseNormalMap;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
varying vec2 vUv;
float noise(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float smoothNoise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(noise(i),noise(i+vec2(1.,0.)),f.x),mix(noise(i+vec2(0.,1.)),noise(i+vec2(1.)),f.x),f.y);}
// Three.js' derivative tangent frame: the uploaded GLB has no tangent attribute.
mat3 tangentFrame(vec3 eyePosition,vec3 surfaceNormal,vec2 texcoord){
 vec3 q0=dFdx(eyePosition),q1=dFdy(eyePosition);
 vec2 st0=dFdx(texcoord),st1=dFdy(texcoord);
 vec3 q1perp=cross(q1,surfaceNormal),q0perp=cross(surfaceNormal,q0);
 vec3 T=q1perp*st0.x+q0perp*st1.x;
 vec3 B=q1perp*st0.y+q0perp*st1.y;
 float det=max(dot(T,T),dot(B,B));
 float scale=det==0.0?0.0:inversesqrt(det);
 return mat3(T*scale,B*scale,surfaceNormal);
}
void main(){
 vec3 n = normalize(vNormal);
 if(uUseNormalMap>.5){
  vec3 mapN=texture2D(uNormalMap,vUv).xyz*2.0-1.0;
  mapN.xy*=uNormalScale;
  n=normalize(tangentFrame(-vView,n,vUv)*mapN);
 }
 float d = dot(n,normalize(uLight));
 float lit = max(d,0.0);
 float shade = .45 + .55*lit;
 if(uCel>.5) shade = d>.55 ? 1.0 : (d>-.08 ? .71 : .36);
 vec3 base = uColor;
 if(uUseMap>.5) base *= texture2D(uMap,vUv).rgb;
 vec3 col = base * shade;
 if(uMode==1.0) col = base * (.20+.48*lit);
 if(uMode==2.0){
   vec3 facen=normalize(cross(dFdx(vView),dFdy(vView)));
   float faceLit=max(dot(facen,normalize(uLight)),0.0);
   col=uColor*(.42+.58*faceLit);
 }
 if(uMode==3.0){
   vec2 p=gl_FragCoord.xy;
   float shadow=1.0-lit;
   float lines=step(.76,fract((p.x+p.y)*.105));
   float crosslines=step(.8,fract((p.x-p.y)*.105));
   float ink=lines*step(.23,shadow)+crosslines*step(.64,shadow);
   col=mix(vec3(.90,.84,.69),vec3(.13,.14,.12),clamp(ink*.85+shadow*.07,0.,1.));
 }
 if(uMode==4.0){
   vec2 cell=fract(gl_FragCoord.xy/7.0)-.5;
   float radius=.06+.39*(1.0-lit);
   float dotInk=1.0-smoothstep(radius-.04,radius+.04,length(cell));
   col=mix(vec3(.94,.94,.91),vec3(.075,.09,.11),dotInk);
 }
 if(uMode==5.0){
   vec3 paint=texture2D(uPaint,vUv).rgb;
   col = uColor * paint * (.58 + .52*lit);
 }
 if(uMode==6.0){
   float grain=smoothNoise(vWorld.xy*15.0)+smoothNoise(vWorld.yz*32.0)*.3;
   float wash=smoothstep(.15,.8,lit+grain*.28);
   col=mix(vec3(.10,.14,.12),vec3(.88,.87,.76),wash);
   col-=noise(gl_FragCoord.xy)*.045;
 }
 if(uRim>.5){
   float fres=pow(1.0-max(dot(n,normalize(vView)),0.0),2.4);
   col+=vec3(.45,.32,.75)*fres*1.8;
 }
 gl_FragColor=vec4(col,1.0);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const geometries = {
 sphere:new THREE.SphereGeometry(1,24,16),low:new THREE.IcosahedronGeometry(1,1),
 cone:new THREE.ConeGeometry(1,1,4),cylinder:new THREE.CylinderGeometry(1,1,1,48),
 cube:new THREE.BoxGeometry(1,1,1),crystal:new THREE.OctahedronGeometry(1,0)
};
const ink = new THREE.MeshBasicMaterial({color:'#19231e',side:THREE.BackSide});
const importedInk=new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:`
 #include <common>
 #include <skinning_pars_vertex>
 void main(){
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  transformed+=normalize(objectNormal)*.004;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.0);
 }`,fragmentShader:'void main(){gl_FragColor=vec4(.035,.045,.06,1.0);}'});
const paperInk = new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:`varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`varying vec3 pos;void main(){float n=fract(sin(dot(floor(pos.xy*27.),vec2(12.9898,78.233)))*43758.5453);if(n<.13)discard;gl_FragColor=vec4(.10,.15,.12,1.);}`});
let paintTexture;
function getPaint(){
 if(paintTexture)return paintTexture;
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');
 ctx.fillStyle='#c8c2a0';ctx.fillRect(0,0,256,256);
 let seed=178;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<950;i++){const x=rand()*256,y=rand()*256;ctx.save();ctx.translate(x,y);ctx.rotate(-.6+rand()*.8);ctx.globalAlpha=.05+rand()*.16;ctx.fillStyle=['#fff4c9','#eef4cd','#756d48','#a7b195','#f8dfa2'][i%5];ctx.beginPath();ctx.ellipse(0,0,7+rand()*35,1+rand()*5,0,0,Math.PI*2);ctx.fill();ctx.restore();}
 paintTexture=new THREE.CanvasTexture(c);paintTexture.colorSpace=THREE.SRGBColorSpace;return paintTexture;
}
function material(style,color){
 if(style==='pbr')return new THREE.MeshStandardMaterial({color,roughness:.38,metalness:.15});
 const mode={rim:1,flat:2,hatching:3,halftone:4,painted:5,sumie:6}[style]||0;
 return new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{uColor:{value:new THREE.Color(color)},uLight:{value:new THREE.Vector3(-2,3,4)},uMode:{value:mode},uCel:{value:['cel','combo','lab','uploaded'].includes(style)?1:0},uRim:{value:['rim','combo','lab','uploaded'].includes(style)?1:0},uPaint:{value:getPaint()},uMap:{value:null},uUseMap:{value:0},uNormalMap:{value:null},uNormalScale:{value:new THREE.Vector2(1,1)},uUseNormalMap:{value:0}}});
}
export function createStudy(style,member=studyCharacters[style]){
 if(['illustrated','medieval-hd','medieval-pixel','hd2d'].includes(style))return createMedievalStudy(style,member);
 member ||= 'paladin';
 const imported=member==='paladin';
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(34,1,.1,100);camera.position.set(4,2.9,6);camera.lookAt(0,1.8,0);
 if(imported){camera.position.set(.1,2.5,8.4);camera.lookAt(0,2,0);}
 const ambient=new THREE.HemisphereLight('#fff4d2','#403452',2.6);scene.add(ambient);
 const light=new THREE.DirectionalLight('#fff2d0',4);light.position.set(-3,5,6);scene.add(light);
 const backlight=new THREE.DirectionalLight('#c6c7ff',2);backlight.position.set(4,3,-4);scene.add(backlight);
 const root=new THREE.Group();scene.add(root);root.rotation.y=-.33;
 const character=new THREE.Group();root.add(character);
 const materials=[];const outlines=[];const colored=[];
 let animation;
 const colors=style==='lab'?palettes.amber:heroPalettes[member];
 const sphere=style==='flat'?geometries.low:geometries.sphere;
 function piece(geo,scale,pos,color=0,outline=true,rot=null,parent=character){
  const mat=material(style,colors[color]||color);materials.push(mat);
  const mesh=new THREE.Mesh(geo,mat);mesh.scale.set(...scale);mesh.position.set(...pos);if(rot)mesh.rotation.set(...rot);parent.add(mesh);if(Number.isInteger(color))colored.push({mat,color});
  if(outline){const hull=new THREE.Mesh(geo,style==='sumie'?paperInk:ink);hull.scale.setScalar(style==='sumie'?1.045:1.035);mesh.add(hull);outlines.push(hull);hull.visible=['outline','combo','lab','sumie'].includes(style);}
  return mesh;
 }
 if(imported){
  animation=createPaladin();const model=animation.model;character.add(model);
  const meshes=[];model.traverse(o=>{if(o.isMesh)meshes.push(o);});
  for(const mesh of meshes){
   const source=mesh.material;
   const mat=style==='pbr'?source.clone():material(style,source.color);
   if(mat.uniforms){mat.uniforms.uMap.value=source.map;mat.uniforms.uUseMap.value=source.map?1:0;mat.uniforms.uNormalMap.value=source.normalMap;mat.uniforms.uUseNormalMap.value=source.normalMap?1:0;if(source.normalScale)mat.uniforms.uNormalScale.value.copy(source.normalScale);}
   mesh.material=mat;materials.push(mat);
   const hull=mesh.isSkinnedMesh?new THREE.SkinnedMesh(mesh.geometry,importedInk):new THREE.Mesh(mesh.geometry,importedInk);
   if(mesh.isSkinnedMesh)hull.bind(mesh.skeleton,mesh.bindMatrix);
   hull.frustumCulled=false;mesh.add(hull);outlines.push(hull);
   hull.visible=['outline','combo','uploaded'].includes(style);
  }
 }else buildHero(member,piece,geometries,sphere);
 // Three-dimensional display plinth and small satellite stones.
 const baseMat=new THREE.MeshStandardMaterial({color:style==='hd2d'?'#657a69':'#6d7960',roughness:.95,metalness:0});
 const base=new THREE.Mesh(new THREE.CylinderGeometry(1.62,1.37,.22,style==='hd2d'?8:64),baseMat);base.position.y=.10;root.add(base);
 const edge=new THREE.Mesh(new THREE.CylinderGeometry(1.43,1.51,.11,64),new THREE.MeshStandardMaterial({color:'#3d4936',roughness:.9}));edge.position.y=-.04;root.add(edge);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(1.48,.009,6,80),new THREE.MeshBasicMaterial({color:'#c4d49e',transparent:true,opacity:.55}));ring.rotation.x=Math.PI/2;ring.position.y=.219;root.add(ring);
 for(const [x,z,s] of [[-1.04,.54,.14],[.94,.88,.12],[-1.12,-.49,.18]]){const stone=new THREE.Mesh(geometries.crystal,new THREE.MeshStandardMaterial({color:'#bdd394',roughness:.7}));stone.scale.set(s,s*1.5,s);stone.position.set(x,.23+s,z);root.add(stone);}
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;const sc=shadowCanvas.getContext('2d');const grad=sc.createRadialGradient(32,32,0,32,32,30);grad.addColorStop(0,'#111c15bb');grad.addColorStop(1,'#111c1500');sc.fillStyle=grad;sc.fillRect(0,0,64,64);
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.3,1.7),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.221;root.add(shadow);
 function setLight(angle){light.position.set(Math.sin(angle)*6,4,Math.cos(angle)*6);const v=light.position.clone().normalize().transformDirection(camera.matrixWorldInverse);materials.forEach(m=>{if(m.uniforms)m.uniforms.uLight.value.copy(v);});}
 function update(options){
  if(options.palette){colored.forEach(({mat,color})=>{const c=palettes[options.palette][color];if(mat.uniforms)mat.uniforms.uColor.value.set(c);else mat.color.set(c);});}
  materials.forEach(m=>{if(m.uniforms){if('cel'in options)m.uniforms.uCel.value=+options.cel;if('rim'in options)m.uniforms.uRim.value=+options.rim;}});
  if('outline'in options)outlines.forEach(o=>o.visible=options.outline);
 }
 camera.updateMatrixWorld();setLight(-Math.PI/4);
 return {scene,camera,root,character,update,setLight,tick:animation?.tick,angle:imported?-.12:-.33,resize(aspect){if(imported){const {minY,maxY}=animation.frame;const target=(minY+maxY)/2;camera.position.set(.1,target+.5,8.4*Math.max(1,(maxY-minY)/4.2));camera.lookAt(0,target,0);camera.zoom=1.05*Math.min(1,aspect/.85);}},dispose(){animation?.dispose();materials.forEach(m=>m.dispose());scene.traverse(o=>{if(o.isMesh&&o.material&&!materials.includes(o.material)&&o.material!==ink&&o.material!==paperInk&&o.material!==importedInk){if(o.material.map)o.material.map.dispose();o.material.dispose();}if(o.isMesh&&!Object.values(geometries).includes(o.geometry))o.geometry.dispose();});}};
}

// All thumbnails share one WebGL context; only visible studies are rendered.
export class GalleryRenderer{
 constructor(){this.views=new Map();this.paused=matchMedia('(prefers-reduced-motion: reduce)').matches;this.last=0;this.running=false;this.frame=0;this.renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});this.renderer.setPixelRatio(1);this.renderer.setClearColor(0,0);this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.25;this.observer=new IntersectionObserver(entries=>{entries.forEach(e=>{const v=this.views.get(e.target);if(v)v.visible=e.isIntersecting;});},{rootMargin:'70px'});this.resizeObserver=new ResizeObserver(entries=>{entries.forEach(e=>{const v=this.views.get(e.target);if(v)v.dirty=true;});});document.addEventListener('visibilitychange',()=>{this.last=0;});}
 add(el,style,member){const study=createStudy(style,member);const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');el.append(canvas);const view={el,canvas,ctx:canvas.getContext('2d'),study,style,visible:false,dirty:true,dragging:false,lastDraw:0};this.views.set(el,view);this.observer.observe(el);this.resizeObserver.observe(el);
  let startX=0,startAngle=0;el.addEventListener('pointerdown',e=>{if(e.button!==0)return;startX=e.clientX;startAngle=study.angle;view.dragging=true;el.classList.add('dragging');el.setPointerCapture(e.pointerId);});
  el.addEventListener('pointermove',e=>{if(!view.dragging)return;study.angle=startAngle+(e.clientX-startX)*.012;view.dirty=true;});
  const release=()=>{view.dragging=false;el.classList.remove('dragging');};el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
  el.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();study.angle+=e.key==='ArrowLeft'?-.15:.15;view.dirty=true;}});return view;
 }
 remove(el){const v=this.views.get(el);if(!v)return;this.observer.unobserve(el);this.resizeObserver.unobserve(el);v.study.dispose();this.views.delete(el);}
 render(time){if(!this.running)return;this.frame=requestAnimationFrame(t=>this.render(t));if(document.hidden){this.last=0;return;}const delta=this.last?Math.min((time-this.last)/1000,.05):0;this.last=time;
  for(const v of this.views.values()){
   if(!v.visible||v.el.closest('[hidden]')||(!v.el.getClientRects().length))continue;
   if(v.study.tick?.(delta,!this.paused&&!v.dragging))v.dirty=true;
   if(!this.paused&&!v.dragging){v.study.angle+=delta*.18;v.dirty=true;}
   if(!v.dirty||time-v.lastDraw<(v.style==='combo'||v.style==='lab'?40:80))continue;
   const rect=v.el.getBoundingClientRect();if(rect.width<1||rect.height<1)continue;
   const ratio=Math.min(devicePixelRatio,1.5);const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio);
   if(v.canvas.width!==w||v.canvas.height!==h){v.canvas.width=w;v.canvas.height=h;}
   this.renderer.setSize(w,h,false);v.study.camera.aspect=w/h;v.study.resize?.(w/h);v.study.camera.updateProjectionMatrix();v.study.root.rotation.y=v.study.angle;
   this.renderer.render(v.study.scene,v.study.camera);v.ctx.clearRect(0,0,w,h);v.ctx.drawImage(this.renderer.domElement,0,0);v.dirty=false;v.lastDraw=time;
  }
 }
 start(){if(!this.running){this.running=true;this.frame=requestAnimationFrame(t=>this.render(t));}}
 invalidate(){this.views.forEach(v=>v.dirty=true);}
}
