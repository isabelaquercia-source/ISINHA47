import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,validateBackup,normalize,formatTime,canvasBounds,canvasSlot,nextCanvasSlot} from './core.js';
import {createInitialState,interfaces} from './data.js';
test('classificação prioriza as pistas e não presume formato para descrição desconhecida',()=>{assert.equal(classify('Um dashboard com métricas e widgets')[0].id,'dashboard');assert.equal(classify('quero arrastar cards num canvas')[0].id,'canvas');assert.equal(classify('apenas uma coisa bonita').length,0);assert.equal(classify('laboratório com experimentos e comparar')[0].id,'studio');});
test('descrições podem pertencer a mais de um formato',()=>{const result=classify('Um web app com dashboard de métricas e uma biblioteca com busca');assert.equal(result.length,3);assert.ok(result.some(i=>i.id==='library'));assert.ok(result.some(i=>i.id==='dashboard'));assert.ok(result.some(i=>i.id==='webapp'));});
test('backup preserva conteúdo e posições e não carrega chaves desconhecidas',()=>{const state=createInitialState();state.notes[0].text='<script>alert(1)</script>';state.notes[0].x=500;const restored=validateBackup({...JSON.parse(JSON.stringify(state)),unknown:'discard'});assert.deepEqual(restored,state);assert.equal(restored.unknown,undefined);});
test('backup inválido não deve substituir dados locais',()=>{for(const mutate of [s=>s.version=2,s=>s.notes[0].x=-100,s=>s.notes[0].color='red',s=>s.tasks[0].done='yes',s=>s.prompts[0].text=null,s=>s.favorites=['missing'],s=>s.analyses=[{id:'1',text:42}],s=>s.notes.push({...s.notes[0]})]){const state=createInitialState();mutate(state);assert.throws(()=>validateBackup(state));}});
test('cada formato tem pedido copiável e identificador único',()=>{assert.equal(interfaces.length,10);assert.equal(new Set(interfaces.map(i=>i.id)).size,10);for(const item of interfaces){assert.ok(item.prompt.length>100);assert.ok(item.prompt.includes('['));}});
test('relógio e busca normalizam entradas em português',()=>{assert.equal(formatTime(1500),'25:00');assert.equal(formatTime(0),'00:00');assert.equal(formatTime(61),'01:01');assert.equal(normalize('Criação, MÉTRICAS'),'criacao, metricas');});
test('as conexões do mapa apontam para formatos existentes e distintos',()=>{
 const ids=new Set(interfaces.map(i=>i.id));
 for(const item of interfaces){
  assert.ok(item.neighbors.length);
  assert.equal(new Set(item.neighbors).size,item.neighbors.length);
  for(const id of item.neighbors)assert.ok(ids.has(id)&&id!==item.id);
 }
});
test('organizar muitos cards estende o quadro e preserva as posições no backup',()=>{
 const state=createInitialState();
 state.notes=Array.from({length:25},(_,i)=>({...state.notes[0],id:String(i),...canvasSlot(i)}));
 const last=state.notes.at(-1);
 assert.ok(last.y>1200);
 assert.ok(canvasBounds(state.notes).height>last.y+400);
 assert.deepEqual(validateBackup(state).notes,state.notes);
 assert.deepEqual(nextCanvasSlot(state.notes),canvasSlot(25));
});
