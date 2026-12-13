const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {adminAction}=require('../server/accounts.cjs');
const {issue,verify,allowed}=require('../server/pranks.cjs');

test('Todo clima do catálogo tem prévia e pode ser ativado pelo Rick, solo e em sala',async()=>{
  const {CONFIG}=await import('../js/config.js');
  const {previews}=await import('../js/observatory-art.js');
  const weather=Object.keys(CONFIG.events).filter(id=>CONFIG.events[id].kind==='climate');
  assert.equal(weather.length,14);
  for(const event of weather){
    assert.match(previews[event],/^data:image\/webp;base64,UklGR/);
    for(const roomOnly of [true,false]){
      assert.deepEqual(adminAction({nick:'rick'},{event},roomOnly),{event});
      assert.throws(()=>adminAction({nick:'outro'},{event},roomOnly),e=>e.status===403);
    }
  }
});

test('Cada zoeira tem miniatura, exige Rick e só chega ao destinatário escolhido',async t=>{
  const {previews}=await import('../js/observatory-art.js');
  const before=process.env.ORBITAL_SIGNING_KEY;
  process.env.ORBITAL_SIGNING_KEY=randomUUID();
  t.after(()=>{
    if(before===undefined)delete process.env.ORBITAL_SIGNING_KEY;
    else process.env.ORBITAL_SIGNING_KEY=before;
  });
  const effects=[...allowed].filter(key=>!['prankStop','prison','prisonRelease'].includes(key));
  assert.equal(effects.length,20);
  for(const command of effects){
    assert.match(previews[command],/^data:image\/webp;base64,UklGR/);
    const d={room:'AB12CD',peer:randomUUID(),nick:'amigo',command};
    assert.throws(()=>issue({nick:'visitante'},d),e=>e.status===403);
    const ticket=issue({nick:'rick'},d);
    const accepted=verify({nick:'amigo'},ticket);
    assert.equal(accepted.command,command);
    assert.equal(accepted.peer,d.peer);
    assert.equal(accepted.room,d.room);
    assert.throws(()=>verify({nick:'outro'},ticket),e=>e.status===403);
  }
});

test('A prisão oferece prévias e os dois comandos usam bilhetes individuais',async t=>{
  const {previews}=await import('../js/observatory-art.js');
  for(const id of ['arrival','station','tunnel'])assert.match(previews[id],/^data:image\/webp;base64,UklGR/);
  const before=process.env.ORBITAL_SIGNING_KEY;
  process.env.ORBITAL_SIGNING_KEY=randomUUID();
  t.after(()=>{
    if(before===undefined)delete process.env.ORBITAL_SIGNING_KEY;
    else process.env.ORBITAL_SIGNING_KEY=before;
  });
  for(const command of ['prison','prisonRelease']){
    const data={room:'AB12CD',nick:'amigo',peer:randomUUID(),command};
    assert.throws(()=>issue({nick:'outro'},data),e=>e.status===403);
    const ticket=issue({nick:'rick'},data);
    assert.equal(verify({nick:'amigo'},ticket).command,command);
    assert.throws(()=>verify({nick:'outro'},ticket),e=>e.status===403);
  }
});
