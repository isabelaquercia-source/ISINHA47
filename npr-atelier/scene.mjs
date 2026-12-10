import * as THREE from 'three';
import {palettes} from './styles.mjs';

const vertex = `
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
varying vec2 vUv;
void main(){
 vec4 mv = modelViewMatrix * vec4(position,1.0);
 vNormal = normalize(normalMatrix * normal);
 vView = -mv.xyz;
 vWorld = (modelMatrix * vec4(position,1.0)).xyz;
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
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
varying vec2 vUv;
float noise(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float smoothNoise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(noise(i),noise(i+vec2(1.,0.)),f.x),mix(noise(i+vec2(0.,1.)),noise(i+vec2(1.)),f.x),f.y);}
void main(){
 vec3 n = normalize(vNormal);
 float d = dot(n,normalize(uLight));
 float lit = max(d,0.0);
 float shade = .45 + .55*lit;
 if(uCel>.5) shade = d>.55 ? 1.0 : (d>-.08 ? .71 : .36);
 vec3 col = uColor * shade;
 if(uMode==1.0) col = uColor * (.20+.48*lit);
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
 return new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{uColor:{value:new THREE.Color(color)},uLight:{value:new THREE.Vector3(-2,3,4)},uMode:{value:mode},uCel:{value:['cel','combo','lab'].includes(style)?1:0},uRim:{value:['rim','combo','lab'].includes(style)?1:0},uPaint:{value:getPaint()}}});
}
function spriteTexture(){
 const rows=[
 '.......oo..........oo.......','.......odo........odo.......','.......oddo......oddo.......','.......odddoooooodddo.......','.......oooooooooooooo.......','......oooooooooooooooo......','.....oooooooooooooooooo.....','.....ooodoooooooooodooo.....','.....oookkooooooookkooo.....','.....ooowwoooooooowwooo.....','......owwwwokowwwwwo........','.......wwwwkkkwwwww.........','........wwwwkwwwww..........','.........owwwwwoo...........','........oowwwwoooo..........','.......ooowwwwooooo.........','.......ooowwwwooooo...ooo....','......oooowwwwooooo..ooooo...','......oooowwwwooooo.oooooo...','......oooowwwwooooooooooo...','......oooowwwwoooooooooww...','......oooowwwwooooooowwww...','.......oowwwwwwoooowwwww....','.......ooddooddoooowwwww....','.......ooddooddoo...www.....','........kk...kk.............'
 ];
 const c=document.createElement('canvas');c.width=28;c.height=30;const ctx=c.getContext('2d');const colors={o:'#e18c44',d:'#a65531',w:'#f8e2b2',k:'#27342c'};
 rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(colors[v]){ctx.fillStyle=colors[v];ctx.fillRect(x,y+2,1,1);}}));
 const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.colorSpace=THREE.SRGBColorSpace;return t;
}
let spriteMap;
export function createStudy(style){
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(34,1,.1,100);camera.position.set(4,2.6,6);camera.lookAt(0,1.1,0);
 const ambient=new THREE.HemisphereLight('#fff4d2','#403452',2.6);scene.add(ambient);
 const light=new THREE.DirectionalLight('#fff2d0',4);light.position.set(-3,5,6);scene.add(light);
 const backlight=new THREE.DirectionalLight('#c6c7ff',2);backlight.position.set(4,3,-4);scene.add(backlight);
 const root=new THREE.Group();scene.add(root);root.rotation.y=-.33;
 const character=new THREE.Group();root.add(character);
 const materials=[];const outlines=[];const colored=[];
 const colors=palettes.amber;
 const sphere=style==='flat'?geometries.low:geometries.sphere;
 function piece(geo,scale,pos,color=0,outline=true,rot=null,parent=character){
  const mat=material(style,colors[color]);materials.push(mat);
  const mesh=new THREE.Mesh(geo,mat);mesh.scale.set(...scale);mesh.position.set(...pos);if(rot)mesh.rotation.set(...rot);parent.add(mesh);colored.push({mat,color});
  if(outline){const hull=new THREE.Mesh(geo,style==='sumie'?paperInk:ink);hull.scale.setScalar(style==='sumie'?1.045:1.035);mesh.add(hull);outlines.push(hull);hull.visible=['outline','combo','lab','sumie'].includes(style);}
  return mesh;
 }
 // A single original, expressive sculptural fox, shared by all material studies.
 piece(sphere,[.59,.84,.49],[0,1.04,0]);
 piece(sphere,[.44,.66,.16],[0,1.08,.40],1);
 piece(sphere,[.24,.37,.28],[-.40,.49,.20]);piece(sphere,[.24,.37,.28],[.40,.49,.20]);
 piece(sphere,[.22,.13,.33],[-.34,.31,.40],2);piece(sphere,[.22,.13,.33],[.34,.31,.40],2);
 piece(sphere,[.79,.65,.57],[0,1.94,.03]);
 piece(geometries.cone,[.45,.89,.36],[-.48,2.58,-.02],0,true,[0,.15,.23]);
 piece(geometries.cone,[.45,.89,.36],[.48,2.58,-.02],0,true,[0,-.15,-.23]);
 piece(geometries.cone,[.24,.56,.12],[-.49,2.61,.16],2,false,[0,.15,.23]);
 piece(geometries.cone,[.24,.56,.12],[.49,2.61,.16],2,false,[0,-.15,-.23]);
 piece(sphere,[.40,.30,.25],[-.32,1.73,.43],1);piece(sphere,[.40,.30,.25],[.32,1.73,.43],1);
 piece(sphere,[.18,.15,.15],[0,1.76,.68],2);
 piece(sphere,[.075,.105,.043],[-.33,2.03,.56],2,false);piece(sphere,[.075,.105,.043],[.33,2.03,.56],2,false);
 piece(sphere,[.022,.033,.02],[-.35,2.065,.60],1,false);piece(sphere,[.022,.033,.02],[.31,2.065,.60],1,false);
 const tail=new THREE.Group();tail.position.set(.61,.61,-.25);tail.rotation.z=-.48;character.add(tail);
 piece(sphere,[.40,.72,.42],[.06,.35,0],0,true,null,tail);piece(sphere,[.30,.41,.32],[.06,.94,.01],1,true,null,tail);
 // Three-dimensional display plinth and small satellite stones.
 const baseMat=new THREE.MeshStandardMaterial({color:style==='hd2d'?'#657a69':'#6d7960',roughness:.95,metalness:0});
 const base=new THREE.Mesh(new THREE.CylinderGeometry(1.62,1.37,.22,style==='hd2d'?8:64),baseMat);base.position.y=.10;root.add(base);
 const edge=new THREE.Mesh(new THREE.CylinderGeometry(1.43,1.51,.11,64),new THREE.MeshStandardMaterial({color:'#3d4936',roughness:.9}));edge.position.y=-.04;root.add(edge);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(1.48,.009,6,80),new THREE.MeshBasicMaterial({color:'#c4d49e',transparent:true,opacity:.55}));ring.rotation.x=Math.PI/2;ring.position.y=.219;root.add(ring);
 for(const [x,z,s] of [[-1.04,.54,.14],[.94,.88,.12],[-1.12,-.49,.18]]){const stone=new THREE.Mesh(geometries.crystal,new THREE.MeshStandardMaterial({color:'#bdd394',roughness:.7}));stone.scale.set(s,s*1.5,s);stone.position.set(x,.23+s,z);root.add(stone);}
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;const sc=shadowCanvas.getContext('2d');const grad=sc.createRadialGradient(32,32,0,32,32,30);grad.addColorStop(0,'#111c15bb');grad.addColorStop(1,'#111c1500');sc.fillStyle=grad;sc.fillRect(0,0,64,64);
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.3,1.7),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.221;root.add(shadow);
 if(style==='hd2d'){
  character.visible=false;
  spriteMap ||= spriteTexture();const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:spriteMap,transparent:true,alphaTest:.1}));sprite.scale.set(2.23,2.39,1);sprite.position.set(0,1.42,.1);root.add(sprite);
  for(const [x,z,s] of [[-1,-.6,.7],[1,-.7,.55],[-1.15,.4,.35]]){
   const tree=new THREE.Group();const trunk=new THREE.Mesh(new THREE.BoxGeometry(.1,.5,.1),new THREE.MeshStandardMaterial({color:'#685844'}));tree.add(trunk);
   for(let i=0;i<3;i++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.42-i*.07,.65,5),new THREE.MeshStandardMaterial({color:['#3b6a58','#5a8b68','#88ad70'][i],flatShading:true}));leaf.position.y=.45+i*.25;tree.add(leaf);}tree.position.set(x,.35,z);tree.scale.setScalar(s);root.add(tree);
  }
 }
 function setLight(angle){light.position.set(Math.sin(angle)*6,4,Math.cos(angle)*6);const v=light.position.clone().normalize().transformDirection(camera.matrixWorldInverse);materials.forEach(m=>{if(m.uniforms)m.uniforms.uLight.value.copy(v);});}
 function update(options){
  if(options.palette){colored.forEach(({mat,color})=>{const c=palettes[options.palette][color];if(mat.uniforms)mat.uniforms.uColor.value.set(c);else mat.color.set(c);});}
  materials.forEach(m=>{if(m.uniforms){if('cel'in options)m.uniforms.uCel.value=+options.cel;if('rim'in options)m.uniforms.uRim.value=+options.rim;}});
  if('outline'in options)outlines.forEach(o=>o.visible=options.outline);
 }
 camera.updateMatrixWorld();setLight(-Math.PI/4);
 return {scene,camera,root,character,update,setLight,angle:-.33,dispose(){materials.forEach(m=>m.dispose());scene.traverse(o=>{if(o.isMesh&&o.material&&!materials.includes(o.material)&&o.material!==ink&&o.material!==paperInk){if(o.material.map&&o.material.map!==spriteMap)o.material.map.dispose();o.material.dispose();if(!Object.values(geometries).includes(o.geometry))o.geometry.dispose();}});}};
}

// All thumbnails share one WebGL context; only visible studies are rendered.
export class GalleryRenderer{
 constructor(){this.views=new Map();this.paused=matchMedia('(prefers-reduced-motion: reduce)').matches;this.last=0;this.running=false;this.frame=0;this.renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});this.renderer.setPixelRatio(1);this.renderer.setClearColor(0,0);this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.25;this.observer=new IntersectionObserver(entries=>{entries.forEach(e=>{const v=this.views.get(e.target);if(v)v.visible=e.isIntersecting;});},{rootMargin:'70px'});this.resizeObserver=new ResizeObserver(entries=>{entries.forEach(e=>{const v=this.views.get(e.target);if(v)v.dirty=true;});});document.addEventListener('visibilitychange',()=>{this.last=0;});}
 add(el,style){const study=createStudy(style);const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');el.append(canvas);const view={el,canvas,ctx:canvas.getContext('2d'),study,style,visible:false,dirty:true,dragging:false,lastDraw:0};this.views.set(el,view);this.observer.observe(el);this.resizeObserver.observe(el);
  let startX=0,startAngle=0;el.addEventListener('pointerdown',e=>{if(e.button!==0)return;startX=e.clientX;startAngle=study.angle;view.dragging=true;el.classList.add('dragging');el.setPointerCapture(e.pointerId);});
  el.addEventListener('pointermove',e=>{if(!view.dragging)return;study.angle=startAngle+(e.clientX-startX)*.012;view.dirty=true;});
  const release=()=>{view.dragging=false;el.classList.remove('dragging');};el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
  el.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();study.angle+=e.key==='ArrowLeft'?-.15:.15;view.dirty=true;}});return view;
 }
 remove(el){const v=this.views.get(el);if(!v)return;this.observer.unobserve(el);this.resizeObserver.unobserve(el);v.study.dispose();this.views.delete(el);}
 render(time){if(!this.running)return;this.frame=requestAnimationFrame(t=>this.render(t));if(document.hidden){this.last=0;return;}const delta=this.last?Math.min((time-this.last)/1000,.05):0;this.last=time;
  for(const v of this.views.values()){
   if(!v.visible||v.el.closest('[hidden]')||(!v.el.getClientRects().length))continue;
   if(!this.paused&&!v.dragging){v.study.angle+=delta*.18;v.dirty=true;}
   if(!v.dirty||time-v.lastDraw<(v.style==='combo'||v.style==='lab'?40:80))continue;
   const rect=v.el.getBoundingClientRect();if(rect.width<1||rect.height<1)continue;
   const ratio=Math.min(devicePixelRatio,1.5);const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio);
   if(v.canvas.width!==w||v.canvas.height!==h){v.canvas.width=w;v.canvas.height=h;}
   this.renderer.setSize(w,h,false);v.study.camera.aspect=w/h;v.study.camera.updateProjectionMatrix();v.study.root.rotation.y=v.study.angle;
   this.renderer.render(v.study.scene,v.study.camera);v.ctx.clearRect(0,0,w,h);v.ctx.drawImage(this.renderer.domElement,0,0);v.dirty=false;v.lastDraw=time;
  }
 }
 start(){if(!this.running){this.running=true;this.frame=requestAnimationFrame(t=>this.render(t));}}
 invalidate(){this.views.forEach(v=>v.dirty=true);}
}
