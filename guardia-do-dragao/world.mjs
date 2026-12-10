import * as THREE from './vendor/three.module.min.js';
import {groundHeight,QUESTS} from './core.mjs';

export function createWorld(scene){
  const solids=[],platforms=[],torches=[],pickups=[],enemies=[],npcs=[];
  const materials=new Map();
  function mat(color,extra={}){const key=color+JSON.stringify(extra);if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness:.9,flatShading:true,...extra}));return materials.get(key);}
  const geo={box:new THREE.BoxGeometry(1,1,1),cone:new THREE.ConeGeometry(1,1,6),sphere:new THREE.IcosahedronGeometry(1,0),cyl:new THREE.CylinderGeometry(1,1,1,8)};
  function mesh(type,color,x,y,z,sx=1,sy=1,sz=1,parent=scene,extra={}){const m=new THREE.Mesh(geo[type],mat(color,extra));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function box(color,x,y,z,sx,sy,sz,parent=scene){return mesh('box',color,x,y,z,sx,sy,sz,parent);}
  function group(x,z,y=groundHeight(x,z)){const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);return g;}
  function solid(x,z,w,d,y,h){solids.push({x,z,w,d,y,h});}
  function label(text,color='#efd498',size=24){const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');ctx.font=`${size}px Georgia`;ctx.textAlign='center';ctx.shadowColor='#051b25';ctx.shadowBlur=8;ctx.fillStyle=color;ctx.fillText(text,128,40);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));s.scale.set(8,2,1);return s;}
  // A colored, faceted heightfield, built once and shared by walking and flight physics.
  const terrain=new THREE.PlaneGeometry(520,520,130,130);terrain.rotateX(-Math.PI/2);
  const p=terrain.attributes.position,colors=[];const color=new THREE.Color();
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=groundHeight(x,z);p.setY(i,y);const n=Math.sin(x*1.7+z*.8)*.035;
    color.set(y>48?'#929f91':y>29?'#748e75':'#789d65');color.offsetHSL(n,n*.2,n*.8);colors.push(color.r,color.g,color.b);}
  terrain.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();
  const land=new THREE.Mesh(terrain,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));land.receiveShadow=true;scene.add(land);
  // River follows the heightfield's carved channel.
  const rv=[],ri=[];for(let i=0;i<=150;i++){const z=-260+i*520/150,x=-82+Math.sin(z*.023)*13;rv.push(x-5,-.48,z,x+5,-.48,z);if(i<150){const a=i*2;ri.push(a,a+2,a+1,a+1,a+2,a+3);}}
  const riverGeo=new THREE.BufferGeometry();riverGeo.setAttribute('position',new THREE.Float32BufferAttribute(rv,3));riverGeo.setIndex(ri);riverGeo.computeVertexNormals();
  const river=new THREE.Mesh(riverGeo,mat('#5caaa5',{metalness:.22,roughness:.28,transparent:true,opacity:.87}));scene.add(river);
  const waterLines=[];for(let i=0;i<28;i++){const z=i*17-230,x=-82+Math.sin(z*.023)*13;waterLines.push(box('#bbdbba',x,-.42,z,1.8,.02,.12));}
  // Deterministic placement makes saves and maps consistent.
  let seed=8471;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
  const dummy=new THREE.Object3D();
  function instances(geometry,material,transforms){const m=new THREE.InstancedMesh(geometry,material,transforms.length);transforms.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.scale.set(v.sx,v.sy,v.sz);dummy.rotation.set(0,v.r||0,0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
  const trunks=[],leaves=[],tips=[];
  for(let i=0;i<370;i++){const x=rand()*470-235,z=rand()*470-235;if((Math.abs(x)<27&&z>-5&&z<65)||Math.hypot(x+24,z+73)<40||Math.hypot(x-104,z+105)<20||Math.abs(x-(-82+Math.sin(z*.023)*13))<9||Math.hypot(x-58,z-15)<20)continue;
    const y=groundHeight(x,z),s=.7+rand()*1.1;if(y>44)continue;trunks.push({x,y:y+2*s,z,sx:.45*s,sy:4*s,sz:.45*s});leaves.push({x,y:y+5*s,z,sx:2.7*s,sy:6*s,sz:2.7*s,r:rand()*6});tips.push({x,y:y+7*s,z,sx:1.9*s,sy:4.5*s,sz:1.9*s,r:rand()*6});}
  instances(geo.cyl,mat('#76593d'),trunks);instances(geo.cone,mat('#376952'),leaves);instances(geo.cone,mat('#55885d'),tips);
  const rocks=[];for(let i=0;i<110;i++){const x=rand()*470-235,z=rand()*470-235,s=.6+rand()*2;if(Math.hypot(x,z-30)<28||Math.hypot(x+24,z+73)<32)continue;rocks.push({x,y:groundHeight(x,z)+s*.4,z,sx:s,sy:s*.7,sz:s*1.2,r:rand()*6});}instances(geo.sphere,mat('#879481'),rocks);
  // Roads are short segments laid along the terrain rather than floating planes.
  function road(ax,az,bx,bz,width=3,color='#b6ad7c'){const length=Math.hypot(bx-ax,bz-az),n=Math.ceil(length/2);for(let i=0;i<n;i++){const t=(i+.5)/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t;const m=box(color,x,groundHeight(x,z)+.06,z,width,.1,length/n+1);m.rotation.y=Math.atan2(bx-ax,bz-az);}}
  road(0,65,0,-47,3.5);road(-15,29,20,29,3);road(-18,29,-68,35);road(3,7,48,10);road(45,4,78,-47,2.1);road(78,-47,105,-101,1.8);
  // Village homes: plaster, timber framing, warm windows and deep red roofs.
  function house(x,z,w=7,d=6,rotation=0){const y=groundHeight(x,z),g=group(x,z);g.rotation.y=rotation;box('#d4c5a0',0,2.5,0,w,5,d,g);box('#756047',0,.2,0,w+.3,.4,d+.3,g);
    for(const xx of [-w/2+.15,w/2-.15])box('#69523c',xx,2.6,-d/2-.04,.23,5.1,.18,g);
    box('#6d543a',0,4.5,d/2+.05,w,.22,.18,g);box('#6d543a',0,2.4,d/2+.05,w,.2,.18,g);
    const roof=new THREE.Mesh(new THREE.CylinderGeometry(0,1,1,4),mat('#965d4a'));roof.position.y=6.1;roof.rotation.y=Math.PI/4;roof.scale.set((w+1)*.78,3.1,(d+1)*.78);roof.castShadow=true;g.add(roof);
    box('#6a503c',0,1.45,d/2+.08,1.45,2.6,.15,g);mesh('sphere','#deb86b',.44,1.5,d/2+.2,.08,.08,.08,g);
    for(const xx of [-w*.3,w*.3]){box('#665a3d',xx,2.9,d/2+.11,1.2,1.4,.15,g);box('#edc782',xx,2.9,d/2+.2,.9,1.1,.05,g);box('#756047',xx,2.9,d/2+.24,.08,1.1,.08,g);box('#756047',xx,2.9,d/2+.24,.9,.09,.08,g);}
    box('#8c8974',w*.25,6.6,-d*.2,.85,3,.85,g);solid(x,z,rotation?d:w,rotation?w:d,y,5.2);return g;}
  house(-15,16,8,7,-.12);house(16,8,8,7,.05);house(-15,39,7,6,.08);house(19,40,9,7,-.12);house(-1,3,7,6);house(32,24,7,6,.5);
  // A well and small market.
  const well=group(0,26);mesh('cyl','#a8a68c',0,.8,0,1.5,1.6,1.5,well);mesh('cyl','#324d4b',0,1.62,0,1.1,.08,1.1,well);for(const x of [-1.7,1.7])box('#77583a',x,2.2,0,.2,3.8,.2,well);box('#8b5d43',0,4,0,4,.25,2.7,well);
  const stall=group(12,29);box('#8d6742',0,1.1,0,4,2,1.8,stall);for(const x of [-2,2])box('#795337',x,2.4,0,.15,4.8,.15,stall);for(let i=0;i<6;i++)box(i%2?'#d5bf85':'#a76d58',-1.75+i*.7,4.6,0,.7,.15,3,stall);
  for(let i=0;i<7;i++)mesh('sphere',i%2?'#b08343':'#9a5d45',-1.5+i*.48,2.3,0,.27,.28,.27,stall);
  // The castle has real walkable tower tops and an open gate.
  const cx=-24,cz=-73,cy=groundHeight(cx,cz),castle=group(cx,cz,cy);
  box('#8e9d8c',0,.5,0,43,1,36,castle);platforms.push({x:cx,z:cz,w:43,d:36,y:cy+1});
  for(const xx of [-18,18]){box('#a4b09b',xx,7,0,2.5,14,31,castle);solid(cx+xx,cz,2.5,31,cy,14);}
  box('#a6b19c',0,7,-15,36,14,2.5,castle);solid(cx,cz-15,36,2.5,cy,14);
  for(const xx of [-12,12]){box('#a6b19c',xx,7,15,12,14,2.5,castle);solid(cx+xx,cz+15,12,2.5,cy,14);}box('#a9b49e',0,12,15,12,4,2.5,castle);
  for(let i=-8;i<=8;i++){for(const zz of [-15,15])box('#adb89e',i*2,14.8,zz,1,1.6,2.9,castle);}
  const towerPositions=[[-18,-15],[18,-15],[-18,15],[18,15]];
  for(const [xx,zz] of towerPositions){mesh('cyl','#b4bea6',xx,8.6,zz,4.4,17.2,4.4,castle);mesh('cyl','#c0c6ab',xx,17,zz,4.8,1,4.8,castle);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;box('#bdc6aa',xx+Math.sin(a)*4.3,18,zz+Math.cos(a)*4.3,1.5,1.8,1.5,castle);}
    box('#3f6260',xx,11,zz+4.3,.8,2.4,.2,castle);solid(cx+xx,cz+zz,7,7,cy,17.3);platforms.push({x:cx+xx,z:cz+zz,w:8.5,d:8.5,y:cy+17.5});
    const flag=group(cx+xx,cz+zz,cy+18);box('#786548',0,3,0,.14,6,.14,flag);box('#8c626f',1.3,4.8,0,2.6,1.5,.05,flag);}
  box('#adb7a0',0,10,-4,14,20,13,castle);solid(cx,cz-4,14,13,cy,20);mesh('cone','#4d7972',0,24,-4,11,9,10,castle);
  for(const xx of [-4,0,4])box('#e1c58a',xx,12,2.56,1,2.8,.1,castle);
  // Beacon atop the southeast landing tower.
  const beacon=group(cx+18,cz+15,cy+17.5);mesh('cyl','#877a59',0,.5,0,.85,1,.85,beacon);const beaconCrystal=mesh('sphere','#e7cd8b',0,1.8,0,.55,.9,.55,beacon,{emissive:'#c6a65c',emissiveIntensity:.2});
  const beaconLight=new THREE.PointLight('#ffe2a1',0,55,1.5);beaconLight.position.y=4;beacon.add(beaconLight);
  // A wooden bridge across the river.
  const bridgeX=-82+Math.sin(35*.023)*13,bridgeY=1.7;box('#9c8158',bridgeX,bridgeY,35,19,.55,4);platforms.push({x:bridgeX,z:35,w:19,d:4,y:bridgeY+.3});
  for(const zz of [32.9,37.1]){box('#8d754d',bridgeX,bridgeY+1.8,zz,19,.2,.2);for(let i=-4;i<=4;i++)box('#7a6546',bridgeX+i*2,bridgeY+.8,zz,.17,2.4,.17);}
  // Remnants of an old sanctuary in the eastern meadow.
  const ruins=group(58,15);for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.sin(a)*9,z=Math.cos(a)*9;mesh('cyl','#929588',x,2.5,z,.9,5+(i%2)*2,.9,ruins);box('#a3a492',x,5.2+(i%2)*2,z,2.5,.6,2.5,ruins);}
  const rune=mesh('cyl','#8c7f8b',0,.15,0,5,.3,5,ruins,{emissive:'#7c548a',emissiveIntensity:.3});
  // Torch flames animate and become brighter as the sun sets.
  function torch(x,z,y=groundHeight(x,z)){const g=group(x,z,y);box('#705337',0,1.3,0,.18,2.6,.18,g);mesh('cyl','#675b42',0,2.5,0,.35,.3,.35,g);const flame=mesh('sphere','#ffcd72',0,2.9,0,.24,.6,.24,g,{emissive:'#ff9c3d',emissiveIntensity:2});const light=new THREE.PointLight('#ffc16b',0,13,2);light.position.y=3.1;g.add(light);torches.push({flame,light});}
  [[-5,40],[6,11],[-29,-54],[-19,-54],[15,34],[-14,27]].forEach(([x,z])=>torch(x,z));
  function humanoid(color='#657da0',mage=false){const g=new THREE.Group();mesh('cone',color,0,1.15,0,.62,1.65,.5,g);mesh('sphere','#e2b89b',0,2.25,0,.36,.4,.33,g);mesh('sphere','#664b43',0,2.47,.05,.38,.22,.32,g);
    const arms=[];for(const sign of [-1,1]){const arm=new THREE.Group();arm.position.set(sign*.5,1.75,0);mesh('cyl',color,0,-.35,0,.14,.75,.14,arm);mesh('sphere','#e2b89b',0,-.8,0,.15,.16,.15,arm);g.add(arm);arms.push(arm);}
    const legs=[];for(const sign of [-1,1]){const l=new THREE.Group();l.position.set(sign*.21,.7,0);mesh('cyl','#453f46',0,-.3,0,.15,.65,.15,l);box('#4d4039',0,-.6,-.08,.32,.23,.5,l);g.add(l);legs.push(l);}
    if(mage){mesh('cone','#5a718e',0,2.95,0,.58,1.12,.58,g);mesh('cyl','#d0b985',0,2.53,0,.42,.08,.42,g);const cape=mesh('cone','#455f7d',0,1.15,.25,.68,1.65,.25,g);cape.rotation.x=-.15;const staff=box('#8a6c48',.7,1.15,-.18,.08,2.5,.08,g);const orb=mesh('sphere','#a6e0d2',.7,2.57,-.18,.17,.2,.17,g,{emissive:'#72c9ce',emissiveIntensity:1.5});g.userData.orb=orb;g.userData.staff=staff;}
    g.userData.arms=arms;g.userData.legs=legs;return g;}
  const player=humanoid('#68859b',true);scene.add(player);
  for(let i=0;i<QUESTS.length;i++){const q=QUESTS[i],g=humanoid(['#98a575','#a87958','#9884a7'][i]);g.position.set(q.x,groundHeight(q.x,q.z),q.z);g.rotation.y=.2+i;scene.add(g);const name=label(q.npc);name.position.y=3.5;g.add(name);const marker=label('◇','#f6d687',40);marker.position.y=4.7;g.add(marker);npcs.push({group:g,marker,index:i,...q});}
  const flowerPositions=[[-32,28],[-41,15],[-49,35]],crystalPositions=[[69,-40],[82,-62],[96,-83]];
  for(const [type,positions,color] of [['flower',flowerPositions,'#c6cefc'],['crystal',crystalPositions,'#94e9e0']]){
    positions.forEach(([x,z],i)=>{const g=group(x,z);if(type==='flower'){mesh('cyl','#60885f',0,.5,0,.06,1,.06,g);for(let j=0;j<5;j++){const a=j*Math.PI*2/5;mesh('sphere',color,Math.sin(a)*.28,1,Math.cos(a)*.28,.22,.12,.22,g,{emissive:'#a6a6e9',emissiveIntensity:.6});}mesh('sphere','#f4d686',0,1.08,0,.13,.13,.13,g);}else{mesh('sphere',color,0,1,0,.5,1,.5,g,{emissive:'#66bdc7',emissiveIntensity:.6});mesh('sphere',color,.45,.5,.2,.25,.6,.25,g);}
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.8,.035,4,24),mat(color,{emissive:color,emissiveIntensity:.5}));ring.rotation.x=Math.PI/2;ring.position.y=.15;g.add(ring);const marker=label('✧',color,38);marker.position.y=3;g.add(marker);pickups.push({id:`${type}-${i}`,type,group:g,x,z,baseY:g.position.y});});}
  for(let i=0;i<3;i++){const x=50+i*7,z=12+(i%2)*10,g=group(x,z);mesh('sphere','#4e3b62',0,1,0,.8,1.1,.65,g,{emissive:'#412253',emissiveIntensity:.4});mesh('sphere','#5d476b',0,2,0,.48,.5,.45,g);for(const s of [-1,1]){mesh('sphere','#dcb4f5',s*.18,2.1,-.4,.08,.08,.08,g,{emissive:'#c09ae9',emissiveIntensity:2});box('#524362',s*.8,1.4,0,.22,1.3,.25,g);}enemies.push({id:i,group:g,x,z,homeX:x,homeZ:z,health:2,attack:0,phase:rand()*6});}
  // Auri is an articulated model, not a static silhouette.
  function dragon(){const g=new THREE.Group(),teal='#487f78',dark='#315f5a',gold='#c4ac76';
    mesh('sphere',teal,0,2.6,0,1.6,1.6,3.1,g);mesh('sphere','#b9b187',0,2,-1,1.1,1.05,2.1,g);const neck=mesh('cone',teal,0,4,-2.3,1,3.3,1,g);neck.rotation.x=-.5;
    mesh('sphere',teal,0,5.5,-3.4,1.1,.9,1.4,g);mesh('sphere',teal,0,5.1,-4.4,.85,.5,1.2,g);box('#31554f',0,4.92,-4.8,1.4,.12,1.3,g);
    for(const s of [-1,1]){mesh('sphere','#efd08a',s*.86,5.7,-3.85,.2,.21,.17,g,{emissive:'#b47a2b',emissiveIntensity:.5});mesh('sphere','#183b37',s*.92,5.71,-3.97,.06,.14,.08,g);const horn=mesh('cone',gold,s*.72,6.6,-2.8,.24,1.8,.24,g);horn.rotation.z=s*-.3;horn.rotation.x=.4;mesh('cone',gold,s*.95,5.65,-2.65,.4,1.4,.4,g).rotation.z=s*-1;}
    for(let i=0;i<5;i++)mesh('cone',gold,0,4.1-i*.12,-1+i*.75,.3,.8,.3,g);
    const tail=new THREE.Group();tail.position.set(0,2.4,2.2);for(let i=0;i<6;i++){const part=mesh('cone',teal,Math.sin(i*.4)*.3,-i*.12,i*.9,.7-i*.09,1.7,.7-i*.09,tail);part.rotation.x=Math.PI/2+.12;}mesh('cone',gold,.3,-.5,5.3,.6,1.3,.2,tail).rotation.x=Math.PI/2;g.add(tail);
    for(const s of [-1,1])for(const z of [-1.5,1.6]){mesh('cyl',dark,s*1.1,1.1,z,.35,2.2,.35,g);mesh('sphere',teal,s*1.2,.25,z-.35,.5,.3,.75,g);for(let i=0;i<3;i++)mesh('cone',gold,s*1.2+(i-1)*.23,.2,z-.96,.11,.4,.11,g).rotation.x=-Math.PI/2;}
    const wings=[];for(const s of [-1,1]){const wing=new THREE.Group();wing.position.set(s*1.1,3.3,.1);const vertices=new Float32Array([0,0,0,s*3,2,-1.8,s*7,.4,.3,s*5,-.2,1.6,s*3,-.6,2.1,s*1.5,-.5,2.5]);const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(vertices,3));geometry.setIndex([0,1,2,0,2,3,0,3,4,0,4,5]);geometry.computeVertexNormals();const membrane=new THREE.Mesh(geometry,mat('#b6a275',{side:THREE.DoubleSide,roughness:.85}));membrane.castShadow=true;wing.add(membrane);
      for(const end of [[s*3,2,-1.8],[s*7,.4,.3],[s*5,-.2,1.6],[s*3,-.6,2.1],[s*1.5,-.5,2.5]]){const a=new THREE.Vector3(),b=new THREE.Vector3(...end),bone=new THREE.Mesh(new THREE.CylinderGeometry(.065,.12,b.length(),5),mat(teal));bone.position.copy(b).multiplyScalar(.5);bone.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.normalize());wing.add(bone);}g.add(wing);wings.push(wing);}
    g.userData={wings,tail};return g;}
  const auri=dragon();auri.position.set(105,groundHeight(105,-105),-105);auri.rotation.y=.6;scene.add(auri);
  const dragonName=label('Auri · Dragão do vale','#efdbab',25);dragonName.scale.set(15,3.75,1);dragonName.position.y=9;auri.add(dragonName);
  const skyDragon=dragon();skyDragon.scale.set(.65,.65,.65);skyDragon.position.set(26,39,-29);skyDragon.rotation.y=-.75;scene.add(skyDragon);
  const dragonNest=group(105,-105);for(let i=0;i<12;i++){const a=i*Math.PI/6;const m=box('#887b59',Math.sin(a)*6,.25,Math.cos(a)*6,.4,.4,4,dragonNest);m.rotation.y=a;}
  const clouds=[];for(let i=0;i<14;i++){const g=new THREE.Group();g.position.set(rand()*600-300,80+rand()*40,rand()*600-300);for(let j=0;j<4;j++)mesh('sphere','#e4e1c9',j*5,Math.sin(j)*2,0,6,2.5,3.5,g,{transparent:true,opacity:.38,depthWrite:false});scene.add(g);clouds.push(g);}
  return {solids,platforms,torches,pickups,enemies,npcs,player,auri,skyDragon,dragonName,beacon,beaconCrystal,beaconLight,waterLines,river,clouds,humanoid,label};
}
