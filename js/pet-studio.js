import * as THREE from 'three';
import {makePet,animatePet,releasePet} from './actors.js';

const sequence=[
  ['idle','Em repouso',3],['walk','Andar',2],['trot','Trotar',2],['run','Correr',2],
  ['jump','Saltar',2],['fly','Voar',3.5],['glide','Planar',1.8],['land','Pousar',1.2],
  ['pet','Carinho',2.7],['eat','Comer',2.5],['sad','Com fome',2.4],['sneeze','Espirrar',2.6],['sleep','Dormir',4]
];
export function studio(type,canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(27,1,.01,30);
  const dragon=type==='dragon',actor=makePet(type);
  scene.background=new THREE.Color(0xdedfe2);
  scene.add(actor,new THREE.HemisphereLight(0xfffaff,0xb0a2be,1.56));
  function softbox(x,y,z,color,power){
    const lamp=new THREE.DirectionalLight(color,power);
    lamp.position.set(x,y,z);scene.add(lamp);
  }
  softbox(3,5,3,0xfff4dc,2.05);softbox(-3,3,-3,0xe2ecff,3.1);
  const map=document.createElement('canvas');map.width=map.height=128;
  const ctx=map.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#231a38a3');g.addColorStop(.57,'#231a3840');g.addColorStop(1,'#231a3800');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(map),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.z=dragon?-.21:0;
  actor.add(shadow);
  const clips=dragon?sequence:sequence.slice(0,4);
  let idx=0,elapsed=0,t=0,distance=dragon?4.8:3.45,center=dragon?.77:.56,focusX=0;
  function resize(w,h){
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  function frame(dt,requested='auto',yaw=-.55){
    t+=dt;elapsed+=dt;
    const selected=clips.findIndex(c=>c[0]===requested);
    if(selected>=0)idx=selected;
    if(elapsed>=clips[idx][2]){
      elapsed=0;
      if(requested==='auto')idx=(idx+1)%clips.length;
      else actor.userData.pet.elapsed=0;
    }
    const key=requested==='spread'?'spread':clips[idx][0];
    actor.userData.pet.mood=key;
    actor.rotation.y=yaw;
    animatePet(actor,dt,t,({walk:.32,trot:.66,run:1})[key]||0);
    const y=dragon?actor.userData.pet.rig.body.position.y:0;
    const airborne=Math.max(0,y-.58);
    shadow.scale.set(dragon?.76:.47,dragon?1.12:.66,1);
    shadow.material.opacity=key==='spread'?0:.66-.47*airborne;
    const wide=['jump','fly','glide','spread'].includes(key);
    const target=dragon?(wide?Math.max(6.95,8.6/camera.aspect):Math.max(4.86,7.5/camera.aspect)):Math.max(3.39,3.65/camera.aspect);
    const ease=THREE.MathUtils.damp;
    distance=ease(distance,target,wide?8:3,dt);
    center=ease(center,dragon?.735+.69*airborne-(key==='sleep'?.3:0):(['turtle','axolotl'].includes(type)?.32:type==='rabbit'?.63:.5),8,dt);
    const curled=['sleep','sad','spread'].includes(key);
    focusX=ease(focusX,dragon&&!curled?-.34*Math.sin(yaw):0,7,dt);
    camera.position.set(focusX,center+distance*(key==='spread'?0:.215),distance);
    camera.lookAt(focusX,center,0);
    renderer.render(scene,camera);
    return clips[idx][1];
  }
  function dispose(){
    releasePet(actor);shadow.geometry.dispose();shadow.material.map.dispose();shadow.material.dispose();
    renderer.dispose();renderer.forceContextLoss();
  }
  return {resize,frame,clips,dispose,reset(){idx=elapsed=actor.userData.pet.elapsed=0;}};
}

export function mountStudio(host,type,perform){
  const canvas=document.createElement('canvas'),bar=document.createElement('div');
  bar.className='poses';
  canvas.setAttribute('aria-label','Prévia do pet. Arraste para girar.');
  host.append(canvas,bar);
  const viewer=studio(type,canvas);
  let yaw=-.55,action='auto',last=performance.now(),x;
  const observer=new ResizeObserver(()=>{
    const scale=Math.min(window.devicePixelRatio,1.5);
    viewer.resize(Math.max(1,canvas.clientWidth*scale),Math.max(1,canvas.clientHeight*scale));
  });
  observer.observe(canvas);
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);x=e.clientX;};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){yaw+=(e.clientX-x)*.012;x=e.clientX;}};
  const options=[['auto','Sequência'],...viewer.clips];
  const enact=document.createElement('button');
  if(perform){
    enact.type='button';enact.hidden=true;enact.className='big active';
    enact.textContent='Fazer na fazenda';
    enact.onclick=()=>perform(action,viewer.clips.find(c=>c[0]===action)?.[2]||3);
    host.append(enact);
  }
  if(type==='dragon')options.push(['spread','Asas abertas']);
  for(const [key,label] of options){
    const btn=document.createElement('button');btn.type='button';btn.textContent=label;
    btn.setAttribute('aria-pressed',String(key===action));
    btn.onclick=()=>{
      action=key;viewer.reset();
      enact.hidden=!perform||!['jump','pet','eat','sad','sneeze','sleep','fly','spread'].includes(action);
      if(key==='spread')yaw=0;
      for(const b of bar.children)b.setAttribute('aria-pressed',String(btn===b));
    };
    bar.append(btn);
  }
  function loop(now){
    if(!canvas.isConnected||canvas.closest('.hidden')){observer.disconnect();viewer.dispose();return;}
    const current=viewer.frame(Math.min(.08,(now-last)/1000),action,yaw);last=now;
    const label=action==='auto'?'Sequência · '+current:'Sequência';
    if(bar.firstChild.textContent!==label)bar.firstChild.textContent=label;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
