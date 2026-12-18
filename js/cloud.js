// O navegador mantém uma cópia local; o servidor controla a revisão entre dispositivos.
import {serviceRequest} from './service-pool.js';
export const hosted=document.querySelector('meta[name="orbital-relay"]')?.content==='/api/room';
export let archiveProfile=false;
export function setProfile(profile){archiveProfile=profile==='archive';}
export let visiting=false;
export function enterVisitor(){visiting=true;}
let revision=0,nick='',queued,flight=null,retry=0,blocked=false,urgent=false;
// A cópia local continua a cada 8 s. Agrupe apenas envios automáticos.
const SAVE_INTERVAL=300000;
const isMira=()=>nick.startsWith('~');
let confirmed;
const pendingKey=()=> (archiveProfile?'vega-pendente:':'orbital-pendente:')+nick.toLowerCase();
export async function api(route,data){
  try{
    if(route==='register'||route==='recover')data={...data,requestKey:crypto.randomUUID()};
    const opts=data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)};
    // Navegadores podem continuar envios pequenos quando a página é fechada.
    if(route==='save'&&document.hidden&&opts.body&&new TextEncoder().encode(opts.body).length<=60*1024)opts.keepalive=true;
    const res=await serviceRequest(route,opts,{replay:['session','save','login','register','recover','prank-ticket','prank-check','admin'].includes(route),...(route==='save'?{timeout:25000,singleHttpFailure:true}:{})});
    return {...await res.json(),status:res.status};
  }catch{return {ok:false,error:'Sem resposta do servidor.',code:'NETWORK'};}
}
function message(text){const el=document.getElementById('syncStatus');if(el){el.textContent=text;el.hidden=!text;}}
const makeEntry=save=>({id:crypto.randomUUID(),save:JSON.parse(JSON.stringify(save))});
let sending=null,failures=0,lastSuccess=0;
function journal(){
  const latest=queued||sending;
  try{
    if(latest)localStorage.setItem(pendingKey(),JSON.stringify({revision,id:latest.id,save:latest.save,sending:sending?.id,inFlight:sending}));
    else localStorage.removeItem(pendingKey());
  }catch{}
}
export function enterCloud(result,key){
  nick=result.nick;revision=result.revision;blocked=false;
  confirmed=JSON.stringify(result.save);lastSuccess=Date.now();
  let pending=null;
  try{pending=JSON.parse(localStorage.getItem(pendingKey())||'null');}catch{}
  const acknowledged=pending&&pending.revision+1===revision&&result.lastSaveId&&result.lastSaveId===pending.sending;
  if(pending&&(pending.revision===revision||(acknowledged&&pending.id!==result.lastSaveId))){
    queued={id:pending.id||crypto.randomUUID(),save:pending.save};
    if(pending.revision===revision&&pending.inFlight&&pending.inFlight.id===pending.sending){
      sending=pending.inFlight;
      if(sending.id===queued.id)queued=null;
    }
    const restored=queued||sending;
    if(restored.save===null)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(restored.save));
    flush();
  }else{
    // Keep a recoverable local snapshot before replacing a divergent save.
    const before=localStorage.getItem(key);
    if(before&&before!==confirmed&&(result.save||revision>0)){
      try{localStorage.setItem(key+':anterior',before);}
      catch{message('Sem espaço para a cópia extra neste aparelho.');}
    }
    if(result.save)localStorage.setItem(key,JSON.stringify(result.save));
    else if(revision>0)localStorage.removeItem(key);
    if(pending){
      // Não descarte silenciosamente alterações de outro dispositivo ou de uma sessão antiga.
      if(pending.id!==result.lastSaveId){
        try{localStorage.setItem(pendingKey()+':conflict',JSON.stringify(pending));message('Progresso mais recente carregado da nuvem. Cópia local anterior preservada.');}catch{return;}
      }
      localStorage.removeItem(pendingKey());
    }
  }
  localStorage.setItem('fazenda-last-nick',nick);
}
export function queueSave(data,immediate=false){
  if(!hosted||!nick)return;
  // Snapshot independente do estado mutável, inclusive durante falhas de conexão.
  const serialized=JSON.stringify(data);
  if(serialized===(sending?JSON.stringify(sending.save):confirmed)){
    if(queued){queued=null;urgent=false;journal();}
    if(immediate&&sending&&!flight&&!blocked)void flush();
    return;
  }
  queued=makeEntry(data);journal();
  if(blocked)return;
  if(immediate){
    urgent=true;
    if(!flight){clearTimeout(retry);retry=0;void flush();}
    return;
  }
  if(!retry&&!flight){
    const delay=Math.max(0,lastSuccess+(isMira()?60000:SAVE_INTERVAL)-Date.now());
    if(delay)retry=setTimeout(flush,delay);else void flush();
  }
}
export async function flush(){
  if(flight)return flight;
  clearTimeout(retry);retry=0;
  if((!queued&&!sending)||blocked||!nick)return !blocked;
  if(!sending){sending=queued;queued=null;urgent=false;}
  journal();
  flight=(async()=>{
    const r=await api('save',{nick,profile:isMira()?'mira':archiveProfile?'archive':'main',revision,opId:sending.id,save:sending.save});
    if(r.ok){
      revision=r.revision;lastSuccess=Date.now();confirmed=JSON.stringify(sending.save);sending=null;failures=0;journal();message('');
    }else{
      // Versões anteriores do servidor retornavam 409 para colisões temporárias do Blob.
      const transient=r.status===409&&r.error==='A conta mudou em outro aparelho. Tente de novo.';
      blocked=(r.status===409&&!transient)||[400,401,403,413,415].includes(r.status);
      const detail=r.code||r.status||'NETWORK';
      message(blocked?(r.error+' Progresso local preservado.'):('Salvo neste aparelho. Sincronização pendente ('+detail+').'));
      console.warn('Sincronização do jogo:',detail);
      if(!blocked)retry=setTimeout(flush,Math.min(60000,3000*2**Math.min(++failures,5))+Math.random()*750);
    }
    return r.ok;
  })();
  const ok=await flight;flight=null;
  if(ok&&queued){
    if(urgent){urgent=false;retry=setTimeout(flush,0);}
    else retry=setTimeout(flush,isMira()?60000:SAVE_INTERVAL);
  }
  return ok;
}
export async function settle(){
  if(blocked)return false;
  for(let i=0;i<3;i++){
    if(flight){if(!await flight)return false;}
    if(!queued&&!sending&&!flight)return !blocked;
    if(!await flush())return false;
  }
  return !sending&&!queued&&!blocked;
}
addEventListener('online',()=>{if(!blocked)void settle();});
