import * as THREE from 'three';
import {state} from './state.js';
import {play} from './audio.js';

// Desenho original em baixa resolução, ampliado sem suavização.
let eye=null,cam=null,worldScene=null,last=false,lastLeft=0,overlay=null,overlayTimer=0,pendingScare=false;
const center=new THREE.Vector3(),dir=new THREE.Vector3(0,0,-1),aim=new THREE.Object3D();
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
function texture(c){
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}
// Texturas procedurais em alta resolução, independentes da arte 2D.
function scleraTexture(){
  const c=pixelCanvas(1024,512),g=c.getContext('2d'),im=g.createImageData(c.width,c.height);
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    const u=x/c.width,v=y/c.height;
    const n=Math.sin(u*251.3+Math.sin(v*93.1))*Math.sin(v*187.2+Math.sin(u*77.3));
    const m=.5+.5*Math.sin(v*Math.PI*2+Math.sin(u*19)*.42);
    const k=4*(x+y*c.width);
    im.data[k]=194+22*m+5*n;im.data[k+1]=184+23*m+4*n;im.data[k+2]=207+20*m+5*n;im.data[k+3]=255;
  }
  g.putImageData(im,0,0);
  // Finos filamentos violetas: o globo tem volume, nunca uma imagem plana.
  for(let i=0;i<28;i++){
    const x=(i*151.73)%1024,y=30+(i*61.7)%452,side=i%2?1:-1;
    g.strokeStyle='rgba(96,61,122,.13)';g.lineWidth=.65+(i%4)*.18;
    g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+34*side,y-16,x+57*side,y+22,x+105*side,y+8);g.stroke();
    g.beginPath();g.moveTo(x+42*side,y+3);g.quadraticCurveTo(x+66*side,y-7,x+82*side,y-20);g.stroke();
  }
  return texture(c);
}
function irisTexture(){
  const size=768,c=pixelCanvas(size,size),g=c.getContext('2d'),im=g.createImageData(size,size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(x+.5-size/2)/(size/2),dy=(y+.5-size/2)/(size/2),r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
    const k=4*(x+y*size);
    const f=.52*Math.sin(a*91+10*r+Math.sin(a*13)*2)+.29*Math.sin(a*183-21*r)+.19*Math.sin(a*317+Math.sin(r*41));
    const folds=.5+.5*Math.sin(a*39+r*56+Math.sin(a*7)*2);
    const ridge=Math.exp(-Math.pow((r-.39)/.10,2)),limb=THREE.MathUtils.smoothstep(r,.80,1);
    let red=90+50*f+45*ridge+16*folds,green=40+30*f+24*ridge,blue=142+53*f+40*ridge+22*folds;
    if(r<.29){red=7;green=5;blue=15;}
    else{red=THREE.MathUtils.lerp(red,19,limb);green=THREE.MathUtils.lerp(green,10,limb);blue=THREE.MathUtils.lerp(blue,35,limb);}
    im.data[k]=red;im.data[k+1]=green;im.data[k+2]=blue;im.data[k+3]=255;
  }
  g.putImageData(im,0,0);
  // Reflexos corneanos pequenos e suaves; o material também reage à luz.
  const shine=g.createRadialGradient(260,240,2,260,240,45);
  shine.addColorStop(0,'rgba(251,245,255,.88)');shine.addColorStop(.36,'rgba(238,223,255,.40)');shine.addColorStop(1,'rgba(238,223,255,0)');
  g.fillStyle=shine;g.fillRect(210,190,100,100);
  return texture(c);
}
function capGeometry(radius,angle){
  const p=[],u=[],indices=[],rings=20,segs=96;
  for(let i=0;i<=rings;i++){
    const r=i/rings,t=r*angle;
    for(let j=0;j<=segs;j++){
      const a=j/segs*Math.PI*2,x=Math.cos(a),y=Math.sin(a);
      p.push(radius*Math.sin(t)*x,radius*Math.sin(t)*y,radius*Math.cos(t));
      u.push(.5+.5*r*x,.5+.5*r*y);
      if(i<rings&&j<segs){const k=i*(segs+1)+j,b=k+segs+1;indices.push(k,b,b+1,k,b+1,k+1);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
function createEye(){
  const root=new THREE.Group(),globe=new THREE.Group();root.name='Olho celeste tridimensional';root.add(globe);
  const physical={roughness:.23,metalness:0,clearcoat:.88,clearcoatRoughness:.10,fog:false};
  const white=new THREE.Mesh(new THREE.SphereGeometry(13,64,48),new THREE.MeshPhysicalMaterial({...physical,map:scleraTexture(),emissive:0x49316c,emissiveIntensity:.18}));
  globe.add(white);
  const iris=new THREE.Mesh(capGeometry(13.055,.64),new THREE.MeshPhysicalMaterial({...physical,map:irisTexture(),emissive:0x62259f,emissiveIntensity:.30,roughness:.20}));
  globe.add(iris);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(8.02,.17,8,100),new THREE.MeshBasicMaterial({color:0x2d1449,fog:false}));
  rim.position.z=10.42;globe.add(rim);
  const aura=new THREE.Group();root.add(aura);
  for(let i=0;i<3;i++){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(17+i*3,.26+i*.10,8,96),new THREE.MeshBasicMaterial({color:[0x7042b4,0xaa63da,0x4a266c][i],transparent:true,opacity:[.35,.20,.16][i],depthWrite:false,fog:false}));
    ring.rotation.set(.3+i*.52,.28+i*.65,i*.45);aura.add(ring);
  }
  const p=new Float32Array(150*3),colors=new Float32Array(150*3);
  for(let i=0;i<150;i++){
    const a=i*2.39996,r=15+(i%25)*.39;
    p[i*3]=Math.cos(a)*r;p[i*3+1]=Math.sin(a)*r;p[i*3+2]=Math.sin(i*.71)*3.5;
    colors[i*3]=.55+(i%4)*.08;colors[i*3+1]=.22+(i%3)*.08;colors[i*3+2]=.95;
  }
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(p,3));pg.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const dust=new THREE.Points(pg,new THREE.PointsMaterial({size:.25,vertexColors:true,transparent:true,opacity:.7,depthWrite:false,fog:false}));aura.add(dust);
  worldScene.add(root);root.visible=false;
  return {root,globe,aura,dust};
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
  // Aparição 2D separada, sem estroboscopia; áudio segue o volume geral.
  play('vortexScare');
  if(root.animate)root.animate([{opacity:.92,transform:'scale(1.015)'},{opacity:1,offset:.22,transform:'scale(1)'},{opacity:0,transform:'scale(1)'}],{duration:720,easing:'linear',fill:'forwards'});
  overlayTimer=setTimeout(clearScare,740);
}
export function initVortex(scene,camera){
  cam=camera;worldScene=scene;
  last=state.event?.id==='vortex';lastLeft=state.event?.left||0;
}
function resetDirection(){
  cam.getWorldDirection(dir);dir.y=0;
  if(dir.lengthSq()<.001)dir.set(0,0,-1);else dir.normalize();
  center.copy(cam.position).addScaledVector(dir,98);center.y=cam.position.y+38;
  if(eye){eye.root.position.copy(center);aim.position.copy(center);aim.lookAt(cam.position);eye.globe.quaternion.copy(aim.quaternion);}
}
export function updateVortex(dt){
  if(!cam)return;
  const active=state.event?.id==='vortex',playing=state.mode==='play'&&!state.prisonActive,left=state.event?.left||0;
  if(active&&(!last||left>lastLeft+8)){pendingScare=true;if(eye)resetDirection();}
  if(!active){pendingScare=false;if(eye)eye.root.visible=false;clearScare();}
  last=active;lastLeft=left;
  if(active&&playing&&!eye){
    try{eye=createEye();resetDirection();}catch(e){console.warn('Olho do vórtice:',e.name);return;}
  }
  if(!eye)return;
  eye.root.visible=active&&playing;
  if(!playing||state.settings.vortexScare===false||reduce.matches)clearScare();
  if(!active||!playing)return;
  if(pendingScare&&!document.hidden){pendingScare=false;scare();}
  const t=performance.now()*.001;
  center.copy(cam.position).addScaledVector(dir,98);center.y=cam.position.y+38+Math.sin(t*.42)*1.8;
  eye.root.position.lerp(center,1-Math.exp(-dt*.38));
  // O globo permanece no mesmo setor do céu e gira em 3D para a posição real
  // do jogador. Virar a câmera não muda a posição da aparição.
  aim.position.copy(eye.root.position);aim.lookAt(cam.position);
  eye.globe.quaternion.slerp(aim.quaternion,1-Math.exp(-dt*3.4));
  eye.aura.quaternion.copy(eye.globe.quaternion);
  eye.aura.rotateZ(t*.055);
  eye.dust.visible=state.settings.quality!=='baixa';
  eye.root.scale.setScalar(.99+.012*Math.sin(t*1.1));
}
