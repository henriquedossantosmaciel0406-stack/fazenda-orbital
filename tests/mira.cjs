const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
process.env.VERCEL='1';
const store=require('../server/store.cjs'),gate=require('../server/storage-gate.cjs');
const api=require('../server/accounts.cjs');
test('Mira: cadastro, sessão, revisão, recuperação e isolamento durante suspensão',async t=>{
  const db=new Map();
  t.mock.method(store,'read',async nick=>structuredClone(db.get(nick)));
  t.mock.method(store,'write',async a=>{assert.match(a.nick,/^~/);db.set(a.nick,structuredClone(a));});
  t.mock.method(store,'limit',async()=>{});
  t.mock.method(gate,'requireReady',async()=>{throw gate.paused()});
  let cookie='';
  async function request(route,body,status){
    let response;
    await api({headers:{'content-type':'application/json',cookie},method:body?'POST':'GET',body},{
      setHeader(k,v){if(k==='Set-Cookie')cookie=v.filter(s=>!s.includes('Max-Age=0')).map(s=>s.split(';')[0]).join('; ');},
      writeHead(n){response={status:n};return this;},end(s){response.data=JSON.parse(s);}
    },route);
    assert.equal(response.status,status,route+' '+(response.data.error||''));
    return response.data;
  }
  const user={nick:'Teste',profile:'mira',pass:randomUUID(),remember:true};
  await request('register',{...user,nick:'Rick'},409);
  const {recovery}=await request('register',user,200);
  assert.equal((await request('session',null,200)).nick,'~Teste');
  await request('register',user,409);
  const change={nick:'~Teste',profile:'mira',revision:0,opId:randomUUID(),save:{plots:[],level:7,adoptedPets:['dragon','moth']}};
  await request('save',change,200);
  await request('save',change,200);
  await request('save',{...change,opId:randomUUID()},409);
  await request('save',{...change,profile:'main'},409);
  await request('admin',{event:'rain'},403);
  await request('logout',{},200);
  await request('session',null,503);
  await request('login',{...user,profile:'main'},503);
  await request('login',{...user,pass:'errada'},401);
  const restored=await request('login',user,200);
  assert.equal(restored.revision,1);assert.deepEqual(restored.save.adoptedPets,['moth']);
  const updated={...user,pass:randomUUID(),code:recovery};
  await request('recover',updated,200);await request('login',user,401);
  assert.equal((await request('login',updated,200)).save.level,7);
});