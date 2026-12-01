import * as THREE from 'three';
import {state,bus} from './state.js';
import {CONFIG} from './config.js';
import {toonGradient} from './toon.js';
import {play} from './audio.js';

// Assinaturas tridimensionais de cada evento. Os grupos são criados somente
// quando necessários, e ficam ocultos fora do evento. Não alteram o save.
let scene,cam,world,clock=0,active=new Set(),cinema=null,pending=null,lastClimate=null,lastLeft=0,lastBoom=null,lastMerchant=false;
const assets=new Map(),temporary=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const dummy=new THREE.Object3D(),v=new THREE.Vector3(),target=new THREE.Vector3(),dir=new THREE.Vector3(),size=new THREE.Vector2(),viewport=new THREE.Vector4(),scissor=new THREE.Vector4();
const shot=new THREE.PerspectiveCamera(52,1,.1,700);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),tau=Math.PI*2;
const colors={ice:0xb4e7ff,cyan:0x56d5e7,purple:0x9f73e8,gold:0xffc36d,pink:0xf49bc0,green:0x85d7a7};
const featured=new Set(['frostfront','lenticular','solstice','aurora','solar','festival','meteor','merchant']);
function material(color,glow=false,opacity=1){
  return glow?new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity>=1,fog:false}):new THREE.MeshToonMaterial({color,gradientMap:toonGradient,transparent:opacity<1,opacity,depthWrite:opacity>=1});
}
function mesh(g,geometry,mat,x=0,y=0,z=0){
  const m=new THREE.Mesh(geometry,mat);m.position.set(x,y,z);g.add(m);return m;
}
function ring(g,r,t,color,x=0,y=0,z=0,opacity=.65){
  const o=mesh(g,new THREE.TorusGeometry(r,t,8,64),material(color,true,opacity),x,y,z);return o;
}
function batch(g,geometry,mat,n,fn){
  const m=new THREE.InstancedMesh(geometry,mat,n);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;g.add(m);return {m,n,fn};
}
function setBatch(b,t,quality){
  const n=Math.max(1,Math.round(b.n*(quality==='baixa'?.35:quality==='media'?.7:1)));b.m.count=n;
  for(let i=0;i<n;i++){dummy.position.set(0,0,0);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);b.fn(dummy,i,t);dummy.updateMatrix();b.m.setMatrixAt(i,dummy.matrix);}
  b.m.instanceMatrix.needsUpdate=true;
}
function cloud(g,x,y,z,r,c){
  const o=new THREE.Group();g.add(o);o.position.set(x,y,z);
  const geo=new THREE.SphereGeometry(1,18,12),mat=material(c);
  for(let i=0;i<5;i++){const a=i*tau/5;const m=mesh(o,geo,mat,Math.cos(a)*r*.45,Math.sin(a*2)*r*.1,Math.sin(a)*r*.24);m.scale.set(r*.78,r*.32,r*.57);}
  return o;
}
function build(id){
  const g=new THREE.Group();g.name='Evento / '+id;scene.add(g);g.visible=false;
  const b=[],updates=[];let radius=12,alt=3;
  const add=(geo,m,n,fn)=>b.push(batch(g,geo,m,n,fn));
  const ico=(r=.3,d=0)=>new THREE.IcosahedronGeometry(r,d);
  const oct=(r=.4)=>new THREE.OctahedronGeometry(r);
  const sph=(r=.25)=>new THREE.SphereGeometry(r,12,8);
  const seed=(i,k)=>((i*k)%1+1)%1;
  if(id==='frostfront'){
    radius=12;alt=2;
    add(new THREE.CylinderGeometry(0,.35,1.8,6),material(colors.ice),58,(o,i,t)=>{const a=i*2.39996,r=3+seed(i,.618)*18,h=.6+seed(i,.414)*1.9;o.position.set(Math.cos(a)*r,h*.68,Math.sin(a)*r);o.scale.set(.6,h,.6);o.rotation.z=.18*Math.sin(i);});
    add(oct(.18),material(0xe8f9ff,true,.8),55,(o,i,t)=>{const a=i*2.4+t*.15,r=3+seed(i,.53)*18;o.position.set(Math.cos(a)*r,2+((i*.61+t*.4)%7),Math.sin(a)*r);o.rotation.set(t*.3,i,t*.4);});
  }else if(id==='vortex'){
    radius=19;alt=15;
    add(oct(.65),material(0x925be0,true,.75),65,(o,i,t)=>{const a=i*2.4+t*.42,r=4+seed(i,.53)*14;o.position.set(Math.cos(a)*r,3+((i*.81+t*1.1)%21),Math.sin(a)*r);o.rotation.set(t*.6,i,t*.4);o.scale.setScalar(.45+seed(i,.7));});
    for(let i=0;i<3;i++){const r=ring(g,5+i*4,.06,0x9b5ee7,0,2+i*4,0,.23);r.rotation.x=Math.PI/2;updates.push(t=>{r.rotation.z=t*.22+i;r.scale.setScalar(1+.1*Math.sin(t+i));});}
  }else if(id==='lenticular'){
    radius=34;alt=22;
    for(let i=0;i<5;i++){
      const c=new THREE.Group();g.add(c);c.position.set((i-2)*13,18+Math.sin(i)*3,-i*4);
      for(let j=0;j<4;j++){const m=mesh(c,new THREE.SphereGeometry(1,32,16),material([0xe6bcd0,0xf6dbd0,0xb6dbe7,0xf1eee8][j]),0,j*.95,0);m.scale.set(12-j*2.1,1.7,6.5-j*1.1);}
      updates.push(t=>{c.position.x=(i-2)*13+Math.sin(t*.18+i)*2;c.rotation.y=.11*Math.sin(t*.25+i);});
    }
  }else if(id==='pollen'){
    radius=10;alt=3;
    const bees=new THREE.Group();g.add(bees);
    const body=new THREE.SphereGeometry(.27,12,8),wing=new THREE.SphereGeometry(.24,10,6);
    for(let i=0;i<9;i++){
      const a=new THREE.Group();bees.add(a);mesh(a,body,material(0xffcc65)).scale.set(1,1,1.5);
      const stripe=mesh(a,body,material(0x544436),0,0,.1);stripe.scale.set(1.02,1.02,.45);
      const l=mesh(a,wing,material(0xe9f7ff,true,.64),-.23,.19,0),r=mesh(a,wing,l.material,.23,.19,0);l.scale.set(1.25,.17,.8);r.scale.copy(l.scale);
      updates.push(t=>{const a0=t*.8+i*2.4;a.position.set(Math.sin(a0)*(4+i*.9),1.6+.7*Math.sin(t*1.8+i),Math.cos(a0)*(4+i*.9));a.rotation.y=-a0;l.rotation.z=Math.sin(t*24+i)*.65;r.rotation.z=-l.rotation.z;});
    }
    add(sph(.09),material(0xffdc84,true,.72),72,(o,i,t)=>{let a=i*2.4+t*.3,r=3+seed(i,.44)*15;o.position.set(Math.sin(a)*r,1+seed(i,.71)*5+Math.sin(t+i)*.3,Math.cos(a)*r);});
  }else if(id==='dew'){
    radius=12;alt=1.5;
    add(sph(.14),material(0xc6f3ff,true,.58),100,(o,i,t)=>{const a=i*2.39996,r=2+seed(i,.618)*16;o.position.set(Math.cos(a)*r,.24+seed(i,.77)*.45,Math.sin(a)*r);o.scale.set(.8,1.2+.18*Math.sin(t*2+i),.8);});
    const m=material(0xc6f3ff,true,.16);
    for(let i=0;i<12;i++){const o=mesh(g,new THREE.SphereGeometry(1,12,6),m,Math.sin(i*2.4)*14,.23,Math.cos(i*2.4)*14);o.scale.set(3.8,.14,2.3);updates.push(t=>{o.position.y=.22+Math.sin(t*.3+i)*.06;});}
  }else if(id==='solstice'){
    radius=26;alt=18;
    const sun=mesh(g,new THREE.SphereGeometry(8,36,20),material(0xffce77,true),0,21,0);
    const rays=new THREE.Group();g.add(rays);rays.position.y=21;
    for(let i=0;i<16;i++){const a=i*tau/16,o=mesh(rays,new THREE.ConeGeometry(.65,5.6,5),material(0xffdba0,true,.57),Math.cos(a)*12,Math.sin(a)*12,0);o.rotation.z=a-Math.PI/2;}
    updates.push(t=>{rays.rotation.z=t*.08;sun.scale.setScalar(1+.025*Math.sin(t));rays.quaternion.copy(cam.quaternion);rays.rotateZ(t*.08);});
  }else if(id==='tempest'){
    radius=23;alt=18;
    for(let i=0;i<5;i++){const c=cloud(g,(i-2)*9,23,-i*3,10,0x41546d);updates.push(t=>{c.position.x=(i-2)*9+Math.sin(t*.26+i)*4;});}
    add(new THREE.TorusGeometry(.7,.035,6,20),material(0x90bdd9,true,.32),36,(o,i,t)=>{let a=i*2.4,r=3+seed(i,.618)*17,k=(t*.6+seed(i,.45))%1;o.position.set(Math.cos(a)*r,.07,Math.sin(a)*r);o.rotation.x=Math.PI/2;o.scale.setScalar(.2+k*1.8);});
  }else if(id==='aurora'){
    radius=36;alt=23;
    for(let k=0;k<3;k++){
      const segments=72,geo=new THREE.BufferGeometry(),pos=new Float32Array((segments+1)*6),idx=[];
      for(let i=0;i<segments;i++){const j=i*2;idx.push(j,j+1,j+2,j+1,j+3,j+2);}
      geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setIndex(idx);
      const m=mesh(g,geo,new THREE.MeshBasicMaterial({color:[0x62e9b7,0x8ca6ff,0xe1a0ff][k],transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide,fog:false}));m.frustumCulled=false;
      updates.push(t=>{for(let i=0;i<=segments;i++){const u=i/segments,x=(u-.5)*80,z=-k*5+Math.sin(u*9+t*.36+k)*6,y=20+k*2+Math.sin(u*13+t*.55)*2;pos.set([x,y,z,x,y+7+Math.sin(u*17+t*.8+k)*2,z],i*6);}geo.attributes.position.needsUpdate=true;});
    }
  }else if(id==='rain'){
    radius=12;alt=2;
    add(new THREE.TorusGeometry(.55,.025,6,24),material(0xa9def4,true,.40),55,(o,i,t)=>{const a=i*2.4,r=2+seed(i,.618)*17,k=(t*.9+seed(i,.415))%1;o.position.set(Math.cos(a)*r,.055,Math.sin(a)*r);o.rotation.x=Math.PI/2;o.scale.setScalar(.18+k*1.25);});
    add(sph(.08),material(0xc8efff,true,.75),38,(o,i,t)=>{const a=i*2.4,r=2+seed(i,.7)*15,k=(t*1.2+seed(i,.61))%1;o.position.set(Math.cos(a)*r,.05+Math.sin(k*Math.PI)*.42,Math.sin(a)*r);});
  }else if(id==='drought'){
    radius=14;alt=3;
    add(new THREE.SphereGeometry(.6,8,6),material(0xd9ad79,true,.13),52,(o,i,t)=>{const a=i*2.4+t*.8,r=2+seed(i,.63)*18;o.position.set(Math.cos(a)*r,.4+seed(i,.32)*2,Math.sin(a)*r);o.scale.set(2.2,.3,1);});
    for(let i=0;i<3;i++){const r=ring(g,3+i*1.5,.055,0xd6a979,0,1+i*1.1,0,.28);r.rotation.x=Math.PI/2;updates.push(t=>{r.position.x=Math.sin(t*.4)*5;r.position.z=Math.cos(t*.4)*5;r.rotation.z=t*.5+i;});}
  }else if(id==='solar'){
    radius=32;alt=22;
    const star=mesh(g,new THREE.SphereGeometry(6.8,32,20),material(0xff9479,true),0,25,0);
    for(let i=0;i<6;i++){
      const r=ring(g,9+i*1.8,.16, i%2?0xe28ae1:0xffba70,0,25,0,.48);r.rotation.set(i*.43,i*.8,0);
      updates.push(t=>{r.rotation.y=i*.8+t*.22;r.rotation.z=t*.16+i;r.scale.setScalar(1+.08*Math.sin(t*1.4+i));});
    }
    updates.push(t=>{star.scale.setScalar(1+.035*Math.sin(t));});
  }else if(id==='pest'){
    radius=9;alt=2;
    const bug=new THREE.SphereGeometry(.18,10,7),m=material(0x667e38);
    add(bug,m,75,(o,i,t)=>{let a=i*2.4+t*.85,r=2+seed(i,.618)*13;o.position.set(Math.cos(a)*r,.5+seed(i,.7)*1.6+.3*Math.sin(t*4+i),Math.sin(a)*r);o.scale.set(.75,.55,1.25);o.rotation.y=-a;});
    add(new THREE.SphereGeometry(.09,8,6),material(0xc5df8a,true,.6),45,(o,i,t)=>{let a=i*2.4+t*.37,r=2+seed(i,.61)*12;o.position.set(Math.cos(a)*r,1+seed(i,.47)*3,Math.sin(a)*r);});
  }else if(id==='rainbow'){
    radius=20;alt=5;
    const rainbow=[0xf3818b,0xffcc80,0xeaf09b,0x87d8aa,0x83c7f5,0xb39ae8];
    for(let i=0;i<6;i++){
      const arc=mesh(g,new THREE.TorusGeometry(23+i*.53,.23,8,100,Math.PI),material(rainbow[i],true,.72),0,.8,0);
      updates.push(t=>{arc.material.opacity=.55+.11*Math.sin(t*.7+i*.2);});
    }
    for(let i=0;i<6;i++){const o=mesh(g,oct(.9),material(rainbow[i],true,.82),Math.sin(i*2.4)*11,2,Math.cos(i*2.4)*11);updates.push(t=>{o.rotation.y=t*.52+i;o.position.y=1.9+.4*Math.sin(t+i);});}
  }else if(id==='festival'){
    radius=15;alt=6;
    for(let i=0;i<12;i++){
      const a=i*tau/12,lantern=new THREE.Group();g.add(lantern);lantern.position.set(Math.sin(a)*12,4,Math.cos(a)*12);
      mesh(lantern,new THREE.CylinderGeometry(.47,.58,.95,8),material(i%2?0xf6bd77:0xf0a4c5,true,.84));
      for(const y of [-.5,.5])mesh(lantern,new THREE.CylinderGeometry(.51,.51,.1,8),material(0x73516a),0,y,0);
      updates.push(t=>{lantern.position.y=3.4+Math.sin(t*.55+i)*.8;lantern.rotation.z=Math.sin(t*.8+i)*.12;});
    }
    add(new THREE.BoxGeometry(.18,.34,.035),material(0xffc47d,true,.8),80,(o,i,t)=>{const a=i*2.4,r=2+seed(i,.618)*17;o.position.set(Math.cos(a)*r,1+((i*.31-t*.5)%8+8)%8,Math.sin(a)*r);o.rotation.set(t+i,t*.8,i);});
  }else if(id==='boom'){
    radius=5;alt=5;
    for(let i=0;i<5;i++){const a=new THREE.Group();g.add(a);a.position.x=(i-2)*1.1;mesh(a,new THREE.BoxGeometry(.25,.9,.18),material(0xf5c46e,true));mesh(a,new THREE.ConeGeometry(.48,.65,4),material(0xffdb91,true),0,.7,0).rotation.y=Math.PI/4;updates.push(t=>{a.position.y=3+((t*.65+i*.55)%3);a.rotation.y=Math.sin(t*.5+i)*.15;});}
  }else if(id==='urgent'){
    radius=5;alt=4;
    const orb=mesh(g,oct(1.25),material(0x9edff7,true,.9),0,4,0);
    for(let i=0;i<3;i++){const r=ring(g,1.9+i*.6,.055,0x8dd7ff,0,4,0,.6);updates.push(t=>{r.rotation.set(i*.7+t*.35,i*.9+t*.25,0);});}
    updates.push(t=>{orb.rotation.y=t*.8;orb.position.y=4+.25*Math.sin(t*2);});
  }else if(id==='merchant'){
    radius=5;alt=3;
    for(let i=0;i<8;i++){const o=mesh(g,new THREE.ConeGeometry(.3,.78,3),material(i%2?0xffd28a:0x9dddc2),-4+i*1.1,3.3,0);o.rotation.z=Math.PI;updates.push(t=>{o.rotation.y=Math.sin(t*1.6+i)*.5;o.position.y=3.3+.12*Math.sin(t+i);});}
    const r=ring(g,4,.05,0xf5c77c,0,.10,0,.46);r.rotation.x=Math.PI/2;
  }else if(id==='meteor'){
    radius=6;alt=2;
    const core=mesh(g,ico(.95,1),material(0xff9960,true,.86),0,1,0);
    const r=ring(g,3,.055,0xffac65,0,.11,0,.62);r.rotation.x=Math.PI/2;
    add(oct(.24),material(0xffc37f,true,.82),22,(o,i,t)=>{const a=i*2.4+t*.4,r=1.6+seed(i,.6)*3;o.position.set(Math.cos(a)*r,.28+seed(i,.4)*1.5,Math.sin(a)*r);o.rotation.set(i,t,i);});
    updates.push(t=>{core.rotation.y=t*.4;core.position.y=.9+.12*Math.sin(t*2);r.scale.setScalar(1+.13*Math.sin(t));});
  }
  return {g,b,updates,radius,alt};
}
function where(id,a,point){
  if(point){a.g.position.set(point.x,0,point.z);return;}
  if(['boom','urgent','merchant'].includes(id)){
    const p=id==='merchant'?world.wagon?.position:world.marketPosition;a.g.position.set(p?.x??cam.position.x,0,p?.z??cam.position.z);return;
  }
  cam.getWorldDirection(dir);dir.y=0;if(dir.lengthSq()<.01)dir.set(0,0,-1);else dir.normalize();
  const distance=['lenticular','aurora','solstice','solar','tempest','rainbow'].includes(id)?50:13;
  a.g.position.copy(cam.position).addScaledVector(dir,distance);a.g.position.y=0;
  if(['rainbow','solstice','lenticular','aurora'].includes(id))a.g.rotation.y=Math.atan2(dir.x,dir.z);
}
function activate(id,point,cut=true){
  if(!CONFIG.events[id])return;
  let a=assets.get(id);if(!a){a=build(id);assets.set(id,a);}
  if(!active.has(id)||point)where(id,a,point);
  a.g.visible=true;active.add(id);
  if(cut){play('event_'+id);if(featured.has(id)&&!reduced.matches)pending={id,until:performance.now()+10000};}
  return a;
}
function remove(id){active.delete(id);const a=assets.get(id);if(a)a.g.visible=false;}
function endShot(){cinema?.label.remove();cinema=null;}
function startShot(id){
  const a=assets.get(id);if(!a)return;
  endShot();const label=document.createElement('div');
  label.textContent=CONFIG.events[id].name.toUpperCase()+'  /  VISÃO ORBITAL';
  label.style.cssText='position:fixed;left:14px;bottom:calc(min(27vw, 180px) + 77px);z-index:43;background:#101b2cdb;border-left:3px solid #83d4e4;color:#e6f4ff;font:700 10px system-ui;letter-spacing:.1em;padding:6px 10px;pointer-events:none;';
  document.body.append(label);cinema={id,start:performance.now(),label};
}
export function initSignatureScenes(s,c,w){
  scene=s;cam=c;world=w;lastClimate=state.event?.id||null;lastLeft=state.event?.left||0;lastBoom=state.boom?.crop||null;lastMerchant=Date.now()<state.merchantUntil;
  bus.on('eventStart',id=>{
    if(!CONFIG.events[id])return;
    if(id==='meteor'){play('event_meteor');return;} // a chegada usa a posição real do meteorito
    if(CONFIG.events[id].kind==='instant'&&id!=='merchant')temporary.set(id,performance.now()+18000);
    if(state.event?.id===id){lastClimate=id;lastLeft=state.event.left;}
    if(id==='boom')lastBoom=state.boom?.crop;if(id==='merchant')lastMerchant=true;
    activate(id,null,true);
  });
  bus.on('meteorLanded',p=>{temporary.set('meteor',performance.now()+18000);activate('meteor',p,true);});
}
export function updateSignatureScenes(dt){
  if(!scene)return;
  const playing=state.mode==='play'&&!state.prisonActive,now=performance.now();
  if(!playing){for(const id of active)assets.get(id).g.visible=false;endShot();return;}
  const climate=state.event?.id||null,left=state.event?.left||0,boom=state.boom?.crop||null,merchant=Date.now()<state.merchantUntil;
  if(climate&&(lastClimate!==climate||left>lastLeft+8)){activate(climate,null,true);}
  if(boom&&boom!==lastBoom)activate('boom',null,true);
  if(merchant&&!lastMerchant)activate('merchant',null,true);
  lastClimate=climate;lastLeft=left;lastBoom=boom;lastMerchant=merchant;
  for(const [id,until] of temporary)if(now>until)temporary.delete(id);
  const wanted=new Set([...temporary.keys()]);if(climate)wanted.add(climate);if(boom)wanted.add('boom');if(merchant)wanted.add('merchant');
  for(const id of [...active])if(!wanted.has(id))remove(id);
  for(const id of wanted)if(!active.has(id))activate(id,null,false);
  clock+=dt;
  const q=state.settings.quality;
  for(const id of active){
    const a=assets.get(id);a.g.visible=true;
    if(!reduced.matches){for(const b of a.b)setBatch(b,clock,q);for(const fn of a.updates)fn(clock);}
    else{for(const b of a.b)setBatch(b,0,'baixa');}
  }
  if(pending&&(now>pending.until||!active.has(pending.id)))pending=null;
  if(pending&&!state.paused&&!document.hidden&&q!=='baixa'&&!cinema&&innerWidth>=500){startShot(pending.id);pending=null;}
  if(cinema&&(now-cinema.start>3600||state.paused||!active.has(cinema.id)||document.hidden))endShot();
}
// Pequeno take cinematográfico independente: não mexe na câmera, HUD,
// controles ou sincronização do jogador. Sombras não são recalculadas.
export function renderSignatureShot(renderer,frameMs=16){
  if(!cinema||!scene)return;
  if(frameMs>29||state.settings.quality==='baixa'){endShot();return;}
  const a=assets.get(cinema.id);if(!a)return;
  const t=(performance.now()-cinema.start)/1000,angle=.45+t*.34;
  target.copy(a.g.position);target.y+=a.alt;
  shot.position.copy(target).add(v.set(Math.cos(angle)*a.radius*1.7,a.radius*.42,Math.sin(angle)*a.radius*1.7));
  shot.lookAt(target);
  renderer.getSize(size);const w=Math.min(330,Math.floor(size.x*.31)),h=Math.min(180,Math.floor(w*.56));
  if(w<120||h<70)return;
  const x=14,y=72;shot.aspect=w/h;shot.updateProjectionMatrix();
  const was=renderer.getScissorTest(),auto=renderer.autoClear,shadow=renderer.shadowMap.needsUpdate;
  renderer.getViewport(viewport);renderer.getScissor(scissor);
  try{
    renderer.setScissorTest(true);renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h);
    renderer.autoClear=true;renderer.shadowMap.needsUpdate=false;renderer.render(scene,shot);
  }finally{renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(was);renderer.autoClear=auto;renderer.shadowMap.needsUpdate=shadow;}
}
