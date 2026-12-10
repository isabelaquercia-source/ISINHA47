// Keep the supplied geometry and UVs; only add reversible material studies.
function preparePaladin(T,root){
  root.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(root),size=box.getSize(new T.Vector3());
  if(!Number.isFinite(size.y)||size.y<=0)throw new Error('Modelo sem volume válido.');
  const center=box.getCenter(new T.Vector3()),scale=3.2/size.y;
  const pivot=new T.Group();pivot.add(root);root.position.sub(new T.Vector3(center.x,box.min.y,center.z));pivot.scale.setScalar(scale);pivot.updateMatrixWorld(true);
  const meshes=[];pivot.traverse(m=>{if(m.isMesh)meshes.push(m);});
  const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;
  const ink=new T.ShaderMaterial({side:T.BackSide,uniforms:{width:{value:.009}},vertexShader:'uniform float width;void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.xyz+=normalize(normalMatrix*normal)*width;gl_Position=projectionMatrix*p;}',fragmentShader:'void main(){gl_FragColor=vec4(.07,.09,.13,1.);}'});
  const samples=[];let triangles=0;
  for(const m of meshes){
    const original=m.material,geo=m.geometry;
    // These exports may contain POSITION only. ShaderMaterial cannot rely on
    // GLTFLoader's flat-shaded standard-material fallback to supply normals.
    if(!geo.attributes.normal)geo.computeVertexNormals();
    if(Array.isArray(original))throw new Error('Esperado um material por parte.');
    const base={map:original.map||null,color:original.color?.clone()||new T.Color('#c9d1db'),side:original.side};
    const unlit=new T.MeshBasicMaterial(base);
    const smooth=new T.MeshStandardMaterial({...base,roughness:.7,metalness:.12});
    const toon=new T.ShaderMaterial({uniforms:{colorMap:{value:original.map||white},tint:{value:base.color},light:{value:new T.Vector3(-3,5,6).normalize()},rim:{value:1}},vertexShader:'varying vec2 vUv;varying vec3 vN;varying vec3 vP;void main(){vUv=uv;vN=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:`uniform sampler2D colorMap;uniform vec3 tint;uniform vec3 light;uniform float rim;varying vec2 vUv;varying vec3 vN;varying vec3 vP;void main(){vec3 n=normalize(vN);float d=max(0.,dot(n,light));float band=d>.65?1.12:(d>.22?.85:.60);vec3 c=texture2D(colorMap,vUv).rgb*tint*band;float r=pow(1.-max(0.,dot(n,normalize(-vP))),3.);c+=vec3(.40,.49,.57)*r*.19*rim;gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`});
    // Averaged coincident normals close the hull at texture seams.
    const hull=geo.clone(),p=hull.attributes.position,n=hull.attributes.normal;
    if(!n)hull.computeVertexNormals();
    const normal=hull.attributes.normal,sums=new Map(),keys=[];
    for(let i=0;i<p.count;i++){
      const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*100000)).join(',');keys.push(key);
      if(!sums.has(key))sums.set(key,new T.Vector3());sums.get(key).add(new T.Vector3(normal.getX(i),normal.getY(i),normal.getZ(i)));
      if(i%17===0)samples.push(new T.Vector3(p.getX(i),p.getY(i),p.getZ(i)).applyMatrix4(m.matrixWorld).x);
    }
    for(const v of sums.values())v.normalize();
    for(let i=0;i<p.count;i++){const v=sums.get(keys[i]);normal.setXYZ(i,v.x,v.y,v.z);}
    const outline=new T.Mesh(hull,ink);outline.userData.outline=true;m.add(outline);
    m.userData.studies={unlit,smooth,toon,outline};triangles+=(geo.index?geo.index.count:p.count)/3;
  }
  samples.sort((a,b)=>a-b);
  const focusX=samples.length?samples[Math.floor(samples.length/2)]:0;
  function style(id,camera,strength=1){
    const light=new T.Vector3(-3,5,6).transformDirection(camera.matrixWorldInverse);
    ink.uniforms.width.value=.009*strength;
    for(const m of meshes){const s=m.userData.studies;m.material=id==='original'?s.unlit:id==='soft'?s.smooth:s.toon;s.toon.uniforms.light.value.copy(light);s.toon.uniforms.rim.value=id==='anime'?1:0;s.outline.visible=id==='anime'&&strength>0;}
  }
  function frame(aspect,face=false){
    const height=face?.9:3.2,width=face?.9:size.x*scale;
    const angle=T.MathUtils.degToRad(16),limitingAngle=Math.min(angle,Math.atan(Math.tan(angle)*aspect));
    // A sphere fit accounts for depth/perspective at every orbit angle. A
    // width/height-only fit clips near-side feet when the sword faces camera.
    const radius=Math.hypot(size.x,size.y,size.z)*scale/2+.02;
    const distance=face?Math.max(height,width/aspect)/(2*Math.tan(angle))*1.16:radius/Math.sin(limitingAngle)*1.04;
    return {target:new T.Vector3(face?focusX:0,face?2.77:1.58,0),distance};
  }
  return {root:pivot,style,frame,triangles:Math.round(triangles),textured:meshes.some(m=>!!m.userData.studies.unlit.map)};
}
