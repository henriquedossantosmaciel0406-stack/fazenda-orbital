import {state,save,stockFree} from './state.js';
import {CONFIG} from './config.js';
import {showToast,isModalOpen} from './ui.js';
import {play} from './audio.js';

export function freires(room,camera,offset,refresh){
  const badge=document.createElement('button');
  badge.id='freires';badge.hidden=true;
  document.getElementById('hud').append(badge);
  let end=0,wait=0,pick=null,busy=false,protect=0;
  const active=()=>end>performance.now()&&!!room.tr?.raid;
  function sync(ms){
    const old=active();end=ms>0?performance.now()+ms:0;
    if(!old&&active()){play('mission');showToast('Freires gulosão! Abra o mapa e visite uma fazenda.','mission');}
    if(!ms){badge.hidden=true;wait=protect=0;pick=null;}
  }
  function tick(){
    if(!active()||isModalOpen()||state.mode!=='play'){badge.hidden=true;return;}
    const now=performance.now();pick=null;
    let best=5;
    for(const r of room.remotes.values()){
      const o=offset[r.slot];
      for(const [,crop,frac,mut,,x,z,kind,plant] of r.snap?.p||[]){
        if(!crop||!plant||frac<1||mut||kind===2)continue;
        const d=Math.hypot(camera.position.x-o.x-x,camera.position.z-o.z-z);
        if(d<best){best=d;pick={id:r.id,plant,crop};}
      }
    }
    const label=wait>now?'Aguarde '+Math.ceil((wait-now)/1000)+' s':pick?'Roubar '+CONFIG.crops[pick.crop].name+' · G':'Visite um canteiro maduro · M';
    const title='Freires gulosão  /  '+Math.ceil((end-now)/1000)+' s\n'+label;
    if(badge.textContent!==title)badge.textContent=title;
    badge.hidden=false;badge.classList.toggle('ready',!!pick&&now>=wait);
  }
  async function steal(){
    if(!active()||busy||performance.now()<wait||isModalOpen()||state.mode!=='play')return;
    if(!pick){showToast('Chegue a até 5 m de uma planta comum madura de outro jogador.','info');return;}
    if(stockFree()<1){showToast('Libere um espaço no estoque.','bad');return;}
    const {id,plant,crop}=pick;busy=true;
    try{await room.tr.raid('steal',id,plant,crop);wait=performance.now()+5000;showToast('Tentando pegar '+CONFIG.crops[crop].name+'…','info');}
    catch(e){showToast(e.message,'bad');}finally{busy=false;}
  }
  async function receive(a){
    if(!Object.hasOwn(CONFIG.crops,a.loot||a.crop))return;
    if(a.loot){
      state.crops[a.loot]=(state.crops[a.loot]||0)+1;save(true);
      wait=performance.now()+12000;play('harvest');showToast('+1 '+CONFIG.crops[a.loot].name+' · Freires gulosão','good');return;
    }
    const r=room.remotes.get(a.steal),tr=room.tr;
    const p=state.plots.find(p=>p.plantId===a.plant&&p.crop===a.crop&&p.available&&!p.mutation&&p.kind!=='island');
    const duration=CONFIG.crops[a.crop].growTime;
    if(!active()||!r||!p||p.progress<duration||protect>performance.now()||state.prisonActive||state.mode!=='play'||
       r.farmId!==room.myId||Math.hypot(r.target.x-p.x,r.target.z-p.z)>6.5)return;
    protect=performance.now()+18000;
    try{
      await tr.raid('confirm',r.id,a.plant,a.crop);
      if(p.plantId!==a.plant||p.mutation)return;
      p.progress=duration*.55;p.dirty=true;save(true);
      if(room.tr===tr)refresh();
      showToast(r.nick+' roubou '+CONFIG.crops[a.crop].name+'! Sua planta vai crescer de novo.','info');
    }catch{protect=0;}
  }
  badge.onclick=steal;
  addEventListener('keydown',e=>{if(e.code==='KeyG'&&!e.repeat&&!e.ctrlKey&&!e.metaKey)void steal();});
  return {tick,sync,receive,active};
}
