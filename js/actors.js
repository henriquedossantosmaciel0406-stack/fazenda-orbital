import {makeCompanion,animateCompanion} from './companions.js';
import {makeDragon,animateDragon,dragonBreath} from './dragon.js';
import {touchesSolid} from './collision.js';
import * as THREE from 'three';
import {geo, mat} from './world.js';
import {mergeGroupStatic} from './optimize.js';

const ink=0x302C3A, cream=0xFFEBCC;
function piece(group,shape,color,x,y,z,sx=1,sy=1,sz=1) {
  const mesh=new THREE.Mesh(shape,mat(color)); mesh.scale.set(sx,sy,sz);
  mesh.position.set(x,y,z); mesh.castShadow=true; group.add(mesh); return mesh;
}
const oval=(g,c,x,y,z,w,h,d)=>piece(g,geo('sph',1,12,9),c,x,y,z,w,h,d);
function pivot(parent,x,y,z) {const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;}
function eyes(g,y,z,separation,r) {
  for(const side of [-1,1]) {
    oval(g,ink,side*separation,y,z,r*0.8,r,r*0.56);
    oval(g,0xFFFFEC,side*separation-0.22*r,y+0.36*r,z+0.47*r,r*0.24,r*0.24,r*0.16);
  }
}
function batch(g) { mergeGroupStatic(g); }
const shirts=[0x359C95,0xD68344,0x548AB9,0x9C72AE,0xD45E50,0x72994F];
export function makeFarmer(seed) {
  const root=new THREE.Group(),rig=pivot(root,0,0,0), torso=pivot(rig,0,0,0);
  const cloth=shirts[seed%shirts.length];
  const denim=0x304E68, honey=0xEDC47C, arms=[],legs=[];
  // Macacão pressurizado e mochila de cultivo, visíveis de frente e de costas.
  oval(torso,cream,0,0.76,0,0.30,0.32,0.21);
  piece(torso,geo('box',.39,.40,.18),denim,0,.77,-.21);
  piece(torso,geo('box',.26,.23,.05),cloth,0,.78,-.31);
  for(const side of [-1,1]){
    oval(torso,0x76DECE,side*.22,.76,-.21,.068,.18,.075);
    oval(torso,cloth,side*.245,.93,0,.14,.11,.145);
  }
  oval(torso,0x91BC64,.075,1.03,-.21,.045,.115,.03).rotation.z=-.55;
  oval(torso,0xACD878,-.045,1.01,-.21,.04,.09,.03).rotation.z=.65;
  piece(torso,geo('box',0.42,0.29,0.16),denim,0,0.65,0.12);
  piece(torso,geo('box',0.18,0.12,0.035),0x507490,0,0.67,0.21);
  for(const side of [-1,1]) {
    piece(torso,geo('box',0.067,0.27,0.048),denim,side*0.155,0.87,0.146).rotation.z=-side*0.15;
    oval(torso,honey,side*0.14,0.78,0.193,0.026,0.026,0.015);
    const arm=pivot(rig,side*0.26,0.90,0);
    oval(arm,cloth,side*0.035,-0.09,0,0.115,0.15,0.119);
    oval(arm,cream,side*0.045,-0.24,0.013,0.084,0.12,0.085);
    oval(arm,denim,side*.045,-.31,.025,.085,.075,.092);
    const leg=pivot(rig,side*0.125,0.53,0);
    oval(leg,denim,0,-0.155,0,0.118,0.19,0.132);
    oval(leg,0x715241,0,-0.382,0.045,0.124,0.137,0.173);
    piece(leg,geo('box',0.21,0.046,0.255),0x493B38,0,-0.491,0.052);
    batch(arm);batch(leg);arms.push(arm);legs.push(leg);
  }
  const head=pivot(rig,0,1.28,0);
  // Capacete de cerâmica e visor contínuo. Dois olhos de luz dão expressão à distância.
  oval(head,cream,0,.02,-.025,.395,.365,.34);
  oval(head,denim,0,.035,.155,.359,.258,.241);
  oval(head,0x244460,0,.052,.196,.33,.21,.22);
  for(const side of [-1,1]){
    oval(head,0xA8FFF0,side*.12,.063,.399,.031,.056,.017);
    const ear=piece(head,geo('cyl',.105,.105,.068,12),cloth,side*.385,.02,0);
    ear.rotation.z=Math.PI/2;
  }
  oval(head,0x83BBD4,-.15,.169,.347,.077,.017,.014).rotation.z=.25;
  piece(torso,geo('cyl',.205,.236,.09,12),denim,0,1.04,0);
  piece(torso,geo('box',.15,.078,.04),0x97F4CE,-.053,.82,.22);
  const crest=pivot(head,.08,.34,-.035);
  oval(crest,cloth,0,.019,0,.13,.045,.10);
  oval(crest,0xAEE77F,-.04,.093,0,.04,.097,.035).rotation.z=.55;
  oval(crest,0x68BC96,.045,.081,0,.041,.077,.035).rotation.z=-.58;
  batch(head);batch(torso);root.userData.pose={rig,head,legs,arms};return root;
}
export function animateFarmer(root,t,walk,air=0){
  const {rig,head,arms,legs}=root.userData.pose,step=Math.sin(t*9)*walk;
  rig.position.y=0.013*Math.sin(t*2.3)+0.045*Math.abs(step);
  head.rotation.z=0.035*Math.sin(t*2.3)*(1-walk);
  for(let i=0;i<2;i++){
    const s=i?1:-1;arms[i].rotation.x=s*step*0.53-air*0.38;legs[i].rotation.x=-s*step*0.63+air*0.23;
  }
}

export const PETS={
  dragon:{name:'Dragão de obsidiana',cost:0,admin:true,desc:'Exclusivo de Rick. Velocidade tripla, crescimento e rega em dobro, mais 200 espaços de estoque. Sopro de Brasa (F) transforma as plantas próximas.'},
  cat:{name:'Gato malhado',cost:0,desc:'Gato de botas claras e cauda em gancho.'},
  dog:{name:'Corgi caramelo',cost:160,desc:'Patinhas curtas e lenço de explorador.'},
  rabbit:{name:'Coelho da lua',cost:240,desc:'Orelha caída e patas largas para saltar.'},
  fox:{name:'Raposa cometa',cost:520,desc:'Enquanto acompanha você, aumenta sua velocidade em 15%.'},
  turtle:{name:'Tartaruga de musgo',cost:680,desc:'Enquanto acompanha você, cultivos e árvores crescem 20% mais rápido.'},
  moth:{name:'Mariposa-lua',cost:1450,desc:'Asas de céu estrelado. Aumenta a chance de colher em dobro em 12 pontos percentuais.'},
  panda:{name:'Panda do correio',cost:2100,desc:'Leva dois alforjes de viagem. Aumenta o estoque em 60 espaços enquanto acompanha você.'},
  deer:{name:'Cervo de âmbar',cost:3200,desc:'Galhadas de cristal e flores de sol. Aumenta em 15% o preço de venda dos itens que recebem bônus de mercado.'},
  axolotl:{name:'Axolote de orvalho',cost:840,desc:'Enquanto acompanha você, cada unidade de água da sua rega rende 30% mais.'}
};
export function makePet(type) {
  return type === 'dragon' ? makeDragon() : makeCompanion(type);
}

export function animatePet(pet, dt, time, pace) {
  if (pet.userData.pet.type === 'dragon') animateDragon(pet, dt, time, pace);
  else animateCompanion(pet, dt, time, pace);
}

export function releasePet(pet) {
  const data = pet.userData.pet;
  data.removed = true;
  data.dispose?.();
  pet.removeFromParent();
  pet.traverse(obj => {
    if (obj.userData.ownedGeometry) obj.geometry.dispose();
    if (obj.userData.ownedMaterial) obj.material.dispose();
  });
}

const direction = new THREE.Vector3();
export function followPet(pet, owner, dt, time, world) {
  const p = pet.position;
  const data = pet.userData.pet;
  const dragon = data.type === 'dragon';
  const ground = (x,z) => world?.surfaceY?.(x,z) ?? 0;
  const free = (x,z) => !world || (world.isWalkable(x,z) && !world.colliders.some(c=>touchesSolid(c,x,z,.13)));
  let distance = Math.hypot(owner.x-p.x,owner.z-p.z);
  if (!pet.userData.placed || distance > (dragon ? 36 : 11)) {
    const offset = free(owner.x+.95,owner.z+.9) ? 1 : -1;
    p.set(owner.x+.95*offset,0,owner.z+.9*offset);
    if (!free(p.x,p.z)) p.set(owner.x,0,owner.z);
    p.y = ground(p.x,p.z);
    pet.userData.placed = true;
    distance = 0;
  }
  const startX = p.x, startZ = p.z;
  const gap = dragon ? 2.15 : 1.25;
  if(distance>.15 && distance<=gap && !data.breath){
    const yaw=Math.atan2(owner.x-p.x,owner.z-p.z)-pet.rotation.y;
    pet.rotation.y+=Math.atan2(Math.sin(yaw),Math.cos(yaw))*(1-Math.exp(-dt*4));
  }
  if (distance > gap && !data.breath) {
    direction.set(owner.x-p.x,0,owner.z-p.z).normalize();
    const step = Math.min((dragon ? 42 : 10)*dt,(distance-gap)*(1-Math.exp(-(dragon ? 5 : 4)*dt)));
    const dx = direction.x*step, dz = direction.z*step;
    if (free(p.x+dx,p.z)) p.x += dx;
    if (free(p.x,p.z+dz)) p.z += dz;
    const delta = Math.atan2(direction.x,direction.z)-pet.rotation.y;
    pet.rotation.y += Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*10));
  }
  p.y = THREE.MathUtils.damp(p.y,ground(p.x,p.z),18,dt);
  const speed = Math.hypot(p.x-startX,p.z-startZ)/Math.max(dt,.001);
  data.followPace = THREE.MathUtils.damp(data.followPace || 0,Math.min(1,speed/(dragon ? 10 : 6)),12,dt);
  if(data.actionTime>0){
    data.actionTime-=dt;
    if(data.actionTime<=0 || data.breath || (speed>2 && data.mood!=='jump')) {
      data.mood=null;data.actionTime=0;
    }
  }
  animatePet(pet,dt,time,data.followPace);
}

export function companion(scene) {
  let pet=null;
  return {
    update(type,owner,dt,t,world) {
      if(type !== (pet?.userData.pet.type || null)){
        this.remove();
        if(Object.hasOwn(PETS,type)){
          pet=makePet(type);pet.name='Pet '+type;scene.add(pet);
        }
      }
      if(pet)followPet(pet,owner,dt,t,world);
    },
    breathe(x,z){dragonBreath(pet,x,z);},
    gesture(mood,seconds){
      const data=pet?.userData.pet;
      if(data?.type!=='dragon'||data.breath)return;
      data.mood=mood;data.elapsed=0;data.actionTime=seconds;
    },
    remove(){
      if(!pet)return;
      releasePet(pet);
      pet=null;
    }
  };
}
