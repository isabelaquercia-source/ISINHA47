import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';

test('standalone build preserves base CSS and embeds every module without network imports',async()=>{
 const build=spawnSync(process.execPath,[new URL('./build-standalone.mjs',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1')],{encoding:'utf8'});
 assert.equal(build.status,0,build.stderr);
 const html=await readFile(new URL('./catalogo-npr.html',import.meta.url),'utf8');
 const css=html.match(/<style>([\s\S]*?)<\/style>/)[1];
 assert.ok(css.startsWith(':root{'),'Base theme must survive removing the font URL, which contains semicolons');
 assert.ok(css.includes('--bg:#141714'));
 assert.ok(!css.includes('@import'));
 assert.ok(!html.includes('src="./app.mjs"'));
 assert.ok(!html.includes('href="./style.css"'));
 const {imports}=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
 for(const name of ['three','npr-core','npr-styles','npr-characters','npr-drawings','npr-variants','npr-models','npr-medieval','npr-scene']){
  assert.ok(imports[name].startsWith('data:text/javascript;base64,'));
  const source=Buffer.from(imports[name].split(',')[1],'base64').toString();
  assert.ok(!/from\s*['"]\.\.?\//.test(source),`${name} still contains a filesystem import`);
 }
 const three=Buffer.from(imports.three.split(',')[1],'base64').toString();
 assert.ok(!three.includes('./three.core.min.js'));
 assert.ok(three.includes('npr-core'));
 assert.ok(!html.includes('href="./variants.css"'));
 assert.ok(html.includes('.variant-grid'));
});
