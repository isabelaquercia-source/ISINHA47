import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';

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
 for(const name of ['three','npr-core','npr-styles','npr-characters','npr-drawings','npr-variants','npr-models','npr-buffer-utils','npr-gltf-loader','npr-skeleton-utils','npr-paladin','npr-medieval','npr-scene']){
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
 assert.ok(!paladin.includes("new URL('./assets/"),'GLB must be embedded, not resolved from the filesystem');
 const embedded=html.match(/<script type="application\/octet-stream" id="paladin-asset">data:application\/gzip;base64,([A-Za-z0-9+/=]+)<\/script>/)[1];
 const glb=gunzipSync(Buffer.from(embedded,'base64'));
 const original=await readFile(new URL('./assets/paladin-animated.glb',import.meta.url));
 assert.deepEqual(glb,original,'The offline file must contain the actual uploaded GLB');
 assert.equal(glb.toString('ascii',0,4),'glTF');
 const metadata=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
 assert.equal(metadata.skins.length,1);
 assert.equal(metadata.skins[0].joints.length,25,'All skeleton joints must survive the offline build');
 assert.equal(metadata.animations.length,70,'All seventy original animations must be preserved');
 for(const name of ['Sword Idle','Sword Light Combo','Sword Block','Punch Jab','Bow Shoot'])assert.ok(metadata.animations.some(clip=>clip.name===name),`Missing animation ${name}`);
 assert.ok(html.includes('id="paladin-animation"'));
 assert.ok(html.includes('id="paladin-animation-play"'));
 assert.ok(html.includes('id="paladin-speed"'));
 const references=[...html.matchAll(/<img src="data:(image\/(?:webp|jpeg));base64,([^"]+)"/g)];
 assert.equal(references.length,2,'Both uploaded reference images must be embedded');
 for(const [,,base64] of references)assert.ok(Buffer.from(base64,'base64').length>10000);
 assert.ok(!html.includes('src="./assets/'));
});
