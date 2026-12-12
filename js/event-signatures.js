import * as THREE from 'three';
import {state,bus} from './state.js';
import {CONFIG} from './config.js';
import {toonGradient} from './toon.js';
import {play} from './audio.js';

// Assinaturas tridimensionais de cada evento. Os grupos são criados somente
// quando necessários, e ficam ocultos fora do evento. Não alteram o save.
let scene,cam,world,clock=0,active=new Set(),cinema=null,pending=null,lastClimate=null,lastLeft=0,lastBoom=null,lastMerchant=false;
const assets=new Map(),temporary=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const dummy=new THREE.Object3D(),v=new THREE.Vector3(),target=new THREE.Vector3(),size=new THREE.Vector2(),viewport=new THREE.Vector4(),scissor=new THREE.Vector4();
const shot=new THREE.PerspectiveCamera(52,1,.1,700);
const tau=Math.PI*2;
const wingScale=new THREE.Vector3(1.46,.14,.79);
const skyOnly=new Set(['lenticular','rainbow','aurora','solstice','solar']);
const featured=new Set(['meteor','merchant']);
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
function build(id){
  const g=new THREE.Group();g.name='Evento / '+id;scene.add(g);g.visible=false;
  const b=[],updates=[];let radius=12,alt=3;
  const add=(geo,m,n,fn)=>b.push(batch(g,geo,m,n,fn));
  const ico=(r=.3,d=0)=>new THREE.IcosahedronGeometry(r,d);
  const oct=(r=.4)=>new THREE.OctahedronGeometry(r);
  const sph=(r=.25)=>new THREE.SphereGeometry(r,12,8);
  const seed=(i,k)=>((i*k)%1+1)%1;
  // As instâncias deslizam sobre um domínio periódico. Ao cruzar a
  // borda de uma célula a instância reaparece no lado oculto, em escala zero.
  function drift(o,i,x,y,z,span=52){
    const wrap=n=>n-span*Math.floor(n/span+.5);
    const dx=wrap(x-cam.position.x),dz=wrap(z-cam.position.z);
    o.position.set(cam.position.x+dx,y,cam.position.z+dz);
    return 1-THREE.MathUtils.smoothstep(Math.hypot(dx,dz),span*.36,span*.49);
  }
  if(id==='frostfront'){
    const flake=new THREE.Shape();
    for(let j=0;j<48;j++){
      const a=j*tau/48,r=[1,.68,.72,.4,.31,.4,.72,.68][j%8]*.13;
      flake[j?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));
    }
    const ice=material(0xe0fdff,true,.92);ice.side=THREE.DoubleSide;
    add(new THREE.ShapeGeometry(flake),ice,320,(o,i,t)=>{
      const f=drift(o,i,i*9.9+1.4*t+Math.sin(t+i),.22+((i*.71+10-t*.85)%10+10)%10,i*6.17+Math.cos(i+t*.45),36);
      o.rotation.set(.46*Math.sin(t+i),t*.56+i,i+t*.6);o.scale.setScalar(f*(.34+seed(i,.41)*.68));
    });
    for(let j=0;j<3;j++)add(new THREE.CylinderGeometry(.015,.146,1,5),material([0x6fc6fb,0xeaffff,0x8be4ed][j]),46,(o,i,t)=>{
      const h=(.42+.62*seed(i,.39))*(j===1?1:.67);
      const f=drift(o,i,i*17.242+(j-1)*.16,.15+h*.42,i*7.396,42);
      o.rotation.z=(1-j)*.42;o.scale.set(f,h*f,f);
    });
  }else if(id==='vortex'||id==='drought'){
    const alien=id==='vortex';
    add(alien?oct(.14):new THREE.DodecahedronGeometry(.17),material(alien?0xdf8aff:0xffc175,true,.77),330,(o,i,t)=>{
      const j=i%7,u=(i*.392+t*(alien?.15:.24))%1;
      const a=14*u+i*2.41+t*1.9,r=(.26+u*u*2.3)*(.68+seed(i,.18)*.42);
      const f=drift(o,i,j*17.6-32+Math.cos(a)*r+Math.sin(t+j)*u*.62+(alien?0:t*1.8+6.3),
        .21+u*(alien?11:5.7),j*11.7+r*Math.sin(a)-9.6,44);
      o.scale.setScalar(f*Math.sin(Math.PI*u));o.rotation.set(i+t,a,t+i);
      if(!alien)o.scale.set(f*2.9*(1-u),f*.37,f*.53);
    });
  }else if(id==='pollen'||id==='pest'){
    const bee=id==='pollen',n=bee?19:32;
    function insect(o,i,t){
      const a=t*1.35+i*1.78,r=1.25+seed(i,.47)*1.55;
      const f=drift(o,i,i*10.45+r*Math.sin(a),1.14+.35*Math.sin(t*3.3+i)+.86*seed(i,.62),i*6.531+r*Math.cos(a),30);
      o.rotation.set(.15*Math.sin(t+i),a+Math.PI/2,.22*Math.sin(i+t),'YXZ');
      o.scale.setScalar(f*(bee?1:.76));
    }
    add(sph(.23),material(bee?0xffbd2c:0xb3e545),n,(o,i,t)=>{insect(o,i,t);o.scale.z*=1.46;});
    for(const s of [-1,1]){
      add(sph(.24),material(bee?0x4a2732:0x563775),n,(o,i,t)=>{insect(o,i,t);o.translateZ(s*.105);o.scale.z*=.28;});
      add(sph(.2),material(bee?0xfaf7ff:0xeeffa0,true,.72),n,(o,i,t)=>{
        insect(o,i,t);o.translateX(s*.21);o.translateY(.23+.062*Math.sin(t*31+i));o.rotateZ(s*(.52+.66*Math.sin(t*31+i)));o.scale.multiply(wingScale);
      });
      add(sph(.045),material(0x251628),n,(o,i,t)=>{insect(o,i,t);o.translateX(.088*s);o.translateY(.055);o.translateZ(.29);});
    }
    if(bee)add(sph(.095),material(0xffb39b),144,(o,i,t)=>{
      const f=drift(o,i,12.87*i+t*1.82,1.3+seed(i,.442)*5+.94*Math.sin(t+i),i*8.48+Math.cos(.75*t+i),32);
      o.scale.set(f*.66,f*.21,f*1.54);o.rotation.set(i+t,t*.7+i,i+.4*t);
    });
  }else if(id==='dew'||id==='rain'||id==='tempest'){
    const dew=id==='dew';
    if(dew){
      // Bancos de névoa rente ao solo.
      const veil=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
        vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
        fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.78,.88,1.,.22*pow(max(0.,1.-dot(v,v)),2.));}'});
      add(new THREE.PlaneGeometry(14,1.7),veil,52,(o,i,t)=>{
        const f=drift(o,i,i*21.716+.46*t,.42+.32*Math.sin(t*.5+i),i*7.84,56);
        o.scale.setScalar(f);o.quaternion.copy(cam.quaternion);
      });
    }
    add(sph(.092),material(dew?0xdcfdff:0xc1eaff,true,.68),dew?170:116,(o,i,t)=>{
      const u=(i*.719+t*1.7)%1;
      const f=drift(o,i,i*19.638,dew?.36+.21*seed(i,.325):.31+Math.sin(u*Math.PI)*.23,i*8.841,31);
      o.scale.setScalar(f*(dew?.85+.28*Math.sin(t*3+i):.47));o.scale.y*=1.4;
    });
    if(!dew)add(new THREE.TorusGeometry(.38,.012,4,26),material(0xd4faff,true,.47),115,(o,i,t)=>{
      const u=(i*.719+t*1.7)%1,f=drift(o,i,i*19.638,.315,i*8.841,31);
      o.rotation.x=Math.PI*.5;o.scale.set(f*u,f*u,f*(1-u));
    });
  }else if(id==='festival'){
    const place=(o,i,t)=>{
      const y=(i*3.93+t*.95)%27;
      const f=drift(o,i,14.447*i+Math.sin(t*.7+i),2+y,23.438*i+.38*t,75);
      o.rotation.z=.15*Math.sin(i+t);o.scale.setScalar(f*Math.min(1,y/2,(27-y)/4));
    };
    add(new THREE.CylinderGeometry(.38,.31,.83,8),material(0xff9251,true),112,place);
    add(sph(.28),material(0xffed91,true),112,(o,i,t)=>{place(o,i,t);o.translateY(-.27);});
    for(const sign of [-1,1])add(new THREE.CylinderGeometry(.39,.39,.08,8),material(0x853449),112,(o,i,t)=>{place(o,i,t);o.translateY(sign*.39);});
    for(let k=0;k<3;k++)add(new THREE.BoxGeometry(.13,.25,.02),material([0xffc237,0xff507b,0x71ebed][k],true),54,(o,i,t)=>{
      const f=drift(o,i,11.67*i+t+k,1+(i*1.57+8-((t+k)%8))%8,i*6.41+k,27);
      o.scale.setScalar(f);o.rotation.set(t+i,t*.8,i);
    });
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
  if(CONFIG.events[id].kind==='climate')return;
  if(point){a.g.position.set(point.x,0,point.z);return;}
  if(['boom','urgent','merchant'].includes(id)){
    const p=id==='merchant'?world.wagon?.position:world.marketPosition;a.g.position.set(p?.x??cam.position.x,0,p?.z??cam.position.z);return;
  }
}
function activate(id,point,cut=true){
  if(!CONFIG.events[id])return;
  if(skyOnly.has(id)){if(cut)play('event_'+id);return;}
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
  const wanted=new Set([...temporary.keys()]);if(climate&&!skyOnly.has(climate))wanted.add(climate);if(boom)wanted.add('boom');if(merchant)wanted.add('merchant');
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
