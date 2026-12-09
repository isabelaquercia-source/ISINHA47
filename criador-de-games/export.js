'use strict';
(function(root){
  function exportHtml(data,Engine){
    const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const json=JSON.stringify(data).replace(/</g,'\\u003c');
    return `<!doctype html>
<html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(data.name||'Meu jogo')}</title><style>
*{box-sizing:border-box}body{margin:0;background:#173d35;color:#f1f5e8;font:16px system-ui;text-align:center;padding:20px 12px}main{max-width:960px;margin:auto}h1{font-size:26px}p{color:#d5e4d2;font-size:14px;line-height:1.6}.stage{position:relative;overflow:hidden;border-radius:12px}canvas{width:100%;display:block;image-rendering:pixelated;touch-action:none}.hud{display:flex;justify-content:space-between;align-items:center;margin:12px 0;gap:8px;flex-wrap:wrap}button{min-width:44px;min-height:44px;border:0;border-radius:7px;background:#d0f88b;color:#183d36;padding:12px 16px;font:700 14px system-ui;cursor:pointer;touch-action:none}.controls{display:flex;justify-content:space-between;gap:12px;margin-top:12px}.controls div{display:flex;gap:10px}#status{min-height:24px}#overlay{position:absolute;inset:0;background:#f5f8e9f5;color:#183d36;display:none;align-items:center;justify-content:center;flex-direction:column;padding:12px}#overlay p{color:#40573b;margin:8px}#overlay h2{font-size:clamp(18px,4vw,30px);margin:8px}small{color:#c9dec8}button:focus-visible,canvas:focus-visible{outline:3px solid orange;outline-offset:3px}.touch-instructions{display:none}@media(pointer:coarse){.keyboard-instructions{display:none}.touch-instructions{display:block}}
</style></head><body><main><h1>${escape(data.name||'Meu jogo')}</h1>
<p class="keyboard-instructions">Use as setas ← e → para andar e a barra de espaço para pular. P pausa; R recomeça.</p>
<p class="touch-instructions">Use ◀ e ▶ para andar. Toque em Pular para saltar.</p>
<div class="hud"><b id="score"></b><button id="pause">Pausar</button><button id="restart">Recomeçar</button></div>
<div class="stage"><canvas id="game" width="960" height="560" tabindex="0" aria-label="Jogo de plataforma"></canvas><div id="overlay"><h2 id="title"></h2><p id="message"></p><button id="again">Jogar de novo</button></div></div>
<div class="controls"><div><button data-key="ArrowLeft" aria-label="Andar para esquerda">◀</button><button data-key="ArrowRight" aria-label="Andar para direita">▶</button></div><button data-key="Space">Pular ↑</button></div>
<p id="status" role="status"></p><small>Feito no Criador de Games.</small></main><script>
${Engine.toString()}
const project=${json};
const el=id=>document.getElementById(id);
const engine=new GameEngine(el('game'),s=>{
  if(s.type==='start'||s.type==='score'){
    el('score').hidden=!s.total;el('score').textContent='✦ '+s.count+' / '+s.total;
    el('status').textContent=s.count===s.total?'Chegue à bandeira para vencer.':'Pegue todas as estrelas e encontre a bandeira.';
  }
  if(s.type==='start'){el('pause').textContent='Pausar';el('pause').disabled=false;el('overlay').style.display='none';}
  if(s.type==='hint')el('status').textContent=s.message;
  if(s.type==='pause'){el('pause').textContent=s.paused?'Continuar':'Pausar';el('status').textContent=s.paused?'Jogo pausado.':'Chegue à bandeira com todas as estrelas.';}
  if(s.type==='finish'){el('title').textContent=s.won?'Você venceu!':'Tente mais uma vez!';el('message').textContent=s.message;el('overlay').style.display='flex';el('pause').disabled=true;}
});
function start(){engine.play(project);el('game').focus({preventScroll:true});}
el('restart').onclick=start;el('again').onclick=start;el('pause').onclick=()=>engine.togglePause();
document.querySelectorAll('[data-key]').forEach(b=>{
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);engine.press(b.dataset.key,true);});
  ['pointerup','pointercancel','lostpointercapture'].forEach(event=>b.addEventListener(event,()=>engine.press(b.dataset.key,false)));
});start();<\/script></body></html>`;
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={exportHtml};
  else root.exportHtml=data=>exportHtml(data,root.GameEngine);
})(typeof window!=='undefined'?window:globalThis);
