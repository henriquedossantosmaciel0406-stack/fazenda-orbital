import * as THREE from 'three';
import {state,save} from './state.js';
import {closeModal,showResume,showToast} from './ui.js';
import {play} from './audio.js';

let mission=null,nextOffer=0,pendingUntil=0;
const keys=['W','A','S','D','E'],ease=t=>t*t*(3-2*t);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const rnd=n=>Math.floor(Math.random()*n);
const glyphs=['Azul','Âmbar','Violeta','Verde'];
const colors=[0x50c9ec,0xffbd66,0xa38bf9,0x77e0ad];
function node(tag,txt,css){const n=document.createElement(tag);if(txt)n.textContent=txt;if(css)n.style.cssText=css;return n;}
function button(label,fn,secondary=false){
  const b=node('button',label,'pointer-events:auto;padding:11px 16px;border:1px solid #577b91;border-radius:5px;background:'+(secondary?'#192b3c':'#1d5465')+';color:#e5f5ff;font:inherit;cursor:pointer;min-height:44px;');
  b.type='button';b.onclick=fn;return b;
}
export function offerPrison(){
  if(mission)return {ok:true,status:'already-active'};
  if(pendingUntil)return {ok:true,status:'pending'};
  if(performance.now()<nextOffer)return {ok:false,error:'A missão está em recarga.'};
  if(state.mode==='play'){
    if(!start())return {ok:false,error:'Não foi possível iniciar a cena.'};
    nextOffer=performance.now()+90000;return {ok:true,status:'started'};
  }
  pendingUntil=performance.now()+30000;nextOffer=performance.now()+90000;
  return {ok:true,status:'pending'};
}
function makeScene(){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x060b1b);scene.fog=new THREE.FogExp2(0x101a2e,.012);
  scene.add(new THREE.HemisphereLight(0xb5d6f8,0x242036,1.4));
  const key=new THREE.DirectionalLight(0xc2e8ff,2.6);key.position.set(3,12,8);scene.add(key);
  const rim=new THREE.DirectionalLight(0x775dff,1.8);rim.position.set(-8,5,-8);scene.add(rim);
  const exterior=new THREE.Group(),interior=new THREE.Group();scene.add(exterior,interior);
  const material=(color,metalness=.2,roughness=.6)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
  const steel=material(0x5a6c82,.72,.38),dark=material(0x172332,.65,.5),lightSteel=material(0x879aaa,.6,.36),wall=material(0x34485a,.4,.65),floor=material(0x354052,.45,.52);
  const lamp=color=>new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.9,roughness:.32});
  const cyan=lamp(0x51cee8),violet=lamp(0xa27aff),amber=lamp(0xefb75e),green=lamp(0x70d8a0);
  const mesh=(parent,g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;};
  const box=(p,w,h,d,m,x=0,y=0,z=0)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
  const cylinder=(p,top,bottom,h,m,x=0,y=0,z=0,segments=40)=>mesh(p,new THREE.CylinderGeometry(top,bottom,h,segments),m,x,y,z);
  const ring=(p,r,t,m,x=0,y=0,z=0)=>mesh(p,new THREE.TorusGeometry(r,t,10,80),m,x,y,z);
  // Exterior: plataforma de pouso segmentada, céu profundo e nave de várias camadas.
  cylinder(exterior,18,18,.6,floor,0,-.35,0,64);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,x=13*Math.cos(a),z=13*Math.sin(a);
    const plate=box(exterior,2.7,.16,1.2,steel,x,0,z);plate.rotation.y=-a;
    box(exterior,.5,.13,.5,cyan,x,.12,z);
  }
  const landing=ring(exterior,7,.07,cyan,0,.04,0);landing.rotation.x=-Math.PI/2;
  const stars=new Float32Array(450*3);
  for(let i=0;i<stars.length;i+=3){const a=Math.random()*Math.PI*2,b=Math.acos(2*Math.random()-1);stars[i]=100*Math.sin(b)*Math.cos(a);stars[i+1]=100*Math.cos(b);stars[i+2]=100*Math.sin(b)*Math.sin(a);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(stars,3));exterior.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xc6dcff,size:.13,fog:false})));
  const ship=new THREE.Group();exterior.add(ship);
  cylinder(ship,4.9,3.65,.54,dark,0,-.36,0,72);
  cylinder(ship,3.8,5.05,.65,steel,0,.18,0,72);
  cylinder(ship,2.65,3.8,.42,lightSteel,0,.69,0,64);
  const canopy=mesh(ship,new THREE.SphereGeometry(2.3,48,28),new THREE.MeshPhysicalMaterial({color:0x377eaa,metalness:.4,roughness:.14,clearcoat:1,emissive:0x123f68,emissiveIntensity:.4}),0,.92,0);canopy.scale.y=.52;
  for(let i=0;i<16;i++){const a=i*Math.PI/8,x=4.46*Math.cos(a),z=4.46*Math.sin(a);const panel=box(ship,.83,.18,.44,i%4?dark:steel,x,-.18,z);panel.rotation.y=-a;const glow=box(ship,.38,.16,.17,cyan,x,-.31,z);glow.rotation.y=-a;}
  for(const r of [1.55,2.55,4.22]){const engine=ring(ship,r,.08,r===2.55?violet:cyan,0,-.64,0);engine.rotation.x=Math.PI/2;}
  const beamMat=new THREE.MeshBasicMaterial({color:0x65d7f6,transparent:true,opacity:.18,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
  const beam=mesh(ship,new THREE.CylinderGeometry(.95,2.55,11,64,1,true),beamMat,0,-6,0);
  const transport=new THREE.Group();ship.add(transport);
  for(let i=0;i<4;i++){const r=ring(transport,1.28+i*.26,.038,cyan,0,-2-i*2.1,0);r.rotation.x=Math.PI/2;}
  const spot=new THREE.PointLight(0x63bde9,65,28,2);spot.position.set(0,-2,0);ship.add(spot);
  // Prisão: arquitetura de estação orbital, painéis chanfrados, teto e cabos.
  box(interior,23,.45,21,dark,0,-.28,-1);
  for(let x=-10;x<=10;x+=2)for(let z=-10;z<=8;z+=2)box(interior,1.96,.07,1.96,floor,x,0,z);
  for(const x of [-10.6,10.6]){
    box(interior,.65,6.2,20,wall,x,3,-1);
    for(let z=-9;z<=8;z+=3){box(interior,1.12,5.9,.28,steel,x,3,z);box(interior,.72,.085,2.5,cyan,x,1.16,z);}
  }
  box(interior,23,6.2,.6,wall,0,3,-11);
  box(interior,23,.5,20,dark,0,6.2,-1);
  for(let x=-9;x<=9;x+=3){
    box(interior,.35,6.1,.45,steel,x,3,-10.5);
    box(interior,.35,.18,19,steel,x,5.82,-1);
    box(interior,.12,.09,17,cyan,x,5.68,-1);
  }
  for(const x of [-8.9,8.9]){
    const pipe=cylinder(interior,.13,.13,18,lightSteel,x,4.9,-1,12);pipe.rotation.x=Math.PI/2;
    const pipe2=cylinder(interior,.23,.23,18,dark,x,4.5,-1,12);pipe2.rotation.x=Math.PI/2;
  }
  for(let i=0;i<12;i++){
    const x=-10+i*1.8;box(interior,.12,5.2,.12,steel,x,2.6,8.8);
    box(interior,.24,.28,.24,amber,x,4.8,8.8);
  }
  for(const x of [-2.1,2.1])box(interior,.52,4.8,.9,lightSteel,x,2.4,-10.32);
  box(interior,4.7,.56,.85,steel,0,4.68,-10.32);
  const door=new THREE.Group();interior.add(door);door.position.set(0,0,-10.1);
  for(const x of [-.94,.94]){
    box(door,1.78,4.15,.4,dark,x,2.075,0);
    for(let y=.6;y<=3.6;y+=.75)box(door,1.57,.56,.12,steel,x,y,.26);
    box(door,.065,3.7,.08,amber,x>0?x-.83:x+.83,2.05,.34);
  }
  const exitLight=box(interior,3.6,.16,.25,lamp(0xf5a66c),0,4.54,-9.84);
  const stations=[],screenMeshes=[],cores=[],switches=[],symbols=[];
  for(let i=0;i<3;i++){
    const x=(i-1)*6.7,g=new THREE.Group();interior.add(g);g.position.set(x,0,-4.7);
    box(g,4.8,.16,3.8,dark,0,.04,0);
    for(const sx of [-1.7,1.7])box(g,.65,1.2,1.6,steel,sx,.67,0);
    box(g,4.25,.22,2.3,lightSteel,0,1.32,0);
    box(g,4.1,.10,2.08,dark,0,1.49,0);
    const back=box(g,3.8,1.65,.22,steel,0,2.19,-.99);back.rotation.x=-.16;
    const cv=document.createElement('canvas');cv.width=512;cv.height=256;const ctx=cv.getContext('2d');
    const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
    const screen=mesh(g,new THREE.PlaneGeometry(3.54,1.46),new THREE.MeshBasicMaterial({map:tex}),0,2.2,-.84);screen.rotation.x=-.16;
    screenMeshes.push({ctx,tex});
    const status=box(g,2.5,.10,.25,lamp(0x48bdd4),0,1.57,.9);stations.push(status);
    for(let j=0;j<8;j++)box(g,.19,.09,.22,j%3?steel:cyan,(j-3.5)*.31,1.57,.5);
    const fill=new THREE.PointLight([0x50c9ec,0x74dcaf,0xad91ff][i],15,10,2);fill.position.set(0,3.7,1);g.add(fill);
  }
  const coreStand=mesh(interior,new THREE.CylinderGeometry(1.5,1.6,.2,48),dark,-6.7,1.68,-4.65);
  const core=mesh(interior,new THREE.IcosahedronGeometry(.50,1),new THREE.MeshStandardMaterial({color:0x61d9ee,emissive:0x35a7ca,emissiveIntensity:.75,metalness:.3,roughness:.24}),-6.7,2.28,-4.65);cores.push(core);
  for(let i=0;i<5;i++){
    const m=lamp(0x496477);switches.push(box(interior,.52,.22,.62,m,(i-2)*.68,1.65,-4.6));
  }
  for(let i=0;i<4;i++)symbols.push(mesh(interior,new THREE.OctahedronGeometry(.26),lamp(colors[i]),6.7+(i-1.5)*.7,1.98,-4.6));
  const portal=ring(interior,1.55,.085,green,0,2.3,-10.0);portal.visible=false;
  const floating=new THREE.Group();interior.add(floating);
  for(let i=0;i<8;i++){const s=ring(floating,1.03+i*.07,.019,violet,0,i*.07,0);s.rotation.x=Math.PI/2;}floating.position.set(-6.7,1.75,-4.65);
  interior.visible=false;
  return {scene,exterior,interior,ship,beam,transport,spot,door,portal,exitLight,stations,screenMeshes,cores,switches,symbols,floating,camera:new THREE.PerspectiveCamera(57,1,.1,160)};
}
function screen(m,index,title,subtitle,ratio=0){
  const {ctx,tex}=m.screenMeshes[index];ctx.fillStyle='#091e2b';ctx.fillRect(0,0,512,256);
  ctx.strokeStyle='#27586b';ctx.lineWidth=1;for(let i=0;i<512;i+=32){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,256);ctx.stroke();}for(let i=0;i<256;i+=32){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(512,i);ctx.stroke();}
  ctx.fillStyle='#9ce7ef';ctx.font='bold 25px monospace';ctx.fillText('ORBITAL / 0'+(index+1),24,46);ctx.font='bold 30px monospace';ctx.fillText(title,24,104);ctx.fillStyle='#7da9bb';ctx.font='20px monospace';ctx.fillText(subtitle,24,148);ctx.fillStyle='#1c4353';ctx.fillRect(24,189,464,18);ctx.fillStyle='#65d6df';ctx.fillRect(24,189,464*clamp(ratio,0,1),18);tex.needsUpdate=true;
}
function start(){
  if(mission||state.mode!=='play')return false;
  let visuals;try{visuals=makeScene();}catch(error){console.warn('Prisão orbital:',error.name);showToast('Não foi possível abrir a missão orbital.','bad');return false;}
  save(true);closeModal(false);state.prisonActive=true;state.paused=true;
  const hud=document.getElementById('hud'),hudWasHidden=hud?.classList.contains('hidden');hud?.classList.add('hidden');
  if(document.pointerLockElement)document.exitPointerLock();
  const root=node('section','','position:fixed;inset:0;z-index:1001;color:#e4f2f8;font:14px system-ui;pointer-events:none;');
  const top=node('div','','position:absolute;top:0;left:0;right:0;padding:12px 18px;background:linear-gradient(90deg,#0b1829f2,#152331cc);border-bottom:1px solid #486b80;display:flex;align-items:center;justify-content:space-between;gap:10px;');
  const title=node('strong','PRISÃO ORBITAL / SETOR 07','letter-spacing:.12em;font-size:12px;');
  top.append(title,button('Saída de emergência',()=>finish(false),true));
  const panel=node('div','','pointer-events:auto;position:absolute;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(690px,94vw);box-sizing:border-box;background:linear-gradient(150deg,#132638f5,#0d1727f5);border:1px solid #51788d;border-top:3px solid #67c3d7;border-radius:7px;padding:16px 20px;box-shadow:0 16px 50px #0009;');
  const curtain=node('div','','position:absolute;inset:0;background:#050a16;opacity:0;pointer-events:none;transition:opacity 240ms;');
  root.append(curtain,top,panel);document.body.append(root);
  mission={...visuals,root,panel,title,curtain,hud,hudWasHidden,phase:'intro',start:performance.now(),last:performance.now(),gameTime:0,deadline:Date.now()+240000,step:0,viewX:-6.7,mistakes:0};
  for(let i=0;i<3;i++)screen(mission,i,'BLOQUEADO','AGUARDANDO',0);
  panel.append(node('strong','TRANSMISSÃO INTERCEPTADA'),node('p','Feixe de transporte ativo. Destino: setor de contenção 07.'));
  play('prisonArrival');return true;
}
function heading(m,title,desc){
  m.panel.replaceChildren(node('div','SETOR 07  /  '+String(m.step+1).padStart(2,'0')+' DE 03','color:#78c5d6;font-size:11px;letter-spacing:.16em;margin-bottom:6px;'),node('strong',title,'font-size:20px;'),node('p',desc,'margin:8px 0;color:#b9cfda;line-height:1.45;'));
}
function seq(n,allowed){const a=[];for(let i=0;i<n;i++){let v=allowed[rnd(allowed.length)];while(v===a[i-1]&&allowed.length>1)v=allowed[rnd(allowed.length)];a.push(v);}return a;}
function startQTE(m,final=false){
  m.mode='qte';m.finalQte=final;m.qSeq=seq(final?9:6,keys);m.qIndex=0;m.qWindow=final?1.22:1.7;m.qStart=m.gameTime;m.qLimit=m.qStart+m.qWindow;m.qRetryUntil=0;
  drawQTE(m);
}
function drawQTE(m,note=''){
  heading(m,m.finalQte?'Autorização de fuga':'Desativar contenção',note||'Pressione a tecla indicada antes do prazo. Erros reiniciam a sequência.');
  const row=node('div','','display:flex;align-items:center;justify-content:space-between;gap:12px;');
  const label=node('div',m.qRetryUntil?'REINICIANDO':m.qSeq[m.qIndex],'font-size:clamp(32px,7vw,58px);font-weight:800;letter-spacing:.06em;color:#a5f4fa;line-height:1;');
  const info=node('div',m.qIndex+' / '+m.qSeq.length+' acertos','color:#8ab7c7;font-variant-numeric:tabular-nums;');row.append(label,info);
  const track=node('div','','height:8px;background:#1b3d51;margin:12px 0;border-radius:5px;overflow:hidden;');
  m.qBar=node('div','','height:100%;width:100%;background:linear-gradient(90deg,#3a95aa,#a0e4ed);border-radius:5px;');track.append(m.qBar);
  const buttons=node('div','','display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;');
  keys.forEach(k=>buttons.append(button(k,()=>qteInput(k))));
  m.panel.append(row,track,buttons);
  screen(m,m.step,'SINCRONIZAR',m.qIndex+'/'+m.qSeq.length+' COMANDOS',m.qIndex/m.qSeq.length);
}
function qteFail(m){
  if(m.qRetryUntil)return;
  m.mistakes++;m.qIndex=0;m.qSeq=seq(m.qSeq.length,keys);m.qRetryUntil=m.gameTime+.65;
  play('prisonFail');drawQTE(m,'Sequência interrompida. O terminal está reiniciando.');
}
function qteInput(key){
  const m=mission;if(!m||m.phase!=='quest'||m.mode!=='qte'||m.qRetryUntil)return;
  if(m.gameTime>m.qLimit||m.qSeq[m.qIndex]!==key){qteFail(m);return;}
  m.qIndex++;play('prisonPass');
  if(m.qIndex>=m.qSeq.length){advance(m);return;}
  m.qWindow=Math.max(m.finalQte?.78:1.05,m.qWindow-.065);m.qStart=m.gameTime;m.qLimit=m.qStart+m.qWindow;drawQTE(m);
}
// Roteamento visível: cada peça tem duas portas. O caminho sempre é solucionável.
const route=[{cell:3,ports:[3,0]},{cell:0,ports:[2,1]},{cell:1,ports:[3,2]},{cell:4,ports:[0,1]},{cell:5,ports:[3,1]}];
const portGlyph={ '0,1':'└','0,2':'│','0,3':'┘','1,2':'┌','1,3':'─','2,3':'┐' };
function portsAt(i,r){return route[i].ports.map(p=>(p+r)%4).sort((a,b)=>a-b).join(',');}
function correct(i,r){return portsAt(i,r)===portsAt(i,0);}
function progress(m){let i=0;while(i<route.length&&correct(i,m.rot[i]))i++;return i;}
function startCircuit(m){
  m.mode='circuit';m.initialRot=route.map((_,i)=>i%2?1+Math.floor(Math.random()*3):0);
  m.initialRot[0]=1+Math.floor(Math.random()*3);m.rot=m.initialRot.slice();m.cMoves=0;m.hintIndex=-1;
  m.deadline=Math.max(m.deadline,Date.now()+120000);drawCircuit(m);
}
function drawCircuit(m,note=''){
  heading(m,'Restaurar o fluxo de energia',note||'Gire as cinco conexões até ligar a entrada à saída. A energia percorre os tubos conectados.');
  const count=progress(m);
  const board=node('div','','display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;max-width:340px;margin:8px auto;');
  const cellLabels=['2','3','','1','4','5'];
  for(let cell=0;cell<6;cell++){
    const i=route.findIndex(r=>r.cell===cell);
    if(i<0){board.append(node('div','', 'min-height:52px;border:1px dashed #294457;border-radius:5px;'));continue;}
    const b=button('',()=>{
      if(mission!==m||m.mode!=='circuit')return;
      m.rot[i]=(m.rot[i]+1)%4;m.cMoves++;m.hintIndex=-1;play('click');
      if(progress(m)===route.length){play('prisonPass');advance(m);}else drawCircuit(m);
    },i>=count);
    b.style.cssText+=';position:relative;padding:4px 8px;height:56px;font-size:37px;line-height:1;border-color:'+(i===m.hintIndex?'#ffd486':i<count?'#7de6c5':'#456177')+';color:'+(i<count?'#91ffd4':'#aac9de')+';background:'+(i<count?'#164b43':'#182d42');
    b.textContent=portGlyph[portsAt(i,m.rot[i])];
    b.setAttribute('aria-label','Girar módulo '+(i+1));
    const badge=node('span',cellLabels[cell],'position:absolute;top:3px;left:5px;font:10px monospace;color:#b0c4d0;');b.append(badge);
    if(i===0)b.append(node('span','ENTRADA','position:absolute;bottom:2px;left:4px;font:8px monospace;'));
    if(i===4)b.append(node('span','SAÍDA','position:absolute;bottom:2px;right:4px;font:8px monospace;'));
    board.append(b);
  }
  const controls=node('div','','display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center;');
  controls.append(button('Reiniciar',()=>{m.rot=m.initialRot.slice();m.cMoves=0;m.hintIndex=-1;drawCircuit(m);},true),button('Dica',()=>{
    const i=progress(m);if(i>=route.length)return;m.hintIndex=i;
    drawCircuit(m,'Gire o módulo '+(i+1)+' até ficar assim: '+portGlyph[portsAt(i,0)]+'.');
  },true));
  m.panel.append(board,controls,node('p','Conexões energizadas: '+count+'/5 · Movimentos: '+m.cMoves,'text-align:center;color:#a4c4d2;margin:6px 0 0;'));
  m.switches.forEach((o,i)=>{o.material.color.setHex(i<count?0x68d9ad:0x3c5368);o.material.emissive.setHex(i<count?0x45bc98:0x172635);});
  screen(m,1,'FLUXO DE ENERGIA',count+'/5 CONECTADOS',count/5);
}
function startMemory(m){
  m.mode='memory';m.memory=seq(6,[0,1,2,3]);m.memStart=m.gameTime;m.memShowUntil=m.gameTime+5.2;m.memIndex=0;drawMemory(m);
}
function drawMemory(m,note=''){
  heading(m,'Decifrar o código de saída',note||'Memorize os seis símbolos. Depois reproduza a ordem antes de iniciar o QTE final.');
  m.memStrip=node('div','','display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;');
  m.memory.forEach((v,i)=>{const n=node('span',m.gameTime<m.memShowUntil?glyphs[v]:i<m.memIndex?'OK':'—','text-align:center;padding:12px 3px;background:#152b3d;border:1px solid #4c728b;border-radius:4px;font-size:12px;');m.memStrip.append(n);});
  const row=node('div','','display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:10px;');
  glyphs.forEach((name,i)=>row.append(button(name,()=>memoryInput(i))));
  m.panel.append(m.memStrip,row);
  screen(m,2,'CHAVE','MEMORIA '+m.memIndex+'/6',m.memIndex/6);
}
function memoryInput(i){
  const m=mission;if(!m||m.mode!=='memory'||m.gameTime<m.memShowUntil)return;
  if(m.memory[m.memIndex]!==i){m.mistakes++;m.memIndex=0;m.memory=seq(6,[0,1,2,3]);m.memShowUntil=m.gameTime+5.2;play('prisonFail');drawMemory(m,'Código inválido. Um novo código foi gerado.');return;}
  m.memIndex++;play('prisonPass');if(m.memIndex===m.memory.length){startQTE(m,true);return;}drawMemory(m,'Código confirmado: '+m.memIndex+'/6.');
}
function advance(m){
  m.stations[m.step].material.color.setHex(0x75d4ab);m.stations[m.step].material.emissive.setHex(0x75d4ab);
  screen(m,m.step,'LIBERADO','AUTORIZADO',1);m.step++;
  if(m.step===1){m.viewX=0;startCircuit(m);}
  else if(m.step===2){m.viewX=6.7;startMemory(m);}
  else{
    m.phase='exit';m.start=performance.now();m.exitLight.material.color.setHex(0x75d4ab);m.exitLight.material.emissive.setHex(0x75d4ab);m.portal.visible=true;
    m.panel.replaceChildren(node('strong','AUTORIZAÇÃO CONCEDIDA','font-size:22px;color:#8de2c3;'),node('p','Os três setores estão liberados. Falhas durante a fuga: '+m.mistakes+'.'),button('Iniciar transporte de retorno',()=>{m.phase='return';m.start=performance.now();m.panel.replaceChildren(node('strong','ROTA DE RETORNO'),node('p','Transporte para a colônia confirmado.'));play('prisonArrival');}));play('mission');
  }
}
function finish(completed){
  const m=mission;if(!m)return;mission=null;m.root.remove();
  const geometry=new Set(),materials=new Set(),textures=new Set();
  m.scene.traverse(o=>{if(o.geometry)geometry.add(o.geometry);for(const v of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(v);if(v.map)textures.add(v.map);}});
  textures.forEach(t=>t.dispose());geometry.forEach(g=>g.dispose());materials.forEach(v=>v.dispose());
  state.prisonActive=false;state.paused=false;if(!m.hudWasHidden)m.hud?.classList.remove('hidden');showResume(true);
  showToast(completed?'Fuga concluída. Bem-vindo à fazenda!':'Missão encerrada. Seu progresso foi preservado.','info');
}
export function cancelPrison(){pendingUntil=0;finish(false);nextOffer=0;return {ok:true,status:'released'};}
addEventListener('keydown',e=>{
  if(!mission)return;
  if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish(false);return;}
  if(mission.mode==='qte'&&!e.repeat&&/^Key[WASDE]$/.test(e.code)){e.preventDefault();e.stopImmediatePropagation();qteInput(e.code.slice(3));return;}
  if(!['Tab','Enter','Space'].includes(e.code))e.preventDefault();e.stopImmediatePropagation();
},true);
function frame(renderer,aspect){
  if(pendingUntil){if(performance.now()>pendingUntil)pendingUntil=0;else if(state.mode==='play'){pendingUntil=0;start();}}
  const m=mission;if(!m)return false;
  const now=performance.now(),t=(now-m.start)/1000;
  const dt=clamp((now-m.last)/1000,0,.10);m.last=now;if(!document.hidden)m.gameTime+=dt;
  if(Date.now()>m.deadline){finish(false);return false;}
  m.title.textContent='PRISÃO ORBITAL / SETOR 07 · '+Math.max(0,Math.ceil((m.deadline-Date.now())/1000))+' s';
  if(m.camera.aspect!==aspect){m.camera.aspect=aspect;m.camera.updateProjectionMatrix();}
  if(m.phase==='intro'){
    const k=ease(Math.min(1,t/2.8));m.ship.position.set(0,23-11*k,0);m.ship.rotation.y=t*.43;
    m.beam.visible=t>1.8;m.transport.visible=m.beam.visible;m.beam.material.opacity=.16+.035*Math.sin(t*3);m.transport.position.y=(t*.9)%2.1;
    const rise=ease(clamp((t-3.0)/2.7,0,1)),orbit=ease(clamp(t/3,0,1));
    m.camera.position.set((9-6*orbit)*(1-rise),2.1+9.3*rise,(16-7*orbit)*(1-rise)+.4);m.camera.lookAt(0,7+4*rise,0);
    m.curtain.style.opacity=String(clamp((t-5.4)*2.6,0,1));
    if(t>=6){m.phase='quest';m.start=now;m.exterior.visible=false;m.interior.visible=true;m.curtain.style.opacity='0';m.camera.position.set(-6.7,2.8,2.7);startQTE(m);}
  }else if(m.phase==='return'){
    m.interior.visible=false;m.exterior.visible=true;m.ship.position.set(0,12+t*9,0);m.ship.rotation.y=t*.45;m.camera.position.set(8,2.4,13);m.camera.lookAt(0,Math.min(26,12+t*7),0);m.beam.visible=t<.7;m.transport.visible=m.beam.visible;
    m.curtain.style.opacity=String(clamp((t-1.8)*2,0,1));if(t>2.4){finish(true);return false;}
  }else{
    const x=m.phase==='exit'?0:m.viewX;
    m.camera.position.x+=(x-m.camera.position.x)*(1-Math.exp(-dt*5));m.camera.position.y=2.8;m.camera.position.z=2.7;
    m.camera.lookAt(x,1.85,m.phase==='exit'?-10:-4.7);
    m.cores.forEach(o=>{o.rotation.y+=dt*.85;o.position.y=2.28+.11*Math.sin(m.gameTime*2.5);});
    m.floating.rotation.y+=dt*.25;m.symbols.forEach(o=>o.rotation.y+=dt*.6);
    if(m.phase==='exit'){m.door.position.y=Math.min(5.1,t*2);}
    else if(m.mode==='qte'){
      if(m.qRetryUntil){if(m.gameTime>=m.qRetryUntil){m.qRetryUntil=0;m.qStart=m.gameTime;m.qLimit=m.qStart+m.qWindow;drawQTE(m);}}
      else if(m.gameTime>m.qLimit)qteFail(m);
      else if(m.qBar)m.qBar.style.width=(100*clamp((m.qLimit-m.gameTime)/m.qWindow,0,1)).toFixed(1)+'%';
    }else if(m.mode==='memory'&&m.gameTime>=m.memShowUntil&&m.memStrip?.firstElementChild?.textContent===glyphs[m.memory[0]])drawMemory(m,'Agora reproduza o código.');
  }
  renderer.render(m.scene,m.camera);return true;
}
export function renderPrison(renderer,aspect){
  try{return frame(renderer,aspect);}catch(error){console.warn('orbital-prison-render',error.name);cancelPrison();return false;}
}
