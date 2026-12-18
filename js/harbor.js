// Each client keeps its own farm at the original coordinates. Peer packets
// use coordinates relative to the owner, including separate crystal islands.
const docks=[
  [-174,-60,'Oeste',-284,-60], [174,-60,'Leste',284,-60],
  [-174,64,'Sudoeste',-284,64], [174,64,'Sudeste',284,64],
  [-54,185,'Sul oeste',-54,307], [54,185,'Sul leste',54,307]
];
export const slots=docks.map(([cx,cz,name,ix,iz])=>({
  cx,cz,name,x:cx+54,z:cz+43,island:{x:ix+40,z:iz+200},
  bridge:cz>120?{x:cx,z:121,w:8,d:12}:{x:Math.sign(cx)*121,z:cz,w:12,d:8}
}));
export const onBridge=(o,x,z)=>Math.abs(x-o.bridge.x)<o.bridge.w/2&&Math.abs(z-o.bridge.z)<o.bridge.d/2;
export const offsetAt=(o,x,z)=>Math.hypot(x-o.island.x+40,z-o.island.z+200)<44?o.island:o;
export const localOffset=(o,z)=>z < -145?o.island:o;
export function locate(o,obj,x,z){
  const delta=localOffset(o,z);
  obj.position.set(x+delta.x-o.x,0,z+delta.z-o.z);
}
