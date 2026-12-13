import * as THREE from 'three';
import {play} from './audio.js';

// A cada portão o piloto enfrenta um caminho novo. Uma colisão repete só esse trecho.
const count=8,spacing=2.95;
const lanes=['Esquerda','Centro','Direita'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

function makeTunnel(m){
  const root=new THREE.Group();m.scene.add(root);
  const solid=color=>new THREE.MeshStandardMaterial({color,metalness:.32,roughness:.45});
  const lit=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
  const deep=solid(0x17223f),steel=solid(0x45558c),white=solid(0xeef5ff),gold=solid(0xff9d24);
  const aqua=lit(0x4bf6ff),amber=lit(0xffcc4f),mint=lit(0x66ffc5),pink=lit(0xff5371),purple=lit(0x9471f2);
  const cube=new THREE.BoxGeometry(),orb=new THREE.SphereGeometry(1,18,12);
  function part(parent,geo,material,x,y,z,w=1,h=1,d=1){
    const item=new THREE.Mesh(geo,material);item.position.set(x,y,z);item.scale.set(w,h,d);parent.add(item);return item;
  }
  const box=(p,c,...xyz)=>part(p,cube,c,...xyz);
  const ball=(p,c,...xyz)=>part(p,orb,c,...xyz);
  const loop=(p,c,x,y,z,r,t)=>part(p,new THREE.TorusGeometry(r,t,8,40),c,x,y,z);
  const tube=part(root,new THREE.CylinderGeometry(7,7,104,10,1,true),deep,0,3.4,-39);
  tube.rotation.x=Math.PI/2;deep.side=THREE.DoubleSide;
  box(root,steel,0,-.19,-39,12,.35,104);
  for(const s of [-1,1]){
    for(const x of [1.48,4.43])box(root,x<2?aqua:purple,x*s,.015,-39,.05,.04,104);
    box(root,deep,s*5.31,1.7,-39,.43,4.8,104);
    for(const y of [1.1,3.4,3.63])box(root,y===3.4?purple:aqua,s*5.06,y,-39,.09,.064,104);
    box(root,aqua,s*2.36,9.15,-39,.26,.09,104);
  }
  const arch=part(root,new THREE.TorusGeometry(6.23,.12,5,10),steel,0,3.61,0);
  const frames=[];
  for(let j=0;j<10;j++){
    const g=new THREE.Group();root.add(g);frames.push(g);
    g.add(j?arch.clone():arch);
    for(const s of [-1,1]){
      box(g,steel,s*4.925,2.48,0,.28,5,.51);
      box(g,aqua,s*4.74,2.86,0,.082,1.41,.18);
      box(g,amber,s*4.155,.05,0,.26,.07,1.43);
      box(g,deep,s*2.2,.025,0,3.9,.028,.125);
    }
    box(g,white,0,8.48,0,2.7,.29,.24);
  }
  const exit=new THREE.Group();root.add(exit);exit.position.set(0,3.2,-64);
  for(let i=0;i<4;i++)loop(exit,i%2?purple:aqua,0,0,i,2.65+i*.6,.12);
  ball(exit,mint,0,0,0,2.63,2.63,.3);
  const ship=new THREE.Group();root.add(ship);
  ball(ship,white,0,0,0,.66,.38,.83);
  ball(ship,deep,0,.26,-.19,.43,.25,.49);
  ball(ship,aqua,0,.31,-.08,.39,.192,.45);
  box(ship,gold,0,.12,.33,.18,.43,.9);
  const engines=[];
  for(const s of [-1,1]){
    box(ship,white,s*.62,.01,.17,1.04,.12,.63).rotation.z=.21*s;
    box(ship,gold,s*.975,.31,.33,.103,.59,.32).rotation.z=-.38*s;
    ball(ship,deep,s*.61,0,.22,.26,.245,.6);
    loop(ship,gold,s*.61,0,.66,.216,.038);
    engines.push(ball(ship,aqua,s*.61,0,.832,.165,.165,.35));
  }
  const gates=[];
  for(let i=0;i<3;i++){
    const g=new THREE.Group();root.add(g);gates.push(g);g.position.x=(i-1)*spacing;
    for(const side of [-1,1]){
      box(g,deep,side*1.32,1.7,0,.19,3.4,.33);
      box(g,pink,side*1.24,1.7,.19,.058,3.4,.064);
      box(g,pink,0,1.63,.08,.155,3.26,.16).rotation.z=side*.72;
    }
    box(g,new THREE.MeshBasicMaterial({color:0xff2959,transparent:true,opacity:.33,depthWrite:false}),0,1.67,0,2.6,3.32,.08);
    box(g,pink,0,3.34,0,2.76,.15,.21);
  }
  const star=new THREE.Group();root.add(star);
  const crystal=part(star,new THREE.OctahedronGeometry(.54),amber,0,0,0,1,1.33,1);
  loop(star,mint,0,0,0,1.18,.065);
  for(let j=0;j<4;j++)box(star,white,Math.sin(j*Math.PI/2)*1.18,Math.cos(j*Math.PI/2)*1.18,0,.16,.16,.16).rotation.z=Math.PI/4;
  return {root,frames,ship,gates,star,crystal,engines,exit};
}
export function flightInput(m,key){
  if(m.phase!=='flight')return;
  if(key==='Space'&&!m.running){m.launch();return;}
  const dir={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1}[key];
  if(dir)m.steer(THREE.MathUtils.clamp(m.lane+dir,0,2));
}
export function beginFlight(m,{node,button,complete}){
  m.mode='flight';m.phase='flight';m.panel.classList.add('flight-panel');
  m.interior.visible=m.exterior.visible=false;
  m.track=makeTunnel(m);
  m.lane=1;m.passed=0;m.collisions=0;m.running=false;m.stageTime=0;m.distance=0;
  const pilot=node('div',null);pilot.className='pilot-bar';
  const status=node('strong','Túnel de fuga'),prompt=node('span');
  const launch=button('Decolar',()=>m.launch());
  pilot.append(status,launch);
  const controls=node('div',null);controls.className='lane-choice';
  prompt.setAttribute('aria-live','polite');
  const buttons=lanes.map((v,i)=>button(v,()=>m.steer(i)));
  controls.append(...buttons);
  const update=()=>{
    for(let i=0;i<3;i++)buttons[i].setAttribute('aria-pressed',String(i===m.lane));
    status.textContent=(m.flightOnly?'Treino':'04 / 04')+' · '+m.passed+' / '+count+' cristais';
    prompt.textContent=m.running?'Passe pelo aro · '+lanes[m.gap]:'Escolha a faixa do cristal. Use A e D, as setas ou os botões.';
  };
  m.steer=i=>{if(m.phase!=='flight'||m.lane===i)return;m.lane=i;play('prisonLane');update();};
  m.launch=()=>{if(m.running)return;m.running=true;launch.remove();play('prisonLaunch');update();};
  m.panel.replaceChildren(pilot,prompt,controls);
  const setGap=i=>{
    m.gap=i;m.track.star.position.x=(i-1)*spacing;
    m.track.gates.forEach((g,j)=>g.visible=j!==i);update();
  };
  setGap(Math.random()<.5?0:2);
  m.nextGate=()=>{
    if(m.lane===m.gap){
      m.track.ship.position.x=(m.lane-1)*spacing;
      play('prisonGem');m.passed++;m.retries=0;
      if(m.passed===count){
        m.track.root.visible=false;m.panel.classList.remove('flight-panel');m.interior.visible=true;
        complete(m);return;
      }
      setGap((m.gap+1+Math.floor(Math.random()*2))%3);
    }else{
      m.collisions++;m.mistakes++;m.retries=(m.retries||0)+1;play('prisonFail');
      prompt.textContent='Tente de novo · '+lanes[m.gap];
    }
    m.stageTime=0;
  };
}
export function fly(m,dt){
  const {ship,star,crystal,frames,gates,engines,exit}=m.track;
  const t=m.gameTime;
  const duration=(2.75-m.passed*.135)+Math.min(1.35,(m.retries||0)*.48);
  if(m.running){m.stageTime+=dt;m.distance+=dt*27/duration;}
  const z=-27+27*Math.min(1,m.stageTime/duration);
  const offset=(m.lane-1)*spacing-ship.position.x;
  ship.position.x+=offset*(1-Math.exp(-dt*19));
  ship.position.y=1.52+(reduced.matches?0:Math.sin(t*4)*.088);
  ship.rotation.z=reduced.matches?0:THREE.MathUtils.clamp(-offset*.23,-.4,.4);
  engines.forEach((o,i)=>o.scale.z=(m.running?.53:.21)+.053*Math.sin(t*18+i));
  frames.forEach((g,i)=>g.position.z=8-i*7.5+m.distance%7.5);
  gates.forEach(g=>g.position.z=z);
  star.position.set((m.gap-1)*spacing,1.62,z);
  crystal.rotation.y=t*2.1;exit.rotation.z=t*.3;
  m.camera.position.set(0,4.55,Math.max(7.1,6.15/m.camera.aspect));
  m.camera.lookAt(0,.28,-9);
  if(m.stageTime>=duration)m.nextGate();
}
