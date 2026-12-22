import test from "node:test";
import assert from "node:assert/strict";
import * as T from "./vendor/three.module.min.js";
import {material,makeWorld,figure,MATERIAL_FAMILIES,QUALITY_TIERS} from "./world.mjs";

test("materiais clonados mantêm as três bandas e a luz de recorte",(t)=>{
  const original=material(0x777389);
  const warn=t.mock.method(console,"warn",()=>{});
  const clone=original.clone();
  assert.equal(warn.mock.callCount(),0);
  assert.ok(clone.isMeshToonMaterial);
  assert.equal(clone.color.getHex(),original.color.getHex());
  assert.equal(clone.gradientMap,original.gradientMap);
  assert.equal(clone.gradientMap.minFilter,T.NearestFilter);
  const data=clone.gradientMap.image.data;
  assert.equal(new Set(data.filter((_,i)=>i%4===0)).size,3);
  const shader={fragmentShader:"#include <emissivemap_fragment>"};
  clone.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/totalEmissiveRadiance \+= .*rim/);
});

test("famílias de material separam folhagem, pedra, metal, tecido e emissivo",(t)=>{
  const warn=t.mock.method(console,"warn",()=>{});
  const families=["foliage","stone","metal","cloth","emissive"];
  const keys=new Set();
  for(const family of families){
    const m=material(0x8899aa,family);
    assert.ok(m.isMeshToonMaterial);
    assert.equal(m.family,family);
    assert.equal(m.userData.family,family);
    assert.equal(m.userData.roughness,MATERIAL_FAMILIES[family].roughness);
    assert.equal(m.userData.metalness,MATERIAL_FAMILIES[family].metalness);
    keys.add(m.customProgramCacheKey());
    const cloned=m.clone();
    assert.equal(cloned.family,family);
    assert.equal(cloned.customProgramCacheKey(),m.customProgramCacheKey());
  }
  assert.equal(keys.size,families.length);
  assert.equal(warn.mock.callCount(),0);

  const metalShader={fragmentShader:"#include <emissivemap_fragment>"};
  material(0xd2daee,"metal").onBeforeCompile(metalShader);
  assert.match(metalShader.fragmentShader,/halfDir/);
  assert.match(metalShader.fragmentShader,/specTint/);

  const foliageShader={fragmentShader:"#include <emissivemap_fragment>"};
  material(0x4a5d54,"foliage").onBeforeCompile(foliageShader);
  assert.doesNotMatch(foliageShader.fragmentShader,/specTint/);

  const emissiveMat=material(0x88ccff,"emissive");
  assert.equal(emissiveMat.emissive.getHex(),0x88ccff);
  assert.ok(emissiveMat.emissiveIntensity>0.4);
});

test("marcadores aceitam a cor de objetivo sem a rampa de iluminação",()=>{
  const color="#ffd78e";
  const {pins,sun}=makeWorld(new T.Scene(),color);
  assert.ok(pins.length>0);
  for(const pin of pins){
    assert.ok(pin.material.isMeshBasicMaterial);
    assert.equal(pin.material.color.getHexString(),color.slice(1));
  }
  assert.ok(sun?.isDirectionalLight);
  assert.equal(sun.castShadow,true);
});

test("personagens recebem sombra de contato suave e presets de qualidade escalam DPR e sombras",()=>{
  const scene=new T.Scene();
  const {g}=figure(scene,{id:"paladino",accent:0xe8c474},0,0);
  const contact=g.children.find(c=>c.userData?.contactShadow);
  assert.ok(contact?.isMesh);
  assert.equal(contact.material.transparent,true);
  assert.equal(contact.material.depthWrite,false);

  assert.ok(QUALITY_TIERS.low.maxDpr>=1.25 && QUALITY_TIERS.low.maxDpr<=1.5);
  assert.ok(QUALITY_TIERS.low.shadowSize<QUALITY_TIERS.high.shadowSize);
});
