import * as THREE from 'three';
import {burst} from './effects.js';

const up=new THREE.Vector3(0,1,0),destination=new THREE.Vector3(),direction=new THREE.Vector3();
const ringCount=16,sides=10;
function flameMesh(){
  const position=[],index=[];
  for(let ring=0;ring<=ringCount;ring++){
    for(let i=0;i<sides;i++){
      const a=i*Math.PI*2/sides,u=ring/ringCount;
      position.push(Math.cos(a),u,Math.sin(a));
      if(ring<ringCount){
        const a=ring*sides+i,b=ring*sides+(i+1)%sides;
        index.push(a,b,a+sides,b,b+sides,a+sides);
      }
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));geo.setIndex(index);
  const material=new THREE.ShaderMaterial({
    uniforms:{clock:{value:0},strength:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending,
    vertexShader:`uniform float clock;uniform float strength;varying float v;varying float angle;
      void main(){v=position.y;angle=atan(position.z,position.x);
        float ripple=sin(18.*v-19.*clock+3.*angle);
        float radius=(.036+.20*pow(v,.78))*(1.+.19*ripple)*strength;
        vec3 p=vec3(position.x*radius,v,position.z*radius);
        p.x+=.05*v*sin(15.*v-clock*11.);p.z+=.04*v*sin(21.*v-clock*15.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float clock;uniform float strength;varying float v;varying float angle;
      void main(){float eddy=.5+.5*sin(25.*v-clock*18.+2.*sin(angle*3.+clock));
        vec3 c=mix(vec3(1.,.87,.35),vec3(1.,.13,.025),clamp(v+eddy*.25,0.,1.));
        gl_FragColor=vec4(c,(.42+.44*eddy)*strength*(1.-smoothstep(.82,1.,v)));}`
  });
  const mesh=new THREE.Mesh(geo,material);mesh.visible=false;mesh.frustumCulled=false;return mesh;
}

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
  const flame=flameMesh();pet.add(flame);
  data.rig={rig,mixer,clips,flame,lastYaw:pet.rotation.y,bank:0,head:rig.getObjectByName('Cabeca'),mouth:rig.getObjectByName('Boca'),weight:0};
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
    rig.weight=THREE.MathUtils.damp(rig.weight,pace,4,dt);
    const envelope=b?Math.max(0,Math.min(1,b.age/.22,(1.8-b.age)/.32)):0;
    rig.clips.Vigilia.setEffectiveWeight((1-rig.weight)*(1-envelope));
    rig.clips.Voo.setEffectiveWeight(rig.weight*(1-envelope));
    rig.clips.Sopro.setEffectiveWeight(envelope);
    const delta=pet.rotation.y-rig.lastYaw;
    rig.lastYaw=pet.rotation.y;
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta))/Math.max(.001,dt);
    rig.bank=THREE.MathUtils.damp(rig.bank,THREE.MathUtils.clamp(turn*.085,-.35,.35)*rig.weight,5,dt);
    rig.rig.rotation.order='YXZ';rig.rig.rotation.x=rig.bank;
    rig.rig.position.y=THREE.MathUtils.damp(rig.rig.position.y,rig.weight*.78,3.2,dt);
    rig.mixer.update(dt);rig.flame.visible=false;
  }
  if(!b)return;
  b.age+=dt;
  if(b.age>=1.8){data.breath=null;return;}
  const angle=Math.atan2(b.x-pet.position.x,b.z-pet.position.z)-pet.rotation.y;
  pet.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*14));
  destination.set(b.x,.55,b.z);
  if(rig){
    const aim=Math.min(1,b.age/.48,(1.8-b.age)/.32);
    rig.head.getWorldPosition(muzzle);
    const pitch=Math.atan2(destination.y-muzzle.y,Math.max(.6,Math.hypot(destination.x-muzzle.x,destination.z-muzzle.z)));
    rig.head.rotateZ(THREE.MathUtils.clamp(pitch*.75,-.72,.27)*aim);
    rig.mouth.getWorldPosition(muzzle);
  }else muzzle.set(0,1.05,.6).applyMatrix4(pet.matrixWorld);
  if(b.age<.60||b.age>1.46)return;
  const strength=Math.min(1,(b.age-.60)/.18,(1.46-b.age)/.18);
  if(rig){
    const flame=rig.flame;
    flame.position.copy(muzzle);pet.worldToLocal(flame.position);
    direction.copy(destination);pet.worldToLocal(direction).sub(flame.position);
    flame.scale.y=Math.max(.01,direction.length()*Math.min(1,(b.age-.60)/.14));
    flame.quaternion.setFromUnitVectors(up,direction.normalize());
    flame.material.uniforms.clock.value=b.age;flame.material.uniforms.strength.value=strength;
    flame.visible=true;
  }
  b.pulse-=dt;
  if(b.pulse>0)return;
  b.pulse=.075;
  burst(b.x,.5,b.z,0xff6c25,4,1.0,1.8);
  burst(muzzle.x,muzzle.y,muzzle.z,0xffc44c,2,.25,.55);
}
