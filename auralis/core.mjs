export const classes = [
  {id:"mago", name:"Mago", icon:"✦", accent:"#c5a0ff", role:"Arcanista elemental", desc:"Cajado de fogo, gelo e raio. Grande poder mágico, pouca vida.", stats:[67,24,100,58,40], hp:80, speed:6.2, mana:120, innate:true, range:22, damage:24, ultimate:"Tempestade Arcana", spell:"Fogo / Gelo / Raio", ultCost:60},
  {id:"paladino", name:"Paladino", icon:"☀", accent:"#ffcf81", role:"Tanque sagrado", desc:"Espada e escudo de luz. Cura e protege quem luta ao seu lado.", stats:[66,91,81,45,84], hp:168, speed:5.6, mana:100, innate:true, range:4.2, damage:23, ultimate:"Julgamento do Alvorecer", spell:"Luz curativa", ultCost:50},
  {id:"cavaleiro", name:"Cavaleiro", icon:"♜", accent:"#a9caff", role:"Líder da vanguarda", desc:"Espada e escudo. Vida e defesa altas; aprende Luz e Proteção.", stats:[76,100,20,47,93], hp:186, speed:5.8, mana:85, innate:false, range:4.3, damage:29, ultimate:"Muralha do Alvorecer", spell:"Luz / Proteção", ultCost:45},
  {id:"arqueiro", name:"Arqueiro", icon:"➶", accent:"#a9ddb9", role:"Atirador furtivo", desc:"Arco e armadilhas. Aprende Natureza e Precisão e desbloqueia flechas de fogo, gelo e luz.", stats:[84,40,28,100,57], hp:114, speed:7.5, mana:100, innate:false, range:30, damage:28, ultimate:"Chuva de Mil Flechas", school:"Natureza e Precisão", spell:"Flechas de Fogo / Gelo / Luz", ultCost:55},
  {id:"barbaro", name:"Bárbaro", icon:"⟐", accent:"#f5a197", role:"Fúria do clã", desc:"Machado de duas mãos. Fica mais feroz ao perder vida; aprende Fogo e Fúria.", stats:[100,55,15,58,100], hp:200, speed:6.3, mana:85, innate:false, range:5.3, damage:37, ultimate:"Fúria Ancestral", spell:"Fogo / Fúria", ultCost:40},
];

export const elements = {
  fire:{name:"Fogo",color:0xff813d,damage:41},
  ice:{name:"Gelo",color:0x8de5ff,damage:28,slow:3},
  lightning:{name:"Raio",color:0xe9a3ff,damage:36},
  light:{name:"Luz",color:0xffdf97,damage:32},
};
export const rotations = {mago:["fire","ice","lightning"],arqueiro:["fire","ice","light"]};
export const trapHint = "Tecla T ou botão Armadilha: arma uma armadilha que causa dano e desacelera inimigos, e deixa você em furtividade por 3 segundos.";
export function magicTraining(cls){
  const school=cls.school || cls.spell.replace(" / "," e ");
  const magic=cls.id==="arqueiro"?school+" · flechas de "+rotations.arqueiro.map(id=>elements[id].name.toLowerCase()).join(", ").replace(/, ([^,]+)$/," e $1"):school;
  return {lesson:"Sua vocação: "+magic+"."+(cls.id==="arqueiro"?" "+trapHint:""),notice:"Magia aprendida · "+magic};
}
export const locations = [
  {id:"academia", x:-9,z:7, name:"Mestra Íria · Academia", text:"Bem-vindo à Academia Auralis. Os círculos do pátio despertam a sua magia. Olhando para o castelo, a arena de treino fica à direita; pelo portão ao sul, a estrada leva à Vila de Pedrafria."},
  {id:"treino", x:9,z:13, name:"Sentinela Neral · Arena", text:"Treine nos alvos ou enfrente três ecos arcanos. Lutarei ao seu lado. A vitória repõe vida e mana; se cair, você volta para o pátio."},
  {id:"mercado", x:-13,z:65, name:"Mercado · Sera", text:"Bem-vindo ao mercado de Pedrafria! Escolha uma ração ou um pão para o caminho."},
  {id:"ferreiro", x:13,z:59, name:"Ferreiro · Brenor", text:"Uma boa arma merece um bom fio. Posso aprimorar o seu equipamento e aumentar o dano dos seus ataques."},
  {id:"pocoes", x:9,z:79, name:"Loja de Poções · Maelis", text:"Minhas poções são feitas com ervas do jardim da Academia. Uma delas repõe sua vida e sua mana."},
];
export const spawn = {x:0,z:16,yaw:0};
export const bounds = {minX:-48,maxX:48,minZ:-23,maxZ:94};
export const saveKey = "auralis-v1";
export const startingCoins = 40;
export const shops = {
  mercado:[
    {id:"racao",name:"Ração de Pedrafria",price:8,desc:"+35 de vida",hp:35},
    {id:"pao",name:"Pão do vale",price:4,desc:"+15 de vida",hp:15},
  ],
  ferreiro:[
    {id:"pedra",name:"Pedra de amolar",price:20,desc:"+20% de dano básico permanente",forge:true},
    {id:"placa",name:"Placa de proteção",price:10,desc:"Protege por 15 segundos",ward:15},
  ],
  pocoes:[
    {id:"vigor",name:"Poção de vigor",price:16,desc:"Restaura vida e mana",hp:Infinity,mana:Infinity},
    {id:"mana",name:"Poção de mana",price:8,desc:"+40 de mana",mana:40},
  ],
};
const goods=Object.values(shops).flat();
const count=(value,fallback=0)=>Number.isSafeInteger(value) && value>=0 ? value : fallback;

export function fromSave(raw) {
  try {
    const value = JSON.parse(raw);
    if (!value || !classes.some(cls => cls.id === value.classId) || typeof value.name !== "string" || !value.name.trim()) return null;
    const x = Number.isFinite(value.x) ? Math.min(bounds.maxX,Math.max(bounds.minX,value.x)) : spawn.x;
    const z = Number.isFinite(value.z) ? Math.min(bounds.maxZ,Math.max(bounds.minZ,value.z)) : spawn.z;
    const stock={};
    for(const {id} of goods) if(count(value.stock?.[id])) stock[id]=value.stock[id];
    return {name:value.name.trim().slice(0,24),classId:value.classId,x,z,yaw:Number.isFinite(value.yaw) ? value.yaw : spawn.yaw,learned:value.learned === true,forge:value.forge === true,coins:count(value.coins,startingCoins),stock};
  } catch {
    return null;
  }
}

export function shopAction(player, cls, item, action, now){
  const owned=player.stock[item.id] || 0, resale=Math.floor(item.price/2);
  if(action==="buy"){
    if(item.forge && player.forge) return {message:"Equipamento já aprimorado."};
    if(player.coins<item.price) return {message:"Moedas insuficientes."};
    player.coins-=item.price; player.stock[item.id]=owned+1;
    return {changed:true,message:"Comprado: "+item.name+"."};
  }
  if(!owned) return {message:"Você não tem este item."};
  if(action==="sell"){
    player.coins+=resale; player.stock[item.id]=owned-1;
    return {changed:true,message:"Vendido: "+item.name+"."};
  }
  if(item.forge && player.forge) return {message:"Equipamento já aprimorado."};
  const life=item.hp ? Math.min(cls.hp-player.hp,item.hp) : 0;
  const mana=item.mana ? Math.min(cls.mana-player.mana,item.mana) : 0;
  if(!life && !mana && !item.forge && !item.ward){
    return {message:item.hp && item.mana?"Vida e mana cheias":item.hp?"Vida cheia":"Mana cheia"};
  }
  player.hp+=life; player.mana+=mana;
  if(item.forge) player.forge=true;
  if(item.ward) extendWard(player,item.ward,now);
  player.stock[item.id]=owned-1;
  const restored=[life && "+"+Math.ceil(life)+" de vida",mana && "+"+Math.ceil(mana)+" de mana"].filter(Boolean).join(" · ");
  return {changed:true,message:item.name+" · "+(restored || item.desc)};
}

export function hasMagic(cls, player) { return cls.innate || player.learned; }

export function inTrialCourt({x,z}) { return x>=-17 && x<=17 && z>=-10 && z<=25; }

export function joystickVector(x,y){
  const length=Math.hypot(x,y), deadzone=.18;
  if(length<=deadzone) return {x:0,y:0};
  const scale=(Math.min(length,1)-deadzone)/(1-deadzone)/length;
  return {x:x*scale,y:y*scale};
}

export function furyBonus(hp,maxHp){return (1-Math.max(0,Math.min(hp,maxHp))/maxHp)*.65;}

export function attackDamage(cls, player, now) {
  return Math.round(cls.damage * (player.forge ? 1.2 : 1) * (cls.id === "barbaro" ? (1+furyBonus(player.hp,cls.hp)) * (player.furyUntil > now ? 2 : 1) : 1));
}

export function extendWard(target, seconds, now){
  target.wardUntil=Math.max(target.wardUntil || 0,now+seconds);
}

export function healingWard(targets, playerMaxHp, now){
  let healed=false;
  for(const target of targets){
    const maxHp=target.maxHp ?? playerMaxHp;
    if(target.hp<maxHp){
      target.hp=Math.min(maxHp,target.hp+35);
      healed=true;
    }
    extendWard(target,4,now);
  }
  return healed;
}

export function strike(target, amount, now) {
  if (target.stealthUntil > now || target.furyUntil > now) return {damage:0, reflected:0};
  if (target.shieldUntil > now) return {damage:0, reflected:amount};
  const damage = Math.round(amount * (target.wardUntil > now ? .45 : 1) * (1 - (target.defense || 0) * .004));
  target.hp = Math.max(0,target.hp - damage);
  return {damage, reflected:0};
}
