import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const read=path=>readFile(new URL(path,import.meta.url));
const decode=data=>Buffer.from(data.split(',')[1],'base64');
const moduleURL=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');

test('archer standalone embeds the assets and links only to embedded 3D modules',async()=>{
 const checkedIn=await read('./arqueiro.html');
 execFileSync(process.execPath,[fileURLToPath(new URL('./build-arqueiro.mjs',import.meta.url))]);
 const html=await read('./arqueiro.html');
 assert.deepEqual(html,checkedIn,'Rebuild the standalone after editing its sources');
 const source=html.toString();
 const {imports}=JSON.parse(source.match(/<script type="importmap">([^<]*)<\/script>/)[1]);
 assert.deepEqual(Object.keys(imports),['archer-core','three','archer-exporter','archer-model']);
 assert.match(decode(imports.three).toString(),/from["']archer-core["']/);
 assert.match(decode(imports['archer-exporter']).toString(),/class GLTFExporter/);
 for(const [,data,ext] of source.matchAll(/(data:image\/(svg\+xml|png);base64,[\w+/=]+)/g)){
  assert.deepEqual(decode(data),await read('./assets/arqueiro-conceito.'+(ext==='png'?'png':'svg')));
 }
 assert.equal((source.match(/data:image\//g)||[]).length,3);
 assert.match(source,/href="\.\/catalogo-npr\.html"/);
});

test('draw pose moves the bow, then launches an arrow; GLB scene is a colored sculpture',async()=>{
 const core=moduleURL(await read('../auralis/vendor/three.core.min.js'));
 const three=moduleURL((await read('../auralis/vendor/three.module.min.js')).toString().replaceAll('./three.core.min.js',core));
 const model=(await read('./arqueiro-modelo.mjs')).toString().replace("'three'",JSON.stringify(three));
 const {createArcher,exportable}=await import(moduleURL(model));
 const {root,pose}=createArcher();
 const bow=root.getObjectByName('Arco recurvo');
 const resting=bow.position.clone();
 const flight=root.children.find(node=>node.name==='Flecha');
 assert.equal(flight.visible,false);
 pose(0,1);
 assert.ok(bow.position.x>resting.x);
 assert.ok(bow.position.y>resting.y);
 assert.equal(flight.visible,false);
 pose(0,.9,.1);
 const launchX=flight.position.x;
 assert.equal(flight.visible,true);
 pose(0,.7,.3);
 assert.ok(flight.position.x>launchX);
 pose();
 assert.deepEqual(bow.position,resting);
 assert.equal(flight.visible,false);
 const copy=exportable(root);
 assert.equal(copy.name,'Lino Ponta-de-Folha');
 assert.ok(copy.getObjectByName('Aljava'));
 assert.ok(copy.getObjectByName('Arco recurvo'));
 assert.equal(copy.getObjectByName('Contorno NPR'),undefined);
 assert.equal(copy.getObjectByName('Túnica verde').material.type,'MeshStandardMaterial');
 assert.equal(root.getObjectByName('Túnica verde').material.type,'MeshToonMaterial');
});
