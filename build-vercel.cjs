const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
for(const file of ['js/sky-art.js','js/scenery.js','js/mischief.js','js/player.js','js/observatory-art.js','js/atlas.js','js/districts.js','js/observatory.js','js/botany.js','js/config.js','js/woodland.js','js/world.js','js/garden-sprites.js','js/pixel-sprites.js',
  'js/actors.js','js/companions.js','js/dragon.js','js/pet-studio.js',
  'js/prison-flight.js','js/orbital-prison.js','js/vortex-eye.js','js/main.js','js/net.js','js/ui.js','js/state.js','js/http-relay.js','js/relay.js','js/cloud.js','js/game.js','js/motion-link.js','js/event-showcase.js','js/events.js','js/audio.js','js/effects.js','js/event-signatures.js','js/farm-pranks.js']){
  const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:fs.readFileSync(path.join(__dirname,file),'utf8'),encoding:'utf8'});
  if(check.status!==0)throw Error('Falha de sintaxe: '+file+'\n'+(check.stderr||check.error));
}
for(const file of ['server/storage-gate.cjs','server/http-rooms.cjs','server/pranks.cjs','server/accounts.cjs','server/vega.cjs']){
  const check=spawnSync(process.execPath,['--check',path.join(__dirname,file)],{encoding:'utf8'});
  if(check.status!==0)throw Error('Falha de sintaxe: '+file+'\n'+(check.stderr||check.error));
}
console.info('Missão orbital, eventos cinematográficos, dragão e reconexão: sintaxe verificada.');
if(process.env.VERCEL_ENV==='production'&&(!(process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL)||!(process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN))){
  throw new Error('Conecte o Upstash Redis ao ambiente Production antes de publicar o jogo.');
}
const out=path.join(__dirname,'dist');
fs.mkdirSync(out,{recursive:true});
for(const name of ['js','assets','style.css']){
  const target=path.join(out,name);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.cpSync(path.join(__dirname,name),target,{recursive:true});
}
const page=fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
  .replace('<head>','<head><meta name="orbital-relay" content="/api/room">');
fs.writeFileSync(path.join(out,'index.html'),page);

if(process.env.VERCEL_ENV==='production'){
  const {verifyStorage}=require('./server/vega.cjs');
  const {suspended}=require('./server/storage-gate.cjs');
  const version=process.env.VERCEL_URL||process.env.VERCEL_DEPLOYMENT_ID;
  function mark(verified){
    if(!version)throw Error('Identificação da publicação ausente.');
    fs.writeFileSync(path.join(__dirname,'server/storage-state.json'),JSON.stringify({version,verified}));
  }
  // Registre somente categorias conhecidas, sem URLs, credenciais ou dados de contas.
  async function checkAccounts(){
    for(let attempt=1;attempt<=3;attempt++){
      try{
        await verifyStorage();
        mark(true);
        console.log('Contas: leitura, gravação e controle de versão verificados.');
        return;
      }catch(error){
        if(suspended(error)&&process.env.BLOB_READ_WRITE_TOKEN){
          mark(false);
          console.warn('Blob suspenso. Somente visitantes até a verificação completa das contas.');
          return;
        }
        const kind=error.constructor?.name;
        const reason=String(error.message);
        const category=!process.env.BLOB_READ_WRITE_TOKEN?'missing-token':
          /quota|limit exceeded|suspended|store is blocked|payment|usage cap/i.test(reason)?'quota-or-blocked':
          /forbidden|access denied|unauthorized|invalid token/i.test(reason)?'access':
          /private|public/i.test(reason)?'visibility':
          /network|timeout|fetch failed|internal server error|temporarily|ECONN/i.test(reason)?'network':
          /versão|vega|gravação|progresso/i.test(reason)?'consistency':'unknown';
        console.error('Verificação do armazenamento',attempt,category,/^[A-Za-z]+Error$/.test(kind)?kind:'Error');
        if(attempt===3||['access','quota-or-blocked','missing-token','visibility'].includes(category)||/aceitou uma gravação desatualizada/.test(reason)){
          process.exitCode=1;return;
        }
        await new Promise(resolve=>setTimeout(resolve,attempt*2400));
      }
    }
  }
  void checkAccounts();
}

if(process.env.VERCEL_ENV==='preview'){
  const {redis}=require('./server/store.cjs');
  void (async()=>{
    try{ console.info('Diagnóstico de salas:',await redis('PING')==='PONG'?'ok':'sem resposta'); }
    catch(e){console.warn('Diagnóstico de salas:',e.status?e.message:e.name);}
    try{
      const {head,BlobNotFoundError}=await import('@vercel/blob');
      await (await import('@vercel/blob')).get('vega/checks/availability.json',{access:'private',useCache:false}).catch(e=>{if(!(e instanceof BlobNotFoundError))throw e;});
      console.info('Leitura do arquivo de contas disponível.');
    await require('./server/vega.cjs').verifyStorage();
      console.info('Gravação do arquivo disponível.');
    }catch(e){console.warn('Diagnóstico do arquivo de contas:',e.constructor.name);}
  })();
}
