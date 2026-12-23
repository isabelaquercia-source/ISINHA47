// Exercise the actual inline core: the shipped HTML has no runtime dependencies.
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');
const html=readFileSync(join(__dirname,'index.html'),'utf8');
const source=html.match(/<script id="drawing-core">([\s\S]*?)<\/script>/)[1];
const context=vm.createContext({});
vm.runInContext(source,context);
const C=context.DrawingCore;
const plain=value=>JSON.parse(JSON.stringify(value));
const project=()=>({type:'rascunho-e-cena',version:1,settings:plain(C.defaults()),strokes:[{tool:'brush',color:'#7051c9',width:5,points:[[0,0],[.5,.4],[1,1]]}],image:null,imageBounds:null,artBounds:{x:0,y:0,w:1,h:1}});

test('HTML opens offline: all styles/scripts are inline and all scripts parse',()=>{
  assert.doesNotMatch(html,/<(?:script|link|img|iframe)\b[^>]*(?:src|href)\s*=\s*["'](?:https?:)?\/\//i);
  assert.doesNotMatch(html,/\b(?:fetch|XMLHttpRequest|importScripts)\s*\(/);
  const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,2);
  for(const [,script] of scripts)new vm.Script(script);
});

test('image-only prompt preserves direction without promising generated art or video',()=>{
  const s=C.defaults();s.subject='Um gato segurando uma flor';s.style='watercolor';s.notes='Fundo creme, sem texto';
  const p=C.prompt(s);
  assert.match(p,/Minha ideia: Um gato segurando uma flor/);
  assert.match(p,/aquarela/);assert.match(p,/Fundo creme, sem texto/);
  assert.match(p,/a composição e a posição/);assert.match(p,/Formato final: 4:3/);
  assert.doesNotMatch(p,/ANIMAÇÃO/);
});

test('animation instructions include chosen action, timing, and one-shot vs loop',()=>{
  const s=C.defaults();s.animate=true;s.duration=8;s.motion='sway';s.action='Somente as pétalas balançam';
  const p=C.prompt(s);assert.match(p,/8 segundos/);assert.match(p,/balançar suavemente/);assert.match(p,/Somente as pétalas/);assert.match(p,/loop contínuo/);assert.match(p,/APÓS APROVAR/);
  s.loop=false;assert.doesNotMatch(C.prompt(s),/loop contínuo/);assert.match(C.prompt(s),/única ação/);
});

test('unchecked preservation options are not silently requested',()=>{
  const s=C.defaults();s.keepShape=s.keepColors=s.keepLayout=false;
  assert.doesNotMatch(C.prompt(s),/Preserve /);
});

test('project round trip retains embedded image, erase strokes and all creative options',()=>{
  const p=project();p.settings.animate=true;p.settings.ratio='9:16';p.settings.notes='Mais luz';p.image='data:image/png;base64,aGVsbG8=';p.strokes.push({tool:'eraser',color:'#000000',width:100,points:[[.2,.6]]});
  assert.deepEqual(plain(C.validate(JSON.parse(JSON.stringify(p)))),p);
});

test('malformed or unsafe projects are rejected before replacing the current drawing',()=>{
  const cases=[p=>p.version=2,p=>p.image='https://example.com/track.png',p=>p.image='data:image/svg+xml;base64,AAAA',p=>p.settings.duration=NaN,p=>p.settings.style='toString',p=>p.settings.keepShape='yes',p=>p.strokes[0].points=[[Infinity,0]],p=>p.strokes[0].points=[[-.1,0]],p=>p.strokes[0].points=[],p=>p.strokes[0].tool='script',p=>p.strokes[0].width=101];
  for(const change of cases){const p=project();change(p);assert.throws(()=>C.validate(p));}
});

test('oversized drawing payloads are bounded',()=>{
  const p=project();p.strokes=Array.from({length:2001},()=>p.strokes[0]);assert.throws(()=>C.validate(p));
  const q=project();q.strokes[0].points=Array.from({length:150001},()=>[0,0]);assert.throws(()=>C.validate(q));
});

test('fitting a portrait reference on a landscape board never distorts it',()=>{
  assert.deepEqual(plain(C.contain(300,600,1200,900)),{x:375,y:0,w:450,h:900});
  const r=C.contain(1600,900,675,1200);assert.equal(r.w,675);assert.equal(r.w/r.h,1600/900);
});

test('every loop is continuous at the seam, slide enters and stops for one-shot',()=>{
  for(const motion of Object.keys(C.motions)){
    const a=C.transform(motion,0,true),b=C.transform(motion,1,true);
    for(const k of Object.keys(a))assert.ok(Math.abs(a[k]-b[k])<1e-10,`${motion}.${k} must join`);
    for(const t of [0,.25,.5,.75,1])for(const n of Object.values(C.transform(motion,t,true)))assert.ok(Number.isFinite(n));
  }
  assert.ok(C.transform('slide',0,false).x<0);assert.ok(Math.abs(C.transform('slide',1,false).x)<1e-10);
});

test('format changes keep traced image features and strokes aligned without stretching',()=>{
  const bounds=C.imageRect(600,300,'4:3');
  const p=project();p.strokes[0].points=[[bounds.x,bounds.y],[bounds.x+bounds.w,bounds.y+bounds.h]];
  const resized=C.resizeArtwork(p.strokes,bounds,'4:3','9:16');
  const b=resized.imageBounds,pts=resized.strokes[0].points;
  assert.deepEqual(plain(pts),[[b.x,b.y],[b.x+b.w,b.y+b.h]]);
  assert.ok(Math.abs((b.w*675)/(b.h*1200)-2)<1e-10);
  p.settings.ratio='9:16';p.strokes=resized.strokes;p.imageBounds=b;p.artBounds=resized.artBounds;
  assert.doesNotThrow(()=>C.validate(p));
  assert.ok(resized.strokes[0].width<5);
});

test('saved image placement is bounded and old projects remain readable',()=>{
  const p=project();delete p.imageBounds;assert.equal(C.validate(p).imageBounds,null);
  p.imageBounds={x:0,y:0,w:2,h:1};assert.throws(()=>C.validate(p));
  p.imageBounds={x:0,y:0,w:1,h:NaN};assert.throws(()=>C.validate(p));
});

test('portrait image fitting does not produce negative rounding errors in saved bounds',()=>{
  for(const ratio of Object.keys(C.ratios)){
    const p=project();p.settings.ratio=ratio;p.imageBounds=C.imageRect(1050,1400,ratio);
    assert.doesNotThrow(()=>C.validate(p));
    assert.ok(p.imageBounds.x>=0&&p.imageBounds.y>=0);
  }
});

test('format round trips restore artwork size and stroke widths, including after reopening',()=>{
  const p=project();p.imageBounds=C.imageRect(1050,1400,'4:3');
  const start=plain(p);
  for(let i=0;i<10;i++){
    for(const ratio of ['9:16','16:9','1:1','4:3']){
      const next=C.resizeArtwork(p.strokes,p.imageBounds,p.settings.ratio,ratio,p.artBounds);
      p.settings.ratio=ratio;Object.assign(p,next);Object.assign(p,plain(C.validate(JSON.parse(JSON.stringify(p)))));
    }
  }
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)assert.ok(Math.abs(p.strokes[0].points[i][j]-start.strokes[0].points[i][j])<1e-10);
  assert.ok(Math.abs(p.strokes[0].width-start.strokes[0].width)<1e-10);
  for(const k of ['x','y','w','h'])assert.ok(Math.abs(p.imageBounds[k]-start.imageBounds[k])<1e-10);
});
