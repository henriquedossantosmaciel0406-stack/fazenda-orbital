const fs=require('node:fs'),path=require('node:path');
const {call}=require('./cf.cjs');
const {hash,redis}=require('./store.cjs');
const {keyFor}=require('./vega.cjs');
const gate=require('./storage-gate.cjs');
async function keys(pattern){
  const all=new Set();
  let cursor='0';
  do{
    const [next,items]=await redis('SCAN',cursor,'MATCH',pattern,'COUNT',500);
    cursor=String(next);for(const k of items)all.add(k);
  }while(cursor!=='0');
  return all;
}
async function transfer(paths,out){
  const ids=paths.map(p=>'orbital:v2:'+(p.startsWith('vega/')?'archive:':'account:')+p.split('/').pop().slice(0,-5));
  if(!await call({op:'reserve',ids}))throw Error('Reserva');
  let verified=0,blocked=0;
  const done=new Set();
  async function seed(id,row,previous){
    if(!row||keyFor(id.includes(':archive:'),row.nick)!==id||!Number.isSafeInteger(row.revision)||!Array.isArray(row.sessions)||!row.digest||!row.salt)throw Error('Formato');
    const ok=await call({op:'seed',id,record:JSON.stringify(row),stamp:row.stamp||'',previous});
    if(!ok)throw Error('Divergência de registro');
    done.add(id);verified++;
  }
  for(const kind of ['account','archive']){
    for(const id of await keys('orbital:v2:'+kind+':*')){
      const [raw,prev]=await redis('HMGET',id,'data','previousSave');
      if(raw)await seed(id,JSON.parse(raw),prev);
    }
  }
  for(const key of await keys('orbital:v1:account:*')){
    const nick=key.slice('orbital:v1:account:'.length),id=keyFor(false,nick);
    if(done.has(id)||ids.includes(id))continue;
    const row=JSON.parse(await redis('HGET',key,'data'));
    delete row.stamp;
    await seed(id,row);
  }
  for(const [i,p] of paths.entries()){
    if(done.has(ids[i]))continue;
    let row;
    try{row=await gate.readObject(p);}catch{blocked++;continue;}
    delete row.stamp;
    await seed(ids[i],row);
  }
  console.log('D1 verificados / bloqueados:',verified,blocked);
  const files=fs.readdirSync(out,{recursive:true}).filter(f=>fs.statSync(path.join(out,f)).isFile()&&!/\.(blend|py|fbx)$/.test(f));
  const total=files.length;
  async function upload(){
    while(files.length){
      const f=files.pop(),body=fs.readFileSync(path.join(out,f));
      const url='/_asset?file='+encodeURIComponent('/'+f.split(path.sep).join('/'));
      for(let attempt=0;attempt<3;attempt++){
        try{
          if(!await call(body,url,{'x-hash':hash(body)}))throw Error('Arquivo não confirmado');
          break;
        }catch(e){if(attempt===2)throw e;await new Promise(resolve=>setTimeout(resolve,2000));}
      }
    }
  }
  await Promise.all(Array.from({length:8},upload));
  console.log('Arquivos Cloudflare confirmados:',total);
}
module.exports=transfer;