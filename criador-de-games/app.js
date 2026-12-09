'use strict';
const $ = id => document.getElementById(id);
const clone = value => JSON.parse(JSON.stringify(value));
const DRAFT_KEY='criador-de-games:draft:v1', LIBRARY_KEY='criador-de-games:library:v1', BASE_KEY='criador-de-games:baseline:v1';
let storageWorks=true;
function readStorage(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;}}
let project=validateProject(readStorage(DRAFT_KEY,null))||createProject();
let library=readStorage(LIBRARY_KEY,[]);if(!Array.isArray(library))library=[];
library=library.filter(item=>item&&typeof item.id==='string'&&validateProject(item.project)).slice(0,40);
let tool=1,showGrid=true,history=[],future=[],painting=false,strokeChanged=false,strokeStart=null,lastCell=null,saveTimer,toastTimer;
let cleanBaseline=readStorage(BASE_KEY,null)||JSON.stringify(createProject(project.theme)),pendingAction=null,validationVisible=false;
const touchDevice=matchMedia('(pointer: coarse)'),touchPointers=new Set();
let touchDraw=false,strokePointer=null;
const engine=new GameEngine($('game'),onGameState);
function notify(message,undo){$('toast').textContent=message;if(undo){const button=document.createElement('button');button.textContent='Desfazer';button.onclick=()=>{undo();$('toast').classList.remove('visible');};$('toast').append(button);}$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),undo?9000:4500);}
function persist(){try{localStorage.setItem(DRAFT_KEY,JSON.stringify(project));localStorage.setItem(BASE_KEY,JSON.stringify(cleanBaseline));storageWorks=true;$('save-state').textContent='Rascunho salvo neste navegador';}catch{storageWorks=false;$('save-state').textContent='Sem espaço para salvar. Baixe seu jogo.';}}
function scheduleSave(){clearTimeout(saveTimer);$('save-state').textContent='Salvando rascunho…';saveTimer=setTimeout(persist,250);}
function snapshot(){history.push(clone(project));if(history.length>60)history.shift();future=[];}
function sync(){
  $('game-name').value=project.name;$('project-heading').textContent=project.name||'Meu game';$('difficulty').value=project.difficulty;
  document.querySelectorAll('[data-theme]').forEach(b=>b.classList.toggle('selected',b.dataset.theme===project.theme));
  document.querySelectorAll('[data-template]').forEach(b=>b.classList.toggle('selected',JSON.stringify(createProject(b.dataset.template))===JSON.stringify(project)));
  document.querySelectorAll('[data-color]').forEach(b=>b.classList.toggle('selected',b.dataset.color===project.color));
  $('undo').disabled=!history.length;$('redo').disabled=!future.length;$('library-count').textContent=library.length;
  engine.showGrid=showGrid;engine.tool=tool;engine.setProject(project);
  if(validationVisible)showIssue(projectIssue(project));
}
function changed(){sync();scheduleSave();}
function updateTip(){
  const names=['Apagar','Chão','Estrela','Espinho','Bandeira de chegada','Herói'];
  const objective=project.grid.flat().includes(2)?'Pegue as estrelas e chegue à bandeira.':'Chegue à bandeira para vencer.';
  $('editor-tip').textContent=engine.mode==='play'?(touchDevice.matches?`Use ◀ e ▶ para andar e Pular para saltar. ${objective}`:`Use as setas ← e → para andar e a barra de espaço para pular. P pausa; R recomeça. ${objective}`):`Peça selecionada: ${names[tool]}. ${touchDevice.matches?touchDraw?'Toque ou arraste no cenário para desenhar.':'Modo Rolar: mova a página sem pintar. Escolha Desenhar para editar.':'Clique ou arraste no cenário para colocar a peça.'}`;
}
function setTouchMode(draw){cancelStroke();touchDraw=draw;$('canvas-wrap').classList.toggle('touch-draw',draw);$('touch-draw').setAttribute('aria-pressed',String(draw));$('touch-scroll').setAttribute('aria-pressed',String(!draw));updateTip();}
function showIssue(issue){validationVisible=!!issue;$('validation').classList.toggle('hidden',!issue);if(issue){$('validation-message').textContent=issue.message;$('fix-issue').textContent=issue.tool===4?'Selecionar bandeira':'Selecionar herói';$('fix-issue').onclick=()=>{setTool(issue.tool);$('game').focus({preventScroll:true});};}}
function canPlay(data){const issue=projectIssue(data);if(!issue)return true;if(data===project){showIssue(issue);$('validation').scrollIntoView({block:'nearest'});}else notify(issue.message);return false;}
function edit(){engine.stop();$('edit-mode').classList.add('selected');$('play-mode').classList.remove('selected');$('game-overlay').classList.add('hidden');$('play-hud').classList.add('hidden');$('canvas-badge').classList.remove('hidden');$('palette').classList.remove('hidden');$('touch-controls').classList.add('hidden');$('restart').classList.add('hidden');$('edit-options').classList.remove('hidden');$('canvas-wrap').classList.remove('playing');$('game').style.cursor='crosshair';sync();updateTip();}
function play(){
  if(!canPlay(project))return;
  $('game-overlay').classList.add('hidden');$('edit-mode').classList.remove('selected');$('play-mode').classList.add('selected');$('play-hud').classList.remove('hidden');$('canvas-badge').classList.add('hidden');$('palette').classList.add('hidden');$('touch-controls').classList.remove('hidden');$('restart').classList.remove('hidden');$('edit-options').classList.add('hidden');$('canvas-wrap').classList.add('playing');$('canvas-viewport').classList.remove('zoomed');$('game').style.cursor='default';engine.play(project);$('game').focus({preventScroll:true});updateTip();
  $('zoom-editor').setAttribute('aria-pressed','false');$('zoom-editor').textContent='Ampliar cenário';
  if(touchDevice.matches||innerWidth<=520)requestAnimationFrame(()=>$('play-area').scrollIntoView({behavior:'smooth',block:'start'}));
}
function onGameState(state){
  if(state.type==='start'){$('game-overlay').classList.add('hidden');$('pause-game').textContent='Pausar';$('pause-game').setAttribute('aria-label','Pausar jogo');}
  if(state.type==='start'||state.type==='score'){$('coin-score').classList.toggle('hidden',!state.total);$('coin-score').textContent=`✦ ${state.count} / ${state.total}`;$('play-hint').textContent=state.count===state.total?'Chegue à bandeira para vencer.':'Pegue todas as estrelas';}
  if(state.type==='hint')$('play-hint').textContent=state.message;
  if(state.type==='pause'){$('pause-game').textContent=state.paused?'Continuar':'Pausar';$('pause-game').setAttribute('aria-label',state.paused?'Continuar jogo':'Pausar jogo');$('play-hint').textContent=state.paused?'Jogo pausado.':'Chegue à bandeira com todas as estrelas.';}
  if(state.type==='finish'){$('game-overlay').classList.remove('hidden');$('result-symbol').textContent=state.won?'✦':'↻';$('result-title').textContent=state.won?'Você criou. Você venceu!':'Mais uma tentativa?';$('result-message').textContent=state.message;$('pause-game').disabled=true;}else if(state.type==='start')$('pause-game').disabled=false;
}
function setTool(value){tool=value;document.querySelectorAll('[data-tool]').forEach(b=>{b.classList.toggle('selected',Number(b.dataset.tool)===tool);b.setAttribute('aria-pressed',String(Number(b.dataset.tool)===tool));});engine.tool=tool;updateTip();}
function cellFromEvent(e){return cellAtPoint(e.clientX,e.clientY,$('game').getBoundingClientRect());}
function paintCell({x,y},selected){
  if((selected===1||selected===3)&&project.spawn.x===x&&project.spawn.y===y){notify('Não é possível colocar chão ou espinho no início do herói. Mova o herói primeiro.');return;}
  if(selected===5){if(project.spawn.x===x&&project.spawn.y===y)return;project.spawn={x,y};project.grid[y][x]=0;}
  else {if(project.grid[y][x]===selected)return;if(selected===4)project.grid.forEach(row=>row.forEach((v,i)=>{if(v===4)row[i]=0;}));project.grid[y][x]=selected;}
  strokeChanged=true;
}
function paint(e){const cell=cellFromEvent(e);if(!cell){lastCell=null;return;}const selected=e.buttons===2?0:tool;const cells=selected===4||selected===5?[cell]:cellsBetween(lastCell,cell);cells.forEach(c=>paintCell(c,selected));lastCell=cell;sync();}
function cancelStroke(){if(painting&&strokeChanged){project=strokeStart;sync();}painting=false;strokeChanged=false;strokePointer=null;lastCell=null;}
window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){touchPointers.add(e.pointerId);if(touchPointers.size>1)cancelStroke();}},true);
['pointerup','pointercancel'].forEach(event=>window.addEventListener(event,e=>touchPointers.delete(e.pointerId)));
$('game').addEventListener('pointerdown',e=>{if(engine.mode!=='edit'||touchPointers.size>1||(e.pointerType==='touch'&&!touchDraw))return;e.preventDefault();$('game').focus({preventScroll:true});painting=true;strokeChanged=false;strokeStart=clone(project);lastCell=null;strokePointer=e.pointerId;$('game').setPointerCapture(e.pointerId);paint(e);});
$('game').addEventListener('pointermove',e=>{if(engine.mode!=='edit')return;engine.hover=cellFromEvent(e);if(painting&&e.pointerId===strokePointer)paint(e);engine.draw();});
function endStroke(e){if(e&&e.pointerId!==strokePointer)return;if(painting&&strokeChanged){history.push(strokeStart);if(history.length>60)history.shift();future=[];changed();}painting=false;strokeChanged=false;strokePointer=null;lastCell=null;}
$('game').addEventListener('pointerup',endStroke);$('game').addEventListener('pointercancel',cancelStroke);$('game').addEventListener('lostpointercapture',endStroke);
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
function hasUnsavedEdits(){return JSON.stringify(project)!==cleanBaseline&&!library.some(item=>JSON.stringify(item.project)===JSON.stringify(project));}
function replaceDraft(next){snapshot();project=clone(next);cleanBaseline=JSON.stringify(project);showIssue(null);edit();changed();}
function askReplace(next,message){
  if(JSON.stringify(project)===JSON.stringify(next))return;
  const apply=()=>{replaceDraft(next);notify('Cenário pronto para editar e testar.');};
  if(!hasUnsavedEdits()){apply();return;}
  pendingAction=apply;if(engine.running&&!engine.paused)engine.togglePause();
  $('confirm-message').textContent=message;$('confirm-dialog').showModal();
}
function askTemplate(template){const next=createProject(template);askReplace(next,`Trocar para «${next.name}»? Isso substitui o cenário que você está editando.`);}
document.querySelectorAll('[data-template]').forEach(b=>b.addEventListener('click',()=>askTemplate(b.dataset.template)));
$('new-game').addEventListener('click',()=>askTemplate('cloud'));$('cancel-new').addEventListener('click',()=>$('confirm-dialog').close());
$('confirm-new').addEventListener('click',()=>{const apply=pendingAction;$('confirm-dialog').close();apply?.();});
$('save-and-new').addEventListener('click',()=>{if(keepCopy()){const apply=pendingAction;$('confirm-dialog').close();apply?.();}});
$('confirm-dialog').addEventListener('close',()=>{pendingAction=null;});
$('touch-draw').addEventListener('click',()=>setTouchMode(true));$('touch-scroll').addEventListener('click',()=>setTouchMode(false));
$('zoom-editor').addEventListener('click',()=>{const zoomed=$('canvas-viewport').classList.toggle('zoomed');$('zoom-editor').setAttribute('aria-pressed',String(zoomed));$('zoom-editor').textContent=zoomed?'Reduzir cenário':'Ampliar cenário';});
touchDevice.addEventListener('change',updateTip);
$('edit-mode').addEventListener('click',edit);$('play-mode').addEventListener('click',play);$('play-top').addEventListener('click',play);$('restart').addEventListener('click',play);$('play-again').addEventListener('click',play);$('back-to-edit').addEventListener('click',edit);$('pause-game').addEventListener('click',()=>engine.togglePause());
document.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);engine.press(b.dataset.key,true);});['pointerup','pointercancel','lostpointercapture'].forEach(event=>b.addEventListener(event,()=>engine.press(b.dataset.key,false)));});
window.addEventListener('keydown',e=>{if(engine.mode!=='edit'||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;const modified=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();if(!modified&&/^[0-5]$/.test(e.key))setTool(Number(e.key));if(modified&&(key==='z'||key==='y')){e.preventDefault();$(key==='y'||e.shiftKey?'redo':'undo').click();}});
function saveLibrary(){try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(library));return true;}catch{notify('Não foi possível salvar. Baixe o jogo para guardar uma cópia.');return false;}}
function keepCopy(){
  if(library.some(item=>JSON.stringify(item.project)===JSON.stringify(project))){cleanBaseline=JSON.stringify(project);persist();notify('Esta versão já está em Meus jogos.');return true;}
  if(library.length>=40){notify('Sua coleção chegou a 40 jogos. Exclua um ou baixe uma cópia.');return false;}
  const item={id:crypto.randomUUID(),date:new Date().toISOString(),project:clone(project)};library.unshift(item);
  if(saveLibrary()){cleanBaseline=JSON.stringify(project);persist();sync();notify('Cópia guardada em Meus jogos.');return true;}library.shift();return false;
}
$('save-game').addEventListener('click',keepCopy);
function renderLibrary(){const list=$('library-list');list.replaceChildren();if(!library.length){const p=document.createElement('p');p.className='empty-library';p.textContent='Sua coleção começa com uma ideia.\nEdite o cenário e clique em “Guardar cópia em Meus jogos”.';list.append(p);return;}
  library.forEach(item=>{
    const card=document.createElement('article');card.className='saved-card';
    const info=document.createElement('div'),name=document.createElement('h3'),date=document.createElement('small');name.textContent=item.project.name||'Meu jogo';
    const savedDate=new Date(item.date),stamp=Number.isNaN(savedDate.getTime())?'Data indisponível':savedDate.toLocaleString('pt-BR',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
    date.textContent=`${stamp} · cópia ${item.id.slice(0,6)}`;info.append(name,date);
    const actions=document.createElement('div'),open=document.createElement('button');open.textContent='Abrir';
    open.addEventListener('click',()=>{$('library-dialog').close();askReplace(validateProject(item.project),'Abrir esta cópia substitui o rascunho que você está editando.');});
    const download=document.createElement('button');download.textContent='Baixar';download.addEventListener('click',()=>downloadGame(item.project));
    const remove=document.createElement('button');remove.textContent='Excluir';remove.className='delete-saved';
    remove.addEventListener('click',()=>{const index=library.findIndex(i=>i.id===item.id);const [removed]=library.splice(index,1);if(saveLibrary()){renderLibrary();sync();notify('Cópia removida de Meus jogos.',()=>{library.splice(Math.min(index,library.length),0,removed);if(saveLibrary()){renderLibrary();sync();}});}else library.splice(index,0,removed);});
    actions.append(open,download,remove);card.append(info,actions);list.append(card);
  });
}
function openDialog(id){if(engine.running&&!engine.paused)engine.togglePause();$(id).showModal();}
$('nav-library').addEventListener('click',()=>{renderLibrary();openDialog('library-dialog');});$('nav-help').addEventListener('click',()=>openDialog('help-dialog'));$('nav-editor').addEventListener('click',()=>{edit();document.querySelector('.workspace').scrollIntoView({behavior:'smooth',block:'start'});});
document.querySelectorAll('.close-dialog').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
function downloadGame(data){if(!canPlay(data))return;const blob=new Blob([exportHtml(data)],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=(data.name||'meu-jogo').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);notify('Abra o arquivo baixado no navegador para jogar, mesmo sem internet.');}
$('export-game').addEventListener('click',()=>downloadGame(project));
window.addEventListener('pagehide',persist);
setTouchMode(false);edit();persist();
