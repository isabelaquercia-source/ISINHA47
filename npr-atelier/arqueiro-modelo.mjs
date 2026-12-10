import * as T from 'three';

const ink = '#2b2521';
const palette = {
  green:'#69b34f', shade:'#35794f', lime:'#d9dd81', scarf:'#e96248',
  red:'#a93c3b', skin:'#ffca94', blush:'#f39c7e', hair:'#693a2a',
  shine:'#aa5e35', glove:'#915535', sole:'#4c3128', tan:'#c18a55',
  pants:'#71624e', gold:'#ffcb59', wood:'#ca853d', eye:'#237a64', cream:'#fff6d5'
};
const bands = new T.DataTexture(new Uint8Array([65,139,226,255]),4,1,T.RedFormat);
bands.needsUpdate = true;
const toon = color => new T.MeshToonMaterial({color,gradientMap:bands});
const mats = Object.fromEntries(Object.entries(palette).map(([key,color])=>[key,toon(color)]));
const outline = new T.MeshBasicMaterial({color:ink,side:T.BackSide});
const black = new T.MeshBasicMaterial({color:ink});
const white = new T.MeshBasicMaterial({color:palette.cream});
const sphere = new T.SphereGeometry(1,32,24);
const cylinder = new T.CylinderGeometry(1,1,1,24);
const v = (x,y,z) => new T.Vector3(x,y,z);
const up = v(0,1,0);

function shape(parent,name,geometry,material,pos=[0,0,0],size=[1,1,1],hull=.035){
  const mesh = new T.Mesh(geometry,typeof material==='string'?mats[material]:material);
  mesh.name=name;
  mesh.position.set(...pos);
  mesh.scale.set(...size);
  parent.add(mesh);
  if(hull){
    const line=new T.Mesh(geometry,outline);
    line.name='Contorno NPR';
    line.scale.setScalar(1+hull);
    line.userData.previewOnly=true;
    mesh.add(line);
  }
  return mesh;
}

function oval(parent,name,material,pos,size,hull){
  return shape(parent,name,sphere,material,pos,size,hull);
}

function tube(parent,name,material,points,r,hull=0){
  const curve=new T.CatmullRomCurve3(points.map(point=>v(...point)));
  const geometry=new T.TubeGeometry(curve,28,r,8,false);
  if(!hull)return shape(parent,name,geometry,material,undefined,undefined,0);
  geometry.computeBoundingBox();
  const center=geometry.boundingBox.getCenter(v(0,0,0));
  geometry.translate(-center.x,-center.y,-center.z);
  return shape(parent,name,geometry,material,center.toArray(),undefined,hull);
}

function lathe(parent,name,material,profile,pos,depth){
  const geometry=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),40);
  geometry.center();
  return shape(parent,name,geometry,material,pos,[1,1,depth]);
}

function blade(parent,name,material,points,width,depth){
  const curve=new T.CatmullRomCurve3(points.map(point=>v(...point)));
  const positions=[], indices=[];
  const rows=14, sides=12;
  for(let row=0;row<=rows;row++){
    const t=row/rows, center=curve.getPoint(t), tangent=curve.getTangent(t);
    const side=v(-tangent.y,tangent.x,0).normalize();
    const front=side.clone().cross(tangent).normalize().negate();
    const taper=.025+.975*Math.pow(1-t,.72)*Math.min(1,.38+t*4);
    for(let i=0;i<sides;i++){
      const a=i/sides*Math.PI*2;
      positions.push(...center.clone().addScaledVector(side,Math.cos(a)*width*taper).addScaledVector(front,Math.sin(a)*depth*taper));
      if(row){
        const b=row*sides+i, c=row*sides+(i+1)%sides;
        indices.push(b-sides,c-sides,b,c-sides,c,b);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const center=geometry.boundingBox.getCenter(v(0,0,0));
  geometry.translate(-center.x,-center.y,-center.z);
  return shape(parent,name,geometry,material,center.toArray());
}

function segment(parent,name,material,radius){
  const mesh=oval(parent,name,material,[0,0,0],[radius,1,radius]);
  return (a,b)=>{
    const direction=b.clone().sub(a);
    mesh.position.copy(a).lerp(b,.5);
    mesh.quaternion.setFromUnitVectors(up,direction.clone().normalize());
    mesh.scale.y=direction.length()*.5+radius*.58;
  };
}

function rod(parent,name,material,a,b,r,hull=0){
  const direction=b.clone().sub(a);
  const mesh=shape(parent,name,cylinder,material,a.clone().lerp(b,.5).toArray(),[r,direction.length(),r],hull);
  mesh.quaternion.setFromUnitVectors(up,direction.normalize());
  return mesh;
}

function face(head){
  oval(head,'Rosto','skin',[0,-.04,.02],[.655,.625,.57]);
  oval(head,'Queixo','skin',[.005,-.28,.09],[.50,.395,.51],0);
  for(const s of [-1,1]){
    oval(head,'Orelha','skin',[s*.632,-.075,.005],[.137,.177,.155]);
    oval(head,'Interior da orelha','blush',[s*.679,-.082,.112],[.064,.099,.038],0);
    const eye=new T.Group();
    eye.position.set(s*.24,-.04,.509);
    eye.rotation.y=s*.35;
    eye.scale.z=.85;
    head.add(eye);
    oval(eye,'Delineado',black,[0,0,0],[.173,.206,.074],0);
    oval(eye,'Branco do olho',white,[0,-.012,.024],[.148,.177,.061],0);
    oval(eye,'Íris','eye',[-s*.017,-.011,.079],[.096,.143,.026],0);
    oval(eye,'Pupila',black,[-s*.015,.001,.101],[.049,.098,.012],0);
    oval(eye,'Brilho no olhar',white,[-.038,.058,.116],[.035,.044,.012],0);
    oval(eye,'Reflexo pequeno',white,[.034,-.06,.111],[.014,.018,.005],0);
    tube(eye,'Sobrancelha',black,[[-.15,.231,-.001],[-.045,.257,.021],[.081,.245,.008],[.139,.218,-.016]],.023);
    const cheek=oval(head,'Sardas rosadas','blush',[s*.386,-.239,.47],[.092,.041,.019],0);
    cheek.rotation.y=s*.44;
    for(let i=0;i<3;i++)oval(head,'Sarda','glove',[s*(.355+i*.032),-.228+(i%2)*.018,.497-i*.018],[.011,.009,.009],0);
  }
  oval(head,'Nariz','skin',[.004,-.17,.599],[.083,.077,.102],0);
  const mouth=oval(head,'Sorriso',black,[.004,-.342,.587],[.117,.058,.029],0);
  mouth.rotation.z=.13;
  tube(head,'Dentes',white,[[-.07,-.33,.608],[-.017,-.343,.619],[.047,-.338,.618],[.085,-.324,.604]],.017);
  tube(head,'Lábio inferior','blush',[[-.033,-.406,.574],[.022,-.412,.576],[.076,-.391,.583]],.013);
}

function hair(head){
  oval(head,'Cabelo','hair',[0,.28,-.115],[.682,.586,.613]);
  oval(head,'Nuca','hair',[0,-.045,-.253],[.613,.495,.438]);
  const locks=[
    [[-.37,.36,-.08],[-.58,.49,-.09],[-.93,.52,-.10],.24,.20],
    [[-.29,.53,-.11],[-.51,.76,-.16],[-.80,.83,-.13],.26,.21],
    [[-.19,.61,-.10],[-.27,.86,-.14],[-.47,1.02,-.14],.25,.22],
    [[.04,.64,-.14],[.17,.89,-.18],[.42,1.00,-.14],.26,.23],
    [[.26,.57,-.15],[.47,.77,-.14],[.79,.82,-.13],.27,.22],
    [[.43,.39,-.15],[.62,.56,-.14],[.89,.53,-.16],.22,.19],
    [[-.47,.29,.19],[-.57,.17,.34],[-.579,-.17,.37],.15,.13],
    [[.47,.36,.18],[.56,.15,.36],[.54,-.20,.40],.15,.13],
    [[-.40,.53,.275],[-.43,.31,.50],[-.53,.04,.53],.17,.14],
    [[-.13,.55,.29],[-.24,.33,.52],[-.38,.11,.594],.19,.13],
    [[.16,.57,.287],[.10,.36,.53],[-.105,.14,.595],.205,.15],
    [[.36,.51,.23],[.42,.34,.49],[.31,.19,.581],.15,.12],
    [[.035,.42,-.43],[.10,.35,-.64],[.24,.22,-.80],.19,.14]
  ];
  for(const [a,b,c,w,d] of locks)blade(head,'Mecha de cabelo','hair',[a,b,c],w,d);
  blade(head,'Luz no cabelo','shine',[[-.44,.57,.344],[-.49,.52,.43],[-.48,.44,.48]],.04,.016);
  blade(head,'Luz no cabelo','shine',[[.05,.62,.373],[-.01,.53,.47],[-.11,.45,.536]],.049,.019);
  const bandPoints=[];
  for(let i=0;i<=24;i++){
    const a=-1.52+i*4.25/24;
    bandPoints.push([Math.sin(a)*.664,.273+Math.sin(a)*.036,Math.cos(a)*.50-.034]);
  }
  tube(head,'Bandana','shade',bandPoints,.065,.035);
  tube(head,'Costura da bandana','green',bandPoints.map(([x,y,z])=>[x*1.028,y+.024,z*1.039]),.018);
  blade(head,'Folha da bandana','green',[[.56,.31,.27],[.72,.65,.20],[.97,.91,.12]],.133,.042);
  tube(head,'Nervura da folha','shade',[[.585,.354,.31],[.735,.66,.25],[.91,.853,.161]],.015);
  const pin=shape(head,'Broche da bandana',new T.BoxGeometry(.135,.135,.065),'gold',[.569,.318,.343]);
  pin.rotation.set(0,.61,.78);
}

function cape(torso){
  const rows=18, cols=20, p=[], ix=[];
  for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
    const t=y/rows, u=(x/cols-.5)*2;
    p.push(-.28-t*.34+u*(.30+.29*t),
      3.76-1.72*t+.10*u*u+.08*Math.cos(u*7)*t,
      -.34-.58*t+.085*Math.cos(u*7+.45*t)*t);
    if(x&&y){
      const d=y*(cols+1)+x;
      ix.push(d-cols-2,d-1,d-cols-1,d-cols-1,d-1,d);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  const material=mats.scarf.clone();
  material.side=T.DoubleSide;
  const cloth=shape(torso,'Capa curta',geo,material,undefined,undefined,0);
  const get=(y,x)=>p.slice((y*(cols+1)+x)*3,(y*(cols+1)+x)*3+3);
  tube(cloth,'Debrum da capa',mats.red,Array.from({length:cols+1},(_,i)=>get(rows,i)),.029);
  for(const x of [0,cols])tube(cloth,'Debrum da capa',mats.red,Array.from({length:rows+1},(_,i)=>get(i,x)),.025);
}

function arrow(parent,scale=1){
  const item=new T.Group();
  item.name='Flecha';
  item.scale.setScalar(scale);
  parent.add(item);
  rod(item,'Haste','tan',v(-.62,0,0),v(.57,0,0),.018);
  const tip=shape(item,'Ponta da flecha',new T.ConeGeometry(.065,.18,4),'cream',[.62,0,0],undefined,0);
  tip.rotation.z=-Math.PI/2;
  for(const angle of [0,Math.PI*2/3,Math.PI*4/3]){
    const feather=new T.Group();
    feather.rotation.x=angle;
    item.add(feather);
    blade(feather,'Pena de flecha','scarf',[[-.39,.012,0],[-.53,.068,0],[-.62,.11,0]],.05,.015);
  }
  return item;
}

function bow(parent){
  const group=new T.Group();
  group.name='Arco recurvo';
  parent.add(group);
  const top=v(0,1.08,-.13), bottom=v(0,-1.08,-.13);
  for(const sign of [-1,1]){
    const limb=[[0,0,0],[0,.37*sign,.105],[0,.70*sign,.228],[0,1.01*sign,.101],[0,1.08*sign,-.13]];
    tube(group,'Madeira do arco','wood',limb,.063,.031);
    tube(group,'Friso dourado','gold',limb.map(([x,y,z])=>[x+.048,y,z+.012]),.023);
    oval(group,'Ponta do arco','gold',[0,1.08*sign,-.13],[.057,.06,.068]);
  }
  shape(group,'Empunhadura',cylinder,'glove',[0,0,0],[.093,.32,.093],.05);
  for(let i=-2;i<=2;i++)shape(group,'Nó da empunhadura',new T.TorusGeometry(.089,.012,8,28),'tan',[0,i*.061,0],undefined,0).rotation.x=Math.PI/2;
  const stringA=rod(group,'Corda do arco','cream',top,v(0,0,-.13),.009);
  const stringB=rod(group,'Corda do arco','cream',bottom,v(0,0,-.13),.009);
  function positionString(mesh,tip,nock){
    const direction=nock.clone().sub(tip);
    mesh.position.copy(tip).lerp(nock,.5);
    mesh.scale.y=direction.length();
    mesh.quaternion.setFromUnitVectors(up,direction.normalize());
  }
  return {group,string(pull){
    const nock=v(0,0,-.13-pull);
    positionString(stringA,top,nock);positionString(stringB,bottom,nock);
    return nock;
  }};
}

export function createArcher(){
  const root=new T.Group();
  root.name='Lino Ponta-de-Folha';
  const torso=new T.Group();
  root.add(torso);
  for(const s of [-1,1]){
    const thigh=oval(root,'Calça','pants',[s*.29,1.54,.015],[.235,.66,.246]);
    thigh.rotation.z=s*.135;
    const calf=oval(root,'Bota de couro','glove',[s*.395,.65,-.025],[.224,.52,.244]);
    calf.rotation.z=s*.10;
    oval(root,'Dobra da bota','tan',[s*.365,1.01,-.024],[.253,.137,.26]);
    const foot=oval(root,'Ponta da bota','glove',[s*.453,.254,.159],[.271,.228,.48]);
    foot.rotation.y=s*.2;
    const sole=oval(root,'Sola','sole',[s*.453,.111,.174],[.28,.085,.484]);
    sole.rotation.y=s*.2;
    tube(root,'Costura da bota','tan',[[s*.34,.237,.51],[s*.45,.228,.595],[s*.57,.223,.53]],.014);
  }
  cape(torso);
  const quiver=new T.Group();
  quiver.name='Aljava';
  quiver.position.set(-.42,3.19,-.61);
  quiver.rotation.z=.33;
  torso.add(quiver);
  lathe(quiver,'Corpo da aljava','glove',[[0,-.78],[.12,-.78],[.17,-.69],[.20,.58],[.198,.65],[.155,.66],[.14,.55],[0,.53]],[0,-.06,0],.93);
  oval(quiver,'Boca da aljava','sole',[0,.666,0],[.172,.031,.163],0);
  lathe(quiver,'Aro da aljava','tan',[[.18,-.075],[.21,-.07],[.215,.067],[.188,.074]],[0,.622,0],.94);
  for(let i=0;i<3;i++){
    const item=arrow(quiver,.79+i*.035);
    item.position.set((i-1)*.091,.78+i*.107,(i%2)*.071);
    item.rotation.z=-Math.PI/2+(i-1)*.08;
  }
  lathe(torso,'Túnica verde','green',[[0,-.83],[.70,-.83],[.69,-.71],[.545,-.39],[.464,-.10],[.505,.19],[.59,.47],[.59,.61],[.44,.78],[.28,.84],[0,.84]],[0,2.85,0],.68);
  lathe(torso,'Barra bordada','lime',[[.681,-.035],[.712,-.027],[.706,.03],[.671,.034]],[0,2.061,0],.683);
  lathe(torso,'Cinto','glove',[[.481,-.11],[.527,-.101],[.529,.08],[.50,.11]],[0,2.67,0],.765);
  tube(torso,'Tiracolo de couro','glove',[[-.45,3.57,.242],[-.29,3.45,.398],[-.079,3.15,.404],[.13,2.88,.382],[.32,2.66,.325]],.063,.064);
  shape(torso,'Fivela',new T.BoxGeometry(.265,.206,.077),'gold',[.024,2.665,.426]);
  shape(torso,'Centro da fivela',new T.BoxGeometry(.152,.103,.029),'sole',[.024,2.665,.475],undefined,0);
  oval(torso,'Bolsa do cinto','glove',[.471,2.56,-.072],[.184,.212,.175]);
  oval(torso,'Fecho da bolsa','gold',[.532,2.60,.093],[.053,.052,.029],0);
  oval(torso,'Pescoço','skin',[0,3.759,0],[.225,.285,.235],0);
  const scarf=oval(torso,'Lenço coral','scarf',[0,3.743,.025],[.466,.181,.371]);
  scarf.rotation.z=-.13;
  tube(torso,'Dobra do lenço','red',[[-.402,3.756,.143],[-.19,3.647,.343],[.111,3.648,.372],[.368,3.708,.266]],.037);
  oval(torso,'Nó do lenço','scarf',[-.345,3.716,.298],[.159,.108,.106]);
  blade(torso,'Ponta do lenço','scarf',[[-.342,3.707,.30],[-.528,3.442,.29],[-.65,3.28,.238]],.128,.061);
  const head=new T.Group();
  head.position.set(0,4.435,.029);
  torso.add(head);
  face(head);hair(head);
  const arms=[-1,1].map(s=>{
    const sleeve=segment(torso,'Manga','green',.213);
    const upper=segment(torso,'Braço','skin',.131);
    const bracer=segment(torso,'Braçadeira','glove',.136);
    const cuff=segment(torso,'Aro da luva','tan',.146);
    const hand=oval(torso,'Luva','glove',[0,0,0],[.137,.165,.146]);
    const thumb=oval(hand,'Polegar','tan',[s*-.57,.33,.54],[.40,.50,.49],0);
    thumb.rotation.z=s*.6;
    return (elbowPoint,wrist)=>{
      const shoulder=v(s*.46,3.48,.005);
      sleeve(shoulder,shoulder.clone().lerp(elbowPoint,.66));
      upper(shoulder.clone().lerp(elbowPoint,.55),elbowPoint.clone().lerp(wrist,.2));
      bracer(elbowPoint.clone().lerp(wrist,.29),wrist);
      cuff(elbowPoint.clone().lerp(wrist,.46),elbowPoint.clone().lerp(wrist,.62));
      hand.position.copy(wrist);
      hand.quaternion.setFromUnitVectors(up,wrist.clone().sub(elbowPoint).normalize());
    };
  });
  const weapon=bow(torso), loaded=arrow(torso), flight=arrow(root);
  flight.userData.previewOnly=true;
  loaded.userData.previewOnly=true;
  const resting=v(.985,2.72,.45), aiming=v(1.60,3.43,.54);
  const travel=v(1,.05,0).normalize();
  function pose(time=0,draw=0,flying=-1){
    const idle=Math.sin(time*2.35)*(1-draw);
    torso.position.y=.026*idle;
    head.rotation.y=.065*idle+draw*.35;
    head.rotation.z=-.055+.025*idle-draw*.04;
    head.rotation.x=.03*draw;
    weapon.group.position.copy(resting).lerp(aiming,draw);
    weapon.group.rotation.set(-.13*(1-draw),.92+draw*(Math.PI/2-.92),-.23*(1-draw));
    const nock=weapon.string(.71*draw);
    weapon.group.updateMatrix();
    const anchor=nock.applyMatrix4(weapon.group.matrix);
    const pullHand=v(-.841,2.56,.335).lerp(anchor,draw);
    arms[0](v(-.78,3.013,.105).lerp(v(-.39,3.42,.26),draw),pullHand);
    arms[1](v(.763,3.018,.19).lerp(v(1.012,3.39,.335),draw),weapon.group.position);
    loaded.visible=draw>.48&&flying<0;
    loaded.position.copy(anchor).addScaledVector(travel,.61);
    loaded.rotation.z=.05;
    flight.visible=flying>=0;
    if(flight.visible){
      flight.position.copy(aiming).addScaledVector(travel,-.23+11*flying);
      flight.position.y-=.95*flying*flying;
      flight.rotation.z=.05-.19*flying;
    }
  }
  pose();
  return {root,pose};
}

export function exportable(root){
  const copy=root.clone(true);
  const remove=[], materials=new Map();
  copy.traverse(object=>{
    if(object.userData.previewOnly)remove.push(object);
    if(!object.isMesh||object.userData.previewOnly)return;
    const original=object.material;
    if(!materials.has(original))materials.set(original,original.isMeshBasicMaterial?original:
      new T.MeshStandardMaterial({name:original.color.getHexString(),color:original.color,side:original.side,roughness:.88}));
    object.material=materials.get(original);
  });
  for(const object of remove)object.removeFromParent();
  return copy;
}
