// O armazenamento de Vega é independente do Redis do servidor Orbital.
const {hash,fail}=require('./store.cjs');
const {randomUUID}=require('node:crypto');
const etag=Symbol('etag');
const options={access:'private',addRandomSuffix:false,cacheControlMaxAge:60};
const objectKey=(prefix,nick)=>prefix+'/v1/players/'+hash(nick.toLowerCase())+'.json';
const collision=()=>Object.assign(fail(503,'Armazenamento ocupado. O progresso será sincronizado novamente.'),{retryable:true});

// A cópia condicional é usada somente se a leitura normal não permitir gravar.
// Um caminho inédito não possui uma versão anterior no CDN. O ifMatch da cópia
// vincula o conteúdo lido ao ETag do arquivo ORIGINAL, preservando o CAS.
async function freshObject(path){
  const {head,copy,del,BlobNotFoundError,BlobPreconditionFailedError}=await import('@vercel/blob');
  let meta;
  try{meta=await head(path);}catch(e){if(e instanceof BlobNotFoundError)return null;throw e;}
  if(!meta?.etag)throw fail(503,'Não foi possível conferir a versão do progresso.');
  const temporary='orbital/internal/read/'+randomUUID()+'.json';
  let copied=false;
  try{
    await copy(path,temporary,{...options,allowOverwrite:true,ifMatch:meta.etag,cacheControlMaxAge:60});copied=true;
    const value=await fetchObject(temporary);
    if(!value)throw fail(503,'Não foi possível ler a versão atual do progresso.');
    value[etag]=meta.etag;
    return value;
  }catch(e){if(e instanceof BlobPreconditionFailedError)throw collision();throw e;}
  finally{if(copied)try{await del(temporary);}catch(e){console.warn('orbital-temporary-cleanup-failed',e.name);}}
}
async function fetchObject(path,fresh=false){
  if(fresh)return freshObject(path);
  const {get,BlobNotFoundError}=await import('@vercel/blob');
  let result;
  try{result=await get(path,{access:'private',useCache:false});}
  catch(error){if(error instanceof BlobNotFoundError)return null;throw error;}
  if(!result)return null;
  if(result.statusCode!==200||!result.stream)throw fail(503,'O servidor não conseguiu ler o progresso.');
  const value=await new Response(result.stream).json();
  value[etag]=result.blob?.etag||result.headers?.get?.('etag');
  if(!value[etag])throw fail(503,'Não foi possível conferir a versão do progresso.');
  return value;
}
async function putObject(path,value){
  const {put,BlobPreconditionFailedError}=await import('@vercel/blob');
  const expected=value[etag];
  try{
    const result=await put(path,JSON.stringify(value),{...options,contentType:'application/json',
      allowOverwrite:!!expected,...(expected?{ifMatch:expected}:{})});
    value[etag]=result.etag;
  }catch(error){
    if(error instanceof BlobPreconditionFailedError||/already exists/i.test(error.message)){console.warn('orbital-storage-write-conflict',expected?'update':'create');throw collision();}
    throw error;
  }
}
function accountsAt(prefix){
  return {
    read:(nick,fresh=false)=>fetchObject(objectKey(prefix,nick),fresh),
    async write(account){
      account.stamp=randomUUID();
      await putObject(objectKey(prefix,account.nick),account);
    }
  };
}
async function limit(address){
  const path='vega/v1/rate/'+hash(address)+'.json';
  for(let i=0;i<4;i++){
    const record=await fetchObject(path,i>0)||{until:0,count:0};
    if(Date.now()>=record.until){record.count=0;record.until=Date.now()+600000;}
    if(++record.count>60)throw fail(429,'Muitas tentativas. Aguarde alguns minutos.');
    try{await putObject(path,record);return;}
    catch(e){if(!e.retryable)throw e;}
  }
  throw fail(429,'Muitas tentativas simultâneas. Tente em instantes.');
}
module.exports={archive:accountsAt('vega'),primary:accountsAt('orbital'),limit};

async function verifyStorage(){
  const {del}=await import('@vercel/blob');
  const path='vega/checks/'+randomUUID()+'.json', sample={version:1,padding:'orbital-test'.repeat(4096)};
  await putObject(path,sample);
  try{
    const saved=await fetchObject(path,true);
    if(saved?.version!==1)throw Error('Falha na leitura de Vega.');
    for(let version=2;version<=4;version++){
      let record=await fetchObject(path);
      if(record?.version!==version-1)record=await fetchObject(path,true);
      if(record?.version!==version-1)throw Error('Versão incorreta antes da gravação.');
      record.version=version;
      try{await putObject(path,record);}
      catch(error){if(!error.retryable)throw error;record=await fetchObject(path,true);if(record?.version!==version-1)throw Error('Versão incorreta após conflito.');record.version=version;await putObject(path,record);}
      if((await fetchObject(path,true))?.version!==version)throw Error('Falha na confirmação da gravação.');
    }
    try{await putObject(path,sample);}
    catch(error){if(error.retryable){console.info('Salvamento: três revisões consecutivas confirmadas; versão antiga rejeitada.');return;}throw error;}
    throw Error('Vega aceitou uma gravação desatualizada.');
  }finally{await del(path);}
}
module.exports.verifyStorage=verifyStorage;
