'use strict';
const $ = id => document.getElementById(id);
const clone = value => JSON.parse(JSON.stringify(value));
const DRAFT_KEY='criador-de-games:draft:v1', LIBRARY_KEY='criador-de-games:library:v1';
let storageWorks=true;
function readStorage(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;}}
let project=validateProject(readStorage(DRAFT_KEY,null))||createProject();
let library=readStorage(LIBRARY_KEY,[]);if(!Array.isArray(library))library=[];
library=library.filter(item=>item&&typeof item.id==='string'&&validateProject(item.project)).slice(0,40);
let tool=1,showGrid=true,history=[],future=[],pendingTemplate='cloud',painting=false,strokeChanged=false,strokeStart=null,lastCell='',saveTimer,toastTimer;
const engine=new GameEngine($('game'),onGameState);
function notify(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),3500);}
function persist(){try{localStorage.setItem(DRAFT_KEY,JSON.stringify(project));storageWorks=true;$('save-state').textContent='Rascunho salvo neste navegador';}catch{storageWorks=false;$('save-state').textContent='Sem espaço para salvar. Baixe seu game.';}}
function scheduleSave(){clearTimeout(saveTimer);$('save-state').textContent='Salvando rascunho…';saveTimer=setTimeout(persist,250);}
function snapshot(){history.push(clone(project));if(history.length>60)history.shift();future=[];}
function sync(){
  $('game-name').value=project.name;$('project-heading').textContent=project.name||'Meu game';$('difficulty').value=project.difficulty;
  document.querySelectorAll('[data-theme]').forEach(b=>b.classList.toggle('selected',b.dataset.theme===project.theme));
  document.querySelectorAll('[data-template]').forEach(b=>b.classList.toggle('selected',b.dataset.template===project.theme));
  document.querySelectorAll('[data-color]').forEach(b=>b.classList.toggle('selected',b.dataset.color===project.color));
  $('undo').disabled=!history.length;$('redo').disabled=!future.length;$('library-count').textContent=library.length;
  engine.showGrid=showGrid;engine.tool=tool;engine.setProject(project);
}
function changed(){sync();scheduleSave();}
function edit(){engine.stop();$('edit-mode').classList.add('selected');$('play-mode').classList.remove('selected');$('game-overlay').classList.add('hidden');$('play-hud').classList.add('hidden');$('canvas-badge').classList.remove('hidden');$('palette').classList.remove('hidden');$('touch-controls').classList.add('hidden');$('editor-tip').textContent='Escolha uma peça e clique no cenário para construir.';$('game').style.cursor='crosshair';$('pause-game').textContent='Ⅱ';$('pause-game').setAttribute('aria-label','Pausar jogo');sync();}
function play(){
  const flags=project.grid.flat().filter(n=>n===4).length;
  if(!flags){notify('Coloque uma bandeira de chegada antes de jogar.');return;}
  if(project.grid[project.spawn.y][project.spawn.x]===1||project.grid[project.spawn.y][project.spawn.x]===3){notify('O herói precisa de um espaço livre para começar.');return;}
  $('game-overlay').classList.add('hidden');$('edit-mode').classList.remove('selected');$('play-mode').classList.add('selected');$('play-hud').classList.remove('hidden');$('canvas-badge').classList.add('hidden');$('palette').classList.add('hidden');$('touch-controls').classList.remove('hidden');$('editor-tip').textContent='← → ou A/D: andar · Espaço: pular · P: pausar · R: recomeçar';$('game').style.cursor='default';$('pause-game').textContent='Ⅱ';$('pause-game').setAttribute('aria-label','Pausar jogo');engine.play(project);$('game').focus({preventScroll:true});
}
function onGameState(state){
  if(state.type==='start'){$('game-overlay').classList.add('hidden');$('pause-game').textContent='Ⅱ';$('pause-game').setAttribute('aria-label','Pausar jogo');}
  if(state.type==='start'||state.type==='score'){$('coin-score').textContent=`✦ ${state.count} / ${state.total}`;$('play-hint').textContent=state.count===state.total?'Vá até a bandeira!':'Pegue todas as estrelas';}
  if(state.type==='hint')$('play-hint').textContent=state.message;
  if(state.type==='pause'){$('pause-game').textContent=state.paused?'▶':'Ⅱ';$('pause-game').setAttribute('aria-label',state.paused?'Continuar jogo':'Pausar jogo');$('play-hint').textContent=state.paused?'Pausado · aperte ▶ ou P':'Pegue as estrelas e encontre a bandeira';}
  if(state.type==='finish'){$('game-overlay').classList.remove('hidden');$('result-symbol').textContent=state.won?'✦':'↻';$('result-title').textContent=state.won?'Você criou. Você venceu!':'Mais uma tentativa?';$('result-message').textContent=state.message;$('pause-game').disabled=true;}else if(state.type==='start')$('pause-game').disabled=false;
}
function setTool(value){tool=value;document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('selected',Number(b.dataset.tool)===tool));engine.tool=tool;}
function cellFromEvent(e){const r=$('game').getBoundingClientRect();return{x:Math.max(0,Math.min(23,Math.floor((e.clientX-r.left)/r.width*24))),y:Math.max(0,Math.min(13,Math.floor((e.clientY-r.top)/r.height*14)))};}
function paint(e){if(engine.mode!=='edit')return;const{x,y}=cellFromEvent(e),selected=e.buttons===2?0:tool;const key=`${x},${y},${selected}`;if(lastCell===key)return;lastCell=key;
  if(selected===5){if(project.spawn.x===x&&project.spawn.y===y)return;project.spawn={x,y};project.grid[y][x]=0;}
  else {if(project.grid[y][x]===selected)return;if(selected===4)project.grid.forEach(row=>row.forEach((v,i)=>{if(v===4)row[i]=0;}));project.grid[y][x]=selected;}
  strokeChanged=true;sync();
}
$('game').addEventListener('pointerdown',e=>{if(engine.mode!=='edit')return;e.preventDefault();painting=true;strokeChanged=false;strokeStart=clone(project);lastCell='';$('game').setPointerCapture(e.pointerId);paint(e);});
$('game').addEventListener('pointermove',e=>{if(engine.mode!=='edit')return;engine.hover=cellFromEvent(e);if(painting)paint(e);engine.draw();});
function endStroke(){if(painting&&strokeChanged){history.push(strokeStart);if(history.length>60)history.shift();future=[];changed();}painting=false;strokeChanged=false;lastCell='';}
$('game').addEventListener('pointerup',endStroke);$('game').addEventListener('pointercancel',endStroke);$('game').addEventListener('lostpointercapture',endStroke);
$('game').addEventListener('pointerleave',()=>{engine.hover=null;engine.draw();});$('game').addEventListener('contextmenu',e=>e.preventDefault());
document.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>{if(engine.mode==='play')edit();setTool(Number(b.dataset.tool));}));
document.querySelectorAll('[data-theme]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.theme===project.theme)return;edit();snapshot();project.theme=b.dataset.theme;changed();}));
document.querySelectorAll('[data-color]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.color===project.color)return;edit();snapshot();project.color=b.dataset.color;changed();}));
let nameBefore=null;
$('game-name').addEventListener('focus',()=>{nameBefore=clone(project);if(engine.mode==='play')edit();});
$('game-name').addEventListener('input',e=>{project.name=e.target.value;$('project-heading').textContent=project.name||'Meu game';engine.project.name=project.name;scheduleSave();});
$('game-name').addEventListener('change',()=>{if(nameBefore&&nameBefore.name!==project.name){history.push(nameBefore);future=[];}if(!project.name.trim())project.name='Meu game';changed();});
$('difficulty').addEventListener('change',e=>{const value=e.target.value;edit();snapshot();project.difficulty=value;changed();});
$('undo').addEventListener('click',()=>{if(!history.length)return;edit();future.push(clone(project));project=history.pop();changed();});
$('redo').addEventListener('click',()=>{if(!future.length)return;edit();history.push(clone(project));project=future.pop();changed();});
$('grid-toggle').addEventListener('click',()=>{showGrid=!showGrid;engine.showGrid=showGrid;$('grid-toggle').classList.toggle('is-active',showGrid);$('grid-toggle').setAttribute('aria-pressed',String(showGrid));engine.draw();});
function askTemplate(template){pendingTemplate=template;if(engine.running&&!engine.paused)engine.togglePause();$('confirm-dialog').showModal();}
document.querySelectorAll('[data-template]').forEach(b=>b.addEventListener('click',()=>askTemplate(b.dataset.template)));
$('new-game').addEventListener('click',()=>askTemplate('cloud'));$('cancel-new').addEventListener('click',()=>$('confirm-dialog').close());
$('confirm-new').addEventListener('click',()=>{snapshot();project=createProject(pendingTemplate);$('confirm-dialog').close();edit();changed();notify('Um mundo novinho esperando sua ideia.');});
$('edit-mode').addEventListener('click',edit);$('play-mode').addEventListener('click',play);$('play-top').addEventListener('click',play);$('restart').addEventListener('click',play);$('play-again').addEventListener('click',play);$('back-to-edit').addEventListener('click',edit);$('pause-game').addEventListener('click',()=>engine.togglePause());
document.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);engine.press(b.dataset.key,true);});['pointerup','pointercancel','lostpointercapture'].forEach(event=>b.addEventListener(event,()=>engine.press(b.dataset.key,false)));});
window.addEventListener('keydown',e=>{if(engine.mode!=='edit'||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;if(/^[0-5]$/.test(e.key))setTool(Number(e.key));if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click();}});
function saveLibrary(){try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(library));return true;}catch{notify('Não foi possível salvar. Baixe o game para guardar uma cópia.');return false;}}
$('save-game').addEventListener('click',()=>{if(library.length>=40){notify('Sua coleção chegou a 40 games. Exclua um ou baixe uma cópia.');return;}const item={id:crypto.randomUUID(),date:new Date().toISOString(),project:clone(project)};library.unshift(item);if(saveLibrary()){persist();sync();notify('Game salvo! Encontre sua criação em “Meus games”.');}else library.shift();});
function renderLibrary(){const list=$('library-list');list.replaceChildren();if(!library.length){const p=document.createElement('p');p.className='empty-library';p.textContent='Sua coleção começa com uma ideia.\nCrie seu game e clique em “Salvar game”.';list.append(p);return;}
  library.forEach(item=>{const card=document.createElement('article');card.className='saved-card';const info=document.createElement('div'),name=document.createElement('h3'),date=document.createElement('small');name.textContent=item.project.name||'Meu game';const savedDate=new Date(item.date);date.textContent=Number.isNaN(savedDate.getTime())?'Game salvo':savedDate.toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'});info.append(name,date);const actions=document.createElement('div');const open=document.createElement('button');open.textContent='Abrir';open.addEventListener('click',()=>{snapshot();project=validateProject(item.project);$('library-dialog').close();edit();changed();notify('Game aberto no estúdio.');});const download=document.createElement('button');download.textContent='Baixar';download.addEventListener('click',()=>downloadGame(item.project));const remove=document.createElement('button');remove.textContent='Excluir';remove.className='delete-saved';remove.addEventListener('click',()=>{const index=library.findIndex(i=>i.id===item.id);const [removed]=library.splice(index,1);if(saveLibrary()){renderLibrary();sync();notify('Game removido da coleção.');}else library.splice(index,0,removed);});actions.append(open,download,remove);card.append(info,actions);list.append(card);});
}
function openDialog(id){if(engine.running&&!engine.paused)engine.togglePause();$(id).showModal();}
$('nav-library').addEventListener('click',()=>{renderLibrary();openDialog('library-dialog');});$('nav-help').addEventListener('click',()=>openDialog('help-dialog'));$('nav-editor').addEventListener('click',()=>{edit();document.querySelector('.workspace').scrollIntoView({behavior:'smooth',block:'start'});});
document.querySelectorAll('.close-dialog').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function exportHtml(data){
  const json=JSON.stringify(data).replace(/</g,'\\u003c');
  return `<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(data.name||'Meu game')}</title><style>*{box-sizing:border-box}body{margin:0;background:#173d35;color:#f1f5e8;font:15px system-ui;text-align:center;padding:24px 14px}main{max-width:960px;margin:auto}h1{font-size:26px}p{color:#c2d4be;font-size:13px;line-height:1.8}.stage{position:relative;overflow:hidden;border-radius:14px}canvas{width:100%;display:block;image-rendering:pixelated;touch-action:none}.hud{display:flex;justify-content:space-between;align-items:center;margin:15px 0;gap:12px}button{border:0;border-radius:7px;background:#d0f88b;color:#183d36;padding:12px 20px;font-weight:700;cursor:pointer;touch-action:none}.controls{display:flex;justify-content:space-between;gap:15px;margin-top:15px}.controls div{display:flex;gap:10px}#status{min-height:24px}#overlay{position:absolute;inset:0;background:#f5f8e9ea;color:#183d36;display:none;align-items:center;justify-content:center;flex-direction:column;padding:15px}#overlay p{color:#718261}#overlay h2{font-size:clamp(18px,4vw,30px)}small{color:#96b59b}button:focus-visible{outline:3px solid orange;outline-offset:3px}</style></head><body><main><h1>${escapeHtml(data.name||'Meu game')}</h1><p>← → ou A/D para andar · Espaço, ↑ ou W para pular · P para pausar · R para recomeçar</p><div class="hud"><b id="score">✦ 0</b><button id="pause">Pausar</button><button id="restart">Recomeçar</button></div><div class="stage"><canvas id="game" width="960" height="560" tabindex="0" aria-label="Jogo de plataforma"></canvas><div id="overlay"><h2 id="title"></h2><p id="message"></p><button id="again">Jogar de novo</button></div></div><div class="controls"><div><button data-key="ArrowLeft" aria-label="Esquerda">◀</button><button data-key="ArrowRight" aria-label="Direita">▶</button></div><button data-key="Space">PULAR ↑</button></div><p id="status">Pegue todas as estrelas e encontre a bandeira.</p><small>Feito no Criador de Games · Uma ideia que virou jogo.</small></main><script>${GameEngine.toString()}\nconst project=${json};const el=id=>document.getElementById(id);const engine=new GameEngine(el('game'),s=>{if(s.type==='start'||s.type==='score'){el('score').textContent='✦ '+s.count+' / '+s.total;el('status').textContent=s.count===s.total?'Agora encontre a bandeira!':'Pegue todas as estrelas e encontre a bandeira.';}if(s.type==='start'){el('pause').textContent='Pausar';el('pause').disabled=false;el('overlay').style.display='none';}if(s.type==='hint')el('status').textContent=s.message;if(s.type==='pause'){el('pause').textContent=s.paused?'Continuar':'Pausar';el('status').textContent=s.paused?'Jogo pausado.':'Pegue as estrelas e encontre a bandeira.';}if(s.type==='finish'){el('title').textContent=s.won?'Você venceu!':'Tente mais uma vez!';el('message').textContent=s.message;el('overlay').style.display='flex';el('pause').disabled=true;}});function start(){engine.play(project);el('game').focus({preventScroll:true});}el('restart').onclick=start;el('again').onclick=start;el('pause').onclick=()=>engine.togglePause();document.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);engine.press(b.dataset.key,true);});['pointerup','pointercancel','lostpointercapture'].forEach(event=>b.addEventListener(event,()=>engine.press(b.dataset.key,false)));});start();<\/script></body></html>`;
}
function downloadGame(data){if(!data.grid.flat().includes(4)){notify('Adicione uma bandeira de chegada antes de baixar o jogo.');return;}const blob=new Blob([exportHtml(data)],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=(data.name||'meu-game').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);notify('Seu jogo está pronto para levar por aí.');}
$('export-game').addEventListener('click',()=>downloadGame(project));
window.addEventListener('pagehide',persist);
sync();persist();
