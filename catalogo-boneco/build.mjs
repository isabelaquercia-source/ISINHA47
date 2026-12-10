import {readFile,writeFile} from 'node:fs/promises';
const read=p=>readFile(new URL(p,import.meta.url),'utf8');
const [template,core,three,character,app,license]=await Promise.all(['index.template.html','../auralis/vendor/three.core.min.js','../auralis/vendor/three.module.min.js','character.js','app.js','../auralis/vendor/LICENSE'].map(read));
const safe=s=>JSON.stringify(s).replaceAll('<','\\u003c');
const bundle=`const coreURL=URL.createObjectURL(new Blob([${safe(core)}],{type:'text/javascript'}));\nconst threeSource=${safe(three)}.replaceAll('./three.core.min.js',coreURL);\nconst threeURL=URL.createObjectURL(new Blob([threeSource],{type:'text/javascript'}));\nconst T=await import(threeURL);\n${character}\n${app}`;
// Function replacers preserve literal $&, $' and $` inside Three's shader code.
await writeFile(new URL('index.html',import.meta.url),template.replace('<!-- THREE_LICENSE -->',()=>`<!-- Three.js MIT License\n${license}-->`).replace('/* BUNDLED_APP */',()=>bundle));
console.log('Catálogo autocontido gerado: catalogo-boneco/index.html');
