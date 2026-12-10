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
 for(const name of ['three','npr-core','npr-styles','npr-characters','npr-drawings','npr-variants','npr-models','npr-buffer-utils','npr-gltf-loader','npr-paladin','npr-medieval','npr-scene']){
  assert.ok(imports[name].startsWith('data:text/javascript;base64,'));
  const source=Buffer.from(imports[name].split(',')[1],'base64').toString();
  assert.ok(!/from\s*['"]\.\.?\//.test(source),`${name} still contains a filesystem import`);
 }
 const three=Buffer.from(imports.three.split(',')[1],'base64').toString();
 assert.ok(!three.includes('./three.core.min.js'));
 assert.ok(three.includes('npr-core'));
 assert.ok(!html.includes('href="./variants.css"'));
 assert.ok(html.includes('.variant-grid'));
 assert.ok(html.includes('href="./arqueiro.html"'),'Standalone catalog links to the archer');
 const paladin=Buffer.from(imports['npr-paladin'].split(',')[1],'base64').toString();
 assert.ok(!paladin.includes("new URL('./assets/paladin.glb'"),'GLB must be embedded, not resolved from the filesystem');
 const embedded=paladin.match(/data:model\/gltf-binary;base64,([A-Za-z0-9+/=]+)/)[1];
 const glb=Buffer.from(embedded,'base64');
 const original=await readFile(new URL('./assets/paladin.glb',import.meta.url));
 assert.deepEqual(glb,original,'The offline file must contain the actual uploaded GLB');
 assert.equal(glb.toString('ascii',0,4),'glTF');
 const references=[...html.matchAll(/<img src="data:(image\/(?:webp|jpeg));base64,([^"]+)"/g)];
 assert.equal(references.length,2,'Both uploaded reference images must be embedded');
 for(const [,,base64] of references)assert.ok(Buffer.from(base64,'base64').length>10000);
 assert.ok(!html.includes('src="./assets/'));
});
