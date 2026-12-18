// O inventário do arquivo antigo nunca é entregue ao navegador.
const {fail,hash}=require('./store.cjs');
const build=require('./storage-state.json');
const paused=()=>Object.assign(fail(503,'A Vercel bloqueou a leitura da versão mais recente desta conta. Seu progresso foi preservado. Tente entrar novamente mais tarde.'),{code:'CLOUD_PAUSED'});
const pathFor=(archive,nick)=>(archive?'vega':'orbital')+'/v1/players/'+hash(nick.toLowerCase())+'.json';

async function inventory(){
  const {list}=await import('@vercel/blob');
  const paths=[];
  for(const prefix of ['orbital/v1/players/','vega/v1/players/']){
    let cursor;
    do{
      const page=await list({prefix,cursor,limit:1000});
      if(!Array.isArray(page.blobs)||(page.hasMore&&!page.cursor))throw paused();
      for(const item of page.blobs)paths.push(item.pathname);
      cursor=page.cursor;
    }while(cursor);
  }
  // A troca acidental por um store vazio não pode liberar credenciais antigas.
  if(!paths.some(k=>k.startsWith('orbital/'))||!paths.some(k=>k.startsWith('vega/')))throw paused();
  return paths;
}

async function readObject(path){
  const {get,head}=await import('@vercel/blob');
  const response=await get(path,{access:'private',useCache:false});
  if(!response?.stream||response.statusCode!==200)throw paused();
  const tag=response.blob?.etag||response.headers?.get?.('etag');
  const record=await new Response(response.stream).json();
  const current=await head(path);
  if(!tag||tag!==current?.etag)throw paused();
  return record;
}
const version=process.env.VERCEL_URL||process.env.VERCEL_DEPLOYMENT_ID;
let index=version&&version===build.version&&Array.isArray(build.paths)?new Set(build.paths):null;
let flight;
async function contains(path){
  if(!index){
    flight??=inventory().then(paths=>new Set(paths)).finally(()=>{flight=null;});
    index=await flight;
  }
  return index.has(path);
}
module.exports={paused,inventory,pathFor,contains,readObject};
