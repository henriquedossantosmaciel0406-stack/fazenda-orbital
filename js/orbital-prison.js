import * as THREE from 'three';
import {state,save} from './state.js';
import {closeModal,showResume,showToast} from './ui.js';

// Instância exclusivamente visual: não muda a posição da fazenda nem o save.
let offer=null,mission=null,nextOffer=0;
const palette={blue:0x4acde3,gold:0xffd185,purple:0x9b80ff,green:0x83e0a1};
const ease=t=>t*t*(3-2*t);
function node(tag,txt,css){const n=document.createElement(tag);if(txt)n.textContent=txt;if(css)n.style.cssText=css;return n;}
function button(label,fn,secondary=false){
  const b=node('button',label,'pointer-events:auto;padding:12px 16px;border:1px solid #6d9bac;background:'+(secondary?'#26354c':'#236878')+';color:#fff;font:inherit;cursor:pointer;min-height:44px;');
  b.type='button';b.onclick=fn;return b;
}
function dismissOffer(){if(offer){clearTimeout(offer.timer);offer.root.remove();offer=null;}}
export function offerPrison(){
  if(mission||offer||state.mode!=='play'||performance.now()<nextOffer)return;
  nextOffer=performance.now()+90000;
  const root=node('section','','position:fixed;top:70px;right:16px;z-index:1000;max-width:min(360px,90vw);background:#152638;color:#e8f6ff;border:2px solid #76b7cb;padding:16px;font:14px system-ui;box-shadow:0 8px 40px #0008;');
  root.append(node('strong','Sinal alienígena detectado'),node('p','Rick enviou um desafio: entre na prisão orbital, resolva três missões e volte à sua fazenda.'));
  root.append(button('Aceitar missão',()=>{dismissOffer();start();}),button('Recusar',dismissOffer,true));
  const locked=!!document.pointerLockElement;
  if(locked){closeModal(false);document.exitPointerLock();} 
  document.body.append(root);
  offer={root,timer:setTimeout(dismissOffer,30000)};
}
function mat(color,emissive=false){return new THREE.MeshStandardMaterial({color,roughness:.65,metalness:.2,...(emissive?{emissive:color,emissiveIntensity:.65}:{})});}
function piece(parent,geometry,color,x,y,z,glow=false){
  const o=new THREE.Mesh(geometry,mat(color,glow));o.position.set(x,y,z);parent.add(o);return o;
}
function box(parent,w,h,d,color,x,y,z,glow=false){return piece(parent,new THREE.BoxGeometry(w,h,d),color,x,y,z,glow);}
function makeScene(){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x080d24);
  scene.add(new THREE.HemisphereLight(0xaad8ff,0x22203f,2.2));
  const light=new THREE.DirectionalLight(0xc6edff,2.5);light.position.set(4,10,6);scene.add(light);
  const exterior=new THREE.Group(),interior=new THREE.Group();scene.add(exterior,interior);
  box(exterior,40,.4,40,0x274854,0,-.25,0);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;box(exterior,1,.18,1,0x4e8c91,8*Math.cos(a),0,8*Math.sin(a));}
  const stars=new Float32Array(300*3);
  for(let i=0;i<stars.length;i+=3){const a=Math.random()*Math.PI*2,b=Math.random()*Math.PI;stars[i]=60*Math.sin(b)*Math.cos(a);stars[i+1]=60*Math.cos(b);stars[i+2]=60*Math.sin(b)*Math.sin(a);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(stars,3));exterior.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xcdeaff,size:.16})));
  const ship=new THREE.Group();exterior.add(ship);
  piece(ship,new THREE.CylinderGeometry(2.7,3.7,.7,32),0x536e9a,0,0,0);
  const dome=piece(ship,new THREE.SphereGeometry(1.6,24,16),0x69d5e7,0,.4,0,true);dome.scale.y=.58;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;piece(ship,new THREE.SphereGeometry(.13,10,8),0xffce80,3*Math.cos(a),-.25,3*Math.sin(a),true);}
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.8,2.1,8,24,1,true),new THREE.MeshBasicMaterial({color:0x79efff,transparent:true,opacity:.23,side:THREE.DoubleSide,depthWrite:false}));
  beam.position.y=-4;ship.add(beam);
  // Interior com três estações e uma porta de saída.
  box(interior,16,.35,16,0x25394e,0,-.2,0);
  for(let i=-7;i<=7;i+=2){box(interior,.04,.03,15,0x486274,i,0,0);box(interior,15,.03,.04,0x486274,0,0,i);}
  box(interior,16,5,.45,0x354960,0,2.5,-8);box(interior,.45,5,16,0x354960,-8,2.5,0);box(interior,.45,5,16,0x354960,8,2.5,0);
  for(let x=-7;x<=7;x+=1.4)box(interior,.12,4,.12,0x7196ac,x,2,7.7);
  box(interior,3.2,4,.35,0x172333,0,2,-7.6);
  const door=box(interior,2.9,3.8,.36,0x426278,0,1.9,-7.35);
  const exitLight=box(interior,2.9,.15,.25,0xff875f,0,4,-7.2,true);
  const stations=[],cores=[],switches=[],glyphs=[];
  for(let i=0;i<3;i++){const x=(i-1)*5;box(interior,3.5,1.2,1.9,0x182b41,x,.6,-3.5);box(interior,3.2,.12,1.7,0x526b85,x,1.26,-3.5);const lamp=box(interior,2,.09,.3,0x51c9e1,x,1.34,-4.1,true);stations.push(lamp);}
  for(let i=0;i<3;i++){cores.push(piece(interior,new THREE.IcosahedronGeometry(.33,0),[palette.blue,palette.gold,palette.purple][i],-6+i,1.8,-3.5,true));switches.push(box(interior,.5,.28,.5,0x58677b,-1+i,1.5,-3.5,true));glyphs.push(piece(interior,new THREE.OctahedronGeometry(.32),[palette.blue,palette.gold,palette.purple][i],4+i,1.75,-3.5,true));}
  interior.visible=false;
  return {scene,exterior,interior,ship,beam,door,exitLight,stations,cores,switches,glyphs,camera:new THREE.PerspectiveCamera(60,1,.1,150)};
}
function start(){
  if(mission||state.mode!=='play')return;
  let visuals;try{visuals=makeScene();}catch(error){console.warn('Prisão orbital indisponível:',error.name);showToast('Não foi possível abrir a missão orbital.','bad');return;}
  save(true);closeModal(false);state.prisonActive=true;state.paused=true;
  const hud=document.getElementById('hud'),hudWasHidden=hud?.classList.contains('hidden');hud?.classList.add('hidden');
  if(document.pointerLockElement)document.exitPointerLock();
  const root=node('section','','position:fixed;inset:0;z-index:1001;color:#e9f6ff;font:15px system-ui;pointer-events:none;');
  const top=node('div','','position:absolute;top:0;left:0;right:0;padding:16px 20px;background:#0b1426d9;display:flex;align-items:center;justify-content:space-between;gap:12px;');
  const title=node('strong','PRISÃO ORBITAL / SETOR 07');
  top.append(title,button('Sair da missão',()=>finish(false),true));
  const panel=node('div','','pointer-events:auto;position:absolute;left:50%;bottom:25px;transform:translateX(-50%);width:min(650px,92vw);box-sizing:border-box;background:#111e32ed;border:1px solid #6b9caf;padding:16px;box-shadow:0 12px 40px #0009;');
  root.append(top,panel);document.body.append(root);
  mission={...visuals,root,panel,title,hud,hudWasHidden,phase:'intro',start:performance.now(),deadline:performance.now()+185000,step:0,collected:new Set(),switchState:[false,false,false],sequence:[],target:[2,0,1],viewX:0};
  panel.append(node('strong','Contato de origem desconhecida'),node('p','Feixe de transporte ativado…'));
}
function questPanel(note=''){
  const m=mission;if(!m)return;const p=m.panel;p.replaceChildren();
  p.append(node('strong','MISSÃO '+(m.step+1)+' / 3'),node('p',note||['Recupere os três núcleos de energia do terminal de carga.','Reative os três circuitos da porta. O objetivo é Azul, Apagado, Azul.','Repita a sequência de autorização: Roxo, Azul, Dourado.'][m.step]));
  const row=node('div','','display:flex;flex-wrap:wrap;gap:8px;');
  if(m.step===0){
    ['Núcleo azul','Núcleo dourado','Núcleo roxo'].forEach((name,i)=>{const b=button(name,()=>{m.collected.add(i);m.cores[i].visible=false;if(m.collected.size===3)advance();else questPanel('Núcleos recuperados: '+m.collected.size+'/3');});b.disabled=m.collected.has(i);if(b.disabled)b.style.opacity='.4';row.append(b);});
  }else if(m.step===1){
    m.switchState.forEach((on,i)=>row.append(button('Circuito '+(i+1)+': '+(on?'Azul':'Apagado'),()=>{m.switchState[i]=!on;const c=m.switchState[i]?palette.blue:0x58677b;m.switches[i].material.color.setHex(c);m.switches[i].material.emissive.setHex(c);if(m.switchState[0]&&!m.switchState[1]&&m.switchState[2])advance();else questPanel();})));
  }else{
    ['Azul','Dourado','Roxo'].forEach((name,i)=>row.append(button(name,()=>{if(m.target[m.sequence.length]!==i){m.sequence=[];questPanel('Sequência incorreta. Tente novamente: Roxo, Azul, Dourado.');return;}m.sequence.push(i);if(m.sequence.length===3)advance();else questPanel('Código: '+m.sequence.length+'/3 símbolos corretos.');})));
  }
  p.append(row);
}
function advance(){
  const m=mission;if(!m)return;m.stations[m.step].material.color.setHex(palette.green);m.stations[m.step].material.emissive.setHex(palette.green);m.step++;
  if(m.step===3){m.phase='exit';m.start=performance.now();m.exitLight.material.color.setHex(palette.green);m.exitLight.material.emissive.setHex(palette.green);m.panel.replaceChildren(node('strong','AUTORIZAÇÃO CONCEDIDA'),node('p','Três missões concluídas. O transporte de retorno está pronto.'),button('Voltar à fazenda',()=>{m.phase='return';m.start=performance.now();m.panel.replaceChildren(node('strong','Transporte de retorno'),node('p','Rota para a colônia confirmada.'));}));}
  else{m.viewX=(m.step-1)*5;questPanel();}
}
function finish(completed){
  const m=mission;if(!m)return;mission=null;m.root.remove();
  m.scene.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(v=>v.dispose());else o.material?.dispose();});
  state.prisonActive=false;state.paused=false;if(!m.hudWasHidden)m.hud?.classList.remove('hidden');showResume(true);
  showToast(completed?'Missão orbital concluída. Bem-vindo à fazenda!':'Missão encerrada. Sua fazenda continua intacta.','info');
}
export function cancelPrison(){dismissOffer();finish(false);}
addEventListener('keydown',e=>{if(!mission)return;if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish(false);return;}if(!['Tab','Enter','Space'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();}else e.stopImmediatePropagation();},true);
export function renderPrison(renderer,aspect){
  const m=mission;if(!m)return false;
  const now=performance.now(),t=(now-m.start)/1000;
  if(now>m.deadline){finish(false);return false;}
  m.title.textContent='PRISÃO ORBITAL / SETOR 07 · '+Math.max(0,Math.ceil((m.deadline-now)/1000))+' s';
  m.camera.aspect=aspect;m.camera.updateProjectionMatrix();
  if(m.phase==='intro'){
    const k=ease(Math.min(1,t/2.2));m.ship.position.set(0,17-9*k,0);m.ship.rotation.y=t*.6;
    m.beam.visible=t>1.6;m.beam.material.opacity=.15+.1*Math.sin(t*4);
    const rise=ease(Math.max(0,Math.min(1,(t-2.6)/2.1)));
    m.camera.position.set(6*(1-rise),1.9+5.6*rise,10*(1-rise)+.2);m.camera.lookAt(0,5+3*rise,0);
    if(t>=5){m.phase='quest';m.start=now;m.exterior.visible=false;m.interior.visible=true;m.viewX=-5;m.camera.position.set(-5,2.5,3.5);questPanel();}
  }else if(m.phase==='return'){
    m.interior.visible=false;m.exterior.visible=true;m.ship.position.set(0,8+t*7,0);m.ship.rotation.y=t;m.camera.position.set(5,2.1,10);m.camera.lookAt(0,Math.min(15,8+t*5),0);m.beam.visible=t<.8;
    if(t>2.4){finish(true);return false;}
  }else{
    const x=m.phase==='exit'?0:m.viewX;
    m.camera.position.x+=(x-m.camera.position.x)*.09;m.camera.position.y=2.5;m.camera.position.z=3.5;
    m.camera.lookAt(m.camera.position.x,1.6,m.phase==='exit'?-7:-3.5);
    m.cores.forEach((o,i)=>{o.rotation.y+=.025;o.position.y=1.8+.12*Math.sin(now*.003+i);});m.glyphs.forEach(o=>o.rotation.y+=.02);
    if(m.phase==='exit')m.door.position.y=Math.min(5.8,1.9+t*2);
  }
  renderer.render(m.scene,m.camera);return true;
}
