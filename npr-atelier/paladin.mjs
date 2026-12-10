import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.mjs';
import {clone as cloneSkeleton} from './vendor/SkeletonUtils.mjs';

// The textured GLB supplied by Isabela. The offline builder embeds this URL.
const assetURL=new URL('./assets/paladin-animated.glb',import.meta.url).href;
let template;
let pending;
let clips=[];
const controllers=new Set();
const playback={index:0,playing:!matchMedia('(prefers-reduced-motion: reduce)').matches,speed:1};
export const paladinAnimations=[];
export function getPaladinPlayback(){return {...playback};}
export function setPaladinPlayback(options,restart=false){
 Object.assign(playback,options);
 controllers.forEach(controller=>controller.configure(restart));
}
export function preparePaladin(){
 return pending||=(async()=>{
  const embedded=document.querySelector('#paladin-asset');
  const response=await fetch(embedded?.textContent.trim()||assetURL);
  if(!response.ok)throw new Error('Não foi possível carregar o paladino animado.');
  const stream=embedded?response.body.pipeThrough(new DecompressionStream('gzip')):response.body;
  const gltf=await new GLTFLoader().parseAsync(await new Response(stream).arrayBuffer(),'');
  template=gltf.scene;
  template.updateMatrixWorld(true);
  clips=gltf.animations;
  paladinAnimations.push(...clips.map((clip,index)=>({index,name:clip.name,duration:clip.duration})));
  playback.index=Math.max(0,clips.findIndex(clip=>clip.name==='Sword Idle'));
 })();
}

export function createPaladin(){
 if(!template)throw new Error('O paladino enviado ainda não foi carregado.');
 const model=cloneSkeleton(template);
 // This animated rig already faces the catalog camera (+Z).
 // Each view owns its geometry; textures remain shared across the catalog.
 model.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();o.frustumCulled=false;}});
 const wrapper=new THREE.Group();wrapper.add(model);
 const bounds=new THREE.Box3().setFromObject(wrapper);
 const size=bounds.getSize(new THREE.Vector3());
 const center=bounds.getCenter(new THREE.Vector3());
 const scale=3.6/size.y;
 wrapper.scale.setScalar(scale);
 wrapper.position.set(-center.x*scale,.24-bounds.min.y*scale,-center.z*scale);
 wrapper.updateMatrixWorld(true);
 wrapper.userData.source='Isabela / 20261210_1107_hunyuan_collar.glb';
 const mixer=new THREE.AnimationMixer(model);
 const hips=model.getObjectByName('mixamorigHips');
 const anchor=hips?.position.clone();
 const verticalScale=hips?.getWorldScale(new THREE.Vector3()).y||scale;
 let index=-1;
 function centerMotion(){if(hips){hips.position.x=anchor.x;hips.position.z=anchor.z;}}
 const controller={
  model:wrapper,
  frame:{minY:0,maxY:4.2},
  configure(restart=false){
   if(index!==playback.index||restart){
    mixer.stopAllAction();index=playback.index;
    if(clips[index])mixer.clipAction(clips[index]).reset().play();
    mixer.update(0);
    // Fit the entire clip's vertical excursion, not only its first pose.
    // Keep the pedestal in frame for airborne idle/attack clips too.
    const track=clips[index]?.tracks.find(t=>t.name===`${hips?.name}.position`);
    let low=anchor?.y||0,high=low;
    if(track)for(let i=1;i<track.values.length;i+=3){low=Math.min(low,track.values[i]);high=Math.max(high,track.values[i]);}
    controller.frame.minY=Math.min(0,.24+(low-(anchor?.y||0))*verticalScale-.25);
    controller.frame.maxY=Math.max(4.2,3.84+(high-(anchor?.y||0))*verticalScale+.4);
   }
   mixer.timeScale=playback.speed;centerMotion();
  },
  tick(delta){if(!playback.playing)return false;mixer.update(delta);centerMotion();return true;},
  dispose(){controllers.delete(controller);mixer.stopAllAction();mixer.uncacheRoot(model);const skeletons=new Set();model.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton);});skeletons.forEach(skeleton=>skeleton.dispose());}
 };
 controllers.add(controller);controller.configure();
 return controller;
}
