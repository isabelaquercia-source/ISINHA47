// An original, code-built adventurer. No imported model or texture.
function makeAdventurer(T) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const surfaces = [], outlines = [], physical = new Map(), shaders = new Map(), hulls = new WeakMap();
  // Extrusions duplicate vertices at bevel/face boundaries. Averaging the hull's
  // normals at coincident positions keeps its expanded shell watertight.
  function hullGeometry(geo){
    if(hulls.has(geo))return hulls.get(geo);
    const hull=geo.clone(),p=hull.attributes.position,n=hull.attributes.normal,sums=new Map(),keys=[];
    for(let i=0;i<p.count;i++){
      const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*10000)).join(',');keys.push(key);
      if(!sums.has(key))sums.set(key,new T.Vector3());sums.get(key).add(new T.Vector3(n.getX(i),n.getY(i),n.getZ(i)));
    }
    for(const v of sums.values())v.normalize();
    for(let i=0;i<p.count;i++){const v=sums.get(keys[i]);n.setXYZ(i,v.x,v.y,v.z);}
    hulls.set(geo,hull);return hull;
  }
  const ink = new T.ShaderMaterial({side:T.BackSide, uniforms:{width:{value:.018}},
    vertexShader:`uniform float width; void main(){vec4 p=modelViewMatrix*vec4(position,1.); p.xyz+=normalize(normalMatrix*normal)*width;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`void main(){gl_FragColor=vec4(.095,.105,.12,1.);}`});
  const vertexShader = `varying vec3 vN;varying vec3 vP;varying vec3 vLocal;void main(){vN=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vLocal=position;gl_Position=projectionMatrix*p;}`;
  const fragmentShader = `
    uniform vec3 tint;uniform vec3 light;uniform float mode;varying vec3 vN;varying vec3 vP;varying vec3 vLocal;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){
      vec3 n=normalize(vN);float d=max(0.,dot(n,normalize(light)));float rim=pow(1.-max(0.,dot(n,normalize(-vP))),2.8);
      float bands=d>.65?1.05:(d>.22?.77:.49);vec3 c=tint*(.42+.67*d);
      if(mode<.5){c=tint*bands+vec3(.68,.88,.73)*rim*.38;}
      else if(mode<1.5){c=tint*bands;}
      else if(mode<2.5){c=tint*(.34+.56*d)+vec3(.62,.93,.9)*rim*.95;}
      else if(mode<3.5){c=tint*(.36+.75*d);}
      else if(mode<4.5){c=tint*(.5+.5*d);}
      else if(mode<5.5){
        float h1=smoothstep(.26,.34,abs(fract((gl_FragCoord.x+gl_FragCoord.y)*.15)-.5));
        float h2=smoothstep(.25,.34,abs(fract((gl_FragCoord.x-gl_FragCoord.y)*.15)-.5));
        float h=mix(1.,h1,step(d,.72));h*=mix(1.,h2,step(d,.28));
        c=mix(vec3(.14,.18,.19),tint*1.03,h*.8+.2);
      }else if(mode<6.5){
        float lum=dot(tint,vec3(.299,.587,.114))*(.45+.55*d);
        float radius=sqrt(clamp(1.-lum,0.,1.))*.57;
        float dots=smoothstep(radius-.035,radius+.035,length(fract(gl_FragCoord.xy/6.)-.5));
        c=mix(vec3(.1,.12,.15),vec3(.97,.94,.85),dots);
      }else if(mode<7.5){
        float brush=sin(vLocal.y*38.+sin(vLocal.x*22.)*1.9)*.035+sin(vLocal.x*64.+vLocal.y*9.)*.022;
        c=tint*(.56+.5*d+brush)+vec3(.07,.035,-.015)*sin(vLocal.y*6.);
      }else if(mode<8.5){
        vec2 p=gl_FragCoord.xy;float grain=hash(floor(p/2.));float stroke=sin(p.y*.36+sin(p.x*.08)*4.);
        float wash=floor((d+stroke*.065)*4.)/4.;
        c=mix(vec3(.94,.9,.78),tint*(.56+.55*wash),.86)+vec3((grain-.5)*.1);
      }
      gl_FragColor=vec4(clamp(c,0.,1.),1.);
      #include <colorspace_fragment>
    }`;
  function material(color,metal=false){
    const key=color+metal;
    if(!shaders.has(key)){
      shaders.set(key,new T.ShaderMaterial({uniforms:{tint:{value:new T.Color(color)},light:{value:new T.Vector3(-3,5,6)},mode:{value:0}},vertexShader,fragmentShader}));
      physical.set(key,new T.MeshStandardMaterial({color,roughness:metal?.27:.74,metalness:metal?.72:0}));
    }return {key,shader:shaders.get(key)};
  }
  function mesh(parent,geo,color,pos=[0,0,0],scale=[1,1,1],metal=false,outline=true){
    const mat=material(color,metal), m=new T.Mesh(geo,mat.shader);m.position.set(...pos);m.scale.set(...scale);m.userData.key=mat.key;parent.add(m);surfaces.push(m);
    if(outline){const o=new T.Mesh(hullGeometry(geo),ink);m.add(o);outlines.push(o);}return m;
  }
  const sphere = new T.SphereGeometry(1,32,22), lowSphere=new T.IcosahedronGeometry(1,1);
  const ell=(p,c,x,y,z,sx,sy,sz,outline=true)=>mesh(p,sphere,c,[x,y,z],[sx,sy,sz],false,outline);
  function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
  function tube(p,points,r,c){const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));return mesh(p,new T.TubeGeometry(curve,24,r,7,false),c,[0,0,0],[1,1,1],false,false);}
  function shape(p,points,depth,c,pos=[0,0,0]){
    const s=new T.Shape();s.moveTo(...points[0]);for(let i=1;i<points.length;i++)s.lineTo(...points[i]);s.closePath();
    const geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.035,bevelThickness:.025});geo.translate(0,0,-depth/2);return mesh(p,geo,c,pos);
  }
  function link(p,a,b,r1,r2,c){const v=new T.Vector3(...a),w=new T.Vector3(...b),dir=w.clone().sub(v);const m=mesh(p,new T.CylinderGeometry(r2,r1,dir.length(),14),c,v.clone().add(w).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return m;}
  const C={skin:'#f2bd87',hair:'#e6ac42',hairLight:'#ffda78',hairDark:'#ae642d',teal:'#257e77',dark:'#173d42',mint:'#81c1a0',cream:'#f4e6bd',orange:'#dc623c',gold:'#d6a64d',brown:'#634132',boot:'#343c3d',ink:'#243336'};
  // Boots, gaiters and deliberately tapered legs.
  const legs=[];
  for(const side of [-1,1]){
    const leg=group(body,side*.235,1.13,0);legs.push(leg);
    link(leg,[0,0,0],[side*.04,-.43,.035],.135,.155,C.dark);
    link(leg,[side*.04,-.35,.035],[side*.045,-.78,.035],.125,.115,C.cream);
    for(let j=0;j<3;j++)tube(leg,[[side*.045-.1,-.48-j*.08,.12],[side*.045,-.51-j*.08,.165],[side*.045+.1,-.48-j*.08,.12]],.018,C.brown);
    ell(leg,C.boot,side*.045,-.88,.14,.18,.19,.31);
    ell(leg,C.brown,side*.045,-1.01,.145,.18,.065,.30);
    const cuff=mesh(leg,new T.CylinderGeometry(.161,.148,.16,16),C.brown,[side*.045,-.69,.04]);
    ell(leg,C.gold,side*.045+.11,-.69,.15,.04,.045,.02,false);
  }
  // Short coat, split hem, shirt, leather belt and buckle.
  const torso=mesh(body,new T.CylinderGeometry(.32,.42,.73,24),C.teal,[0,1.47,0],[1,1,.72]);
  shape(body,[[-.17,.26],[.17,.26],[.14,-.32],[-.14,-.32]],.04,C.cream,[0,1.49,.263]);
  for(const side of [-1,1]){
    const tail=shape(body,[[0,.12],[side*.34,.15],[side*.46,-.32],[side*.11,-.4]],.09,C.teal,[side*.055,1.15,.06]);tail.rotation.y=side*-.2;
    tube(body,[[side*.33,1.64,.195],[side*.36,1.34,.23],[side*.45,.86,.16]],.021,C.mint);
  }
  mesh(body,new T.CylinderGeometry(.385,.385,.115,32),C.brown,[0,1.22,0],[1,1,.8]);
  mesh(body,new T.BoxGeometry(.18,.14,.045),C.gold,[.03,1.22,.32],[1,1,1],true);
  mesh(body,new T.BoxGeometry(.1,.075,.05),C.dark,[.03,1.22,.35], [1,1,1],false,false);
  // Cross-body strap and a little satchel.
  link(body,[-.27,1.82,.36],[.29,1.20,.42],.055,.055,C.brown);
  const bag=group(body,-.48,1.12,-.05);ell(bag,C.brown,0,0,0,.20,.24,.16);
  ell(bag,C.gold,.01,.05,.15,.045,.05,.02,false);
  tube(bag,[[-.14,.11,.1],[0,.07,.17],[.14,.11,.1]],.026,C.gold);
  // Arms have shoulder seams, rolled cuffs, gloves and separate thumbs.
  const arms=[];
  for(const side of [-1,1]){
    const arm=group(body,side*.36,1.76,0);arms.push(arm);arm.rotation.z=side*.14;
    link(arm,[0,0,0],[side*.15,-.34,.025],.13,.17,C.teal);
    ell(arm,C.mint,side*.15,-.32,.025,.155,.11,.15);
    link(arm,[side*.15,-.4,.025],[side*.18,-.63,.07],.09,.105,C.skin);
    ell(arm,C.brown,side*.18,-.66,.07,.112,.13,.1);
    ell(arm,C.skin,side*.18,-.78,.105,.115,.12,.11);
    ell(arm,C.skin,side*.105,-.73,.17,.048,.08,.056);
  }
  ell(body,C.skin,0,1.92,0,.13,.2,.13);
  // Scarf collar and a flowing, double-curved tail.
  const collar=mesh(body,new T.TorusGeometry(.27,.105,10,40),C.orange,[0,1.88,0],[1,1,.7]);collar.rotation.x=Math.PI/2;
  ell(body,C.orange,.24,1.88,.13,.14,.12,.12);
  const scarf=shape(body,[[.23,1.91],[.52,1.96],[.83,1.81],[1.08,1.9],[.98,1.65],[.7,1.6],[.47,1.75]],.045,C.orange,[0,0,-.19]);scarf.rotation.y=-.2;
  tube(body,[[.47,1.87,-.15],[.7,1.73,-.15],[.98,1.78,-.13]],.014,C.gold);
  // Head is sculpted from a sphere: broad cheeks, narrow jaw, not a sphere head.
  const head=group(body,0,2.41,0), headGeo=new T.SphereGeometry(1,40,32);
  const hp=headGeo.attributes.position;
  for(let i=0;i<hp.count;i++){const y=hp.getY(i);if(y<-.15)hp.setX(i,hp.getX(i)*(1+(y+.15)*.27));}
  headGeo.computeVertexNormals();
  mesh(head,headGeo,C.skin,[0,0,0],[.49,.56,.415]);
  for(const side of [-1,1]){
    ell(head,C.skin,side*.47,-.025,0,.11,.155,.085);
    ell(head,'#d98f6a',side*.505,-.025,.055,.044,.079,.023,false);
    ell(head,'#e99c78',side*.3,-.16,.335,.10,.045,.025,false);
    // Layered anime eye whites, irises, pupils, upper lids and two catch lights.
    const eye=group(head,side*.195,.035,.357);eye.rotation.y=side*.22;
    ell(eye,C.ink,0,0,0,.137,.17,.055,false);
    ell(eye,'#fff8dc',0,-.008,.022,.119,.145,.045,false);
    ell(eye,'#337b76',-side*.012,-.005,.061,.071,.115,.025,false);
    ell(eye,C.ink,-side*.012,.008,.081,.037,.083,.012,false);
    ell(eye,'#8fd6b5',-side*.012,-.075,.08,.043,.029,.012,false);
    ell(eye,'#ffffff',-.024,.05,.09,.029,.036,.012,false);
    ell(eye,'#ffffff',.025,-.026,.092,.013,.016,.008,false);
    tube(head,[[side*.09,.24,.365],[side*.20,.265,.37],[side*.31,.235,.32]],.025,C.hairDark);
  }
  ell(head,C.skin,0,-.115,.412,.064,.08,.075);
  tube(head,[[-.088,-.265,.348],[0,-.287,.377],[.088,-.26,.349]],.012,C.brown);
  // Golden swept locks. Each lock is a curved, beveled solid mesh.
  const cap=mesh(head,new T.SphereGeometry(1,32,20,0,Math.PI*2,0,Math.PI*.57),C.hair,[0,.12,-.045],[.525,.53,.45]);cap.rotation.x=-.14;
  function lock(points,z,depth,color){const s=new T.Shape();s.moveTo(...points[0]);for(let i=1;i<points.length;i+=3){if(points[i+2])s.bezierCurveTo(...points[i],...points[i+1],...points[i+2]);}s.closePath();return mesh(head,new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,curveSegments:12}),color,[0,0,z]);}
  lock([[-.38,.48],[-.22,.69],[.12,.65],[.29,.44],[.18,.38],[.03,.10],[-.15,.12],[-.06,.24],[-.07,.39],[-.07,.4],[-.18,.31],[-.28,.18],[-.36,.13],[-.31,.25],[-.31,.37],[-.38,.48]],.30,.10,C.hairLight);
  lock([[.08,.52],[.29,.59],[.49,.37],[.47,.04],[.37,.09],[.27,.24],[.26,.33],[.22,.4],[.13,.44],[.08,.52]],.30,.09,C.hair);
  lock([[-.39,.34],[-.53,.26],[-.53,-.03],[-.42,-.16],[-.38,-.02],[-.32,.08],[-.39,.34]],.08,.17,C.hair);
  lock([[.37,.33],[.56,.22],[.52,-.11],[.41,-.2],[.43,-.03],[.34,.12],[.37,.33]],.02,.17,C.hair);
  lock([[-.10,.51],[-.3,.65],[-.2,.83],[.03,.74],[.0,.67],[.10,.63],[.16,.55],[-.04,.61],[-.06,.57],[-.10,.51]],-.02,.13,C.hairLight);
  tube(head,[[-.24,.45,.445],[-.12,.49,.47],[.02,.4,.46]],.013,'#fff0af');
  // Teal ear ornament.
  mesh(head,new T.OctahedronGeometry(.07),C.teal,[-.53,-.21,.05],[.55,1.3,.6],true);
  // A storybook sword, strapped diagonally across the back.
  const sword=group(body,.29,1.4,-.30);sword.rotation.z=-.56;
  shape(sword,[[-.075,-.6],[0,-.84],[.075,-.6],[.09,.38],[-.09,.38]],.055,'#c6ded5');
  shape(sword,[[0,-.79],[.05,-.59],[.065,.33],[0,.33]],.012,'#f8f2d1',[0,0,.045]);
  const guard=mesh(sword,new T.BoxGeometry(.41,.10,.13),C.gold,[0,.4,0],[1,1,1],true);guard.rotation.z=.08;
  link(sword,[0,.46,0],[0,.82,0],.055,.065,C.brown);
  for(let j=0;j<4;j++)mesh(sword,new T.TorusGeometry(.061,.012,6,12),C.gold,[0,.51+j*.073,0]).rotation.x=Math.PI/2;
  mesh(sword,new T.OctahedronGeometry(.10),C.teal,[0,.89,0],[.85,1.2,.8],true);
  let current=0;
  function style(mode,camera){
    current=mode;
    const l=new T.Vector3(-3,5,6).transformDirection(camera.matrixWorldInverse);
    for(const m of shaders.values()){m.uniforms.mode.value=mode;m.uniforms.light.value.copy(l);}
    for(const m of surfaces){m.material=mode===10?physical.get(m.userData.key):shaders.get(m.userData.key);m.material.flatShading=mode===3;
      // Flat shading uses face normals, which Three's derivative normal path provides.
      if(mode===3 && !m.userData.flat){m.userData.smooth=m.geometry;m.userData.flat=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();m.userData.flat.computeVertexNormals();}
      m.geometry=mode===3?m.userData.flat:(m.userData.smooth||m.geometry);
    }
    for(const o of outlines)o.visible=[0,4].includes(mode);
  }
  function animate(t,on){
    body.position.y=on?Math.sin(t*2)*.025:0;
    head.rotation.z=on?Math.sin(t*.9)*.018:0;
    scarf.rotation.x=on?Math.sin(t*2.4)*.06:0;
    arms[0].rotation.x=on?Math.sin(t*1.7)*.025:0;
  }
  return {root,body,style,animate,get mode(){return current;}};
}
