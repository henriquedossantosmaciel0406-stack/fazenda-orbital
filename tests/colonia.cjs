const {test}=require('node:test');
const assert=require('node:assert/strict');
const {adminAction}=require('../server/accounts.cjs');

test('Cada espécie tem dados, uma posição no catálogo e uma miniatura PNG',async()=>{
  const {CONFIG}=await import('../js/config.js');
  const {gardenSprites}=await import('../js/garden-sprites.js');
  for(const [order,defs] of [[CONFIG.cropOrder,CONFIG.crops],[CONFIG.treeOrder,CONFIG.trees]]){
    assert.deepEqual([...order].sort(),Object.keys(defs).sort());
    for(const id of order){
      assert.ok(defs[id].growTime>0,id);
      const png=Buffer.from(gardenSprites[id],'base64');
      assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a',id);
      assert.equal(png.readUInt32BE(16),48,id);
      assert.equal(png.readUInt32BE(20),48,id);
    }
  }
});

test('Bônus de crescimento entram e saem nas horas e umidades indicadas',async()=>{
  const {CONFIG:{crops:c}}=await import('../js/config.js');
  for(const [id,t,w,m] of [
    ['bluebell',5,5,1.4],['bluebell',10,5,1],['saffron',16,5,2],['saffron',19,5,1],
    ['pitaya',12,3,1.45],['pitaya',12,4,1],['cocoa',12,4,1],['cocoa',12,5,1.2]
  ])assert.equal(c[id].growthAt(t,w),m,id);
});

test('Os novos controles de canteiro exigem Rick e ficam fora dos comandos de sala',()=>{
  for(const command of ['ripen','greenhouse','fertilize','sample']){
    assert.throws(()=>adminAction({nick:'visitante'},{command}),e=>e.status===403);
    assert.deepEqual(adminAction({nick:'rick'},{command}),{command});
    assert.throws(()=>adminAction({nick:'rick'},{command},true),e=>e.status===400);
  }
});
