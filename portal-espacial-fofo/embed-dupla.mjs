import {readFile,writeFile} from 'node:fs/promises';

const file=name=>new URL(name,import.meta.url);
const read=name=>readFile(file(name),'utf8');
const [portal,hub,css]=await Promise.all(['index.html','aventura-da-dupla.html','aventura-da-dupla-assets.css'].map(read));
const sheet='<link rel="stylesheet" href="aventura-da-dupla-assets.css">';
const marker=/(<script id="duplaSource" type="application\/octet-stream">)[\s\S]*?(<\/script>)/;
if(!hub.includes(sheet)||!marker.test(portal))throw Error('Marcador de inclusão do hub não encontrado.');
const source=hub.replace(sheet,()=>'<style>\n'+css+'</style>').replaceAll('\r\n','\n');
const payload=Buffer.from(source).toString('base64').match(/.{1,120}/g).join('\n');
const eol=portal.includes('\r\n')?'\r\n':'\n';
const combined=portal.replace(marker,(_all,start,end)=>start+eol+payload.replaceAll('\n',eol)+eol+end);
if(process.argv.includes('--check')){
 if(portal!==combined)throw Error('Hub desatualizado: execute node portal-espacial-fofo/embed-dupla.mjs');
 console.log('Hub incorporado está atualizado.');
}else if(combined!==portal){
 await writeFile(file('index.html'),combined);
}
