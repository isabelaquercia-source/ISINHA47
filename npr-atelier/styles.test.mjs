import test from 'node:test';
import assert from 'node:assert/strict';
import {styles,families,palettes,recipePrompt} from './styles.mjs';

test('all ten requested techniques have unique entries and complete learning content',()=>{
 assert.deepEqual(new Set(styles.map(s=>s.id)),new Set(['cel','rim','flat','outline','hatching','halftone','painted','sumie','hd2d','pbr']));
 assert.equal(styles.length,10);
 for(const s of styles){assert.ok(families[s.family]);assert.ok(s.name.trim());for(const key of ['description','look','method','refs','prompt'])assert.ok(s[key]?.length>6,`${s.id}: ${key}`);}
 assert.deepEqual(Object.keys(families).map(k=>styles.filter(s=>s.family===k).length),[3,2,3,2]);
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
