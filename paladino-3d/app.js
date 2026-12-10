const $=id=>document.getElementById(id),stage=$('stage');
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0xe9eddf,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','Paladino 3D. Arraste ou use as setas para girar.');stage.insertBefore(renderer.domElement,stage.firstChild);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.05,100);
scene.add(new T.HemisphereLight(0xfff4df,0x708490,2));const sun=new T.DirectionalLight(0xfff6e2,2.5);sun.position.set(-3,6,5);scene.add(sun);
const fill=new T.DirectionalLight(0xb9d5ee,1.5);fill.position.set(4,3,-3);scene.add(fill);
const floor=new T.Mesh(new T.CylinderGeometry(1.3,1.33,.065,80),new T.MeshStandardMaterial({color:0xdce2d2,roughness:.9}));floor.position.y=-.06;scene.add(floor);
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;const sx=shadowCanvas.getContext('2d'),grad=sx.createRadialGradient(64,64,5,64,64,64);grad.addColorStop(0,'rgba(26,43,43,.32)');grad.addColorStop(1,'rgba(26,43,43,0)');sx.fillStyle=grad;sx.fillRect(0,0,128,128);
const shadow=new T.Mesh(new T.PlaneGeometry(2.5,2.5),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.021;scene.add(shadow);
const studies=[{id:'original',title:'Textura original',description:'A pintura que veio no seu arquivo, sem uma nova luz por cima.'},{id:'anime',title:'Anime + contorno',description:'Sua textura com sombras em faixas, contorno escuro e luz de recorte.'},{id:'cel',title:'Cel-shading',description:'Sombras em três tons, sem contorno, para comparar só a luz.'}];
let modelId='painted',mode='anime',model=null,width=1,height=1,yaw=.14,pitch=.04,zoom=1,face=false,auto=false,comparing=false,busy=true;
const cache=new Map();
const cards=studies.map(s=>{const b=document.createElement('button');b.className='study';b.dataset.mode=s.id;b.setAttribute('aria-pressed',String(s.id===mode));b.innerHTML=`<img width="500" height="400" alt="Seu paladino — ${s.title}"><div><h3>${s.title}</h3><p>${s.description}</p></div>`;b.onclick=()=>chooseStyle(s.id);$('styles').append(b);return b;});
function chooseStyle(id){mode=id;const s=studies.find(s=>s.id===id)||{title:'Luz suave',description:'A textura original sob iluminação contínua, com reflexos discretos.'};$('style-title').textContent=s.title;$('style-description').textContent=s.description;$('compare-label').textContent=s.title.toUpperCase();cards.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===id)));$('soft').setAttribute('aria-pressed',String(id==='soft'));$('outline').disabled=id!=='anime';draw();}
function updateCamera(){const frame=model.frame(width/height,face),d=frame.distance/zoom;camera.aspect=width/height;camera.position.set(frame.target.x+Math.sin(yaw)*d*Math.cos(pitch),frame.target.y+Math.sin(pitch)*d,Math.cos(yaw)*d*Math.cos(pitch));camera.lookAt(frame.target);camera.updateProjectionMatrix();camera.updateMatrixWorld();}
function draw(){if(busy||!model)return;updateCamera();renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);renderer.clear();if(comparing){renderer.setScissorTest(true);renderer.setScissor(0,0,width/2,height);model.style('original',camera);renderer.render(scene,camera);renderer.setScissor(width/2,0,width/2,height);model.style(mode,camera,Number($('outline').value));renderer.render(scene,camera);renderer.setScissorTest(false);}else{model.style(mode,camera,Number($('outline').value));renderer.render(scene,camera);}}
function resize(){if(busy)return;const css=getComputedStyle(stage);width=stage.clientWidth;height=stage.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);renderer.setSize(width,height,false);draw();}
new ResizeObserver(resize).observe(stage);
function bytes(base64){return Uint8Array.from(atob(base64),c=>c.charCodeAt(0)).buffer;}
async function loadModel(id){
 if(busy&&model)return;
 busy=true;$('loading').hidden=false;$('loading').textContent='Abrindo seu paladino…';document.querySelectorAll('button,select,input').forEach(b=>b.disabled=true);
 try{
  if(!cache.has(id)){const gltf=await new GLTFLoader().parseAsync(bytes(ASSETS[id]),'');if(id==='painted')gltf.scene.rotation.y+=Math.PI;cache.set(id,preparePaladin(T,gltf.scene));}
  if(model)scene.remove(model.root);model=cache.get(id);modelId=id;scene.add(model.root);yaw=.14;pitch=.04;zoom=1;face=false;$('view').value='body';
  $('model-status').textContent=`${model.textured?'Textura original preservada':'Modelo de geometria · sem textura no arquivo'} · ${model.triangles.toLocaleString('pt-BR')} triângulos · pose estática`;
  // The shared renderer captures three previews without resize/animation races.
  renderer.setPixelRatio(1);width=500;height=400;renderer.setSize(width,height,false);renderer.setViewport(0,0,width,height);renderer.setScissorTest(false);renderer.setClearColor(0xe9eddf,1);updateCamera();
  for(const s of studies){model.style(s.id,camera,Number($('outline').value));renderer.render(scene,camera);cards.find(b=>b.dataset.mode===s.id).querySelector('img').src=renderer.domElement.toDataURL('image/webp',.94);}
  renderer.setClearColor(0xe9eddf,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));busy=false;$('loading').hidden=true;document.querySelectorAll('button,select,input').forEach(b=>b.disabled=false);chooseStyle(mode);resize();
 }catch(error){console.error(error);$('loading').textContent='Não foi possível abrir este modelo. Reabra o HTML para tentar novamente. '+error.message;busy=false;$('model').disabled=false;}
}
$('model').onchange=()=>loadModel($('model').value);
$('outline').oninput=draw;$('view').onchange=()=>{face=$('view').value==='face';zoom=1;draw();};
$('soft').onclick=()=>chooseStyle(mode==='soft'?'anime':'soft');
$('compare').onclick=()=>{comparing=!comparing;stage.classList.toggle('comparing',comparing);$('compare').setAttribute('aria-pressed',String(comparing));$('compare').textContent=comparing?'Encerrar comparação':'Comparar antes / depois ↔';draw();};
$('auto').onclick=()=>{auto=!auto;$('auto').setAttribute('aria-pressed',String(auto));};
function changeZoom(delta){zoom=Math.max(.65,Math.min(2.4,zoom+delta));draw();}
$('zoom-in').onclick=()=>changeZoom(.14);$('zoom-out').onclick=()=>changeZoom(-.14);
$('reset').onclick=()=>{yaw=.14;pitch=.04;zoom=1;auto=false;face=false;$('view').value='body';$('auto').setAttribute('aria-pressed','false');draw();};
let drag=null;
renderer.domElement.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);auto=false;$('auto').setAttribute('aria-pressed','false');};
renderer.domElement.onpointermove=e=>{if(!drag||busy)return;yaw-=(e.clientX-drag.x)*.009;pitch=Math.max(-.5,Math.min(.75,pitch+(e.clientY-drag.y)*.006));drag={x:e.clientX,y:e.clientY};draw();};
for(const event of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(event,()=>drag=null);
renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();changeZoom(-Math.sign(e.deltaY)*.07);},{passive:false});
renderer.domElement.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft')yaw-=.12;if(e.key==='ArrowRight')yaw+=.12;if(e.key==='ArrowUp'||e.key==='+'||e.key==='=')changeZoom(.1);if(e.key==='ArrowDown'||e.key==='-')changeZoom(-.1);if(e.key==='Home')$('reset').click();draw();};
let toastTimer;
$('save').onclick=()=>{draw();const c=document.createElement('canvas');c.width=renderer.domElement.width;c.height=renderer.domElement.height;const ctx=c.getContext('2d');ctx.fillStyle='#e9eddf';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(renderer.domElement,0,0);const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download=`paladino-${modelId}-${mode}${comparing?'-comparacao':''}.png`;a.click();$('toast').textContent='Imagem preparada. Abra o HTML baixado no navegador se o visualizador bloquear o download.';$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3500);};
let last=0;function loop(now){requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,.1);last=now;if(auto&&!busy&&!document.hidden){yaw+=dt*.28;draw();}}requestAnimationFrame(loop);
window.paladinDiagnostics=()=>({ready:!!model&&!busy,model:modelId,mode,textured:model?.textured,triangles:model?.triangles,webgl:renderer.capabilities.isWebGL2,images:cards.filter(b=>b.querySelector('img').src.startsWith('data:')).length,comparing});
await loadModel('painted');
