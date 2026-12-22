import {interfaces,resources,createInitialState} from './data.js';
import {normalize,classify,isStandaloneUrl,studyTransferIssue,validateBackup,formatTime,arrangeNotes,canvasBounds,nextCanvasSlot,MAX_CANVAS_Y,hasCapacity,MAX_ITEMS,editableSnapshot,editorStatus} from './core.js';

const paths={dashboard:'M3 3h7v7H3z M14 3h7v11h-7z M3 14h7v7H3z M14 18h7v3h-7z',canvas:'M4 4h16v16H4z M9 4v16 M9 11h11',map:'M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4 M6 16v-4h12v4',library:'M4 4h4v16H4z M10 4h4v16h-4z M16 5l4-1 3 15-4 1z',sparkles:'m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',book:'M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2z M12 6v15',search:'m21 21-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',arrow:'M5 12h14 M13 6l6 6-6 6',plus:'M12 5v14 M5 12h14',app:'M4 3h16v18H4z M4 8h16 M8 8v13',layout:'M3 4h18v16H3z M3 9h18 M14 9v11',cursor:'m5 3 14 9-7 1-3 7z',play:'m8 4 12 8-12 8z',blocks:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',game:'M7 8h10c3 0 4 3 4 7s-2 5-5 1H8c-3 4-5 3-5-1s1-7 4-7z M7 11v5 M4.5 13.5h5 M16 12h.1 M18 14h.1',code:'m8 6-6 6 6 6 M16 6l6 6-6 6 M14 3l-4 18',palette:'M12 3a9 9 0 1 0 0 18c4 0 0-5 4-5 7 0 7-13-4-13z M7 9h.1 M11 6h.1 M16 8h.1 M6 14h.1',flag:'M5 21V3h13l-3 4 3 4H5',copy:'M8 8h12v13H8z M16 8V3H3v13h5',heart:'M12 21C-4 11 2-2 12 7 22-2 28 11 12 21z',clock:'M12 7v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',check:'m5 12 4 4 10-10',close:'m6 6 12 12 M18 6 6 18',external:'M14 3h7v7 M21 3 10 14 M10 3H3v18h18v-7',help:'M9 8a3 3 0 0 1 6 0c0 3-3 2-3 6 M12 18h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',bot:'M5 7h14v13H5z M12 7V3 M9 12h.1 M15 12h.1 M9 16h6 M2 10v7 M22 10v7',edit:'m15 3 6 6-12 12H3v-6z M12 6l6 6',trash:'M3 6h18 M8 6V3h8v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7',folder:'M3 5h7l2 3h9v12H3z'};
const icon=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.sparkles}"/></svg>`;
const h=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID();
const routes=[['inicio','Visão geral','dashboard'],['canvas','Meu canvas','canvas'],['mapa','Mapa de interfaces','map'],['biblioteca','Biblioteca','library'],['prompts','Prompts & palavras','sparkles'],['estudos','Espaço de estudos','book'],['analisador','Desconstruir interface','search'],['agentes','Agentes & skills','bot']];
const main=document.querySelector('#main'),modal=document.querySelector('#modal');
const KEY='orbita-universe-v1';
const CANVAS_ZOOM_KEY='orbita-canvas-zoom';
let state=createInitialState(),storageHealthy=true;
try{const stored=localStorage.getItem(KEY);if(stored)state=validateBackup(JSON.parse(stored));}catch{storageHealthy=false;}
let deletedTask=null;
let route='inicio',libraryFilter='Todos',libraryQuery='',promptFilter='Todos',selectedConcept='webapp',mapZoom=1,canvasZoom=1,analysisResult=null,timerEnd=0,secondsLeft=25*60,searchQuery='';
try{canvasZoom=readCanvasZoom(localStorage.getItem(CANVAS_ZOOM_KEY));}catch{}
function readCanvasZoom(value){const zoom=Number(value);return zoom>=.5&&zoom<=1.5?zoom:1;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));storageHealthy=true;}catch{storageHealthy=false;toast('Não foi possível salvar. Exporte um backup para não perder suas ideias.');}document.querySelector('#save-status').textContent=storageHealthy?'Tudo salvo neste navegador':'Salvamento indisponível — exporte um backup';}
function toast(message){
 const el=document.querySelector('#toast');clearTimeout(toast.timeout);
 if(modal.open){
  el.classList.remove('visible');
  let status=modal.querySelector('.modal-status');
  if(!status){status=document.createElement('p');status.className='modal-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');document.querySelector('#modal-content').append(status);}
  status.textContent=message;status.scrollIntoView({block:'nearest'});return;
 }
 el.textContent=message;el.classList.add('visible');toast.timeout=setTimeout(()=>el.classList.remove('visible'),3500);
}
function roomFor(key){if(hasCapacity(state[key]))return true;toast(`Este espaço chegou a ${MAX_ITEMS} itens. Exporte um backup e remova um item antes de adicionar outro.`);return false;}
async function copy(text){try{await navigator.clipboard.writeText(text);toast('Pedido copiado. Sua próxima ideia começa aqui!');}catch{openDialog(`<div class="modal-heading"><h2>Seu pedido está pronto</h2>${closeButton()}</div><p>Selecione o texto abaixo e copie com Ctrl+C.</p><textarea rows="10" readonly>${h(text)}</textarea>`);modal.querySelector('textarea').select();}}
const closeButton=()=>`<button class="icon-button" data-action="close" aria-label="Fechar">${icon('close')}</button>`;
function openDialog(html){document.querySelector('#modal-content').innerHTML=html;const form=modal.querySelector('#note-form, #prompt-form, #task-edit-form');if(form?.dataset.id){const items=form.id==='note-form'?state.notes:form.id==='prompt-form'?state.prompts:state.tasks;form.dataset.original=editableSnapshot(items.find(i=>i.id===form.dataset.id));}if(!modal.open)modal.showModal();}
function header(eyebrow,title,description,button=''){return `<section class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${description}</p></div>${button}</section>`;}
const newButton=(label,action,value='')=>`<button class="button primary" data-action="${action}" data-value="${value}">${icon('plus')}${label}</button>`;
const sectionTitle=(title,link,go)=>`<div class="section-heading"><h2>${title}</h2>${link?`<button class="text-button" data-action="navigate" data-value="${go}">${link}${icon('arrow')}</button>`:''}</div>`;
function navigate(value){location.hash=value;if(route===value)render();}
function render(){route=location.hash.slice(1).split('?')[0]||'inicio';if(!routes.some(r=>r[0]===route))route='inicio';document.querySelector('#main-nav').innerHTML=routes.map(([id,label,i],index)=>`${index===6?'<span class="nav-label nav-tools">EXPLORAR & CRIAR</span>':''}<a href="#${id}" class="nav-item ${route===id?'active':''}" ${route===id?'aria-current="page"':''}>${icon(i)}<span>${label}</span>${id==='prompts'?`<span class="nav-count">${state.prompts.length}</span>`:''}${route===id?'<i></i>':''}</a>`).join('');document.querySelector('#page-crumb').textContent=routes.find(r=>r[0]===route)[1];document.querySelector('#breadcrumb').textContent=route==='analisador'||route==='agentes'?'Explorar & criar':'Meu espaço';document.title=`${routes.find(r=>r[0]===route)[1]} · Órbita`;main.innerHTML=({inicio:dashboard,canvas:canvasView,mapa:mapView,biblioteca:libraryView,prompts:promptsView,estudos:studyView,analisador:analyzerView,agentes:agentsView}[route])();setMenu(false);document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));document.querySelector('#save-status').textContent=storageHealthy?'Tudo salvo neste navegador':'Backup local não pôde ser lido — exporte antes de editar';}
function setMenu(open){
 document.querySelector('#sidebar').classList.toggle('open',open);
 document.querySelector('.menu-toggle').setAttribute('aria-expanded',open);
}
function closeMenu(){
 setMenu(false);
 document.querySelector('.menu-toggle').focus();
}
function dashboard(){const done=state.tasks.filter(t=>t.done).length;return `${header('SEU UNIVERSO, EM MOVIMENTO',`Olá, Isabela <span class="greeting-spark">✧</span>`,'Um lugar para pensar livre, conectar ideias e criar do seu jeito.',newButton('Nova ideia','new-note'))}
 <section class="welcome-banner"><div class="welcome-copy"><span class="pill">✧ &nbsp; IDEIAS MERECEM ESPAÇO</span><h2>Seu próximo universo<br>começa com uma ideia.</h2><p>Das anotações soltas às interfaces que você imagina.<br>Está tudo aqui, esperando para se conectar.</p><button class="button dark" data-action="navigate" data-value="canvas">Explorar meu canvas ${icon('arrow')}</button></div><div class="orbital-art" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="orbit orbit-three"></div><div class="orbit-center">✳</div><span class="floating-icon orbit-book">${icon('book')}</span><span class="floating-icon orbit-card">${icon('layout')}</span><span class="floating-icon orbit-spark">${icon('sparkles')}</span><span class="orbit-tiny one">✧</span><span class="orbit-tiny two">✦</span><span class="orbit-tiny three">✧</span><span class="orbit-caption">tudo se conecta por aqui</span></div></section>
 <div class="stats-row"><div>${icon('folder')}<strong>${state.notes.length}</strong><span>ideias no canvas</span></div><div>${icon('sparkles')}<strong>${state.prompts.length}</strong><span>prompts guardados</span></div><div>${icon('map')}<strong>10</strong><span>formas de criar</span></div><div>${icon('check')}<strong>${done}<small>/${state.tasks.length}</small></strong><span>atividades concluídas</span></div></div>
 ${sectionTitle('Seus espaços','Todos os caminhos','biblioteca')}<div class="spaces-grid">${[['canvas','canvas','peach','Meu canvas','Ideias livres, conexões infinitas.',`${state.notes.length} ideias esperando por você`],['mapa','map','lavender','Mapa de interfaces','Dê nome ao que você quer criar.','10 formatos para explorar'],['prompts','sparkles','green','Prompts & palavras','As palavras certas, sempre por perto.',`${state.prompts.length} pequenas faíscas criativas`]].map(([id,i,color,title,desc,bottom])=>`<a class="space-card" href="#${id}"><div class="space-card-top"><span class="icon-box ${color}">${icon(i)}</span><span class="corner-arrow">↗</span></div><h3>${title}</h3><p>${desc}</p><small>${bottom}</small></a>`).join('')}</div>
 <div class="dashboard-widgets"><section class="panel activities"><div class="section-heading"><h2>Um passo de cada vez <span class="subtle">${done}/${state.tasks.length}</span></h2><span class="tiny-label">MINHAS ATIVIDADES</span></div><div class="task-list">${state.tasks.map(t=>`<div class="task-row ${t.done?'done':''}"><input type="checkbox" data-task="${h(t.id)}" ${t.done?'checked':''} aria-label="${h(t.text)}"><span>${h(t.text)}</span><div class="task-actions"><button class="icon-button" data-action="edit-task" data-value="${h(t.id)}" aria-label="Editar atividade ${h(t.text)}">${icon('edit')}</button><button class="icon-button delete-task" data-action="delete-task" data-value="${h(t.id)}" aria-label="Excluir atividade ${h(t.text)}">${icon('close')}</button></div></div>`).join('')||'<p class="empty-small">Um dia cheio de possibilidades. Adicione seu primeiro passo.</p>'}</div>${deletedTask?'<div class="undo-task" role="status">Atividade excluída. <button class="text-button" data-action="undo-task">Desfazer exclusão</button></div>':''}<form id="task-form" class="inline-form"><span>+</span><input name="task" aria-label="Nova atividade" placeholder="Adicionar uma pequena conquista..." maxlength="500" required><button type="submit" aria-label="Adicionar atividade">↵</button></form></section>
 <section class="panel scratchpad"><div class="section-heading"><h2>Uma nota rápida</h2>${icon('edit')}</div><textarea id="quick-note" placeholder="Capture uma ideia antes que ela voe..." aria-label="Nota rápida" maxlength="20000">${h(state.quickNote)}</textarea><span class="note-caption">Sem regras. Só você e seus pensamentos.</span></section>
 <section class="panel focus-widget"><span class="tiny-label">UM RESPIRO PARA FOCAR</span><div class="focus-flower">✳</div><strong class="timer-number" id="timer-label">${formatTime(timerEnd?Math.max(0,Math.ceil((timerEnd-Date.now())/1000)):secondsLeft)}</strong><p>Uma coisa de cada vez.</p><button class="button outline" data-action="timer" id="timer-button">${icon(timerEnd?'clock':'play')}${timerEnd?'Pausar':'Começar foco'}</button><button class="text-button reset-focus" data-action="reset-timer">Reiniciar 25 minutos</button></section></div>
 <section class="discover-strip"><span class="icon-box lavender">${icon('search')}</span><div><h3>Viu uma interface e pensou “como eu peço isso”?</h3><p>Desmonte a ideia, entenda as peças e encontre as palavras.</p></div><button class="text-button" data-action="navigate" data-value="analisador">Vamos descobrir ${icon('arrow')}</button></section>`;}

function canvasView(){const board=canvasBounds(state.notes);return `${header('PENSAMENTO SEM LINHAS','Meu canvas <span class="heading-symbol">↗</span>','Arraste os cards pela alça. Role o quadro ou arraste o fundo para explorar.',newButton('Adicionar card','new-note'))}<div class="canvas-toolbar notes-toolbar"><span>${icon('canvas')} ${state.notes.length} ideias no seu radar</span>${zoomControls('canvas',canvasZoom,.5)}<button class="text-button" data-action="arrange">Organizar cards</button></div><div class="canvas-viewport" role="region" aria-label="Quadro de ideias" tabindex="0"><div class="canvas-board" style="width:${board.width*canvasZoom}px;height:${board.height*canvasZoom}px"><div class="canvas-scale" style="transform:scale(${canvasZoom})">${state.notes.map(n=>`<article class="canvas-note ${h(n.color)}" data-note="${h(n.id)}" style="left:${n.x}px;top:${n.y}px"><div class="note-handle" data-drag="${h(n.id)}" tabindex="0" role="group" aria-label="Mover ${h(n.title)}: arraste ou use as setas"><span>⠿</span><span>IDEIA LIVRE</span><div><button class="icon-button" data-action="edit-note" data-value="${h(n.id)}" aria-label="Editar ${h(n.title)}">${icon('edit')}</button><button class="icon-button" data-action="delete-note" data-value="${h(n.id)}" aria-label="Excluir ${h(n.title)}">${icon('close')}</button></div></div><h3>${h(n.title)}</h3><p>${h(n.text)}</p><button class="note-edit" data-action="edit-note" data-value="${h(n.id)}">Abrir ideia ${icon('arrow')}</button></article>`).join('')}<div class="canvas-hint">✧ &nbsp; Deixe espaço para o inesperado.</div></div></div></div><p class="view-footnote">Arraste pela alça superior ou use Tab + setas para mover. Abra um card para escrever.</p>`;}
function zoomControls(kind,zoom,min){
 const area=kind==='map'?'mapa':'canvas';
 return `<div class="zoom-controls"><button class="icon-button" data-action="${kind}-zoom" data-value="-0.1" aria-label="Diminuir ${area}" aria-disabled="${zoom<=min}">−</button><button class="zoom-reset" data-action="${kind}-zoom" data-value="reset" aria-label="Redefinir zoom do ${area} (${Math.round(zoom*100)}%)">${Math.round(zoom*100)}%</button><button class="icon-button" data-action="${kind}-zoom" data-value="0.1" aria-label="Ampliar ${area}" aria-disabled="${zoom>=1.5}">+</button></div>`;
}
function setZoom(kind,after){
 const isMap=kind==='map';
 const before=isMap?mapZoom:canvasZoom,min=isMap?.6:.5;
 if(after===before)return;
 if(isMap)mapZoom=after;else canvasZoom=after;
 const viewport=main.querySelector(isMap?'.map-scroll':'.canvas-viewport');
 if(!viewport)return;
 const {scrollLeft,scrollTop}=viewport;
 if(isMap){
  viewport.querySelector('.map-tree').style.setProperty('--map-zoom',after);
 }else{
  const board=canvasBounds(state.notes);
  const boardEl=viewport.querySelector('.canvas-board');
  boardEl.style.width=board.width*after+'px';
  boardEl.style.height=board.height*after+'px';
  boardEl.firstElementChild.style.transform=`scale(${after})`;
 }
 viewport.scrollTo(scrollLeft*after/before,scrollTop*after/before);
 const controls=main.querySelector('.zoom-controls');
 controls.children[0].setAttribute('aria-disabled',after<=min);
 controls.children[1].textContent=`${Math.round(after*100)}%`;
 controls.children[1].setAttribute('aria-label',`Redefinir zoom do ${isMap?'mapa':'canvas'} (${Math.round(after*100)}%)`);
 controls.children[2].setAttribute('aria-disabled',after>=1.5);
}
function updateZoom(kind,value){
 const before=kind==='map'?mapZoom:canvasZoom,min=kind==='map'?.6:.5;
 const after=value==='reset'?1:Math.max(min,Math.min(1.5,+(before+Number(value)).toFixed(1)));
 if(after===before)return;
 setZoom(kind,after);
 if(kind==='canvas')try{localStorage.setItem(CANVAS_ZOOM_KEY,after);}catch{}
}
function revealNote(note){
 const card=[...main.querySelectorAll('.canvas-note')].find(card=>card.dataset.note===note.id);
 card?.querySelector('[data-drag]').focus({preventScroll:true});
 card?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function interfaceCard(item){return `<article class="interface-card"><div class="space-card-top"><button class="icon-box ${item.color}" data-action="concept" data-value="${item.id}" aria-label="Conhecer ${item.name}">${icon(item.icon)}</button><button class="icon-button favorite ${state.favorites.includes(item.id)?'is-favorite':''}" data-action="favorite" data-value="${item.id}" aria-label="${state.favorites.includes(item.id)?'Remover':'Adicionar'} ${item.name} ${state.favorites.includes(item.id)?'dos':'aos'} favoritos" aria-pressed="${state.favorites.includes(item.id)}">${icon('heart')}</button></div><span class="tiny-label">${item.tag}</span><h3><button data-action="concept" data-value="${item.id}">${item.name}</button></h3><p>${item.desc}</p><div class="card-actions"><button class="text-button" data-action="concept" data-value="${item.id}">Entender ${icon('arrow')}</button><button class="copy-button" data-action="copy-interface" data-value="${item.id}">${icon('copy')} Copiar pedido</button></div></article>`;}
function conceptDetail(item){return `<span class="icon-box large ${item.color}">${icon(item.icon)}</span><span class="eyebrow">${item.tag}</span><h2 tabindex="-1">${item.name}</h2><p>${item.meaning}</p><h4>Quando faz sentido</h4><p>${item.use}</p><div class="concept-example"><span class="tiny-label">NA PRÁTICA</span><p>${item.example}</p></div><h4>Conversa com</h4><div class="tags">${item.neighbors.map(id=>{const related=interfaces.find(i=>i.id===id);return `<button class="related-concept" data-action="related-concept" data-value="${related.id}">${related.name} ${icon('arrow')}</button>`;}).join('')}</div><button class="button primary full-width" data-action="copy-interface" data-value="${item.id}">${icon('copy')}Copiar pedido pronto</button>`;}
function mapView(){
 const names=['Gen UI','React','Tailwind CSS','Design system','shadcn/ui','Tipos de navegação','Componentes'];
 return `${header('CADA COISA NO SEU LUGAR','Tudo está conectado.','Explore dez formatos de interface e as peças que você pode combinar em cada um.')}
 <div class="map-layout"><section class="map-panel"><div class="canvas-toolbar"><span>MAPA DE INTERFACES</span>${zoomControls('map',mapZoom,.6)}</div>
 <div class="map-scroll" tabindex="0" role="region" aria-label="Árvore de interfaces"><div class="map-tree" style="--map-zoom:${mapZoom}"><div class="tree-root">${icon('sparkles')} Interfaces digitais<small>O que a pessoa vê, sente e faz</small></div><div class="tree-trunk"></div>
 <div class="tree-columns">${['Experiências','Organização','Criação','Experimentação'].map(group=>`<section class="tree-column"><h2 class="tree-group">${group}</h2>${interfaces.filter(i=>i.group===group).map(i=>`<button class="tree-node${i.id===selectedConcept?' selected':''}" aria-pressed="${i.id===selectedConcept}" data-action="select-concept" data-value="${i.id}"><span class="mini-icon ${i.color}">${icon(i.icon)}</span>${i.name}</button>`).join('')}</section>`).join('')}</div>
 <div class="tree-foundation"><h2>Camadas que atravessam todos os formatos</h2><div>${names.map(name=>{const r=resources.find(r=>r.name===name);return `<button data-action="resource" data-value="${name}"><strong>${name}</strong><small>${r.type}</small></button>`;}).join('')}</div></div></div></div>
 <div class="map-caption"><span>Selecione um formato para ver exemplos e conexões.</span><a href="#biblioteca">Explorar biblioteca ↗</a></div></section>
 <section class="panel concept-panel" aria-label="Detalhes do formato">${conceptDetail(interfaces.find(i=>i.id===selectedConcept))}</section></div>
 <div class="info-callout">${icon('help')}<p><strong>Formato ≠ tecnologia ≠ estilo.</strong> Um dashboard pode ser feito em React, estilizado com Tailwind e seguir um design system. São camadas diferentes da mesma experiência.</p></div>`;
}
const compactMap=matchMedia('(max-width: 1150px)');
function showConcept(item){
 openDialog(`<div class="modal-heading"><span class="tiny-label">REPERTÓRIO DE INTERFACES</span>${closeButton()}</div><div class="concept-dialog">${conceptDetail(item)}</div>`);
 modal.querySelector('h2').focus();
}
function selectConcept(item){
 selectedConcept=item.id;
 for(const node of main.querySelectorAll('.tree-node')){
  const active=node.dataset.value===item.id;
  node.classList.toggle('selected',active);
  node.setAttribute('aria-pressed',active);
 }
 const panel=main.querySelector('.concept-panel');
 panel.innerHTML=conceptDetail(item);
 return panel;
}
function libraryView(){const filtered=interfaces.filter(i=>(libraryFilter==='Todos'||libraryFilter===i.group||(libraryFilter==='Favoritos'&&state.favorites.includes(i.id)))&&normalize(i.name+' '+i.desc).includes(normalize(libraryQuery)));return `${header('REPERTÓRIO PARA CRIAR MELHOR','Biblioteca de possibilidades','Dez famílias de interfaces. Muitas formas de misturar e fazer sua.',`<button class="button outline" data-action="navigate" data-value="mapa">${icon('map')}Ver no mapa</button>`)}<div class="filter-toolbar"><div class="filter-tabs">${['Todos','Experiências','Organização','Criação','Experimentação','Favoritos'].map(f=>`<button class="${libraryFilter===f?'active':''}" data-action="library-filter" data-value="${f}">${f}</button>`).join('')}</div><label class="filter-search">${icon('search')}<input id="library-search" placeholder="Encontrar um formato..." aria-label="Buscar formato" value="${h(libraryQuery)}"></label></div><div class="library-grid">${filtered.map(interfaceCard).join('')||'<div class="empty-state"><h3>Nenhuma órbita por aqui, ainda.</h3><p>Tente outro termo ou mude os filtros.</p></div>'}</div>${sectionTitle('As peças por trás das interfaces')}<p class="section-description">Tecnologias, conceitos e ferramentas — cada um no seu lugar.</p><div class="resource-grid">${resources.map(r=>`<button class="resource-card" data-action="resource" data-value="${r.name}"><span class="icon-box ${r.color}">${icon(r.icon)}</span><div><small>${r.type}</small><h3>${r.name}</h3></div><span>↗</span></button>`).join('')}</div>`;}
function promptsView(){const list=state.prompts.filter(p=>promptFilter==='Todos'||p.category===promptFilter);return `${header('PALAVRAS QUE ABREM CAMINHOS','Prompts & palavras','Guarde pedidos, direções de arte e aquelas palavras que fazem toda a diferença.',newButton('Guardar prompt','new-prompt'))}<div class="filter-tabs prompt-tabs">${['Todos','Criar','Refinar','Analisar','Palavras'].map(f=>`<button class="${promptFilter===f?'active':''}" data-action="prompt-filter" data-value="${f}">${f} ${f==='Todos'?`<small>${state.prompts.length}</small>`:''}</button>`).join('')}</div><div class="prompt-grid">${list.map((p,index)=>`<article class="prompt-card"><div class="space-card-top"><span class="prompt-category ${['lavender','peach','green','yellow'][index%4]}">${p.category==='Palavras'?'Aa':icon('sparkles')} ${h(p.category)}</span><div><button class="icon-button" data-action="edit-prompt" data-value="${h(p.id)}" aria-label="Editar ${h(p.title)}">${icon('edit')}</button><button class="icon-button" data-action="delete-prompt" data-value="${h(p.id)}" aria-label="Excluir ${h(p.title)}">${icon('trash')}</button></div></div><h3>${h(p.title)}</h3><p>${h(p.text)}</p><div class="tags">${p.tags.split(',').filter(t=>t.trim()).map(t=>`<span>${h(t.trim())}</span>`).join('')}</div><button class="text-button" data-action="copy-prompt" data-value="${h(p.id)}">${icon('copy')}Copiar prompt</button></article>`).join('')||'<div class="empty-state"><h3>A próxima boa frase pode ser sua.</h3><p>Guarde um prompt nesta categoria para começar.</p></div>'}</div><div class="info-callout">${icon('sparkles')}<p><strong>Um bom pedido tem direção.</strong> Combine: papel + objetivo + formato + comportamento + estilo + critérios de qualidade.</p></div>`;}
function studyView(){return `${header('UM POUCO MAIS DE CLAREZA, A CADA DIA','Espaço de estudos','Leia, conecte e escreva com suas próprias palavras.',`<button class="button outline" data-action="study-to-canvas">${icon('canvas')}Levar para o canvas</button>`)}<div class="study-layout"><aside class="study-index panel"><span class="tiny-label">TRILHA DE APRENDIZADO</span><h3>Entendendo interfaces</h3>${[['01','Do produto à página','webapp'],['02','Formatos e fronteiras','dashboard'],['03','Experimentar ou produzir?','playground'],['04','As peças do sistema','library']].map(([n,title,id])=>`<button data-action="study-lesson" data-value="${id}"><span>${n}</span>${title}${icon('arrow')}</button>`).join('')}<div class="study-tip">✧<p>Não precisa aprender tudo hoje. Só conectar o próximo ponto.</p></div></aside><section class="study-notebook panel"><div class="notebook-toolbar"><span>${icon('book')} MEU CADERNO ABERTO</span><span>Salvamento automático</span></div><input id="study-title" class="notebook-title" aria-label="Título do caderno" value="${h(state.studyTitle)}" maxlength="150"><textarea id="study-text" aria-label="Anotações de estudo" maxlength="100000" placeholder="O que fez sentido para você hoje?">${h(state.studyText)}</textarea><div class="notebook-bottom"><span id="word-count">${state.studyText.trim().split(/\s+/).filter(Boolean).length} palavras</span><button class="text-button" data-action="copy-study">${icon('copy')}Copiar anotações</button></div></section></div>`;}
function analyzerView(){return `${header('OLHAR DE PERTO, ENTENDER MELHOR','Desconstruir uma interface','Da referência às peças. Das peças ao seu próximo pedido.')}<div class="analyzer-layout"><section class="panel analysis-input"><span class="icon-box peach">${icon('search')}</span><h2>O que você está vendo?</h2><p>Descreva as telas, ações e elementos da interface. Vamos sugerir formatos a partir das suas palavras.</p><form id="analyze-form"><label for="analysis-text">DESCRIÇÃO DA REFERÊNCIA</label><textarea id="analysis-text" name="description" rows="8" required minlength="15" maxlength="20000" placeholder="Ex.: tem uma barra lateral, vários widgets com métricas, uma lista de tarefas e cards que posso arrastar...">${h(analysisResult?.text||'')}</textarea><button type="submit" class="button primary full-width">${icon('sparkles')}Desmontar essa ideia</button></form><small class="analysis-disclaimer">Análise local por palavras-chave, sem IA ou acesso a sites. É um ponto de partida, não uma identificação técnica. URLs sozinhas não são analisadas.</small><button class="text-button" data-action="analysis-example">Experimentar com um exemplo ${icon('arrow')}</button></section><section class="analysis-output" tabindex="-1" aria-label="Resultado da análise">${analysisResult?analysisMarkup(analysisResult):`<div class="analysis-empty"><div class="deconstruct-art"><span>${icon('layout')}</span><span>${icon('blocks')}</span><span>${icon('palette')}</span></div><h2>Cada interface conta uma história.</h2><p>Conte o que chamou sua atenção.<br>A gente organiza as possibilidades por aqui.</p><div class="tags"><span>Formato</span><span>Navegação</span><span>Componentes</span><span>Estilo</span></div></div>`}</section></div>${state.analyses.length?`${sectionTitle('Referências que você já explorou')}<div class="analysis-history">${state.analyses.slice().reverse().map(a=>`<div class="history-row"><button data-action="restore-analysis" data-value="${h(a.id)}">${icon('search')}<span>${h(a.text.slice(0,130))}${a.text.length>130?'…':''}</span></button><button class="icon-button" data-action="delete-analysis" data-value="${h(a.id)}" aria-label="Excluir análise">${icon('trash')}</button></div>`).join('')}</div>`:''}`;}
function analysisMarkup(result){const matches=classify(result.text);return `<div class="section-heading"><h2>Uma forma de enxergar</h2><span class="pill green">HIPÓTESES, NÃO CERTEZAS</span></div>${matches.length?matches.map((i,index)=>`<article class="analysis-match panel"><div class="space-card-top"><span class="icon-box ${i.color}">${icon(i.icon)}</span><span class="tiny-label">${index?'TAMBÉM PODE TER':'FORMATO A EXPLORAR'}</span></div><h3>${i.name}</h3><p>${i.desc}</p><small>Pistas na descrição: ${i.hits.map(h).join(', ')}</small><button class="text-button" data-action="concept" data-value="${i.id}">Entender esse formato ${icon('arrow')}</button></article>`).join(''):`<div class="panel"><h3>Ainda faltam algumas pistas.</h3><p>Descreva o que dá para fazer: arrastar cards? Montar blocos? Ver métricas? Jogar? Mais detalhes ajudam a encontrar um formato.</p></div>`}<div class="analysis-checklist"><h3>O que ainda vale observar</h3><p><strong>Navegação:</strong> barra lateral, abas ou uma página única?</p><p><strong>Componentes:</strong> cards, tabelas, botões, formulários?</p><p><strong>Estilo:</strong> editorial, minimalista, lúdico, técnico?</p><p><strong>Tecnologia:</strong> não pode ser confirmada só pela aparência.</p></div><button class="button dark" data-action="copy-analysis">${icon('copy')}Copiar pedido para recriar</button>`;}
const agentRoles=[['Designer de interfaces','Olhar visual + interação','Você é uma designer de produto e front-end sênior. Transforme objetivos em interfaces acessíveis, responsivas e funcionais. Priorize hierarquia, tipografia e feedback. Antes de codificar, explicite as hipóteses e o fluxo principal.','palette','lavender'],['Parceiro de estudos','Clareza + curiosidade','Você é meu parceiro de estudos. Explique um conceito por vez, conecte ao que eu já sei e use exemplos concretos. Termine com uma pergunta para eu testar minha compreensão. Diferencie fatos de hipóteses.','book','green'],['Curador de referências','Repertório + organização','Você é um curador de interfaces. Organize referências por objetivo, formato, comportamento e estilo. Compare sem presumir tecnologias. Para cada referência, proponha um pedido claro para experimentar uma direção semelhante.','library','peach']];
function agentsView(){return `${header('DÊ DIREÇÃO À SUA INTELIGÊNCIA CRIATIVA','Agentes & skills','Um lugar para organizar papéis, instruções e possibilidades.')}<div class="info-callout">${icon('bot')}<p><strong>Sua prateleira de configurações.</strong> Estes modelos geram instruções para copiar. Não executam agentes, não instalam plugins nem conectam serviços.</p></div><div class="agent-grid">${agentRoles.map(([name,sub,prompt,i,color])=>`<article class="panel agent-card"><span class="icon-box ${color}">${icon(i)}</span><span class="tiny-label">PAPEL / SYSTEM PROMPT</span><h2>${name}</h2><small>${sub}</small><p>${prompt}</p><button class="text-button" data-action="copy-text" data-value="${h(prompt)}">${icon('copy')}Copiar instruções</button></article>`).join('')}</div>${sectionTitle('O que é cada peça?')}<div class="definitions-grid">${[['Agente','Combina instruções, modelo e ferramentas para trabalhar em um objetivo.'],['System prompt','As instruções de base: papel, limites, comportamento e critérios de resposta.'],['Skill','Um procedimento reutilizável para uma tarefa específica, com passos e critérios.'],['Plugin','Um pacote que reúne ferramentas, skills ou integrações. Depende da plataforma.']].map(([name,desc])=>`<div class="panel"><h3>${name}</h3><p>${desc}</p></div>`).join('')}</div>`;}

function noteDialog(id){if(!id&&!roomFor('notes'))return;const n=state.notes.find(n=>n.id===id);openDialog(`<div class="modal-heading"><div><span class="eyebrow">UM LUGAR PARA A IDEIA</span><h2>${n?'Editar ideia':'O que está na sua órbita?'}</h2></div>${closeButton()}</div><form id="note-form" data-id="${h(id||'')}"><label>Título<input name="title" required maxlength="150" placeholder="Dê um nome para essa ideia" value="${h(n?.title||'')}"></label><label>Seus pensamentos<textarea name="text" rows="7" maxlength="20000" placeholder="Pode ser só o começo...">${h(n?.text||'')}</textarea></label><label>Cor do card<select name="color">${[['lavender','Lavanda'],['yellow','Manteiga'],['green','Sálvia'],['peach','Pêssego'],['pink','Rosa'],['blue','Azul']].map(([v,l])=>`<option value="${v}" ${n?.color===v?'selected':''}>${l}</option>`).join('')}</select></label><button class="button primary full-width" type="submit">${icon('plus')}${n?'Salvar ideia':'Guardar no canvas'}</button></form>`);}
function promptDialog(id){if(!id&&!roomFor('prompts'))return;const p=state.prompts.find(p=>p.id===id);openDialog(`<div class="modal-heading"><h2>${p?'Editar prompt':'Uma nova faísca criativa'}</h2>${closeButton()}</div><form id="prompt-form" data-id="${h(id||'')}"><label>Título<input name="title" required maxlength="150" value="${h(p?.title||'')}" placeholder="Como você quer encontrar depois?"></label><label>Categoria<select name="category">${['Criar','Refinar','Analisar','Palavras'].map(c=>`<option ${p?.category===c?'selected':''}>${c}</option>`).join('')}</select></label><label>Prompt ou palavras<textarea name="text" required rows="7" maxlength="20000" placeholder="As palavras certas...">${h(p?.text||'')}</textarea></label><label>Tags, separadas por vírgulas<input name="tags" maxlength="500" value="${h(p?.tags||'')}" placeholder="design, clareza, editorial"></label><button class="button primary full-width" type="submit">Guardar prompt ${icon('check')}</button></form>`);}
function confirmDelete(type,id){openDialog(`<div class="modal-heading"><h2>Deixar essa ideia ir?</h2>${closeButton()}</div><p>O item será excluído deste navegador. Você pode exportar um backup antes de continuar.</p><button class="button danger" data-action="confirm-delete" data-value="${h(id)}" data-type="${type}">Excluir item</button>`);}
function searchDialog(){openDialog(`<div class="modal-heading"><h2>O que vamos encontrar?</h2>${closeButton()}</div><label class="dialog-search">${icon('search')}<input id="global-search" placeholder="Ideias, formatos, prompts..." value="${h(searchQuery)}" aria-label="Busca global"></label><div id="search-results"></div>`);updateSearch();modal.querySelector('input').focus();}
function taskDialog(id){
 const task=state.tasks.find(t=>t.id===id);if(!task)return;
 openDialog(`<div class="modal-heading"><h2>Editar atividade</h2>${closeButton()}</div><form id="task-edit-form" data-id="${h(id)}"><label>Atividade<input name="text" required maxlength="500" value="${h(task.text)}"></label><button class="button primary full-width" type="submit">Salvar atividade</button></form>`);
}
function fieldError(input,message){
 const id='error-'+(input.id||input.name);
 let error=document.getElementById(id);
 if(!error){error=document.createElement('p');error.id=id;error.className='field-error';error.setAttribute('role','alert');(input.closest('.inline-form')||input).insertAdjacentElement('afterend',error);}
 error.textContent=message;input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby',id);input.focus();
}
function clearFieldError(input){
 if(input.getAttribute('aria-invalid')!=='true')return;
 document.getElementById(input.getAttribute('aria-describedby'))?.remove();input.removeAttribute('aria-invalid');input.removeAttribute('aria-describedby');
}
function revealAnalysis(){
 const output=main.querySelector('.analysis-output');
 output?.focus({preventScroll:true});output?.scrollIntoView({block:'start'});
}
function updateSearch(){const q=normalize(searchQuery);const items=[...routes.map(([id,title,i])=>({title,text:'Abrir espaço',keywords:id==='analisador'?'analisador reverso':'',i,action:'navigate',id})),...interfaces.map(i=>({title:i.name,text:i.desc,i:i.icon,action:'concept',id:i.id})),...resources.map(r=>({title:r.name,text:r.text,i:r.icon,action:'resource',id:r.name})),...[{title:state.studyTitle||'Caderno de estudos',text:state.studyText,i:'book',action:'navigate',id:'estudos'}],...agentRoles.map(([title,sub,prompt,i])=>({title,text:sub+' '+prompt,i,action:'navigate',id:'agentes'})),...state.notes.map(n=>({title:n.title,text:n.text,i:'canvas',action:'edit-note',id:n.id})),...state.prompts.map(p=>({title:p.title,text:p.text,keywords:p.tags,i:'sparkles',action:'edit-prompt',id:p.id}))];const found=items.filter(i=>normalize(i.title+' '+i.text+' '+(i.keywords||'')).includes(q)).slice(0,18);document.querySelector('#search-results').innerHTML=found.map(i=>`<button class="search-result" data-action="${i.action}" data-value="${h(i.id)}">${icon(i.i)}<div><strong>${h(i.title)}</strong><small>${h(i.text.slice(0,100))}</small></div>${icon('arrow')}</button>`).join('')||'<p>Nada por aqui. Tente outra palavra.</p>';}
function exportBackup(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`orbita-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Backup exportado. Guarde seu universo com você.');}
function analysisPrompt(){return `Quero recriar a experiência desta referência: ${analysisResult.text}\n\nSepare formato, navegação, componentes e estilo. Considere ${classify(analysisResult.text).map(i=>i.name).join(', ')||'o formato mais adequado ao objetivo'}. Proponha um fluxo funcional, responsivo e acessível. Não deduza tecnologias pela aparência. Explique as hipóteses antes de construir.`;}

document.addEventListener('click',async event=>{
 if(event.target.closest('#sidebar a[href]')&&document.querySelector('.menu-toggle').getAttribute('aria-expanded')==='true'){
  setMenu(false);
  main.focus({preventScroll:true});
 }
 const el=event.target.closest('[data-action]');if(!el)return;const {action,value}=el.dataset;
 if(action==='close'){modal.close();return;}
 if(action==='navigate'){modal.close();navigate(value);return;}
 if(action==='new-note'||action==='edit-note'){noteDialog(action==='edit-note'?value:undefined);return;}
 if(action==='new-prompt'||action==='edit-prompt'){promptDialog(action==='edit-prompt'?value:undefined);return;}
 if(action==='delete-note'||action==='delete-prompt'||action==='delete-analysis'){confirmDelete(action.replace('delete-',''),value);return;}
 if(action==='confirm-delete'){if(el.dataset.type==='analysis'&&analysisResult?.id===value)analysisResult=null;const key={note:'notes',prompt:'prompts',analysis:'analyses'}[el.dataset.type];state[key]=state[key].filter(i=>i.id!==value);save();modal.close();render();toast('Item excluído.');return;}
 if(action==='edit-task'){taskDialog(value);return;}
 if(action==='delete-task'){const index=state.tasks.findIndex(t=>t.id===value);if(index<0)return;deletedTask={item:{...state.tasks[index]},index};state.tasks.splice(index,1);save();render();main.querySelector('[data-action="undo-task"]').focus({preventScroll:true});return;}
 if(action==='undo-task'){if(!deletedTask||!roomFor('tasks'))return;if(!state.tasks.some(t=>t.id===deletedTask.item.id))state.tasks.splice(Math.min(deletedTask.index,state.tasks.length),0,deletedTask.item);deletedTask=null;save();render();toast('Atividade restaurada.');return;}
 if(action==='copy-interface'){copy(interfaces.find(i=>i.id===value).prompt);return;}
 if(action==='copy-prompt'){copy(state.prompts.find(i=>i.id===value).text);return;}
 if(action==='copy-text'){copy(value);return;}
 if(action==='copy-study'){copy(state.studyTitle+'\n\n'+state.studyText);return;}
 if(action==='concept'||action==='study-lesson'){showConcept(interfaces.find(i=>i.id===value));return;}
 if(action==='select-concept'||action==='related-concept'){
  const item=interfaces.find(i=>i.id===value);
  const panel=route==='mapa'?selectConcept(item):null;
  if(!panel||compactMap.matches||modal.open)showConcept(item);
  else if(action==='related-concept')panel.querySelector('h2').focus();
  return;
 }
 if(action==='resource'){const r=resources.find(r=>r.name===value);openDialog(`<div class="modal-heading"><span class="icon-box ${r.color}">${icon(r.icon)}</span>${closeButton()}</div><span class="eyebrow">${r.type}</span><h2>${r.name}</h2><p>${r.text}</p><div class="info-callout"><p>Uma peça do universo, não uma caixa para tudo. Escolha a tecnologia depois de entender o objetivo da interface.</p></div>`);return;}
 if(action==='favorite'){state.favorites=state.favorites.includes(value)?state.favorites.filter(i=>i!==value):[...state.favorites,value];save();render();return;}
 if(action==='library-filter'){libraryFilter=value;render();return;}
 if(action==='prompt-filter'){promptFilter=value;render();return;}
 if(action==='map-zoom'||action==='canvas-zoom'){updateZoom(action.split('-')[0],value);return;}
 if(action==='arrange'){arrangeNotes(state.notes);save();render();main.querySelector('[data-action="arrange"]').focus();return;}
 if(action==='timer'){if(timerEnd){secondsLeft=Math.max(0,Math.ceil((timerEnd-Date.now())/1000));timerEnd=0;}else{if(secondsLeft===0)secondsLeft=25*60;timerEnd=Date.now()+secondsLeft*1000;}render();return;}
 if(action==='reset-timer'){timerEnd=0;secondsLeft=25*60;render();return;}
 if(action==='export'){exportBackup();return;}
 if(action==='search'){searchDialog();return;}
 if(action==='close-menu'){closeMenu();return;}
 if(action==='menu'){
  const open=el.getAttribute('aria-expanded')==='false';
  setMenu(open);
  if(open)document.querySelector('#main-nav [aria-current="page"]').focus();
  return;
 }
 if(action==='collection'){if(value==='Design & interfaces'){libraryFilter='Todos';navigate('biblioteca');}else if(value==='Ideias para explorar')navigate('canvas');else navigate('estudos');return;}
 if(action==='help'){openDialog(`<div class="modal-heading"><h2>Seu universo, do seu jeito.</h2>${closeButton()}</div><p>O Órbita reúne suas ideias, estudos e referências de interfaces. Explore os espaços pelo menu, crie cards no canvas e copie pedidos prontos na biblioteca.</p><h3>Onde ficam minhas coisas?</h3><p>Seus dados ficam apenas neste navegador e neste endereço, sem conta e sem sincronização entre dispositivos. Use “Exportar meu universo” para guardar um backup e “Importar backup” para restaurar.</p><h3>Um lugar seguro para experimentar</h3><p>Os primeiros cards, tarefas e prompts são exemplos editáveis. O analisador sugere formatos a partir de palavras-chave; não acessa sites e não usa IA. Os agentes são modelos de instruções para copiar.</p>`);return;}
 if(action==='study-to-canvas'){
  const issue=studyTransferIssue(state.studyText);
  if(issue){fieldError(document.querySelector('#study-text'),issue);return;}
  if(!state.studyTitle.trim()){fieldError(document.querySelector('#study-title'),'Dê um título ao caderno antes de levar para o canvas.');return;}
  if(!roomFor('notes'))return;addNote({title:state.studyTitle.trim(),text:state.studyText,color:'green'});save();navigate('canvas');toast('Suas descobertas ganharam um lugar no canvas.');return;}
 if(action==='analysis-example'){document.querySelector('#analysis-text').value='Uma interface com barra lateral, dashboard de métricas e widgets. Posso arrastar cards em um canvas e salvar minhas anotações. Também tem uma biblioteca de referências com busca.';document.querySelector('#analysis-text').focus();return;}
 if(action==='copy-analysis'){copy(analysisPrompt());return;}
 if(action==='restore-analysis'){analysisResult=state.analyses.find(i=>i.id===value);render();revealAnalysis();return;}
});
document.addEventListener('submit',event=>{const form=event.target;if(!['task-form','task-edit-form','note-form','prompt-form','analyze-form'].includes(form.id))return;event.preventDefault();const data=Object.fromEntries(new FormData(form));
 const requiredFields={'task-form':[['task','Escreva uma atividade.']],'task-edit-form':[['text','Escreva uma atividade.']],'note-form':[['title','Dê um título à ideia.']],'prompt-form':[['title','Dê um título ao prompt.'],['text','Escreva o prompt ou as palavras.']],'analyze-form':[['description','Descreva a interface.']]}[form.id];
 for(const [name,message] of requiredFields){if(!data[name].trim()){fieldError(form.elements.namedItem(name),message);return;}}
 for(const name of ['title','task'])if(data[name])data[name]=data[name].trim();
 if(form.dataset.id&&['note-form','prompt-form','task-edit-form'].includes(form.id)){const status=editorStatus(form.id==='note-form'?state.notes:form.id==='prompt-form'?state.prompts:state.tasks,form.dataset.id,form.dataset.original);if(status!=='current'){toast(status==='deleted'?'Este item foi excluído em outra aba. Copie seu rascunho e crie um novo card ou prompt.':'Este item mudou em outra aba. Copie seu rascunho e reabra o editor para não sobrescrever a nova versão.');return;}}
 if(form.id==='task-edit-form'){const task=state.tasks.find(t=>t.id===form.dataset.id);task.text=data.text.trim();save();modal.close();render();toast('Atividade atualizada.');}
 if(form.id==='task-form'){if(!roomFor('tasks'))return;if(!data.task.trim())return;state.tasks.push({id:uid(),text:data.task.trim(),done:false});save();render();document.querySelector('#task-form input').focus();}
 if(form.id==='note-form'){
  if(!form.dataset.id&&!roomFor('notes'))return;
  if(!data.title.trim())return;
  const existing=state.notes.find(n=>n.id===form.dataset.id);
  const viewport=main.querySelector('.canvas-viewport');
  const scroll=viewport&&[viewport.scrollLeft,viewport.scrollTop];
  if(existing)Object.assign(existing,data);else addNote(data);
  save();modal.close();
  if(route!=='canvas')navigate('canvas');
  else{
   render();
   main.querySelector('.canvas-viewport').scrollTo(...scroll);
   revealNote(existing||state.notes.at(-1));
   pendingNote=null;
  }
  toast('Ideia guardada.');
 }
 if(form.id==='prompt-form'){if(!form.dataset.id&&!roomFor('prompts'))return;if(!data.title.trim()||!data.text.trim())return;const existing=state.prompts.find(p=>p.id===form.dataset.id);if(existing)Object.assign(existing,data);else state.prompts.push({...data,id:uid()});save();modal.close();if(!existing)promptFilter=data.category;if(route!=='prompts')navigate('prompts');else render();toast('Uma boa ideia merece boas palavras. Prompt salvo!');}
 if(form.id==='analyze-form'){if(!roomFor('analyses'))return;if(data.description.trim().length<15){toast('Conte um pouco mais: pelo menos 15 caracteres.');return;}if(isStandaloneUrl(data.description)){toast('Não acessamos links. Descreva o que aparece na interface.');return;}analysisResult={id:uid(),text:data.description.trim(),date:new Date().toISOString()};state.analyses.push(analysisResult);save();render();revealAnalysis();}
});
document.addEventListener('input',event=>{const el=event.target;clearFieldError(el);if(el.id==='quick-note'){state.quickNote=el.value;save();}if(el.id==='study-text'){state.studyText=el.value;save();document.querySelector('#word-count').textContent=`${el.value.trim().split(/\s+/).filter(Boolean).length} palavras`;}if(el.id==='study-title'){state.studyTitle=el.value;save();}if(el.id==='library-search'){const position=el.selectionStart;libraryQuery=el.value;render();const input=document.querySelector('#library-search');input.focus();input.setSelectionRange(position,position);}if(el.id==='global-search'){searchQuery=el.value;updateSearch();}});
document.addEventListener('change',event=>{if(event.target.dataset.task){const t=state.tasks.find(t=>t.id===event.target.dataset.task);t.done=event.target.checked;save();render();}if(event.target.id==='import-file'){const file=event.target.files[0];event.target.value='';if(!file)return;if(file.size>5*1024*1024){toast('Escolha um backup de até 5 MB.');return;}file.text().then(text=>{try{const backup=validateBackup(JSON.parse(text));openDialog(`<div class="modal-heading"><h2>Restaurar este universo?</h2>${closeButton()}</div><p>O backup tem ${backup.notes.length} ideias e ${backup.prompts.length} prompts. Ele substituirá seus dados atuais neste navegador.</p><button class="button outline" data-action="export">Exportar dados atuais</button> <button id="confirm-import" class="button primary">Restaurar backup</button>`);document.querySelector('#confirm-import').onclick=()=>{state=backup;analysisResult=null;deletedTask=null;save();modal.close();render();toast('Seu universo está de volta.');};}catch(error){toast(error instanceof SyntaxError?'Não foi possível importar: o arquivo não contém um JSON válido. Escolha um backup exportado pelo Órbita.':error.message);}}).catch(()=>toast('Não foi possível abrir esse arquivo.'));}});
let drag=null,pendingNote=null;
function addNote(data){
 pendingNote={...data,id:uid(),...nextCanvasSlot(state.notes)};
 state.notes.push(pendingNote);
}
function cardMovementBounds(card){
 const board=card.closest('.canvas-board');
 return {maxY:Math.min(MAX_CANVAS_Y,board.getBoundingClientRect().height/canvasZoom-card.offsetHeight),maxX:Math.min(1400,board.getBoundingClientRect().width/canvasZoom-card.offsetWidth)};
}
function moveCard(note,card,x,y,bounds){
 note.x=Math.max(0,Math.min(bounds.maxX,x));
 note.y=Math.max(0,Math.min(bounds.maxY,y));
 card.style.left=note.x+'px';
 card.style.top=note.y+'px';
}
document.addEventListener('pointerdown',event=>{
 if(event.button!==0||drag)return;
 const handle=event.target.closest('[data-drag]');
 if(handle&&!event.target.closest('button')){
  const note=state.notes.find(n=>n.id===handle.dataset.drag);
  const card=handle.closest('.canvas-note');
  drag={note,clientX:event.clientX,clientY:event.clientY,x:note.x,y:note.y,el:card,bounds:cardMovementBounds(card),pointer:event.pointerId};
  handle.setPointerCapture(event.pointerId);
 }else if(event.pointerType==='mouse'&&!event.target.closest('.canvas-note')){
  const viewport=event.target.closest('.canvas-board')?.parentElement;
  if(!viewport)return;
  drag={clientX:event.clientX,clientY:event.clientY,x:viewport.scrollLeft,y:viewport.scrollTop,el:viewport,pointer:event.pointerId};
  viewport.setPointerCapture(event.pointerId);
 }else return;
 drag.el.classList.add('dragging');
});
document.addEventListener('pointermove',event=>{
 if(!drag||drag.pointer!==event.pointerId)return;
 const dx=event.clientX-drag.clientX,dy=event.clientY-drag.clientY;
 if(drag.note)moveCard(drag.note,drag.el,drag.x+dx/canvasZoom,drag.y+dy/canvasZoom,drag.bounds);
 else drag.el.scrollTo(drag.x-dx,drag.y-dy);
});
function finishDrag(event){
 if(!drag||drag.pointer!==event.pointerId)return;
 drag.el.classList.remove('dragging');
 if(drag.note)save();
 drag=null;
}
document.addEventListener('pointerup',finishDrag);document.addEventListener('pointercancel',finishDrag);
document.addEventListener('keydown',event=>{
 const menuToggle=document.querySelector('.menu-toggle');
 if(!modal.open&&menuToggle.getAttribute('aria-expanded')==='true'&&menuToggle.getClientRects().length){
  if(event.key==='Escape'){
   closeMenu();
   return;
  }
  if(event.key==='Tab'){
   const sidebar=document.querySelector('#sidebar');
   const tabbable=[...sidebar.querySelectorAll('a[href], button, input, [tabindex]')].filter(el=>el.tabIndex>=0&&!el.matches(':disabled')&&el.getClientRects().length);
   const active=document.activeElement;
   if(!tabbable.includes(active)||active===(event.shiftKey?tabbable[0]:tabbable.at(-1))){
    event.preventDefault();
    (event.shiftKey?tabbable.at(-1):tabbable[0])?.focus();
   }
   return;
  }
 }
 if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();searchDialog();}
 const handle=event.target.closest('[data-drag]');
 if(event.target===handle&&handle&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)){
  event.preventDefault();
  const note=state.notes.find(n=>n.id===handle.dataset.drag),delta=event.shiftKey?50:10;
  const card=handle.closest('.canvas-note');
  moveCard(note,card,note.x+(event.key==='ArrowRight'?delta:event.key==='ArrowLeft'?-delta:0),note.y+(event.key==='ArrowDown'?delta:event.key==='ArrowUp'?-delta:0),cardMovementBounds(card));
  handle.scrollIntoView({block:'nearest',inline:'nearest'});
  save();
 }
});
setInterval(()=>{if(!timerEnd)return;const remaining=Math.max(0,Math.ceil((timerEnd-Date.now())/1000));const label=document.querySelector('#timer-label');if(label)label.textContent=formatTime(remaining);if(!remaining){secondsLeft=0;timerEnd=0;toast('Seu tempo de foco terminou. Que tal um respiro?');if(route==='inicio')render();}},500);
modal.addEventListener('click',event=>{if(event.target===modal){const rect=modal.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)modal.close();}});
window.addEventListener('hashchange',()=>{render();main.scrollTop=0;window.scrollTo(0,0);if(route==='canvas'&&pendingNote){revealNote(pendingNote);pendingNote=null;}else main.focus({preventScroll:true});});
window.addEventListener('storage',event=>{
 if(event.key===CANVAS_ZOOM_KEY){setZoom('canvas',readCanvasZoom(event.newValue));return;}
 if(event.key!==KEY||!event.newValue)return;
 try{
  const incoming=validateBackup(JSON.parse(event.newValue));
  const drafts=[...main.querySelectorAll('#task-form input, #analysis-text')].map(input=>({selector:input.id?`#${input.id}`:'#task-form input',value:input.value,start:input.selectionStart,end:input.selectionEnd,focused:document.activeElement===input}));
  state=incoming;if(analysisResult&&!state.analyses.some(a=>a.id===analysisResult.id))analysisResult=null;storageHealthy=true;drag=null;render();
  for(const draft of drafts){const input=main.querySelector(draft.selector);if(input){input.value=draft.value;if(draft.focused){input.focus({preventScroll:true});input.setSelectionRange(draft.start,draft.end);}}}
  toast('Seu universo foi atualizado em outra aba. Seus rascunhos foram mantidos.');
 }
 catch{toast('A atualização de outra aba não é compatível. Seus dados atuais foram mantidos.');}
});
render();
document.querySelector('#count-ideas').textContent=state.notes.length;
document.querySelector('#count-interfaces').textContent=interfaces.length;
new MutationObserver(()=>{document.querySelector('#count-ideas').textContent=state.notes.length;}).observe(main,{childList:true});
