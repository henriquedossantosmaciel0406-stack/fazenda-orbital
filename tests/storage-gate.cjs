const test=require('node:test');
const assert=require('node:assert/strict');
const {gate}=require('../server/storage-gate.cjs');
class BlobStoreSuspendedError extends Error {}
function memory(){
  const entries=new Map();
  return async(op,key,value,option)=>{
    if(op==='GET')return entries.get(key);
    if(option==='NX'&&entries.has(key))return null;
    entries.set(key,value);return 'OK';
  };
}
const paused=e=>e.status===503&&e.code==='CLOUD_PAUSED';
test('Bloqueia mesmo se Redis falhar. Só a verificação completa reabre as contas',async()=>{
  let count=0,t=0;
  const options={verified:false,version:'release',now:()=>t,command:memory(),check:async()=>{count++;throw new BlobStoreSuspendedError();}};
  const locked=gate(options);
  await Promise.all(Array.from({length:8},()=>assert.rejects(locked(),paused)));
  assert.equal(count,1);
  await assert.rejects(gate(options)(),paused);
  await assert.rejects(gate({...options,command:async()=>{throw Error('offline')}})(),paused);
  assert.equal(count,1);
  const recovered={...options,command:memory(),check:async()=>{count++}};
  const first=gate(recovered);
  await Promise.all([first(),first()]);
  await gate(recovered)();
  assert.equal(count,2);
  await gate({...recovered,version:'new'})();
  assert.equal(count,3);
  await gate({...recovered,verified:true,command:async()=>{throw Error('offline')}})();
  assert.equal(count,3);
});
test('Na suspensão, nenhuma rota de conta nem entrada de sala lê o perfil',async t=>{
  const control=require('../server/storage-gate.cjs');
  const api=require('../server/accounts.cjs');
  t.mock.method(control,'requireReady',async()=>{throw control.paused()});
  for(const route of ['session','login','save','register','recover','logout','admin','prank-ticket','prank-check']){
    let status,header,payload;
    await api({headers:{'content-type':'application/json'},body:{},method:route==='session'?'GET':'POST'},{
      setHeader(name,value){if(name==='X-Orbital-Cloud')header=value;},
      writeHead(n){status=n;return this;},end(body){payload=JSON.parse(body);}
    },route);
    assert.equal(status,503);assert.equal(header,'paused');assert.equal(payload.code,'CLOUD_PAUSED');
  }
  await assert.rejects(api.current({headers:{}}),paused);
});

test('Agrupa automáticos, preserva a fila local e evita reenvio do mesmo save',async t=>{
  const saved=new Map(),sent=[];
  const stubs={
    localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},
    document:{querySelector:()=>({content:'/api/room'}),getElementById:()=>null},
    addEventListener:()=>{},
    fetch:async(url,opts)=>{
      const data=JSON.parse(opts.body);
      sent.push(data);
      return Response.json({ok:true,revision:data.revision+1});
    }
  };
  for(const [key,value] of Object.entries(stubs)){
    const before=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>{if(before)Object.defineProperty(globalThis,key,before);else delete globalThis[key];});
  }
  const {enterCloud,queueSave,settle}=await import('../js/cloud.js');
  enterCloud({nick:'Teste',revision:3,save:{money:1}},'local');
  queueSave({money:2});queueSave({money:3});
  assert.equal(sent.length,0);
  assert.equal(JSON.parse(saved.get('orbital-pendente:teste')).save.money,3);
  queueSave({money:4},true);queueSave({money:4},true);
  assert.equal(await settle(),true);
  queueSave({money:4},true);
  assert.equal(sent.length,1);
  assert.equal(sent[0].save.money,4);
  assert.equal(sent[0].revision,3);
  assert(!saved.has('orbital-pendente:teste'));
});
