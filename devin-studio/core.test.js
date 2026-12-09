import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSite,filterTools,makePrompt} from './core.js';
import {tools,metrics} from './data.js';
test('radar combina categoria e busca sem distinguir acentos',()=>{
  assert.equal(filterTools(tools,'AUTONOMIA','Chats').length,0);
  assert.equal(filterTools(tools,'repositorios','Agentes').some(t=>t.name==='OpenAI Codex'),true);
  assert.deepEqual(filterTools(tools,'claude','Agentes').map(t=>t.name),['Claude Code']);
  assert.equal(filterTools(tools,'').length,17);
});
test('cada ferramenta tem métricas completas e link HTTPS',()=>{
  assert.equal(new Set(tools.map(t=>t.name)).size,17);
  for(const tool of tools){assert.equal(tool.scores.length,metrics.length);assert.ok(tool.scores.every(n=>n>=1&&n<=5));assert.equal(new URL(tool.url).protocol,'https:');}
});
test('exportação mantém texto de usuário inerte e rejeita CSS de cor inválido',()=>{
  const html=buildSite({title:'</title><script>alert(1)</script>',subtitle:'<img src=x onerror=alert(1)>',color:'red;}body{display:none}',style:'Escuro',template:'produto'});
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('&lt;img'));
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('display:none'));
  assert.ok(html.includes('#baf069'));
});
test('arquivo exportado é independente e preserva escolhas',()=>{
 const html=buildSite({title:'Isabela & Cia',subtitle:'Um novo começo',color:'#b9adf0',style:'Claro',template:'evento'});
 assert.ok(html.startsWith('<!doctype html>'));
 assert.ok(html.includes('Isabela &amp; Cia'));
 assert.ok(html.includes('Quero participar'));
 assert.ok(html.includes('#b9adf0'));
 assert.ok(!/\b(?:src|href)="https?:/.test(html));
 assert.ok(html.includes('id="detalhes" tabindex="-1"'));
 assert.ok(html.includes("event.preventDefault();document.getElementById('detalhes').focus({preventScroll:true})"));
});
test('prompt organiza objetivo, contexto e critérios escolhidos sem inventar os demais',()=>{
 const result=makePrompt({goal:'  Criar um catálogo  ',context:' Uso pessoal ',kind:'Interface / app',checks:['Verificar fluxo','Entregar instruções']});
 assert.ok(result.includes('## Objetivo\nCriar um catálogo\n'));
 assert.ok(result.includes('## Contexto\nUso pessoal\n'));
 assert.ok(result.includes('- Verificar fluxo\n- Entregar instruções'));
 assert.ok(!result.includes('credenciais'));
 assert.ok(makePrompt({goal:'',context:'',kind:'Pesquisa',checks:[]}).includes('A solução deve cumprir o objetivo descrito.'));
});
