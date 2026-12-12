// Modelos botânicos montados uma vez por estágio e fundidos pelo cache do jogo.
import * as THREE from 'three';
import { geo, mat } from './world.js';
import { CONFIG } from './config.js';

const TAU = Math.PI * 2, spiral = 2.399963;
const up = new THREE.Vector3(0, 1, 0);
const blend = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

// Folha fechada com nervura, borda ondulada e ponta recurvada.
function leafGeometry(kind='blade') {
  const vertices = [], indices = [];
  for (let row = 0; row <= 8; row++) {
    const t=row/8, arch=Math.sin(Math.PI*t);
    const lobes=kind==='lobed'?1+.28*Math.cos(row*Math.PI*.72):1;
    const width=.005+arch**(kind==='petal'?.55:.9)*(kind==='petal'?.50+t:1.08-.24*t)*lobes;
    const y=(kind==='petal'?.30:.22)*arch-(kind==='blade'?.26:.08)*t*t;
    const rim = y + (row % 2 ? 0.06 : 0) * width;
    vertices.push(-width,rim,t, 0,y+0.16*width,t, width,rim,t, 0,y-0.045*width,t);
    if (row < 8) for (let j=0; j<4; j++) {
      const i=4*row+j, k=4*row+(j+1)%4;
      indices.push(i,i+4,k, k,i+4,k+4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3)); g.setIndex(indices);
  g.computeVertexNormals(); return g;
}
const blades={blade:leafGeometry(),lobed:leafGeometry('lobed'),petal:leafGeometry('petal')};
// A mesma muda mantém sua orientação após salvar, crescer ou ser vista por um visitante.
export function varySpecimen(mesh,x,z) {
  const seed=Math.sin(x*12.9898+z*78.233)*43758.5453;
  const fraction=seed-Math.floor(seed);
  mesh.rotation.y=fraction*TAU;
  mesh.scale.set(0.95+fraction*0.10,0.91+(1-fraction)*0.18,0.97+fraction*0.06);
}
function tools(parent,kind='blade') {
  function part(shape, color, x,y,z, sx=1,sy=1,sz=1) {
    const m = new THREE.Mesh(shape, mat(color)); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.userData.botanical=true; parent.add(m); return m;
  }
  function leaf(x,y,z, angle,length,width,lift,color) {
    const m = part(blades[kind],color,x,y,z,width,length,length);
    m.rotation.order='YXZ'; m.rotation.set(-lift,angle,0,'YXZ'); return m;
  }
  function rod(a,b,r,color, taper=0.7) {
    const dir=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const m=part(geo('cyl',taper,1,1,6),color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,dir.length(),r);
    m.quaternion.setFromUnitVectors(up,dir.normalize()); return m;
  }
  const oval=(x,y,z,w,h,d,c)=>part(geo('sph',1,10,7),c,x,y,z,w,h,d);
  const gem=(x,y,z,w,h,d,c)=>part(geo('oct',1,0),c,x,y,z,w,h,d);
  return {part,leaf,rod,oval,gem};
}

// Folha de alface em concha com nervura central e borda crespa.
function lettuceLeaf(){
  const pos=[],idx=[];
  for(let j=0;j<=10;j++)for(let k=0;k<=8;k++){
    const t=j/10,u=k/4-1,edge=Math.abs(u),bell=Math.sin(Math.PI*t*.96);
    const ripple=.038*Math.sin(22*t+u*7)*edge**3*t;
    pos.push(u*(.025+.46*bell**.67)*(.9+.10*Math.sin(18*t)*edge),
      .10*t+.51*t*t+.12*u*u*bell+.044*bell*(1-edge)**6+ripple,
      .74*t-.23*t**3-.17*u*u*bell);
    if(j<10&&k<8){const a=j*9+k;idx.push(a,a+9,a+1,a+1,a+9,a+10);}
  }
  const topCount=pos.length/3,topIndices=idx.slice();
  for(let i=0;i<topCount;i++)pos.push(pos[i*3],pos[i*3+1]-.012,pos[i*3+2]);
  for(let i=0;i<topIndices.length;i+=3)idx.push(topCount+topIndices[i+2],topCount+topIndices[i+1],topCount+topIndices[i]);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
const lettuceBlade=lettuceLeaf();

export function fillCrop(P,key,g,ready,sick,mutation) {
  const group=new THREE.Group();P.add(group);
  const {sin,cos}=Math;
  const {part,leaf,rod,oval,gem}=tools(group,['pumpkin','tomato','melon','grape','lettuce','radish','strawberry'].includes(key)?'lobed':'blade');
  const petals=tools(group,'petal');
  const base=CONFIG.crops[key].color;
  const fern=sick?0x957546:({lotus:0x208c82,saffron:0x3e9870,moonfan:0x38669e,prism:0x237983,voidberry:0x54448a,
    strawberry:0x368453,tomato:0x458745,pepper:0x208567,pitaya:0x349455,mushroom:0x7072a1,lettuce:0x56b43b,bluebell:0x398e92}[key]||0x438f58);
  const mint=blend(fern,sick?0xe9ae65:0xd1f957,.42);
  const col=sick?0xbe8754:mutation?blend(base,mutation.color,.68):base;
  const tip=blend(col,0xfff2c4,.43),gold=0xffc433;
  const ripe=g>.55,fruit=ready?col:blend(col,fern,ripe?.46:.85);
  const at=(a,r,y)=>[r*sin(a),y,r*cos(a)];
  const ring=(pos,n,r,w,u,c,phase=0,petal=false)=>{
    for(let j=0;j<n;j++)(petal?petals.leaf:leaf)(...pos,j*TAU/n+phase,r*(1+.07*sin(j*7)),w,u+.055*cos(j*4),j%2?c:blend(c,0xffef9b,.16));
  };
  function floret(pos,r,c){
    ring(pos,6,r,r*.42,.24,c,.32,true);
    oval(pos[0],pos[1]+r*.18,pos[2],r*.35,r*.23,r*.35,gold);
  }
  function stem(h,r=.055,leaves=5){
    const mid=[-.075,h*.52,.04],top=[.064,h,0];
    rod([0,0,0],mid,r,fern,.84);rod(mid,top,r*.84,fern,.6);
    for(let j=0;j<leaves;j++){
      const u=.09+.79*j/leaves;
      leaf(-.074*sin(u*Math.PI)+.06*u,u*h,0,spiral*j,.71-.23*u,.151,.27+.4*u,j%2?mint:fern);
    }
    return top;
  }
  group.scale.setScalar(.27+.73*g);
  if(g<.19){
    rod([0,0,0],[0,.44,0],.055,fern);
    ring([0,.42,0],2,.59,.225,.18,fern);
    leaf(0,.43,0,1.1,.45,.12,1.13,mint);
    return;
  }
  if(key==='lettuce'){
    for(let j=0;j<4;j++){
      const r=.98-j*.15;
      for(let i=0;i<9-j;i++){
        const a=i*TAU/(9-j)+j*.76;
        const l=part(lettuceBlade,blend(fern,ready?col:mint,.17+j*.22),...at(a,.12,.02+j*.083),r*.716,r*.92,r*1.34);
        l.rotation.set(-.013-j*.19,a,.05*sin(i),'YXZ');
      }
    }
    oval(0,.48,0,.28,.23,.28,mint);
  }else if(key==='carrot'||key==='radish'){
    const carrot=key==='carrot';
    for(let j=0;j<3;j++){
      const [x,,z]=at(j*TAU/3,.39,0),w=carrot?.185:.286,h=carrot?.32:.24;
      oval(x,.114,z,w,h,w,fruit);
      for(let k=0;k<3;k++)oval(x-.04,.16+.057*k,z+w*(.99-.06*k),.077-.014*k,.012,.009,tip);
      if(carrot){
        for(let i=0;i<4;i++){
          const a=i*1.57+j,b=[x+sin(a)*.34,.97+.18*(i%2),z+cos(a)*.34];
          rod([x,.34,z],b,.024,fern);
          for(let t=1;t<=3;t++)for(const s of [-1,1])
            leaf(x+.085*t*sin(a),.38+(b[1]-.38)*t/4,z+.085*t*cos(a),a+s,.31-.035*t,.057,.6,t%2?mint:fern);
        }
      }else ring([x,.3,z],6,.7,.16,.8,fern,j);
    }
  }else if(key==='corn'||key==='okra'){
    const corn=key==='corn';
    stem(2.06,.081,9);
    for(let j=0;j<3;j++){
      const a=j*spiral,ear=new THREE.Group();group.add(ear);ear.position.set(...at(a,.084,.58+j*.32));
      ear.rotation.set(.42,a,0,'YXZ');
      const b=tools(ear);
      if(corn){
        b.oval(0,.34,0,.148,.407,.148,fruit);
        for(let y=0;y<7;y++)for(let k=0;k<7;k++)
          b.gem(...at(k*TAU/7,.142-.01*Math.abs(3-y),.142+y*.083),.072,.064,.065,(k+y)%3?fruit:tip);
      }else b.part(geo('cone',.135,.84,6),fruit,0,.397,0);
      for(let k=0;k<3;k++)b.leaf(0,0,0,k*2.09,.59,.105,1.06,k?fern:mint);
    }
    for(let i=0;i<7;i++)leaf(.064,2,0,i*.9,.41,.04,1.07,gold);
  }else if(['strawberry','tomato','pepper','cocoa','voidberry','pitaya'].includes(key)){
    const low=key==='strawberry',cactus=key==='pitaya',tall=key==='cocoa';
    const h=low?.49:tall?1.85:1.43;
    if(cactus){
      for(let j=0;j<3;j++){
        const a=j*2.09,pad=oval(...at(a,.204,.562),.24,.631,.192,fern);
        pad.rotation.set(.46,a,0,'YXZ');
        for(let i=0;i<4;i++)gem(...at(a,.31+i*.068,.36+i*.193),.033,.056,.033,mint);
      }
    }else{
      stem(h,.061,low?3:7);ring([.064,h-.14,0],6,.58,.174,.44,mint);
      if(low)ring([0,.14,0],8,.87,.22,.27,fern);
    }
    for(let i=0;i<(cactus?3:5);i++){
      const a=cactus?i*TAU/3:i*spiral,y=cactus?1.13:low?.48:h*(.46+i*.119);
      const [x,,z]=at(a,cactus?.447:low?.58:.445,0);
      if(!cactus)rod([0,y*.77,0],[x,y,z],.038,fern);
      if(!ripe){floret([x,y,z],.176,0xffe7c6);continue;}
      const cy=y+(cactus?.201:low?-.148:-.22);
      if(key==='pepper'){
        const p=[x,cy+.08,z],q=[x+.067,cy-.18,z];
        rod([x,y,z],p,.113,fruit,1.22);rod(p,q,.138,fruit,.66);rod(q,[x+.16,cy-.28,z],.09,fruit,.03);
      }else if(tall){
        for(let k=0;k<7;k++)oval(x+.1*sin(k*.898),cy-.04,z+.1*cos(k*.898),.094,.348,.094,k%2?fruit:blend(fruit,gold,.23));
      }else if(cactus){
        oval(x,cy,z,.236,.31,.236,fruit);
        for(let k=0;k<12;k++){
          const t=k*spiral;
          leaf(x+.185*sin(t),cy-.19+.035*k,z+.185*cos(t),t,.193,.066,1.14,mint);
        }
        ring([x,cy+.226,z],6,.24,.068,.88,fern);
      }else{
        const w=low?.185:.226;
        oval(x,cy,z,w,low?.2:.223,w,fruit);
        if(low)for(let k=0;k<14;k++){
          const v=(k-7)/9,r=w*Math.sqrt(1-v*v);
          gem(x+r*sin(k*spiral),cy+.2*v,z+r*cos(k*spiral),.013,.025,.013,0xffdc73);
        }
        if(key==='voidberry')part(geo('tor',.285,.019,5,14),tip,x,cy,z).rotation.x=1.06;
        oval(x-.078,cy+.082,z+w*.86,.037,.047,.017,tip);
      }
      if(!cactus)ring([x,y-.018,z],5,.176,.046,.23,fern,a);
    }
  }else if(key==='grape'||key==='spiralpod'||key==='prism'){
    const grape=key==='grape';
    for(const s of [-1,1])rod([s*.49,0,0],[s*.686,1.77,0],.048,0xaf6842);
    for(const h of [.77,1.55])rod([-.84,h,0],[.84,h,0],.05,0xcc8e4f);
    let prev=[0,0,0];
    for(let j=1;j<=21;j++){
      const a=j*.56,p=[.64*sin(a),.091*j,.13*cos(a)];
      rod(prev,p,.043,fern);prev=p;
      if(j%2)leaf(...p,j*spiral,.542,.205,.32,j%3?fern:mint);
    }
    for(let j=0;j<3;j++){
      const x=(j-1)*.56,y=1.55-(j%2)*.55;
      rod([x,y,0],[x,y-.12,.258],.029,fern);
      if(!ripe){floret([x,y-.13,.26],.17,tip);continue;}
      if(grape)for(let k=0;k<16;k++){
        const r=.177*(1-k/17),a=k*spiral;
        oval(x+sin(a)*r,y-.152-k*.035,.26+cos(a)*r,.105,.114,.105,k%3?fruit:tip);
      }else for(let k=0;k<6;k++){
        const b=k*.51;
        (key==='prism'?gem:oval)(x+.15*sin(b),y-.16-.105*k,.27+.046*cos(b),.113,.13,.107,k%2?fruit:tip);
      }
    }
  }else if(key==='melon'||key==='pumpkin'||key==='pineapple'){
    const pine=key==='pineapple',melon=key==='melon';
    ring([0,.11,0],12,1.14,pine?.195:.286,pine?.44:.07,fern);
    if(pine){
      oval(0,.69,0,.417,.627,.417,fruit);
      for(let j=0;j<7;j++)for(let i=0;i<10;i++){
        const a=(i+j*.5)*TAU/10,u=(j-3)/4;
        gem(...at(a,.405*Math.sqrt(1-u*u),.69+u*.597),.11,.128,.101,j%2?fruit:blend(fruit,gold,.45));
      }
      for(let j=0;j<3;j++)ring([0,1.18+j*.053,0],7,.606,.105,.56+j*.38,j%2?mint:fern,j);
    }else{
      if(melon){
        oval(0,.52,0,.753,.523,.635,fruit);
        for(let j=0;j<11;j++)part(geo('sph',1,3,8,j*TAU/11,.191,.095,2.94),fern,0,.52,0,.764,.53,.646);
      }else for(let j=0;j<11;j++)oval(...at(j*TAU/11,.355,.49),.366,.493,.366,j%2?fruit:blend(fruit,0xf2872d,.36));
      rod([0,.84,0],[.161,1.22,.078],.105,fern);
      ring([.14,1.15,.078],3,.41,.133,.22,mint);
      for(let j=0;j<3;j++)floret(at(j*2.09,.796,.227),.178,gold);
    }
  }else if(key==='mushroom'){
    for(let j=0;j<4;j++){
      const [x,,z]=at(j*2.09,j?.588:0,0),r=j?.32:.637,y=j?.46:.92;
      rod([x,0,z],[x,y,z],r*.39,0xffe6bf,.57);
      part(geo('sph',1,14,7,0,TAU,0,Math.PI/2),col,x,y,z,r,r*.86,r);
      oval(x,y,z,r*.99,.087,r*.99,0xffd6b2);
      for(let i=0;i<9;i++){
        const a=i*spiral,b=i%2?.48:.8;
        oval(x+r*b*sin(a),y+r*.857*Math.sqrt(1-b*b),z+r*b*cos(a),r*.143,r*.068,r*.143,tip);
      }
    }
  }else if(key==='moonfan'){
    for(let i=0;i<5;i++){
      const a=i*spiral,b=new THREE.Group();group.add(b);b.rotation.y=a;b.position.set(...at(a,.178,0));
      const f=tools(b,'petal'),h=i===0?1.2:.68;
      f.rod([0,0,0],[0,h,.32],.034,fern);
      for(let j=-5;j<=5;j++){
        const t=j*.207;
        f.leaf(0,h,.32,0,.671,.111,1.36,j%2?col:tip).rotation.set(-1.36,0,t,"ZXY");
        f.gem(-.585*sin(t),h+.585*cos(t),.46,.04,.054,.042,0xffe9ae);
      }
    }
  }else if(['bluebell','miralume','heliobell','nixpearl'].includes(key)){
    ring([0,.14,0],9,.83,.143,.54,fern);
    for(let j=0;j<5;j++){
      const a=spiral*j,h=1.06+.165*j,[x,,z]=at(a,.481,0);
      rod([0,0,0],[x*.48,h-.25,z*.48],.036,fern);rod([x*.48,h-.25,z*.48],[x,h,z],.027,mint);
      if(key==='nixpearl'){
        ring([x,h,z],7,.43,.113,.59,col,a,true);oval(x,h+.149,z,.183,.187,.183,0xffefff);
      }else{
        const lamp=key==='miralume';
        if(lamp)oval(x,h-.28,z,.2,.296,.2,fruit);
        else part(geo('cyl',.09,.212,.32,10),col,x,h-.2,z);
        ring([x,h-.27,z],6,.236,.091,-.81,lamp?fern:tip,a,true);
        gem(x,h-.47,z,.069,.134,.069,gold);
        ring([x,h,z],4,.167,.048,-.5,fern);
      }
    }
  }else{
    const solar=key==='sunflower',clock=key==='sundial',lotus=key==='lotus',saffron=key==='saffron';
    const h=solar?1.96:clock?1.39:lotus?.32:saffron?.58:1.14;
    if(lotus)for(let j=0;j<5;j++)oval(...at(j*1.256,.515,.106),.481,.063,.435,j%2?mint:fern);
    else stem(h,.066,6);
    for(let j=0;j<(saffron?4:1);j++){
      const disk=new THREE.Group();group.add(disk);
      disk.position.set(...at(j*2.09,j?.449:0,j?h*.77:h));
      if(j)rod([0,0,0],disk.position.toArray(),.036,fern);
      disk.rotation.x=solar?1.22:clock?.58:.19;
      disk.rotation.z=j?.35*sin(j*2):0;
      const b=tools(disk,'petal'),n=solar?17:clock?12:saffron?6:10,r=saffron?.487:.858;
      for(let k=0;k<2;k++)for(let i=0;i<n;i++){
        const a=(i+.5*k)*TAU/n;
        b.leaf(0,k*.052,0,a,r*(1-.21*k),r*(saffron?.317:solar?.133:.212),ripe?.16+k*(solar?.1:.414):1.05,k?tip:col);
      }
      const radius=solar||clock?.375:.167;
      b.oval(0,.135,0,radius,.157,radius,solar?0x7e4327:gold);
      for(let k=0;k<(solar?38:n);k++){
        const a=solar?k*spiral:k*TAU/n,u=solar?.31*Math.sqrt(k/38):radius*.73;
        b.gem(...at(a,u,.282-.071*(u/radius)**2),.041,saffron?.23:.049,.041,saffron?0xf83224:solar?0xf5a33b:0xffed9d);
      }
      if(clock)b.rod([0,.25,0],[.044,.55,.257],.052,0xfff1bc,.13);
    }
  }
  if(mutation && g>.22){
    const at=mutation;
    if(at===CONFIG.mutations.dragonfire){
      for(let i=0;i<6;i++){
        const a=i*spiral,x=.53*Math.cos(a),z=.53*Math.sin(a),h=.30+.09*(i%3);
        leaf(x,.15,z,a,.26,.13,1.24,0xec4e27);
        gem(x,.19+h*.4,z,.068,h*.55,.068,0xffbd43).rotation.z=.21*Math.sin(a);
        gem(x+.07,.55+h,z-.04,.031,.059,.031,0xffde78);
      }
    }else if(at===CONFIG.mutations.rime){
      for(let i=0;i<5;i++){
        const a=i*TAU/5,x=.66*Math.sin(a),z=.66*Math.cos(a),y=.34+.14*(i%3);
        rod([x,y-.27,z],[x,y+.31,z],.022,0xc4f5ff);
        for(const side of [-1,1])for(let j=0;j<2;j++)
          rod([x,y+.12*j,z],[x+side*.15*Math.cos(a),y+.13+.12*j,z-side*.15*Math.sin(a)],.018,0x9bdaec);
      }
    }else if(at===CONFIG.mutations.firefly){
      for(let i=0;i<7;i++){const a=i*spiral,x=.76*Math.cos(a),z=.76*Math.sin(a),y=.43+.16*(i%4);
        gem(x,y,z,.069,.091,.069,0xffea76);leaf(x,y+.05,z,a,.13,.046,.36,0xc6edb4);}
    }else if(at===CONFIG.mutations.geode){
      for(let i=0;i<5;i++){const a=i*spiral,x=.56*Math.sin(a),z=.56*Math.cos(a);
        gem(x,.15,z,.23,.18,.22,0x565078);
        for(let j=-1;j<=1;j++)gem(x+.074*j,.32,z,.063,.19+.08*(1-Math.abs(j)),.065,j?0xb299ec:0xf5ccff).rotation.z=-j*.27;}
    }else if(at===CONFIG.mutations.corona){
      const rim=part(geo('tor',.43,.037,5,18),0xfbb948,0,1.54,0);rim.rotation.x=Math.PI/2;
      for(let i=0;i<8;i++){const a=i*TAU/8;gem(.43*Math.cos(a),1.68,.43*Math.sin(a),.065,i%2?.14:.22,.065,0xffdd75);}
    }else if(at===CONFIG.mutations.satellite){
      const orbit=new THREE.Group();group.add(orbit);orbit.position.y=.9;orbit.rotation.z=.32;
      const o=tools(orbit);
      o.part(geo('tor',.85,.023,5,24),0xecacd3,0,0,0).rotation.x=Math.PI/2;
      for(let i=0;i<3;i++){const a=i*TAU/3;o.oval(.85*Math.cos(a),0,.85*Math.sin(a),.11,.11,.11,i===0?0xffcc83:0xb8b5fd);}
    }
  }
}

// Um único volume por fruto evita que duas cascas quase coincidentes pisquem ao longe.
const fruitSkins=new Map();
function fruitSkin(type) {
  if(fruitSkins.has(type))return fruitSkins.get(type);
  const shape=new THREE.SphereGeometry(1,type==='starfruit'?20:16,12);
  const pos=shape.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    const angle=Math.atan2(z,x);
    let width=1,height=y;
    if(type==='lemon'){height=y+.114*y**9; width=.94+.055*Math.cos(6*angle);}
    else if(type==='pomegranate'){width=1-.115*y+.038*Math.cos(6*angle);}
    else if(type==='apple'){
      width=1+.14*y+.045*Math.cos(5*angle)*(1-y*y);
      height=y-.22*Math.max(0,y)**10+.08*Math.max(0,-y)**9;
    }else if(type==='lanterntree'){width=.84+.14*Math.cos(6*angle)-.15*y;}else if(type==='ringfig'){width=1-.32*y;}else if(type==='pear'){
      width=1-.52*y-.16*Math.exp(-10*(y-.55)**2);
    }else if(type==='starfruit'){
      width=.79+.28*Math.cos(angle*5);
    }else if(type==='peach'){
      const crease=Math.exp(-18*x*x)*Math.max(0,z);
      width=1+.13*y-.16*crease;
      height=y-.16*Math.max(0,y)**8;
    }else if(type==='coconut'){
      width=1+.18*y+.045*Math.cos(3*angle);
    }
    pos.setXYZ(i,x*width,height,z*width);
  }
  shape.computeVertexNormals();fruitSkins.set(type,shape);return shape;
}

const fruitSize={
  lemon:[.218,.283,.207],pomegranate:[.261,.27,.261],
  lanterntree:[.23,.36,.23],ringfig:[.21,.27,.21],pear:[.22,.36,.22],starfruit:[.30,.37,.30],apple:[.27,.28,.26],orange:[.245,.235,.245],peach:[.28,.29,.25],
  cherry:[.164,.15,.16],coconut:[.225,.32,.205],crystaltree:[.195,.34,.195]
};

function addRipeFruit(group,type,anchor,angle,slot) {
  const [ax,ay,az]=anchor;
  const [w,h,d]=fruitSize[type];
  const dx=Math.sin(angle),dz=Math.cos(angle);
  const crown=new THREE.Group();
  const branch=tools(group);
  const reach=type==='coconut' ? .34 : .20;
  const x=ax+dx*reach, z=az+dz*reach;
  const drop=(type==='cherry' ? .44 : .26)+.06*(slot%2);
  const tip=ay-drop;
  branch.rod(anchor,[x,tip,z],type==='coconut' ? .048 : .026, type==='cherry'?0x779143:0x8A6945);
  crown.position.set(x,tip-h*.76,z);
  crown.rotation.y=angle;
  group.add(crown);
  const {part,leaf,oval,gem}=tools(crown);
  const color=CONFIG.trees[type].fruitColor;
  if(type==='crystaltree'){
    gem(0,0,0,w,h,d,color);
    gem(-.057,.038,.12,.044,.09,.023,0xFFBDFA);
    part(geo('cyl',.055,.088,.07,6),0x76C2CA,0,h*.84,0);
  }else{
    part(fruitSkin(type),type==='coconut'?0x99673F:color,0,0,0,w,h,d);
    if(type==='pomegranate'){
      for(let i=0;i<6;i++)leaf(0,-.235,0,i*TAU/6,.15,.048,-.92,0x9f233c);
      oval(-.058,.09,.231,.03,.052,.02,0xffb38c);
    }else if(type==='coconut'){
      for(const [px,py] of [[-.065,.045],[.064,.045],[0,-.05]])
        oval(px,py,.194,.029,.034,.018,0x513827);
    }else if(type==='ringfig'){
      part(geo('tor',.265,.038,5,16),0xeab86d,0,-.025,0).rotation.x=1.32;
    }else if(type==='lanterntree'){
      for(let i=0;i<5;i++)leaf(0,h*.86,0,i*TAU/5,.19,.065,-.46,0x6ba48c);
      gem(0,-h*.91,0,.045,.082,.045,0xffdc81);
    }else if(type==='orange'){
      for(let i=0;i<5;i++)leaf(0,h*.97,0,i*TAU/5,.105,.032,-.34,0x589354);
      for(const [px,py] of [[-.10,.04],[-.058,.092],[-.128,-.015]]){
        const pz=d*Math.sqrt(1-(px/w)**2-(py/h)**2);
        oval(px,py,pz,.014,.013,.009,0xFFD379);
      }
    }else if(type==='cherry'){
      oval(-.054,.046,.141,.034,.019,.012,0xFFB2AC);
    }else{
      leaf(0,h*.85,0,.94,.21,.069,.18,0x629F55);
      if(type==='apple')oval(-.082,.075,.246,.033,.052,.012,0xFFB49E);
    }
  }
}

// Altura, extensão, volume e altura da copa, inclinação e curva do ramo.
const crowns={
  apple:[2.22,1.04,.804,.71,.16,.13],orange:[2.36,.94,.72,.85,-.12,.52],
  peach:[2.07,1.31,.825,.49,-.43,.11],cherry:[2.52,1.47,.81,.48,.26,-.16],
  coconut:[3.49,1.42,.58,.42,.77,0],crystaltree:[2.15,1.05,.47,1.2,-.18,.67],
  pear:[2.42,.76,.652,.97,.15,.63],starfruit:[2.13,1.38,.593,.51,.23,.2],
  lanterntree:[2.65,1.27,.809,.586,-.33,.11],ringfig:[2.32,1.36,.641,.47,.13,.21],
  lemon:[1.99,1.02,.799,.716,.38,.12],pomegranate:[2.32,1.196,.714,.661,-.21,.13]
};
export function fillTree(P,type,g,fruits){
  const def=CONFIG.trees[type],group=new THREE.Group();P.add(group);
  const {sin,cos}=Math;
  group.scale.setScalar(.19+.81*g);
  const {part,leaf,rod,gem}=tools(group);
  const [h,r,w,depth,lean,rise]=crowns[type],n=def.maxFruits;
  const palm=type==='coconut',ice=type==='crystaltree',willow=type==='lanterntree';
  const bark=ice?0x889bce:palm?0xba8050:({cherry:0x5e3656,peach:0x774159,ringfig:0x614466,pear:0x865b42}[type]||0x865034);
  const sun=blend(def.crown,0xffeb93,.34),shade=blend(def.crown,0x153c56,.39);
  const top=[lean,h,0],mid=[-.17*lean,h*.49,.09];
  for(let j=0;j<6;j++){
    const a=spiral*j;
    rod([.54*sin(a),.026,.54*cos(a)],[0,.44,0],.096,bark,.56);
  }
  rod([0,0,0],mid,.268,bark,.686);rod(mid,top,.192,bark,.59);
  if(palm){
    for(let j=0;j<8;j++){
      const t=j/8,start=t<.5?[0,0,0]:mid,end=t<.5?mid:top;
      const p=start.map((v,k)=>v+(end[k]-v)*(t*2%1));
      part(geo('cyl',.236,.255,.062,9),0x93563c,...p,1-.41*t,1,1-.41*t);
    }
    for(let j=0;j<9;j++){
      const a=j*spiral,dx=sin(a),dz=cos(a),pitch=.2+.32*(j%2);
      const end=[lean+dx*1.71,h+pitch-.31,dz*1.71];
      rod(top,end,.053,shade,.12);
      for(let k=0;k<5;k++)for(const s of [-1,1]){
        const u=k/5;
        leaf(lean+dx*u*1.71,h+u*(pitch-.31),dz*u*1.71,a+s*.86,.759-.27*u,.128,.22-.59*u,j%2?sun:def.crown);
      }
    }
  }else{
    if(ice)gem(lean,h+.82,0,.55,1.34,.55,def.crown);
    else{
      part(geo('ico',1,1),shade,lean,h+.32,0,w*1.57,depth,w*1.49);
      part(geo('ico',1,1),def.crown,lean,h+.82,0,w*1.25,depth*.87,w*1.24);
    }
  }
  // Alternar os lados ao amadurecer impede que um fruto troque de lugar após a colheita.
  for(let i=0;i<n;i++){
    const sector=i%2?Math.ceil(n/2)+(i-1)/2:i/2;
    const a=sector*TAU/n+.24,dx=sin(a),dz=cos(a),u=sector/(n-1);
    const radius=palm?.392:r*(1+.081*cos(3*a)-u*rise*.55);
    const x=lean+radius*dx,z=radius*dz,y=h+.163*sin(a*2+.7)+(u-.5)*rise*1.51;
    const color=blend(def.crown,i%2?sun:shade,.54);
    if(!palm){
      const elbow=[mid[0]+dx*r*.46,h*.68+.19*sin(a),dz*r*.46];
      rod(mid,elbow,.14,bark,.63);rod(elbow,[x,y,z],.098,bark,.47);
      if(ice){
        for(let k=-1;k<=1;k++){
          const crystal=gem(x+k*.285*dz,y+.36,z-k*.285*dx,.342,k?.659:depth,.35,k?sun:color);
          crystal.rotation.set(dz*.24,0,k*.44-.26*dx);
        }
      }else{
        const tuft=part(geo('ico',1,1),color,x,y+.23,z,w,depth,w*.935);
        tuft.rotation.set(.11*cos(a),a,.15*sin(a));
        for(let k=0;k<3;k++){
          const b=a+k*2.09;
          part(geo('ico',1,0),k===1?sun:def.crown,x+sin(b)*w*.39,y+.32+depth*.45,z+cos(b)*w*.39,w*.65,depth*.635,w*.61);
          leaf(x+dx*w*.56,y+.26,z+dz*w*.56,a+(k-1)*.88,.662,.161,.49-.17*k,sun);
        }
        if(willow||type==='cherry'){
          for(let s of [-1,1]){
            const xx=x+.34*dz*s,zz=z-.34*dx*s;
            rod([xx,y+.23,zz],[xx+.26*dx,y-.74,zz+.26*dz],.034,shade,.22);
            for(let k=0;k<4;k++){
              leaf(xx+.06*k*dx,y+.176-k*.22,zz+.06*k*dz,a+s*.59,.538,.12,willow?-.84:-.52,k%2?sun:color);
              if(!willow)gem(xx+.06*k*dx,y+.11-k*.23,zz+.06*k*dz,.108,.114,.114,k%2?0xffdcdc:0xfa6aab);
            }
          }
        }
        if(type==='ringfig'||type==='starfruit')for(let k=0;k<6;k++)
          leaf(x,y+.49,z,a+k*TAU/6,.968,.22,.37,k%2?sun:color);
      }
    }
    const anchor=[x+dx*w*.736,y+(palm?-.29:.043-depth*.39),z+dz*w*.736];
    rod(palm?top:[x,y,z],anchor,.05,bark,.55);
    leaf(...anchor,a+.85,.383,.117,.254,sun);
    if(g>=1&&i<fruits)addRipeFruit(group,type,anchor,a,i);
    else if(g>.4&&!palm&&!ice){
      const [bx,by,bz]=anchor;
      for(let j=0;j<5;j++)part(geo('ico',1,0),type==='pomegranate'?0xff7051:0xffead0,bx+sin(j*1.257)*.092,by,bz+.089*cos(j*1.257),.089,.065,.084);
      gem(bx,by+.046,bz,.061,.054,.061,0xffb622);
    }
  }
}
