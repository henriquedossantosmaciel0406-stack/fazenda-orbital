// A single random synthetic account on the preview deployment, no customer keys.
const assert=require('node:assert/strict');
const {randomUUID,randomBytes}=require('node:crypto');
const {redis}=require('../server/store.cjs');
const api=require('../server/accounts.cjs');
const nick='qa'+randomBytes(7).toString('hex'),key=require('../server/vega.cjs').keyFor(false,nick);
let cookie='';
async function call(route,body,expected=200){
  let status,data;
  await api({body,headers:{cookie,'content-type':'application/json','x-vercel-forwarded-for':'preview-'+nick},method:body?'POST':'GET'},{
    setHeader(k,v){if(k==='Set-Cookie')cookie=v.filter(s=>!s.includes('Max-Age=0')).map(s=>s.split(';')[0]).join('; ');},
    writeHead(n){status=n;return this;},end(s){data=JSON.parse(s);}
  },route);
  if(status!==expected)throw Error(route+' '+status+' '+(data?.code||''));
  return data;
}
async function verify(){
  if(process.env.VERCEL_ENV!=='preview')throw Error('Apenas em prévia.');
  // Valida apenas a estrutura das fontes acessíveis. Nenhum login real.
  const {primary}=require('../server/vega.cjs');
  const {contains,pathFor}=require('../server/storage-gate.cjs');
  const prefix='orbital:v1:account:',found=new Set();
  let cursor='0',valid=0,invalid=0;
  do{
    const [next,keys]=await redis('SCAN',cursor,'MATCH',prefix+'*','COUNT',500);
    for(const k of keys)found.add(k.slice(prefix.length));
    cursor=String(next);
  }while(cursor!=='0'&&found.size<500);
  for(const name of found){
    if(await contains(pathFor(false,name)))continue;
    try{if(await primary.read(name))valid++;else invalid++;}catch{invalid++;}
  }
  console.log('Perfis originais no Redis validados / pendentes:',valid,invalid);
  // Confere se o provedor já liberou a leitura. Não exibe nomes ou dados.
  const {paths}=require('../server/storage-state.json');
  const {readObject}=require('../server/storage-gate.cjs');
  let ready=0,blocked=0,other=0;
  for(const path of paths){
    try{
      await readObject(path);
      ready++;
    }catch(error){
      if(error.constructor.name==='BlobStoreSuspendedError'||error.status===403||/403|suspended|blocked|quota|limit exceeded/i.test(error.message))blocked++;
      else other++;
    }
  }
  console.log('Leitura de arquivos antigos. Disponíveis, suspensos, outros:',ready,blocked,other);
  process.env.ORBITAL_TEST_D1='1';
  const cf=require('../server/cf.cjs');
  const user={nick,pass:randomUUID(),profile:'main',remember:true};
  await call('session',undefined,401);
  const {recovery}=await call('register',user);
  try{
    console.log('Teste sintético D1 iniciado',key.slice(-64));
    const save={nick,profile:'main',revision:0,opId:randomUUID(),save:{level:9,plots:[],adoptedPets:['panda']}};
    await call('save',save);await call('save',save);
    await call('save',{...save,opId:randomUUID()},409);
    assert.equal((await call('session')).revision,1);
    await call('logout',{});
    assert.equal((await call('login',user)).save.level,9);
    const newer={...user,pass:randomUUID(),code:recovery};
    await call('recover',newer);
    await call('login',user,401);
    assert.equal((await call('login',newer)).save.adoptedPets[0],'panda');
    const next={...save,opId:randomUUID(),revision:1,save:{...save.save,level:10}};
    await call('save',next);
    await call('save',{...next,opId:randomUUID()},409);
    await call('logout',{});
    assert.equal((await call('login',newer)).save.level,10);
    assert.deepEqual(JSON.parse((await cf.call({op:'read',id:key})).previous),{revision:1,save:save.save});
    console.log('Cópia anterior preservada após conflito e nova sessão OK');
    console.log('Original: cadastro, sessão, versões, recuperação e novo login OK');
  }finally{delete process.env.ORBITAL_TEST_D1;}
}
if(process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='restaurar-original')verify().catch(e=>{console.error('Teste de perfil:',e.message);process.exitCode=1;});
