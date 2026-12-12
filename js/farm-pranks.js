import {tricks,stageTrick,hint} from './mischief.js';
import * as THREE from 'three';
import {geo,mat} from './world.js';
import {state} from './state.js';
import {play} from './audio.js';

export const prankCatalog={
  ...tricks,
  saucer:{name:'Abdução da vaca',group:'Cinema orbital',desc:'Uma nave recolhe uma vaca inflável e parte pelo céu.',duration:14,cinema:true},
  parade:{name:'Invasão dos patos',group:'Cinema orbital',desc:'Patinhos astronautas chegam em formação e desfilam.',duration:15,cinema:true},
  train:{name:'Expresso das cenouras',group:'Cinema orbital',desc:'Um trem de legumes percorre uma pista suspensa.',duration:16,cinema:true},
  moon:{name:'Lua de queijo',group:'Cinema orbital',desc:'Uma pequena lua de queijo surge com satélites e foguete.',duration:14,cinema:true},
  portal:{name:'Portal dos coelhos',group:'Cinema orbital',desc:'Um portal abre e coelhos saltam em ondas coloridas.',duration:15,cinema:true},
  carrots:{name:'Chuva de cenouras',group:'Fazenda maluca',desc:'Cenouras caem, quicam e desaparecem sem tocar nos cultivos.',duration:12},
  mushrooms:{name:'Brotos dançantes',group:'Fazenda maluca',desc:'Cogumelos coloridos fazem uma coreografia.',duration:14},
  balloon:{name:'Balões gigantes',group:'Fazenda maluca',desc:'Balões em forma de frutas sobem com fitas.',duration:14},
  jelly:{name:'Gelatinas saltitantes',group:'Fazenda maluca',desc:'Criaturas gelatinosas pulam e se esticam.',duration:13},
  disco:{name:'Festa disco',group:'Espetáculos',desc:'Uma esfera espelhada, pista colorida e dançarinos.',duration:16,cinema:true},
  confetti:{name:'Festival de confetes',group:'Espetáculos',desc:'Caixas de presente e fitas coloridas voando.',duration:12},
  snow:{name:'Nevasca de pipoca',group:'Espetáculos',desc:'Pipocas flutuam em um redemoinho suave.',duration:12},
  bubbles:{name:'Bolhas cósmicas',group:'Espetáculos',desc:'Bolhas iridescentes sobem e se dissolvem.',duration:14},
  orchestra:{name:'Orquestra de robôs',group:'Espetáculos',desc:'Robôs tocam uma sequência de notas e dançam.',duration:16,cinema:true}
};
export const prankNames={...Object.fromEntries(Object.entries(prankCatalog).map(([k,v])=>[k,v.name])),prankStop:'Encerrar brincadeira',prison:'Abduzir para prisão orbital',prisonRelease:'Libertar da prisão orbital'};
let active=null,cooldown=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),tau=2*Math.PI;
const cameraShot=new THREE.PerspectiveCamera(48,1,.1,160);
const target=new THREE.Vector3(),size=new THREE.Vector2(),viewport=new THREE.Vector4(),scissor=new THREE.Vector4();
const palette=[0xf5ae74,0x7ccfb7,0xa89ce8,0xf2c66c,0x86c8ec,0xec9fbf];
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const seed=(i,k)=>((i*k)%1+1)%1;
function piece(g,shape,color,x=0,y=0,z=0){const o=new THREE.Mesh(shape,mat(color));o.position.set(x,y,z);g.add(o);return o;}
function group(g,x=0,y=0,z=0){const o=new THREE.Group();o.position.set(x,y,z);g.add(o);return o;}
const box=(g,w,h,d,c,x=0,y=0,z=0)=>piece(g,geo('box',w,h,d),c,x,y,z);
const ball=(g,r,c,x=0,y=0,z=0)=>piece(g,geo('sph',r,16,12),c,x,y,z);
const cone=(g,r,h,c,x=0,y=0,z=0)=>piece(g,geo('cone',r,h,12),c,x,y,z);
const cyl=(g,r,b,h,c,x=0,y=0,z=0)=>piece(g,geo('cyl',r,b,h,24),c,x,y,z);
function fx(g,shape,color,x=0,y=0,z=0,opacity=.65){
  const m=new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity>=1,side:THREE.DoubleSide});
  m.userData.prankOwned=true;const o=new THREE.Mesh(shape,m);o.position.set(x,y,z);g.add(o);return o;
}
function ring(g,r,w,c,x=0,y=0,z=0,opacity=.65){return fx(g,geo('tor',r,w,8,48),c,x,y,z,opacity);}
function cow(parent){
  const g=group(parent);box(g,1.5,.84,.86,0xffebd6);
  ball(g,.35,0xffebd6,.84,.25,0);box(g,.39,.28,.65,0xf3a4ae,1.06,.11,0);
  for(const z of [-.4,.4]){
    box(g,.36,.31,.06,0x574960,-.25,.10,z);
    ball(g,.068,0x28243b,.93,.36,z*.76);
    cone(g,.10,.27,0xecc580,.79,.66,z*.60);
    for(const x of [-.48,.48])box(g,.23,.40,.23,0x55475e,x,-.52,z*.72);
  }
  return g;
}
function duck(parent,color=0xffd368){
  const d=group(parent),b=ball(d,.42,color);b.scale.set(1,1,1.45);
  ball(d,.32,color,0,.36,.28);box(d,.30,.13,.29,0xfa9b54,0,.31,.58);
  for(const x of [-.23,.23]){
    ball(d,.047,0x292639,x,.43,.42);ball(d,.22,color,x*1.3,.05,-.03).scale.set(.46,1,1.6);
    box(d,.22,.08,.32,0xf1a350,x*.64,-.37,.1);
  }
  const helmet=ring(d,.36,.038,0x8de0e9,0,.36,.28,.85);helmet.rotation.x=Math.PI/2;
  return d;
}
function carrot(g){const c=group(g);cone(c,.22,.9,0xf6a15b).rotation.z=Math.PI;for(const s of [-1,0,1])cone(c,.095,.46,0x75c676,s*.09,.54,0).rotation.z=-s*.4;return c;}
function robot(g,i){
  const d=group(g);box(d,.7,.76,.46,palette[i%6],0,.69,0);box(d,.72,.53,.56,0x99b3c6,0,1.33,0);
  box(d,.51,.22,.04,0x29364e,0,1.36,.30);
  for(const x of [-.13,.13])fx(d,geo('box',.10,.08,.045),0x99eedb,x,1.36,.34,1);
  const arms=[];for(const s of [-1,1]){const a=group(d,s*.48,.95,0);box(a,.19,.56,.2,0x647d9b,0,-.2,0);arms.push(a);box(d,.24,.36,.35,0x58778b,s*.23,.16,0);}
  return {d,arms};
}
function build(kind,g){
  const anim=[];let radius=7,height=2.5;
  const add=f=>anim.push(f);
  if(kind==='saucer'){
    radius=8;height=4;const ship=group(g);
    cyl(ship,1.9,1.25,.36,0x748fb4,0,-.2);cyl(ship,1.35,1.96,.42,0xa4bad1,0,.15);
    ball(ship,.88,0x83d8e1,0,.38).scale.y=.62;
    for(let i=0;i<12;i++){const a=i*tau/12;fx(ship,geo('sph',.10,12,8),0xffd98c,1.61*Math.cos(a),-.17,1.61*Math.sin(a),1);}
    const beam=fx(ship,geo('cyl',.7,1.6,5,32),0x88ebee,0,-2.8,0,.18);
    const b=cow(g);add(t=>{ship.position.y=5.4+8*(1-ease(t/2))+7*ease((t-11)/3);ship.rotation.y=t*.55;beam.visible=t>2&&t<12;b.position.y=.55+3.5*ease((t-3)/6);b.rotation.y=t*.6;b.scale.setScalar(1-.9*ease((t-9)/2));});
  }else if(kind==='parade'){
    radius=9;const ducks=Array.from({length:10},(_,i)=>duck(g,i===0?0xf2b778:0xffd86d));
    add(t=>ducks.forEach((d,i)=>{const a=t*.42-i*.32;d.position.set(4.8*Math.sin(a),.48+.16*Math.abs(Math.sin(t*5+i)),4.8*Math.cos(a));d.rotation.y=a+Math.PI/2;d.rotation.z=.10*Math.sin(t*5+i);}));
  }else if(kind==='train'){
    radius=9;height=3;const track=ring(g,4.3,.09,0x84d7dd,0,1.25,0,.8);track.rotation.x=Math.PI/2;
    const cars=[];for(let i=0;i<6;i++){const car=group(g);cars.push(car);box(car,1.24,.42,.84,0x637eab);carrot(car).position.y=.67;for(const z of [-.44,.44])for(const x of [-.42,.42]){const w=cyl(car,.21,.21,.12,0x33465d,x,-.25,z);w.rotation.x=Math.PI/2;}}
    add(t=>cars.forEach((c,i)=>{const a=t*.65-i*.34;c.position.set(Math.sin(a)*4.3,1.75,Math.cos(a)*4.3);c.rotation.y=a;}));
  }else if(kind==='moon'){
    radius=10;height=5;const m=group(g);ball(m,2.5,0xf7d483);
    for(let i=0;i<16;i++){const a=i*2.39996,b=Math.acos(2*seed(i,.618)-1);const p=ball(m,.26+seed(i,.38)*.22,0xd4a766,2.38*Math.cos(a)*Math.sin(b),2.38*Math.cos(b),2.38*Math.sin(a)*Math.sin(b));p.scale.y=.65;}
    const orb=ring(g,3.8,.075,0xa9ddef,0,4,0,.8);orb.rotation.x=1.1;
    const rocket=group(g);cyl(rocket,.29,.29,.82,0xdcebf5);cone(rocket,.29,.46,0xf19787,0,.64);
    add(t=>{m.position.y=1+3*ease(t/2);m.rotation.y=t*.24;orb.rotation.z=t*.2;rocket.position.set(4.2*Math.cos(t*.9),4+.7*Math.sin(t),4.2*Math.sin(t*.9));rocket.rotation.z=Math.PI/2;rocket.rotation.y=-t*.9;});
  }else if(kind==='portal'){
    radius=8;height=3;const r=ring(g,2.1,.16,0xac92f1,0,2.3,-2,.95);
    const inner=ring(g,1.7,.07,0x75d9d2,0,2.3,-2,.85);
    const rabbits=[];for(let i=0;i<7;i++){const b=group(g);rabbits.push(b);ball(b,.36,0xe8ddea);ball(b,.29,0xf6e8dd,0,.41,.13);for(const x of [-.14,.14])ball(b,.15,0xf6e8dd,x,.81,.13).scale.set(.68,2.1,.75);ball(b,.14,0xffffff,0,-.04,-.35);}
    add(t=>{r.rotation.z=t*.45;inner.rotation.z=-t*.55;r.scale.setScalar(Math.max(.01,ease(t/1.5)));rabbits.forEach((b,i)=>{const k=((t*.45+i*.13)%1);b.position.set((i-3)*.74,.47+.62*Math.abs(Math.sin(t*5+i)),-2+k*7);b.scale.setScalar(Math.max(.01,Math.min(1,k*6,(1-k)*6)));});});
  }else if(kind==='carrots'||kind==='mushrooms'||kind==='jelly'||kind==='snow'||kind==='bubbles'||kind==='balloon'){
    const n=kind==='snow'?28:kind==='bubbles'?18:kind==='carrots'?20:12;
    const props=[];for(let i=0;i<n;i++){const c=palette[i%6],o=group(g);props.push(o);
      if(kind==='carrots')carrot(o);
      if(kind==='mushrooms'){cyl(o,.18,.25,.60,0xffe8c5,0,.35);ball(o,.63,c,0,.78).scale.y=.58;for(const x of [-.09,.09])ball(o,.047,0x332d42,x,.42,.19);}
      if(kind==='jelly'){ball(o,.54,c).scale.set(1,.75,1);for(const x of [-.15,.15])ball(o,.065,0x302c46,x,.11,.46);}
      if(kind==='snow'){for(let j=0;j<4;j++)ball(o,.17,0xffe6ad,.13*Math.cos(j*tau/4),.10*Math.sin(j*2),.13*Math.sin(j*tau/4));}
      if(kind==='bubbles'){const b=fx(o,geo('sph',.40+seed(i,.618)*.28,20,14),c,0,0,0,.23);ball(o,.085,0xf7f6ff,-.18,.23,.24);b.material.depthWrite=false;}
      if(kind==='balloon'){ball(o,.65,c).scale.set(.9,1.12,.9);cone(o,.12,.18,c,0,-.69);box(o,.024,1.05,.024,0xe8e0dc,0,-1.2);}
    }
    add(t=>props.forEach((o,i)=>{const a=i*2.39996+t*(kind==='snow'?.34:.07),r=1.1+Math.sqrt(i)*.93,k=(t*.43+seed(i,.618))%1;
      let y=.5+.55*Math.abs(Math.sin(t*3+i));
      if(kind==='carrots')y=1+6*(1-k)*(1-k);
      if(kind==='balloon'||kind==='bubbles'||kind==='snow')y=1+6*k;
      o.position.set(Math.cos(a)*r,y,Math.sin(a)*r);o.rotation.set(.12*Math.sin(t*2+i),t*.42+i,.19*Math.sin(t*3+i));
      if(kind==='jelly'){const s=.17*Math.sin(t*5+i);o.scale.set(1-s,1+s,1-s);}
      else if(['bubbles','balloon','snow'].includes(kind))o.scale.setScalar(Math.max(.01,Math.min(1,k*6,(1-k)*5)));
    }));
  }else if(kind==='disco'||kind==='orchestra'){
    radius=8;height=3;const dancers=[];
    for(let i=0;i<6;i++){const r=robot(g,i);dancers.push(r);r.d.position.set((i%3-1)*1.9,0,(Math.floor(i/3)-.5)*2.0);}
    if(kind==='disco'){
      const disco=group(g,0,5,0);ball(disco,.95,0xb6d2e7);for(let i=0;i<22;i++){const a=i*2.4,b=Math.acos(2*seed(i,.618)-1);fx(disco,geo('box',.24,.24,.10),palette[i%6],.91*Math.sin(b)*Math.cos(a),.91*Math.cos(b),.91*Math.sin(b)*Math.sin(a),.85);}
      const tiles=[];for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)tiles.push(fx(g,geo('box',1.16,.035,1.16),palette[(x+z+12)%6],x*1.2,.055,z*1.2,.48));
      add(t=>{disco.rotation.y=t*.45;tiles.forEach((m,i)=>m.material.opacity=.36+.14*Math.sin(t*1.4+i*.28));});
    }else{
      for(let i=0;i<6;i++){const r=ring(g,.22+i*.06,.035,palette[i],(i%3-1)*1.9,2.2+Math.floor(i/3)*.6,-1,.8);add(t=>{r.position.y=2.2+((t*.65+i*.3)%2.1);r.rotation.y=t*.5;});}
    }
    add(t=>dancers.forEach(({d,arms},i)=>{d.position.y=.19*Math.abs(Math.sin(t*4+i));d.rotation.y=.24*Math.sin(t*2+i);arms.forEach((a,j)=>a.rotation.z=(j?-1:1)*(.25+.6*Math.sin(t*3+i+j)));}));
  }else if(kind==='confetti'){
    for(let i=0;i<5;i++){const p=group(g,(i-2)*1.5,.55,0);box(p,.84,.84,.84,palette[i]);box(p,.91,.13,.91,0xf7e6b9,0,.47);box(p,.12,.91,.87,0xf7e6b9);}
    for(let i=0;i<42;i++){const c=fx(g,geo('box',.15,.30,.035),palette[i%6],0,0,0,.85);add(t=>{const k=(t*.35+seed(i,.618))%1,a=i*2.4+t*.14,r=1+k*5;c.position.set(Math.cos(a)*r,.5+5*Math.sin(k*Math.PI),Math.sin(a)*r);c.rotation.set(t+i,t*.8,i);c.material.opacity=.8*Math.min(1,(1-k)*5);});}
  }
  return {animate:t=>anim.forEach(fn=>fn(t)),radius,height};
}
function makeNotice(def){
  const n=document.createElement('aside');n.className='prank-hud';
  n.style.setProperty('--ink',def.color||'#ffd475');
  const title=document.createElement('strong'),sub=document.createElement('span'),bar=document.createElement('i');
  title.textContent=def.name;sub.textContent='Zoeira do Rick';n.append(title,sub,bar);
  document.body.append(n);return n;
}
export function currentTrick(){
  if(!active||!tricks[active.kind]||state.settings.friendPranks===false||state.prisonActive)return null;
  const t=(performance.now()-active.start)*.001;
  return t<active.def.duration?active:null;
}
export function jumpTrick(){
  const a=currentTrick();
  if(a&&++a.jumps>=3){play('mission');endPrank();}
}
export function endPrank(){
  if(!active)return;
  active.notice?.remove();active.label?.remove();active.group.removeFromParent();
  const materials=new Set();active.group.traverse(o=>{if(o.material?.userData?.prankOwned)materials.add(o.material);});materials.forEach(m=>m.dispose());
  active=null;
}
export function startPrank(kind,scene,camera,plots){
  if(kind==='prankStop'){endPrank();return {ok:true,status:'stopped'};}
  const def=prankCatalog[kind];if(!def)return {ok:false,error:'Brincadeira desconhecida.'};
  if(state.settings.friendPranks===false)return {ok:false,error:'O jogador desativou brincadeiras nas configurações.'};
  if(state.mode!=='play'||state.prisonActive)return {ok:false,error:'O amigo não está disponível na fazenda.'};
  if(active)return {ok:false,error:'Já existe uma brincadeira em andamento.'};
  const now=performance.now();if(now<cooldown)return {ok:false,error:'Aguarde alguns segundos entre brincadeiras.'};
  const g=new THREE.Group(),front=camera.getWorldDirection(new THREE.Vector3());front.y=0;
  if(front.lengthSq()<.01)front.set(0,0,-1);else front.normalize();
  const center=camera.position.clone().addScaledVector(front,9);
  g.position.set(center.x,0,center.z);g.name='Brincadeira temporária / '+kind;
  try{
    const detail=tricks[kind]?stageTrick(kind,g,camera):build(kind,g);
    detail.animate(reduced.matches?1.5:0);scene.add(g);
    active={kind,jumps:0,group:g,...detail,start:now,def,notice:makeNotice(def),label:null};cooldown=now+6000;
    play('prank_'+kind);return {ok:true,status:'started'};
  }catch(e){g.removeFromParent();g.traverse(o=>{if(o.material?.userData?.prankOwned)o.material.dispose();});console.warn('orbital-prank-model',e.name);return {ok:false,error:'Não foi possível montar a brincadeira.'};}
}
export function tickPrank(){
  if(!active)return;
  if(state.mode!=='play'||state.prisonActive||state.settings.friendPranks===false){endPrank();return;}
  const t=(performance.now()-active.start)/1000;
  if(t>=active.def.duration){endPrank();return;}
  if(tricks[active.kind]){
    const n=active.notice;
    const msg=hint(active.kind,t)+' · Pule 3 vezes ('+active.jumps+'/3) · '+Math.ceil(active.def.duration-t)+' s';
    if(n.children[1].textContent!==msg)n.children[1].textContent=msg;
    n.lastChild.style.transform='scaleX('+(1-t/active.def.duration)+')';
    n.hidden=state.paused;
  }else if(t>3&&active.notice){active.notice.remove();active.notice=null;}
  if(!reduced.matches||tricks[active.kind])active.animate(t);
}
// Take separado da câmera do jogador, sem modificar movimento ou estado.
export function renderPrankShot(renderer,frameMs=16){
  const a=active;
  if(!a||!a.def.cinema||reduced.matches||state.settings.quality==='baixa'||state.paused||document.hidden||frameMs>29)return false;
  const t=(performance.now()-a.start)/1000;if(t>4.2)return false;
  renderer.getSize(size);const w=Math.min(350,Math.floor(size.x*.33)),h=Math.floor(w*.56);if(w<140)return false;
  target.copy(a.group.position);target.y+=a.height;const angle=.6+t*.27;
  cameraShot.position.set(target.x+Math.sin(angle)*a.radius*1.5,target.y+a.radius*.55,target.z+Math.cos(angle)*a.radius*1.5);cameraShot.lookAt(target);cameraShot.aspect=w/h;cameraShot.updateProjectionMatrix();
  const was=renderer.getScissorTest(),auto=renderer.autoClear,shadow=renderer.shadowMap.needsUpdate;renderer.getViewport(viewport);renderer.getScissor(scissor);
  try{renderer.setScissorTest(true);renderer.setViewport(14,72,w,h);renderer.setScissor(14,72,w,h);renderer.autoClear=true;renderer.shadowMap.needsUpdate=false;renderer.render(a.group.parent,cameraShot);}
  finally{renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(was);renderer.autoClear=auto;renderer.shadowMap.needsUpdate=shadow;}
  return true;
}
