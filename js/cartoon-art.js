import * as THREE from 'three';
import {state} from './state.js';
import {CONFIG} from './config.js';
import {droneRoots} from './drones.js';

// Contact shadows and small ambient details. One draw call per batch;
// no physics, networking or persistent state is changed.
let world,cam,shadows,leaves,elapsed=0,next=0,quality='media',statsEl;
const dummy=new THREE.Object3D(),q=new THREE.Quaternion(),rot=new THREE.Euler(-Math.PI/2,0,0);
const near=(x,z,r)=>Math.hypot(x-cam.position.x,z-cam.position.z)<r;
const colors=[0xabc779,0xe9c784,0x89b7a0,0xe8a6a0];
function radial(){
  const data=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const r=Math.hypot((x-31.5)/31.5,(y-31.5)/31.5),i=(y*64+x)*4;
    data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*Math.max(0,1-r)**2);
  }
  const t=new THREE.DataTexture(data,64,64);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
export function initArt(scene,camera,w){
  world=w;cam=camera;
  shadows=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:radial(),color:0x353f47,transparent:true,opacity:.40,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false}),256);
  shadows.name='Sombras de contato';shadows.frustumCulled=false;shadows.count=0;shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(shadows);
  const shape=new THREE.Shape();shape.moveTo(0,-.12);shape.quadraticCurveTo(.16,0,0,.19);shape.quadraticCurveTo(-.14,0,0,-.12);
  leaves=new THREE.InstancedMesh(new THREE.ShapeGeometry(shape,6),new THREE.MeshToonMaterial({color:0xffffff,side:THREE.DoubleSide}),72);
  leaves.name='Folhas ao vento';leaves.frustumCulled=false;leaves.count=0;leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for(let i=0;i<72;i++)leaves.setColorAt(i,new THREE.Color(colors[i%colors.length]));scene.add(leaves);
  statsEl=document.createElement('div');statsEl.id='orbitalPerf';statsEl.hidden=true;statsEl.style.cssText='position:fixed;left:10px;top:45%;z-index:90;pointer-events:none;white-space:pre;background:#192c42ed;color:#d8f5db;padding:8px 12px;font:12px monospace;border:1px solid #749c99';
  document.body.append(statsEl);
  addEventListener('keydown',e=>{if(e.code==='F8'&&!e.repeat){e.preventDefault();statsEl.hidden=!statsEl.hidden;}});
}
export function setArtQuality(q){quality=q;next=0;if(shadows){shadows.visible=q!=='baixa';shadows.material.opacity=q==='alta'?.48:.32;}}
function rebuild(){
  if(quality==='baixa'){shadows.count=0;return;}
  let n=0;const range=quality==='alta'?62:36;
  const add=(x,z,r,rz=r)=>{
    if(n>=256||!near(x,z,range))return;
    dummy.position.set(x,(world.surfaceY?.(x,z)||0)+.018,z);dummy.quaternion.setFromEuler(rot);dummy.scale.set(r,rz,1);dummy.updateMatrix();shadows.setMatrixAt(n++,dummy.matrix);
  };
  for(const t of state.trees)add(t.x,t.z,1.2+Math.min(1,t.progress/(CONFIG.trees[t.type]?.growTime||1))*.7);
  for(const s of state.structures)add(s.x,s.z,(CONFIG.structures[s.type]?.radius||1)*1.08);
  for(const p of state.plots)if(p.available)add(p.x,p.z,2.15);
  for(const d of droneRoots)add(d.position.x,d.position.z,.85);
  for(const c of world.colliders){if(c.halfX&&c.halfZ&&c.halfX>2)add(c.x,c.z,c.halfX*1.25,c.halfZ*1.25);}
  shadows.count=n;shadows.instanceMatrix.needsUpdate=true;
}
export function updateArt(dt,renderer,frameMs,scale){
  if(!shadows)return;
  elapsed+=dt;
  if((next-=dt)<=0){next=.25;rebuild();if(!statsEl.hidden){const r=renderer.info.render;statsEl.textContent='FPS ~ '+Math.round(1000/Math.max(1,frameMs))+'  |  '+quality.toUpperCase()+'\nChamadas: '+r.calls+'  |  Triângulos: '+r.triangles+'\nEscala: '+Math.round(scale*100)+'%';}}
  const play=state.mode==='play'&&!state.prisonActive, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  leaves.visible=play&&!reduced&&quality!=='baixa'&&state.event?.id!=='tempest'&&state.event?.id!=='rain';
  if(!leaves.visible)return;
  let n=0;const limit=quality==='alta'?72:30;
  // World-anchored leaves around mature trees, never over the camera.
  for(let j=0;j<state.trees.length&&n<limit;j++){
    const t=state.trees[j];if(!near(t.x,t.z,28)||t.progress<(CONFIG.trees[t.type]?.growTime||1))continue;
    for(let i=0;i<3&&n<limit;i++){
      const k=(elapsed*.13+j*.271+i*.327)%1,a=j*2.399+i*2.09+k*2.1;
      dummy.position.set(t.x+Math.cos(a)*(1+k*2),.35+3*(1-k),t.z+Math.sin(a)*(1+k*2));
      dummy.rotation.set(k*3+i,elapsed*.7+i,a);dummy.scale.setScalar(Math.min(1,k*8,(1-k)*8));dummy.updateMatrix();leaves.setMatrixAt(n++,dummy.matrix);
    }
  }
  leaves.count=n;leaves.instanceMatrix.needsUpdate=true;
}
