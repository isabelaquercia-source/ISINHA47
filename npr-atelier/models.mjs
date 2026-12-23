import * as THREE from 'three';

export {studyCharacters,heroNames,heroPalettes} from './characters.mjs';

// Small original 3D sculptures, shared between material studies and their
// before/after comparisons. Every piece receives the same real NPR shaders.
export function buildHero(member,piece,g,sphere){
 const skin='#dfb18e',gold='#d9b66a';
 const p=(geo,scale,pos,color=0,rotation=null)=>piece(geo,scale,pos,color,true,rotation);
 const b=(s,pos,c=0,r=null)=>p(g.cube,s,pos,c,r);
 const ball=(s,pos,c=0,r=null)=>p(sphere,s,pos,c,r);
 const stick=(s,pos,c=0,r=null)=>p(g.cylinder,s,pos,c,r);
 // Stance, boots, waist and arms.
 for(const side of [-1,1]){
  stick([.16,.61,.17],[side*.24,.74,0],2,[0,0,side*-.06]);
  ball([.21,.15,.33],[side*.25,.36,.12],2);
 }
 if(member==='mage'){
  p(new THREE.ConeGeometry(.66,1.62,12),[1,1,.72],[0,1.13,0],0);
  p(new THREE.ConeGeometry(.32,1.4,8),[1,1,.78],[0,1.13,.30],1);
  ball([.45,.37,.28],[0,1.93,0],0);
 }else{
  ball([member==='barbarian'?.56:.45,.53,.28],[0,1.56,0],member==='barbarian'?skin:0);
  if(member!=='barbarian')ball([.33,.39,.12],[0,1.69,.23],1);
  b([.85,.12,.59],[0,1.20,.02],2);
  b([.19,.15,.08],[0,1.20,.36],gold);
  if(member==='paladin'||member==='knight')for(const side of [-1,1]){
   ball([.26,.18,.28],[side*.51,1.99,0],member==='paladin'?gold:1);
   ball([.19,.18,.18],[side*.25,.92,.12],1);
  }
 }
 for(const side of [-1,1]){
  stick([.13,.53,.14],[side*.55,1.60,.02],member==='barbarian'?skin:0,[0,0,side*.17]);
  stick([.155,.29,.16],[side*.61,1.31,.06],member==='mage'?1:2,[0,0,side*.08]);
  ball([.14,.16,.14],[side*.63,1.10,.10],skin);
 }
 stick([.14,.22,.14],[0,2.13,0],skin);
 // A readable face; the helmeted knight is the deliberate exception.
 ball([.34,.38,.30],[0,2.49,.02],member==='knight'?1:skin);
 if(member!=='knight'){
  for(const side of [-1,1]){ball([.035,.053,.025],[side*.12,2.49,.30],'#233744');b([.105,.022,.025],[side*.12,2.58,.30],2,[0,0,-side*.06]);}
  ball([.048,.053,.055],[0,2.42,.32],skin);b([.10,.016,.02],[0,2.33,.30],'#8d6358');
 }
 if(member==='paladin'){
  // White cape, gold crest and faceted kite shield.
  p(new THREE.ConeGeometry(.62,1.9,5,true),[1,1,.43],[0,1.28,-.26],1,[.08,0,0]);
  ball([.35,.20,.30],[0,2.73,-.025],gold);
  b([.07,.35,.07],[0,1.75,.36],gold);b([.28,.07,.07],[0,1.81,.36],gold);
  const shield=new THREE.Shape();shield.moveTo(-.38,.46);shield.lineTo(.38,.46);shield.lineTo(.32,-.12);shield.lineTo(0,-.48);shield.lineTo(-.32,-.12);shield.closePath();
  p(new THREE.ExtrudeGeometry(shield,{depth:.09,bevelEnabled:true,bevelSize:.035,bevelThickness:.025,bevelSegments:1,steps:1}),[1,1,1],[.71,1.30,.19],gold,[0,-.18,0]);
  b([.52,.58,.055],[.69,1.43,.30],0,[0,-.18,0]);
  b([.075,.48,.06],[.70,1.42,.36],gold);b([.33,.075,.06],[.70,1.47,.36],gold);
  b([.09,1.17,.04],[-.73,1.92,.19],1);p(g.cone,[.09,.18,.04],[-.73,2.59,.19],1);
  b([.40,.07,.12],[-.73,1.33,.19],gold);stick([.052,.34,.05],[-.73,1.12,.19],2);
 }else if(member==='archer'){
  // Hood, ponytail, fitted leather harness and an actual curved recurve bow.
  ball([.395,.42,.32],[0,2.54,-.06],0);ball([.29,.32,.12],[0,2.46,.24],skin);
  for(const side of [-1,1])ball([.035,.05,.03],[side*.105,2.48,.36],'#233744');
  ball([.15,.36,.16],[.25,2.19,-.20],2,[0,0,-.25]);
  b([.12,.94,.06],[.01,1.67,.32],2,[0,0,.65]);
  p(new THREE.ConeGeometry(.50,1.4,5,true),[1,1,.38],[0,1.59,-.23],0);
  stick([.19,.79,.18],[-.32,1.94,-.26],2,[0,0,-.18]);
  for(let i=0;i<3;i++){stick([.018,1.10,.018],[-.39+i*.10,2.25,-.28],1,[0,0,-.14]);b([.09,.20,.035],[-.46+i*.10,2.77,-.28],1,[0,0,-.14]);}
  const bow=p(new THREE.TorusGeometry(.68,.045,6,24,Math.PI*1.64),[.65,1,1],[.72,1.66,.21],1,[0,0,-Math.PI*.32]);
  stick([.012,1.15,.012],[.84,1.68,.22],1,[0,0,-.13]);
 }else if(member==='mage'){
  // Silver side locks, broad brim and very tall crooked hat.
  for(const side of [-1,1])ball([.13,.31,.17],[side*.28,2.37,-.02],1,[0,0,side*.1]);
  stick([.61,.10,.48],[0,2.80,0],0,[0,0,-.06]);
  p(new THREE.ConeGeometry(.47,.99,9),[1,1,.82],[.04,3.25,-.03],0,[0,0,-.13]);
  stick([.46,.09,.39],[0,2.90,0],1,[0,0,-.06]);
  p(g.crystal,[.12,.16,.07],[0,2.89,.39],'#84ddd6');
  stick([.045,2.58,.045],[.77,1.57,.07],2,[0,0,-.04]);
  p(g.crystal,[.20,.33,.17],[.83,2.95,.07],'#91e3d4',[0,.25,.15]);
  b([.40,.09,.32],[-.72,1.30,.20],2,[0,0,.15]);b([.34,.10,.27],[-.72,1.36,.20],1,[0,0,.15]);
  for(let i=0;i<3;i++)ball([.025,.025,.025],[-.70+i*.11,1.72+i*.09,.24],'#a5e7d2');
 }else if(member==='barbarian'){
  // Broad bare chest, fur shoulder pads, beard and a double-headed battle axe.
  for(const side of [-1,1]){ball([.31,.25,.31],[side*.47,2.00,-.01],1);ball([.22,.22,.17],[side*.24,1.74,.22],skin);}
  b([.13,1.0,.08],[0,1.70,.31],2,[0,0,.72]);
  ball([.37,.23,.32],[0,2.75,-.02],2);
  for(let i=0;i<5;i++)p(g.cone,[.12,.27,.13],[-.26+i*.13,2.91,-.02],2,[0,0,(i-2)*-.20]);
  p(g.cone,[.27,.42,.18],[0,2.22,.19],2,[0,0,Math.PI]);
  for(const side of [-1,1])stick([.23,.15,.22],[side*.25,.62,.02],1);
  stick([.06,2.1,.06],[.79,1.62,.12],2,[0,0,-.10]);
  for(const side of [-1,1])p(g.cone,[.39,.65,.10],[.88+side*.18,2.50,.12],1,[0,0,side*Math.PI/2]);
  b([.16,.59,.23],[.87,2.50,.12],2,[0,0,-.1]);
 }else{
  // Knight: closed steel helmet, black visor, red plume and a long sword.
  p(new THREE.ConeGeometry(.60,1.9,5,true),[1,1,.36],[0,1.31,-.28],0);
  b([.59,.18,.12],[0,2.51,.27],2);for(const side of [-1,1])b([.17,.035,.03],[side*.15,2.54,.345],1);
  b([.11,.43,.12],[0,2.36,.28],1);ball([.36,.15,.31],[0,2.80,0],1);
  ball([.14,.33,.17],[0,3.00,-.04],'#b85c66',[.4,0,0]);ball([.14,.20,.26],[0,3.09,-.20],'#b85c66');
  b([.11,1.30,.07],[-.76,1.83,.16],1);p(g.cone,[.11,.20,.07],[-.76,2.57,.16],1);
  b([.42,.08,.14],[-.76,1.19,.16],gold);stick([.055,.33,.055],[-.76,.99,.16],2);
  p(g.cylinder,[.40,.12,.47],[.69,1.44,.18],1,[Math.PI/2,0,0]);p(g.cylinder,[.31,.13,.37],[.69,1.44,.25],0,[Math.PI/2,0,0]);
  ball([.10,.11,.08],[.69,1.44,.36],gold);
 }
}
