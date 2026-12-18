import * as THREE from 'three';
import {mergeGroupStatic} from './optimize.js';
import {geo,mat} from './world.js';

function piece(parent,shape,color,x,y,z){
  const mesh=new THREE.Mesh(shape,mat(color));mesh.position.set(x,y,z);
  mesh.castShadow=true;parent.add(mesh);return mesh;
}
const box=(p,c,x,y,z,w,h,d)=>piece(p,geo('box',w,h,d),c,x,y,z);
const drum=(p,c,x,y,z,a,b,h)=>piece(p,geo('cyl',a,b,h,12),c,x,y,z);
function mount(p,x,y,z){
  const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g;
}
const ink=0x354166,cream=0xffe8b8,amber=0xffbd4e;
function mill(frame,tint){
  drum(frame,ink,0,.5,0,2.7,3,1);
  drum(frame,cream,0,4.45,0,1.65,2.45,7);
  for(let j=0;j<3;j++)drum(frame,j===1?amber:ink,0,6.8+j*.48,0,2.04,2.12,.28);
  drum(frame,tint,0,9.1,0,.3,2.7,2.6);
  drum(frame,amber,0,10.65,0,.17,.38,.61);
  for(let j=0;j<8;j++){
    const bay=mount(frame,0,0,0);bay.rotation.y=j*Math.PI/4;
    box(bay,ink,0,4.8,2.03,.72,1.26,.15);
    box(bay,0x9ffff2,0,4.8,2.12,.48,.92,.13);
    box(bay,ink,0,4.8,2.2,.65,.11,.08);
  }
  const rotor=mount(frame,0,7,2.45);
  for(let j=0;j<4;j++){
    const blade=mount(rotor,0,0,0);blade.rotation.z=j*Math.PI/2;
    box(blade,ink,0,2.65,0,.18,5.3,.23);
    box(blade,cream,.53,3.32,0,.95,3.8,.13);
    box(blade,tint,.53,4.76,.08,.97,.69,.13);
    for(let k=0;k<3;k++)box(blade,amber,.53,1.57+k*.92,.09,.99,.09,.09);
  }
  piece(rotor,geo('sph',.64,12,8),amber,0,0,.18);
  rotor.removeFromParent();mergeGroupStatic(frame);mergeGroupStatic(rotor);
  frame.add(rotor);return rotor;
}
export function pier(root,dock){
  const {bridge:b,x,z,cz}=dock;
  const deck=mount(root,b.x-x,0,b.z-z);
  if(b.w>b.d)deck.rotation.y=Math.PI/2;
  for(let i=0;i<12;i++)box(deck,i%2?0xac7256:0xc88b60,0,-.14,i-5.5,8,.36,.98);
  for(const side of [-1,1]){
    box(deck,ink,side*3.8,.72,0,.14,.16,12);
    for(let i=-5;i<=5;i+=5){
      box(deck,ink,side*3.8,.42,i,.36,1.9,.36);
      box(deck,amber,side*3.8,1.4,i,.5,.18,.5);
      piece(deck,geo('oct',.35),0x79fada,side*3.8,1.82,i);
    }
  }
  mergeGroupStatic(deck);
  const frame=mount(root,-97,0,-95);
  frame.rotation.y=cz>120?Math.PI:dock.cx<0?Math.PI/2:-Math.PI/2;
  return mill(frame,cz>120?0x915adb:dock.cx<0?0xec6254:0x17acaa);
}

// Small floating orchards, layered basalt cliffs and mineral veins.
export function skyGardens(scene){
  const gardens=[];
  for(let j=0;j<7;j++){
    const a=j*2*Math.PI/7+.28,r=177+27*(j%3),y=31+(j*17)%32;
    const g=mount(scene,Math.sin(a)*r,y,Math.cos(a)*r);
    g.userData.animated=true;
    const size=9+j%4*2;
    drum(g,0x57547a,0,-6,0,size,3,12);
    drum(g,0x8b6380,0,-1.8,0,size*1.035,size*.94,3.2);
    drum(g,0x7ec983,0,-.12,0,size*1.07,size*1.04,1.1);
    drum(g,0x59e5d1,0,-10.2,0,5.6,5.4,.6);
    for(let k=0;k<8;k++){
      const b=k*2.4,x=Math.sin(b)*size*.72,z=Math.cos(b)*size*.72;
      const shard=piece(g,geo('oct',1),k%3?0x655281:0x87eaff,x,-4,z);
      shard.scale.set(1.7,5+k%3,1.7);
      drum(g,0x79516a,x,2,z,.34,.72,4);
      for(let i=0;i<3;i++)piece(g,geo('cone',2.45-i*.49,4.1,7),[0x167878,0x35a994,0xa1d06e][i],x,3.6+i*1.46+k%2,z);
    }
    const lens=mount(g,0,5.7,0);
    piece(lens,geo('tor',4,.38,6,30),amber,0,0,0);
    piece(lens,geo('oct',2.6),0x65ebff,0,0,0).scale.y=1.6;
    lens.rotation.y=a;mergeGroupStatic(g);gardens.push({g,y});
  }
  return (t,quality)=>gardens.forEach(({g,y},i)=>{
    g.visible=quality!=='baixa'||i%3===0;
    if(g.visible){g.position.y=y+1.6*Math.sin(t*.38+i);g.rotation.y=.07*t+i*.61;}
  });
}
