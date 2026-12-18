import {testPrison} from './orbital-prison.js';
import {state,save,hasOrbitalPass,waterCap,maxEnergy} from './state.js';
import {CONFIG} from './config.js';
import {api} from './cloud.js';
import {netInfo,requestRoomAdmin,previewPrank} from './net.js';
import {previews} from './observatory-art.js';
import {prankCatalog} from './farm-pranks.js';
import {triggerEvent,applyWorldCommand} from './events.js';
import {el,openModal,modalId,refreshModal,closeModal,makeTabs,row,section,showToast} from './ui.js';
import {openDronePanel} from './drones.js';
import {openPrestige} from './prestige.js';

const history=[],local=new Set(['orchard','refill','irrigate','cure','sample','ripen','greenhouse','fertilize','meteor','urgent','merchant']);
const climates=['aurora','rain','rainbow','dew','pollen','solstice','frostfront','lenticular','solar','drought','tempest','vortex','pest','festival'];
const events=['boom','urgent','merchant','meteor'];
const time={dawn:'Amanhecer',noon:'Meio-dia',sunset:'Entardecer',night:'Noite'};
const care={greenhouse:'Tratamento completo',irrigate:'Irrigar tudo',cure:'Curar doenças',refill:'Encher regador e bateria',orchard:'Encher o pomar',ripen:'Amadurecer canteiros',fertilize:'Avançar 25% do ciclo'};
let busy=false;
function command(label,fn,style=''){
  const b=el('button',style,label);b.type='button';b.onclick=fn;return b;
}
function log(label,scope,ok=true){
  history.unshift({label,scope,ok,clock:new Date().toLocaleTimeString('pt-BR')});
  if(history.length>32)history.pop();
}
function crops(){return state.plots.filter(p=>p.available&&p.crop);}
function ready(p){return p.progress>=CONFIG.crops[p.crop].growTime;}
function applyCare(id,selection,mutation){
  const plots=crops(),all=id==='greenhouse';
  if(id==='refill'||all){state.water=waterCap();state.energy=maxEnergy();}
  if(id==='orchard'&&!state.trees.length)throw Error('O pomar está vazio.');
  for(const t of state.trees){
    if(id==='orchard'){
      const def=CONFIG.trees[t.type];
      t.progress=def.growTime;t.fruits=def.maxFruits;t.fruitT=0;
    }
    if(id==='irrigate'||all)t.water=8;
  }
  if(id==='sample'){
    const p=plots.find(p=>p.id===selection&&!p.mutation&&!ready(p));
    if(!p||!CONFIG.mutationOrder.includes(mutation))throw Error('Escolha um broto comum em crescimento.');
    p.mutation=mutation;p.dirty=true;
    return CONFIG.crops[p.crop].name+' · '+CONFIG.mutations[mutation].name;
  }
  let count=0;
  for(const p of plots){
    if(id==='irrigate'||all)p.water=12;
    if(id==='cure'||all){p.sick=false;p.dirty=true;}
    if(['ripen','fertilize'].includes(id)&&!ready(p)&&(!selection||selection===p.id)){
      const goal=CONFIG.crops[p.crop].growTime;
      p.progress=id==='ripen'?goal:Math.min(goal,p.progress+goal*.25);p.dirty=true;count++;
    }
  }
  if(['ripen','fertilize'].includes(id)&&!count)throw Error('Nenhum cultivo em crescimento na seleção.');
  return care[id]+(count?' · '+count+' canteiro(s)':'');
}

function picker(title,choices,selected,onChange){
  const label=el('label','adm-field',title),input=el('select');
  for(const [id,name] of choices)input.add(new Option(name,id,false,selected===id));
  input.onchange=()=>onChange(input.value);label.append(input);return label;
}
function card(title,description){
  const node=el('section','admin-card');node.append(section(title));
  if(description)node.append(el('p','adm-copy',description));
  return node;
}
export function showObservatory(back){
  if(!hasOrbitalPass())return;
  let selection='',mutation='golden',playerId='',category='Armadilhas',initialTab=0;
  const active=()=>modalId()==='admin'&&hasOrbitalPass();
  async function run(id,label){
    if(busy||!active())return;
    const own=local.has(id),scope=own?'Fazenda':'Mundo',room=netInfo();
    const action=Object.hasOwn(CONFIG.events,id)?{event:id}:{command:id};
    busy=true;
    const selected=selection,mut=mutation;
    document.querySelector('#modalBody .adm-result').textContent='Aplicando '+label+'…';
    try{
      let message=label;
      if(id.startsWith('freires')||(!own&&room.mode==='guest')){
        await requestRoomAdmin(action);
        message+=' · enviado à sala';
      }else{
        const result=await api('admin',action);
        if(!result.ok)throw Error(result.error||'Comando recusado.');
        if(!active()||(!own&&netInfo().mode!==room.mode))return;
        if(!own)applyWorldCommand(result);
        else if(result.event)triggerEvent(result.event);
        else message=applyCare(result.command,selected,mut);
        save(true);
      }
      log(message,scope);showToast(message,'good');
      if(active()&&(!own||action.event))closeModal();
    }catch(e){log(e.message,scope,false);showToast(e.message,'bad');}
    finally{busy=false;if(active())refreshModal();}
  }
  async function send(player,id,label){
    if(busy||!active())return;
    busy=true;const name=player.nick;
    document.querySelector('#modalBody .adm-result').textContent='Aguardando resposta de '+name+'…';
    try{
      const result=await requestRoomAdmin({player:player.id,command:id});
      if(result?.ok===false)throw Error(result.error||'Não foi possível enviar.');
      const status=({started:'iniciado',pending:'recebido',released:'libertado',stopped:'encerrado','already-active':'já ativo'})[result?.status]||'enviado';
      log(label+' · '+status,name);showToast(name+' · '+status,'good');
    }catch(e){log(e.message,name,false);showToast(e.message,'bad');}
    finally{busy=false;if(active())refreshModal();}
  }
  function build(body){
    const room=netInfo(),players=room.remotes,sky=state.event;
    const header=el('div','adm-sky');
    const hour=String(Math.floor(state.time)).padStart(2,'0')+'h'+String(Math.floor(state.time%1*60)).padStart(2,'0');
    header.append(el('strong',null,sky?CONFIG.events[sky.id].name+' · '+Math.ceil(sky.left)+' s':'Céu aberto'),
      el('span',null,'Dia '+state.day+' · '+hour),
      el('span',null,room.mode==='solo'?'Solo':'Sala '+room.code+' · '+room.players+' online'));
    const shot=previews[sky?.id];
    if(shot)header.style.backgroundImage='linear-gradient(0deg,#0b1232f2,#11162c2b),url("'+shot+'")';
    body.append(header);
    const {box,index}=makeTabs(body,['Resumo','Clima e hora','Eventos','Cultivos','Zoeiras','Prisão Orbital','Histórico']);
    initialTab=index;
    document.getElementById('modalHint').textContent=index===5?'Use Esc ou Saída de emergência para voltar à fazenda.':index===4?'Teste no Rick ou escolha um amigo da sala. As zoeiras podem ser desativadas nas configurações.':'Clima e horário afetam o mundo. Cultivos afetam sua fazenda.';
    const result=el('div','adm-result',busy?'Aguardando resposta…':history.length?history[0].scope+' · '+history[0].label:'');
    result.setAttribute('role','status');if(history.length&&!history[0].ok)result.classList.add('failed');box.prepend(result);
    const grid=el('div','admin-grid');
    const plots=crops(),growing=plots.filter(p=>!ready(p));
    function controls(parent,options){
      const area=el('div','menu-list');parent.append(area);
      for(const [id,text] of Object.entries(options)){
        const c=command(text,()=>run(id,text));c.disabled=busy;area.append(c);
      }
    }
    if(index===0){
      const health=card('Boletim da fazenda');
      for(const [label,value] of [['Colheita',plots.length-growing.length+' / '+plots.length],['Doentes',plots.filter(p=>p.sick).length],['Precisam de água',growing.filter(p=>p.water<1).length],['Frutos no pomar',state.trees.reduce((n,t)=>n+t.fruits,0)],['Drones',state.drones.length]]){
        const line=el('div','adm-metric');line.append(el('span',null,label),el('b',null,value));health.append(line);
      }
      const quick=card('Acesso rápido','Tratamento completo rega, cura e repõe água e energia. Só afeta sua fazenda.');
      controls(quick,{greenhouse:care.greenhouse,clear:'Abrir o céu'});
      const links=el('div','menu-list');
      links.append(command('Drones',openDronePanel),command('Técnicas',()=>openPrestige('techniques')));
      const shortcuts=el('div','rick-shortcuts');
      for(const [title,art,tab] of [['Prisão Orbital','arrival',5],['Freires gulosão','carrots',2],['Zoeiras · '+Object.keys(prankCatalog).length,'frog',4],['Climas · '+climates.length,'aurora',1]]){
        const b=command(title,()=>body.querySelectorAll('.tabs .tab')[tab].click()),img=el('img');
        img.src=previews[art];img.alt='';b.prepend(img);shortcuts.append(b);
      }
      box.append(shortcuts);
      quick.append(links);grid.append(health,quick);box.append(grid);
    }else if(index===1||index===2){
      if(index===1){
        const hours=el('div','adm-hours');
        for(const [id,title] of Object.entries({...time,clear:'Limpar céu'}))hours.append(command(title,()=>run(id,title)));
        box.append(hours);
      }
      if(index===2){
        const raid=card('Freires gulosão',room.official?'Por 150 s, aproxime-se de uma planta comum madura de um vizinho e use V ou toque no aviso. A planta volta a 55%. Proteção de 18 s após cada roubo.':'Crie uma sala no servidor oficial e convide um amigo para liberar o evento.');
        raid.classList.add('freires-card');
        const go=command(room.freires?'Encerrar agora':'Abrir a temporada',()=>run(room.freires?'freires-stop':'freires',room.freires?'Evento encerrado':'Freires gulosão'));
        go.disabled=busy||!room.official||(!room.freires&&!players.length);
        const img=el('img');img.src=previews.carrots;img.alt='';raid.prepend(img);
        raid.append(go);box.append(raid);
      }
      if(index===1)grid.classList.add('climate-gallery');
      for(const id of index===1?climates:events){
        const def=CONFIG.events[id];
        if(index===1){
          const tile=el('article','climate-card'),img=el('img'),caption=el('div','rick-caption');
          const go=command(sky?.id===id?'Reiniciar':'Ativar',()=>run(id,def.name));
          img.src=previews[id];img.alt='';
          go.disabled=busy;go.setAttribute('aria-label',go.textContent+' '+def.name);
          const footer=el('div','rick-launch');
          footer.append(el('span',null,'Até '+def.duration+' s'),go);
          caption.append(el('strong',null,def.name),el('p',null,def.text),footer);
          if(sky?.id===id)tile.classList.add('running');
          tile.append(img,caption);grid.append(tile);continue;
        }
        grid.append(row({title:def.name,desc:def.text,tag:(local.has(id)?'Sua fazenda':'Mundo')+(def.duration?' · '+def.duration+' s':''),
          buttons:[{label:sky?.id===id?'Reiniciar':'Ativar',disabled:busy,onClick:()=>{run(id,def.name);return 'keep';}}]}));
      }
      box.append(grid);
    }else if(index===3){
      const plotName=p=>p.id.toUpperCase()+' · '+CONFIG.crops[p.crop].name+' · '+Math.floor(100*p.progress/CONFIG.crops[p.crop].growTime)+'%';
      if(!growing.some(p=>p.id===selection))selection='';
      const field=card('Canteiro ou lote','Avance o crescimento sem colher. Os frutos e as sementes permanecem no lugar.');
      field.append(picker('Alvo',[['','Todos em crescimento'],...growing.map(p=>[p.id,plotName(p)])],selection,v=>{selection=v;refreshModal();}));
      controls(field,{fertilize:care.fertilize,ripen:care.ripen});
      const variants=card('Laboratório de mutações','Selecione um único canteiro sem mutação. A Brasa de dragão continua exclusiva do sopro.');
      variants.append(picker('Variedade',CONFIG.mutationOrder.map(k=>[k,CONFIG.mutations[k].name+' · '+CONFIG.mutations[k].mult+'×']),mutation,v=>mutation=v));
      const eligible=growing.find(p=>p.id===selection&&!p.mutation);
      const apply=command(eligible?'Aplicar em '+selection.toUpperCase():'Escolha um broto comum',()=>run('sample','Mutação'));
      apply.disabled=!eligible||busy;variants.append(apply);
      grid.append(field,variants);box.append(grid,section('Toda a fazenda'));
      controls(box,{orchard:care.orchard,refill:care.refill,irrigate:care.irrigate,cure:care.cure});
    }else if(index===4){
      const player=players.find(p=>p.id===playerId);
      if(!player)playerId='';
      const choose=el('div','trick-select');
      choose.append(picker('Quem recebe',[['','Rick · testar em mim'],...players.map(p=>[p.id,p.nick+' · Nv. '+p.lvl])],playerId,v=>{playerId=v;refreshModal();}),
        command('Atualizar sala',refreshModal,'secondary'));
      const localPreview=(id,label)=>{
        if(busy||!active())return;
        const result=previewPrank(id);
        if(!result.ok){log(result.error,'Teste',false);refreshModal();return;}
        log(label,'Teste');
        if(id==='prankStop')refreshModal();else closeModal();
      };
      const act=(id,label)=>player?send(player,id,label):localPreview(id,label);
      choose.append(command('Parar efeito',()=>act('prankStop','Parar efeito'),'danger'));
      box.append(choose);
      const groups=el('div','trick-categories');
      for(const group of new Set(Object.values(prankCatalog).map(d=>d.group))){
        const tab=command(group,()=>{category=group;refreshModal();});
        tab.setAttribute('aria-pressed',String(category===group));groups.append(tab);
      }
      box.append(groups);
      const tips=category==='Armadilhas'?'Pule três vezes para escapar antes do fim.':'Efeitos visuais e sonoros temporários.';
      box.append(el('p','adm-copy',(player?'Enviando para '+player.nick+'. ':players.length?'Teste no Rick. ':'Entre em uma sala para escolher um amigo. ')+tips));
      const gallery=el('div','trick-gallery');
      for(const [id,def] of Object.entries(prankCatalog)){
        if(def.group!==category)continue;
        const tile=el('article','rick-item');
        tile.style.setProperty('--tint',def.color||'#b6bbf6');
        const img=el('img');img.src=previews[id];img.alt='';
        const detail=el('div','rick-caption');
        detail.append(el('strong',null,def.name),el('p',null,def.desc));
        const footer=el('div','rick-launch');
        const go=command(player?'Enviar':'Testar',()=>act(id,def.name));
        go.disabled=busy;go.setAttribute('aria-label',(player?'Enviar ':'Testar ')+def.name+(player?' para '+player.nick:''));
        footer.append(el('span',null,def.duration+' s'),go);
        detail.append(footer);tile.append(img,detail);gallery.append(tile);
      }
      box.append(gallery);
      if(player){
        const bar=el('div','adm-hours');
        for(const [id,label] of Object.entries({irrigate:'Regar',cure:'Curar',prison:'Abduzir',prisonRelease:'Libertar'}))
          bar.append(command(label,()=>send(player,id,label)));
        box.append(section('Fazenda e prisão · '+player.nick),bar);
      }
    }else if(index===5){
      const player=players.find(p=>p.id===playerId);
      if(!player)playerId='';
      const cell=card('Treino do Rick','Sete etapas em quatro minutos. Contenção, reator, circuito, sentinelas, memória, autorização e fuga de drone.');
      const preview=flight=>{
        if(busy||!active())return;
        const result=testPrison(flight);
        log(result.ok?(flight?'Voo de treino':'Prisão Orbital iniciada'):result.error,'Teste',result.ok);
        if(!result.ok)refreshModal();
      };
      const demo=el('div','adm-hours');
      demo.append(command('Testar no Rick',()=>preview(false)),command('Treinar voo',()=>preview(true)));
      cell.append(demo);
      const actions=card('Controle da sala',players.length?'Escolha um amigo para abduzir ou libertar.':'Entre em uma sala com um amigo para liberar os controles.');
      const select=picker('Jogador',[['','Selecione um amigo'],...players.map(p=>[p.id,p.nick])],playerId,v=>{playerId=v;refreshModal();});
      select.querySelector('select').disabled=!players.length||busy;
      const bar=el('div','adm-hours');
      for(const [id,label] of [['prison','Abduzir'],['prisonRelease','Libertar']]){
        const btn=command(label,()=>{if(player)send(player,id,label);},id==='prison'?'danger':'');
        btn.disabled=!player||busy;bar.append(btn);
      }
      actions.append(select,bar,command('Atualizar sala',refreshModal,'secondary'));
      const strip=el('div','cell-strip');
      for(const [id,title] of [['arrival','Abdução'],['station','Terminais'],['tunnel','Fuga de drone']]){
        const fig=el('figure'),img=el('img');img.src=previews[id];img.alt='';
        fig.append(img,el('figcaption',null,title));strip.append(fig);
      }
      grid.append(actions,cell);box.append(grid,strip);
    }else{
      if(!history.length)box.append(el('p','adm-copy','Os últimos 32 comandos desta sessão aparecerão aqui.'));
      for(const h of history)box.append(row({title:h.label,desc:h.scope,tag:h.clock,tagCls:h.ok?'good':'bad'}));
    }
    body.append(command('Voltar à pausa',back,'secondary'));
  }
  openModal({id:'admin',title:'Observatório ADM',wide:true,initialTab,build,hint:'Clima e horário afetam o mundo. Cultivos afetam sua fazenda.'});
}
