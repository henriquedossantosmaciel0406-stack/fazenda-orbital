// Nunca gravar dados de jogadores nem autenticar a partir de uma réplica
// desatualizada durante a suspensão. Só o teste completo libera as contas.
const storage=require('./vega.cjs');
const {redis,fail,hash}=require('./store.cjs');
const build=require('./storage-state.json');
const paused=()=>Object.assign(fail(503,'Contas temporariamente indisponíveis. O visitante usa uma fazenda separada neste aparelho.'),{code:'CLOUD_PAUSED'});
const suspended=err=>err?.constructor?.name==='BlobStoreSuspendedError';

function gate({verified,version,check,command,now=Date.now}){
  let ready=verified,waitUntil=0,pending;
  const key='orbital:storage-check:'+hash(version);
  async function probe(){
    // Uma única instância faz o teste de recuperação por vez, mesmo com
    // várias rotas de API. O Redis só recebe o estado do teste.
    const result=await command('GET',key);
    if(result==='ready')return true;
    if(result||!await command('SET',key,'testing','NX','EX',180))return false;
    try{
      await check();
      await command('SET',key,'ready','EX',60*60*24*90);
      return true;
    }catch(e){
      if(suspended(e))await command('SET',key,'paused','EX',1800);
      else console.error('Falha no teste de recuperação das contas',e.name);
      return false;
    }
  }
  return async function requireReady(){
    if(ready)return;
    if(now()<waitUntil)throw paused();
    pending??=probe().catch(()=>false).then(ok=>{
      ready=ok;if(!ok)waitUntil=now()+30000;
      pending=null;
    });
    await pending;
    if(!ready)throw paused();
  };
}
const version=process.env.VERCEL_URL||process.env.VERCEL_DEPLOYMENT_ID||'';
const requireReady=gate({
  verified:process.env.VERCEL_ENV!=='production'||!!version&&build.version===version&&build.verified===true,
  version:version||require('node:crypto').randomUUID(),check:storage.verifyStorage,command:redis
});
module.exports={requireReady,gate,suspended,paused};
