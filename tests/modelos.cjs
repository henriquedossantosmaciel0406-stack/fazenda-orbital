const {test}=require('node:test');
const assert=require('node:assert/strict');
const {registerHooks}=require('node:module');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const base=pathToFileURL(path.resolve(__dirname,'../js/vendor/three')+'/');
registerHooks({resolve(id,context,next){
  if(id==='three'||id.startsWith('three/addons/'))return {url:new URL(id==='three'?'three.module.min.js':id.slice(6),base).href,shortCircuit:true};
  return next(id,context);
}});
globalThis.matchMedia=()=>({matches:false});
globalThis.document={querySelector:()=>null,getElementById:()=>null};
globalThis.addEventListener=()=>{};
globalThis.window=globalThis;
globalThis.location=new URL('http://localhost');
test('Modelos dos companheiros, animação e geometria de cada ancoradouro',async()=>{
  const THREE=await import('three');
  const {slots,onBridge,offsetAt,localOffset}=await import('../js/harbor.js');
  const {makeCompanion,animateCompanion}=await import('../js/companions.js');
  const {pier,skyGardens}=await import('../js/landmarks.js');
  const check=o=>{o.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(o,true);
    assert(!box.isEmpty());assert(box.min.toArray().concat(box.max.toArray()).every(Number.isFinite));};
  for(const id of ['panda','moth','deer']){
    const pet=makeCompanion(id);
    for(const v of [0,.35,1]){animateCompanion(pet,.1,4,v);check(pet);}
  }
  const s=new THREE.Scene();skyGardens(s)(2,'alta');check(s);
  assert.equal(slots.length,6);
  for(const o of slots){
    const g=new THREE.Group();pier(g,o);check(g);
    assert(onBridge(o,o.bridge.x,o.bridge.z));
    for(const [x,z] of [[-40,-200],[-90,-95],[-32,6]]){
      const off=localOffset(o,z);
      assert.equal(offsetAt(o,off.x+x,off.z+z),off);
    }
    for(const b of slots)if(b!==o)assert(Math.abs(b.cx-o.cx)>=100||Math.abs(b.cz-o.cz)>=122);
  }
});