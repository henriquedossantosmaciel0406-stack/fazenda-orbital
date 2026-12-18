// Executado em processo separado só na prévia. Nunca usa sessões ou contas reais.
const assert=require('node:assert/strict');
const {randomBytes,randomUUID}=require('node:crypto');
const accounts=require('../server/accounts.cjs');
const room=require('../server/http-rooms.cjs');
const code=randomBytes(3).toString('hex').toUpperCase();
accounts.current=async req=>({a:{nick:req.testNick}});
async function call(user,data,expected=200){
  let result,status;
  await room({method:'POST',headers:{'content-type':'application/json'},testNick:user.nick,body:{code,id:user.id,token:user.token,...data}},{
    writeHead(n){status=n;return this;},end(body){result=JSON.parse(body);}
  });
  if(status!==expected)throw Error(data.op+' '+status+' esperado '+expected);
  return result;
}
async function check(){
  const host={nick:'~Rick'},guest={nick:'~Teste'},users=[host,guest];
  Object.assign(host,await call(host,{op:'host'}));
  try{
    for(let i=2;i<7;i++)users.push({nick:'~Jogador'+i});
    for(const u of users.slice(1))Object.assign(u,await call(u,{op:'join'}));
    await call({nick:'~Outro'},{op:'join'},409);
    const start={op:'admin',command:'freires'};
    await call(guest,start,403);
    await call(host,start);
    const poll={op:'poll',idle:true,after:0,seq:1,packets:[]};
    assert.ok((await call(guest,poll)).raidLeft>0);
    const steal={op:'steal',plant:randomUUID(),crop:'lettuce',peer:host.id};
    await call(guest,steal);await call(guest,steal,409);
    assert.equal((await call(host,poll)).events.at(-1).admin.steal,guest.id);
    const confirm={...steal,op:'confirm',peer:guest.id};
    await call(host,confirm);await call(host,confirm,409);
    assert.equal((await call(guest,poll)).events.at(-1).admin.loot,'lettuce');
    await call(host,{op:'admin',command:'freires-stop'});
    await call(guest,steal,409);
    Object.assign(guest,await call(guest,{op:'resume',role:'join'}));
    assert.equal((await call(guest,poll)).raidLeft,0);
    console.log('Redis: 7 jogadores, permissão, roubo, repetição, fim e reconexão OK');
  }finally{await call(host,{op:'leave'});}
}
if(process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='orbita-colheita')check().catch(e=>{console.error('Teste de sala:',e.message);process.exitCode=1;});
