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
// Computed solid-color text contrast, including inherited opacity and alpha.
// SVG artwork and disabled/hidden controls are intentionally not text samples.
function auditTextContrast(){
  const rgb=value=>{const n=value.match(/[\d.]+/g)?.map(Number)||[0,0,0,0];return [n[0],n[1],n[2],n[3]??1];};
  const blend=(fg,bg)=>fg.slice(0,3).map((c,i)=>c*fg[3]+bg[i]*(1-fg[3]));
  const luminance=rgb=>rgb.map(c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;}).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
  const failures=[];
  for(const el of document.querySelectorAll('body *')){
    if(!(el instanceof HTMLElement)||el.closest('svg,.sr-only,[aria-hidden=true],button:disabled')||!el.getClientRects().length)continue;
    const text=[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent.trim()).join(' ').trim();if(!text)continue;
    const style=getComputedStyle(el);if(style.visibility!=='visible'||parseFloat(style.fontSize)===0)continue;
    let opacity=1,bg=[255,255,255];const ancestors=[];
    for(let node=el;node;node=node.parentElement){ancestors.unshift(node);opacity*=Number(getComputedStyle(node).opacity);}
    if(opacity<.01)continue;
    for(const node of ancestors)bg=blend(rgb(getComputedStyle(node).backgroundColor),bg);
    const fg=rgb(style.color);fg[3]*=opacity;
    const a=luminance(blend(fg,bg)),b=luminance(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    if(ratio<4.5||parseFloat(style.fontSize)<11)failures.push({text:text.slice(0,65),ratio:Number(ratio.toFixed(2)),size:style.fontSize,color:style.color,bg,selector:el.className||el.tagName});
  }
  return failures;
}
function auditClippedText(){
  const failures=[];
  for(const el of document.querySelectorAll('body *')){
    if(!(el instanceof HTMLElement)||el.closest('svg,.sr-only')||!el.getClientRects().length)continue;
    const style=getComputedStyle(el);if(style.visibility!=='visible'||parseFloat(style.fontSize)===0)continue;
    for(const text of el.childNodes){
      if(text.nodeType!==Node.TEXT_NODE||!text.textContent.trim())continue;
      const range=document.createRange();range.selectNodeContents(text);
      for(let parent=el;parent;parent=parent.parentElement){
        const css=getComputedStyle(parent);
        if(['auto','scroll'].includes(css.overflowX))break; // Intentionally scrollable text/table.
        if(!['hidden','clip'].includes(css.overflowX))continue;
        const bounds=parent.getBoundingClientRect();
        if([...range.getClientRects()].some(r=>r.width>0&&(r.left<bounds.left-1||r.right>bounds.right+1))){
          failures.push({text:text.textContent.trim().slice(0,60),container:parent.className});break;
        }
      }
    }
  }
  return failures;
}
try{
  const {targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId});
  ({sessionId:session}=await send('Target.attachToTarget',{targetId,flatten:true}));
  const oldMessage=ws.onmessage;
  ws.onmessage=event=>{const m=JSON.parse(event.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);oldMessage(event);};
  const call=(method,params={})=>send(method,params,session);
  async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
  async function waitFor(expression){for(let i=0;i<80;i++){if(await evaluate(expression))return;await new Promise(resolve=>setTimeout(resolve,50));}throw new Error('Timed out: '+expression+' at '+await evaluate('location.href')+'; '+JSON.stringify(errors));}
  async function go(n){await evaluate(`document.querySelector('nav a[href$="#${n}"]').click()`);await waitFor(`document.querySelector('nav a[aria-current]')?.hash==='#${n}'`);}
  const click=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const input=(selector,value)=>evaluate(`(()=>{const t=document.querySelector(${JSON.stringify(selector)});t.value=${JSON.stringify(value)};t.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  const change=(selector,value)=>evaluate(`(()=>{const t=document.querySelector(${JSON.stringify(selector)});t.value=${JSON.stringify(value)};t.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await call('Runtime.enable');await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await send('Browser.grantPermissions',{origin:base,permissions:['clipboardReadWrite','clipboardSanitizedWrite'],browserContextId});
  await call('Page.navigate',{url:base});await waitFor('document.querySelectorAll("nav a").length===9');
  await call('Page.bringToFront');
  await waitFor('document.querySelector(".hero-reference img")?.naturalWidth>100');
  for(const width of [390,741,768,900,1000,1001,1280,1440]){
    await call('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width<=740});
    assert.ok(await evaluate('(()=>{const r=document.querySelector(".hero-reference").getBoundingClientRect(),h=document.querySelector(".hero").getBoundingClientRect();return r.height>=200&&r.width>100&&r.top>=h.top&&r.bottom<=h.bottom&&(innerWidth<=1000||r.width>h.width*.3)})()'),'hero stays visible and contained at '+width+'px');
  }
  console.log('PASS: real-image hero stays visible and contained across phone, tablet and desktop breakpoints');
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
  await evaluate('Promise.all([...document.querySelectorAll(".style-card img")].map(img=>{img.loading="eager";return img.decode()}))');
  assert.equal(await evaluate('[...document.querySelectorAll(".style-card img")].filter(img=>img.naturalWidth>100&&img.alt.length>10).length'),8);
  for(let i=0;i<8;i++){
    await click(`[data-style="${i}"]`);await waitFor('document.querySelector(".reference-scene img")?.naturalWidth>100');
    assert.ok(await evaluate('document.querySelector(".reference-scene a").href.startsWith("https://store.steampowered.com/app/")'));
    await click('#close-modal');
  }
  await click('[data-tab="genres"]');assert.equal(await evaluate('document.querySelectorAll(".genre-card").length'),10);
  await input('#genre-search','  CORRIDA  ');assert.equal(await evaluate('document.querySelectorAll(".genre-card:not([hidden])").length'),1);
  await click('.genre-card:not([hidden]) [data-style]');await waitFor('document.querySelector(".reference-scene img")?.naturalWidth>100');await click('#close-modal');
  await input('#genre-search','nadaencontrado');assert.equal(await evaluate('document.querySelector("#genre-empty").hidden'),false);
  await input('#genre-search','');assert.equal(await evaluate('document.querySelectorAll(".genre-card:not([hidden])").length'),10);
  await evaluate('document.querySelector("#tab-genres").focus()');await call('Input.dispatchKeyEvent',{type:'keyDown',key:'End'});assert.equal(await evaluate('document.activeElement.id'),'tab-performance');
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight'});assert.equal(await evaluate('document.activeElement.id'),'tab-styles');
  console.log('PASS: eight local real-game images, full-size scenes with sources, ten searchable genres, linked styles and five-tab keyboard navigation');
  await call('Page.navigate',{url:base+'/?q=Plataforma#5'});await waitFor('document.querySelector("#tab-genres[aria-selected=true]")&&document.querySelector("[data-genre=\\"3\\"].search-match")');
  await call('Page.navigate',{url:base+'/?q='+encodeURIComponent('proporções expressivas')+'#5'});await waitFor('document.querySelector(".style-card.search-match")');
  assert.equal(await evaluate('document.querySelector(".style-card.search-match").tabIndex'),0);
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await call('Page.navigate',{url:base+'/?q='+encodeURIComponent('Gêneros de jogos')+'#5'});await waitFor('document.querySelector("#genre-search.search-match")');
  assert.ok(await evaluate('(()=>{const r=document.querySelector("#genre-search").getBoundingClientRect();return r.top>=0&&r.bottom<innerHeight})()'));
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await go(5);await click('[data-tab="styles"]');
  console.log('PASS: exact Plataforma genre wins over multiplataforma; matched reference remains tabbable; genre overview search keeps mobile filter visible');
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
  await input('#global-search','Pipeline de assets');assert.equal(await evaluate('document.querySelector("[data-search-result]").hash'),'#6');await click('#close-modal');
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
  // Regressions from desktop and mobile user testing.
  for(const hash of ['2.5','Infinity','-1','10','oops','2/extra']){
    await evaluate(`location.hash=${JSON.stringify(hash)}`);await waitFor('location.hash==="#1"');
    assert.ok(await evaluate('document.querySelector("h1").textContent.includes("mapa")'));
  }
  assert.ok(await evaluate('document.querySelector(".source-text p").textContent.startsWith("O desenvolvimento de jogos para navegador")'));
  await go(7);await click('[data-prompt="5"][data-variant="0"]');
  await click('[data-copy-prompt="5"]');await waitFor('document.querySelector("[data-copy-prompt=\\"5\\"]").textContent.includes("Copiado")');
  await click('[data-copy-prompt="5"]');await waitFor('!document.querySelector("[data-copy-prompt=\\"5\\"]").textContent.includes("Copiado")');
  await click('[data-copy-prompt="5"]');await click('[data-prompt="5"][data-variant="1"]');
  assert.ok(await evaluate('!document.querySelector("[data-copy-prompt=\\"5\\"]").textContent.includes("Copiado")'));
  await click('[data-prompt="5"][data-variant="0"]');await input('#prompt-search','  Elemental Pets  ');
  await input('#prompt-search','Three.js'); // Both variants match: preserve the user's selection.
  assert.equal(await evaluate('document.querySelector("[data-prompt=\\"5\\"][aria-pressed=true]").dataset.variant'),'1');
  await click('[data-copy-prompt="5"]');await waitFor('document.querySelector("[data-copy-prompt=\\"5\\"]").textContent.includes("Copiado")');
  assert.equal(await evaluate('navigator.clipboard.readText()'),source.prompts[5].variants[1].text);
  await click('[data-expand-prompt="5"]');await click('#modal [data-copy-prompt]');await waitFor('document.querySelector(".dialog-toast").classList.contains("visible")');
  assert.ok(await evaluate('document.querySelector("dialog:modal .dialog-toast").getBoundingClientRect().bottom<=innerHeight'));
  await click('#close-modal');
  for(const [chapter,id,text] of [[2,'studio','Ask me questions about the plan first.'],[4,'visual','Ask me questions about the plan first']]){
    await go(chapter);await click(`[data-copy-starter="${id}"]`);await waitFor(`document.querySelector('[data-copy-starter="${id}"]').textContent.includes('Copiado')`);
    assert.equal(await evaluate('navigator.clipboard.readText()'),text);
  }
  await click('[data-reset-settings]');const originalArt=await evaluate('document.querySelector("#calibration-art svg").getAttribute("style")');
  for(const [id,value] of [['fov','45'],['sun','180'],['bloom','2'],['fog','1']])await input(`[data-tuning="${id}"]`,value);
  await go(3);await go(4);await click('[data-reset-settings]');
  assert.deepEqual(await evaluate('Object.fromEntries([...document.querySelectorAll("[data-tuning]")].map(i=>[i.dataset.tuning,Number(i.value)]))'),{fov:20,sun:45,bloom:.4,fog:.15});
  assert.equal(await evaluate('document.querySelector("#calibration-art svg").getAttribute("style")'),originalArt);
  console.log('PASS: repeat copy, variant matching/reset, modal toast, starter copies and full calibration reset');
  await click('#search-button');await input('#global-search','  Pipeline de assets  ');
  assert.equal(await evaluate('document.querySelector(".search-summary").textContent'),'1 seção encontrada');
  await click('[data-search-result]');await waitFor('location.hash==="#6"');
  await click('#search-button');await input('#global-search',' Elemental Pets ');await click('[data-search-result][href$="#7"]');await waitFor('location.hash==="#7"');
  assert.equal(await evaluate('document.activeElement.dataset.promptCard'),'5');
  assert.equal(await evaluate('document.querySelector("[data-prompt-card=\\"5\\"] pre").textContent'),source.prompts[5].variants[1].text);
  await click('#search-button');await input('#global-search','Godot');await click('[data-search-result][href$="#5"]');await waitFor('location.hash==="#5"');
  assert.equal(await evaluate('document.querySelector("[role=tab][aria-selected=true]").dataset.tab'),'engines');
  assert.ok(await evaluate('document.activeElement.textContent.includes("Godot")'));
  await input('[data-filter="engines"]','Godot');await change('[data-category="engines"]','Não');
  await click('[data-sort="engines"][data-column="0"]');await click('[data-sort="engines"][data-column="0"]');
  await click('#search-button');await input('#global-search','Godot');await click('[data-search-result][href$="#5"]');
  assert.equal(await evaluate('document.querySelector("[data-filter=engines]").value'),'Godot');
  assert.equal(await evaluate('document.querySelector("th[aria-sort]").getAttribute("aria-sort")'),'descending');
  await input('[data-filter="engines"]','zzzxnotfound');
  await click('#search-button');await input('#global-search','Godot');await click('[data-search-result][href$="#5"]');
  assert.equal(await evaluate('document.querySelector("[data-filter=engines]").value'),'');
  assert.equal(await evaluate('document.querySelector("[data-category=engines]").value'),'Não');
  assert.equal(await evaluate('document.querySelector("th[aria-sort]").getAttribute("aria-sort")'),'descending');
  await click('[data-clear-filters="engines"]');await click('[data-index="0"]');await click('[data-index="1"]');
  await click('[data-tab="pillars"]');await click('[data-clear-filters="pillars"]');await click('[data-tab="engines"]');
  assert.equal(await evaluate('document.querySelectorAll("[data-compare]:checked").length'),2);
  await click('[data-sort="engines"][data-column="0"]');assert.equal(await evaluate('document.querySelector("[data-sort=engines] span").textContent'),'↑');
  await click('[data-sort="engines"][data-column="0"]');assert.equal(await evaluate('document.querySelector("[data-sort=engines] span").textContent'),'↓');
  await change('[data-category="engines"]','Não');await input('[data-filter="engines"]','Godot');await click('[data-clear-filters="engines"]');
  assert.equal(await evaluate('document.querySelectorAll("main tbody tr").length'),7);
  assert.equal(await evaluate('document.querySelector("[data-category=engines]").value'),'');
  await click('[data-tab="performance"]');await click('[data-performance="0"]');await click('[data-performance="3"]');
  await click('[data-tab="engines"]');await click('[data-tab="performance"]');
  assert.equal(await evaluate('document.querySelectorAll("[data-performance]:checked").length'),2);
  await click('[data-reset-performance]');assert.equal(await evaluate('document.querySelectorAll("[data-performance]:checked").length'),0);
  await click('#search-button');await input('#global-search','50–100 draw calls');
  assert.equal(await evaluate('document.querySelectorAll("[data-search-result]").length'),1);
  await click('[data-search-result][href$="#5"]');
  assert.ok(await evaluate('document.activeElement.matches(".performance-checklist")'));
  await click('#search-button');await input('#global-search','Godot');
  assert.ok(await evaluate(`(()=>{const link=document.querySelector('[data-search-result]'),hash=location.hash;return [{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{button:1}].every(modifier=>{let intercepted;document.addEventListener('click',event=>{intercepted=event.defaultPrevented;event.preventDefault();},{once:true});link.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,...modifier}));return !intercepted&&location.hash===hash&&document.querySelector('#modal').open;});})()`));
  await click('#close-modal');
  console.log('PASS: trimmed search, singular count, targeted card/variant navigation, independent comparison picks, sorting/filter reset and performance checklist');
  for(const [query,chapter,selector] of [['50–100 draw calls',5,'.performance-checklist'],['Godot',5,'[data-table="engines"] .search-match'],['Elemental Pets',7,'[data-prompt-card="5"].search-match']]){
    await click('#search-button');await input('#global-search',query);
    const url=await evaluate(`document.querySelector('[data-search-result][href$="#${chapter}"]').href`);
    assert.equal(new URL(url).searchParams.get('q'),query);
    await click(`[data-search-result][href$="#${chapter}"]`);
    assert.equal(await evaluate('location.href'),url);
    await call('Page.reload');await waitFor(`document.querySelector('${selector}')`);
    await go(1);assert.equal(await evaluate('new URLSearchParams(location.search).has("q")'),false);
    await evaluate('history.back()');await waitFor(`document.querySelector('${selector}')&&new URLSearchParams(location.search).get('q')===${JSON.stringify(query)}`);
    await evaluate('history.forward()');await waitFor('document.querySelector("nav a[aria-current]").hash==="#1"&&!new URLSearchParams(location.search).has("q")');
    // A fresh document follows the same URL as a native new-tab activation.
    await call('Page.navigate',{url});await waitFor(`document.querySelector('${selector}')`);
    if(chapter===7)assert.equal(await evaluate('document.querySelector(".prompt-card:last-child pre").textContent'),source.prompts[5].variants[1].text);
    await call('Page.reload');await waitFor(`document.querySelector('${selector}')`);
    await click('#search-button');await input('#global-search','');
    const overviewURL=await evaluate('document.querySelector("[data-search-result][href$=\\"#5\\"]").href');
    assert.equal(new URL(overviewURL).searchParams.has('q'),false);
    await call('Page.navigate',{url:overviewURL});await waitFor('document.querySelector("#tab-styles[aria-selected=true]")');
    await go(1);assert.equal(await evaluate('new URLSearchParams(location.search).has("q")'),false);
  }
  await click('#search-button');await input('#global-search','Godot');await click('[data-search-result][href$="#5"]');
  await click('#search-button');await input('#global-search','50–100 draw calls');await click('[data-search-result][href$="#5"]');
  await evaluate('history.back()');await waitFor('document.querySelector("#tab-engines[aria-selected=true]")');
  await evaluate('history.forward()');await waitFor('document.querySelector("#tab-performance[aria-selected=true]")');await go(1);
  console.log('PASS: search URLs restore exact destinations on regular/new-tab load, reload, Back and Forward; empty search links contain no stale query');
  await call('Emulation.setDeviceMetricsOverride',{width:360,height:900,deviceScaleFactor:1,mobile:true});
  for(const [chapter,key] of [[1,'environments'],[5,'styles'],[5,'engines'],[5,'pillars']]){
    await go(chapter);if(chapter===5)await click(`[data-tab="${key}"]`);
    await input(`[data-filter="${key}"]`,'zzzxnotfound');
    assert.ok(await evaluate('(()=>{const p=document.querySelector("[data-table]"),r=p.querySelector(".table-empty").getBoundingClientRect();return !p.querySelector(".table-empty").hidden&&r.width<=p.clientWidth&&p.scrollWidth<=p.clientWidth})()'));
    await click(`[data-clear-filters="${key}"]`);
  }
  await go(1);await click('[data-index="0"]');await click('[data-index="1"]');await click('[data-open-compare]');
  const criterionX=await evaluate('document.querySelector(".comparison-table tbody th").getBoundingClientRect().left');
  await evaluate('document.querySelector(".comparison-scroll").scrollLeft=500');
  assert.ok(Math.abs((await evaluate('document.querySelector(".comparison-table tbody th").getBoundingClientRect().left'))-criterionX)<=1);
  await click('#close-modal');
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:true});
  await evaluate('window.scrollTo(0,document.body.scrollHeight)');
  assert.ok(await evaluate('document.querySelector("footer").getBoundingClientRect().bottom<=document.querySelector("#compare-tray").getBoundingClientRect().top'));
  await click('#menu-button');assert.equal(await evaluate('getComputedStyle(document.body).position'),'fixed');
  await waitFor('document.querySelector("#sidebar").contains(document.activeElement)');
  // Even unexpected focus loss must be recovered by the next forward Tab.
  await evaluate('document.activeElement.blur()');
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  assert.ok(await evaluate('document.querySelector("#sidebar").contains(document.activeElement)'));
  assert.equal(await evaluate('document.querySelector(".app-shell").inert'),true);
  await evaluate('document.querySelector("#theme-button").focus()');await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  assert.equal(await evaluate('document.activeElement.className'),'brand');
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9,modifiers:8});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9,modifiers:8});
  assert.equal(await evaluate('document.activeElement.id'),'theme-button');
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  assert.equal(await evaluate('document.activeElement.id'),'menu-button');
  assert.equal(await evaluate('document.querySelector(".app-shell").inert'),false);
  await click('#menu-button');await click('#close-menu');
  assert.equal(await evaluate('document.querySelector("#sidebar").classList.contains("open")'),false);
  assert.equal(await evaluate('document.activeElement.id'),'menu-button');
  await click('#menu-button');await click('#navigation [aria-current]');
  assert.equal(await evaluate('document.querySelector("#sidebar").classList.contains("open")'),false);
  await go(9);await call('Page.reload');await waitFor('document.querySelector(".stage-track")');
  await click('.source-details summary');await click('[data-stage="4"]');
  assert.equal(await evaluate('document.querySelectorAll(".stage-step.past").length'),1);
  assert.ok(await evaluate('document.querySelector(".source-details").open'));
  assert.ok(await evaluate('(()=>{const b=document.querySelector(".stage-step.active").getBoundingClientRect(),t=document.querySelector(".stage-track").getBoundingClientRect();return b.left>=t.left-1&&b.right<=t.right+1})()'));
  await go(6);await click('[data-stage="5"]');
  assert.ok(await evaluate('(()=>{const art=document.querySelector(".stage-visual svg").getBoundingClientRect(),label=document.querySelector(".stage-visual>span").getBoundingClientRect();return art.bottom<=label.top&&label.right<=innerWidth})()'));
  await click('.source-details summary');
  for(const chapter of [9,6]){
    await go(chapter===9?6:9);await go(chapter);
    assert.ok(await evaluate('document.querySelector(".source-details").open'));
    assert.ok(await evaluate('(()=>{const b=document.querySelector(".stage-step.active").getBoundingClientRect(),t=document.querySelector(".stage-track").getBoundingClientRect();return b.left>=t.left-1&&b.right<=t.right+1})()'),`active step hidden on revisiting chapter ${chapter}`);
  }
  console.log('PASS: mobile empty states, sticky comparison criteria, footer clearance, drawer focus/scroll/close, stage visibility, visited-only checks and source disclosure persistence');
  for(const width of [1440,390])for(const theme of ['light','dark']){
    await call('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width<740});
    await evaluate(`document.documentElement.dataset.theme=${JSON.stringify(theme)}`);
    await evaluate('new Promise(resolve=>setTimeout(resolve,220))'); // Finish the existing color transitions.
    for(let chapter=1;chapter<=9;chapter++){
      await go(chapter);
      const failures=await evaluate(`(${auditTextContrast.toString()})()`);
      assert.deepEqual(failures,[],`contrast/readability at ${width}px, ${theme}, chapter ${chapter}: ${JSON.stringify(failures.slice(0,8))}`);
      const clipped=await evaluate(`(${auditClippedText.toString()})()`);
      assert.deepEqual(clipped,[],`clipped text at ${width}px, ${theme}, chapter ${chapter}: ${JSON.stringify(clipped.slice(0,8))}`);
    }
    await go(5);
    for(const tab of ['styles','engines','pillars','performance']){
      await click(`[data-tab="${tab}"]`);
      const failures=await evaluate(`(${auditTextContrast.toString()})()`);
      assert.deepEqual(failures,[],`contrast/readability at ${width}px, ${theme}, ${tab}: ${JSON.stringify(failures.slice(0,8))}`);
    }
  }
  console.log('PASS: visible HTML text has >=4.5:1 solid-color contrast and >=11px type in both themes at desktop and 390px');
  await evaluate('document.documentElement.dataset.theme="light"');
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});await go(1);
  if(process.env.SCREENSHOT){const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(process.env.SCREENSHOT,Buffer.from(shot.data,'base64'));}
  assert.deepEqual(errors,[]);console.log('PASS: no browser runtime exceptions');
}finally{await send('Target.disposeBrowserContext',{browserContextId});ws.close();}
