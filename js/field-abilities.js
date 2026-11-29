import {hasOrbitalPass} from './state.js';
// Cada técnica é aprendida uma vez. A recarga acompanha o save entre aparelhos.
export const techniques=[
  {id:'raincall',name:'Chuva de bolso',branch:'Biosfera',rank:2,cost:3,seconds:40,icon:'rain',desc:'Umedece até quatro canteiros secos a 16 m, sem consumir o tanque.'},
  {id:'cleanse',name:'Pulso fitossanitário',branch:'Biosfera',requires:'raincall',rank:3,cost:4,seconds:55,icon:'essence',desc:'Cura até quatro cultivos doentes num raio de 16 m.'},
  {id:'orchardcall',name:'Colheita do pomar',branch:'Biosfera',requires:'cleanse',rank:4,cost:5,seconds:60,icon:'apple',desc:'Recolhe os frutos de até quatro árvores próximas, respeitando o espaço na mochila.'},
  {id:'beacon',name:'Radar de safra',branch:'Exploração',rank:1,cost:2,seconds:20,icon:'lens',desc:'Marca por 12 segundos o canteiro maduro mais próximo e informa a distância.'},
  {id:'recall',name:'Dobra de retorno',branch:'Exploração',requires:'beacon',rank:2,cost:3,seconds:60,icon:'station',desc:'Abre um salto imediato para a entrada da sua fazenda.'},
  {id:'reap',name:'Foice orbital',branch:'Lavoura',rank:1,cost:3,seconds:45,icon:'rotary',desc:'Colhe até quatro canteiros maduros a até 16 m de você. A produção vai para o estoque.'},
  {id:'sow',name:'Memória da terra',branch:'Lavoura',requires:'reap',rank:2,cost:3,seconds:55,icon:'planter',desc:'Replanta até quatro canteiros a até 16 m com a última espécie cultivada. Usa uma semente por canteiro.'}
];
export function learnLock(p,t){
  if(!hasOrbitalPass())return 'Exclusivo do Rick';
  if(p.abilities?.[t.id])return 'Aprendida';
  if(p.rank<t.rank)return 'Prestígio '+t.rank;
  if(t.requires&&!p.abilities?.[t.requires])return 'Aprenda '+techniques.find(x=>x.id===t.requires).name;
  if(p.stars<t.cost)return 'Faltam '+(t.cost-p.stars)+' estrelas';
  return '';
}
export function learnTechnique(p,t){
  if(learnLock(p,t))return false;
  (p.abilities??={})[t.id]=true;p.stars-=t.cost;
  return true;
}
export function castTechnique(t,p,perform,now=Date.now()){
  if(!hasOrbitalPass())return {error:'Técnica exclusiva do Rick.'};
  if(!p.abilities?.[t.id])return {error:'Aprenda a técnica primeiro.'};
  const wait=Math.ceil(((p.cooldowns?.[t.id]||0)-now)/1000);
  if(wait>0)return {error:'Aguarde '+wait+' s para usar de novo.'};
  const result=perform(t.id);
  if(!result.error)(p.cooldowns??={})[t.id]=now+t.seconds*1000;
  return result;
}
export function workField(id,field){
  if(!hasOrbitalPass())return {error:'Técnica exclusiva do Rick.'};
  if(id==='recall')return field.home();
  const distance=p=>Math.hypot(p.x-field.position.x,p.z-field.position.z);
  if(id==='orchardcall'){
    const trees=field.trees.filter(t=>t.fruits>0&&!t.claimedBy&&distance(t)<=16).sort((a,b)=>distance(a)-distance(b));
    const count=trees.slice(0,4).filter(field.pickFruit).length;
    return count?{text:count+' árvore(s) colhida(s).'}:{error:'Procure árvores com frutos e confira o espaço na mochila.'};
  }
  const near=field.plots.filter(p=>p.available&&(id==='beacon'||distance(p)<=16)).sort((a,b)=>distance(a)-distance(b));
  const {ready,harvest,replant,mark}=field;
  if(id==='beacon'){
    const plot=near.find(ready);
    if(!plot)return {error:'Ainda não há um canteiro pronto para colher.'};
    mark(plot);return {text:'Safra localizada a '+Math.round(distance(plot))+' m.'};
  }
  let count=0;
  for(const plot of near){
    if(plot.claimedBy)continue;
    if(id==='raincall'&&plot.crop&&plot.water<6){plot.water=8;field.effect(plot,0x75dfff);count++;}
    if(id==='cleanse'&&plot.crop&&plot.sick){plot.sick=false;plot.dirty=true;field.effect(plot,0x83ed98);count++;}
    if(id==='reap'&&ready(plot)&&harvest(plot))count++;
    if(id==='sow'&&!plot.crop&&plot.lastCrop&&replant(plot))count++;
    if(count===4)break;
  }
  if(id==='raincall'||id==='cleanse'){
    const rain=id==='raincall';
    return count?{text:count+(rain?' canteiro(s) irrigado(s).':' canteiro(s) curado(s).')}:{error:rain?'Não há cultivos secos por perto.':'Não há cultivos doentes por perto.'};
  }
  if(!count)return {error:id==='reap'?'Procure cultivos maduros por perto e confira o espaço no estoque.':'Procure canteiros já colhidos e leve sementes da última safra.'};
  return {text:count+(id==='reap'?' canteiro(s) colhido(s).':' canteiro(s) replantado(s).')};
}
