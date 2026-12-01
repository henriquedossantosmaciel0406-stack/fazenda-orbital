import * as THREE from 'three';
import {state} from './state.js';
import {play} from './audio.js';

// Desenho original em baixa resolução, ampliado sem suavização.
let eye=null,cam=null,last=false,lastLeft=0,lastPlay=false,overlay=null,overlayTimer=0;
const center=new THREE.Vector3(),look=new THREE.Vector3(),dir=new THREE.Vector3(0,0,-1),targetDir=new THREE.Vector3(),pupilTarget=new THREE.Vector3();
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function pixelCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function drawEye(){
  const c=pixelCanvas(128,80),g=c.getContext('2d');
  g.clearRect(0,0,128,80);
  // Halo denso, com fragmentos de névoa violeta.
  for(let y=0;y<80;y++)for(let x=0;x<128;x++){
    const dx=(x-64)/61,dy=(y-40)/36,r=Math.sqrt(dx*dx+dy*dy);
    const n=Math.sin(x*.37+y*.24)*Math.cos(y*.46-x*.18);
    if(r<1&&r>.59+n*.05){g.fillStyle=r>.83?'#37205a66':r>.72?'#653a9f88':'#9d5bcbcc';if(n>-.3)g.fillRect(x,y,1,1);}
  }
  for(let y=14;y<67;y++)for(let x=11;x<117;x++){
    const xx=(x-64)/53,yy=(y-40)/25;
    const shape=Math.abs(yy)+Math.pow(Math.abs(xx),1.55);
    if(shape>1)continue;
    const edge=shape>.83,inner=shape>.68;
    g.fillStyle=edge?'#140f27':inner?'#6d3b83':((x+y)%7===0?'#9986b9':'#cabbdc');
    g.fillRect(x,y,1,1);
  }
  return c;
}
function drawIris(){
  const c=pixelCanvas(48,48),g=c.getContext('2d');
  for(let y=0;y<48;y++)for(let x=0;x<48;x++){
    const dx=x-23.5,dy=y-23.5,r=Math.hypot(dx,dy);
    if(r>23)continue;
    const v=Math.sin(Math.atan2(dy,dx)*18+r*.7);
    g.fillStyle=r>20?'#251437':r>16?(v>0?'#9a52c4':'#6b2a91'):r>9?(v>.1?'#e09df2':'#a35bd5'):'#3c1558';
    if(Math.abs(dx)<Math.max(3,6-r*.12)&&Math.abs(dy)<19)g.fillStyle='#090b18';
    g.fillRect(x,y,1,1);
  }
  g.fillStyle='#fff4ff';g.fillRect(12,9,6,5);g.fillRect(18,8,2,2);
  return c;
}
function sprite(c,w,h,order){
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));
  s.scale.set(w,h,1);s.renderOrder=order;return s;
}
function clearScare(){clearTimeout(overlayTimer);overlay?.remove();overlay=null;}
function scare(){
  if(state.settings.vortexScare===false||reduce.matches||document.hidden||state.prisonActive)return;
  clearScare();
  const root=document.createElement('div');
  root.style.cssText='position:fixed;inset:0;z-index:999;pointer-events:none;display:grid;place-items:center;background:#170d29e8;overflow:hidden;';
  root.setAttribute('aria-hidden','true');
  const c=pixelCanvas(128,96),g=c.getContext('2d');
  g.fillStyle='#160d28';g.fillRect(0,0,128,96);
  for(let y=0;y<96;y++)for(let x=0;x<128;x++){
    const xx=(x-64)/62,yy=(y-48)/43,r=Math.hypot(xx,yy);
    if(r<1&&Math.sin(x*.24+y*.31)*Math.cos(y*.19)>-.5){g.fillStyle=r>.83?'#261337':r>.68?'#3e235e':'#51336d';g.fillRect(x,y,1,1);}
  }
  g.drawImage(drawEye(),0,8);g.drawImage(drawIris(),40,24);
  for(let i=0;i<8;i++){g.fillStyle=i%2?'#392151':'#1a1029';g.fillRect(0,i*12,128,1);}
  c.style.cssText='width:min(100vw,1100px);height:auto;max-height:100vh;object-fit:contain;image-rendering:pixelated;transform:scale(1.04);';
  root.append(c);document.body.append(root);overlay=root;
  // Som curto no volume normal do jogo, sem flashes.
  play('vortexScare');
  if(root.animate)root.animate([{opacity:.92,transform:'scale(1.015)'},{opacity:1,offset:.22,transform:'scale(1)'},{opacity:0,transform:'scale(1)'}],{duration:720,easing:'linear',fill:'forwards'});
  overlayTimer=setTimeout(clearScare,740);
}
export function initVortex(scene,camera){
  cam=camera;
  const shell=sprite(drawEye(),68,42.5,100);
  const iris=sprite(drawIris(),18,18,101);
  scene.add(shell,iris);shell.visible=iris.visible=false;
  eye={shell,iris};
  last=state.event?.id==='vortex';lastLeft=state.event?.left||0;lastPlay=state.mode==='play';
  cam.getWorldDirection(dir);dir.y=0;if(dir.lengthSq()<.001)dir.set(0,0,-1);else dir.normalize();
}
export function updateVortex(dt){
  if(!eye)return;
  const active=state.event?.id==='vortex',playing=state.mode==='play'&&!state.prisonActive;
  const left=state.event?.left||0;
  if(active&&playing&&(!last||(lastPlay&&left>lastLeft+8)))scare();
  if(!active||!playing||state.settings.vortexScare===false||reduce.matches)clearScare();
  if(active&&playing&&!last){cam.getWorldDirection(dir);dir.y=0;if(dir.lengthSq()<.001)dir.set(0,0,-1);else dir.normalize();}
  last=active;lastLeft=left;lastPlay=playing;
  eye.shell.visible=eye.iris.visible=active&&playing;
  if(!active||!playing)return;
  cam.getWorldDirection(look);targetDir.copy(look);targetDir.y=0;
  if(targetDir.lengthSq()>.01){
    targetDir.normalize();
    // Rotação suave na horizontal: o olho permanece sobre o jogador no céu.
    const a=Math.atan2(dir.x,dir.z),b=Math.atan2(targetDir.x,targetDir.z),delta=Math.atan2(Math.sin(b-a),Math.cos(b-a));
    const next=a+delta*(1-Math.exp(-Math.max(0,dt)*.65));
    dir.set(Math.sin(next),0,Math.cos(next));
  }
  center.copy(cam.position).addScaledVector(dir,114);center.y=cam.position.y+47+Math.sin(performance.now()*.00055)*1.7;
  eye.shell.position.copy(center);
  // A íris aponta para a câmera; um pequeno desvio acompanha o movimento.
  pupilTarget.set(dir.z,0,-dir.x).multiplyScalar(3*(dir.x*look.z-dir.z*look.x));
  eye.iris.position.copy(center).add(pupilTarget).addScaledVector(dir,-.1);
}
