const endpoint='https://fazenda-orbital.arcane-vale-72ea.workers.dev';
const {randomUUID}=require('node:crypto');
async function call(data,url='/_data',headers={}){
  if(!process.env.ORBITAL_CF_KEY)throw Error('Chave de migração ausente');
  const r=await fetch(endpoint+url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{authorization:'Bearer '+process.env.ORBITAL_CF_KEY,...headers},
    body:Buffer.isBuffer(data)?data:JSON.stringify(data)});
  if(!r.ok)throw Error('Cloudflare HTTP '+r.status);
  return r.json();
}
async function write(a,key,previous){
  const stamp=randomUUID();
  const ok=await call({op:'write',id:key,record:JSON.stringify({...a,stamp}),stamp,expected:a.stamp||'',previous:previous?JSON.stringify(previous):undefined});
  if(!ok)throw Object.assign(Error('Progresso alterado. Tente novamente.'),{status:503,retryable:true});
  a.stamp=stamp;
}
module.exports={call,write};
