import * as T from "./vendor/three.module.min.js";
import {locations} from "./core.mjs";

const geos = {
  box:new T.BoxGeometry(), pillar:new T.CylinderGeometry(.5,.5,1,12),
  spire:new T.ConeGeometry(.62,1,12), crystal:new T.OctahedronGeometry(.5),
  orb:new T.IcosahedronGeometry(.5,1), ring:new T.RingGeometry(.43,.5,48),
  flare:new T.SphereGeometry(.5,9,7),
  shadow:new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
};
const materials = new Map();
const toonRamp = new T.DataTexture(new Uint8Array([
  10,10,10,255, 10,10,10,255, 96,96,96,255, 255,255,255,255,
]),4,1);
toonRamp.needsUpdate=true;

export const QUALITY_TIERS = {
  high: { id:"high", label:"Alta", maxDpr:1.5, shadowSize:1024 },
  low:  { id:"low",  label:"Leve", maxDpr:1.25, shadowSize:512 },
};

export const MATERIAL_FAMILIES = {
  stone: {
    roughness:.90, metalness:.04,
    rimColor:[.36,.24,.60], rimStrength:.24, rimMin:.52, rimMax:.95,
    specStrength:.05, specPower:18.0, specTint:[1.0,.92,.80],
  },
  foliage: {
    roughness:.96, metalness:0.0,
    rimColor:[.40,.54,.44], rimStrength:.16, rimMin:.58, rimMax:.97,
    specStrength:0.0, specPower:8.0, specTint:[.92,.96,.85],
  },
  metal: {
    roughness:.26, metalness:.86,
    rimColor:[.78,.68,.98], rimStrength:.46, rimMin:.34, rimMax:.86,
    specStrength:.62, specPower:42.0, specTint:[1.0,.91,.72],
  },
  cloth: {
    roughness:.78, metalness:.02,
    rimColor:[.50,.36,.68], rimStrength:.30, rimMin:.46, rimMax:.92,
    specStrength:.10, specPower:14.0, specTint:[1.0,.88,.76],
  },
  emissive: {
    roughness:.22, metalness:.14,
    rimColor:[1.0,.86,.60], rimStrength:.42, rimMin:.30, rimMax:.85,
    specStrength:.32, specPower:28.0, specTint:[1.0,.94,.82],
    emissiveIntensity:.62,
  },
};

function fmtVec3([r,g,b]) { return `vec3(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)})`; }

class PainterlyMaterial extends T.MeshToonMaterial {
  constructor(color, family = "stone") {
    super({gradientMap:toonRamp});
    this.family = MATERIAL_FAMILIES[family] ? family : "stone";
    const cfg = MATERIAL_FAMILIES[this.family];
    this.userData = { ...this.userData, family: this.family, roughness: cfg.roughness, metalness: cfg.metalness };
    if (color !== undefined) {
      this.color.set(color);
      if (this.family === "emissive") {
        this.emissive.set(color);
        this.emissiveIntensity = cfg.emissiveIntensity;
      }
    }
  }
  copy(source) {
    super.copy(source);
    this.family = source.family && MATERIAL_FAMILIES[source.family] ? source.family : "stone";
    this.userData = { ...source.userData };
    return this;
  }
  customProgramCacheKey() {
    return "auralis-painterly-" + this.family;
  }
  onBeforeCompile(shader) {
    const cfg = MATERIAL_FAMILIES[this.family] || MATERIAL_FAMILIES.stone;
    const specBlock = cfg.specStrength > 0 ? `
      vec3 keyDir = normalize((viewMatrix * vec4(-0.56, 0.73, 0.30, 0.0)).xyz);
      vec3 halfDir = normalize(keyDir + viewDir);
      float rawSpec = pow(max(dot(normal, halfDir), 0.0), ${cfg.specPower.toFixed(1)});
      float spec = smoothstep(0.28, 0.56, rawSpec) * step(0.05, dot(normal, keyDir));
      vec3 specTint = mix(${fmtVec3(cfg.specTint)}, ${fmtVec3(cfg.specTint)} * diffuseColor.rgb * 1.35, ${cfg.metalness.toFixed(2)});
      totalEmissiveRadiance += specTint * spec * ${cfg.specStrength.toFixed(3)};
    ` : "";
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>",`
      #include <emissivemap_fragment>
      vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
      vec3 viewDir = normalize(vViewPosition);
      float edge = 1.0 - clamp(dot(normal, viewDir), 0.0, 1.0);
      float rim = smoothstep(${cfg.rimMin.toFixed(2)}, ${cfg.rimMax.toFixed(2)}, edge) * (1.0 - smoothstep(0.5, 0.95, dot(normal, up)));
      totalEmissiveRadiance += ${fmtVec3(cfg.rimColor)} * rim * (${cfg.rimStrength.toFixed(3)} + 0.22 * diffuseColor.rgb);
      ${specBlock}
    `);
  }
}

let contactShadowMat;
function getContactShadowMaterial() {
  if (contactShadowMat) return contactShadowMat;
  const size = 64, pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const offset = 4 * (y * size + x);
    const d = Math.hypot(x + .5 - size / 2, y + .5 - size / 2) / (size / 2);
    pixels[offset] = 24;
    pixels[offset + 1] = 16;
    pixels[offset + 2] = 38;
    pixels[offset + 3] = Math.round(145 * Math.max(0, 1 - d) ** 2.1);
  }
  const map = new T.DataTexture(pixels, size, size);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  contactShadowMat = new T.MeshBasicMaterial({
    map, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  return contactShadowMat;
}

export function material(color, glow = false) {
  const family = typeof glow === "string" ? glow : glow ? "basic" : "stone";
  const key = color + "/" + family;
  if (!materials.has(key)) materials.set(key, family === "basic"
    ? new T.MeshBasicMaterial({color,side:T.DoubleSide})
    : new PainterlyMaterial(color, family));
  return materials.get(key);
}
export function mesh(parent, kind, color, x,y,z, sx,sy,sz, glow=false) {
  const m = new T.Mesh(geos[kind],material(color,glow));
  m.position.set(x,y,z); m.scale.set(sx,sy,sz);
  if (glow !== true) {
    m.receiveShadow = true;
    m.castShadow = sy > .08;
  }
  parent.add(m); return m;
}
function group(parent,x,y,z) {
  const g = new T.Group();
  g.position.set(x,y,z); parent.add(g); return g;
}

const stone = 0x777389, trim = 0x9d92a1, dark = 0x403a54, purple = 0x493065, gold = 0xc49b60;
const grass = 0x4a5d54, wood=0x583a3a;
let seed = 2767;
function random() { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed / 4294967296; }

export function figure(parent, cls, x,z) {
  const g = group(parent,x,0,z);
  const armor=cls.accent, black=0x272239;
  const armorFamily = ["cavaleiro","paladino","barbaro"].includes(cls.id) ? "metal" : "cloth";
  const shadow = new T.Mesh(geos.shadow, getContactShadowMaterial());
  shadow.position.set(0, .048, 0);
  shadow.scale.set(1.9, 1, 1.6);
  shadow.userData.contactShadow = true;
  g.add(shadow);
  const rig=group(g,0,0,0);
  const legs=[group(rig,-.22,.86,0),group(rig,.22,.86,0)];
  for(const leg of legs){
    mesh(leg,"box",black,0,-.29,0,.31,.58,.34,"cloth");
    mesh(leg,"box",armor,0,-.50,0,.34,.26,.36,armorFamily);
    mesh(leg,"box",black,0,-.72,.08,.37,.23,.51,"cloth");
  }
  mesh(rig,"box",armor,0,1.24,0,.78,.80,.51,armorFamily);
  mesh(rig,"box",gold,0,.94,0,.79,.13,.54,"metal");
  mesh(rig,"box",purple,0,1.05,-.32,.68,.98,.16,"cloth").rotation.x=-.13;
  mesh(rig,"orb",0xb78270,0,1.88,0,.52,.60,.51,"cloth");
  mesh(rig,cls.id==="mago"?"spire":"orb",black,0,2.14,-.06,.75,.60,.69,"cloth");
  if (cls.id==="mago") mesh(rig,"pillar",black,0,2.00,0,1,.07,.85,"cloth");
  if (["cavaleiro","paladino"].includes(cls.id)) mesh(rig,"box",armor,0,1.95,.17,.49,.22,.31,"metal");
  const arms=[group(rig,-.49,1.58,0),group(rig,.49,1.58,0)];
  for(const arm of arms){
    mesh(arm,"orb",armor,0,0,0,.48,.4,.48,armorFamily);
    mesh(arm,"box",black,0,-.31,.03,.25,.56,.30,"cloth");
    mesh(arm,"orb",0xb78877,0,-.59,.10,.24,.25,.24,"cloth");
  }
  const hand = arms[1];
  if (cls.id==="mago") {
    mesh(hand,"pillar",wood,0,-.56,.15,.09,1.7,.09,"cloth");
    mesh(hand,"crystal",armor,0,.44,.15,.27,.4,.27,"emissive");
  } else if (cls.id==="arqueiro") {
    for(let i=0;i<7;i++){
      const a=(i/6-.5)*2.3;
      mesh(hand,"box",gold,0,-.55+Math.sin(a)*.72,.18+Math.cos(a)*.36,.06,.24,.07,"metal").rotation.x=-a*.67;
    }
    mesh(hand,"box",trim,0,-.55,.31,.016,1.3,.016,"cloth");
    mesh(rig,"box",wood,-.28,1.42,-.49,.23,1.12,.21,"cloth").rotation.z=.32;
  } else if (cls.id==="barbaro") {
    const axe = group(hand,0,-.57,.20); axe.rotation.z=-.45;
    mesh(axe,"pillar",wood,0,0,0,.10,1.58,.10,"cloth");
    mesh(axe,"box",trim,.22,.59,0,.51,.37,.12,"metal");
    mesh(axe,"box",armor,.42,.6,0,.12,.46,.16,"metal");
  } else if (cls.id==="paladino" || cls.id==="cavaleiro") {
    mesh(hand,"box",0xd2daee,0,-.08,.12,.105,1.06,.115,"metal");
    mesh(hand,"box",gold,0,-.46,.12,.32,.076,.13,"metal");
    mesh(arms[0],"crystal",armor,0,-.49,.26,.73,.91,.26,cls.id==="paladino"?"emissive":"metal");
    mesh(arms[0],"box",gold,0,-.49,.40,.06,.40,.04,"metal");
  }
  return {g,rig,legs,arms};
}

export function makeWorld(scene, objectiveColor) {
  seed=2767;
  const terrain = group(scene,0,0,0), walls=[], pins=[], solids=[], roofs=[], propShadows=[];
  const addPropShadow = (x, z, rx, rz = rx) => propShadows.push([x, z, rx, rz]);
  const block=(x,z,w,d,h,color=stone,family="stone") => {
    mesh(terrain,"box",color,x,h/2,z,w,h,d,family);
    solids.push({x,z,w,d,h});
  };
  const tile=(x,z,w,d,c=0x6d6877)=>{
    const m = mesh(terrain,"box",c,x,.00,z,w,.027,d,"stone");
    m.castShadow = false;
    return m;
  };
  const hanging=(x,y,z,c=purple)=>{
    mesh(terrain,"box",c,x,y,z,.93,2.13,.06,"cloth");
    mesh(terrain,"box",gold,x,y+1,z,1.15,.07,.11,"metal");
    const gem=mesh(terrain,"crystal",gold,x,y+.05,z+.05,.44,.61,.08,"emissive"); gem.rotation.z=.15;
  };
  const ground = mesh(terrain,"box",grass,0,-.27,36,540,.49,540,"foliage");
  ground.castShadow = false;
  scene.add(new T.HemisphereLight(0xdfd2ff,0x4b3b66,.96));
  const sun = new T.DirectionalLight(0xffdaa3,2.65);
  sun.position.set(-34,44,18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(QUALITY_TIERS.high.shadowSize, QUALITY_TIERS.high.shadowSize);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.045;
  sun.shadow.camera.near = 8;
  sun.shadow.camera.far = 150;
  sun.shadow.camera.left = -42;
  sun.shadow.camera.right = 42;
  sun.shadow.camera.top = 42;
  sun.shadow.camera.bottom = -42;
  scene.add(sun);
  scene.add(sun.target);
  const fill = new T.DirectionalLight(0x9a88d8,.58);
  fill.position.set(30,24,-32);
  scene.add(fill);
  mesh(terrain,"flare",0xffdfb8,-37,26,-79,10,10,10,true);
  const tower=(x,z,h)=>{
    mesh(terrain,"pillar",stone,x,h/2,z,6.4,h,6.4,"stone");
    for(let i=1;i<h-.3;i+=1.65) mesh(terrain,"pillar",i>h-2?gold:trim,x,i,z,6.58,.10,6.58,i>h-2?"metal":"stone");
    mesh(terrain,"pillar",dark,x,h,z,7.30,.64,7.30,"stone");
    mesh(terrain,"spire",purple,x,h+2.54,z,6.25,5.5,6.25,"cloth").rotation.y=Math.PI/12;
    mesh(terrain,"crystal",gold,x,h+5.44,z,.7,1.1,.7,"emissive");
    for(const dz of [-3.17,3.17]){
      mesh(terrain,"box",dark,x,h*.71,z+dz,.65,1.52,.1,"stone");
      mesh(terrain,"box",0xffc57a,x,h*.71,z+dz*1.02,.34,1.21,.09,"emissive");
    }
    addPropShadow(x,z,8.4,8.4);
    solids.push({x,z,w:5.7,d:5.7,h:h+4});
  };
  const wall=(x,z,w,d,h)=>{
    block(x,z,w,d,h); walls.push({x,z,w,d});
    mesh(terrain,"box",trim,x,h,z,w+.2,.28,d+.2,"stone");
    for(let y=1.04;y<h;y+=1.12){
      mesh(terrain,"box",dark,x,y,z,w+.04,.054,d+.04,"stone");
      const length=Math.max(w,d), line=Math.floor(y/1.12);
      for(let i=-length/2+.7+(line%2)*.65;i<length/2-.15;i+=1.46)
        mesh(terrain,"box",dark,x+(w>d?i:0),y-.48,z+(w>d?0:i),w>d?.038:w+.045,.89,w>d?d+.045:.038,"stone");
    }
    const len=Math.max(w,d);
    for(let i=-len/2+.48;i<len/2-.22;i+=1.48)
      mesh(terrain,"box",stone,x+(w>d?i:0),h+.36,z+(w>d?0:i),w>d?.65:w+.08,.62,w>d?d+.08:.65,"stone");
  };
  tile(0,6,34,41); tile(0,47,7,39,0x807061); tile(0,70,31,27,0x766973);
  for(let z=-13;z<=83;z+=2.6){
    const width=z<25?15:z<58?3:14;
    for(let x=-width+.72;x<width;x+=2.75){
      const stoneTile=mesh(terrain,"box",random()<.5?0x948b96:0x817880,x+(Math.floor(z/2.6)%2)*.36,.024,z,2.63,.037,2.48,"stone");
      stoneTile.castShadow=false;
    }
  }
  wall(-17,7,1.1,36,5.6); wall(17,7,1.1,36,5.6);
  for(const x of [-13.7,13.7]) wall(x,-10,6.6,1.1,5.6);
  wall(-11.7,26,10.6,1.1,5.5); wall(11.7,26,10.6,1.1,5.5);
  for(const x of [-17,17]) { tower(x,-10,12.4); tower(x,25,9.1); }
  for(const x of [-6.4,6.4]) tower(x,28,10.5);
  mesh(terrain,"box",stone,0,7.15,27.5,8.4,2,1.55,"stone");
  mesh(terrain,"box",trim,0,8.3,27.5,8.85,.38,1.83,"stone");
  hanging(0,7.08,28.4); hanging(0,7.08,26.6);
  block(0,-13,22,6,10,stone);
  mesh(terrain,"box",dark,0,10.2,-13,22.6,.7,6.4,"stone");
  mesh(terrain,"box",purple,0,11.3,-13,21.4,2.5,5.7,"cloth");
  tower(0,-15,17.5);
  for(const x of [-8.5,-5.6,-2.7,2.7,5.6,8.5]){
    mesh(terrain,"box",dark,x,5.6,-9.96,1.24,3.88,.09,"stone");
    mesh(terrain,"box",0xf5bd81,x,5.65,-9.90,.76,3.13,.08,"emissive");
    mesh(terrain,"crystal",trim,x,7.35,-9.9,1.32,1.34,.16,"stone");
  }
  for(const x of [-10.4,-4.1,4.1,10.4]){
    mesh(terrain,"pillar",trim,x,3.4,-9.44,.65,6.8,.65,"stone");
    hanging(x,3.9,-9.04);
  }
  mesh(terrain,"box",wood,0,1.9,-9.96,2.98,3.8,.20,"cloth");
  for(let i=1;i<=3;i++) mesh(terrain,"box",trim,0,.07*i,-7.35-i*.56,5,.14*i,1.5,"stone");
  const disc=(x,z,r,c,y=.06)=>{
    const d=mesh(terrain,"ring",c,x,y,z,r*2, r*2,1,true);
    d.rotation.x=-Math.PI/2;
  };
  mesh(terrain,"pillar",dark,0,.07,3,7,.14,7,"stone");
  disc(0,3,3.36,0xeab878,.15); disc(0,3,2.17,0xb396e9,.16);
  mesh(terrain,"crystal",0xffda9b,0,.25,3,1.65,.19,1.65,"emissive");
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    mesh(terrain,"crystal",0xf5c883,Math.sin(a)*2.65,.17,3+Math.cos(a)*2.65,.31,.12,.31,"emissive");
  }
  disc(9,2,6.2,0xd6a46d);

  const plants=group(terrain,0,0,0);
  const gardenCanopies=[], treeTrunks=[];
  const tree=(x,z,s,garden=false)=>{
    const foliage=garden?group(plants,0,0,0):plants;
    const trunk=mesh(foliage,"pillar",wood,x,1.5*s,z,.58*s,3*s,.58*s,"cloth");
    for(const [dx,y,dz,k] of [[0,3.35,0,2.65],[-.72,2.70,.15,1.9],[.64,2.69,-.17,2.12],[.18,4.13,.16,1.95]]){
      const leaf=mesh(foliage,"orb",random()<.55?0x425d5b:0x556c61,x+dx*s,y*s,z+dz*s,k*s,1.1*k*s,k*s,"foliage");
      if(garden){leaf.material=leaf.material.clone();leaf.material.transparent=true;}
    }
    addPropShadow(x,z,2.8*s,2.8*s);
    if(garden){
      trunk.material=trunk.material.clone();trunk.material.transparent=true;
      gardenCanopies.push({foliage,center:new T.Vector3(x,3.4*s,z),trunkCenter:new T.Vector3(x,1.5*s,z),radius:1.95*s,alpha:1});
    } else {
      treeTrunks.push({x,z,radius:.29*s,h:3*s});
    }
  };
  for(const [x,z] of [[-12,11],[-12,18],[-7,18]]){
    mesh(terrain,"box",trim,x,.16,z,3.7,.32,3.55,"stone");
    mesh(terrain,"box",0x686a58,x,.34,z,3.42,.12,3.25,"foliage");
    for(let i=0;i<10;i++) mesh(terrain,"orb",i%2?0xad82c8:0xf1bb76,x+(random()-.5)*2.9,.4+random()*.16,z+(random()-.5)*2.9,.21,.24,.21,"foliage");
    addPropShadow(x,z,4.8,4.6);
  }
  tree(-12,18,.9,true); tree(-12,11,.8,true);
  mesh(terrain,"pillar",trim,-10,.45,-1,3.7,.9,3.7,"stone");
  mesh(terrain,"pillar",0x70aac9,-10,.91,-1,3.35,.09,3.35,"emissive");
  mesh(terrain,"pillar",stone,-10,1.24,-1,.59,1.05,.59,"stone");
  mesh(terrain,"crystal",0x88ccff,-10,1.82,-1,.7,.8,.7,"emissive");
  addPropShadow(-10,-1,5.1,5.1);

  for(let i=0;i<51;i++){
    const side=i%2?1:-1;
    tree(side*(19+random()*39),-16+random()*109,.75+random()*.95);
  }
  for(let i=0;i<23;i++){
    const x=(random()-.5)*150,z=i<10?-38-random()*23:94+random()*25;
    const hill=mesh(terrain,"spire",i%2?0x777486:0x6c7183,x,1,z,10+random()*29,6+random()*21,10+random()*19,"stone");
    hill.castShadow=false;
  }
  const candles=[], candlePositions=[[-7,1],[-4,3],[-6,9],[5,9],[4,3],[7,-6],[-7,-6],[-4,15],[4,15],[5,21],[-5,21],[-4,33],[4,38],[-4,44],[4,49],[-4,55]];
  for(const [x,z] of candlePositions){
    const base=1.5+random()*1.5, candle=group(terrain,x,base,z);
    mesh(candle,"pillar",0xf1ddb3,0,0,0,.13,.52,.13,"cloth");
    mesh(candle,"orb",0xffc47f,0,.37,0,.22,.30,.22,"emissive");
    candles.push({candle,base,phase:random()*6.3});
  }
  addCandleGlow(scene,candlePositions);

  const house=(x,z,c)=>{
    block(x,z,7,5.7,3.4,0xa5968d,"stone");
    addPropShadow(x,z,9.0,7.6);
    roofs.push({x,z,w:7.83,d:6.6,minY:3.05,h:5.42});
    for(const a of [-3.42,3.42]) for(const b of [-2.77,2.77]) mesh(terrain,"box",wood,x+a,1.78,z+b,.30,3.6,.30,"cloth");
    for(const a of [-1,1]){
      const roof=mesh(terrain,"box",c,x,4.2,z+a*1.59,7.83,.30,3.82,"cloth"); roof.rotation.x=a*.56;
      mesh(terrain,"box",wood,x,3.25,z+a*2.86,7.04,.23,.27,"cloth");
    }
    for(const side of [-1,1]){
      mesh(terrain,"box",wood,x,1.07,z+side*2.9,1.25,2.14,.17,"cloth");
      for(const dx of [-2.20,2.20]){
        mesh(terrain,"box",wood,x+dx,1.90,z+side*2.89,1.13,1.05,.22,"cloth");
        mesh(terrain,"box",0xffc781,x+dx,1.90,z+side*2.99,.84,.81,.09,"emissive");
        mesh(terrain,"box",wood,x+dx,1.90,z+side*3.05,.08,.88,.06,"cloth");
      }
    }
  };
  for(const [x,z,c] of [[13,55,0x4e3b54],[9,83,0x4d4f7c],[-12,77,0x674d62],[-16,57,0x5b536d],[18,73,0x474760],[0,86,0x65494d]]) house(x,z,c);
  for(const [x,z,c] of [[-13,69,0x814c67],[-7,72,0x557289]]){
    block(x,z,3.8,1.42,1.05,wood,"cloth");
    addPropShadow(x,z,4.9,2.4);
    for(const dx of [-1.84,1.84]) for(const dz of [-.75,.75])
      mesh(terrain,"box",wood,x+dx,1.48,z+dz,.12,2.96,.12,"cloth");
    for(let i=0;i<7;i++)
      mesh(terrain,"box",i%2?c:0xc4aa90,x-1.65+i*.55,2.96,z,.55,.1,2.34,"cloth").rotation.x=.16;
    for(let i=0;i<9;i++)
      mesh(terrain,"orb",i%2?0xb85546:0xd2af69,x+(random()-.5)*3,1.16,z+(random()-.5)*1,.22,.23,.22,"foliage");
  }
  block(16,59,1.2,1.2,.7,0x393944,"stone");
  mesh(terrain,"box",0x4d4e60,16,.92,59,1.37,.35,.52,"metal");
  addPropShadow(16,59,2.2,2.2);
  mesh(terrain,"pillar",0x5c5264,0,.60,66,3.1,1.20,3.1,"stone");
  mesh(terrain,"pillar",0x77a8c7,0,1.24,66,2.6,.13,2.6,"emissive");
  addPropShadow(0,66,4.4,4.4);
  solids.push({x:0,z:66,w:2.7,d:2.7,h:1.25});

  let trainer,trainerPin;
  for(const [i,npc] of locations.entries()){
    const a=figure(terrain,{id:i===0?"mago":i===1?"cavaleiro":"npc",accent:[0xc19ae4,0x9baecf,0xc99982,0xba9882,0x91c7cc][i]},npc.x,npc.z);
    a.g.rotation.y=i<2?0:Math.PI;
    const pin=mesh(terrain,"crystal",objectiveColor,npc.x,3.11,npc.z,.36,.68,.36,true);
    pins.push(pin);
    if(npc.id==="treino"){trainer=a;trainerPin=pin;}
  }
  addContactShadows(scene, propShadows);
  batchStatic(terrain,scene,new Set([...candles.map(c=>c.candle),...pins,trainer.g,...gardenCanopies.map(c=>c.foliage)]));
  return {walls,solids,roofs,pins,candles,trainer,trainerPin,gardenCanopies,treeTrunks,sun};
}

function addContactShadows(scene, entries) {
  if (!entries.length) return;
  const inst = new T.InstancedMesh(geos.shadow, getContactShadowMaterial(), entries.length);
  const m = new T.Matrix4(), pos = new T.Vector3(), quat = new T.Quaternion(), scl = new T.Vector3();
  entries.forEach(([x, z, rx, rz], i) => {
    pos.set(x, .046, z);
    scl.set(rx, 1, rz);
    m.compose(pos, quat, scl);
    inst.setMatrixAt(i, m);
  });
  inst.computeBoundingSphere();
  scene.add(inst);
}

function addCandleGlow(scene,positions){
  const size=32, pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const offset=4*(y*size+x), distance=Math.hypot(x+.5-size/2,y+.5-size/2)/(size/2);
    pixels.fill(255,offset,offset+3);
    pixels[offset+3]=Math.round(105*Math.max(0,1-distance)**2);
  }
  const map=new T.DataTexture(pixels,size,size);
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  const geometry=new T.PlaneGeometry(6,6).rotateX(-Math.PI/2);
  const glow=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({
    map,color:0xffad5e,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  }),positions.length);
  const transform=new T.Matrix4();
  positions.forEach(([x,z],i)=>glow.setMatrixAt(i,transform.makeTranslation(x,.052,z)));
  scene.add(glow);
}

function batchStatic(terrain,scene,dynamic) {
  terrain.updateMatrixWorld(true);
  const buckets = new Map();
  function visit(obj) {
    if (dynamic.has(obj)) return;
    if (obj.isMesh) {
      const key = obj.geometry.id+"/"+obj.material.id+"/"+(obj.castShadow?1:0)+"/"+(obj.receiveShadow?1:0);
      if (!buckets.has(key)) buckets.set(key,[]);
      buckets.get(key).push(obj);
    }
    for (const child of obj.children) visit(child);
  }
  visit(terrain);
  for (const meshes of buckets.values()) {
    const first = meshes[0];
    const batch = new T.InstancedMesh(first.geometry,first.material,meshes.length);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    meshes.forEach((m,i)=>{batch.setMatrixAt(i,m.matrixWorld);m.removeFromParent();});
    batch.computeBoundingSphere(); scene.add(batch);
  }
}
