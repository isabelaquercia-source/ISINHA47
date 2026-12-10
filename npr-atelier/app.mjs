import {styles,families,recipePrompt} from './styles.mjs';

const cards=document.querySelector('#cards');
cards.innerHTML=styles.map((s,i)=>`<article class="style-card" data-family="${s.family}" style="--stage-bg:${s.bg};--stage-light:${s.light};--ink:${s.ink}"><div class="card-art"><div class="card-topline"><span class="category-pill">${families[s.family].toUpperCase()}</span><span class="card-number">${String(i+1).padStart(2,'0')} / 10</span></div><div class="stage" data-style="${s.id}" role="img" aria-label="Raposa demonstrando ${s.name}. Arraste ou use as setas para girar." tabindex="0"></div><span class="drag-label">↔ GIRE O MODELO</span></div><div class="card-body"><div class="card-title-row"><h3>${s.name}</h3><span class="style-tag">${s.tag}</span></div><p class="card-description">${s.description}</p><div class="card-footer"><span>${s.refs}</span><button data-explore="${s.id}" aria-label="Explorar ${s.name}">Explorar <span>↗</span></button></div></div></article>`).join('');
let gallery;
try{const {GalleryRenderer}=await import('./scene.mjs');gallery=new GalleryRenderer();document.querySelectorAll('.stage[data-style]').forEach(el=>gallery.add(el,el.dataset.style));gallery.start();}catch(error){console.error('NPR rendering unavailable:',error);document.querySelector('#webgl-error').hidden=false;}

document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
 document.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',String(b===button));});
 let count=0;document.querySelectorAll('.style-card').forEach(card=>{card.hidden=button.dataset.filter!=='all'&&card.dataset.family!==button.dataset.filter;if(!card.hidden)count++;});
 document.querySelector('#result-count').textContent=`Mostrando ${count} ${count===1?'estilo':'estilos'}`;gallery?.invalidate();
}));
const motionButton=document.querySelector('#motion-toggle');
function syncMotion(){const paused=gallery?.paused??true;motionButton.setAttribute('aria-pressed',String(paused));motionButton.setAttribute('aria-label',paused?'Ativar rotação automática':'Pausar rotação automática');motionButton.innerHTML=paused?'▷ <span>Ativar rotação</span>':'Ⅱ <span>Pausar rotação</span>';}
syncMotion();motionButton.addEventListener('click',()=>{if(gallery){gallery.paused=!gallery.paused;syncMotion();}});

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
dialog.addEventListener('close',clearDetail);
document.querySelector('#close-detail').addEventListener('click',closeDetail);
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDetail();}});
cards.addEventListener('click',e=>{
 const button=e.target.closest('[data-explore]');if(!button)return;const s=styles.find(s=>s.id===button.dataset.explore);
 clearDetail();document.querySelector('#detail-body').innerHTML=`<h2 id="detail-title" class="detail-title">${s.name}</h2><p class="detail-intro">${s.description}</p><div class="compare-grid" style="--stage-bg:${s.bg};--stage-light:${s.light};--ink:${s.ink}"><div class="compare-panel"><span>01 / SEM O EFEITO</span><div class="stage" data-compare="base" role="img" aria-label="Raposa com iluminação contínua, sem a técnica selecionada" tabindex="0"></div></div><div class="compare-panel"><span>02 / ${s.name.toUpperCase()}</span><div class="stage" data-compare="effect" role="img" aria-label="Exemplo de ${s.name}" tabindex="0"></div></div></div><div class="detail-info"><div><h4>ONDE OLHAR</h4><p>${s.look}</p></div><div><h4>COMO ESTE EXEMPLO FUNCIONA</h4><p>${s.method}</p></div></div><div class="detail-prompt"><p>${s.prompt}</p><button class="button primary" id="copy-style">Copiar prompt <span>↗</span></button></div>`;
 dialog.setAttribute('aria-labelledby','detail-title');dialog.showModal();
 if(gallery){gallery.add(dialog.querySelector('[data-compare="base"]'),'base');gallery.add(dialog.querySelector('[data-compare="effect"]'),s.id);}
 document.querySelector('#copy-style').addEventListener('click',()=>copy(s.prompt));
});
