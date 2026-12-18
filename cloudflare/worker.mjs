const origin='https://fazenda-orbital.vercel.app';
const reply=data=>Response.json(data,{headers:{'cache-control':'private, no-store'}});
async function database(req,env){
  const {op,id,record,stamp,expected,previous,ids}=await req.json();
  const sql=s=>env.DB.prepare(s);
  if(op==='reserve'){
    if(ids.length)await env.DB.batch(ids.map(k=>sql('INSERT OR IGNORE INTO reserved VALUES (?)').bind(k)));
    return reply(true);
  }
  if(!/^orbital:v2:(account|archive):[0-9a-f]{64}$/.test(id))return reply(false);
  if(op==='read')return reply(await sql('SELECT record,active,previous FROM players WHERE id=?').bind(id).first());
  if(op==='seed'){
    await sql('INSERT INTO players(id,stamp,record,previous) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET stamp=excluded.stamp,record=excluded.record,previous=excluded.previous WHERE players.active=0').bind(id,stamp,record,previous??null).run();
    const row=await sql('SELECT record,active,previous FROM players WHERE id=?').bind(id).first();
    return reply(row.active?'active':row.record===record&&row.previous===(previous??null));
  }
  if(op==='write'){
    const res=await sql('INSERT INTO players(id,stamp,record,previous,active) VALUES(?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET stamp=excluded.stamp,record=excluded.record,previous=coalesce(excluded.previous,players.previous),active=1 WHERE players.active=0 OR players.stamp=?').bind(id,stamp,record,previous??null,expected).run();
    return reply(res.meta.changes===1);
  }
  return reply(false);
}
export default {async fetch(req,env){
  const u=new URL(req.url), p=u.pathname;
  if(p==='/_data'||p==='/_asset'){
    if(req.method!=='POST'||!env.KEY||req.headers.get('authorization')!=='Bearer '+env.KEY)return new Response(null,{status:404});
    if(p==='/_data')return database(req,env);
    const path=u.searchParams.get('file');
    if(!/^\/(index\.html|style\.css|(?:assets|js)\/[\w./-]+)$/.test(path))return reply(false);
    const key=req.headers.get('x-hash');
    if(await env.SITE.get('hash:'+path)===key)return reply(true);
    const body=await req.arrayBuffer();
    await env.SITE.put(path,body);
    await env.SITE.put('hash:'+path,key);
    return reply(true);
  }
  if(p.startsWith('/api/')){
    if(!/^\/api\/(?:reserva\/|apoio\/)?[a-z-]+$/.test(p))return new Response(null,{status:404});
    if(req.headers.has('origin')&&req.headers.get('origin')!==u.origin)return new Response(null,{status:403});
    const headers=new Headers({origin});
    for(const name of ['cookie','content-type'])if(req.headers.has(name))headers.set(name,req.headers.get(name));
    return fetch(origin+p,{method:req.method,body:req.body,headers,redirect:'manual'});
  }
  if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405});
  const path=p==='/'?'/index.html':decodeURIComponent(p);
  const ext=path.split('.').pop();
  const type=({html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',svg:'image/svg+xml',png:'image/png',webp:'image/webp',jpg:'image/jpeg',woff2:'font/woff2',glb:'model/gltf-binary',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav'})[ext]||'application/octet-stream';
  const body=await env.SITE.get(path,'stream');
  if(!body)return new Response(null,{status:404});
  return new Response(body,{headers:{'content-type':type,'cache-control':/^(html|js|css)$/.test(ext)?'no-cache':'public,max-age=3600'}});
}};