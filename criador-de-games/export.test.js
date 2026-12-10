'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {exportHtml}=require('./export.js'),{createProject,GameEngine}=require('./engine.js');
function exportedRuntime(project){
  const html=exportHtml(project,GameEngine),script=html.match(/<script>([\s\S]*)<\/script>/)[1];
  const nodes={},listeners={},ctx=new Proxy({},{get:(target,key)=>target[key]||(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
  const document={querySelector:()=>null,getElementById(id){return nodes[id]??=(id==='game'?{tagName:'CANVAS',getContext:()=>ctx,focus(){document.activeElement=this;}}:{textContent:'',style:{},hidden:false,disabled:false});},querySelectorAll:()=>[]};
  const context=vm.createContext({document,window:{addEventListener:(type,fn)=>listeners[type]=fn},requestAnimationFrame:()=>1,cancelAnimationFrame(){}});
  vm.runInContext(script,context);return {html,nodes,listeners,document,run:s=>vm.runInContext(s,context)};
}
test('standalone export escapes a hostile name, embeds the engine and needs no external assets',()=>{
  const p=createProject();p.name='</script><img src=x onerror=alert(1)>';
  const {html}=exportedRuntime(p);assert.ok(html.includes('&lt;/script&gt;'));assert.ok(!html.includes('<img'));assert.ok(!/<(?:script|link)[^>]+(?:src|href)=/.test(html));
});
test('exported mouse pause keeps P usable and R clears old results and paused labels',()=>{
  const r=exportedRuntime(createProject('space'));
  r.document.activeElement={tagName:'BUTTON'};r.nodes.pause.onclick();assert.equal(r.nodes.pause.textContent,'Continuar');assert.equal(r.document.activeElement,r.nodes.game);
  const key=code=>r.listeners.keydown({code,target:r.document.activeElement,preventDefault(){}});
  key('KeyP');assert.equal(r.nodes.pause.textContent,'Pausar');
  key('KeyP');key('KeyR');assert.equal(r.nodes.pause.textContent,'Pausar');assert.equal(r.run('engine.paused'),false);
  for(const won of [true,false]){r.run(`engine.finish(${won},'Resultado')`);assert.equal(r.nodes.overlay.style.display,'flex');key('KeyR');assert.equal(r.nodes.overlay.style.display,'none');assert.equal(r.nodes.pause.disabled,false);}
});
test('a no-star export omits the empty score and gives a literal arrival objective',()=>{
  const p=createProject();p.grid.forEach(row=>row.forEach((v,x)=>{if(v===2)row[x]=0;}));const r=exportedRuntime(p);
  assert.equal(r.nodes.score.hidden,true);assert.equal(r.nodes.status.textContent,'Chegue à bandeira para vencer.');
});
