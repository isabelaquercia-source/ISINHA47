import test from "node:test";
import assert from "node:assert/strict";
import * as T from "./vendor/three.module.min.js";
import {material,makeWorld} from "./world.mjs";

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

test("marcadores aceitam a cor de objetivo sem a rampa de iluminação",()=>{
  const color="#ffd78e";
  const {pins}=makeWorld(new T.Scene(),color);
  assert.ok(pins.length>0);
  for(const pin of pins){
    assert.ok(pin.material.isMeshBasicMaterial);
    assert.equal(pin.material.color.getHexString(),color.slice(1));
  }
});
