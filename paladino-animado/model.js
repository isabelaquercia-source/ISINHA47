function prepareAnimatedPaladin(T,root){
 const clip=root.animations?.[0];
 if(!clip||!(clip.duration>0))throw new Error('O arquivo não contém um clipe de animação válido.');
 const meshes=[];root.traverse(m=>{if(m.isMesh){if(!m.geometry.attributes.normal)m.geometry.computeVertexNormals();meshes.push(m);}});
 if(!meshes.some(m=>m.isSkinnedMesh))throw new Error('O arquivo não contém uma malha ligada ao esqueleto.');
 const mixer=new T.AnimationMixer(root),action=mixer.clipAction(clip).play(),envelope=new T.Box3();
 // Include the punch's movement, not just its bind pose, in the camera fit.
 const samples=Math.min(60,Math.max(24,Math.ceil(clip.duration*30)));
 for(let i=0;i<=samples;i++){
  mixer.setTime(clip.duration*i/samples);root.updateMatrixWorld(true);
  for(const m of meshes)if(m.isSkinnedMesh)m.skeleton.update();
  envelope.union(new T.Box3().setFromObject(root,true));
 }
 mixer.setTime(0);root.updateMatrixWorld(true);
 const size=envelope.getSize(new T.Vector3()),center=envelope.getCenter(new T.Vector3());
 if(!Number.isFinite(size.y)||size.y<=0)throw new Error('O modelo não tem altura válida.');
 const factor=3.2/size.y,pivot=new T.Group();pivot.add(root);root.position.sub(new T.Vector3(center.x,envelope.min.y,center.z));pivot.scale.setScalar(factor);
 const gradient=new T.DataTexture(new Uint8Array([115,185,255]),3,1,T.RedFormat);gradient.minFilter=gradient.magFilter=T.NearestFilter;gradient.generateMipmaps=false;gradient.unpackAlignment=1;gradient.needsUpdate=true;
 const ink=new T.ShaderMaterial({side:T.BackSide,uniforms:{width:{value:.009}},vertexShader:`
 #include <common>
 #include <skinning_pars_vertex>
 uniform float width;
 void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
  mvPosition.xyz+=normalize(transformedNormal)*width;
  gl_Position=projectionMatrix*mvPosition;
 }`,fragmentShader:'void main(){gl_FragColor=vec4(.07,.085,.12,1.);}'});
 let triangles=0,bones=0,textured=false;
 for(const m of meshes){
  const originals=Array.isArray(m.material)?m.material:[m.material];
  const original=originals.map(mat=>new T.MeshBasicMaterial({map:mat.map,color:mat.color?.clone()||new T.Color('white'),side:mat.side,transparent:mat.transparent,opacity:mat.opacity,alphaTest:mat.alphaTest}));
  const toon=originals.map(mat=>new T.MeshToonMaterial({map:mat.map,color:mat.color?.clone()||new T.Color('white'),gradientMap:gradient,side:mat.side,transparent:mat.transparent,opacity:mat.opacity,alphaTest:mat.alphaTest}));
  textured ||= originals.some(mat=>!!mat.map);
  const geo=m.geometry.clone(),p=geo.attributes.position,n=geo.attributes.normal,sums=new Map(),keys=[];
  for(let i=0;i<p.count;i++){const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*100000)).join(',');keys.push(key);if(!sums.has(key))sums.set(key,new T.Vector3());sums.get(key).add(new T.Vector3(n.getX(i),n.getY(i),n.getZ(i)));}
  for(const v of sums.values())v.normalize();for(let i=0;i<p.count;i++){const v=sums.get(keys[i]);n.setXYZ(i,v.x,v.y,v.z);}
  const hull=m.isSkinnedMesh?new T.SkinnedMesh(geo,ink):new T.Mesh(geo,ink);
  hull.position.copy(m.position);hull.quaternion.copy(m.quaternion);hull.scale.copy(m.scale);m.parent.add(hull);
  if(m.isSkinnedMesh){hull.bindMode=m.bindMode;hull.bind(m.skeleton,m.bindMatrix);bones=Math.max(bones,m.skeleton.bones.length);}
  hull.frustumCulled=m.frustumCulled=false;
  m.userData.paintings={original,toon,hull,multiple:Array.isArray(m.material)};
  triangles+=(m.geometry.index?.count||p.count)/3;
 }
 pivot.updateMatrixWorld(true);
 function style(mode,width=1){
  ink.uniforms.width.value=.009*width;
  for(const m of meshes){const s=m.userData.paintings,paint=mode==='original'?s.original:s.toon;m.material=s.multiple?paint:paint[0];s.hull.visible=mode==='anime'&&width>0;}
 }
 function frame(aspect){const a=T.MathUtils.degToRad(16),limiting=Math.min(a,Math.atan(Math.tan(a)*aspect)),radius=Math.hypot(size.x,size.y,size.z)*factor/2+.07;return{target:new T.Vector3(0,1.6,0),distance:radius/Math.sin(limiting)*1.05};}
 function setTime(t){action.paused=false;mixer.setTime(Math.min(Math.max(0,t),clip.duration-1e-5));pivot.updateMatrixWorld(true);}
 style('anime');
 return{root:pivot,mixer,action,clip,style,frame,setTime,meshes,bones,triangles:Math.round(triangles),textured};
}
