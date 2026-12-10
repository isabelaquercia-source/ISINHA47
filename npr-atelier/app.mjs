import {styles,families,recipePrompt} from './styles.mjs';
import {characters} from './characters.mjs';
import {variants,variantSVG,variantPrompt} from './variants.mjs';
import {prepareVariant} from './medieval.mjs';
import {paladinAnimations,getPaladinPlayback,setPaladinPlayback} from './paladin.mjs';

const cards=document.querySelector('#cards');
cards.innerHTML=styles.map((s,i)=>`<article class="style-card" data-family="${s.family}" style="--stage-bg:${s.bg};--stage-light:${s.light};--ink:${s.ink}"><div class="card-art"><div class="card-topline"><span class="category-pill">${families[s.family].toUpperCase()}</span><span class="card-number">${String(i+1).padStart(2,'0')} / ${styles.length}</span></div><div class="stage" data-style="${s.id}" role="img" aria-label="${s.characterName} demonstrando ${s.name}. Arraste ou use as setas para girar." tabindex="0"></div><span class="drag-label">↔ ${s.characterName.toUpperCase()} · GIRE PARA EXPLORAR</span></div><div class="card-body"><div class="card-title-row"><h3>${s.name}</h3><span class="style-tag">${s.tag}</span></div><p class="card-description">${s.description}</p><div class="card-footer"><span>${s.refs}</span><button data-explore="${s.id}" aria-label="Explorar ${s.name}">Explorar <span>↗</span></button></div></div></article>`).join('');
let gallery;
document.querySelector('.lab-stage').setAttribute('aria-label','Mago medieval com sua combinação de técnicas. Arraste para girar.');
document.querySelector('.lab-copy .eyebrow').textContent='04 / SEU PEQUENO LABORATÓRIO';
const variantsLink=document.querySelector('nav a[href="#medieval"]');variantsLink.href='#vertentes';variantsLink.innerHTML=`Desenhos 2D <span class="new">${variants.length}</span>`;
variantsLink.insertAdjacentHTML('beforebegin','<a href="#seu-paladino">Seu paladino</a>');
try{const {GalleryRenderer}=await import('./scene.mjs');gallery=new GalleryRenderer();document.querySelectorAll('.stage[data-style]').forEach(el=>gallery.add(el,el.dataset.style));gallery.start();}catch(error){console.error('NPR rendering unavailable:',error);document.querySelector('#webgl-error').hidden=false;}

document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
 document.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',String(b===button));});
 let count=0;document.querySelectorAll('.style-card').forEach(card=>{card.hidden=button.dataset.filter!=='all'&&card.dataset.family!==button.dataset.filter;if(!card.hidden)count++;});
 document.querySelector('#result-count').textContent=`Mostrando ${count} ${count===1?'estilo':'estilos'}`;gallery?.invalidate();
}));
const motionButton=document.querySelector('#motion-toggle');
function syncMotion(){const paused=gallery?.paused??true;motionButton.setAttribute('aria-pressed',String(paused));motionButton.setAttribute('aria-label',paused?'Ativar rotação automática':'Pausar rotação automática');motionButton.innerHTML=paused?'▷ <span>Ativar rotação</span>':'Ⅱ <span>Pausar rotação</span>';const medieval=document.querySelector('#medieval-rotate');medieval.setAttribute('aria-pressed',String(paused));medieval.textContent=paused?'▷ Girar':'Ⅱ Pausar';}
syncMotion();motionButton.addEventListener('click',()=>{if(gallery){gallery.paused=!gallery.paused;syncMotion();}});

const paladinRecipe={cel:true,outline:true,rim:true};
function paladinPrompt(){const effects=[paladinRecipe.cel?'cel-shading em três faixas de sombra':null,paladinRecipe.outline?'contorno preto':null,paladinRecipe.rim?'rim light nas bordas':null].filter(Boolean);const state=getPaladinPlayback();const clip=paladinAnimations[state.index];return `Paladino medieval 3D com textura original preservada, ${effects.length?effects.join(', '):'iluminação contínua sem efeitos NPR adicionais'}, luz na direção de ${document.querySelector('#paladin-light').value} graus.${clip?` ${state.playing?'Animação em loop':'Pose da animação'}: ${clip.name}, velocidade ${state.speed}×.`:''}`;}
function updatePaladin(){const view=gallery?.views.get(document.querySelector('.paladin-stage'));view?.study.update(paladinRecipe);if(view)view.dirty=true;document.querySelector('#paladin-prompt').textContent=paladinPrompt();}
for(const key of ['cel','outline','rim'])document.querySelector(`#paladin-${key}`).addEventListener('change',e=>{paladinRecipe[key]=e.target.checked;updatePaladin();});
document.querySelector('#paladin-light').addEventListener('input',e=>{const view=gallery?.views.get(document.querySelector('.paladin-stage'));view?.study.setLight(Number(e.target.value)*Math.PI/180);if(view)view.dirty=true;updatePaladin();});
document.querySelector('#paladin-plain').addEventListener('click',()=>{for(const key of ['cel','outline','rim']){paladinRecipe[key]=false;document.querySelector(`#paladin-${key}`).checked=false;}updatePaladin();});
document.querySelector('#paladin-reset').addEventListener('click',()=>{for(const key of ['cel','outline','rim']){paladinRecipe[key]=true;document.querySelector(`#paladin-${key}`).checked=true;}document.querySelector('#paladin-light').value=-45;const view=gallery?.views.get(document.querySelector('.paladin-stage'));if(view){view.study.angle=-.12;view.study.setLight(-Math.PI/4);}setPaladinPlayback({index:Math.max(0,paladinAnimations.findIndex(a=>a.name==='Sword Idle')),speed:1,playing:!matchMedia('(prefers-reduced-motion: reduce)').matches},true);syncPaladinAnimation();updatePaladin();});
document.querySelector('#paladin-copy').addEventListener('click',()=>copy(paladinPrompt()));
document.querySelector('#paladin-animation').innerHTML=paladinAnimations.map(a=>`<option value="${a.index}">${a.name}</option>`).join('');
function syncPaladinAnimation(){
 const state=getPaladinPlayback();const clip=paladinAnimations[state.index];
 document.querySelector('#paladin-animation').value=state.index;
 document.querySelector('#paladin-speed').value=state.speed;
 const button=document.querySelector('#paladin-animation-play');button.textContent=state.playing?'Ⅱ Pausar animação':'▷ Reproduzir animação';button.setAttribute('aria-pressed',String(!state.playing));
 document.querySelector('#paladin-animation-count').textContent=`${paladinAnimations.length} ANIMAÇÕES DO SEU ARQUIVO`;
 document.querySelector('#paladin-animation-info').textContent=clip?`${clip.name} · ${clip.duration.toFixed(2)} s · ${state.speed}× · ${state.playing?'em reprodução':'pausada'}`:'Animações indisponíveis';
 document.querySelectorAll('[data-paladin-animation]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.paladinAnimation===clip?.name)));
 gallery?.invalidate();updatePaladin();
}
document.querySelector('#paladin-animation').addEventListener('change',e=>{setPaladinPlayback({index:Number(e.target.value)},true);syncPaladinAnimation();});
document.querySelector('#paladin-animation-play').addEventListener('click',()=>{setPaladinPlayback({playing:!getPaladinPlayback().playing});syncPaladinAnimation();});
document.querySelector('#paladin-speed').addEventListener('change',e=>{setPaladinPlayback({speed:Number(e.target.value)});syncPaladinAnimation();});
document.querySelectorAll('[data-paladin-animation]').forEach(b=>b.addEventListener('click',()=>{const index=paladinAnimations.findIndex(a=>a.name===b.dataset.paladinAnimation);if(index>=0){setPaladinPlayback({index,playing:true},true);syncPaladinAnimation();}}));
syncPaladinAnimation();
updatePaladin();

const partyState={member:'party',pixel:false,dusk:false,variant:'original'};
document.querySelector('.party-heading').insertAdjacentHTML('afterend','<label class="finish-label" for="finish-select">DESENHO 2D<select id="finish-select">'+variants.map(v=>`<option value="${v.id}">${v.name} · ${v.characterName}</option>`).join('')+'</select></label>');
document.querySelector('#medieval').insertAdjacentHTML('afterend',`<section id="vertentes" class="variants section" aria-labelledby="variants-title"><div class="section-heading"><div><p class="eyebrow">03 / OITO DESENHOS, OITO DIREÇÕES DE ARTE</p><h2 id="variants-title">Não é só mudar a cor.<br><em>É outro desenho.</em></h2></div><p>Chibi, anime, cartoon, HQ, conto, recorte e nanquim.<br>Novas poses, anatomias, roupas e jeitos de desenhar.</p></div><div class="variant-grid" role="group" aria-label="Desenhos 2D originais">${variants.map((v,i)=>`<button class="variant-card ${i===0?'selected':''}" data-variant="${v.id}" aria-pressed="${i===0}" style="--paper:${v.paper};--drawing-ink:${v.ink}"><div class="variant-art"><span class="variant-index">${String(i+1).padStart(2,'0')} / ${v.characterName.toUpperCase()}</span><img loading="lazy" alt="${v.characterName}, desenho ${v.name}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(variantSVG(characters[0].svg,v.id))}"><span class="variant-tag">${v.tag}</span></div><div class="variant-caption"><h3>${v.name}</h3><p>${v.description}</p><span>Levar este desenho ao cenário ↗</span></div></button>`).join('')}</div><p class="medieval-note">Cada cartão é uma ilustração independente, com pose, silhueta e construção próprias — não um filtro aplicado à mesma arte. Cada desenho tem seu personagem. O elenco de RPG continua disponível no diorama acima.</p></section>`);
let finishRequest=0;
async function selectFinish(id,scroll=false){
 const request=++finishRequest;document.querySelector('.medieval-stage').setAttribute('aria-busy','true');
 try{await prepareVariant(id);if(request!==finishRequest)return;partyState.variant=id;partyState.member=variants.find(v=>v.id===id).member;partyState.pixel=false;const view=gallery?.views.get(document.querySelector('.medieval-stage'));if(view)view.study.angle=-.1;updateMedieval();if(scroll)document.querySelector('.medieval-workspace').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
 catch(error){console.error(error);document.querySelector('#finish-select').value=partyState.variant;toast('Não foi possível abrir esse desenho. Tente novamente.');}
 finally{if(request===finishRequest)document.querySelector('.medieval-stage').removeAttribute('aria-busy');}
}
document.querySelector('#finish-select').addEventListener('change',e=>selectFinish(e.target.value));
document.querySelectorAll('[data-variant]').forEach(b=>b.addEventListener('click',()=>selectFinish(b.dataset.variant,true)));
function currentMedievalPrompt(){const subject=characters.find(c=>c.id===partyState.member)?.name||'Grupo de paladino, arqueira e mago';return variantPrompt(subject,partyState.variant,partyState.dusk)+(partyState.pixel?' Versão reduzida a 44 × 64 pixels, com acabamento pixel art.':'');}
document.querySelector('#character-buttons').innerHTML=characters.map(c=>`<button class="character-button" data-character="${c.id}" aria-pressed="false" style="--character-color:${c.color}"><span class="character-portrait" aria-hidden="true">${c.svg.replace('viewBox="0 0 440 640"','viewBox="110 15 220 255"')}</span><span class="character-name"><small>${c.title}</small><b>${c.name}</b><span>${c.role}</span></span><span class="character-arrow" aria-hidden="true">↗</span></button>`).join('');
function updateMedieval(){
 const view=gallery?.views.get(document.querySelector('.medieval-stage'));if(view){view.study.update(partyState);view.dirty=true;}
 const drawing=variants.find(v=>v.id===partyState.variant);
 const character=partyState.variant==='original'?characters.find(c=>c.id===partyState.member):{name:drawing.characterName,description:drawing.description+' Escolha um dos retratos acima para voltar ao elenco RPG.'};
 document.querySelectorAll('[data-character]').forEach(b=>{const selected=partyState.variant==='original'&&b.dataset.character===partyState.member;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});
 document.querySelector('#show-party').setAttribute('aria-pressed',String(partyState.member==='party'));
 document.querySelectorAll('[data-render-mode]').forEach(b=>{const selected=(b.dataset.renderMode==='pixel')===partyState.pixel;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});
 document.querySelector('#character-description').textContent=character?.description||'Um paladino, uma arqueira e um mago se encontram nas ruínas do bosque. Escolha um deles para ver de perto.';
 document.querySelector('#finish-select').value=partyState.variant;
 document.querySelectorAll('[data-variant]').forEach(b=>{const selected=b.dataset.variant===partyState.variant;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});
 document.querySelector('#medieval-state').textContent=`${character?.name.toUpperCase()||'GRUPO COMPLETO'} · ${partyState.pixel?'PIXEL 44 × 64':variants.find(v=>v.id===partyState.variant).name.toUpperCase()}`;
 const light=document.querySelector('#medieval-light');light.setAttribute('aria-pressed',String(partyState.dusk));light.textContent=partyState.dusk?'Luz: luar ◑':'Luz: amanhecer ◐';
 document.querySelector('#medieval-prompt').textContent=currentMedievalPrompt();
 document.querySelector('.medieval-stage').setAttribute('aria-label',`${character?.name||'Paladino, arqueira e mago'} em ${partyState.pixel?'pixel art':variants.find(v=>v.id===partyState.variant).name}, em um diorama medieval 3D. Arraste para girar.`);
}
document.querySelectorAll('[data-character]').forEach(b=>b.addEventListener('click',()=>{++finishRequest;document.querySelector('.medieval-stage').removeAttribute('aria-busy');partyState.variant='original';partyState.member=b.dataset.character;const v=gallery?.views.get(document.querySelector('.medieval-stage'));if(v)v.study.angle=-.1;updateMedieval();}));
document.querySelector('#show-party').addEventListener('click',()=>{++finishRequest;document.querySelector('.medieval-stage').removeAttribute('aria-busy');partyState.variant='original';partyState.member='party';updateMedieval();});
document.querySelectorAll('[data-render-mode]').forEach(b=>b.addEventListener('click',()=>{partyState.pixel=b.dataset.renderMode==='pixel';updateMedieval();}));
document.querySelector('#medieval-light').addEventListener('click',()=>{partyState.dusk=!partyState.dusk;updateMedieval();});
document.querySelector('#medieval-rotate').addEventListener('click',()=>{if(gallery){gallery.paused=!gallery.paused;syncMotion();}});
document.querySelector('#medieval-reset').addEventListener('click',()=>{++finishRequest;document.querySelector('.medieval-stage').removeAttribute('aria-busy');Object.assign(partyState,{member:'party',pixel:false,dusk:false,variant:'original'});const v=gallery?.views.get(document.querySelector('.medieval-stage'));if(v)v.study.angle=-.1;updateMedieval();});
document.querySelector('#copy-medieval').addEventListener('click',()=>copy(currentMedievalPrompt()));
updateMedieval();

const recipe={cel:true,outline:true,rim:true,palette:'amber'};
function updateLab(){const view=gallery?.views.get(document.querySelector('.lab-stage'));view?.study.update(recipe);if(view)view.dirty=true;document.querySelector('#recipe-prompt').textContent=recipePrompt(recipe);}
for(const key of ['cel','outline','rim'])document.querySelector(`#lab-${key}`).addEventListener('change',e=>{recipe[key]=e.target.checked;updateLab();});
document.querySelectorAll('[data-palette]').forEach(button=>button.addEventListener('click',()=>{recipe.palette=button.dataset.palette;document.querySelectorAll('[data-palette]').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',String(b===button));});updateLab();}));
document.querySelector('#light').addEventListener('input',e=>{const v=gallery?.views.get(document.querySelector('.lab-stage'));v?.study.setLight(Number(e.target.value)*Math.PI/180);if(v)v.dirty=true;});
document.querySelector('#reset-lab').addEventListener('click',()=>{Object.assign(recipe,{cel:true,outline:true,rim:true,palette:'amber'});['cel','outline','rim'].forEach(k=>document.querySelector(`#lab-${k}`).checked=true);document.querySelectorAll('[data-palette]').forEach(b=>{const selected=b.dataset.palette==='amber';b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});document.querySelector('#light').value=-45;const v=gallery?.views.get(document.querySelector('.lab-stage'));if(v){v.study.angle=-.33;v.study.setLight(-Math.PI/4);}updateLab();});
updateLab();
let toastTimer;
function toast(message){clearTimeout(toastTimer);const el=document.querySelector('#toast');(document.querySelector('dialog[open]')||document.body).append(el);el.textContent=message;el.classList.add('visible');toastTimer=setTimeout(()=>el.classList.remove('visible'),3500);}
function copyFallback(text){
 const focus=document.activeElement;
 const area=document.createElement('textarea');area.value=text;area.style.cssText='position:fixed;opacity:0';
 // A modal makes the rest of the document inert, including textareas outside it.
 (document.querySelector('dialog[open]')||document.body).append(area);
 let copied=false;
 try{area.focus();area.select();copied=document.execCommand('copy');}finally{area.remove();focus?.focus();}
 if(!copied)throw Error('Clipboard unavailable');
}
async function copy(text){
 try{
  if(navigator.clipboard&&window.isSecureContext){try{await navigator.clipboard.writeText(text);}catch{copyFallback(text);}}
  else copyFallback(text);
  toast('Prompt copiado. Agora é só criar.');
 }catch{toast('Não foi possível copiar. Selecione o texto do prompt e copie manualmente.');}
}
document.querySelector('#copy-recipe').addEventListener('click',()=>copy(recipePrompt(recipe)));

const dialog=document.querySelector('#detail');
function clearDetail(){const feedback=document.querySelector('#toast');feedback.classList.remove('visible');document.body.append(feedback);dialog.querySelectorAll('.stage').forEach(el=>gallery?.remove(el));document.querySelector('#detail-body').replaceChildren();}
function closeDetail(){dialog.close();}
// close events are queued: an older close must not erase a newly opened study.
dialog.addEventListener('close',()=>{if(!dialog.open)clearDetail();});
document.querySelector('#close-detail').addEventListener('click',closeDetail);
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDetail();}});
cards.addEventListener('click',e=>{
 const button=e.target.closest('[data-explore]');if(!button)return;const s=styles.find(s=>s.id===button.dataset.explore);
 clearDetail();document.querySelector('#detail-body').innerHTML=`<h2 id="detail-title" class="detail-title">${s.name}</h2><p class="detail-intro">${s.characterName} / ${s.description}</p><div class="compare-grid" style="--stage-bg:${s.bg};--stage-light:${s.light};--ink:${s.ink}"><div class="compare-panel"><span>01 / ${s.id==='illustrated'?'PIXEL 44 × 64':s.id==='hd2d'?'ILUSTRAÇÃO HD':'SEM O EFEITO'}</span><div class="stage" data-compare="base" role="img" aria-label="${s.characterName} ${s.id==='illustrated'?'em pixel art':'sem a técnica selecionada'}" tabindex="0"></div></div><div class="compare-panel"><span>02 / ${s.name.toUpperCase()}</span><div class="stage" data-compare="effect" role="img" aria-label="${s.characterName} em ${s.name}" tabindex="0"></div></div></div><div class="detail-info"><div><h4>ONDE OLHAR</h4><p>${s.look}</p></div><div><h4>COMO ESTE EXEMPLO FUNCIONA</h4><p>${s.method}</p></div></div>${s.id==='illustrated'?'<a href="#medieval" class="text-button" id="visit-medieval">Conhecer os três heróis ↗</a>':''}<div class="detail-prompt"><p>${s.prompt}</p><button class="button primary" id="copy-style">Copiar prompt <span>↗</span></button></div>`;
 dialog.setAttribute('aria-labelledby','detail-title');dialog.showModal();
 if(gallery){gallery.add(dialog.querySelector('[data-compare="base"]'),s.id==='illustrated'?'medieval-pixel':s.id==='hd2d'?'illustrated':'base',s.character);gallery.add(dialog.querySelector('[data-compare="effect"]'),s.id,s.character);}
 document.querySelector('#visit-medieval')?.addEventListener('click',closeDetail);
 document.querySelector('#copy-style').addEventListener('click',()=>copy(s.prompt));
});
