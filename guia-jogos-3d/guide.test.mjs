import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {filterRows,normalize,toggleSelection,escapeHTML,safeRead} from './core.mjs';

const data=JSON.parse(await readFile(new URL('./data.json',import.meta.url),'utf8'));
const original=await readFile(new URL('./guia-original.txt',import.meta.url),'utf8');

test('preserva os nove capítulos e o conteúdo original em ordem',()=>{
  assert.equal(data.sections.length,9);
  let cursor=0;
  for(const section of data.sections){
    const position=original.indexOf(section.title,cursor);
    assert.ok(position>=cursor,section.title);
    assert.ok(original.includes(section.text));
    cursor=position+section.title.length;
  }
});

test('todos os itens das tabelas vêm do material fornecido, sem células perdidas',()=>{
  const counts={environments:3,styles:8,engines:7,pillars:7,features:7};
  for(const [key,count] of Object.entries(counts)){
    assert.equal(data.tables[key].length,count,key);
    const fields=Object.keys(data.tables[key][0]);
    for(const row of data.tables[key]){
      assert.deepEqual(Object.keys(row),fields);
      for(const value of Object.values(row))assert.ok(typeof value==='string' && value.length && original.includes(value),value);
    }
  }
});

test('seis templates preservam sete textos completos, incluindo os dois vertical slices',()=>{
  assert.equal(data.prompts.length,6);
  assert.equal(data.prompts.flatMap(p=>p.variants).length,7);
  for(const p of data.prompts)for(const variant of p.variants){
    assert.ok(variant.text.length>500,variant.name);
    assert.ok(original.includes(variant.text),variant.name);
  }
  assert.equal(data.prompts[5].variants[0].name,'Shadow Realm');
  assert.equal(data.prompts[5].variants[1].name,'Elemental Pets');
});

test('busca ignora caixa e acentos, combina palavras e permite limpar filtros',()=>{
  assert.equal(normalize('ILUMINAÇÃO'),'iluminacao');
  assert.equal(filterRows(data.tables.styles,'tunic').length,1);
  assert.equal(filterRows(data.tables.styles,'isometrico texturas').length,1);
  assert.equal(filterRows(data.tables.styles,'naoexiste').length,0);
  assert.equal(filterRows(data.tables.styles,'').length,8);
  assert.equal(filterRows(data.tables.engines,'','Suporte WebGPU','Não').length,3);
  assert.equal(filterRows(data.tables.engines,'Godot','Suporte WebGPU','Sim').length,0);
  const low=filterRows(data.tables.styles,'','Custo mobile','Baixo');
  assert.equal(low.length,5);
  assert.ok(low.every(row=>!row['Custo mobile'].startsWith('Muito Baixo')));
  assert.equal(filterRows(data.tables.styles,'','Custo mobile','Muito Baixo').length,2);
  assert.equal(filterRows(data.tables.styles,'','Custo mobile','Médio').length,4);
});

test('comparação preserva seleção, limita a três e permite trocar um item',()=>{
  const start=[0,1,2];
  assert.equal(toggleSelection(start,3),start);
  assert.deepEqual(toggleSelection(start,1),[0,2]);
  assert.deepEqual(toggleSelection([0,2],3),[0,2,3]);
});

test('texto externo é escapado e armazenamento inválido não interrompe a leitura',()=>{
  assert.equal(escapeHTML('<script>"&\''),'&lt;script&gt;&quot;&amp;&#39;');
  assert.deepEqual(safeRead({getItem:()=>'{invalid'},'read',[]),[]);
  assert.deepEqual(safeRead({getItem:()=>{throw new Error('disabled');}},'read',[]),[]);
  assert.deepEqual(safeRead(()=>{throw new Error('Access denied');},'read',[]),[]);
  assert.equal(safeRead({getItem:()=> '"dark"'},'theme','light'),'dark');
});
