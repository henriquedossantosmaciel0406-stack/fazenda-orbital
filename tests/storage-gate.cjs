const test=require('node:test');
const assert=require('node:assert/strict');
const store=require('../server/store.cjs');
const gate=require('../server/storage-gate.cjs');
const {primary,archive,keyFor}=require('../server/vega.cjs');
const legacy={nick:'Teste',stamp:'old',revision:3,digest:'old',salt:'salt',sessions:[],save:{plots:[],level:4}};
test('Uma versão mais nova bloqueada impede usar senha ou save antigo',async t=>{
  t.mock.method(store,'read',async (nick,key)=>key?null:legacy);
  t.mock.method(gate,'contains',async()=>true);
  t.mock.method(gate,'readObject',async()=>{throw Error('403');});
  await assert.rejects(primary.read('Teste'),{status:503,code:'CLOUD_PAUSED'});
  await assert.rejects(archive.read('Teste'),{status:503,code:'CLOUD_PAUSED'});
  gate.readObject.mock.mockImplementation(async()=>({...legacy,digest:'new',revision:7}));
  const current=await primary.read('teste');
  assert.equal(current.digest,'new');assert.equal(current.revision,7);assert.equal(current.stamp,undefined);
});
test('A primeira gravação tem destino separado e mantém a origem intacta',async t=>{
  const db=new Map();
  t.mock.method(store,'read',async(nick,key)=>key?db.get(key):legacy);
  t.mock.method(store,'write',async(a,key)=>{assert.ok(key);db.set(key,a);});
  t.mock.method(gate,'contains',async()=>false);
  const profile=await primary.read('teste');
  assert.equal(profile.stamp,undefined);
  assert.equal(profile.revision,3);
  assert.equal(await archive.read('Teste'),null);
  assert.notEqual(keyFor(true,'Teste'),keyFor(false,'teste'));
  await primary.write({...profile,revision:4});
  assert.equal(legacy.stamp,'old');assert.equal(legacy.revision,3);
  gate.contains.mock.mockImplementation(async()=>{throw Error('sem índice');});
  assert.equal((await primary.read('TESTE')).revision,4);
  await assert.rejects(primary.read('Outra'),{code:'CLOUD_PAUSED'});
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
