const {createHmac,randomUUID,timingSafeEqual}=require('node:crypto');
const {fail}=require('./store.cjs');
const allowed=new Set(['crab','frog','traffic','honey','skate','snail','saucer','carrots','mushrooms','parade','train','moon','portal','balloon','jelly','disco','confetti','snow','bubbles','orchestra','prankStop','prison','prisonRelease']);
function sign(payload){
  const secret=process.env.ORBITAL_SIGNING_KEY||process.env.BLOB_READ_WRITE_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN;
  if(!secret)throw fail(503,'O servidor não conseguiu autenticar a brincadeira.');
  return createHmac('sha256',secret).update('orbital-prank-v1:'+payload).digest('base64url');
}
function issue(a,d){
  if(!['rick','~rick'].includes(a.nick.toLowerCase()))throw fail(403,'Comando exclusivo de Rick.');
  const fire=d.command==='dragonfire';
  if((!fire&&!allowed.has(d.command))||!/^[A-Z0-9]{6}$/.test(d.room)||!/^[-\w]{1,80}$/.test(d.peer||'')||!/^~?[-\w]{3,16}$/.test(d.nick||''))throw fail(400,'Destino inválido.');
  if(fire&&(!Array.isArray(d.plots)||d.plots.length<1||d.plots.length>32||!d.plots.every(p=>Array.isArray(p)&&p.length===3&&typeof p[0]==='string'&&p[0].length<=80&&typeof p[1]==='string'&&p[1].length<=40&&/^[a-f0-9-]{36}$/.test(p[2]))))throw fail(400,'Cultivos inválidos.');
  const payload=Buffer.from(JSON.stringify({room:d.room,peer:d.peer,nick:d.nick.toLowerCase(),command:d.command,id:randomUUID(),expires:Date.now()+30000,...(d.command==='dragonfire'?{plots:d.plots}:{})})).toString('base64url');
  return payload+'.'+sign(payload);
}
function inspect(ticket,stored=false){
  if(typeof ticket!=='string'||ticket.length>8192)throw fail(400,'Bilhete inválido.');
  const parts=ticket.split('.');
  if(parts.length!==2||!/^[-\w]{43}$/.test(parts[1])||!timingSafeEqual(Buffer.from(parts[1]),Buffer.from(sign(parts[0]))))throw fail(403,'Bilhete inválido.');
  const d=JSON.parse(Buffer.from(parts[0],'base64url').toString());
  if(!stored&&d.expires<=Date.now())throw fail(403,'Brincadeira expirada.');
  return d;
}
function verify(a,ticket,stored=false){const d=inspect(ticket,stored);if(d.nick!==a.nick.toLowerCase())throw fail(403,'Brincadeira endereçada a outro jogador.');return d;}
function validFire(nick,p){
  try{
    const d=verify({nick},p.fireGrant,true);
    return d.command==='dragonfire'&&d.plots.some(([id,crop,plantId])=>id===p.id&&crop===p.crop&&plantId===p.plantId);
  }catch{return false;}
}
module.exports={allowed,issue,inspect,verify,validFire};
