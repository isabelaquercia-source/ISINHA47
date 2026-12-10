export const SAVE_KEY = 'guardia-eldoria-v1';
export const SPELLS = [
  { name: 'Bola de fogo', mana: 16, cooldown: .65, duration: 0 },
  { name: 'Escudo', mana: 24, cooldown: 9, duration: 6 },
  { name: 'Luz estelar', mana: 10, cooldown: 4, duration: 18 },
  { name: 'Levitar', mana: 28, cooldown: 12, duration: 7 },
];
export const QUESTS = [
  { id: 'flowers', npc: 'Elara', role: 'Herbalista da vila', title: 'Um presente de confiança', goal: 3, item: 'flores da lua', reward: 'A confiança de Auri', x: -8, z: 24, text: 'Auri não é um monstro, Lyra. É o último dragão do vale. Leve a ele um presente da nossa terra: três flores da lua crescem na orla da floresta, ao oeste. Traga-as para mim e prepararei uma oferenda.' },
  { id: 'shadows', npc: 'Borin', role: 'Ferreiro de Eldoria', title: 'Sombras nas ruínas', goal: 3, item: 'sombras dispersadas', reward: 'Bênção de vitalidade', x: 13, z: 20, text: 'As ruínas a leste foram tomadas por três sombras. Sua bola de fogo pode dispersá-las. Mantenha distância, proteja-se com o escudo e volte quando o caminho estiver seguro.' },
  { id: 'crystals', npc: 'Liora', role: 'Guardiã das estrelas', title: 'Fragmentos do céu', goal: 3, item: 'cristais estelares', reward: 'Mana restaurada e uma lenda', x: 4, z: 37, text: 'Três cristais caíram nos caminhos da montanha ao nordeste. Sua luz ainda pulsa. Recolha-os e traga-os de volta. Dizem que, com um dragão como amigo, a luz estelar pode reacender o farol do castelo.' },
];
export function freshState(){return {version:1,x:0,z:46,health:100,mana:100,quests:[0,0,0],counts:[0,0,0],collected:[],defeated:[],bonded:false,beacon:false,time:70};}
export function restoreState(raw){
  const s=freshState();
  try{const v=typeof raw==='string'?JSON.parse(raw):raw;if(!v||v.version!==1)return s;
    for(const key of ['x','z'])if(Number.isFinite(v[key])&&Math.abs(v[key])<=245)s[key]=v[key];
    for(const key of ['health','mana'])if(Number.isFinite(v[key]))s[key]=Math.max(key==='health'?1:0,Math.min(100,v[key]));
    s.quests=[0,1,2].map(i=>[0,1,2].includes(v.quests?.[i])?v.quests[i]:0);
    s.collected=Array.isArray(v.collected)?[...new Set(v.collected.filter(x=>/^(flower|crystal)-[0-2]$/.test(x)))]:[];
    s.defeated=Array.isArray(v.defeated)?[...new Set(v.defeated.filter(x=>Number.isInteger(x)&&x>=0&&x<3))]:[];
    s.counts=[s.collected.filter(x=>x.startsWith('flower')).length,s.defeated.length,s.collected.filter(x=>x.startsWith('crystal')).length];
    s.bonded=Boolean(v.bonded)&&s.quests[0]===2;s.beacon=Boolean(v.beacon)&&s.bonded;
    if(Number.isFinite(v.time))s.time=((v.time%420)+420)%420;
  }catch{}return s;
}
export function collect(s,id){if(s.collected.includes(id)||! /^(flower|crystal)-[0-2]$/.test(id))return false;s.collected.push(id);s.counts[id.startsWith('flower')?0:2]++;return true;}
export function defeat(s,id){if(!Number.isInteger(id)||id<0||id>2||s.defeated.includes(id))return false;s.defeated.push(id);s.counts[1]++;return true;}
export function finishQuest(s,index){if(s.quests[index]!==1||s.counts[index]<3)return false;s.quests[index]=2;s.health=100;s.mana=100;return true;}
export function castSpell(s,timers,index){const spell=SPELLS[index];if(!spell||timers[index]>0||s.mana<spell.mana)return false;s.mana-=spell.mana;timers[index]=spell.cooldown;return true;}
export function hurt(s,damage,shielded){if(shielded)return false;s.health=Math.max(0,s.health-damage);return true;}
export function groundHeight(x,z){
  let y=1.5+Math.sin(x*.023)*2.6+Math.cos(z*.025)*2+Math.sin(x*.06+z*.025)*.8;
  y+=67*Math.exp(-((x-104)**2+(z+105)**2)/2500);
  y+=27*Math.exp(-((x+150)**2+(z+158)**2)/3100);
  y+=17*Math.exp(-((x-175)**2+(z-120)**2)/3500);
  const village=Math.exp(-(x*x+(z-28)**2)/1100);y=y*(1-village)+2.2*village;
  const castle=Math.exp(-((x+24)**2+(z+73)**2)/680);y=y*(1-castle)+7*castle;
  const riverX=-82+Math.sin(z*.023)*13;const river=Math.exp(-((x-riverX)**2)/80);y=y*(1-river)-1.5*river;
  return y;
}
export function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
