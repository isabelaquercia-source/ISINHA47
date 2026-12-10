import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const read=path=>readFile(new URL(path,import.meta.url));
const data=(body,type)=>`data:${type};base64,${Buffer.from(body).toString('base64')}`;
const script=body=>data(body,'text/javascript');
const imports={
  'archer-core':script(await read('../auralis/vendor/three.core.min.js')),
  three:script((await read('../auralis/vendor/three.module.min.js')).toString().replaceAll('./three.core.min.js','archer-core')),
  'archer-exporter':script(await read('./vendor/GLTFExporter.mjs')),
  'archer-model':script(await read('./arqueiro-modelo.mjs'))
};
const license=await read('../auralis/vendor/LICENSE');
const viewer=await read('./arqueiro-viewer.mjs');
const html=(await read('./arqueiro-template.html')).toString()
  .replaceAll('CONCEPT_SVG',data(await read('./assets/arqueiro-conceito.svg'),'image/svg+xml'))
  .replaceAll('CONCEPT_PNG',data(await read('./assets/arqueiro-conceito.png'),'image/png'))
  .replace('<!--IMPORTS-->',`<!-- Embedded Three.js and GLTFExporter license:\n${license}\n-->\n<script type="importmap">${JSON.stringify({imports})}</script>`)
  .replace('<!--VIEWER-->',()=>`<script type="module">${viewer}</script>`);
const destination=new URL('./arqueiro.html',import.meta.url);
await writeFile(destination,html);
console.log(`Standalone HTML: ${fileURLToPath(destination)} (${Buffer.byteLength(html)} bytes)`);
