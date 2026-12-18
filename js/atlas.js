import {Vector3} from 'three';
import {posts} from './districts.js';
import {bus,state,save,addXp} from './state.js';
import {CONFIG} from './config.js';
import {play} from './audio.js';
import {pillar} from './effects.js';
import {openModal,closeModal,el,showToast} from './ui.js';

let neighbors=()=>[];
export function setNeighbors(fn){neighbors=fn;}
const markers=[...posts,{name:'Fazenda',x:-32,z:0},{name:'Loja Geral',x:30,z:17},{name:'Mercado',x:30,z:35},{name:'Ponte',x:-40,z:-113}];
const distance=(p,c)=>Math.hypot(p.x-c.x,p.z-c.z);
let camera,destination,hint;
const forward=new Vector3();
const marks=()=>state.survey.day===state.day?state.survey.marks:[];
export function nearPost(c){return posts.find(p=>distance(p,c)<(p.key==='lake'?11.5:8.7));}
export function registerPost(p){
  if(!p||nearPost(camera.position)!==p)return;
  if(destination===p){destination=null;updateRoute();}
  if(marks().includes(p.key)){showToast('Visita registrada hoje. '+p.note,'info');return;}
  state.survey={day:state.day,marks:[...marks(),p.key]};
  const complete=posts.every(item=>marks().includes(item.key));
  if(complete){state.crystals+=1;addXp(25);}
  if(state.level>=CONFIG.crops[p.seed].level)state.seeds[p.seed]++;
  else state.seeds.lettuce++;
  const prize=state.level>=CONFIG.crops[p.seed].level?CONFIG.crops[p.seed].name:'Alface';
  play('mission');pillar(p.x, p.z+5.9,parseInt(p.accent.slice(1),16));
  showToast(p.name+' · +1 semente de '+prize+' · '+marks().length+'/3','good');
  if(complete)showToast('Circuito completo · +1 cristal e 25 XP','mission');
  save(true);
}
export function initAtlas(view){
  camera=view;hint=document.getElementById('routeHint');
  bus.on('atlas',openAtlas);
}
export function updateRoute(){
  hint.hidden=!destination;
  if(!destination)return;
  const p=camera.position,d=distance(p,destination);
  camera.getWorldDirection(forward);
  const angle=Math.atan2(destination.x-p.x,p.z-destination.z)-Math.atan2(forward.x,-forward.z);
  const bearing=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/Math.PI)+8)%8];
  const label=bearing+' '+destination.name+' · '+Math.round(d)+' m';
  if(label!==hint.textContent)hint.textContent=label;
  if(!destination.key&&d<4.5){showToast('Chegou a '+destination.name,'good');destination=null;hint.hidden=true;}
}
function drawMap(){
  const canvas=el('canvas','atlas-chart');canvas.width=canvas.height=520;
  const c=canvas.getContext('2d');const farms=neighbors();
  c.fillStyle='#204467';c.fillRect(0,0,520,520);
  if(farms.length){c.translate(260,196);c.scale(1.08,1.08);}
  else{c.translate(260,260);c.scale(2,2);}
  const rect=(x,z,w,h,color)=>{c.fillStyle=color;c.fillRect(x,z,w,h);};
  const dot=(x,z,r,color)=>{c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fillStyle=color;c.fill();};
  rect(-130,-130,260,260,'#367da1');rect(-122,-122,244,244,'#fada98');rect(-119,-119,238,238,'#6db67a');
  for(let i=1;i<114;i++)dot(111*Math.sin(i*4.88),111*Math.cos(17.3*i),3+i%6,'#58a572');
  rect(-100,-100,90,114,'#93c875');rect(-52,-47,40,44,'#af795b');
  for(let j=0;j<6;j++)rect(-49,-43+j*6.8,34,3,'#deab60');
  rect(6,4,48,42,'#edc897');rect(-7,-118,14,236,'#777b91');
  for(let z=-115;z<116;z+=9)rect(-1,z,2,5,'#ffe2a2');
  rect(-43,-130,6,26,'#dfc695');
  for(const p of posts){
    rect(Math.min(0,p.x),p.z-1.7,Math.abs(p.x),3.4,'#f7deaa');
    dot(p.x,p.z,16,p.accent);dot(p.x,p.z,13,p.key==='lake'?'#4898bc':'#f2d393');
  }
  c.textAlign='center';c.font=farms.length?'bold 10px monospace':'bold 7px monospace';
  for(const [i,p] of markers.entries()){
    dot(p.x,p.z,6,'#192043');dot(p.x,p.z,4.7,marks().includes(p.key)?'#81f6c9':'#fff2cd');
    c.fillStyle='#192043';c.fillText(String(i+1),p.x,p.z+2.4);
  }
  for(const {dock:{cx,cz,bridge},name,x,z} of farms){
    rect(bridge.x-bridge.w/2,bridge.z-bridge.d/2,bridge.w,bridge.d,'#ffe4ae');
    rect(cx-50,cz-61,100,122,'#fbd387');rect(cx-47,cz-58,94,116,'#6abe8a');
    rect(x-20,z-22,40,44,'#965d4f');
    for(let j=0;j<4;j++)rect(x-17,z-18+j*10,34,5,'#edbc64');
    rect(cx-49,cz-48,98,22,'#17284a');c.fillStyle='#ffecb2';c.font='bold 13px sans-serif';c.fillText(name,cx,cz-33,94);
  }
  const pos=camera.position;
  if(farms.length||Math.max(Math.abs(pos.x),Math.abs(pos.z))<=120){
    dot(pos.x,pos.z,4.4,'#fff');dot(pos.x,pos.z,3.4,'#e34460');
  }
  canvas.setAttribute('aria-label','Mapa da ilha principal. O ponto vermelho indica sua posição.');
  return canvas;
}
function openAtlas(){
  openModal({id:'atlas',wide:true,title:'Mapa da colônia',hint:'M para fechar · A seta indica a direção do destino',build(body){
    const columns=el('div','atlas-columns'),list=el('div','atlas-list');
    columns.append(drawMap(),list);body.append(columns);
    for(const p of neighbors()){
      const visit=el('button','atlas-point');
      visit.append(el('b',null,p.name),el('span',null,'Visitar · '+p.dock.name));
      visit.onclick=()=>{destination=null;p.visit();closeModal();};
      list.append(visit);
    }
    list.append(el('strong',null,'Circuito do dia · '+marks().length+' / 3'),
      el('p','adm-copy','Visite os três primeiros destinos e use Interagir. Cada parada rende uma semente. Complete a volta para ganhar 1 cristal e 25 XP.'));
    if(Math.max(Math.abs(camera.position.x),Math.abs(camera.position.z))>120)list.append(el('p','adm-copy','Você está fora da ilha principal.'));
    for(const [i,p] of markers.entries()){
      const b=el('button','atlas-point');
      b.append(el('b',null,(i+1)+'  '+p.name),el('span',null,marks().includes(p.key)?'Visitado':Math.round(distance(camera.position,p))+' m'));
      if(p.note)b.title=p.note;
      b.onclick=()=>{destination=p;updateRoute();closeModal();};
      list.append(b);
    }
    if(destination){
      const reset=el('button',null,'Remover marcação');
      reset.onclick=()=>{destination=null;updateRoute();closeModal();};list.append(reset);
    }
  }});
}
