// Dependency-free browser smoke. Requires Node 22+ and Chrome (CHROME_PATH overrides).
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {access, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const candidates=[
 process.env.CHROME_PATH,
 'C:/devin/chrome/chrome-win64/chrome.exe',
 'C:/Program Files/Google/Chrome/Application/chrome.exe',
 '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 '/usr/bin/chromium',
 '/usr/bin/google-chrome'
].filter(Boolean);
let chrome;
for(const candidate of candidates){
 try{await access(candidate);chrome=candidate;break;}catch{}
}
assert(chrome,'Set CHROME_PATH to a Chrome or Chromium executable');

const file=new URL('index.html',import.meta.url);
const html=await readFile(file);
const server=createServer((req,res)=>{
 if(req.url!=='/'){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/';
const profile=await mkdtemp(join(tmpdir(),'mundo-em-pecas-'));
const child=spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const errors=[];
const screenshots=process.env.PUZZLE_SCREENSHOTS;
let ws;

try{
 const browser=await new Promise((resolve,reject)=>{
  const deadline=setTimeout(()=>reject(Error('Chrome startup timed out')),15000);
  let stderr='';
  child.stderr.on('data',chunk=>{
   stderr+=chunk;
   const match=stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
   if(match){clearTimeout(deadline);resolve(new URL(match[1]));}
  });
  child.once('error',error=>{clearTimeout(deadline);reject(error);});
  child.once('exit',code=>{clearTimeout(deadline);reject(Error('Chrome exited: '+code));});
 });
 const targets=await fetch('http://'+browser.host+'/json/list').then(response=>response.json());
 ws=new WebSocket(targets.find(target=>target.type==='page').webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{
  ws.addEventListener('open',resolve,{once:true});
  ws.addEventListener('error',reject,{once:true});
 });
 let id=0;
 let onDialog;
 const pending=new Map();
 ws.addEventListener('message',event=>{
  const message=JSON.parse(event.data);
  const {params}=message;
  if(message.id){
   const handler=pending.get(message.id);
   pending.delete(message.id);
   if(message.error)handler.reject(Error(message.error.message));
   else handler.resolve(message.result);
  }else if(message.method==='Runtime.exceptionThrown'){
   errors.push(params.exceptionDetails.exception?.description||params.exceptionDetails.text);
  }else if(message.method==='Runtime.consoleAPICalled'&&params.type==='error'){
   errors.push(params.args.map(arg=>arg.value??arg.description).join(' '));
  }else if(message.method==='Log.entryAdded'&&params.entry.level==='error'){
   errors.push(params.entry.text);
  }else if(message.method==='Page.javascriptDialogOpening'){
   onDialog?.(params);
  }
 });
 const cmd=(method,params={})=>new Promise((resolve,reject)=>{
  const next=++id;
  pending.set(next,{resolve,reject});
  ws.send(JSON.stringify({id:next,method,params}));
 });
 const evalPage=async expression=>{
  const value=await cmd('Runtime.evaluate',{expression,returnByValue:true,userGesture:true});
  if(value.exceptionDetails)throw Error(value.exceptionDetails.exception?.description||value.exceptionDetails.text);
  return value.result.value;
 };
 const waitFor=async expression=>{
  for(let i=0;i<100;i++){
   if(await evalPage(expression))return;
   await delay(50);
  }
  throw Error('Timeout: '+expression);
 };
 const click=selector=>evalPage('document.querySelector('+JSON.stringify(selector)+').click()');
 const confirmClick=async(selector,accept)=>{
  let message;
  let response;
  onDialog=params=>{
   message=params;
   response=cmd('Page.handleJavaScriptDialog',{accept});
  };
  try{await click(selector);await response;}
  finally{onDialog=null;}
  assert.equal(message?.type,'confirm');
  assert.match(message.message,/progresso.*perdido/);
 };
 const escape=async()=>{
  for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 };
 const visibleVictory=()=>evalPage('!document.querySelector("#victory").hidden');
 const screenshot=async name=>{
  if(!screenshots)return;
  const {data}=await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  await writeFile(join(screenshots,name+'.png'),Buffer.from(data,'base64'));
 };
 const load=async page=>{
  const {errorText}=await cmd('Page.navigate',{url:page});
  assert(!errorText,'Could not load '+page+': '+errorText);
  await waitFor('document.readyState==="complete"&&document.querySelectorAll(".card").length===12');
 };
 const center=async selector=>evalPage('(()=>{const r=document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};})()');
 const drag=async (piece,slot,touch=false,offset=0,grip=0)=>{
  const source='[data-piece="'+piece+'"]', destination='[data-slot="'+slot+'"]';
  const initial=[(await center(source)).y,(await center(destination)).y].sort((a,b)=>a-b);
  const height=await evalPage('innerHeight');
  if(initial[1]>height-25||initial[0]<25){
   await evalPage('window.scrollBy(0,'+(Math.round((initial[0]+initial[1]-height)/2))+')');
  }
  const from=await center(source);
  const to=await center(destination);
  from.x+=grip;
  to.x+=offset;
  assert.equal(await evalPage('document.elementFromPoint('+from.x+','+from.y+')?.closest(".piece")?.dataset.piece'),String(piece),'Pointer can reach the piece');
  assert(from.y>=0&&to.y>=0&&from.y<(await evalPage('innerHeight'))&&to.y<(await evalPage('innerHeight')),'Drag endpoints visible');
  const mid={x:Math.round((from.x+to.x)/2),y:Math.round((from.y+to.y)/2)};
  if(touch){
   await evalPage('window.lastTouchMove=null;document.onpointermove=event=>{if(event.pointerType==="touch")window.lastTouchMove=event.clientX+","+event.clientY}');
   for(const [type,touchPoints] of [['touchStart',[from]],['touchMove',[mid]],['touchMove',[to]]])await cmd('Input.dispatchTouchEvent',{type,touchPoints});
   await waitFor('window.lastTouchMove==='+JSON.stringify(to.x+','+to.y));
   const preview=await evalPage('document.querySelector(".slot.drop-target")?.dataset.slot');
   await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert.equal(await evalPage('document.querySelector(".slot.drop-target")'),null,'Drop preview clears on release');
   return preview;
  }else{
   for(const [type,point,buttons] of [['mousePressed',from,1],['mouseMoved',mid,1],['mouseMoved',to,1],['mouseReleased',to,0]]){
    await cmd('Input.dispatchMouseEvent',{type,...point,button:'left',buttons,clickCount:type==='mouseMoved'?0:1});
   }
  }
 };
 const solve=()=>evalPage('(()=>{for(const piece of [...document.querySelectorAll(".piece")]){piece.click();document.querySelector("[data-slot=\\""+piece.dataset.piece+"\\"]").click();}})()');
 await Promise.all([cmd('Page.enable'),cmd('Runtime.enable'),cmd('Log.enable')]);
 await cmd('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 await waitFor('location.href==="about:blank"&&document.readyState==="complete"');
 await load(url);
 assert.equal(await evalPage('document.documentElement.lang'),'pt-BR');
 const hubLink='a[href="../index.html"]';
 assert.equal(await evalPage('document.querySelector('+JSON.stringify(hubLink)+').textContent'),'← Voltar à Central');
 await evalPage('window.playedTones=[];const savedStart=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...args){window.playedTones.push(this.frequency.value);return savedStart.apply(this,args);};window.buzzes=[];navigator.vibrate=value=>window.buzzes.push(value)');
 const names=['Ela','Bichinho','Sereia','Viajando','Emilly Vick','Corinthians','Cachorrinho pompom','Chocolate','Ovelhinha','Espaço','Unicórnio','Doces'];
 assert.deepEqual(await evalPage('[...document.querySelectorAll(".card-label")].map(card=>card.textContent)'),names);
 const scenes=[];
 for(const [i,name] of names.entries()){
  await click('[data-theme="'+i+'"]');
  assert.equal(await evalPage('document.querySelector("#themeName").textContent'),name);
  assert.equal(await evalPage('document.querySelectorAll(".piece").length'),9);
  assert.equal(await evalPage('document.querySelectorAll(".slot").length'),9);
  assert.equal(await evalPage('document.querySelector(".card[aria-pressed=true] svg").innerHTML===document.querySelector("#preview svg").innerHTML'),true);
  scenes.push(await evalPage('document.querySelector("#preview svg").innerHTML'));
 }
 assert.equal(new Set(scenes).size,names.length);
 await click('[data-theme="0"]');
 await click('#hint');
 assert.equal(await evalPage('document.querySelector("#preview").hidden'),false);
 assert(await evalPage('getComputedStyle(document.querySelector("#preview")).opacity==="1"&&getComputedStyle(board,"::before").display==="none"'));
 await click('#hint');
 assert.equal(await evalPage('document.querySelector("#preview").hidden'),true);
 await drag(0,8);
 assert.equal(await evalPage('document.querySelectorAll(".slot.filled").length'),0);
 assert.equal(await evalPage('document.querySelector("#moves").textContent'),'1');
 assert.deepEqual(await evalPage('playedTones'),[294,247]);
 await confirmClick('[data-size="4"]',false);
 await confirmClick('[data-theme="1"]',false);
 assert.equal(await evalPage('document.querySelector("#themeName").textContent'),names[0]);
 assert.equal(await evalPage('document.querySelector("#moves").textContent'),'1');
 assert.equal(await evalPage('document.querySelectorAll(".piece").length'),9);
 await drag(0,0,false,9);
 assert.equal(await evalPage('document.querySelectorAll(".slot.filled").length'),1);
 assert.deepEqual(await evalPage('playedTones.slice(-2)'),[659,880]);
 await click('#mute');
 assert.equal(await evalPage('document.querySelector("#mute").getAttribute("aria-pressed")'),'true');
 await solve();
 assert(await visibleVictory());
 assert.equal(await evalPage('playedTones.length'),4,'Muted audio');
 assert.deepEqual(await evalPage('[buzzes[0],buzzes.at(-1)]'),[13,[16,35,21]]);
 await escape();
 assert(await evalPage('!document.querySelector("#victory").hidden&&["#next","#replay"].every(id=>document.querySelector(id).offsetHeight>0)'));
 assert(await evalPage('board.getBoundingClientRect().width===document.querySelector("#board>svg").getBoundingClientRect().width'));
 assert(await evalPage('document.querySelector("#board>svg").innerHTML===document.querySelector(".card[aria-pressed=true] svg").innerHTML'));
 assert.equal(await evalPage('document.querySelector("#winStars").textContent'),'★★☆');
 assert.equal(await evalPage('document.querySelector("#moves").textContent'),'10');
 assert.equal(await evalPage('document.querySelector("#meter").value'),9);
 await click('#next');
 assert.equal(await evalPage('document.querySelector("#themeName").textContent'),names[1]);
 assert.equal(await visibleVictory(),false);
 await cmd('Page.navigate',{url:'about:blank'});
 await waitFor('location.href==="about:blank"');
 await load(url);
 assert.match(await evalPage('document.querySelector("#best").textContent'),/^Melhor: .*★★☆$/);
 assert.equal(await evalPage('document.querySelector("#mute").getAttribute("aria-pressed")'),'true');
 await evalPage('document.querySelector("[data-piece=\\"0\\"]").click();document.querySelector("[data-slot=\\"0\\"]").click()');
 await confirmClick('[data-theme="1"]',true);
 assert.equal(await evalPage('document.querySelector("#moves").textContent'),'0');
 await click('[data-theme="0"]');
 await evalPage('document.querySelector("[data-piece=\\"0\\"]").click();document.querySelector("[data-slot=\\"0\\"]").click()');
 await delay(1120);
 await solve();
 assert.match(await evalPage('document.querySelector("#best").textContent'),/^Melhor: 0:01 · ★★★$/,'Stars and elapsed time come from the same run');
 await click('[data-size="4"]');
 assert.equal(await evalPage('document.querySelectorAll(".piece").length'),16);
 await solve();
 assert.equal(await evalPage('document.querySelector("#winStars").textContent'),'★★★');
 await click('#replay');
 assert.equal(await evalPage('document.querySelectorAll(".piece").length'),16);
 assert.equal(await evalPage('document.querySelector("#moves").textContent'),'0');
 await click('[data-theme="2"]');
 await click('[data-size="5"]');
 await click('#hint');
 await screenshot('desktop-5x5');
 await solve();
 await screenshot('desktop-reveal');
 await evalPage('document.querySelector("#temas").scrollIntoView()');
 await screenshot('desktop-themes');
 await click('[data-theme="11"]');
 await solve();
 assert(await evalPage('document.querySelector("#victory").classList.contains("finale")&&!document.querySelector("#finaleDetail").hidden'));
 assert.equal(await evalPage('document.querySelector("#victoryTitle").textContent'),'Grande final!');
 await click('#next');
 assert.equal(await evalPage('document.querySelector("#themeName").textContent'),names[0]);

 for(const width of [390,320]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height:740,deviceScaleFactor:1,mobile:true});
  await cmd('Emulation.setTouchEmulationEnabled',{enabled:true});
  await waitFor('innerWidth==='+width);
  await click('[data-theme="1"]');
  await click('[data-size="5"]');
  assert.equal(await evalPage('document.querySelectorAll(".piece").length'),25);
  assert(await evalPage('document.documentElement.scrollWidth<=innerWidth'),'Mobile overflow at '+width);
  if(width===390)await screenshot('mobile-390-5x5');
  const trayBounds=await evalPage('(()=>{const box=selector=>{const r=document.querySelector(selector).getBoundingClientRect();return [r.top,r.height,r.bottom]};return {viewport:innerHeight,scrollY,game:box(".game"),level:box(".level-section"),board:box(".game-left"),tray:box(".tray-section")}})()');
  assert(trayBounds.tray[2]<=trayBounds.viewport,'Entire mobile tray fits at '+width+': '+JSON.stringify(trayBounds));
  assert(await evalPage('document.querySelector(".tray-section").getBoundingClientRect().bottom<=document.querySelector(".stats").getBoundingClientRect().top'),'Mobile stats stay below the tray');
  assert(await evalPage('["#hint","#reset"].every(sel=>document.querySelector(sel).offsetHeight>=44)'),'Mobile control touch targets');
  await drag(0,0,true);
  assert.equal(await evalPage('document.querySelectorAll(".slot.filled").length'),1,'Touch drop at '+width);
  const cellWidth=await evalPage('document.querySelector(".slot").getBoundingClientRect().width');
  const pieceWidth=await evalPage(`document.querySelector('[data-piece="1"]').getBoundingClientRect().width`);
  assert.equal(await drag(1,1,true,Math.round(cellWidth*.83),Math.round(pieceWidth*.45)),'1','Preview follows the ghost center even when the finger is over a neighbor');
  assert.equal(await evalPage('document.querySelectorAll(".slot.filled").length'),2,'Off-center grip lands on the highlighted slot');
  assert.equal(await drag(2,2,true,-Math.round(width*.46)),undefined,'No preview outside the board');
  assert.equal(await evalPage('document.querySelector("#moves").textContent'),'2','Releasing outside the board does not cost a move');
  assert.equal(await drag(2,1,true),undefined,'No landing preview on a filled slot');
  assert.equal(await evalPage('document.querySelector("#moves").textContent'),'3','Releasing on a filled slot costs a move');
  assert.equal(await evalPage('document.querySelectorAll(".slot.filled").length'),2,'A filled slot rejects the dropped piece');
  for(const [selector,state] of [['[data-piece="2"]','document.querySelector(".piece.selected")?.dataset.piece==="2"'],['[data-slot="2"]','document.querySelectorAll(".slot.filled").length===3']]){
   const point=await center(selector);
   await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
   await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await waitFor(state);
  }
  await solve();
  assert(await visibleVictory());
  await escape();
  assert(await visibleVictory());
  assert(await evalPage('document.documentElement.scrollWidth<=innerWidth'),'Mobile victory overflow at '+width);
  if(width===390){
   await screenshot('mobile-390-reveal');
   await evalPage('document.querySelector("#temas").scrollIntoView()');
   await screenshot('mobile-390-themes');
  }
 }
 const narrowViewports=[[320,568],[375,667],[568,320],[667,375]];
 for(const [width,height] of narrowViewports){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
  await waitFor('innerWidth==='+width+'&&innerHeight==='+height);
  await click('[data-theme="6"]');
  await click('[data-size="5"]');
  assert(await evalPage('document.documentElement.scrollWidth<=innerWidth'),'No horizontal overflow at '+width+'x'+height);
  assert(await evalPage('[...document.querySelectorAll(".piece,#hint,#reset")].every(button=>button.getBoundingClientRect().height>=44)'),'Touch targets at '+width+'x'+height);
  if(width>height){
   assert(await evalPage('board.getBoundingClientRect().right<tray.getBoundingClientRect().left'),'Side-by-side landscape layout at '+width);
  }
 }
 await cmd('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:1,mobile:true});
 await waitFor('innerWidth===320&&innerHeight===568');
 await evalPage('window.scrollBy(0,tray.getBoundingClientRect().top-110)');
 const from=await center('[data-piece="0"]');
 assert((await center('[data-slot="0"]')).y<0,'Destination starts above the viewport');
 const beforeScroll=await evalPage('scrollY');
 await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
 await cmd('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x,y:14}]});
 await waitFor('scrollY<'+beforeScroll+'&&board.querySelector(".slot").getBoundingClientRect().top>50');
 const to=await center('[data-slot="0"]');
 await cmd('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[to]});
 await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal(await evalPage('document.querySelectorAll(".slot.filled").length'),1,'Touch drop after edge scrolling');
 assert(await evalPage('!document.querySelector(".ghost")'),'Drag ghost removed after drop');
 await load(file.href);
 assert.equal(await evalPage('document.querySelectorAll(".piece").length'),9);
 assert(!/\b(?:src|href)=["']https?:/i.test(html.toString()),'Unexpected external asset');
 assert.deepEqual(errors,[]);
 const gameErrors=errors.length;
 await click(hubLink);
 const hubFile=new URL('../hub/index.html',file).href;
 await waitFor('location.href==='+JSON.stringify(hubFile)+'&&document.title==="Central ISINHA — Hub"');
 console.log(JSON.stringify({passed:true,themes:names.length,grids:[3,4,5],mouseDrag:true,touchWidths:[390,320],narrowViewports,mobileTrayFits:true,touchEdgeScroll:true,confirmProgress:true,seamlessReveal:true,escapeKeepsControls:true,audioMute:true,finale:true,consistentRecords:true,fileProtocol:true,fileHubNavigation:true,externalAssets:0,consoleErrors:gameErrors}));
}finally{
 ws?.close();
 child.kill();
 await new Promise(resolve=>server.close(resolve));
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});
}
