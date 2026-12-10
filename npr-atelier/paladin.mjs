import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.mjs';

// The textured GLB supplied by Isabela. The offline builder embeds this URL.
const assetURL=new URL('./assets/paladin.glb',import.meta.url).href;
let template;
let pending;
export function preparePaladin(){
 return pending||=new GLTFLoader().loadAsync(assetURL).then(gltf=>{
  template=gltf.scene;
  template.updateMatrixWorld(true);
 });
}

export function createPaladin(){
 if(!template)throw new Error('O paladino enviado ainda não foi carregado.');
 const model=template.clone(true);
 // This supplied GLB faces -Z; the catalog's default camera looks from +Z.
 model.rotation.y+=Math.PI;
 // Each view owns its geometry; textures remain shared across the catalog.
 model.traverse(o=>{if(o.isMesh)o.geometry=o.geometry.clone();});
 const wrapper=new THREE.Group();wrapper.add(model);
 const bounds=new THREE.Box3().setFromObject(wrapper);
 const size=bounds.getSize(new THREE.Vector3());
 const center=bounds.getCenter(new THREE.Vector3());
 const scale=3.6/size.y;
 wrapper.scale.setScalar(scale);
 wrapper.position.set(-center.x*scale,.24-bounds.min.y*scale,-center.z*scale);
 wrapper.userData.source='Isabela / tmpk1kphpp0.glb';
 return wrapper;
}
