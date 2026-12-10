// A real offline 3D app, not the report-oriented artifact kit: all Three.js
// modules are embedded as import-map data URLs, requiring neither CDN nor server.
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
const read = path=>readFile(new URL(path,import.meta.url),'utf8');
const data = source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const asset=async(path,type)=>`data:${type};base64,`+(await readFile(new URL(path,import.meta.url))).toString('base64');
const core=await read('../auralis/vendor/three.core.min.js');
const three=(await read('../auralis/vendor/three.module.min.js')).replaceAll('./three.core.min.js','npr-core');
const styles=(await read('./styles.mjs')).replaceAll('./characters.mjs','npr-characters');
const characters=await read('./characters.mjs');
const drawings=await read('./drawings.mjs');
const variants=(await read('./variants.mjs')).replaceAll('./drawings.mjs','npr-drawings').replaceAll('./characters.mjs','npr-characters');
const models=(await read('./models.mjs')).replaceAll('./characters.mjs','npr-characters');
const bufferUtils=await read('./vendor/BufferGeometryUtils.mjs');
const gltfLoader=(await read('./vendor/GLTFLoader.mjs')).replaceAll('./BufferGeometryUtils.mjs','npr-buffer-utils');
const skeletonUtils=await read('./vendor/SkeletonUtils.mjs');
const paladin=(await read('./paladin.mjs')).replaceAll('./vendor/GLTFLoader.mjs','npr-gltf-loader').replaceAll('./vendor/SkeletonUtils.mjs','npr-skeleton-utils').replace("new URL('./assets/paladin-animated.glb',import.meta.url).href",'null');
// Keep the binary outside module data URLs to avoid base64 encoding it twice.
const compressedPaladin='data:application/gzip;base64,'+gzipSync(await readFile(new URL('./assets/paladin-animated.glb',import.meta.url)),{level:9}).toString('base64');
const medieval=(await read('./medieval.mjs')).replaceAll('./characters.mjs','npr-characters').replaceAll('./variants.mjs','npr-variants');
const scene=(await read('./scene.mjs')).replaceAll('./styles.mjs','npr-styles').replaceAll('./medieval.mjs','npr-medieval').replaceAll('./models.mjs','npr-models').replaceAll('./paladin.mjs','npr-paladin');
const app=(await read('./app.mjs')).replaceAll('./styles.mjs','npr-styles').replaceAll('./scene.mjs','npr-scene').replaceAll('./characters.mjs','npr-characters').replaceAll('./variants.mjs','npr-variants').replaceAll('./medieval.mjs','npr-medieval').replaceAll('./paladin.mjs','npr-paladin');
const css=(await read('./style.css')).replace(/^@import[^\r\n]*(?:\r?\n|$)/m,'')+'\n'+await read('./variants.css');
const imports={'npr-core':data(core),three:data(three),'npr-styles':data(styles),'npr-characters':data(characters),'npr-drawings':data(drawings),'npr-variants':data(variants),'npr-models':data(models),'npr-buffer-utils':data(bufferUtils),'npr-gltf-loader':data(gltfLoader),'npr-skeleton-utils':data(skeletonUtils),'npr-paladin':data(paladin),'npr-medieval':data(medieval),'npr-scene':data(scene)};
const license=await read('../auralis/vendor/LICENSE');
let html=await read('./index.html');
for(const [path,type] of [['./assets/paladin-reference.webp','image/webp'],['./assets/paladin-reference.jpg','image/jpeg']])html=html.replaceAll(path,await asset(path,type));
html=html.replace('<link rel="stylesheet" href="./style.css">',`<style>${css}</style>`)
 .replace(/^[ \t]*<link rel="stylesheet" href="\.\/variants\.css">[ \t]*(?:\r?\n)?/m,'')
 .replace(/<script type="importmap">[\s\S]*?<\/script>/,`<script type="importmap">${JSON.stringify({imports})}</script>`)
 .replace('<script type="module" src="./app.mjs"></script>',`<script type="module">${app}</script>`)
 .replace('</head>',`<script type="application/octet-stream" id="paladin-asset">${compressedPaladin}</script>\n<!-- Embedded Three.js license:\n${license}\n-->\n</head>`);
const destination=new URL('./catalogo-npr.html',import.meta.url);
await writeFile(destination,html);
console.log(`Standalone HTML: ${fileURLToPath(destination)} (${Buffer.byteLength(html)} bytes)`);
