import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT || 3040);
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
const publicFiles = new Set(['index.html','styles.css','app.mjs','core.mjs','reference-data.mjs','data.json','guia-original.txt','icon.svg','icon-192.png','icon-512.png','manifest.webmanifest']);
http.createServer(async (req,res) => {
  try {
    if (!['GET','HEAD'].includes(req.method)) {res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const name = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (!publicFiles.has(name)&&!/^assets\/references\/[0-9]+-(character|scene)\.webp$/.test(name)) {res.writeHead(404);res.end('Não encontrado');return;}
    const file = path.join(root,name);
    const info = await stat(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream','Content-Length':info.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'"});
    res.end(req.method === 'HEAD' ? undefined : await readFile(file));
  } catch {res.writeHead(404);res.end('Não encontrado');}
}).listen(port,'0.0.0.0',() => console.log(`Playbook em http://localhost:${port}`));
