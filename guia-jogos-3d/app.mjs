import {normalize,escapeHTML as e,filterRows,toggleSelection,safeRead} from './core.mjs';
import {visualReferences,gameGenres} from './reference-data.mjs';

const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const paths = {
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  code:'m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16',
  spark:'m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5ZM20 2v4m-2-2h4',
  eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  cube:'m12 2 9 5v10l-9 5-9-5V7Zm0 10L3 7m9 5 9-5m-9 5v10',
  pipeline:'M4 3h6v6H4zM14 15h6v6h-6zM7 9v9h7m3-15v8m-3-3 3 3 3-3',
  copy:'M9 9h11v12H9zM15 9V3H3v12h6',
  alert:'m12 3 10 18H2Zm0 6v5m0 3v1',
  layers:'m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5',
  search:'M20 20l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  check:'m5 12 4 4L20 5',
  close:'m6 6 12 12M6 18 18 6',
  moon:'M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z',
  sun:'M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2m-4 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  menu:'M3 6h18M3 12h18M3 18h18',
  book:'M3 3h7l2 2 2-2h7v17h-7l-2 2-2-2H3Zm9 2v17',
  compare:'M7 3v18m10-18v18M3 7h8m2 10h8',
};
const icon = (name, cls='') => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name] || paths.cube}"/></svg>`;
const navNames = ['O ecossistema','Por dentro do AI Studio','Modelos e ferramentas','Direção visual','Arquitetura e estilos','Pipeline de assets','Biblioteca de prompts','Limites e anti-padrões','Meta-stack recomendado'];
const navIcons = ['grid','code','spark','eye','cube','pipeline','copy','alert','layers'];
const architectureTabs=[['styles','8 estilos 2.5D'],['genres','Gêneros de jogos'],['engines','Engines'],['pillars','7 pilares visuais'],['performance','Performance & UI']];
const subtitles = [
  'Entenda o papel de cada ambiente. Escolha onde sua próxima ideia vai ganhar vida.',
  'Da primeira ideia ao preview: conheça os caminhos de entrada e as ferramentas de iteração.',
  'Código, imagens e interface têm papéis diferentes. Combine as ferramentas certas.',
  'Uma boa direção de arte começa antes da primeira linha de código.',
  'Explore gêneros, veja personagens de jogos reais e combine estilo visual, engine e performance.',
  'Do primeiro conceito ao arquivo .glb: cada etapa entrega a base da próxima.',
  'Seis templates para sair da página em branco. Copie, adapte e comece a criar.',
  'Saiba onde a automação ajuda — e onde a engenharia e a revisão ainda fazem diferença.',
  'Um percurso de cinco fases para conectar prototipagem, arte e produção.'
];
let data, page=1, architectureTab='styles', selected=[], selectedTable='', activeStage={assets:0,meta:0}, promptVariants={}, searchQuery='', toastTimer;
let readSections = safeRead(()=>window.localStorage,'playbook-read',[]);
if (!Array.isArray(readSections)) readSections=[];
const tableState={}, comparisons={}, sourceOpen={};
const visitedStages={assets:new Set([0]),meta:new Set([0])}, copyStates=new WeakMap();
const calibrationDefaults={fov:20,sun:45,bloom:.4,fog:.15};
let calibrationValues={...calibrationDefaults}, pendingSearch=null, menuScroll=0;
const performanceChecks=new Set();
const performanceItems=[
  'Medir 50–100 draw calls por frame no celular; usar InstancedMesh e atlas de textura.',
  'Limitar pixelRatio a no máximo 2.',
  'Usar blob shadows ou no máximo uma luz direcional com shadow map de 1024 px.',
  'Evitar PointLights com sombra e seus seis passes extras por quadro.',
  'Assar iluminação e AO no Blender em UV2 sem sobreposição (uv1 no Three.js).',
  'Comprimir malhas com Meshopt e texturas com KTX2, mantendo-as comprimidas na VRAM.',
  'Validar 30–60 FPS no mobile, 60 FPS no desktop e carregamento abaixo de 5 segundos.'
];
const starterPrompts={
  studio:{title:'Primeiro jogo no AI Studio',text:'Ask me questions about the plan first.'},
  visual:{title:'Alinhamento antes do código',text:'Ask me questions about the plan first'}
};
const tableNames={environments:'ambientes',styles:'estilos',engines:'engines',pillars:'pilares visuais',features:'recursos do Build Mode'};
const themes = safeRead(()=>window.localStorage,'playbook-theme','light');
document.documentElement.dataset.theme = themes === 'dark' ? 'dark' : 'light';
const store=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{/* Reading still works without storage. */}};
function toast(message) {
  $$('#toast, .dialog-toast').forEach(node=>node.classList.remove('visible'));
  const node=$('#modal').open?$('.dialog-toast'):$('#toast');
  node.textContent=message;node.classList.add('visible');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove('visible'),3200);
}
function updateTheme() {const dark=document.documentElement.dataset.theme==='dark';$('#theme-icon').innerHTML=icon(dark?'sun':'moon');$('#theme-label').textContent=dark?'Modo claro':'Modo escuro';$('#theme-button').setAttribute('aria-pressed',String(dark));}
updateTheme();
$('#theme-button').onclick=()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';store('playbook-theme',document.documentElement.dataset.theme);updateTheme();};
$('#search-icon').innerHTML=icon('search');$('#menu-button').innerHTML=icon('menu');$('#close-modal').innerHTML=icon('close');
function closeMenu({restoreFocus=true}={}) {
  const sidebar=$('#sidebar');if(!sidebar.classList.contains('open'))return;
  sidebar.classList.remove('open');$('#scrim').hidden=true;
  $('#menu-button').setAttribute('aria-expanded','false');
  sidebar.removeAttribute('role');sidebar.removeAttribute('aria-modal');
  $('.app-shell').inert=false;$('#compare-tray').inert=false;
  document.body.classList.remove('menu-open');
  document.body.style.top='';window.scrollTo(0,menuScroll);
  if(restoreFocus)$('#menu-button').focus({preventScroll:true});
}
$('#menu-button').onclick=()=>{
  if($('#sidebar').classList.contains('open')){closeMenu();return;}
  menuScroll=window.scrollY;document.body.style.top=-menuScroll+'px';
  document.body.classList.add('menu-open');
  $('#sidebar').classList.add('open');$('#scrim').hidden=false;
  $('#sidebar').setAttribute('role','dialog');$('#sidebar').setAttribute('aria-modal','true');
  $('#menu-button').setAttribute('aria-expanded','true');
  $('.app-shell').inert=true;$('#compare-tray').inert=true;
  const focusCurrent=()=>{if($('#sidebar').classList.contains('open'))$('#navigation [aria-current="page"]').focus({preventScroll:true});};
  focusCurrent();
  // Retry after layout: focus can be rejected while the drawer is hidden.
  requestAnimationFrame(()=>{if(!$('#sidebar').contains(document.activeElement))focusCurrent();});
};
$('#scrim').onclick=()=>closeMenu();
$('#close-menu').onclick=()=>closeMenu();
matchMedia('(max-width:740px)').addEventListener('change',event=>{if(!event.matches)closeMenu({restoreFocus:false});});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape')closeMenu();
  if((event.ctrlKey||event.metaKey)&&event.key==='k'){event.preventDefault();closeMenu({restoreFocus:false});openSearch();}
  if(event.key==='Tab'&&$('#sidebar').classList.contains('open')){
    const controls=$$('a,button:not(:disabled)', $('#sidebar')).filter(el=>el.getClientRects().length);
    const first=controls[0],last=controls.at(-1);
    if(!$('#sidebar').contains(document.activeElement)){event.preventDefault();(event.shiftKey?last:first).focus();}
    else if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  }
});
function navigation() {
  $('#navigation').innerHTML=navNames.map((name,i)=>`<a href="?#${i+1}" ${page===i+1?'aria-current="page"':''} class="${page===i+1?'active':''}">${icon(navIcons[i])}<span>${e(name)}</span><small>${readSections.includes(i+1)?icon('check'):String(i+1).padStart(2,'0')}</small></a>`).join('');
  const count=readSections.filter(n=>Number.isInteger(n)&&n>=1&&n<=9).length;
  $('#reading-count').textContent=`${count} de 9`;
  $('#reading-progress').style.width=`${count/9*100}%`;
}
function scene(style=2, hero=false) {
  const palette=[['var(--art-lilac)','var(--art-purple)'],['var(--art-sand)','var(--art-brown)'],['var(--art-mint)','var(--art-green)'],['var(--art-pink)','var(--art-red)'],['var(--art-slate)','var(--art-blue)'],['var(--art-mint)','var(--art-green)'],['var(--art-slate)','var(--art-purple)'],['var(--art-sand)','var(--art-brown)']][style];
  const project=(x,y,z=0)=>[260+(x-y)*1.5,220+(x+y)*.7-z];
  const pts=points=>points.map(p=>project(...p).join(',')).join(' ');
  const cube=(x,y,w,d,h,color)=>`<g><polygon points="${pts([[x,y,0],[x+w,y,0],[x+w,y,h],[x,y,h]])}" fill="${palette[1]}"/><polygon points="${pts([[x+w,y,0],[x+w,y+d,0],[x+w,y+d,h],[x+w,y,h]])}" fill="${color}"/><polygon points="${pts([[x,y,h],[x+w,y,h],[x+w,y+d,h],[x,y+d,h]])}" fill="${palette[0]}"/></g>`;
  const tree=(x,y,size)=>{const [tx,ty]=project(x,y);return `<g transform="translate(${tx} ${ty})"><path d="M0 1v-35" stroke="var(--art-brown)" stroke-width="7"/>${style===5?`<path d="m-23-30 23-13 23 13v-32L0-75-23-62Z" fill="${palette[1]}"/>`:`<path d="m0-${size+27} 25 44H14l18 24h-64l18-24h-11Z" fill="${palette[1]}"/><path d="m0-${size+27} 25 44H14l18 24H0Z" fill="${palette[0]}"/>`}</g>`;};
  return `<svg viewBox="0 0 520 360" role="img" aria-label="Diorama isométrico esquemático com ilha, árvores, ruínas e portal" class="diorama style-${style} ${hero?'hero-diorama':''}"><g class="scene-grid" fill="none" stroke="var(--art-grid)" stroke-width=".8">${Array.from({length:11},(_,i)=>`<path d="M${50+i*35} 300l210-100M${50+i*35} 200l210 100"/>`).join('')}</g><ellipse cx="260" cy="304" rx="160" ry="24" fill="var(--art-shadow)"/>${cube(-72,-72,144,144,14,palette[1])}<polygon points="${pts([[-64,-64,15],[64,-64,15],[64,64,15],[-64,64,15]])}" fill="${palette[0]}"/><path d="${[[0,-60,16],[0,0,16],[60,0,16]].map((p,i)=>`${i?'L':'M'}${project(...p)}`).join(' ')}" fill="none" stroke="var(--art-path)" stroke-width="22"/>${tree(-43,-43,49)}${tree(-48,23,39)}${cube(-22,-32,16,16,60,palette[1])}${cube(20,-32,16,16,60,palette[1])}${cube(-22,-32,58,16,74,palette[1])}<polygon points="${pts([[-5,-29,15],[20,-29,15],[20,-29,65],[-5,-29,65]])}" fill="var(--art-portal)"/>${cube(-22,-32,58,16,14,palette[1])}${tree(49,-41,37)}${cube(32,32,19,16,13,palette[1])}${cube(-12,21,12,12,19,'var(--art-purple)')}<circle cx="${project(-6,27,29)[0]}" cy="${project(-6,27,29)[1]}" r="8" fill="var(--art-head)"/>${hero?`<g class="diagram-label"><path d="M370 97h55v40"/><text x="376" y="87">MUNDO 3D</text><path d="M73 268H37v-35"/><text x="24" y="224">CÂMERA FIXA</text><text x="294" y="315">SUA PRÓXIMA IDEIA</text></g>`:''}</svg>`;
}
function pageHead() {return `<div class="page-heading"><div><p class="eyebrow">GUIA DE CRIAÇÃO <span>/</span> CAPÍTULO ${String(page).padStart(2,'0')}</p><h1>${page===1?'Seu mapa para criar mundos.':e(navNames[page-1])}</h1><p>${subtitles[page-1]}</p></div><button class="button quiet read-button" data-read="${page}" aria-pressed="${readSections.includes(page)}">${icon(readSections.includes(page)?'check':'book')}${readSections.includes(page)?'Seção lida':'Marcar como lida'}</button></div>`;}
function sectionTitle(title,small='') {return `<div class="section-title"><h2>${title}</h2>${small?`<span>${small}</span>`:''}</div>`;}
function sourceDetails() {return `<details class="source-details" ${sourceOpen[page]?'open':''}><summary>${icon('book')} Ler a seção completa do material original</summary><div class="source-text">${(page===1?data.intro+'\n':'').concat(data.sections[page-1].text).split('\n').filter(Boolean).map(line=>/^\d\.\d /.test(line)?`<h3>${e(line)}</h3>`:`<p>${e(line)}</p>`).join('')}</div></details>`;}
function table(key) {
  const rows=data.tables[key],fields=Object.keys(rows[0]);
  const extra=key==='styles'?['Custo mobile',['Muito Baixo','Baixo','Médio']]:key==='engines'?['Suporte WebGPU',['Sim','Não']]:null;
  return `<section class="table-panel" data-table="${key}" aria-label="Tabela de ${tableNames[key]}">
    <div class="table-toolbar"><label class="table-search">${icon('search')}<input data-filter="${key}" value="${e(tableState[key]?.query||'')}" placeholder="Filtrar ${tableNames[key]}..." aria-label="Filtrar ${tableNames[key]}"></label>
    ${extra?`<label class="category-filter"><span>${extra[0]}</span><select data-category="${key}" data-field="${extra[0]}" aria-label="Filtrar por ${extra[0]}"><option value="">Todos</option>${extra[1].map(v=>`<option value="${v}" ${tableState[key]?.category===v?'selected':''}>${v}</option>`).join('')}</select></label>`:''}
    <button class="clear-filters button quiet" data-clear-filters="${key}">Limpar filtros</button><span class="row-count"></span><span class="table-hint">Selecione até 3 para comparar</span></div>
    <div class="table-scroll" role="region" tabindex="0" aria-label="Tabela de ${tableNames[key]}, role horizontalmente"><table><thead><tr><th class="select-cell"><span class="sr-only">Comparar</span></th>${fields.map((f,i)=>`<th scope="col"><button data-sort="${key}" data-column="${i}">${e(f)} <span aria-hidden="true">↕</span></button></th>`).join('')}</tr></thead><tbody></tbody></table></div>
    <p class="table-empty empty" hidden>Nenhum resultado. Tente outro termo ou use “Limpar filtros”.</p></section>`;
}
function updateTable(key) {
  const panel=$(`[data-table="${key}"]`);if(!panel)return;
  const state=tableState[key]||{};
  const fields=Object.keys(data.tables[key][0]);
  let rows=filterRows(data.tables[key],state.query,state.field,state.category);
  if(state.sort!==undefined)rows=rows.toSorted?rows.toSorted((a,b)=>a[fields[state.sort]].localeCompare(b[fields[state.sort]],'pt-BR')*(state.reverse?-1:1)):[...rows].sort((a,b)=>a[fields[state.sort]].localeCompare(b[fields[state.sort]],'pt-BR')*(state.reverse?-1:1));
  $('.row-count',panel).textContent=`${rows.length} de ${data.tables[key].length}`;
  $$('thead th',panel).forEach((th,i)=>{
    th.removeAttribute('aria-sort');const arrow=$('[aria-hidden]',th);
    if(arrow)arrow.textContent=state.sort===i-1?(state.reverse?'↓':'↑'):'↕';
    if(state.sort===i-1)th.setAttribute('aria-sort',state.reverse?'descending':'ascending');
  });
  $('.table-empty',panel).hidden=rows.length>0;$('.table-scroll',panel).hidden=!rows.length;
  $('tbody',panel).innerHTML=rows.map(row=>{const idx=data.tables[key].indexOf(row),checked=selectedTable===key&&selected.includes(idx);return `<tr data-row="${idx}" class="${checked?'selected':''}"><td><label class="compare-choice"><input type="checkbox" data-compare="${key}" data-index="${idx}" aria-label="Comparar ${e(row[fields[0]])}" ${checked?'checked':''}></label></td>${fields.map((f,i)=>`<${i?'td':'th scope="row"'}>${i?'':`<span class="row-icon">${icon(key==='engines'?'code':key==='pillars'?'eye':'cube')}</span>`}${e(row[f])}</${i?'td':'th'}>`).join('')}</tr>`;}).join('');
}
function compareTray() {
  const tray=$('#compare-tray');tray.hidden=!selected.length;document.body.classList.toggle('comparison-active',Boolean(selected.length));
  tray.innerHTML=`${icon('compare')}<div><strong>${selected.length} ${selected.length===1?'item selecionado':'itens selecionados'} · ${tableNames[selectedTable]||''}</strong><small>${selected.length<2?'Escolha mais um para comparar.':'Compare os detalhes lado a lado.'}</small></div><button class="button primary" data-open-compare ${selected.length<2?'disabled':''}>Comparar ${icon('arrow')}</button><button class="icon-button" data-clear-compare aria-label="Limpar comparação">${icon('close')}</button>`;
}
function home() {return `<section class="hero"><div class="hero-copy"><p class="eyebrow">DO PRIMEIRO PROMPT AO PLAY</p><h2>Da sua ideia ao<br>próximo <em>mundo.</em></h2><p>Conecte o ecossistema Google AI, encontre seu estilo visual e transforme um conceito em um jogo web 2.5D ou 3D.</p><div class="hero-actions"><a class="button primary" href="?#5">Explorar possibilidades ${icon('arrow')}</a><a href="?#9" class="text-link">Ver o caminho completo ↗</a></div></div><button class="hero-art hero-reference" data-style="2" aria-label="Ver referência real de personagem: TUNIC"><img src="${visualReferences[2].scene}" alt="${e(visualReferences[2].alt)}" width="1280" height="720"><span class="art-caption">TUNIC · captura real do jogo ↗</span></button></section>
    <div class="stats"><a href="?#1"><span class="stat-icon">${icon('grid')}</span><strong>03</strong><div>Ambientes<span>Um lugar para cada etapa</span></div>${icon('arrow')}</a><a href="?#5"><span class="stat-icon purple">${icon('cube')}</span><strong>08</strong><div>Estilos visuais<span>Encontre a sua linguagem</span></div>${icon('arrow')}</a><a href="?#7"><span class="stat-icon sand">${icon('copy')}</span><strong>06</strong><div>Prompts prontos<span>Copie, adapte e construa</span></div>${icon('arrow')}</a></div>
    ${sectionTitle('Cada ferramenta, um papel.','01 / O ecossistema')}
    <p class="section-intro">Valide uma mecânica no Playground, prototipe no Build Mode e escale a produção em uma IDE agêntica.</p>${table('environments')}
    <div class="insight">${icon('spark')}<div><strong>Comece pequeno. Conecte quando precisar.</strong><p>Nenhuma IA fecha o pipeline sozinha. Um vertical slice jogável vale mais que um projeto enorme sem direção.</p></div><a href="?#9">Montar meu percurso ${icon('arrow')}</a></div>`;}
function studio() {
  const options=[['Prompt direto','Descreva a mecânica, use voz ou acople imagens e dados com AI Chips.'],['I’m Feeling Lucky','Explore uma ideia gerada automaticamente e use-a como ponto de partida.'],['Remix da galeria','Inspecione um jogo da App Gallery e adapte o código com Copy App.'],['Importar do GitHub','Continue um repositório existente pelo menu Add files.']];
  return `<div class="split-banner"><div><p class="eyebrow">BUILD MODE</p><h2>Descreva. Jogue. Refine.</h2><p>O material descreve Web apps com React / Next.js / Angular + Node.js e Android nativo com Kotlin + Jetpack Compose.</p><a class="text-link" href="https://aistudio.google.com/apps" target="_blank" rel="noopener">Abrir Google AI Studio ↗</a></div><div class="code-window"><div><i></i><i></i><i></i><span>seu-primeiro-jogo / prompt</span></div><p><span>01</span> Ask me questions about the plan first.</p><p><span>02</span> Câmera · controles · estilo · orçamento</p><p><span>03</span> Um vertical slice. Um loop divertido.</p><button class="button quiet" data-copy-starter="studio" aria-label="Copiar prompt: Primeiro jogo no AI Studio">${icon('copy')} Copiar prompt inicial</button></div></div>${sectionTitle('Quatro jeitos de começar')}<div class="entry-grid">${options.map((o,i)=>`<button class="entry-card ${i===0?'active':''}" data-entry="${i}" aria-pressed="${i===0}"><span>0${i+1}</span><strong>${o[0]}</strong>${icon('arrow')}</button>`).join('')}</div><div class="entry-detail" id="entry-detail">${options[0][1]}</div>${sectionTitle('Do ajuste visual à publicação','Recursos descritos no material')}${table('features')}`;
}
function models() {
  const blocks=data.sections[2].text.split('\n').filter(line=>/^(Gemini 4 |Nano Banana 3:|Google Stitch:)/.test(line));
  return `${sectionTitle('Um ecossistema. Especialidades diferentes.')}<div class="model-grid">${blocks.map((line,i)=>{const [name,...rest]=line.split(': ');return `<article class="model-card"><div class="model-card-top">${icon(i<3?'spark':i===3?'eye':'layers')}<span>${i<3?'RACIOCÍNIO & CÓDIGO':i===3?'GERAÇÃO VISUAL':'DESIGN DE INTERFACE'}</span></div><h2>${e(name)}</h2><p>${e(rest.join(': '))}</p></article>`;}).join('')}</div><div class="insight">${icon('layers')}<div><strong>Separe os papéis, mantenha a identidade.</strong><p>Gemini para lógica e shaders. Nano Banana para conceitos e imagens. Stitch para menus, HUD e regras de design.</p></div><a href="?#6">Conectar o pipeline ${icon('arrow')}</a></div>`;
}
function visual() {
  const items=[['Alinhe antes de codar','Trave câmera, gênero, estilo, controles e orçamento. Comece com “Ask me questions about the plan first”.'],['Crie um Alvo 2K','Capture a cena sem HUD, peça uma reinterpretação visual e compare original e alvo para orientar luzes e shaders.'],['Calibre no preview','Use sliders para testar valores. Exporte JSON e peça para fixar a configuração no código.'],['Feche o ciclo de crítica','No Antigravity, Blender MCP e testes de navegador conectam modelagem, inspeção e refinamento.']];
  return `<div class="principle-grid">${items.map((x,i)=>`<article><span class="step-number">0${i+1}</span><h2>${x[0]}</h2><p>${x[1]}</p>${i===0?`<button class="button quiet starter-copy" data-copy-starter="visual" aria-label="Copiar prompt: Alinhamento antes do código">${icon('copy')} Copiar prompt inicial</button>`:''}</article>`).join('')}</div>${sectionTitle('Explore o painel de calibração','Demonstração esquemática, não uma engine 3D')}<div class="calibration"><div class="calibration-art" id="calibration-art">${scene(2)}<span id="calibration-caption">Estudo visual · FOV 20°</span></div><div class="calibration-controls"><h3>Ajuste a intenção visual</h3><p>Experimente a escala e a atmosfera do estudo. Leve os parâmetros para sua engine.</p>${[['fov','Campo de visão','°',15,45,20],['sun','Ângulo do sol','°',0,180,45],['bloom','Bloom','',0,2,.4],['fog','Névoa','',0,1,.15]].map(([id,label,unit,min,max,value])=>`<label>${label}<output id="out-${id}">${calibrationValues[id]}${unit}</output><input data-tuning="${id}" type="range" min="${min}" max="${max}" step="${max<=2?.05:1}" value="${calibrationValues[id]}" aria-label="${label}"></label>`).join('')}<button class="button primary" data-copy-settings>${icon('copy')} Copiar configurações JSON</button><button class="text-link" data-reset-settings>Restaurar valores</button></div></div>`;
}
function architecture() {
  const tabs=architectureTabs;
  let inner='';
  if(architectureTab==='styles')inner=`<p class="section-intro reference-intro"><strong>Personagens de jogos reais, não imagens geradas.</strong> Recortes de capturas publicadas pelos criadores na Steam. Clique para ampliar e ver a cena completa, o jogo e a fonte.</p><div class="style-gallery">${data.tables.styles.map((row,i)=>{const ref=visualReferences[i];return `<button class="style-card" data-style="${i}" aria-label="Explorar ${e(Object.values(row)[0])}: personagem de ${e(ref.game)}"><img src="${ref.image}" alt="${e(ref.alt)}" width="640" height="640" loading="lazy" decoding="async"><span><strong>${e(Object.values(row)[0].replace(/^\d\. /,''))}</strong><small>${e(ref.game)}</small><small>${e(ref.genre)}</small><em>Ver personagem e cena ↗</em></span></button>`;}).join('')}</div><p class="reference-credit">Imagens dos respectivos titulares. Recortes apenas para destacar o personagem; as cenas completas e os créditos estão em cada referência.</p>${sectionTitle('Escolha seu equilíbrio entre estética e performance')}${table('styles')}`;
  if(architectureTab==='genres')inner=genreBrowser();
  if(architectureTab==='engines')inner=`<div class="note-line">${icon('code')} Web-first para criar do zero. Engines tradicionais para aproveitar um projeto existente.</div>${table('engines')}`;
  if(architectureTab==='pillars')inner=`<p class="section-intro">A identidade de um jogo não é só um shader: sete dimensões precisam falar a mesma língua.</p>${table('pillars')}<div class="palette-rule"><span>60% · cenário neutro</span><span>30% · personagens</span><span>10% · destaque</span></div>`;
  if(architectureTab==='performance')inner=`<div class="budget-grid">${[['50–100','draw calls / frame','Instancing e atlas de textura'],['≤ 2','pixel ratio','Reduza custo de preenchimento'],['1024 px','shadow map','No máximo 1 luz direcional'],['30–60','FPS no mobile','Meta a validar no dispositivo']].map(x=>`<article><strong>${x[0]}</strong><h3>${x[1]}</h3><p>${x[2]}</p></article>`).join('')}</div>${performanceChecklist()}${sectionTitle('Quatro maneiras de colocar a UI no jogo')}<div class="ui-grid">${[['Não-diegética','Overlay fixo na tela: HUD de ação e botões mobile.'],['Diegética','Parte do mundo: medidor na mochila ou placa interativa.'],['Espacial','Barras e números flutuam sobre entidades 3D.'],['Meta','Efeitos na câmera: flash vermelho ao receber dano.']].map(x=>`<article><h3>${x[0]}</h3><p>${x[1]}</p></article>`).join('')}</div><div class="insight">${icon('code')}<div><strong>O loop do jogo não pertence ao useState.</strong><p>Use referências mutáveis ou store externa. No overlay DOM, pointer-events: none na raiz e auto apenas nos controles.</p></div></div><div class="technical-notes"><h3>Compressão e luzes</h3><p>Asse luz e AO em um segundo conjunto UV sem sobreposição. Use Meshopt para malhas e KTX2 para texturas; evite sombras em PointLights e pós-processamento de tela cheia no mobile.</p></div>`;
  return `<div class="tabs" role="tablist" aria-label="Arquitetura">${tabs.map(([id,name])=>`<button role="tab" id="tab-${id}" aria-controls="architecture-panel" tabindex="${architectureTab===id?0:-1}" aria-selected="${architectureTab===id}" class="${architectureTab===id?'active':''}" data-tab="${id}">${name}</button>`).join('')}</div><div id="architecture-panel" role="tabpanel" aria-labelledby="tab-${architectureTab}">${inner}</div>`;
}
function genreBrowser(){
  return `<section class="genre-browser" aria-label="Gêneros de jogos"><p class="eyebrow">COMPLEMENTO EDITORIAL</p><h2>O que a pessoa faz no seu jogo?</h2><p class="section-intro">Gênero é o jeito de jogar; estilo visual é o jeito de mostrar. Um RPG pode ser pixel art, toon ou low-poly. Combine os dois sem confundir mecânica com aparência.</p><label class="table-search genre-search">${icon('search')}<input id="genre-search" type="search" placeholder="RPG, terror, corrida, exploração…" aria-label="Filtrar gêneros de jogos"></label><p id="genre-count" role="status">${gameGenres.length} gêneros</p><div class="genre-grid">${gameGenres.map((genre,i)=>`<article class="genre-card" data-genre="${i}"><span class="genre-number">${String(i+1).padStart(2,'0')}</span><h3>${e(genre.name)}</h3><p>${e(genre.loop)}</p><dl><dt>Primeiro protótipo</dt><dd>${e(genre.prototype)}</dd><dt>Jogos para observar</dt><dd>${e(genre.examples)}</dd></dl><p class="genre-style-label">Explore os personagens nestes estilos</p><div class="genre-styles">${genre.styles.map(index=>`<button class="button quiet" data-style="${index}">${e(data.tables.styles[index]['Vertente visual'].replace(/^\d\. /,''))} ↗</button>`).join('')}</div></article>`).join('')}</div><p id="genre-empty" class="empty" hidden>Nenhum gênero encontrado. Tente “RPG”, “puzzle” ou “corrida”.</p></section>`;
}
function filterGenres(){
  const q=normalize($('#genre-search').value.trim());let count=0;
  $$('[data-genre]').forEach(card=>{const genre=gameGenres[Number(card.dataset.genre)];card.hidden=!normalize([genre.name,genre.loop,genre.prototype,genre.examples].join(' ')).includes(q);if(!card.hidden)count++;});
  $('#genre-count').textContent=count+(count===1?' gênero':' gêneros');$('#genre-empty').hidden=Boolean(count);
}
function referenceModal(index){
  const ref=visualReferences[index],row=data.tables.styles[index];
  openModal(row['Vertente visual'],`<figure class="reference-scene"><img src="${ref.scene}" alt="${e(ref.alt)} Cena completa." width="1280" height="720"><figcaption><strong>${e(ref.game)}</strong><span>${e(ref.genre)} · Captura real do jogo · ${e(ref.developer)}</span><a href="${e(ref.source)}" target="_blank" rel="noopener">Página oficial e créditos ↗</a><a href="${e(ref.original)}" target="_blank" rel="noopener">Captura original em alta resolução ↗</a></figcaption></figure><div class="reference-description"><h3>Observe o personagem</h3><p>${e(ref.description)}</p><p>O cartão mostra um recorte desta captura. Nenhuma imagem foi gerada por IA.</p></div><dl class="detail-list">${Object.entries(row).slice(1).map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`);
}
function performanceChecklist() {
  return `<fieldset class="performance-checklist"><legend>Checklist de performance do projeto</legend><p>Critérios do guia para conferir no dispositivo real.</p><output id="performance-count">${performanceChecks.size} de ${performanceItems.length} verificados</output>
  ${performanceItems.map((text,i)=>`<label><input type="checkbox" data-performance="${i}" ${performanceChecks.has(i)?'checked':''}><span>${e(text)}</span></label>`).join('')}
  <button class="button quiet" data-reset-performance>Limpar checklist</button></fieldset>`;
}
function walkthrough(kind) {
  const lines=data.sections[kind==='assets'?5:8].text.split('\n');
  const stages=kind==='assets'?lines.filter(line=>/^(Folha de|Turnaround Multi|Reconstrução 3D|Texturização e|Materiais Contínuos|Rigging e)/.test(line)):lines.slice(1).filter(Boolean);
  const names=kind==='assets'?['Conceito & paleta','Turnaround','Malha & retopologia','Texturas PBR','Materiais seamless','Rig & exportação']:['Validar mecânica','Direção visual','Malhas & materiais','Interface & HUD','Engenharia & build'];
  const labels=kind==='assets'?['NANO BANANA','REFERÊNCIA MULTIÂNGULO','TRIPO · MESHY · RODIN','MESHY · REMOVE LIGHTING','MATERIAL MAKER · BLENDER','MIXAMO · .GLB']:['DIA 1','DIAS 2–4','DIAS 4–7','DIAS 5–6','PRODUÇÃO CONTÍNUA'];
  const current=activeStage[kind];
  return `${kind==='assets'?`<div class="pipeline-summary"><p class="eyebrow">IDEIA 2D → ASSET PRONTO PARA A ENGINE</p><h2>Um bom asset não nasce<br>em um único clique.</h2><p>Conceito consistente, geometria limpa, materiais corretos.<br>Explore cada entrega antes de seguir para a próxima.</p></div>`:`<div class="meta-intro"><span class="eyebrow">O CAMINHO COMPLETO</span><h2>Velocidade para começar.<br>Critério para terminar.</h2><p>As datas são estimativas do guia, não um prazo fixo. As fases de arte e interface podem se sobrepor.</p></div>`}<div class="walkthrough" data-walkthrough="${kind}"><div class="stage-track" aria-label="Etapas do ${kind==='assets'?'pipeline':'meta-stack'}">${names.map((name,i)=>`<button class="stage-step ${i===current?'active':''} ${visitedStages[kind].has(i)&&i!==current?'past':''}" data-stage="${i}" data-kind="${kind}" aria-pressed="${i===current}"><span>${visitedStages[kind].has(i)&&i!==current?icon('check')+'<span class="sr-only">Etapa visitada</span>':String(i+1).padStart(2,'0')}</span><strong>${name}</strong><small>${labels[i]}</small></button>`).join('')}</div><article class="stage-detail"><div class="stage-visual">${scene((current+2)%8)}<span>${kind==='assets'?['REFERÊNCIA 2D','FRENTE · LADO · COSTAS','GEOMETRIA OTIMIZADA','ALBEDO · NORMAL · ROUGHNESS','sRGB + DADOS LINEARES','IDLE · WALK · RUN'][current]:'ETAPA '+(current+1)+' DE 5'}</span></div><div class="stage-copy"><p class="eyebrow">${labels[current]} <span>/</span> ${String(current+1).padStart(2,'0')}</p><h2>${names[current]}</h2><p>${e(stages[current]?.split(': ').slice(1).join(': ')||stages[current]||'')}</p><div class="stage-controls"><button class="button quiet" data-step="-1" data-kind="${kind}" ${current===0?'disabled':''}>Anterior</button><span>${current+1} / ${stages.length}</span><button class="button primary" data-step="1" data-kind="${kind}" ${current===stages.length-1?'disabled':''}>Próxima etapa ${icon('arrow')}</button></div></div></article></div>${kind==='assets'?`<div class="insight">${icon('eye')}<div><strong>Mapas de dados não são imagens de cor.</strong><p>Albedo em sRGB; Normal, Roughness e Height em Linear. Derive normais algoritmicamente e confira o eixo Y do canal verde.</p></div></div>`:`<div class="insight">${icon('copy')}<div><strong>Seu primeiro passo já está pronto.</strong><p>Comece pelo contrato de arquitetura e valide um vertical slice antes de ampliar o projeto.</p></div><a href="?#7">Abrir prompts ${icon('arrow')}</a></div>`}`;
}
function promptCopyLabel(i) {
  const p=data.prompts[i],variant=p.variants[promptVariants[i]||0];
  return 'Copiar prompt: '+p.title+(p.variants.length>1?' — '+variant.name:'');
}
function prompts() {
  return `<div class="note-line">${icon('copy')} Prompts originais em inglês, preservados para copiar. O template 06 contém duas variações de projeto.</div><div class="prompt-toolbar"><label class="table-search">${icon('search')}<input id="prompt-search" placeholder="Buscar prompt por título ou conteúdo..." aria-label="Buscar prompts"></label><select id="prompt-category" aria-label="Categoria do prompt"><option value="">Todas as categorias</option><option>Código</option><option>Arte</option><option>Interface</option></select><span id="prompt-count">6 templates</span></div><div class="prompt-grid">${data.prompts.map((p,i)=>{const v=promptVariants[i]||0;return `<article class="prompt-card" data-prompt-card="${i}"><div class="prompt-header"><span class="prompt-index">0${i+1}</span><span>${p.category}</span>${icon(i===1||i===2?'eye':i===4?'layers':'code')}</div><h2>${e(p.title)}</h2><p class="prompt-for">${e(p.fullTitle)}</p>${p.variants.length>1?`<div class="variant-tabs">${p.variants.map((item,j)=>`<button data-variant="${j}" data-prompt="${i}" class="${v===j?'active':''}" aria-pressed="${v===j}">${item.name}</button>`).join('')}</div>`:''}<pre tabindex="0" aria-label="Texto do prompt ${i+1}">${e(p.variants[v].text)}</pre><div class="prompt-bottom"><button class="text-link" data-expand-prompt="${i}">Ler completo ↗</button><button class="button primary" data-copy-prompt="${i}" aria-label="${e(promptCopyLabel(i))}">${icon('copy')} Copiar prompt</button></div></article>`;}).join('')}</div><p class="empty" id="prompt-empty" hidden>Nenhum prompt encontrado. Tente outro termo ou categoria.</p>`;
}
function limits() {
  const lines=data.sections[7].text.split('\n').slice(1).filter(Boolean);
  return `<div class="limits-intro">${icon('alert')}<div><h2>Automatize o trabalho. Não o critério.</h2><p>Os limites abaixo vêm do material original. Use-os como pontos de revisão no seu projeto.</p></div></div><div class="limits-list">${lines.map((line,i)=>{const [title,...body]=line.split(': ');return `<details ${i===0?'open':''}><summary><span>0${i+1}</span><h3>${e(title)}</h3>${icon('arrow')}</summary><p>${e(body.join(': '))}</p></details>`;}).join('')}</div><a href="?#7" class="button primary">Voltar aos contratos técnicos ${icon('arrow')}</a>`;
}
function keepStageVisible(previous){
  const track=$('.stage-track');if(!track)return;
  const button=$('.stage-step.active',track);
  if(previous!==undefined)track.scrollLeft=previous;
  const start=button.getBoundingClientRect().left-track.getBoundingClientRect().left+track.scrollLeft;
  if(start<track.scrollLeft)track.scrollLeft=start;
  else if(start+button.offsetWidth>track.scrollLeft+track.clientWidth)track.scrollLeft=start+button.offsetWidth-track.clientWidth;
  return button;
}
function render({focus=false}={}) {
  const disclosure=$('.source-details');if(disclosure)sourceOpen[page]=disclosure.open;
  const hash=location.hash.slice(1);
  page=/^[1-9]$/.test(hash)?Number(hash):1;
  if(hash!==String(page))history.replaceState(null,'','#'+page);
  const tableKey=page===1?'environments':page===2?'features':page===5&&['styles','engines','pillars'].includes(architectureTab)?architectureTab:null;
  if(tableKey){selectedTable=tableKey;selected=comparisons[tableKey]||[];}
  compareTray();navigation();closeMenu({restoreFocus:false});
  const body=[home,studio,models,visual,architecture,()=>walkthrough('assets'),prompts,limits,()=>walkthrough('meta')][page-1]();
  $('#content').innerHTML=pageHead()+body+sourceDetails()+`<div class="chapter-nav">${page>1?`<a href="?#${page-1}"><small>SEÇÃO ANTERIOR</small><strong>← ${navNames[page-2]}</strong></a>`:'<span></span>'}${page<9?`<a href="?#${page+1}"><small>CONTINUE EXPLORANDO</small><strong>${navNames[page]} →</strong></a>`:`<a href="?#1"><small>RECOMEÇAR O PERCURSO</small><strong>Voltar ao ecossistema →</strong></a>`}</div>`;
  $$('[data-table]').forEach(panel=>updateTable(panel.dataset.table));
  keepStageVisible();
  if(focus){window.scrollTo(0,0);$('#content').focus({preventScroll:true});}
  if(page===4)tune();
  if(pendingSearch){revealSearchTarget(pendingSearch);pendingSearch=null;}
  document.title=`${navNames[page-1]} — Playbook`;
}
const modal=$('#modal');
function openModal(title,html,wide=false){$('#modal-title').textContent=title;$('#modal-content').innerHTML=html+'<div class="dialog-toast" role="status" aria-live="polite"></div>';modal.classList.toggle('wide',wide);if(!modal.open)modal.showModal();}
$('#close-modal').onclick=()=>modal.close();
modal.onclick=event=>{if(event.target===modal){const r=modal.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)modal.close();}};
$('#about-button').onclick=()=>openModal('Sobre este guia',`<div class="modal-prose"><p>Uma edição visual interativa de <strong>${e(data.title)}</strong>, a partir do texto enviado por Isabela.</p><p>Referência temporal do material: dezembro de 2026. As descrições de modelos, versões, preços e funcionalidades são afirmações do documento fornecido; esta página não faz uma verificação independente de disponibilidade.</p><p>Os resumos facilitam a navegação. O texto integral está disponível em cada capítulo e no guia original. A biblioteca mantém os prompts em inglês sem alterações.</p><p>Seu progresso de leitura e sua preferência de tema ficam apenas neste navegador. Nenhum dado é enviado para ferramentas de IA.</p><a class="text-link" href="./guia-original.txt" target="_blank" rel="noopener">Abrir o texto original ↗</a></div>`);
function openSearch() {if(!data)return;openModal('Buscar no guia',`<div class="global-search"><label class="table-search">${icon('search')}<input id="global-search" placeholder="Estilos, ferramentas, prompts..." aria-label="Buscar no guia" value="${e(searchQuery)}"></label><div id="search-results"></div></div>`);searchResults(searchQuery);setTimeout(()=>$('#global-search').focus(),0);}
$('#search-button').onclick=openSearch;
function searchResults(query) {
  searchQuery=query;const q=normalize(query.trim());
  const matches=data.sections.map((s,i)=>({...s,i,searchText:navNames[i]+' '+s.title+' '+s.text+(i===0?data.intro:'')+(i===4?' Checklist de performance do projeto '+performanceItems.join(' ')+' Gêneros de jogos '+gameGenres.map(g=>[g.name,g.loop,g.prototype,g.examples].join(' ')).join(' ')+' '+visualReferences.map(r=>r.game+' '+r.description+' '+r.genre).join(' '):'')})).filter(s=>!q||normalize(s.searchText).includes(q));
  $('#search-results').innerHTML=`<p class="search-summary">${q?matches.length+(matches.length===1?' seção encontrada':' seções encontradas'):'Navegue pelos capítulos'}</p>`+matches.map(s=>{
    const text=s.searchText.replace(/\n/g,' '),at=normalize(text).indexOf(q),start=Math.max(0,at-55);
    return `<a href="?${q?'q='+encodeURIComponent(query.trim()):''}#${s.i+1}" data-search-result data-query="${e(query.trim())}"><span>${String(s.i+1).padStart(2,'0')}</span><div><strong>${e(navNames[s.i])}</strong><p>${e(text.slice(start,start+170))}...</p></div>${icon('arrow')}</a>`;
  }).join('')+(matches.length?'':'<p class="empty">Nada encontrado. Experimente “câmera”, “PBR” ou “Three.js”.</p>');
}
function findSearchTarget(chapter,query) {
  const q=normalize(query.trim());if(!q)return {};
  if(chapter===5){
    const genre=gameGenres.findIndex(g=>normalize(g.name)===q);
    if(genre>=0)return {tab:'genres',selector:`[data-genre="${genre}"]`};
  }
  if(chapter===7){
    for(let i=0;i<data.prompts.length;i++){
      const p=data.prompts[i],variant=p.variants.findIndex(v=>normalize(v.name+' '+v.text).includes(q));
      if(variant>=0||normalize(p.title+' '+p.fullTitle).includes(q))return {prompt:i,variant:Math.max(0,variant)};
    }
  }
  const keys=chapter===1?['environments']:chapter===2?['features']:chapter===5?['styles','engines','pillars']:[];
  for(const key of keys){
    const row=data.tables[key].findIndex(r=>normalize(Object.values(r).join(' ')).includes(q));
    if(row>=0)return {table:key,row,tab:chapter===5?key:null};
  }
  if(chapter===5&&normalize('Checklist de performance do projeto '+performanceItems.join(' ')).includes(q))return {tab:'performance',selector:'.performance-checklist'};
  if(chapter===5){
    const genre=gameGenres.findIndex(g=>normalize([g.name,g.loop,g.prototype,g.examples].join(' ')).includes(q));
    if(genre>=0||normalize('Gêneros de jogos').includes(q))return {tab:'genres',selector:genre>=0?`[data-genre="${genre}"]`:'.genre-browser'};
    const style=visualReferences.findIndex(r=>normalize(r.game+' '+r.description+' '+r.genre).includes(q));
    if(style>=0)return {tab:'styles',selector:`[data-style="${style}"]`};
  }
  if(chapter===6||chapter===9){
    const kind=chapter===6?'assets':'meta',lines=data.sections[chapter-1].text.split('\n');
    const stages=kind==='assets'?lines.filter(line=>/^(Folha de|Turnaround Multi|Reconstrução 3D|Texturização e|Materiais Contínuos|Rigging e)/.test(line)):lines.slice(1).filter(Boolean);
    const stage=stages.findIndex(text=>normalize(text).includes(q));
    if(stage>=0)return {kind,stage,selector:'.stage-detail'};
  }
  return {query:q};
}
function prepareSearchTarget(chapter,query){
  const target=findSearchTarget(chapter,query);searchQuery=query.trim();
  if(target.tab)architectureTab=target.tab;
  if(target.table){
    const key=target.table,state=tableState[key]||{},row=data.tables[key][target.row];
    tableState[key]={...state,
      query:filterRows([row],state.query).length?state.query:'',
      category:filterRows([row],'',state.field,state.category).length?state.category:''};
  }
  if(target.prompt!==undefined)promptVariants[target.prompt]=target.variant;
  if(target.kind){activeStage[target.kind]=target.stage;visitedStages[target.kind].add(target.stage);}
  pendingSearch=target;
}
function renderRoute({focus=false}={}){
  const query=new URLSearchParams(location.search).get('q');
  if(query?.trim())prepareSearchTarget(/^[1-9]$/.test(location.hash.slice(1))?Number(location.hash.slice(1)):1,query);
  render({focus});
}
function revealSearchTarget(target) {
  let node;
  if(target.prompt!==undefined)node=$(`[data-prompt-card="${target.prompt}"]`);
  else if(target.table)node=$(`[data-table="${target.table}"] [data-row="${target.row}"]`);
  else if(target.selector)node=$(target.selector);
  else if(target.query){
    node=$$('main article, main .entry-card, main h2, main .section-intro').find(el=>normalize(el.textContent).includes(target.query));
    if(!node&&!normalize(navNames[page-1]).includes(target.query)){
      node=$$('.source-text p, .source-text h3').find(el=>normalize(el.textContent).includes(target.query));
      if(node){$('.source-details').open=true;sourceOpen[page]=true;}
    }
  }
  if(node){
    node.classList.add('search-match');if(node.tabIndex<0)node.setAttribute('tabindex','-1');
    node.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});node.focus({preventScroll:true});
  }
}
function resetCopyButton(button) {
  if(!button)return;const state=copyStates.get(button);
  if(state){clearTimeout(state.timer);button.innerHTML=state.label;copyStates.delete(button);}
}
async function copy(text,button) {
  resetCopyButton(button);
  const state=button?{label:button.innerHTML}:null;if(button)copyStates.set(button,state);
  try{
    await navigator.clipboard.writeText(text);
    if(button&&copyStates.get(button)===state){
      button.innerHTML=icon('check')+' Copiado!';
      state.timer=setTimeout(()=>resetCopyButton(button),1800);
    }
    toast('Copiado para a área de transferência.');
  }catch{
    resetCopyButton(button);
    openModal('Copiar texto',`<div class="modal-prose"><p>A cópia automática não está disponível neste navegador. Selecione o texto abaixo e copie manualmente.</p><textarea class="copy-fallback" readonly aria-label="Texto para copiar">${e(text)}</textarea></div>`);
    const area=$('.copy-fallback');area.focus();area.select();
  }
}
function settings(){return Object.fromEntries($$('[data-tuning]').map(input=>[input.dataset.tuning,Number(input.value)]));}
function tune() {const s=settings();calibrationValues={...s};$$('[data-tuning]').forEach(input=>$('#out-'+input.dataset.tuning).textContent=input.value+(['fov','sun'].includes(input.dataset.tuning)?'°':''));const svg=$('#calibration-art svg');svg.style.transform=`scale(${1.2-(s.fov-15)/70})`;svg.style.opacity=String(1-s.fog*.5);svg.style.filter=`brightness(${.8+s.sun/300+s.bloom*.08})`;$('#calibration-caption').textContent=`Estudo visual · FOV ${s.fov}° · sol ${s.sun}°`;}
function selectVariant(i,v,card=$(`[data-prompt-card="${i}"]`)) {
  promptVariants[i]=v;if(!card)return;
  resetCopyButton($('[data-copy-prompt]',card));
  $('pre',card).textContent=data.prompts[i].variants[v].text;
  $$('[data-variant]',card).forEach(button=>{
    const active=Number(button.dataset.variant)===v;
    button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
  });
  $('[data-copy-prompt]',card).setAttribute('aria-label',promptCopyLabel(i));
}
function filterPrompts(){
  const q=normalize($('#prompt-search').value.trim()),category=$('#prompt-category').value;let count=0;
  $$('[data-prompt-card]').forEach(card=>{
    const i=Number(card.dataset.promptCard),p=data.prompts[i];
    const current=promptVariants[i]||0,matches=v=>normalize(v.name+' '+v.text).includes(q);
    const variant=q?(matches(p.variants[current])?current:p.variants.findIndex(matches)):-1;
    card.hidden=!((!q||normalize(p.title+' '+p.fullTitle).includes(q)||variant>=0)&&(!category||p.category===category));
    if(!card.hidden){count++;if(variant>=0&&variant!==(promptVariants[i]||0))selectVariant(i,variant,card);}
  });
  $('#prompt-count').textContent=`${count} de 6 templates`;$('#prompt-empty').hidden=Boolean(count);
}
document.addEventListener('input',event=>{
  const t=event.target;
  if(t.dataset.filter){const key=t.dataset.filter;tableState[key]={...tableState[key],query:t.value};updateTable(key);}
  if(t.id==='global-search')searchResults(t.value);
  if(t.dataset.tuning)tune();
  if(t.id==='prompt-search')filterPrompts();
  if(t.id==='genre-search')filterGenres();
});
document.addEventListener('change',event=>{
  const t=event.target;
  if(t.dataset.category){const key=t.dataset.category;tableState[key]={...tableState[key],category:t.value,field:t.dataset.field};updateTable(key);}
  if(t.id==='prompt-category')filterPrompts();
  if(t.hasAttribute('data-performance')){const i=Number(t.dataset.performance);t.checked?performanceChecks.add(i):performanceChecks.delete(i);$('#performance-count').textContent=`${performanceChecks.size} de ${performanceItems.length} verificados`;}
  if(t.dataset.compare){const key=t.dataset.compare,index=Number(t.dataset.index);if(selectedTable!==key){selected=comparisons[key]||[];selectedTable=key;}const next=toggleSelection(selected,index);if(next===selected)toast('Compare até 3 itens por vez. Desmarque um para trocar.');selected=next;comparisons[key]=selected;updateTable(key);compareTray();$(`[data-compare="${key}"][data-index="${index}"]`)?.focus({preventScroll:true});}
});
document.addEventListener('click',event=>{
  const t=event.target.closest('button,a');if(!t)return;
  if(t.tagName==='A'&&(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey))return;
  if(t.closest('#sidebar')&&t.tagName==='A'){
    const same=t.hash===location.hash,wasOpen=$('#sidebar').classList.contains('open');
    closeMenu({restoreFocus:same});
    if(wasOpen&&same){event.preventDefault();return;}
  }
  if(t.classList.contains('skip')){event.preventDefault();$('#content').focus();$('#content').scrollIntoView({block:'start'});return;}
  if(t.hasAttribute('data-read')){readSections=readSections.includes(page)?readSections.filter(x=>x!==page):[...readSections,page];store('playbook-read',readSections);navigation();t.setAttribute('aria-pressed',String(readSections.includes(page)));t.innerHTML=icon(readSections.includes(page)?'check':'book')+(readSections.includes(page)?'Seção lida':'Marcar como lida');}
  if(t.dataset.sort){const key=t.dataset.sort;const column=Number(t.dataset.column);tableState[key]={...tableState[key],sort:column,reverse:tableState[key]?.sort===column?!tableState[key].reverse:false};updateTable(key);}
  if(t.dataset.clearFilters){const key=t.dataset.clearFilters;tableState[key]={};const panel=$(`[data-table="${key}"]`);$('[data-filter]',panel).value='';const category=$('[data-category]',panel);if(category)category.value='';updateTable(key);}
  if(t.hasAttribute('data-clear-compare')){selected=[];comparisons[selectedTable]=selected;updateTable(selectedTable);compareTray();}
  if(t.hasAttribute('data-open-compare')){const rows=data.tables[selectedTable],fields=Object.keys(rows[0]);openModal('Comparar lado a lado',`<div class="comparison-scroll"><table class="comparison-table"><thead><tr><th scope="col">Critério</th>${selected.map(i=>`<th scope="col">${e(rows[i][fields[0]])}</th>`).join('')}</tr></thead><tbody>${fields.slice(1).map(f=>`<tr><th scope="row">${e(f)}</th>${selected.map(i=>`<td>${e(rows[i][f])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,true);}
  if(t.dataset.tab){architectureTab=t.dataset.tab;render();$('#tab-'+architectureTab).focus();}
  if(t.hasAttribute('data-style'))referenceModal(Number(t.dataset.style));
  if(t.hasAttribute('data-stage')||t.hasAttribute('data-step')){
    const kind=t.dataset.kind,left=$('.stage-track').scrollLeft;
    activeStage[kind]=t.hasAttribute('data-stage')?Number(t.dataset.stage):activeStage[kind]+Number(t.dataset.step);
    visitedStages[kind].add(activeStage[kind]);
    const scroll=window.scrollY;render();window.scrollTo(0,scroll);
    const button=keepStageVisible(left);
    button.focus({preventScroll:true});
  }
  if(t.hasAttribute('data-entry')){const descriptions=['Descreva a mecânica, use voz ou acople imagens e dados com AI Chips.','Explore uma ideia gerada automaticamente e use-a como ponto de partida.','Inspecione um jogo da App Gallery e adapte o código com Copy App.','Continue um repositório existente pelo menu Add files.'];$$('[data-entry]').forEach(b=>{b.classList.toggle('active',b===t);b.setAttribute('aria-pressed',String(b===t));});$('#entry-detail').textContent=descriptions[Number(t.dataset.entry)];}
  if(t.hasAttribute('data-variant'))selectVariant(Number(t.dataset.prompt),Number(t.dataset.variant),t.closest('.prompt-card'));
  if(t.dataset.copyStarter)copy(starterPrompts[t.dataset.copyStarter].text,t);
  if(t.hasAttribute('data-copy-prompt')){const i=Number(t.dataset.copyPrompt);copy(data.prompts[i].variants[promptVariants[i]||0].text,t);}
  if(t.hasAttribute('data-expand-prompt')){const i=Number(t.dataset.expandPrompt);openModal(data.prompts[i].title,`<pre class="full-prompt" tabindex="0">${e(data.prompts[i].variants[promptVariants[i]||0].text)}</pre><div class="modal-actions"><button class="button primary" data-copy-prompt="${i}" aria-label="${e(promptCopyLabel(i))}">${icon('copy')} Copiar prompt</button></div>`);}
  if(t.hasAttribute('data-copy-settings'))copy(JSON.stringify(settings(),null,2),t);
  if(t.hasAttribute('data-reset-settings')){$$('[data-tuning]').forEach(i=>i.value=calibrationDefaults[i.dataset.tuning]);resetCopyButton($('[data-copy-settings]'));tune();}
  if(t.hasAttribute('data-reset-performance')){performanceChecks.clear();$$('[data-performance]').forEach(input=>input.checked=false);$('#performance-count').textContent=`0 de ${performanceItems.length} verificados`;}
  if(t.tagName==='A'){
    const url=new URL(t.href);
    if(url.origin!==location.origin||url.pathname!==location.pathname||!/^#[1-9]$/.test(url.hash))return;
    event.preventDefault();
    if(!t.hasAttribute('data-search-result'))url.searchParams.delete('q');
    else modal.close();
    if(url.href===location.href&&!t.hasAttribute('data-search-result'))return;
    if(url.href!==location.href)history.pushState(null,'',url);
    renderRoute({focus:true});
  }
});
document.addEventListener('keydown',event=>{const tab=event.target.closest('[role="tab"]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const tabs=architectureTabs.map(([id])=>id);const index=tabs.indexOf(architectureTab);architectureTab=event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):tabs[(index+(event.key==='ArrowRight'?1:tabs.length-1))%tabs.length];render();$('#tab-'+architectureTab).focus();});
window.addEventListener('hashchange',()=>renderRoute({focus:true}));
window.addEventListener('popstate',()=>renderRoute({focus:true}));
try{
  const response=await fetch('./data.json');if(!response.ok)throw new Error('Dados indisponíveis');data=await response.json();
  renderRoute();
}catch{$('#content').innerHTML='<h1>Não foi possível abrir o guia.</h1><p>Recarregue a página para tentar novamente.</p>';}
