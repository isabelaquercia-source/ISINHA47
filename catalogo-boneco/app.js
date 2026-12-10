const studies = [
 {id:0,title:'A receita anime',short:'Receita anime',category:'combo',label:'A combinação',tags:['cel-shading','outline','rim light'],description:'Cel-shading, contorno e rim light juntos. O ponto de partida para um pequeno herói de aventura.',detail:'As sombras têm poucos tons, a silhueta ganha uma linha escura e uma luz suave recorta as bordas.',reference:'Aventura de JRPG e anime. Uma interpretação original, não um modelo dos jogos citados.'},
 {id:1,title:'Cel-shading',category:'light',label:'Luz e sombra',tags:['sombras em faixas','2–3 tons'],description:'A luz vira blocos de cor, como um desenho animado. Sem contorno para você isolar a diferença.',detail:'Gire o rosto: a sombra salta entre faixas, em vez de formar um degradê contínuo.',reference:'Linguagem presente em Zelda: The Wind Waker e Dragon Quest XI. Aqui, uma versão simplificada em shader.'},
 {id:2,title:'Rim light',category:'light',label:'Luz e sombra',tags:['luz de recorte','bordas luminosas'],description:'Uma luz menta desenha as beiradas do cabelo, dos ombros e da roupa.',detail:'Observe as laterais da silhueta contra o fundo. O brilho depende do ângulo da câmera.',reference:'Luz de recorte frequente em personagens de anime 3D, como em Genshin Impact.'},
 {id:3,title:'Flat shading',category:'light',label:'Luz e sombra',tags:['faces aparentes','geometria facetada'],description:'Cada face recebe uma luz própria. A superfície revela pequenas facetas de um mundo low poly.',detail:'A malha usa normais por face, sem suavização. Aproxime o rosto para ver a triangulação.',reference:'Uma linguagem comum em jogos low poly. Não é a mesma coisa que cel-shading.'},
 {id:4,title:'Outline',category:'line',label:'O traço',tags:['inverted hull','silhueta em tinta'],description:'Um contorno escuro transforma a leitura da forma, mesmo com iluminação suave.',detail:'O modelo tem uma segunda casca expandida, vista pelo lado de dentro: inverted hull.',reference:'Contorno inspirado na linguagem de anime e ilustração. Aqui ele aparece isolado da sombra em faixas.'},
 {id:5,title:'Hatching',category:'line',label:'O traço',tags:['hachuras','linhas cruzadas'],description:'As sombras são preenchidas por traços; as áreas mais escuras recebem linhas cruzadas.',detail:'Os riscos são gerados pelo shader no espaço da tela. Compare as partes claras e escuras do casaco.',reference:'Linguagem de gravura e quadrinhos, associada a jogos como Borderlands. Não reproduz o shader do jogo.'},
 {id:6,title:'Halftone',category:'surface',label:'A superfície',tags:['retícula','mangá impresso'],description:'Uma retícula de pontos traduz a luz em impressão de mangá, sobre papel claro.',detail:'Quanto mais escura a área, maiores os pontos. Aproxime para observar a retícula.',reference:'Screentone e retícula de impressão. Este estudo usa preto e papel, para destacar o padrão.'},
 {id:7,title:'Textura pintada',category:'surface',label:'A superfície',tags:['pinceladas procedurais','simulação'],description:'Variações de pigmento ficam presas à superfície, lembrando uma textura pintada à mão.',detail:'Esta é uma aproximação procedural: não há imagem pintada por artista. As marcas acompanham o modelo.',reference:'Linguagem hand-painted de jogos ilustrados. Um material de produção pediria pintura e UVs cuidadosos.'},
 {id:8,title:'Painterly / sumi-e',category:'surface',label:'A superfície',tags:['lavagem de tinta','simulação'],description:'Cores lavadas, granulação de papel e sombra irregular evocam uma pequena pintura.',detail:'O shader combina faixas irregulares e grão. É um estudo de linguagem, não uma simulação física de tinta.',reference:'Referência de linguagem: Ōkami e pintura em tinta japonesa. Aqui, uma aproximação procedural colorida.'},
 {id:9,title:'HD-2D',category:'form',label:'A forma',tags:['sprite 2D','cenário 3D'],description:'O boneco vira um sprite pixelado, mas continua em um pequeno cenário tridimensional.',detail:'Gire: o boneco continua voltado para você como um recorte plano, enquanto as pedras mostram profundidade.',reference:'Mistura inspirada no princípio de Octopath Traveler. O sprite foi gerado do próprio modelo, não desenhado à mão.'},
 {id:10,title:'Stylized PBR',category:'form',label:'A forma',tags:['material físico','formas estilizadas'],description:'Luz contínua e materiais físicos, preservando as proporções e cores de um herói estilizado.',detail:'A espada e as peças douradas são metálicas; roupa e pele têm maior rugosidade. Sem cel-shading nem contorno.',reference:'Princípio de formas estilizadas com materiais físicos. Zelda: Breath of the Wild mistura outras técnicas, além deste princípio.'},
];
const $=id=>document.getElementById(id), viewport=$('viewport');
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.outputColorSpace=T.SRGBColorSpace;
renderer.setClearColor(0xe8ebde,0);renderer.domElement.setAttribute('aria-label','Personagem 3D. Arraste para girar ou use as setas do teclado.');renderer.domElement.tabIndex=0;
viewport.insertBefore(renderer.domElement,viewport.firstChild);
const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.1,80);
scene.add(new T.HemisphereLight(0xfff2ce,0x607864,2.3));
const sun=new T.DirectionalLight(0xffedcc,3.4);sun.position.set(-3,6,6);scene.add(sun);
const fill=new T.DirectionalLight(0xb4e5db,2);fill.position.set(3,3,-4);scene.add(fill);
const classDefinitions=[
 {id:'mago',name:'Mago',subtitle:'Chapéu, túnica e cajado',title:'Mago · guardião das runas'},
 {id:'barbaro',name:'Bárbaro',subtitle:'Ombros largos, pele e machado',title:'Bárbaro · força da montanha'},
 {id:'paladino',name:'Paladino',subtitle:'Armadura clara e escudo sagrado',title:'Paladino · luz da aurora'},
 {id:'arqueiro',name:'Arqueiro',subtitle:'Capa, arco e aljava',title:'Arqueiro · voz da floresta'},
 {id:'cavaleiro',name:'Cavaleiro',subtitle:'Elmo, espada e escudo de aço',title:'Cavaleiro · guarda de ferro'}
];
const cast=new Map(classDefinitions.map(c=>[c.id,makeAdventurer(T,{classId:c.id})]));
let selectedClass='cavaleiro',designState={proportion:6,face:'resolute',detail:2,stroke:1,anatomy:'hero'},lineupFinish=0;
for(const model of cast.values())model.setDesign(designState);
let hero=cast.get(selectedClass);scene.add(hero.root);
const set=new T.Group();scene.add(set);
function prop(geo,color,x,y,z,scale=[1,1,1]){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.88}));m.position.set(x,y,z);m.scale.set(...scale);set.add(m);return m;}
const platform=prop(new T.CylinderGeometry(1.07,1.12,.17,64),'#d4d7bc',0,-.075,0);
const rim=prop(new T.TorusGeometry(1.075,.018,6,80),'#b6c3a5',0,.017,0);rim.rotation.x=Math.PI/2;
// Soft contact shadow is generated in code, not fetched as an image.
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
const sh=shadowCanvas.getContext('2d'), grad=sh.createRadialGradient(64,64,5,64,64,64);grad.addColorStop(0,'rgba(32,55,40,.28)');grad.addColorStop(1,'rgba(32,55,40,0)');sh.fillStyle=grad;sh.fillRect(0,0,128,128);
const shadow=new T.Mesh(new T.PlaneGeometry(1.8,1.45),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.018,0);set.add(shadow);
for(const [x,z,size] of [[-.88,.28,.17],[.77,-.45,.22],[-.65,-.65,.13]]){const rock=prop(new T.DodecahedronGeometry(size,0),'#9aaf91',x,.04,z,[1,.67,.8]);rock.rotation.set(.3,x,1);}
for(const [x,z] of [[-.77,-.37],[.81,.28],[-.68,.54]]){
  for(let j=0;j<3;j++){const leaf=prop(new T.SphereGeometry(1,8,6),j%2?'#718b65':'#88a777',x+(j-1)*.06,.11,z,[.035,.17,.04]);leaf.rotation.z=(j-1)*.48;}
  prop(new T.SphereGeometry(.04,8,6),'#e6ac50',x,.27,z);
}
// Backdrop motes: subtle geometry, never a downloaded scene.
const motes=new T.Group();scene.add(motes);
for(let i=0;i<8;i++){const m=new T.Mesh(new T.OctahedronGeometry(.018),new T.MeshBasicMaterial({color:0xb3bc96}));m.position.set(Math.sin(i*4.1)*1.45,.5+(i%4)*.62,Math.cos(i*2.7)*.65);motes.add(m);}
const spriteCanvas=document.createElement('canvas');spriteCanvas.width=112;spriteCanvas.height=144;
const spriteTexture=new T.CanvasTexture(spriteCanvas);spriteTexture.magFilter=T.NearestFilter;spriteTexture.minFilter=T.NearestFilter;spriteTexture.colorSpace=T.SRGBColorSpace;
const spriteHeight=2*6.8*Math.tan(T.MathUtils.degToRad(camera.fov/2));
const sprite=new T.Mesh(new T.PlaneGeometry(spriteHeight*310/400,spriteHeight),new T.MeshBasicMaterial({map:spriteTexture,transparent:true,alphaTest:.1,side:T.DoubleSide}));sprite.position.y=1.47;sprite.visible=false;scene.add(sprite);
let selected=0, yaw=.27, pitch=.10, zoom=1, auto=false, motion=!matchMedia('(prefers-reduced-motion: reduce)').matches, comparing=false, face=false, ready=false, width=1,height=1, generatingPreviews=false;
const basePosition={yaw:.27,pitch:.10};
function updateCamera(aspect=width/height){
 camera.aspect=aspect;const frame=face?hero.faceFrame():null,target=frame?frame.target:new T.Vector3(0,1.47,0);
 const dist=(frame?frame.height*3.1:6.8)/zoom;
 camera.position.set(target.x+Math.sin(yaw)*dist*Math.cos(pitch),target.y+dist*Math.sin(pitch),target.z+Math.cos(yaw)*dist*Math.cos(pitch));camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
function style(id){hero.root.visible=id!==9;sprite.visible=id===9;if(sprite.visible)sprite.quaternion.copy(camera.quaternion);hero.style(id===9?0:id,camera);}
function render(){
 if(generatingPreviews)return;
 updateCamera();renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);renderer.clear();
 if(comparing){
   renderer.setScissorTest(true);
   renderer.setScissor(0,0,width/2,height);style(11);renderer.render(scene,camera);
   renderer.setScissor(width/2,0,width/2,height);style(selected);renderer.render(scene,camera);renderer.setScissorTest(false);
 }else{style(selected);renderer.render(scene,camera);}
}
function resize(){if(generatingPreviews)return;const css=getComputedStyle(viewport);width=viewport.clientWidth;height=viewport.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);renderer.setSize(width,height,false);if(ready)render();}
new ResizeObserver(resize).observe(viewport);resize();
const categoryNames={combo:'A combinação',light:'Luz e sombra',line:'O traço',surface:'A superfície',form:'A forma'};
const cards=studies.map(s=>{
 const card=document.createElement('article');card.className='card'+(s.id===0?' selected':'');card.dataset.category=s.category;
 card.innerHTML=`<div class="card-top"><span>${String(s.id+1).padStart(2,'0')} / ESTUDO</span><span>${s.id===0?'NOSSA APOSTA':''}</span></div><img class="card-image" alt="Personagem no acabamento ${s.title}" width="520" height="400"><div class="card-body"><h3>${s.title}</h3><p>${s.description}</p><div class="card-footer"><span class="card-cat">${categoryNames[s.category]}</span><button class="explore" aria-label="Explorar ${s.title}">Explorar</button></div></div>`;
 card.querySelector('button').onclick=()=>select(s.id,true);$('gallery').append(card);return card;
});
function select(id,scroll=false){
 selected=id;const s=studies[id];$('style-index').textContent=`${String(id+1).padStart(2,'0')} / 11 · ${id===0?'NOSSA APOSTA':s.label.toUpperCase()}`;
 $('style-title').textContent=s.title;$('style-description').textContent=s.description;$('style-detail').textContent=s.detail;$('style-reference').textContent=s.reference;
 $('style-tags').replaceChildren(...s.tags.map(t=>{const tag=document.createElement('span');tag.className='tag';tag.textContent=t;return tag;}));
 $('compare-name').textContent=s.short||s.title;$('live-status').textContent=id===9?'SPRITE 2D · CENÁRIO 3D':'3D AO VIVO';
 cards.forEach((c,i)=>c.classList.toggle('selected',i===id));
 if(scroll){viewport.scrollIntoView({behavior:motion?'smooth':'instant',block:'start'});$('style-title').setAttribute('tabindex','-1');$('style-title').focus({preventScroll:true});}
 if(ready)render();
}
document.querySelectorAll('.filter').forEach(b=>b.onclick=()=>{document.querySelectorAll('.filter').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));cards.forEach(c=>c.hidden=b.dataset.filter!=='all'&&b.dataset.filter!==c.dataset.category);});
function syncToggles(){$('auto-rotate').setAttribute('aria-pressed',String(auto));$('animate').setAttribute('aria-pressed',String(motion));$('compare').setAttribute('aria-pressed',String(comparing));}
$('auto-rotate').onclick=()=>{auto=!auto;syncToggles();};$('animate').onclick=()=>{motion=!motion;syncToggles();};
$('compare').onclick=()=>{comparing=!comparing;viewport.classList.toggle('comparing',comparing);$('compare').innerHTML=(comparing?'Encerrar comparação':'Comparar com a base')+' <span aria-hidden="true">↔</span>';syncToggles();render();};
$('view').onchange=()=>{face=$('view').value==='face';zoom=1;render();};
$('front').onclick=()=>{yaw=basePosition.yaw;pitch=basePosition.pitch;zoom=1;auto=false;syncToggles();render();};
function changeZoom(delta){zoom=Math.min(1.7,Math.max(.72,zoom+delta));render();}
$('zoom-in').onclick=()=>changeZoom(.12);$('zoom-out').onclick=()=>changeZoom(-.12);
renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();changeZoom(-Math.sign(e.deltaY)*.06);},{passive:false});
let drag=null;
renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);auto=false;syncToggles();});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;yaw-=(e.clientX-drag.x)*.009;pitch=Math.max(-.2,Math.min(.55,pitch+(e.clientY-drag.y)*.005));drag={x:e.clientX,y:e.clientY};render();});
for(const event of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(event,()=>drag=null);
renderer.domElement.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft')yaw-=.12;if(e.key==='ArrowRight')yaw+=.12;if(e.key==='ArrowUp')changeZoom(.06);if(e.key==='ArrowDown')changeZoom(-.06);if(e.key==='+'||e.key==='=')changeZoom(.1);if(e.key==='-')changeZoom(-.1);if(e.key==='Home')$('front').click();render();};
$('recipe-button').onclick=()=>select(0,true);
let toastTimer;
function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3500);}
$('save-image').onclick=()=>{
 render();const canvas=document.createElement('canvas');canvas.width=renderer.domElement.width;canvas.height=renderer.domElement.height;const ctx=canvas.getContext('2d');ctx.fillStyle='#e8ebde';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(renderer.domElement,0,0);
 const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=`${selectedClass}-${studies[selected].title.toLowerCase().replaceAll(/[^a-z0-9]+/g,'-')}.png`;a.click();toast('Imagem preparada. Se o visualizador bloquear o download, abra o HTML baixado no navegador.');
};
syncToggles();
// One WebGL context renders the entire catalog, then returns to the live stage.
async function makePreviews(){
 generatingPreviews=true;
 const savedYaw=yaw,savedPitch=pitch,savedZoom=zoom,savedFace=face;
 yaw=.27;pitch=.10;zoom=1;face=false;
 renderer.setPixelRatio(1);renderer.setSize(520,400,false);width=520;height=400;updateCamera(1.3);hero.animate(0,false);
 // Render the original character into an actual low-resolution sprite.
 set.visible=false;motes.visible=false;style(0);renderer.setClearColor(0x000000,0);renderer.render(scene,camera);
 const sc=spriteCanvas.getContext('2d');sc.imageSmoothingEnabled=false;sc.clearRect(0,0,112,144);sc.drawImage(renderer.domElement,105,0,310,400,0,0,112,144);spriteTexture.needsUpdate=true;
 set.visible=true;motes.visible=true;renderer.setClearColor(0xe8ebde,1);
 for(const s of studies){
   style(s.id);renderer.render(scene,camera);const img=cards[s.id].querySelector('img');img.src=renderer.domElement.toDataURL('image/webp',.9);img.alt=`${classDefinitions.find(c=>c.id===selectedClass).name} no acabamento ${s.title}`;
   await new Promise(resolve=>setTimeout(resolve,0));
 }
 yaw=savedYaw;pitch=savedPitch;zoom=savedZoom;face=savedFace;
 generatingPreviews=false;renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setClearColor(0xe8ebde,0);ready=true;resize();$('loading').hidden=true;
}
const lineupScene=new T.Scene();lineupScene.add(new T.HemisphereLight(0xfff2ce,0x607864,2.3));lineupScene.add(sun.clone(),fill.clone(),set.clone(true));
const lineupCamera=new T.PerspectiveCamera(32,300/390,.1,80);lineupCamera.position.set(1.1,2.13,7.2);lineupCamera.lookAt(0,1.48,0);lineupCamera.updateMatrixWorld();
const classCards=classDefinitions.map(c=>{
 const card=document.createElement('article');card.className='class-card'+(c.id===selectedClass?' active':'');
 card.innerHTML=`<img alt="${c.name}: ${c.subtitle}" width="300" height="390"><div class="class-meta"><h3>${c.name}</h3><p>${c.subtitle}</p><button class="class-focus" aria-label="Explorar classe ${c.name}">Explorar em 3D ↗</button></div>`;
 const choose=()=>{selectedClass=c.id;classCards.forEach((el,i)=>el.classList.toggle('active',classDefinitions[i].id===c.id));refreshStudio();};
 card.querySelector('button').onclick=choose;card.querySelector('img').onclick=choose;$('class-lineup').append(card);return card;
});
function renderLineup(){
 renderer.setPixelRatio(1);renderer.setScissorTest(false);renderer.setViewport(0,0,300,390);renderer.setSize(300,390,false);renderer.setClearColor(0xe8ebde,1);
 for(let i=0;i<classDefinitions.length;i++){
   const model=cast.get(classDefinitions[i].id);model.root.visible=true;lineupScene.add(model.root);model.animate(0,false);model.style(lineupFinish,lineupCamera);renderer.render(lineupScene,lineupCamera);
   classCards[i].querySelector('img').src=renderer.domElement.toDataURL('image/webp',.94);lineupScene.remove(model.root);
 }
 scene.add(hero.root);
}
let studioBusy=false,studioQueued=false;
async function refreshStudio(){
 if(studioBusy){studioQueued=true;return;}
 studioBusy=true;$('classes').classList.add('studio-busy');$('studio-status').textContent='Redesenhando a equipe…';$('save-lineup').disabled=true;$('save-image').disabled=true;$('loading').hidden=false;
 try{
  do{
   studioQueued=false;
   designState={proportion:Number($('proportion').value),face:$('face-design').value,detail:Number($('detail-design').value),stroke:Number($('stroke-design').value),anatomy:$('anatomy-design').value};
   lineupFinish=Number($('finish-design').value);
   for(const model of cast.values())model.setDesign(designState);
   scene.remove(hero.root);hero=cast.get(selectedClass);scene.add(hero.root);
   $('hero-name').textContent=classDefinitions.find(c=>c.id===selectedClass).title;
   renderLineup();await makePreviews();
  }while(studioQueued);
  $('studio-status').textContent=`${designState.proportion.toLocaleString('pt-BR')} cabeças · ${$('anatomy-design').selectedOptions[0].textContent} · ${$('face-design').selectedOptions[0].textContent}`;
 }catch(error){console.error(error);$('studio-status').textContent='Não foi possível redesenhar. Reabra o HTML e tente novamente.';}
 finally{studioBusy=false;$('classes').classList.remove('studio-busy');$('save-lineup').disabled=false;$('save-image').disabled=false;$('loading').hidden=true;}
}
const designPresets={chibi:{proportion:2,face:'sweet',detail:0,stroke:1,finish:0,anatomy:'toy'},adventure:{proportion:4.5,face:'anime',detail:1,stroke:1,finish:0,anatomy:'fantasy'},hero:{proportion:6,face:'resolute',detail:2,stroke:1,finish:0,anatomy:'hero'},epic:{proportion:7,face:'resolute',detail:2,stroke:1,finish:0,anatomy:'hero'}};
function syncProportion(){$('proportion-value').textContent=Number($('proportion').value).toLocaleString('pt-BR',{minimumFractionDigits:1})+' cabeças';}
function applyPreset(name){const p=designPresets[name];$('proportion').value=p.proportion;$('face-design').value=p.face;$('detail-design').value=p.detail;$('stroke-design').value=p.stroke;$('finish-design').value=p.finish;$('anatomy-design').value=p.anatomy;syncProportion();document.querySelectorAll('.preset').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===name)));select(0);refreshStudio();}
document.querySelectorAll('.preset').forEach(b=>b.onclick=()=>applyPreset(b.dataset.preset));
let designTimer;
for(const id of ['proportion','face-design','detail-design','stroke-design','finish-design','anatomy-design'])$(id).addEventListener('input',()=>{syncProportion();document.querySelectorAll('.preset').forEach(b=>b.setAttribute('aria-pressed','false'));if(id==='finish-design')select(Number($('finish-design').value));clearTimeout(designTimer);designTimer=setTimeout(refreshStudio,150);});
$('reset-design').onclick=()=>applyPreset('hero');
$('save-lineup').onclick=async()=>{
 await Promise.all(classCards.map(c=>c.querySelector('img').decode()));
 const c=document.createElement('canvas');c.width=1500;c.height=500;const ctx=c.getContext('2d');ctx.fillStyle='#f5f2e9';ctx.fillRect(0,0,1500,500);ctx.fillStyle='#263a36';ctx.font='22px Georgia';ctx.fillText(`Ateliê de heróis · ${designState.proportion} cabeças · ${$('face-design').selectedOptions[0].textContent}`,24,36);
 classCards.forEach((card,i)=>{ctx.drawImage(card.querySelector('img'),i*300,54,300,390);ctx.fillStyle='#263a36';ctx.font='22px Georgia';ctx.fillText(classDefinitions[i].name,i*300+20,477);});
 const a=document.createElement('a');a.download='equipe-cinco-classes.png';a.href=c.toDataURL('image/png');a.click();toast('Imagem da equipe preparada.');
};
await refreshStudio();
let lastDraw=0;const clock=new T.Clock();
function loop(now){requestAnimationFrame(loop);
 if(document.hidden || generatingPreviews || now-lastDraw<40)return;
 const dt=Math.min((now-lastDraw)/1000,.1);lastDraw=now;
 const rect=viewport.getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight)return;
 if(auto)yaw+=dt*.23;hero.animate(clock.getElapsedTime(),motion);if(motion)motes.rotation.y+=dt*.025;
 if(motion||auto)render();
}
requestAnimationFrame(loop);
// Exposed read-only diagnostics for the offline smoke test.
window.catalogDiagnostics=()=>({ready,selected,selectedClass,design:designState,busy:studioBusy,classes:cast.size,studies:studies.length,images:cards.filter(c=>c.querySelector('img').src.startsWith('data:image/')).length,webgl:renderer.capabilities.isWebGL2,compare:comparing});
