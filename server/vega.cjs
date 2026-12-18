// As contas originais continuam com os mesmos nomes, cookies e revisões.
// O Blob e o Redis v1 são fontes somente de leitura. Após a primeira escrita
// autenticada, a versão corrente é a do D1, com gravação condicional.
const store=require('./store.cjs');
const cf=require('./cf.cjs');
const live=()=>process.env.VERCEL_ENV==='production'||process.env.ORBITAL_TEST_D1==='1';
const gate=require('./storage-gate.cjs');
const keyFor=(archive,nick)=>'orbital:v2:'+(archive?'archive:':'account:')+store.hash(nick.toLowerCase());
function checked(record,nick){
  if(!record||record.nick?.toLowerCase()!==nick.toLowerCase()||
     !Array.isArray(record.sessions)||!Number.isSafeInteger(record.revision)||record.revision<0||
     typeof record.digest!=='string'||typeof record.salt!=='string'||
     !(record.save===null||Array.isArray(record.save?.plots)&&Number.isFinite(record.save.level)))throw gate.paused();
  return record;
}
function accountsAt(archive){
  return {
    async read(nick){
      const id=keyFor(archive,nick);
      const row=live()?await cf.call({op:'read',id}):null;
      if(row?.active)return checked(JSON.parse(row.record),nick);
      // Enquanto a transferência estiver em preparo, confira se houve
      // alteração no servidor antigo depois do inventário.
      const current=await store.read(nick,id);
      if(current)return checked(current,nick);
      if(row)return checked(JSON.parse(row.record),nick);
      const path=gate.pathFor(archive,nick);
      let listed;
      try{listed=await gate.contains(path);}catch{throw gate.paused();}
      let source;
      if(listed){
        // Erro 403, arquivo ausente ou versão incerta: nunca usar senha,
        // sessão ou save de uma cópia potencialmente superada.
        try{source=checked(await gate.readObject(path),nick);}catch{throw gate.paused();}
      }else if(!archive){
        source=await store.read(nick);
        if(source)checked(source,nick);
      }
      if(!source)return null;
      // O carimbo da fonte não vale no novo destino. A primeira escrita
      // exige chave ausente. Em caso de corrida, releia o registro vencedor.
      const copy={...source};delete copy.stamp;
      return copy;
    },
    write(account,_key,previous){return (live()?cf:store).write(account,keyFor(archive,account.nick),previous);}
  };
}
module.exports={primary:accountsAt(false),archive:accountsAt(true),keyFor};
