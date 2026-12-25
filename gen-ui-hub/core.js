import {interfaces,createInitialState} from './data.js';
export const MAX_ITEMS=1000;
export function hasCapacity(items){return items.length<MAX_ITEMS;}
export function editableSnapshot(item){return JSON.stringify(['title','text','color','category','tags'].map(key=>item?.[key]??null));}
export function editorStatus(items,id,original){const item=items.find(i=>i.id===id);return !item?'deleted':editableSnapshot(item)!==original?'changed':'current';}
export const normalize = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const CARD_WIDTH=290, ROW_HEIGHT=440;
export function canvasSlot(index){return {x:40+(index%4)*340,y:40+Math.floor(index/4)*ROW_HEIGHT};}
export const MAX_CANVAS_Y=canvasSlot(MAX_ITEMS-1).y+ROW_HEIGHT;
export function arrangeNotes(notes){notes.forEach((note,index)=>Object.assign(note,canvasSlot(index)));}
export function nextCanvasSlot(notes){
 for(let index=0;index<MAX_ITEMS;index++){
  const slot=canvasSlot(index);
  if(!notes.some(n=>Math.abs(n.x-slot.x)<CARD_WIDTH+12&&Math.abs(n.y-slot.y)<ROW_HEIGHT))return slot;
 }
 return canvasSlot(MAX_ITEMS-1);
}
export function canvasBounds(notes){
 return {width:Math.max(1600,...notes.map(n=>n.x+CARD_WIDTH+40)),height:Math.max(1650,...notes.map(n=>n.y+ROW_HEIGHT+40))};
}
export function classify(description){
 const text=normalize(description);
 // Handle simple negated clauses, not full natural-language interpretation.
 const clauses=text.replace(/\bnao\s+(?:so|apenas)\b/g,'')
  .replace(/\b(nao\s+(?:precisa|preciso|necessita|necessito|e necessario)\b[^.!?;,\n]*?)\s+para\b/g,'$1;')
  .split(/[.!?;,\n]|\b(?:mas|porem|entretanto)\b|\be\s+(?:com|tem|quero|possui|inclui)\b/);
 const positive=word=>clauses.some(clause=>[...clause.matchAll(new RegExp('\\b'+word+'s?\\b','g'))].some(match=>! /\b(?:nao|sem|nunca|nem)\b/.test(clause.slice(0,match.index))));
 const rules={webapp:['login','salvar','sistema','varias telas','aplicativo','web app'],landing:['vender','inscricao','apresentar','landing','conversao'],interactive:['simulacao','explicar','interativa','camadas'],dashboard:['metricas','widget','painel','dashboard','indicadores'],canvas:['arrastar','canvas','mapa','moodboard','cards livres'],library:['catalogo','biblioteca','colecao','busca','referencias'],playground:['parametros','testar','playground','presets'],builder:['montar','blocos','construtor','builder'],studio:['estudio','laboratorio','comparar','experimentos'],game:['jogo','game','quiz','missoes','pontos','jogar']};
 return interfaces.map(item=>({...item,hits:rules[item.id].filter(positive)})).map(item=>({...item,score:item.hits.length})).sort((a,b)=>b.score-a.score).filter(item=>item.score>0).slice(0,3);
}
export const isStandaloneUrl=text=>/^(?:https?:\/\/|www\.)\S+$/i.test(text.trim());
export function studyTransferIssue(text){
 if(!text.trim())return 'Escreva algo no caderno antes de levar para o canvas.';
 if(text.length>20000)return 'O caderno tem mais de 20.000 caracteres. Copie um trecho menor para um card ou divida suas anotações. Seu caderno continua salvo por inteiro.';
 return '';
}
export function validateBackup(raw){
 if(!raw||raw.version!==1)throw new Error('Este não é um backup compatível do Órbita.');
 const string=(v,max=20000)=>typeof v==='string'&&v.length<=max;
 const list=(v,fn)=>Array.isArray(v)&&v.length<=MAX_ITEMS&&v.every(fn);
 if(!list(raw.tasks,t=>t&&string(t.id,100)&&string(t.text,500)&&typeof t.done==='boolean')||!list(raw.notes,n=>n&&string(n.id,100)&&string(n.title,150)&&string(n.text)&&['lavender','yellow','green','peach','pink','blue'].includes(n.color)&&Number.isFinite(n.x)&&n.x>=0&&n.x<=1400&&Number.isFinite(n.y)&&n.y>=0&&n.y<=MAX_CANVAS_Y)||!list(raw.prompts,p=>p&&string(p.id,100)&&string(p.title,150)&&string(p.text)&&string(p.category,50)&&string(p.tags,500))||!list(raw.favorites,f=>interfaces.some(i=>i.id===f))||!string(raw.quickNote)||!string(raw.studyText,100000)||!string(raw.studyTitle,150)||!list(raw.analyses,a=>a&&string(a.id,100)&&string(a.text)&&string(a.date,100)))throw new Error('O arquivo está incompleto ou contém dados inválidos.');
 for(const key of ['tasks','notes','prompts','analyses'])if(new Set(raw[key].map(i=>i.id)).size!==raw[key].length)throw new Error('O backup tem identificadores repetidos.');
 return Object.fromEntries(Object.keys(createInitialState()).map(k=>[k,raw[k]]));
}
export function formatTime(seconds){return `${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`;}
