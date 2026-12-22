import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const allowed=new Set(['index.html','styles.css','app.js','core.js','data.js']);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8'};
const port=Number(process.env.PORT||5173);
http.createServer(async(req,res)=>{let filename;try{filename=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html';}catch{res.writeHead(400).end();return;}if(!allowed.has(filename)){res.writeHead(404).end('Not found');return;}try{const content=await readFile(path.join(root,filename));res.writeHead(200,{'Content-Type':types[path.extname(filename)],'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-cache'});res.end(content);}catch{res.writeHead(500).end('Could not load app');}}).listen(port,'0.0.0.0',()=>console.log(`Órbita ready on http://0.0.0.0:${port}`));
