// Dependency-free regression smoke. Node 22+, Chromium (CHROME_PATH overrides).
// Opens its own headless browser/profile and server; never touches the user's browser.
import {spawn,execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdtemp,rm,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const folder=fileURLToPath(new URL('.',import.meta.url));
execFileSync(process.execPath,[join(folder,'embed-dupla.mjs'),'--check']);
let chrome;
for(const candidate of [process.env.CHROME_PATH,'C:/devin/chrome/chrome-win64/chrome.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome'].filter(Boolean)){
 try{await access(candidate);chrome=candidate;break;}catch{}
}
assert(chrome,'Set CHROME_PATH to a Chromium executable');
const html=await readFile(join(folder,'index.html'));
const server=createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/`;
const profile=await mkdtemp(join(tmpdir(),'portal-headless-'));
const child=spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:['ignore','ignore','pipe']});
let browserWs;
let stderr='';
const ready=new Promise((resolve,reject)=>{child.stderr.on('data',d=>{stderr+=d;const m=stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);if(m){browserWs=m[1];resolve();}});child.on('error',reject);child.on('exit',code=>reject(new Error(`Chromium exited: ${code}`)));});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let ws;
const errors=[],results=[];
try{
 await Promise.race([ready,delay(15000).then(()=>{throw Error('Chromium startup timed out');})]);
 const endpoint=new URL(browserWs);const targets=await fetch(`http://${endpoint.host}/json/list`).then(r=>r.json());
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
 let id=0;const pending=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown'){errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);}else if(m.method==='Log.entryAdded'&&m.params.entry.level==='error'){errors.push(m.params.entry.text);}});
 const cmd=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
 const evaluate=async expression=>{const r=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 const waitFor=async expression=>{for(let n=0;n<200;n++){if(await evaluate(expression))return;await delay(50);}throw Error('Timeout: '+expression+'; '+errors.join('; '));};
 const navigate=async url=>{
  let navigation=await cmd('Page.navigate',{url});
  if(navigation.errorText==='net::ERR_ABORTED')navigation=await cmd('Page.navigate',{url});
  assert(!navigation.errorText,`Opening ${url}: ${navigation.errorText}`);
 };
 const click=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
 const hub='document.querySelector(".dupla-frame")?.contentDocument';
 const hubClick=selector=>evaluate(`${hub}.querySelector(${JSON.stringify(selector)}).click()`);
 const hubReady=()=>waitFor(`${hub}?.querySelectorAll("#hubCards [data-game]").length===4`);
 const beyKey=(type,code,key,windowsVirtualKeyCode)=>cmd('Input.dispatchKeyEvent',{type,code,key,windowsVirtualKeyCode});
 const beyPositions='[...document.querySelectorAll(".bey-top")].map(g=>g.transform.baseVal.getItem(0).matrix.e)';
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Log.enable');
 for(const [name,width,height,mobile,dpr] of [['desktop',1440,1000,false,1],['tablet',768,1024,true,2],['phone',390,844,true,3],['small-phone',320,740,true,3],['landscape',844,390,true,2]]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile});
  await navigate(url);
  await waitFor('document.querySelectorAll(".world-open").length===16').catch(async error=>{
   throw Error(`${name}: ${error.message}; ${await evaluate('JSON.stringify({url:location.href,games:[...document.querySelectorAll(".world-open")].map(b=>b.dataset.game),state:document.readyState})')}`);
  });
  await waitFor('[...document.querySelectorAll("[data-art]")].every(i=>i.complete&&i.naturalWidth>0)');
  assert.equal(await evaluate('document.documentElement.lang'),'pt-BR');
  await click('#skipIntro');
  await delay(500);
  assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'),`${name}: horizontal overflow`);
  assert((await evaluate('document.getElementById("welcomeTitle").innerText')).replace(/\s+/g,' ').includes('brincar entre'),`${name}: headline word spacing`);
  assert(await evaluate('!document.getElementById("surpriseStar")&&!document.getElementById("mochiSurprise")'),'No separate surprise trigger or old boxed scene');
  await click('[data-filter="multiplayer"]');
  assert(await evaluate('!document.getElementById("multiplayerNote").hidden'));
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".world-open")].map(b=>b.dataset.game)'),['dupla']);
  await click('[data-filter="all"]');
  const ids=await evaluate('[...document.querySelectorAll("[data-game]")].map(b=>b.dataset.game)');
  for(const game of ids){
   await click(`[data-game="${game}"]`);
   assert(await evaluate('document.querySelector("#screen-play").classList.contains("is-active")'),`${name}: ${game} open`);
   assert(await evaluate('document.querySelector("#gBody").children.length>0'),`${name}: ${game} mounted`);
   await delay(100);
   assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'),`${name}: ${game} horizontal overflow`);
   if(['runner','platform','pong','brick','flappy','snake'].includes(game)){
    assert(await evaluate('(()=>{const c=document.querySelector(".arcade-stage canvas");return c.width>=c.getBoundingClientRect().width*devicePixelRatio-6;})()'),`${name}: ${game} backing canvas is sharp at display density`);
   }
   if(game==='merge')assert(await evaluate('document.querySelectorAll(".tile.has .cast-art").length===2'),'Merge uses illustrated characters');
   if(game==='clicker'){assert(await evaluate('!!document.querySelector(".pet svg #pk1")&&!document.querySelector(".pet img")'),'Original pet artwork');await click('.pet');await click('.feed-btn');assert.equal(await evaluate('document.getElementById("gScore").textContent'),'9');}
   if(game==='memory'){assert((await evaluate('document.querySelector(".mem-card").getAttribute("aria-label")')).includes('virada para baixo'));assert.equal(await evaluate('document.querySelectorAll(".mem-illustration svg").length'),12,'Vector memory artwork');}
   if(game==='drawing'){
    const blank=await evaluate('document.querySelector(".studio-stage canvas").toDataURL()');
    await evaluate('document.querySelector(".studio-stage canvas").scrollIntoView({block:"center"})');await delay(100);
    const p=await evaluate('(()=>{const r=document.querySelector(".studio-stage canvas").getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()');
    // Draw immediately with the default brush, without first focusing any tools.
    await cmd('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});
    await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',...p,button:'left',clickCount:1});
    const firstStroke=await evaluate('document.querySelector(".studio-stage canvas").toDataURL()');
    assert(firstStroke!==blank,'Default brush draws the first stroke');
    await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'z',code:'KeyZ',windowsVirtualKeyCode:90,modifiers:2});
    await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'z',code:'KeyZ',windowsVirtualKeyCode:90,modifiers:2});
    assert((await evaluate('document.querySelector(".studio-stage canvas").toDataURL()'))===blank,'Ctrl+Z undoes the first default brush stroke');
    await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'Z',code:'KeyZ',windowsVirtualKeyCode:90,modifiers:10});
    await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'Z',code:'KeyZ',windowsVirtualKeyCode:90,modifiers:10});
    assert((await evaluate('document.querySelector(".studio-stage canvas").toDataURL()'))===firstStroke,'Ctrl+Shift+Z redoes the first default brush stroke');
    await click('[data-tool=undo]');await click('[data-brush=star]');
    await cmd('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});
    await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',...p,button:'left',clickCount:1});
    const stamped=await evaluate('document.querySelector(".studio-stage canvas").toDataURL()');
    assert(blank!==stamped,'Stamp draws on paper');
    await click('[data-tool=undo]');assert((await evaluate('document.querySelector(".studio-stage canvas").toDataURL()'))===blank,'Undo restores image');
    await click('[data-brush=eraser]');
    await cmd('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});
    await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',...p,button:'left',clickCount:1});
    assert(await evaluate('!document.querySelector("[data-tool=redo]").disabled'),'Erasing blank paper must preserve redo');
    await click('[data-tool=redo]');assert((await evaluate('document.querySelector(".studio-stage canvas").toDataURL()'))===stamped,'Redo restores image');
    const ink=await evaluate('[...document.querySelector(".studio-stage canvas").getContext("2d").getImageData(400,350,1,1).data]');
    await click('[data-paper=sky]');
    assert.deepEqual(await evaluate('[...document.querySelector(".studio-stage canvas").getContext("2d").getImageData(400,350,1,1).data]'),ink,'Paper change keeps drawing');
    await click('[data-tool=undo]');
    const q=await evaluate('(()=>{const r=document.querySelector(".studio-stage canvas").getBoundingClientRect();return {x:r.left+r.width*.1,y:r.top+r.height*.1};})()');
    await cmd('Input.dispatchMouseEvent',{type:'mousePressed',...q,button:'left',clickCount:1});
    await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',...q,button:'left',clickCount:1});
    assert(await evaluate('!document.querySelector("[data-tool=redo]").disabled'),'Erasing an empty area of existing artwork must preserve redo');
    assert((await evaluate('document.querySelector(".studio-stage canvas").toDataURL()'))===stamped,'No-op eraser keeps artwork');
    await click('[data-tool=redo]');assert(await evaluate('document.querySelector("[data-paper=sky]").getAttribute("aria-pressed")==="true"'),'Redo restores paper after a no-op eraser');
   }
   if(game==='cake'){
    await click('[data-cake-tool="1"]');
    assert.equal(await evaluate('document.querySelector("#cake-top").getAttribute("stop-color")'),'#ffd9e7');
    await click('.cake-next');assert(await evaluate('document.querySelector(".cake-next").disabled'));
    await click('.cake-place');await click('.cake-place');
    assert.match(await evaluate('document.querySelector(".cake-feedback").textContent'),/já foi decorado/);
    const p=await evaluate('(()=>{const r=document.querySelector(".cake-stage svg").getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),dx:Math.round(Math.max(18,r.width*.09))};})()');
    if(mobile){
     await cmd('Emulation.setTouchEmulationEnabled',{enabled:true});
     await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y}]});
     await cmd('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.x+p.dx,y:p.y}]});
     await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await cmd('Emulation.setTouchEmulationEnabled',{enabled:false});
    }else{
     await cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',buttons:1,clickCount:1});
     await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:p.x+p.dx,y:p.y,button:'left',buttons:1});
     await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x+p.dx,y:p.y,button:'left',clickCount:1});
    }
    await click('.cake-place');
    assert.match(await evaluate('document.querySelector(".cake-feedback").textContent'),/^2 de 12/,`${name}: drag changes the cream slot`);
    for(let i=2;i<12;i++){
     await click('[data-turn="1"]');await click(`[data-cake-tool="${Math.floor(i/2)%3}"]`);await click('.cake-place');
    }
    assert.match(await evaluate('document.querySelector(".cake-feedback").textContent'),/^12 de 12/);
    await click('.cake-next');assert(await evaluate('document.querySelector(".cake-next").disabled'));
    for(let i=0;i<6;i++){
     await click(`[data-cake-tool="${i%3}"]`);await click('.cake-place');
     if(i<5)await click('[data-turn="-1"]');
    }
    assert.match(await evaluate('document.querySelector(".cake-feedback").textContent'),/^6 de 6/);
    assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'),`${name}: no overflow during decoration`);
    if(process.env.CAKE_SCREENSHOT_DIR&&['desktop','phone'].includes(name)){
     await evaluate('window.scrollTo(0,0)');
     const {data}=await cmd('Page.captureScreenshot',{format:'png'});
     await writeFile(join(process.env.CAKE_SCREENSHOT_DIR,`confeitaria-lunar-${name}.png`),Buffer.from(data,'base64'));
    }
    await click('.cake-next');
    assert.equal(await evaluate('document.querySelector(".cake-result strong").textContent'),'100 de 100 pontos');
    assert.equal(await evaluate('document.getElementById("gBest").textContent'),'100');
    assert.equal(await evaluate('document.activeElement.textContent'),'Bolo servido!');
    await click('.cake-retry');
    assert.equal(await evaluate('document.querySelector(".cake-decor").children.length'),0);
    assert.equal(await evaluate('document.getElementById("gScore").textContent'),'0');
    assert.equal(await evaluate('document.getElementById("gBest").textContent'),'100');
   }
   if(game==='dupla'){
    assert(await evaluate('document.querySelector(".hud").hidden'),'Multiplayer shows its own scoreboard');
    await hubReady();
    assert.deepEqual(await evaluate(`[...${hub}.querySelectorAll("#hubCards [data-game]")].map(b=>b.dataset.game)`),['garden','platformer','cafe','beyblade']);
    assert(await evaluate(`${hub}.defaultView.getComputedStyle(${hub}.querySelector("#hubCards")).display==="grid"`),'Bundled hub CSS loaded');
    if(process.env.BEYBLADE_SCREENSHOT_DIR&&name==='desktop'){
     const {data}=await cmd('Page.captureScreenshot',{format:'png'});
     await writeFile(join(process.env.BEYBLADE_SCREENSHOT_DIR,'aventura-da-dupla-desktop.png'),Buffer.from(data,'base64'));
    }
    for(const [mode,title] of [['garden','Jardim dos Segredos'],['platformer','Ilha das Estrelas'],['cafe','Cafeteria Maluca']]){
     await hubClick(`[data-game="${mode}"]`);
     assert.equal(await evaluate(`${hub}.querySelector("#modeTitle").textContent`),title);
     assert(await evaluate(`${hub}.querySelector("#hubOverlay").classList.contains("hidden")`));
     await hubClick('#btnHub');
    }
    if(!mobile){
     await evaluate(`${hub}.querySelector('[data-game="garden"]').focus()`);
     await beyKey('keyDown','Tab','Tab',9);
     await beyKey('keyUp','Tab','Tab',9);
     assert.equal(await evaluate(`${hub}.activeElement.dataset.game`),'platformer');
     await beyKey('keyDown','Space',' ',32);
     await beyKey('keyUp','Space',' ',32);
     await waitFor(`${hub}.querySelector("#modeTitle").textContent==="Ilha das Estrelas"`);
     assert.equal(await evaluate(`${hub}.querySelector("#muteIcon").textContent`),'🔇','Hub inherits portal mute');
     await evaluate(`${hub}.querySelector("#btnMute").focus()`);
     await hubClick('#btnMute');
     await waitFor('document.getElementById("soundBtn").getAttribute("aria-pressed")==="true"');
     assert.notEqual(await evaluate(`${hub}.activeElement.id`),'btnMute','The sound button releases gameplay focus');
     await beyKey('keyDown','Space',' ',32);
     await beyKey('keyUp','Space',' ',32);
     await beyKey('keyDown','Enter','Enter',13);
     await beyKey('keyUp','Enter','Enter',13);
     assert.equal(await evaluate(`${hub}.querySelector("#muteIcon").textContent`),'🔊','Gameplay keys do not toggle sound');
     await hubClick('#btnHub');
     await evaluate(`${hub}.querySelector('[data-game="garden"]').focus()`);
     await beyKey('keyDown','ArrowRight','ArrowRight',39);
     await waitFor(`${hub}.querySelector("#hubCards .focused").dataset.game==="platformer"`);
     await beyKey('keyUp','ArrowRight','ArrowRight',39);
     assert.equal(await evaluate(`${hub}.activeElement.dataset.game`),'platformer','Arrow navigation moves DOM focus with the highlight');
     await beyKey('keyDown','Space',' ',32);
     await beyKey('keyUp','Space',' ',32);
     await waitFor(`${hub}.querySelector("#modeTitle").textContent==="Ilha das Estrelas"`);
     await hubClick('#btnHub');
    }
    await hubClick('[data-game="beyblade"]');
    await waitFor('!!document.querySelector(".bey-start")');
    await click('.bey-start');
    if(!mobile){
     await beyKey('keyDown','KeyD','d',68);
     await beyKey('keyDown','ArrowLeft','ArrowLeft',37);
     await waitFor('Number(document.querySelector(".bey-spark").getAttribute("opacity"))>0');
     await beyKey('keyUp','KeyD','d',68);
     await beyKey('keyUp','ArrowLeft','ArrowLeft',37);
     assert(await evaluate('[...document.querySelectorAll(".bey-player progress")].every(p=>p.value<97)'),'Collision costs spin on both tops');
    }
    if(name==='tablet'){
     const touchPoints=await evaluate('["KeyD","ArrowLeft"].map((code,id)=>{const r=document.querySelector(`[data-code="${code}"]`).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,id};})');
     await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
     await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
     await waitFor('document.querySelectorAll(".bey-pad .is-held").length===2');
     await waitFor('Number(document.querySelector(".bey-spark").getAttribute("opacity"))>0');
     await cmd('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
     await waitFor('document.querySelectorAll(".bey-pad .is-held").length===0');
     await cmd('Emulation.setTouchEmulationEnabled',{enabled:false});
    }
    if(process.env.BEYBLADE_SCREENSHOT_DIR&&['desktop','phone'].includes(name)){
     const {data}=await cmd('Page.captureScreenshot',{format:'png'});
     await writeFile(join(process.env.BEYBLADE_SCREENSHOT_DIR,`beyblade-${name}.png`),Buffer.from(data,'base64'));
    }
    if(!mobile){
     for(const result of ['rodada','partida']){
      await beyKey('keyDown','KeyA','a',65);
      await waitFor('!document.querySelector(".bey-start").hidden');
      await beyKey('keyUp','KeyA','a',65);
      assert.equal(await evaluate('document.querySelector(".bey-status").textContent'),`Pião azul venceu a ${result}!`);
      await click('.bey-start');
     }
     assert.deepEqual(await evaluate('[...document.querySelectorAll(".bey-wins")].map(n=>n.textContent)'),['0 vitórias','0 vitórias'],'Rematch resets both players’ wins');
    }
    await click('#backBtn');
    await hubReady();
    if(!mobile){
     assert.equal(await evaluate(`${hub}.querySelector("#muteIcon").textContent`),'🔊','Sound preference survives returning from Beyblade');
     await hubClick('#btnMute');
     await waitFor('document.getElementById("soundBtn").getAttribute("aria-pressed")==="false"');
    }
   }else assert(await evaluate('!document.querySelector(".hud").hidden'));
   if(game==='constellation'){for(let n=1;n<=6;n++)await click(`.connect-star:nth-of-type(${n})`);assert.equal(await evaluate('document.getElementById("gScore").textContent'),'100');}
   if(game==='trivia')await click('.opt');
   if(game==='reaction'){
    await evaluate('document.querySelector(".react-zone").focus()');
    await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',text:'\r',windowsVirtualKeyCode:13});
    await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',text:'\r',windowsVirtualKeyCode:13,autoRepeat:true});
    await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    assert.equal(await evaluate('document.getElementById("rmsg").textContent'),'Espere a luz verde…');
   }
   if(game==='word'){
    await click('.letter');await evaluate('document.querySelector(".slot").focus()');
    await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',text:'\r',windowsVirtualKeyCode:13});
    await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    assert.equal(await evaluate('document.querySelectorAll(".letter.used").length'),0,'Keyboard undo');
    await evaluate(`(()=>{const answers={'Ela aparece no céu da noite.':'LUA','Ele ilumina o nosso dia.':'SOL','É o planeta onde moramos.':'TERRA','Um veículo que viaja pelo espaço.':'NAVE','Nosso amiguinho roxo e fofinho.':'MOCHI','Um pontinho brilhante no céu.':'ESTRELA','Saturno tem vários ao seu redor.':'ANEL','O planeta vermelho.':'MARTE'};const word=answers[document.querySelector('.q-text').textContent];for(const ch of word){[...document.querySelectorAll('.letter:not(.used)')].find(b=>b.dataset.ch===ch).click();}const score=document.getElementById('gScore').textContent;document.querySelector('.slot:last-child').click();[...document.querySelectorAll('.letter')].forEach(b=>b.click());if(document.getElementById('gScore').textContent!==score)throw Error('Word awarded twice');})()`);
    assert.equal(await evaluate('document.getElementById("gScore").textContent'),'120');
    await delay(850);
    assert.equal(await evaluate('document.querySelector(".q-num").textContent'),'Palavra 2 de 8','Solved feedback must advance only once');
   }
   await click('#backBtn');
   assert.equal(await evaluate('document.querySelectorAll(".world-open").length'),16);
   if(game===ids[0]){
    assert(await evaluate('!document.getElementById("moonVisit").hidden&&document.getElementById("app").inert'),'Returning from the first game starts the moon visit');
    assert.equal(await evaluate('document.querySelectorAll("#moonVisit button,#moonVisit h2,#moonVisit p").length'),0,'Visit has no buttons or visible copy');
    await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await waitFor('document.getElementById("moonVisit").hidden&&!document.getElementById("app").inert');
    assert.equal(await evaluate('document.activeElement.dataset.game'),game,'Visit dismissal restores focus');
   }else assert(await evaluate('document.getElementById("moonVisit").hidden'),'Cooldown prevents repeated interruptions');
  }
  // Replaying from the footer must return a visible keyboard focus to the hero.
  await evaluate('window.scrollTo(0,document.body.scrollHeight)');await click('#replayIntro');await click('#skipIntro');
  assert.equal(await evaluate('scrollY'),0);assert.equal(await evaluate('document.activeElement.id'),'exploreBtn');
  assert.equal(await evaluate('!!document.getElementById("heroPlay")'),false,'Mochi play CTA removed');
  assert.equal(errors.length,0,errors.join('\n'));
  results.push({viewport:name,width,height,dpr,games:ids.length,consoleErrors:errors.length});
 }
 // Confirm the delivered file works without a server, including embedded artwork.
 await navigate(pathToFileURL(join(folder,'index.html')).href);
 await waitFor('document.querySelectorAll(".world-open").length===16');
 await waitFor('[...document.querySelectorAll("[data-art]")].every(i=>i.complete&&i.naturalWidth>0)');await click('#skipIntro');
 await click('[data-game="cake"]');await click('.cake-next');await click('.cake-place');
 assert.match(await evaluate('document.querySelector(".cake-feedback").textContent'),/^1 de 12/,'Cake decoration runs from the standalone file');
 await click('#backBtn');await click('#moonVisit');
 await click('[data-filter="multiplayer"]');await click('[data-game="dupla"]');
 await hubReady();
 assert(await evaluate(`${hub}.defaultView.getComputedStyle(${hub}.querySelector("#hubCards")).display==="grid"`),'Offline hub styling loads');
 await waitFor(`${hub}.querySelector("#gp1Text").textContent==="J1: WASD + E"`);
 await evaluate('document.querySelector(".dupla-frame").contentWindow.focus()');
 await beyKey('keyDown','ArrowLeft','ArrowLeft',37);
 await waitFor(`${hub}.querySelector("#hubCards .focused").dataset.game==="beyblade"`);
 await beyKey('keyUp','ArrowLeft','ArrowLeft',37);
 await delay(300);
 await beyKey('keyDown','KeyE','e',69);
 await waitFor('!!document.querySelector(".bey-start")');
 await beyKey('keyUp','KeyE','e',69);
 const restingTops=await evaluate(beyPositions);
 await click('.bey-start');
 await waitFor(`JSON.stringify(${beyPositions})!==${JSON.stringify(JSON.stringify(restingTops))}`);
 assert.equal(errors.length,0,errors.join('\n'));
 // No remotely hosted assets; all functionality is embedded.
 assert(!/\b(?:src|href)=["']https?:/i.test(html.toString()),'Unexpected external asset');
 console.log(JSON.stringify({passed:true,browser:await cmd('Browser.getVersion'),viewports:results,fileProtocol:true,hubGames:4,beyblade:{keyboardMatch:true,multitouchCollision:true,standaloneLaunch:true},externalAssets:0,consoleErrors:errors.length},null,2));
}finally{
 ws?.close();child.kill();await new Promise(r=>server.close(r));await delay(300);
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});
}
