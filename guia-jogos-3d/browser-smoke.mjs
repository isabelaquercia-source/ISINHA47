// Optional dependency-free browser smoke test against an existing Chrome CDP endpoint.
// Start `npm start` first, then run `npm run test:browser`.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const base=process.env.APP_URL||'http://localhost:3040';
const cdp=process.env.CDP_URL||'http://localhost:29229';
const info=await (await fetch(cdp+'/json/version')).json();
const ws=new WebSocket(info.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
const pending=new Map();let sequence=0;
ws.onmessage=({data})=>{const message=JSON.parse(data);if(message.id){const p=pending.get(message.id);if(!p)return;pending.delete(message.id);message.error?p.reject(new Error(message.error.message)):p.resolve(message.result);}};
function send(method,params={},sessionId){return new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});}
const {browserContextId}=await send('Target.createBrowserContext');
let session;
const errors=[];
try{
  const {targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId});
  ({sessionId:session}=await send('Target.attachToTarget',{targetId,flatten:true}));
  const oldMessage=ws.onmessage;
  ws.onmessage=event=>{const m=JSON.parse(event.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);oldMessage(event);};
  const call=(method,params={})=>send(method,params,session);
  async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
  async function waitFor(expression){for(let i=0;i<80;i++){if(await evaluate(expression))return;await new Promise(resolve=>setTimeout(resolve,50));}throw new Error('Timed out: '+expression);}
  async function go(n){await evaluate(`location.hash='#${n}'`);await waitFor(`document.querySelector('nav a[aria-current]')?.getAttribute('href')==='#${n}'`);}
  const click=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const input=(selector,value)=>evaluate(`(()=>{const t=document.querySelector(${JSON.stringify(selector)});t.value=${JSON.stringify(value)};t.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  const change=(selector,value)=>evaluate(`(()=>{const t=document.querySelector(${JSON.stringify(selector)});t.value=${JSON.stringify(value)};t.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await call('Runtime.enable');await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await send('Browser.grantPermissions',{origin:base,permissions:['clipboardReadWrite','clipboardSanitizedWrite'],browserContextId});
  await call('Page.navigate',{url:base});await waitFor('document.querySelectorAll("nav a").length===9');
  await call('Page.bringToFront');
  for(let n=1;n<=9;n++){await go(n);assert.ok(await evaluate('document.querySelector("h1").textContent.length>5'));}
  console.log('PASS: all nine chapters render');
  await click('.skip');assert.equal(await evaluate('location.hash'),'#9');assert.equal(await evaluate('document.activeElement.id'),'content');
  await go(1);await input('[data-filter="environments"]','Playground');
  assert.equal(await evaluate('document.querySelectorAll("main tbody tr").length'),1);
  await input('[data-filter="environments"]','');
  await click('[data-index="0"]');await click('[data-index="1"]');await click('[data-open-compare]');
  assert.equal(await evaluate('document.querySelectorAll(".comparison-table thead th").length'),3);
  assert.ok(await evaluate('document.querySelector(".comparison-table").textContent.includes("Limite crítico")'));
  await click('#close-modal');await click('[data-clear-compare]');
  console.log('PASS: environment filtering and side-by-side comparison');
  await go(5);assert.equal(await evaluate('document.querySelectorAll(".style-card").length'),8);
  await input('[data-filter="styles"]','tunic');assert.equal(await evaluate('document.querySelectorAll("main tbody tr").length'),1,await evaluate('document.querySelector("tbody").outerHTML'));
  await input('[data-filter="styles"]','');
  for(const n of [0,1,2,3])await click(`[data-index="${n}"]`);
  assert.equal(await evaluate('document.querySelectorAll("[data-compare]:checked").length'),3);
  await click('[data-tab="engines"]');assert.equal(await evaluate('document.querySelectorAll("main tbody tr").length'),7);
  await change('[data-category="engines"]','Não');assert.equal(await evaluate('document.querySelectorAll("main tbody tr").length'),3);
  await click('[data-tab="pillars"]');assert.equal(await evaluate('document.querySelectorAll("main tbody tr").length'),7);
  await input('[data-filter="pillars"]','silhueta');assert.equal(await evaluate('document.querySelectorAll("main tbody tr").length'),1);
  console.log('PASS: eight styles, engine filtering, seven pillars, three-item limit');
  for(const [page,kind,count] of [[6,'assets',6],[9,'meta',5]]){
    await go(page);
    for(let i=0;i<count;i++){
      await click(`[data-stage="${i}"]`);
      assert.ok(await evaluate('document.querySelector(".stage-copy>p:not(.eyebrow)").textContent.length>50'));
      assert.equal(await evaluate('document.querySelector(".stage-step.active").dataset.stage'),String(i));
    }
  }
  console.log('PASS: all six asset stages and five meta-stack phases');
  await go(7);
  const source=JSON.parse(await readFile(new URL('./data.json',import.meta.url),'utf8'));
  for(let i=0;i<source.prompts.length;i++)for(let j=0;j<source.prompts[i].variants.length;j++){
    if(source.prompts[i].variants.length>1)await click(`[data-prompt="${i}"][data-variant="${j}"]`);
    await click(`[data-copy-prompt="${i}"]`);
    await waitFor(`document.querySelector('[data-copy-prompt="${i}"]').textContent.includes('Copiado')`);
    assert.equal(await evaluate('navigator.clipboard.readText()'),source.prompts[i].variants[j].text);
  }
  await input('#prompt-search','banana');assert.equal(await evaluate('document.querySelectorAll(".prompt-card:not([hidden])").length'),2);
  await input('#prompt-search','');await change('#prompt-category','Arte');assert.equal(await evaluate('document.querySelectorAll(".prompt-card:not([hidden])").length'),2);
  console.log('PASS: native clipboard matches all seven original prompt texts');
  await click('#search-button');await input('#global-search','topologia');assert.ok(await evaluate('document.querySelectorAll("[data-search-result]").length>0'));
  await input('#global-search','Pipeline de assets');assert.equal(await evaluate('document.querySelector("[data-search-result]").getAttribute("href")'),'#6');await click('#close-modal');
  await go(4);await input('[data-tuning="fov"]','30');await click('[data-copy-settings]');
  await waitFor('document.querySelector("[data-copy-settings]").textContent.includes("Copiado")');
  assert.equal(JSON.parse(await evaluate('navigator.clipboard.readText()')).fov,30);
  await click('[data-read]');await click('#theme-button');
  await call('Page.reload');await waitFor('document.querySelector("[data-read]")?.getAttribute("aria-pressed")==="true"');
  assert.equal(await evaluate('document.documentElement.dataset.theme'),'dark');
  console.log('PASS: search, calibration JSON, reading and theme persistence');
  for(const width of [360,390,768,1440]){
    await call('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width<740});
    for(let n=1;n<=9;n++){await go(n);assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'),`overflow at ${width}px on chapter ${n}`);}
  }
  console.log('PASS: nine chapters fit 360, 390, 768 and 1440px widths');
  await call('Emulation.setDeviceMetricsOverride',{width:400,height:900,deviceScaleFactor:1,mobile:true});
  await go(5);await click('[data-tab="styles"]');await click('[data-index="0"]');await click('[data-index="1"]');await click('#menu-button');
  assert.equal(await evaluate('getComputedStyle(document.querySelector("#compare-tray")).visibility'),'hidden');
  assert.equal(await evaluate('document.querySelector("#search-button").getAttribute("aria-label")'),'Buscar no guia');
  if(process.env.MOBILE_SCREENSHOT){const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(process.env.MOBILE_SCREENSHOT,Buffer.from(shot.data,'base64'));}
  await call('Emulation.setDeviceMetricsOverride',{width:900,height:600,deviceScaleFactor:1,mobile:true});
  assert.equal(await evaluate('getComputedStyle(document.querySelector("#compare-tray")).visibility'),'visible');
  await call('Emulation.setDeviceMetricsOverride',{width:400,height:900,deviceScaleFactor:1,mobile:true});
  await click('#scrim');assert.equal(await evaluate('getComputedStyle(document.querySelector("#compare-tray")).visibility'),'visible');
  console.log('PASS: mobile search has a name and comparison tray stays behind the drawer');
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await click('#theme-button');await go(1);
  if(process.env.SCREENSHOT){const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(process.env.SCREENSHOT,Buffer.from(shot.data,'base64'));}
  assert.deepEqual(errors,[]);console.log('PASS: no browser runtime exceptions');
}finally{await send('Target.disposeBrowserContext',{browserContextId});ws.close();}
