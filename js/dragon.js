import * as THREE from 'three';
import {burst} from './effects.js';

let model;
function loadDragon(){
  if(!model)model=import('three/addons/loaders/GLTFLoader.js')
    .then(({GLTFLoader})=>new GLTFLoader().loadAsync(new URL('../assets/models/dragao-rick.glb',import.meta.url).href))
    .catch(error=>{model=null;throw error;});
  return model;
}

export async function dressDragon(pet,fallback){
  const data=pet.userData.pet;
  const gltf=await loadDragon();
  if(data.removed)return;
  const rig=gltf.scene.clone(true);
  rig.rotation.y=-Math.PI/2;
  rig.scale.setScalar(.205);
  pet.add(rig);fallback.visible=false;
  const mixer=new THREE.AnimationMixer(rig);
  const clips=Object.fromEntries(gltf.animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
  clips.Vigilia.play();
  clips.Voo.play().setEffectiveWeight(0);
  clips.Sopro.setLoop(THREE.LoopOnce,1);
  if(data.breath){clips.Sopro.reset().play();clips.Sopro.time=data.breath.age;}
  data.rig={rig,mixer,clips,mouth:rig.getObjectByName('Boca'),weight:0};
}

export function dragonBreath(pet,x,z){
  if(!pet||pet.userData.pet.type!=='dragon')return;
  const data=pet.userData.pet;
  data.breath={x,z,age:0,pulse:0};
  data.rig?.clips.Sopro.reset().play();
}

const muzzle=new THREE.Vector3();
export function animateDragon(pet,dt,t,pace){
  const data=pet.userData.pet,rig=data.rig,b=data.breath;
  if(rig){
    rig.weight=THREE.MathUtils.damp(rig.weight,pace,5,dt);
    const base=b?1-Math.min(1,b.age*8,(1.5-b.age)*6):1;
    rig.clips.Vigilia.setEffectiveWeight((1-rig.weight)*base);
    rig.clips.Voo.setEffectiveWeight(rig.weight*base);
    rig.rig.position.y=.28+.085*Math.sin(t*3.4);
    rig.mixer.update(dt);
  }
  if(!b)return;
  b.age+=dt;
  if(b.age>=1.5){data.breath=null;return;}
  const angle=Math.atan2(b.x-pet.position.x,b.z-pet.position.z)-pet.rotation.y;
  pet.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*15);
  b.pulse-=dt;
  if(b.age<.40||b.age>1.13||b.pulse>0)return;
  b.pulse=.065;
  if(rig)rig.mouth.getWorldPosition(muzzle);
  else muzzle.set(0,1.05,.6).applyMatrix4(pet.matrixWorld);
  for(let i=0;i<9;i++){
    const u=(i+Math.random())/9;
    burst(THREE.MathUtils.lerp(muzzle.x,b.x,u),THREE.MathUtils.lerp(muzzle.y,.55,u)+.12*Math.sin(u*Math.PI),
      THREE.MathUtils.lerp(muzzle.z,b.z,u),i%3===0?0xffc64b:0xff5422,2,.10+.32*u,.35);
  }
}
