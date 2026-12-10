import test from 'node:test';
import assert from 'node:assert/strict';
import {styles,families,palettes,recipePrompt} from './styles.mjs';
import {characters,medievalPrompt,heroNames,studyCharacters} from './characters.mjs';
import {variants,variantSVG,variantPrompt} from './variants.mjs';

test('the ten requested techniques and illustrated medieval study have complete learning content',()=>{
 assert.deepEqual(new Set(styles.map(s=>s.id)),new Set(['cel','rim','flat','outline','hatching','halftone','painted','sumie','hd2d','illustrated','pbr']));
 assert.equal(styles.length,11);
 for(const s of styles){assert.ok(families[s.family]);assert.ok(s.name.trim());for(const key of ['description','look','method','refs','prompt'])assert.ok(s[key]?.length>6,`${s.id}: ${key}`);}
 assert.deepEqual(new Set(styles.map(s=>s.character)),new Set(['paladin','archer','mage','barbarian','knight']));
 for(const s of styles){assert.equal(s.characterName,heroNames[studyCharacters[s.id]]);assert.ok(!/raposa/i.test(JSON.stringify(s)));}
 assert.deepEqual(Object.keys(families).map(k=>styles.filter(s=>s.family===k).length),[3,2,3,3]);
});
test('eight 2D drawings have independent geometry, not filters of one base illustration',()=>{
 assert.equal(variants.length,8);assert.equal(new Set(variants.map(v=>v.id)).size,8);
 const geometries=new Set();
 for(const v of variants){const output=variantSVG(characters[0].svg,v.id);
  assert.ok(output.startsWith('<svg '));assert.ok(output.endsWith('</svg>'));
  const paths=[...output.matchAll(/\bd="([^"]+)"/g)].map(m=>m[1]);
  assert.ok(paths.length>20);geometries.add(JSON.stringify(paths));
  assert.ok(!/<(?:image|script|foreignObject|filter)\b|(?:href|src)=/i.test(output));
  assert.ok(variantPrompt(v.characterName,v.id).includes(v.name.toLowerCase()));
  assert.ok(heroNames[v.member]);
 }
 assert.equal(geometries.size,8,'each drawing must have its own path geometry');
 assert.deepEqual(new Set(variants.map(v=>v.member)),new Set(['paladin','archer','barbarian','knight','mage']));
});
test('medieval art is self-contained and prompts preserve the selected character and finish',()=>{
 assert.deepEqual(characters.map(c=>c.id),['paladin','archer','mage']);
 for(const character of characters){
  assert.ok(character.svg.includes('viewBox="0 0 440 640"'));
  assert.ok(!/<(?:image|script|foreignObject)\b|(?:href|src)=/i.test(character.svg));
  assert.ok(medievalPrompt(character.id).toLowerCase().includes(character.name.toLowerCase()));
  assert.ok(medievalPrompt(character.id).includes('sem pixel art'));
  assert.ok(!medievalPrompt(character.id,true).includes('sem pixel art'));
  assert.ok(medievalPrompt(character.id,true).includes('em pixel art'));
 }
 for(const character of characters)assert.ok(medievalPrompt().includes(character.name.toLowerCase()));
});

test('RPG prompts describe the selected hero rather than adding paladin equipment to everyone',()=>{
 for(const c of characters){
  const prompt=variantPrompt(c.name,'original');
  assert.ok(prompt.includes(c.description));
  if(c.id!=='paladin')assert.ok(!prompt.includes(characters[0].description));
 }
 const party=variantPrompt('Grupo de paladino, arqueira e mago','original');
 for(const word of ['espada e escudo','arco e aljava','chapéu e cajado'])assert.ok(party.includes(word));
 assert.ok(variantPrompt('Mago','ink').includes('Feiticeira'));
});

test('every drawing prompt exports the selected dawn or moonlight',()=>{
 for(const v of variants){
  const dawn=variantPrompt(v.characterName,v.id,false);
  const moonlight=variantPrompt(v.characterName,v.id,true);
  assert.ok(dawn.includes('Luz quente de amanhecer.'));
  assert.ok(!dawn.includes('ambiente noturno'));
  assert.ok(moonlight.includes('Luz fria de luar e ambiente noturno.'));
  assert.ok(!moonlight.includes('amanhecer'));
 }
});
test('recipe prompts reflect every combination without claiming disabled effects',()=>{
 for(let bits=0;bits<8;bits++)for(const palette of Object.keys(palettes)){
  const recipe={cel:!!(bits&1),outline:!!(bits&2),rim:!!(bits&4),palette};const text=recipePrompt(recipe);
  assert.equal(text.includes('cel-shading'),recipe.cel);
  assert.equal(text.includes('outline preto'),recipe.outline);
  assert.equal(text.includes('rim light'),recipe.rim);
  assert.equal(text.includes('iluminação suave e contínua'),bits===0);
  assert.ok(!text.includes('undefined'));assert.ok(text.includes('paleta'));
 }
});
