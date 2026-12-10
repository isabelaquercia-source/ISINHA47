import * as T from 'three';
import {GLTFExporter} from 'archer-exporter';
import {createArcher,exportable} from 'archer-model';

const stage=document.querySelector('#stage');
const status=document.querySelector('#status');
const shoot=document.querySelector('#shoot');
const download=document.querySelector('#export');
const views=[...document.querySelectorAll('[data-view]')];
const preference=matchMedia('(prefers-reduced-motion: reduce)');
const poses={front:[0,.055],quarter:[-.44,.115],side:[-Math.PI/2,.075]};
const camera=new T.PerspectiveCamera(32,1,.1,60);
const target=new T.Vector3(.05,2.68,0);
const scene=new T.Scene();
const {root,pose}=createArcher();
scene.add(root);

function light(color,intensity,xyz){
  const lamp=new T.DirectionalLight(color,intensity);
  lamp.position.set(...xyz);
  scene.add(lamp);
}
scene.add(new T.HemisphereLight(0xffebc6,0x6d9383,.95));
light(0xffe5b1,1.91,[-4,7,5]);
light(0xffd589,2.65,[3,5,-5]);
light(0xbbddff,.40,[4,2,3]);

function pedestal(){
  function object(geometry,material,y){
    const mesh=new T.Mesh(geometry,material);
    mesh.position.y=y;
    scene.add(mesh);
    return mesh;
  }
  const stone=color=>new T.MeshStandardMaterial({color,roughness:1});
  object(new T.CylinderGeometry(1.94,2.04,.22,64),stone('#335a4a'),-.10);
  object(new T.CylinderGeometry(1.86,1.93,.039,64),stone('#6b8a69'),.012);
  object(new T.CylinderGeometry(2.02,1.95,.062,64),stone('#253d33'),-.203);
  const brass=new T.MeshBasicMaterial({color:'#a6aa72'});
  object(new T.RingGeometry(1.60,1.625,64),brass,.034).rotation.x=-Math.PI/2;
  object(new T.RingGeometry(1.69,1.697,64),brass,.034).rotation.x=-Math.PI/2;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const mark=object(new T.PlaneGeometry(.06,.06),brass,.036);
    mark.position.x=Math.sin(a)*1.733;
    mark.position.z=Math.cos(a)*1.733;
    mark.rotation.set(-Math.PI/2,0,a+Math.PI/4);
  }
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  const fade=ctx.createRadialGradient(64,64,5,64,64,63);
  fade.addColorStop(0,'rgba(16,35,27,.68)');
  fade.addColorStop(.65,'rgba(16,35,27,.29)');
  fade.addColorStop(1,'rgba(16,35,27,0)');
  ctx.fillStyle=fade;
  ctx.fillRect(0,0,128,128);
  const shadow=object(new T.PlaneGeometry(2.58,1.51),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false
  }),.037);
  shadow.rotation.x=-Math.PI/2;
}

function start(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.05;
  renderer.domElement.setAttribute('aria-hidden','true');
  stage.prepend(renderer.domElement);
  pedestal();
  let theta=poses.quarter[0], phi=poses.quarter[1], baseDistance=11.45;
  let zoom=1, shot=null;
  function updateCamera(){
    const distance=baseDistance*zoom;
    const radial=distance*Math.cos(phi);
    camera.position.set(target.x+Math.sin(theta)*radial,target.y+distance*Math.sin(phi),target.z+Math.cos(theta)*radial);
    camera.lookAt(target);
  }
  function resize(){
    const {width,height}=stage.getBoundingClientRect();
    if(!width||!height)return;
    const ratio=width/height;
    baseDistance=11.45*Math.max(1,.78/ratio);
    camera.aspect=ratio;
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    updateCamera();
  }
  const resizeObserver=new ResizeObserver(resize);
  resizeObserver.observe(stage);
  resize();
  function select(view){
    for(const button of views)button.setAttribute('aria-pressed',String(button.dataset.view===view));
    if(view){
      [theta,phi]=poses[view];
      zoom=1;
    }
    updateCamera();
  }
  for(const button of views)button.addEventListener('click',()=>select(button.dataset.view));

  function orbit(x,y){
    theta+=x;
    phi=T.MathUtils.clamp(phi+y,-.28,1.35);
    select(null);
  }
  function changeZoom(amount){
    zoom=T.MathUtils.clamp(zoom*Math.exp(amount),.58,1.65);
    select(null);
  }
  const canvas=renderer.domElement;
  const pointers=new Map();
  function pinchDistance(){
    const [a,b]=pointers.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||pointers.size===2)return;
    if(pointers.size&&(e.pointerType!=='touch'||pointers.values().next().value.type!=='touch'))return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,type:e.pointerType});
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    const pointer=pointers.get(e.pointerId);
    if(!pointer)return;
    const pinching=pointers.size===2;
    const previous=pinching?pinchDistance():0;
    if(!pinching)orbit((pointer.x-e.clientX)*.009,(e.clientY-pointer.y)*.009);
    pointer.x=e.clientX;pointer.y=e.clientY;
    if(pinching){
      const distance=pinchDistance();
      if(previous>0&&distance>0)changeZoom(Math.log(previous/distance));
    }
  });
  canvas.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    changeZoom(e.deltaY*.001);
  },{passive:false});
  stage.addEventListener('keydown',e=>{
    if(e.target!==stage)return;
    const angles={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]};
    if(angles[e.key])orbit(...angles[e.key]);
    else if(e.key==='+'||e.key==='=')changeZoom(-.12);
    else if(e.key==='-')changeZoom(.12);
    else return;
    e.preventDefault();
  });
  shoot.addEventListener('click',()=>{
    shot=performance.now();
    shoot.disabled=true;
    status.textContent='Armando o arco…';
  });
  download.addEventListener('click',async()=>{
    download.disabled=true;
    status.textContent='Preparando o GLB…';
    let copy;
    try{
      pose();
      copy=exportable(root);
      const buffer=await new GLTFExporter().parseAsync(copy,{binary:true});
      const url=URL.createObjectURL(new Blob([buffer],{type:'model/gltf-binary'}));
      const link=document.createElement('a');
      link.href=url;link.download='lino-ponta-de-folha.glb';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),10_000);
      status.textContent='Modelo GLB exportado.';
    }catch(error){
      console.error(error);
      status.textContent='Não foi possível exportar o modelo.';
    }finally{
      if(copy){
        const materials=new Set();
        copy.traverse(object=>{
          if(!object.isMesh)return;
          if(object.material.isMeshStandardMaterial)materials.add(object.material);
        });
        for(const material of materials)material.dispose();
      }
      download.disabled=false;
    }
  });
  const zero=performance.now();
  let launched=false;
  renderer.setAnimationLoop(now=>{
    const idle=preference.matches?0:(now-zero)/1000;
    if(shot===null)pose(idle);
    else{
      const t=(now-shot)/1000;
      if(t<.70)pose(idle,T.MathUtils.smoothstep(t,0,.70));
      else if(t<1.48){
        if(!launched){status.textContent='Flecha lançada!';launched=true;}
        pose(idle,1-T.MathUtils.smoothstep(t,.70,1.36),t<1.24?t-.70:-1);
      }else{
        shot=null;launched=false;shoot.disabled=false;
        pose(idle);
      }
    }
    renderer.render(scene,camera);
  });
  shoot.disabled=download.disabled=false;
  status.textContent='Pronto para explorar.';
}

try{start();}
catch(error){
  console.error(error);
  document.querySelector('#fallback').hidden=false;
  status.textContent='Arte e downloads disponíveis.';
}
