import {serviceRequest} from './service-pool.js';
import {motionLinks} from './motion-link.js';
// O transporte HTTP usa a mesma origem do jogo. Uma queda curta repete o mesmo
// lote com o mesmo número, inclusive quando o servidor já confirmou um presente.
export async function connectHttpRoom(op,code,handlers,resume=null){
  async function request(data,closing=false){
    const response=await serviceRequest('room',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,...data}),keepalive:closing},{replay:data.op==='poll'||closing,timeout:4500});
    const body=await response.json();
    if(!response.ok||!body.ok)throw Object.assign(new Error(body.error||'Falha no servidor de salas.'),{status:response.status});
    return body;
  }
  const opts={compact:true,rtc:typeof RTCPeerConnection==='function'};
  let admission;
  if(resume?.id&&resume?.token){
    try{admission=await request({op:'resume',id:resume.id,token:resume.token,role:op,...opts});}
    catch(e){if(e.status!==410)throw e;}
  }
  if(!admission)admission=await request({op,...opts});
  const {id,token,size,readOnlyPoll}=admission;
  let active=true,timer,seq=admission.seq||1,after=admission.after||0,pending=null,failures=0,alone=size===1;
  const queue=[];
  const known={};
  let lastPoll=-Infinity,movingUntil=0,wakePending=false;
  let membership='';
  let inFlight=false, due=Infinity, retrying=false;
  const motion=motionLinks(id,(to,description)=>enqueue({to,msg:{t:'ice',description}}),handlers.onMsg,wakePoll);
  function wakePoll(){
    if(!active||retrying)return;
    if(inFlight)wakePending=true;
    else schedule(0);
  }
  function schedule(ms){
    ms=Math.max(ms,115-(performance.now()-lastPoll));
    const deadline=performance.now()+ms;
    if(!active || inFlight || deadline>=due)return;
    clearTimeout(timer);due=deadline;timer=setTimeout(poll,ms);
  }
  function enqueue(packet){
    if(!active)return;
    const m=packet.msg;
    if(!packet.to&&!packet.except && (m.t==='pos'||m.t==='sync')){
      if(alone)return;
      if(motion.send(m))return;
    }
    if(m.t!=='rehello'&&!m.resync&&motion.sendRoom(packet))return;
    if(['pos','sync','farm'].includes(m.t)){
      const i=queue.findIndex(p=>p.to===packet.to&&p.except===packet.except&&p.msg.t===m.t&&p.msg.id===m.id);
      if(i!==-1)queue.splice(i,1);
    }
    queue.push(packet);
    if(!retrying){
      // Agrupa quadros no relay. O primeiro movimento após repouso sai imediatamente.
      if(m.t==='pos')schedule(Math.max(0,lastPoll+180-performance.now()));
      else if(m.t!=='sync')schedule(12);
    }
  }
  function stop(){
    if(!active)return;
    active=false;motion.close();clearTimeout(timer);removeEventListener('pagehide',stop);
  }
  function close(){
    if(!active)return;stop();request({op:'leave',id,token},true).catch(()=>{});
  }
  async function poll(){
    if(!active||inFlight)return;
    due=Infinity;inFlight=true;lastPoll=performance.now();let delay;
    try{
      if(!pending){
        let n=0;pending=[];
        while(queue.length&&pending.length<48){const p=queue[0],len=JSON.stringify(p).length;if(n+len>160000&&pending.length)break;n+=len;pending.push(queue.shift());}
      }
      const idle=!!readOnlyPoll && pending.length===0;
      const notifyPeers=pending.some(p=>!['pos','sync'].includes(p.msg.t));
      const reply=await request({op:'poll',id,token,seq,after,known,idle,packets:pending});
      if(!active)return;
      if(!idle)seq++;
      pending=null;failures=0;retrying=false;alone=reply.size===1;
      const peers=reply.peers||[];
      motion.members(peers);
      handlers.onRaid?.(reply.raidLeft||0);
      const nextMembership=peers.map(p=>p.id).sort().join(',');
      if(op==='host'&&membership&&membership!==nextMembership)motion.wake();
      membership=nextMembership;
      if(notifyPeers)motion.wake();
      for(const event of reply.events){
        if(!active)break;
        if(event.msg?.t==='pos')movingUntil=performance.now()+450;
        after=event.cursor;if(event.ice){void motion.accept(event.from,event.ice);}else if(event.admin)handlers.onAdmin(event.admin);else if(event.gone){delete known[event.from];handlers.onGone(event.from);}else if(event.msg?.t==='bye'){delete known[event.msg.id];handlers.onMsg(event.from,event.msg);}else handlers.onMsg(event.from,event.msg);
      }
      for(const pose of reply.poses||[]){
        known[pose.id]=pose.version;
        movingUntil=performance.now()+450;
        handlers.onMsg(pose.from,pose.msg);
      }
      const urgent=queue.some(p=>p.msg.t!=='sync'&&p.msg.t!=='pos');
      let idleDelay=performance.now()<movingUntil?180:700;
      if(alone)idleDelay=4500;
      else if(reply.raidLeft>0)idleDelay=850;
      else if(motion.roomReady())idleDelay=op==='host'?4000:16000;
      delay=reply.events.length>=64||urgent?12:idleDelay;
      if(!alone&&queue.some(p=>p.msg.t==='pos'))delay=Math.min(delay,Math.max(0,lastPoll+180-performance.now()));
    }catch(e){
      if(!active)return;
      if(motion.roomReady()&&e.status===410){handlers.onRaid?.(0);close();handlers.onGone();return;}
      if(motion.roomReady()&&(!e.status||e.status===429||e.status>=500)){
        // O grupo já admitido continua pelo canal direto durante a queda.
        // O mesmo lote pendente pode ser confirmado pelo relay quando ele voltar.
        retrying=true;delay=10000;return;
      }
      if((e.status>=400&&e.status<500&&e.status!==429)||++failures>=15){
        close();handlers.onGone();return;
      }
      retrying=true;delay=Math.min(4000,250*2**failures)+Math.random()*350;
    }finally{inFlight=false;if(active)schedule(wakePending&&!retrying?0:(delay??235));wakePending=false;}
  }
  addEventListener('pagehide',stop);schedule(10);
  async function raid(op,peer,plant,crop){
    await request({op,id,token,peer,plant,crop});motion.wake(peer);wakePoll();
  }
  return {id,raid,close,suspend:stop,resumed:!!admission.resumed,resumeInfo:()=>({id,token}),admin:async action=>{const result=await request({op:'admin',id,token,...action});motion.wake(action.player);wakePoll();return result;},directPoses:true,sendHost:msg=>enqueue({msg}),sendTo:(to,msg)=>enqueue({to,msg}),broadcast:(msg,except)=>enqueue({except,msg})};
}
