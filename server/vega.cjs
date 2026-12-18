// As contas originais continuam com os mesmos nomes, cookies e revisões.
// O Blob e o Redis v1 são fontes somente de leitura. Após a primeira escrita
// autenticada, a versão corrente é a do Redis v2, com gravação condicional.
const store=require('./store.cjs');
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
      const current=await store.read(nick,keyFor(archive,nick));
      if(current)return checked(current,nick);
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
    write(account,_key,previous){return store.write(account,keyFor(archive,account.nick),previous);}
  };
}
module.exports={primary:accountsAt(false),archive:accountsAt(true),keyFor};
