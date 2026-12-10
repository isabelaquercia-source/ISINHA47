import {readFile,writeFile} from 'node:fs/promises';
const base=new URL('./',import.meta.url);
const read=p=>readFile(new URL(p,base),'utf8');
const data=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
let three=await read('vendor/three.module.min.js');
const coreURL=data(await read('vendor/three.core.min.js'));
three=three.replaceAll('./three.core.min.js',coreURL);
const threeURL=data(three),logicURL=data(await read('core.mjs'));
// A shared import map avoids duplicating Three.js in multiple data URLs.
const imports={'three':threeURL,'logic':logicURL};
const world=(await read('world.mjs')).replaceAll('./vendor/three.module.min.js','three').replaceAll('./core.mjs','logic');
imports.world=data(world);
let game=(await read('game.mjs')).replaceAll('./vendor/three.module.min.js','three').replaceAll('./core.mjs','logic').replaceAll('./world.mjs','world');
const safe=s=>s.replace(/<\/script/gi,'<\\/script');
let html=await read('index.html');html=html.replace('<link rel="stylesheet" href="./style.css">',`<style>${await read('style.css')}</style>`);
html=html.replace('<script type="module" src="./game.mjs"></script>',`<script type="importmap">${safe(JSON.stringify({imports}))}</script><script type="module">${safe(game)}</script>`);
html=html.replace('</body>',`<!-- Three.js MIT license\n${await read('vendor/LICENSE')}\n-->\n</body>`);
const output=new URL('Guardiã-do-Dragão.html',base);await writeFile(output,html);console.log('Versão portátil criada:',output.pathname,`(${Math.round(Buffer.byteLength(html)/1024)} KB)`);
