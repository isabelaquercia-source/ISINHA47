import * as T from "./vendor/three.module.min.js";
import {classes,elements,rotations,locations,spawn,bounds,saveKey,fromSave,hasMagic,attackDamage,strike,inTrialCourt,joystickVector,healingWard,startingCoins,shops,shopAction,furyBonus,extendWard,magicTraining,trapHint} from "./core.mjs";
import {makeWorld,figure,mesh,QUALITY_TIERS} from "./world.mjs";

const $=id=>document.getElementById(id), canvas=$("world"), entry=$("entry"), hud=$("hud"), talk=$("talk");
const objectiveColor=getComputedStyle(document.documentElement).getPropertyValue("--game-objective").trim();
const statNames=["Ataque","Defesa","Magia","Velocidade","Vida"];
let memorySave;
let selected=classes[0], saved=readSave(), saveBaseline=null;
for (const cls of classes) {
  const card=document.createElement("button");
  card.className="class-card"; card.type="button"; card.style.setProperty("--accent",cls.accent);
  card.innerHTML=`<span class="class-icon" aria-hidden="true">${cls.icon}</span><strong>${cls.name}</strong><span class="class-role">${cls.role}</span><span class="class-desc">${cls.desc}</span><span class="stats">${cls.stats.map((v,i)=>`<span class="stat" aria-label="${statNames[i]}: ${v} de 100"><span>${statNames[i]}</span><i><b style="width:${v}%"></b></i></span>`).join("")}</span><span class="class-ult">${cls.ultimate}</span>`;
  card.addEventListener("click",()=>{selected=cls;updateSelection();});
  $("classes").append(card);
}
function updateSelection(){
  [...$("classes").children].forEach((card,i)=>card.setAttribute("aria-pressed",String(classes[i]===selected)));
  $("resume").hidden=!saved;
  if(saved) $("resume").textContent="Continuar ("+saved.name+" · "+classes.find(c=>c.id===saved.classId).name+")";
}
updateSelection();

function readStoredSave(){
  if(memorySave!==undefined) return memorySave;
  try { return localStorage.getItem(saveKey); }
  catch { return null; }
}
function readSave(){ return fromSave(readStoredSave()); }
function save(){
  if (!player) return;
  const current=readStoredSave();
  if(current!==saveBaseline){
    saved=fromSave(current);
    return;
  }
  saved={classId:cls.id,name:player.name,x:avatar.g.position.x,z:avatar.g.position.z,yaw,learned:player.learned,forge:player.forge,coins:player.coins,stock:player.stock};
  const next=JSON.stringify(saved);
  if(memorySave!==undefined) memorySave=next;
  else {
    try { localStorage.setItem(saveKey,next); }
    catch { memorySave=next; }
  }
  saveBaseline=next;
}

const scene=new T.Scene();
scene.background=new T.Color(0x9b8bb4);
scene.fog=new T.FogExp2(0x9b8bb4,.0135);
const camera=new T.PerspectiveCamera(57,1,.15,200);
let renderer;
let softwareRenderer=false;
const qualityKey="auralis.quality.v1";
const isMobileTier=()=>matchMedia("(pointer: coarse)").matches || Math.min(window.innerWidth,window.innerHeight)<=500;
let qualityTier=(()=>{
  try {
    const stored=localStorage.getItem(qualityKey);
    if(stored && QUALITY_TIERS[stored]) return stored;
  } catch {}
  return isMobileTier()?"low":"high";
})();
try {
  renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const gl=renderer.getContext(), info=gl.getExtension("WEBGL_debug_renderer_info");
  softwareRenderer=!!info && /swiftshader|llvmpipe|softpipe|software renderer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
} catch {
  const message=document.createElement("p");
  message.setAttribute("role","alert");
  message.textContent="O modo 3D precisa de WebGL 2. Ative a aceleração gráfica ou tente outro navegador.";
  $("start").replaceWith(message);
}

const {walls,solids,roofs,pins,candles,trainer,trainerPin,gardenCanopies,treeTrunks,sun}=renderer ? makeWorld(scene,objectiveColor) : {};
if (renderer) run();
const map=$("minimap").getContext("2d");
const temp=new T.Vector3(), targetCamera=new T.Vector3();
const cameraFocus=new T.Vector3(), shoulderCamera=new T.Vector3();
const canopyLine=new T.Line3(), canopyPoint=new T.Vector3();
const damagePoint=new T.Vector3(), damageNumbers=[];
const cameraOffsets=[0,.50,-.50,1,-1,1.55,-1.55,2.1,-2.1,Math.PI];
let cls,player,avatar,playing=false, yaw=0,pitch=.31,now=0,lastSave=0,lastFrame=0,lastHud=-1;
let effects=[],enemies=[],ally=null,trial=null,drag=null,padId=null;
const keys=new Set(), pad={x:0,y:0}, padEl=$("pad");
const action={KeyE:interact,KeyF:attack,KeyQ:cast,KeyT:layTrap,KeyR:ultimate};

function applyQuality(tier, persist=false){
  const preset=QUALITY_TIERS[tier] || QUALITY_TIERS.high;
  qualityTier=preset.id;
  document.documentElement.dataset.quality=qualityTier;
  if(renderer){
    const maxDpr=softwareRenderer?Math.min(preset.maxDpr,1):preset.maxDpr;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,maxDpr));
    if(sun){
      sun.shadow.mapSize.set(preset.shadowSize,preset.shadowSize);
      if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}
      sun.shadow.needsUpdate=true;
    }
    renderer.shadowMap.needsUpdate=true;
  }
  const btn=$("quality");
  if(btn){
    btn.textContent="Gráficos: "+preset.label;
    btn.setAttribute("aria-label","Qualidade gráfica: "+preset.label+". Clique para alternar.");
    btn.setAttribute("aria-pressed",String(qualityTier==="low"));
  }
  if(persist){
    try { localStorage.setItem(qualityKey,qualityTier); } catch {}
  }
}
function run(){
  applyQuality(qualityTier);
  $("quality")?.addEventListener("click",()=>applyQuality(qualityTier==="high"?"low":"high",true));
  window.addEventListener("resize",resize); resize();
  renderer.setAnimationLoop(frame);
}
function resize(){
  camera.aspect=window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth,window.innerHeight,false);
}
function start(data,baseline){
  saveBaseline=baseline;
  cls=classes.find(c=>c.id===data.classId);
  player={name:data.name,learned:!!data.learned,forge:!!data.forge,coins:data.coins ?? startingCoins,stock:{...data.stock},hp:cls.hp,mana:cls.mana,defense:cls.stats[1],element:0,ready:{},lastSwing:-2};
  pitch=.31; yaw=data.yaw;
  if(avatar) avatar.g.removeFromParent();
  clearTrial(); clearEffects();
  avatar=figure(scene,cls,data.x,data.z);
  avatar.g.rotation.y=Math.PI-yaw;
  playing=true;
  entry.hidden=true; hud.hidden=false;
  document.body.style.overflow="hidden";
  $("player-name").textContent=player.name;
  $("player-class").textContent=cls.name;
  $("avatar").textContent=cls.icon;
  $("avatar").style.setProperty("--accent",cls.accent);
  $("trap").hidden=cls.id!=="arqueiro";
  $("trap").title=cls.id==="arqueiro"?trapHint:"";
  $("fury").hidden=cls.id!=="barbaro";
  updateCoins();
  notice("Siga os losangos dourados para conversar.");
  cameraFollow(1); updateHud(); save();
}
if (renderer) {
  const nameField=$("name");
  const enter=()=>{
    if(!nameField.reportValidity()) return;
    const name=nameField.value.trim();
    if(!name){nameField.focus();return;}
    const baseline=readStoredSave();
    const data={...spawn,classId:selected.id,name};
    saved=fromSave(baseline);
    if(saved){
      say("Começar um novo jogo?", "Entrar em Auralis substituirá o progresso salvo de "+saved.name+".",
        "Substituir progresso",()=>{
          if(readStoredSave()===baseline) start(data,baseline);
          else {saved=readSave();updateSelection();}
        },"Cancelar");
      $("talk-close").focus();
    } else start(data,baseline);
  };
  $("enter").onclick=enter;
  $("start").addEventListener("submit",e=>{e.preventDefault();enter();});
  nameField.addEventListener("keydown",e=>{
    if(e.key==="Enter" && !e.isComposing){
      e.preventDefault();
      if(!e.repeat) enter();
    }
  });
  $("resume").onclick=()=>{
    const baseline=readStoredSave();
    saved=fromSave(baseline);
    if(saved){
      const position=blockedWorld(saved.x,saved.z)?spawn:saved;
      start({...saved,x:position.x,z:position.z},baseline);
    }
    else updateSelection();
  };
}
window.addEventListener("storage",e=>{
  if((e.key===saveKey || e.key===null) && !playing){saved=readSave();updateSelection();}
});
$("menu").onclick=()=>{
  save(); playing=false; hud.hidden=true; entry.hidden=false; keys.clear(); resetPad(); drag=null;
  document.body.style.overflow="";
  selected=cls; $("name").value=player.name;
  avatar.g.visible=false; clearTrial(); clearEffects(); updateSelection(); window.scrollTo(0,0);
};
window.addEventListener("pagehide",()=>{if(playing) save();});
window.addEventListener("blur",()=>{keys.clear();drag=null;resetPad();});
window.addEventListener("keydown",e=>{
  if (!playing || talk.open) return;
  if (e.target instanceof HTMLElement &&
      (e.target.matches("input,textarea,select,[contenteditable]") ||
       e.code==="Space" && e.target.closest("button"))) return;
  if (e.code.startsWith("Arrow") || e.code==="Space") e.preventDefault();
  keys.add(e.code);
  if (!e.repeat) action[e.code]?.();
});
window.addEventListener("keyup",e=>keys.delete(e.code));

canvas.addEventListener("pointerdown",e=>{
  if(!playing || talk.open || drag || e.button!==0) return;
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0,touch:e.pointerType==="touch",turning:false};
});
canvas.addEventListener("pointermove",e=>{
  if(drag?.id!==e.pointerId) return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.x=e.clientX; drag.y=e.clientY; drag.moved+=Math.hypot(dx,dy);
  if(drag.turning || drag.moved>=(drag.touch?8:4)) {
    drag.turning=true;
    yaw+=dx*.006;
    pitch=T.MathUtils.clamp(pitch+dy*.005,.08,.88);
  }
});
canvas.addEventListener("pointerup",e=>{
  if(drag?.id!==e.pointerId) return;
  const moved=drag.moved+Math.hypot(e.clientX-drag.x,e.clientY-drag.y);
  const click=!drag.turning && moved<(drag.touch?2.5:4);
  drag=null;
  if(click) interact();
});
for(const event of ["pointercancel","lostpointercapture"])
  canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId) drag=null;});

function movePad(e){
  if(padId!==e.pointerId) return;
  const r=padEl.getBoundingClientRect(), h=r.width*.36;
  const x=(e.clientX-r.left-r.width/2)/h, y=(e.clientY-r.top-r.height/2)/h;
  Object.assign(pad,joystickVector(x,y));
  padEl.firstElementChild.style.transform=`translate(calc(-50% + ${pad.x*h}px),calc(-50% + ${pad.y*h}px))`;
}
function resetPad(){
  padId=null; pad.x=0; pad.y=0; padEl.firstElementChild.style.transform="";
}
padEl.addEventListener("pointerdown",e=>{if(padId===null){padId=e.pointerId;padEl.setPointerCapture(padId);movePad(e);}});
padEl.addEventListener("pointermove",movePad);
for(const event of ["pointerup","pointercancel","lostpointercapture"])
  padEl.addEventListener(event,e=>{if(e.pointerId===padId) resetPad();});
$("act").onclick=interact; $("hit").onclick=attack; $("spell").onclick=cast; $("trap").onclick=layTrap; $("ult").onclick=ultimate;
$("talk-close").onclick=()=>talk.close();
talk.addEventListener("keydown",e=>{
  if(!playing && e.key==="Enter" && e.repeat) e.preventDefault();
});

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const here=()=>avatar.g.position;
const trainerHome=locations.find(n=>n.id==="treino");
function nearby(){
  const p=here();
  return locations.reduce((best,n)=>!(trial && n===trainerHome) && gap(p,n)<(best?gap(p,best):4.3)?n:best,null);
}
function say(title,text,label,doAction,closeLabel="Fechar"){
  $("talk-title").textContent=title; $("talk-text").textContent=text;
  $("shop").hidden=true;
  $("talk-close").textContent=closeLabel;
  const btn=$("talk-action");
  btn.hidden=!label; btn.textContent=label || "";
  btn.onclick=()=>{talk.close();doAction?.();};
  keys.clear(); resetPad(); talk.showModal();
}
function openShop(npc){
  say(npc.name,npc.text);
  const list=$("shop-items");
  list.replaceChildren();
  $("shop-status").textContent="";
  $("shop").hidden=false;
  const rows=shops[npc.id].map(item=>{
    const row=document.createElement("li"), title=document.createElement("strong"), detail=document.createElement("small");
    const actions=document.createElement("div");
    actions.className="shop-actions";
    title.textContent=item.name;
    row.append(title,detail,actions);
    const buttons=["buy","sell","use"].map((action,i)=>{
      const button=document.createElement("button");
      button.type="button";
      button.textContent=["Comprar · "+item.price,"Vender · "+Math.floor(item.price/2),"Usar"][i];
      button.setAttribute("aria-label",button.textContent+" · "+item.name);
      button.onclick=()=>{
        const result=shopAction(player,cls,item,action,now);
        if(result.changed){save();refresh();}
        $("shop-status").textContent=result.message;
        if(button.disabled) buttons.find(next=>!next.disabled)?.focus();
      };
      actions.append(button);
      return button;
    });
    list.append(row);
    return {item,detail,buttons};
  });
  function refresh(){
    $("shop-coins").textContent="Saldo: "+player.coins+" moedas";
    updateCoins();
    for(const {item,detail,buttons} of rows){
      const owned=player.stock[item.id] || 0;
      const upgraded=item.forge && player.forge;
      detail.textContent=item.desc+" · Na bolsa: "+owned+(upgraded?" · Equipamento já aprimorado.":"");
      buttons[0].disabled=upgraded || player.coins<item.price;
      buttons[1].disabled=buttons[2].disabled=!owned;
    }
  }
  refresh();
  rows.flatMap(row=>row.buttons).find(button=>!button.disabled)?.focus();
}
function updateCoins(){
  $("coins").textContent="◈ "+player.coins+" moedas";
}
function interact(){
  if(!playing || talk.open) return;
  const npc=nearby();
  if(!npc) { if(!trial) notice("Aproxime-se de um losango dourado para interagir."); return; }
  if(npc.id==="academia" && !hasMagic(cls,player)){
    const training=magicTraining(cls);
    say(npc.name,npc.text+" "+training.lesson,"Aprender magia",()=>{
      player.learned=true; player.mana=cls.mana; pulse(here(),cls.accent,4,1.5);
      notice(training.notice); save();
    });
  } else if(npc.id==="treino"){
    say(npc.name,npc.text,"Começar desafio",beginTrial);
  } else if(shops[npc.id]){
    openShop(npc);
  } else {
    say(npc.name,npc.text+(cls.innate?" Sua magia já está desperta.":" Sua magia já foi despertada.")+(npc.id==="academia" && cls.id==="arqueiro"?" "+magicTraining(cls).lesson:""));
  }
}
function notice(text){$("notice").textContent=text; if(player) player.noticeUntil=now+3.6;}

function clearTrial(){
  for(const e of enemies) e.model.g.removeFromParent();
  enemies=[]; ally=null; trial=null;
  trainer.g.position.set(trainerHome.x,0,trainerHome.z);
  trainer.g.rotation.y=0; trainer.g.visible=true; trainerPin.visible=true;
}
function clearEffects(){
  for (const e of effects) e.obj.removeFromParent();
  effects=[];
  for(const hit of damageNumbers) hit.label.remove();
  damageNumbers.length=0;
}
function enemy(x,z,dummy){
  const model=figure(scene,{id:"npc",accent:dummy?0xae825e:0xb379ef},x,z);
  const hp=dummy?90:100;
  const marker=mesh(model.g,"box",0xf27b8f,0,2.7,0,1.1,.08,.09,true);
  model.g.rotation.y=0;
  return {model,hp,maxHp:hp,dummy,marker,ready:now+1.0};
}
function dummies(){
  if(!enemies.length && !trial) enemies=[[8,1],[13,2],[12,6]].map(([x,z])=>enemy(x,z,true));
}
function beginTrial(){
  clearTrial(); clearEffects();
  player.wonTrial=false;
  trial={};
  enemies=[[8,0],[13,2],[11,5]].map(([x,z])=>enemy(x,z,false));
  trainer.g.position.set(8,0,9); trainerPin.visible=false;
  ally={model:trainer,hp:100,maxHp:100,defense:25,ready:now+.9};
  notice("Desafio iniciado · derrote os três ecos arcanos com Neral!");
}
const pos=e=>e.model.g.position;
function heal(target,amount){target.hp=Math.min(target.maxHp||cls.hp,target.hp+amount);}
function allies(center,r){
  return [player,...(ally && ally.hp>0 && gap(center,pos(ally))<=r?[ally]:[])];
}
function canHit(e){return e.hp>0 && (e.dummy || inTrialCourt(here()));}
function hitEnemy(e,amount){
  if(!e || !canHit(e)) return;
  damageNumber(e.model.g,Math.min(e.hp,amount));
  e.hp=Math.max(0,e.hp-amount);
  e.marker.scale.x=Math.max(.01,e.hp/e.maxHp)*1.1;
  if(e.hp===0){
    e.model.g.visible=false; e.down=now;
    spark(pos(e),0xf9bd8c);
  }
}
function area(center,r,fn){ for(const e of enemies) if(canHit(e) && gap(center,pos(e))<=r) fn(e); }
function target(range){
  let nearest=null,min=Infinity;
  for(const e of enemies){
    if(!canHit(e)) continue;
    const p=pos(e), d=gap(here(),p);
    if(d>range) continue;
    const dx=p.x-here().x,dz=p.z-here().z;
    const dot=(dx*Math.sin(avatar.g.rotation.y)+dz*Math.cos(avatar.g.rotation.y))/Math.max(d,.01);
    const score=d*(dot>.2 ? 1 : 1.65);
    if(score<min) { nearest=e; min=score; }
  }
  return nearest;
}
function direction(out,distance){
  return out.set(here().x+Math.sin(avatar.g.rotation.y)*distance,0,here().z+Math.cos(avatar.g.rotation.y)*distance);
}
function face(p){avatar.g.rotation.y=Math.atan2(p.x-here().x,p.z-here().z);}
function ready(key,cost,time){
  if(!playing || talk.open || player.ready[key]>now) return false;
  if(player.mana+1e-6<cost){notice("Mana insuficiente.");return false;}
  player.mana=Math.max(0,player.mana-cost); player.ready[key]=now+time;
  return true;
}
function attack(){
  if(!ready("hit",0,.52)) return;
  const precision=cls.id==="arqueiro" && hasMagic(cls,player);
  const e=target(cls.range+(precision?5:0));
  const end=e?pos(e):direction(temp,cls.range>7?16:2.8);
  if(e) face(end);
  player.lastSwing=now; player.stealthUntil=0;
  const color=cls.accent;
  if(cls.range>7) bolt(here(),end,color,cls.id==="arqueiro"?"box":"crystal");
  else pulse(here(),color,cls.range,.24);
  if(e) hitEnemy(e,attackDamage(cls,player,now));
}
function layTrap(){
  if(!playing || cls.id!=="arqueiro" || !ready("trap",0,10)) return;
  const awakened=hasMagic(cls,player);
  player.stealthUntil=now+3;
  const trap=here().clone(), range=awakened?3.5:2.6;
  pulse(trap,0xa9ddb9,range,8);
  effects.at(-1).contact=()=>{
    const e=enemies.find(t=>canHit(t) && gap(pos(t),trap)<range);
    if(!e) return false;
    hitEnemy(e,awakened?44:33); e.slowUntil=now+(awakened?6:4);
    pulse(trap,0xa9ddb9,range,.38);
    return true;
  };
  notice((awakened?"Armadilha de Natureza":"Armadilha armada")+" · furtividade por 3 segundos.");
}
function cast(){
  if(!playing || talk.open) return;
  if(!hasMagic(cls,player)){
    notice("Aprenda magia com Mestra Íria na Academia.");
    return;
  }
  const cost=18;
  if(!ready("spell",cost,1.2)) return;
  if(rotations[cls.id]){
    const cycle=rotations[cls.id], e=target(cls.range+3), element=elements[cycle[player.element++%cycle.length]];
    const end=e?pos(e):direction(temp,13);
    if(e) face(end);
    bolt(here(),end,element.color,"crystal");
    pulse(end,element.color,2.7,.5);
    if(e){
      hitEnemy(e,element.damage+(cls.id==="mago"?12:0));
      if(element.slow) e.slowUntil=now+element.slow;
    }
    notice(element.name+" · Próxima: "+elements[cycle[player.element%cycle.length]].name);
  } else if(cls.id==="paladino"){
    const healed=healingWard(allies(here(),7),cls.hp,now);
    pulse(here(),0xffdb94,7,.8);
    notice((healed?"Luz curativa":"Vida cheia")+" · proteção por 4 segundos ("+cost+" de mana).");
  } else if(cls.id==="cavaleiro"){
    for (const a of allies(here(),7)) extendWard(a,5,now);
    area(here(),5,e=>hitEnemy(e,24)); pulse(here(),0xadcaff,7,.8);
    notice("Luz protetora · proteção por 5 segundos.");
  } else {
    area(here(),6,e=>hitEnemy(e,attackDamage(cls,player,now)+17));
    pulse(here(),0xff803b,6,.75); notice("Fogo da Fúria");
  }
  player.lastSwing=now; player.stealthUntil=0;
}
function ultimate(){
  if(!playing || talk.open) return;
  if(!hasMagic(cls,player)){notice("Aprenda magia com Mestra Íria para despertar a suprema.");return;}
  if(!ready("ult",cls.ultCost,cls.id==="barbaro"?24:21)) return;
  notice(cls.ultimate);
  const e=target(24), center=e?pos(e).clone():direction(new T.Vector3(),9);
  if(cls.id==="mago"){
    for(const [i,key] of rotations.mago.entries()){
      const element=elements[key];
      pulse(center,element.color,8-i*1.75,1.9+i*.12,i*.36);
      rain(center,7,element.color,8,i*.36,"crystal");
      area(center,8,t=>{hitEnemy(t,31); if(element.slow) t.slowUntil=now+element.slow;});
    }
  } else if(cls.id==="paladino"){
    for(const a of allies(here(),10)){heal(a,65); extendWard(a,8,now);}
    area(here(),10,t=>hitEnemy(t,81)); pulse(here(),0xffd57f,10,1.6);
    rain(here(),8,0xffe3a8,18,0,"crystal");
  } else if(cls.id==="cavaleiro"){
    player.shieldUntil=now+8;
    pulse(here(),0x95bfff,9,8,0,true);
    const shield=mesh(scene,"crystal",0x95bfff,here().x,2,here().z,3.4,4.8,.3,true);
    effects.push({obj:shield,start:now,end:now+8,tick:()=>{
      shield.position.set(here().x+Math.sin(avatar.g.rotation.y)*1.3,2.3,here().z+Math.cos(avatar.g.rotation.y)*1.3);
      shield.rotation.y=avatar.g.rotation.y;
      if(ally && gap(here(),pos(ally))<=9) ally.shieldUntil=now+.12;
    }});
  } else if(cls.id==="arqueiro"){
    pulse(center,0xb3edb3,8,1.4);
    rain(center,8,0xe9f7b4,43,0,"box");
    area(center,8,t=>hitEnemy(t,92));
  } else {
    player.furyUntil=now+10; pulse(here(),0xf88459,3.5,10,0,true);
    area(here(),5,t=>hitEnemy(t,42));
  }
  player.lastSwing=now; player.stealthUntil=0;
}

function pulse(p,color,r,duration,delay=0,follow=false){
  const obj=mesh(scene,"ring",color,p.x,.16,p.z,.2,.2,1,true);
  obj.rotation.x=-Math.PI/2;
  effects.push({obj,start:now+delay,end:now+delay+duration,tick:t=>{
    const s=2*r*(follow ? .91+.09*Math.sin(now*7) : Math.min(1,.08+t*3.8));
    obj.scale.set(s,s,1);
    if(follow) {obj.position.x=here().x;obj.position.z=here().z;}
  }});
}
function bolt(from,to,color,kind){
  const a=from.clone(), b=to.clone(), obj=mesh(scene,kind,color,a.x,1.3,a.z,.13,.64,.13,true);
  const axis=b.clone().sub(a).normalize();
  if(axis.lengthSq()) obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis);
  effects.push({obj,start:now,end:now+.32,tick:t=>obj.position.set(T.MathUtils.lerp(a.x,b.x,t),1.3,T.MathUtils.lerp(a.z,b.z,t))});
}
function rain(p,r,color,count,delay,kind){
  for(let i=0;i<count;i++){
    const a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*r, x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;
    const obj=mesh(scene,kind,color,x,8,z,.10,kind==="box"?1.4:.76,.10,true);
    const start=now+delay+Math.random()*.7;
    effects.push({obj,start,end:start+.5,tick:t=>{obj.position.y=8*(1-t)+.15;}});
  }
}
function spark(p,color){rain(p,1.3,color,6,0,"crystal");}

function damageNumber(target, amount, incoming=false){
  if(!amount) return;
  const previous=damageNumbers.find(n=>n.target===target && n.start===now);
  if(previous){
    previous.amount+=amount; previous.label.textContent=previous.amount;
    return;
  }
  const label=document.createElement("span");
  label.className="damage-number"+(incoming?" incoming":"");
  label.textContent=amount;
  $("damage").append(label);
  damageNumbers.push({target,label,pos:target.position.clone(),amount,start:now});
}
function updateDamageNumbers(){
  if(!damageNumbers.length) return;
  camera.updateMatrixWorld();
  for(let i=damageNumbers.length-1;i>=0;i--){
    const n=damageNumbers[i], age=(now-n.start)/.9;
    if(age>=1){n.label.remove();damageNumbers.splice(i,1);continue;}
    damagePoint.copy(n.pos);
    damagePoint.y=2.65+age*1.05;
    damagePoint.project(camera);
    const {x,y,z}=damagePoint;
    n.label.hidden=z < -1 || z > 1 || Math.abs(x)>1 || Math.abs(y)>1;
    if(n.label.hidden) continue;
    n.label.style.transform=`translate(${(x+1)*innerWidth/2}px,${(1-y)*innerHeight/2}px) translate(-50%,-50%)`;
    n.label.style.opacity=Math.min(1,(1-age)*2.5);
  }
}

function updateTrial(dt){
  dummies();
  const p=here();
  if(trial && !inTrialCourt(p)) return;
  for(const e of enemies){
    if(e.hp<=0){
      if(e.dummy && now-e.down>3){e.hp=e.maxHp;e.marker.scale.x=1.1;e.model.g.visible=true;}
      continue;
    }
    if(e.dummy) continue;
    const a=ally && ally.hp>0 && gap(pos(e),pos(ally))+.8<gap(pos(e),p)?ally:player;
    const dest=a===player?p:pos(a), d=gap(pos(e),dest);
    if(d>34) continue;
    const angle=Math.atan2(dest.x-pos(e).x,dest.z-pos(e).z);
    e.model.g.rotation.y=angle;
    if(d>2.2){
      const v=(e.slowUntil>now?1.0:3.25)*dt;
      movePoint(pos(e),Math.sin(angle)*v,Math.cos(angle)*v);
      e.model.legs[0].rotation.x=Math.sin(now*10)*.49;
      e.model.legs[1].rotation.x=-e.model.legs[0].rotation.x;
    } else if(e.ready<=now){
      e.ready=now+1.18;
      const before=a.hp;
      const {damage,reflected}=strike(a,23,now);
      if(reflected) hitEnemy(e,reflected);
      if(damage){
        damageNumber(a===player?avatar.g:ally.model.g,before-a.hp,true);
        pulse(dest,0xe86b95,1.6,.24);
      }
    }
  }
  if(ally?.hp>0){
    let e=null;
    for(const candidate of enemies) if(candidate.hp>0 && (!e || gap(pos(ally),pos(candidate))<gap(pos(ally),pos(e)))) e=candidate;
    if(e){
      const d=gap(pos(ally),pos(e)), a=Math.atan2(pos(e).x-pos(ally).x,pos(e).z-pos(ally).z);
      ally.model.g.rotation.y=a;
      if(d>2.5) movePoint(pos(ally),Math.sin(a)*dt*3.1,Math.cos(a)*dt*3.1);
      else if(d<=2.5 && ally.ready<=now){ally.ready=now+1.3;hitEnemy(e,13);pulse(pos(ally),0xa6dfc4,2.4,.24);}
    }
  } else if(ally) ally.model.g.visible=false;
  if(player.hp<=0){
    clearTrial(); clearEffects(); p.set(spawn.x,0,spawn.z); yaw=spawn.yaw;
    Object.assign(player,{hp:cls.hp,mana:cls.mana,ready:{},wardUntil:0,shieldUntil:0,furyUntil:0,stealthUntil:0});
    notice("Você voltou ao pátio. Tente novamente com Neral."); save();
  } else if(trial && enemies.every(e=>e.hp<=0)){
    clearTrial(); player.hp=cls.hp; player.mana=cls.mana;
    player.coins+=15; updateCoins(); save();
    player.wonTrial=true; pulse(p,0xffd587,7,1.4);
  }
}

function insideTrunk(trunk,x,z,padding){
  const extent=trunk.radius+padding;
  return Math.abs(x-trunk.x)<extent && Math.abs(z-trunk.z)<extent;
}
function blockedWorld(x,z,from) {
  if(x<bounds.minX || x>bounds.maxX || z<bounds.minZ || z>bounds.maxZ) return true;
  if(solids.some(b=>Math.abs(b.x-x)<b.w/2+.38 && Math.abs(b.z-z)<b.d/2+.38)) return true;
  return treeTrunks.some(n=>insideTrunk(n,x,z,.38) && (!from || Math.hypot(x-n.x,z-n.z)<gap(from,n)));
}
function blocked(x,z,from) {
  if(blockedWorld(x,z,from)) return true;
  return locations.some(n=>{
    if(n===trainerHome && trial) return false;
    const next=Math.hypot(n.x-x,n.z-z);
    return next<.84 && (!from || next<gap(from,n));
  });
}
function movePoint(p,dx,dz){
  if(!blocked(p.x+dx,p.z,p)) p.x+=dx;
  if(!blocked(p.x,p.z+dz,p)) p.z+=dz;
}
function movePlayer(dt){
  const x=Number(keys.has("KeyD")||keys.has("ArrowRight"))-Number(keys.has("KeyA")||keys.has("ArrowLeft"))+pad.x;
  const y=Number(keys.has("KeyS")||keys.has("ArrowDown"))-Number(keys.has("KeyW")||keys.has("ArrowUp"))+pad.y;
  const moving=Math.hypot(x,y)>.06, d=Math.max(1,Math.hypot(x,y));
  if(moving){
    const forwardX=Math.sin(yaw),forwardZ=-Math.cos(yaw);
    const vx=(x*Math.cos(yaw)-y*forwardX)/d, vz=(x*Math.sin(yaw)-y*forwardZ)/d;
    const v=cls.speed*dt*(player.furyUntil>now?1.25:1);
    movePoint(here(),vx*v,vz*v);
    avatar.g.rotation.y=Math.atan2(vx,vz);
  }
  const stride=moving?Math.sin(now*12)*.64:0, swing=Math.max(0,1-(now-player.lastSwing)*3.8);
  avatar.rig.position.y=moving?Math.abs(stride)*.14:0;
  avatar.legs[0].rotation.x=stride; avatar.legs[1].rotation.x=-stride;
  avatar.arms[0].rotation.x=-stride*.53+(cls.id==="barbaro"?-1.2*swing:0);
  avatar.arms[1].rotation.x=stride*.53-2.3*swing;
  avatar.rig.scale.setScalar(player.stealthUntil>now?.79:1);
}
function cameraFollow(smooth){
  const p=here(), dx=-Math.sin(yaw), dz=Math.cos(yaw);
  const dist=7.5*Math.cos(pitch)+1.1;
  cameraFocus.set(p.x,1.72,p.z);
  const farY=1.72+Math.sin(pitch)*7.7;
  let best=-1;
  for(const offset of cameraOffsets){
    const angle=yaw+offset;
    shoulderCamera.set(p.x-Math.sin(angle)*dist,farY,p.z+Math.cos(angle)*dist);
    const clearance=cameraClearance(cameraFocus,shoulderCamera);
    if(clearance>best){targetCamera.copy(shoulderCamera);best=clearance;}
    if(clearance*dist>=3.5) break;
  }
  targetCamera.lerp(cameraFocus,1-best);
  camera.position.lerp(targetCamera,smooth);
  const visible=cameraClearance(cameraFocus,camera.position);
  if(visible<1){
    if(gap(p,camera.position)*visible<1.7 && gap(p,targetCamera)>=1.7) camera.position.copy(targetCamera);
    else camera.position.lerp(cameraFocus,1-visible);
  }
  const space=gap(p,camera.position);
  avatar.rig.visible=space>1.15;
  const lead=Math.min(1.65,space*.22);
  camera.lookAt(p.x-dx*lead,1.72,p.z-dz*lead);
  canopyLine.set(cameraFocus,camera.position);
  for(const canopy of gardenCanopies){
    canopyLine.closestPointToPoint(canopy.center,true,canopyPoint);
    const coveringLeaves=canopyPoint.distanceTo(canopy.center)<canopy.radius;
    canopyLine.closestPointToPoint(canopy.trunkCenter,true,canopyPoint);
    const coveringTrunk=canopyPoint.distanceTo(canopy.trunkCenter)<1;
    canopy.alpha=T.MathUtils.lerp(canopy.alpha,coveringLeaves||coveringTrunk?.12:1,smooth);
    for(const leaf of canopy.foliage.children){
      leaf.material.opacity=canopy.alpha;
      leaf.material.depthWrite=canopy.alpha>.98;
    }
  }
}
function cameraClearance(origin,end){
  const distance=origin.distanceTo(end);
  const steps=Math.max(1,Math.ceil(distance/.25));
  for(let i=1;i<=steps;i++){
    const t=i/steps, x=T.MathUtils.lerp(origin.x,end.x,t), z=T.MathUtils.lerp(origin.z,end.z,t), y=T.MathUtils.lerp(origin.y,end.y,t);
    const overlaps=n=>Math.abs(x-n.x)<.66 && Math.abs(z-n.z)<.66 &&
      Math.hypot(x-n.x,z-n.z)<.66 && gap(origin,n)>.66;
    if(solids.some(b=>y<b.h+.2 && Math.abs(x-b.x)<b.w/2+.25 && Math.abs(z-b.z)<b.d/2+.25) ||
        roofs.some(b=>y+.64*(1-t)>=b.minY-.12 && y<b.h+.2 && Math.abs(x-b.x)<b.w/2+.25 && Math.abs(z-b.z)<b.d/2+.25) ||
        treeTrunks.some(n=>y<n.h+.24 && insideTrunk(n,x,z,.34) && !insideTrunk(n,origin.x,origin.z,.34)) ||
        (y<2.85 && (locations.some(n=>n!==trainerHome && overlaps(n)) ||
          (trainer.g.visible && overlaps(trainer.g.position))))){
      return Math.max(0,(i-1)/steps);
    }
  }
  return 1;
}
function updateHud(){
  const p=here(), npc=nearby(), awake=hasMagic(cls,player), region=p.z<30?"Academia Auralis":p.z<56?"Estrada do Vale":"Vila de Pedrafria";
  if(cls.id==="barbaro"){
    const fury=$("fury"), remaining=Math.ceil((player.furyUntil || 0)-now);
    const label=remaining>0?"Fúria Ancestral · "+remaining+" s · dano ×2":"Fúria · +"+Math.round(100*furyBonus(player.hp,cls.hp))+"% de dano com vida baixa";
    if(fury.textContent!==label) fury.textContent=label;
    fury.classList.toggle("active",remaining>0);
  }
  $("location").textContent=region;
  const objective=$("objective-text"), won=!!player.wonTrial && p.z<30;
  const objectiveText=trial?"Arena · "+enemies.filter(e=>e.hp>0).length+" ecos restantes":won?"✦ Vitória! Vida e mana restauradas · +15 moedas.":!awake?"I · Aprenda magia com Mestra Íria":p.z<30?"I · Treine na arena ou siga ao sul":"II · Explore Pedrafria";
  if(objective.textContent!==objectiveText) objective.textContent=objectiveText;
  $("objective").classList.toggle("victory",won);
  $("prompt").textContent=npc?"E / Ação · "+npc.name:"";
  if(player.noticeUntil<now && $("notice").textContent) $("notice").textContent="";
  for(const [selector,value,max] of [[".hp",player.hp,cls.hp],[".mp",player.mana,cls.mana]]){
    const bar=hud.querySelector(selector);
    bar.querySelector("i").style.width=(100*value/max)+"%";
    const count=Math.floor(value+1e-6)+"/"+max;
    if(bar.lastElementChild.textContent!==count) bar.lastElementChild.textContent=count;
  }
  for(const id of ["hit","spell","trap","ult"]){
    const btn=$(id),remain=Math.ceil((player.ready[id]||0)-now);
    btn.disabled=remain>0;
    const magic=id==="ult" || id==="spell";
    btn.lastElementChild.textContent=magic&&!awake?"Bloqueada":remain>0?remain+" s":id==="ult"?"Suprema":id==="spell"?"Magia":id==="trap"?"Armadilha":"Ataque";
    if(magic) btn.title=awake?(id==="ult"?cls.ultimate:cls.spell):"Aprenda magia com Mestra Íria na Academia.";
  }
  drawMap(p);
}
function drawMap(p){
  const x=v=>74+v*1.08,z=v=>13+(v+13)*1.17;
  map.fillStyle="#1a1a30";map.fillRect(0,0,148,148);
  map.fillStyle="#3e3852";map.fillRect(x(-18),z(-13),39,48);
  map.fillStyle="#625363";map.fillRect(x(-3),z(24),6.5,40);
  map.fillStyle="#50435b";map.fillRect(x(-17),z(54),37,35);
  map.fillStyle="#9183a4";
  for(const w of walls) map.fillRect(x(w.x-w.w/2),z(w.z-w.d/2),Math.max(1,w.w*1.08),Math.max(1,w.d*1.19));
  map.fillStyle=objectiveColor;
  for(const loc of locations){if(trial && loc===trainerHome) continue;map.beginPath();map.arc(x(loc.x),z(loc.z),2.5,0,Math.PI*2);map.fill();}
  map.fillStyle="#d6bcfa";map.font="9px system-ui";map.fillText("N",7,13);
  map.save();map.translate(x(p.x),z(p.z));map.rotate(Math.PI-avatar.g.rotation.y);
  map.fillStyle="#fff5d2";map.beginPath();map.moveTo(0,-6);map.lineTo(4,4);map.lineTo(-4,4);map.closePath();map.fill();map.restore();
}
function frame(ms){
  const dt=Math.min(.045,(ms-(lastFrame||ms))/1000);
  lastFrame=ms;
  if(playing){
    if(!talk.open){
      now+=dt;
      player.mana=Math.min(cls.mana,player.mana+dt*4.6);
      movePlayer(dt); updateTrial(dt);
    }
    for(let i=effects.length-1;i>=0;i--){
      const e=effects[i];e.obj.visible=now>=e.start;
      if(now>=e.end || (!talk.open && e.contact?.())){
        e.obj.removeFromParent();effects.splice(i,1);
      } else if(e.obj.visible) e.tick((now-e.start)/(e.end-e.start));
    }
    cameraFollow(Math.min(1,dt*12));
    if(sun){
      const sx=Math.round(here().x/2)*2, sz=Math.round(here().z/2)*2;
      sun.position.set(sx-34,44,sz+18);
      sun.target.position.set(sx,0,sz);
    }
    updateDamageNumbers();
    if(now-lastHud>=.07){lastHud=now;updateHud();}
    if(now-lastSave>=1.5){lastSave=now;save();}
  } else {
    camera.position.set(19+Math.sin(ms*.00017)*4,10.5,23);
    camera.lookAt(0,5,-5);
  }
  for(const c of candles) c.candle.position.y=c.base+Math.sin(ms*.0018+c.phase)*.26;
  for(const [i,pin] of pins.entries()){pin.position.y=3.15+Math.sin(ms*.0027+i)*.18;pin.rotation.y=ms*.0014+i;}
  renderer.render(scene,camera);
}
