const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
for(const file of ['js/landmarks.js','js/harbor.js','js/landscape-paint.js','js/freires.js','js/sky-art.js','js/scenery.js','js/mischief.js','js/player.js','js/observatory-art.js','js/atlas.js','js/districts.js','js/observatory.js','js/botany.js','js/config.js','js/woodland.js','js/world.js','js/garden-sprites.js','js/pixel-sprites.js',
  'js/actors.js','js/companions.js','js/dragon.js','js/pet-studio.js',
  'js/prison-flight.js','js/orbital-prison.js','js/vortex-eye.js','js/main.js','js/net.js','js/ui.js','js/state.js','js/http-relay.js','js/relay.js','js/cloud.js','js/game.js','js/motion-link.js','js/event-showcase.js','js/events.js','js/audio.js','js/effects.js','js/event-signatures.js','js/farm-pranks.js']){
  const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:fs.readFileSync(path.join(__dirname,file),'utf8'),encoding:'utf8'});
  if(check.status!==0)throw Error('Falha de sintaxe: '+file+'\n'+(check.stderr||check.error));
}
for(const file of ['server/store.cjs','server/storage-gate.cjs','server/http-rooms.cjs','server/pranks.cjs','server/accounts.cjs','server/vega.cjs']){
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

if(['production','preview'].includes(process.env.VERCEL_ENV)){
  async function prepare(){
    const {inventory}=require('./server/storage-gate.cjs');
    const {redis}=require('./server/store.cjs');
    const version=process.env.VERCEL_URL||process.env.VERCEL_DEPLOYMENT_ID;
    if(!version||await redis('PING')!=='PONG')throw Error('Banco indisponível');
    const paths=await inventory();
    fs.writeFileSync(path.join(__dirname,'server/storage-state.json'),JSON.stringify({version,paths}));
    console.log('Servidor original conectado. Arquivos protegidos:',paths.length);
    if(process.env.VERCEL_ENV==='production'){
      const cf=require('./server/cf.cjs');
      if(!await cf.call({op:'reserve',ids:paths.map(p=>'orbital:v2:'+(p.startsWith('vega/')?'archive:':'account:')+p.split('/').pop().slice(0,-5))}))throw Error('Reserva');
      console.log('Conexão privada ao D1 verificada.');
      await require('./server/transfer.cjs')(paths,out);
    }
    if(process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='restaurar-original'){
      for(const file of ['tests/original-preview.cjs','tests/sala-preview.cjs']){
        const result=spawnSync(process.execPath,[file],{stdio:'inherit',timeout:60000});
        if(result.status!==0)throw Error('Falha em prévia');
      }
    }
  }
  prepare().catch(error=>{console.error('Publicação interrompida na verificação das contas.',error.name,error.status,String(error.message).match(/^(Chave de migração ausente|Cloudflare HTTP \d+|Reserva|Formato|Arquivo não confirmado|Divergência de registro|fetch failed)/)?.[0]);process.exitCode=1;});
}
