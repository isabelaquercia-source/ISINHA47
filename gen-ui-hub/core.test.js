import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,isStandaloneUrl,studyTransferIssue,validateBackup,normalize,formatTime,canvasBounds,canvasSlot,nextCanvasSlot,arrangeNotes,hasCapacity,MAX_ITEMS,editableSnapshot,editorStatus} from './core.js';
import {createInitialState,interfaces} from './data.js';
test('classificação prioriza as pistas e não presume formato para descrição desconhecida',()=>{assert.equal(classify('Um dashboard com métricas e widgets')[0].id,'dashboard');assert.equal(classify('quero arrastar cards num canvas')[0].id,'canvas');assert.equal(classify('apenas uma coisa bonita').length,0);assert.equal(classify('laboratório com experimentos e comparar')[0].id,'studio');});
test('descrições podem pertencer a mais de um formato',()=>{const result=classify('Um web app com dashboard de métricas e uma biblioteca com busca');assert.equal(result.length,3);assert.ok(result.some(i=>i.id==='library'));assert.ok(result.some(i=>i.id==='dashboard'));assert.ok(result.some(i=>i.id==='webapp'));});
test('analisador ignora negações simples sem perder pistas positivas de outra oração',()=>{
 assert.deepEqual(classify('Sem login, sem métricas ou widgets, não quero um jogo.'),[]);
 const matches=classify('Não é um dashboard, mas um canvas para arrastar cards; sem login.');
 assert.equal(matches[0].id,'canvas');
 assert.ok(!matches.some(i=>['dashboard','webapp'].includes(i.id)));
 assert.equal(classify('Sem login e com dashboard de métricas')[0].id,'dashboard');
 assert.equal(classify('Não apenas métricas, mas também widgets')[0].id,'dashboard');
 assert.equal(classify('Não precisa de login para arrastar cards no canvas')[0].id,'canvas');
 assert.ok(!classify('Não precisa de login para arrastar cards no canvas').some(i=>i.id==='webapp'));
 assert.equal(classify('Não é necessário login para testar parâmetros')[0].id,'playground');
 assert.deepEqual(classify('Não quero um jogo para jogar'),[]);
 assert.ok(!classify('Uma interface em homenagem ao artista').some(i=>i.id==='game'));
});
test('URLs isoladas com e sem protocolo são rejeitadas, mas descrições com links são aceitas',()=>{
 for(const url of ['https://exemplo.com','http://exemplo.com/tela',' www.exemplo.com/uma-referencia ','WWW.EXEMPLO.COM'])assert.equal(isStandaloneUrl(url),true);
 for(const text of ['Um dashboard de métricas','Veja www.exemplo.com: tem um canvas'])assert.equal(isStandaloneUrl(text),false);
});
test('transferência de estudos rejeita vazio e excesso sem truncar o caderno',()=>{
 for(const text of ['', '   \n\t'])assert.match(studyTransferIssue(text),/Escreva algo/);
 assert.equal(studyTransferIssue('a'.repeat(20000)),'');
 assert.match(studyTransferIssue('a'.repeat(20001)),/20.000 caracteres/);
 const state=createInitialState();state.studyText='a'.repeat(100000);
 assert.equal(validateBackup(state).studyText.length,100000);
});
test('edição de atividade detecta texto obsoleto sem sobrescrever conclusão',()=>{
 const state=createInitialState(),task=state.tasks[0],original=editableSnapshot(task);
 task.done=!task.done;assert.equal(editorStatus(state.tasks,task.id,original),'current');
 task.text='Mudou em outra aba';assert.equal(editorStatus(state.tasks,task.id,original),'changed');
 state.tasks.shift();assert.equal(editorStatus(state.tasks,task.id,original),'deleted');
});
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
test('organizar até 1000 cards mantém posições distintas e backup válido',()=>{for(const count of [17,1000]){const state=createInitialState();state.notes=Array.from({length:count},(_,i)=>({...state.notes[0],id:`note-${i}`}));arrangeNotes(state.notes);assert.equal(new Set(state.notes.map(n=>`${n.x},${n.y}`)).size,count);assert.deepEqual(validateBackup(JSON.parse(JSON.stringify(state))),state);}});
test('capacidade de criação usa o mesmo limite aceito no backup',()=>{assert.equal(hasCapacity(Array(MAX_ITEMS-1)),true);assert.equal(hasCapacity(Array(MAX_ITEMS)),false);const state=createInitialState();state.tasks=Array.from({length:MAX_ITEMS},(_,i)=>({id:`task-${i}`,text:'Uma tarefa',done:false}));assert.doesNotThrow(()=>validateBackup(state));state.tasks.push({id:'overflow',text:'Não deve ser salva',done:false});assert.throws(()=>validateBackup(state));});
test('editores detectam exclusão e alterações concorrentes sem bloquear mudança de posição',()=>{const state=createInitialState(),note=state.notes[0],original=editableSnapshot(note);note.x+=10;assert.equal(editorStatus(state.notes,note.id,original),'current');note.text='Atualizado em outra aba';assert.equal(editorStatus(state.notes,note.id,original),'changed');state.notes.shift();assert.equal(editorStatus(state.notes,note.id,original),'deleted');const prompt=state.prompts[0],promptVersion=editableSnapshot(prompt);prompt.tags='nova tag';assert.equal(editorStatus(state.prompts,prompt.id,promptVersion),'changed');});
