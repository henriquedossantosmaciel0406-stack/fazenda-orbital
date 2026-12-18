// A single random synthetic account on the preview deployment, no customer keys.
const assert=require('node:assert/strict');
const {randomUUID,randomBytes}=require('node:crypto');
const {redis,hash}=require('../server/store.cjs');
const api=require('../server/accounts.cjs');
const nick='qa'+randomBytes(7).toString('hex'),key='orbital:mira:v1:'+hash('~'+nick);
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
  const user={nick,pass:randomUUID(),profile:'mira',remember:true};
  const {recovery}=await call('register',user);
  try{
    await redis('EXPIRE',key,300);
    const save={nick:'~'+nick,profile:'mira',revision:0,opId:randomUUID(),save:{level:9,plots:[],adoptedPets:['panda']}};
    await call('save',save);await call('save',save);
    await call('save',{...save,opId:randomUUID()},409);
    assert.equal((await call('session')).revision,1);
    await call('logout',{});
    assert.equal((await call('login',user)).save.level,9);
    const newer={...user,pass:randomUUID(),code:recovery};
    await call('recover',newer);
    await call('login',user,401);
    assert.equal((await call('login',newer)).save.adoptedPets[0],'panda');
    console.log('Mira: cadastro, sessão, versões, recuperação e novo login OK');
  }finally{await redis('DEL',key);}
}
if(process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='orbita-colheita')verify().catch(e=>{console.error('Teste de perfil:',e.message);process.exitCode=1;});
