const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
for(const file of ['js/landmarks.js','js/harbor.js','js/landscape-paint.js','js/freires.js','js/sky-art.js','js/scenery.js','js/mischief.js','js/player.js','js/observatory-art.js','js/atlas.js','js/districts.js','js/observatory.js','js/botany.js','js/config.js','js/woodland.js','js/world.js','js/garden-sprites.js','js/pixel-sprites.js',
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


if(process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='restaurar-original'){
  void (async()=>{
    const {list}=await import('@vercel/blob');
    const {redis,hash}=require('./server/store.cjs');
    const ids=new Set(),archived=new Set(),legacy=new Set();
    for(const [prefix,found] of [['orbital/v1/players/',ids],['vega/v1/players/',archived]]){
      let cursor;
      do{
        const data=await list({prefix,cursor,limit:1000});
        for(const {pathname} of data.blobs)found.add(pathname.slice(prefix.length,-5));
        cursor=data.cursor;
      }while(cursor);
    }
    let cursor='0';
    for(let i=0;i<50;i++){
      const [next,keys]=await redis('SCAN',cursor,'MATCH','orbital:v1:account:*','COUNT',500);
      for(const k of keys)legacy.add(hash(k.slice('orbital:v1:account:'.length)));
      cursor=String(next);if(cursor==='0')break;
    }
    console.log('Inventário',ids.size,archived.size,legacy.size,[...legacy].filter(k=>!ids.has(k)).length,'ADM',ids.has(hash('rick')),archived.has(hash('rick')),legacy.has(hash('rick')));
  })().catch(e=>console.warn('Inventário indisponível',e.name,e.status));
}
