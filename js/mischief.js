import * as THREE from 'three';
import {geo,mat} from './world.js';
import {cachedMerged,vcMat} from './optimize.js';

export const tricks={
  crab:{name:'Caranguejo do contra',desc:'Esquerda e direita trocam de lado. A mira continua livre.',duration:11,color:'#ff897a'},
  honey:{name:'Bota de mel',desc:'Gruda os pés no chão e corta a velocidade pela metade. No ar, vale correr.',duration:12,color:'#ffcf54'},
  skate:{name:'Pinguim no sabão',desc:'Os pés deslizam nas curvas. Pule para frear.',duration:12,color:'#7cdffc'},
  frog:{name:'Sapo da Lua',desc:'Pulos mais altos e demorados, com pouca tração no ar.',duration:13,color:'#87ebac'},
  traffic:{name:'Fiscal de patos',desc:'O pato alterna o sinal. No vermelho, só dá para andar bem devagar.',duration:13,color:'#fcb05d'},
  snail:{name:'Caracol a jato',desc:'Alterna arrancadas e passos de lesma a cada dois segundos.',duration:12,color:'#efa3ec'}
};
for(const d of Object.values(tricks))d.group='Armadilhas';
const dark=0x211d38,white=0xfff6de,red=0xfb443d,orange=0xff912e,green=0x64da64;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

// Os seis mascotes reutilizam a mesma geometria entre ativações.
function model(g,id){
  const part=(shape,col,x,y,z,sx=1,sy=1,sz=1,rz=0)=>{
    const o=new THREE.Mesh(shape,mat(col));o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.z=rz;g.add(o);return o;
  };
  const ball=(...a)=>part(geo('sph',1,12,9),...a);
  const pipe=(c,x,y,z,w,h,r=0)=>part(geo('cyl',w,w,h,12),c,x,y,z,1,1,1,r);
  const eye=(x,y,z,r=.105)=>{
    ball(white,x,y,z,r,r*1.15,r);
    ball(dark,x,y,z+r*.66,r*.76,r*.91,r*.55);
    ball(0xffffff,x-r*.25,y+r*.32,z+r*1.16,r*.25,r*.25,r*.16);
  };
  const hat=(x,y,z,c)=>{pipe(c,x,y,z,.32,.07);pipe(c,x,y+.13,z,.21,.24);pipe(orange,x,y+.08,z,.22,.06);};
  if(id==='crab'){
    ball(red,0,.45,0,.62,.36,.46);ball(0xff9966,0,.37,.21,.43,.24,.29);
    for(const s of [-1,1]){
      for(let i=0;i<3;i++)pipe(red,s*(.38+.106*i),.24,.26-i*.23,.065,.45,s*.92);
      pipe(red,s*.65,.57,.1,.083,.57,-s*.92);
      ball(red,s*.87,.78,.1,.26,.25,.19);
      ball(red,s*1.02,.96,.1,.12,.24,.16,-s*.24);ball(red,s*.75,.94,.1,.1,.15,.15,s*.5);
      pipe(0xea4435,.22*s,.79,0,.066,.29);eye(s*.22,.95,.02,.16);
    }
    ball(dark,0,.44,.5,.107,.065,.03);hat(0,1.15,-.1,0x2d60c3);
  }else if(id==='honey'){
    for(let i=0;i<3;i++){
      pipe(0xbd642c,0,.18+i*.2,0,.55,.2);pipe(0xffb045,0,.23+i*.2,0,.56,.12);
    }
    pipe(0xff9808,0,.75,0,.57,.09);
    for(let i=0;i<7;i++)ball(0xff9900,.52*Math.sin(i),.69,.52*Math.cos(i),.106,.14+i%3*.08,.105);
    ball(0xffce39,0,1.08,0,.41,.36,.41);
    pipe(0x55334b,0,1.01,0,.41,.128);
    for(const s of [-1,1]){
      ball(0xa8ebff,.35*s,1.42,0,.21,.36,.085,-s*.69);
      eye(.142*s,1.15,.365,.087);ball(0xff7b63,s*.25,1.04,.316,.064,.04,.045);
    }
  }else if(id==='skate'){
    ball(0x252e59,0,.66,0,.495,.65,.42);
    ball(white,0,.56,.16,.4,.49,.34);ball(0x252e59,0,1.23,0,.46,.43,.411);
    for(const s of [-1,1]){
      ball(0x8adefc,s*.245,.074,.09,.162,.066,.59);
      ball(orange,s*.245,.17,.13,.162,.104,.235);
      ball(0x252e59,s*.51,.75,-.04,.14,.43,.18,s*.87);
      ball(white,s*.14,1.24,.29,.21,.24,.16);eye(.141*s,1.26,.405,.081);
    }
    pipe(0xe44462,0,.924,0,.48,.137);ball(orange,0,1.121,.434,.134,.078,.144);
    pipe(0xcc3056,0,1.57,0,.376,.136);ball(red,0,1.63,0,.31,.181,.3);ball(white,0,1.85,0,.124,.124,.124);
  }else if(id==='frog'){
    ball(green,0,.43,0,.47,.46,.43);ball(white,0,.41,.179,.346,.371,.312);
    ball(green,0,.967,0,.66,.42,.51);
    for(const s of [-1,1]){
      ball(green,.39*s,1.23,0,.271,.269,.24);eye(.39*s,1.28,.15,.185);
      ball(green,.436*s,.29,.05,.21,.319,.312,-s*.52);
      for(let i=0;i<3;i++)ball(green,(.27+.139*i)*s,.112,.421,.09,.062,.148);
      ball(0xff9e97,.429*s,.952,.39,.091,.062,.044);
    }
    ball(dark,0,.91,.506,.211,.072,.026);ball(0xff647e,0,.867,.525,.113,.033,.025);
    for(let i=-1;i<=1;i++)part(geo('cone',.095,.26,6),0xffbd20,.137*i,1.49,0,1,1,1,-i*.27);
  }else if(id==='traffic'){
    ball(0xffcc37,0,.49,0,.441,.434,.474);ball(0xffce46,0,1.03,0,.426,.39,.4);
    for(const s of [-1,1]){
      eye(s*.177,1.088,.34,.084);ball(orange,s*.209,.107,.14,.191,.107,.26);
      ball(0xe99023,s*.409,.6,0,.15,.3,.23,-s*.49);
    }
    ball(orange,0,.94,.432,.25,.092,.208);hat(0,1.378,0,dark);
    pipe(dark,.7,.654,0,.044,1.23);part(geo('box',.41,.82,.28),dark,.7,1.348,0);
    for(let i=0;i<2;i++)ball(0x553348,.7,1.168+.363*i,.118,.147,.147,.08);
  }else{
    ball(0xf394ac,0,.23,.05,.439,.243,.81);
    ball(0xf16bb5,0,.68,.423,.364,.5,.294);
    ball(0x8362d9,0,.762,-.21,.536,.533,.538);
    for(const s of [-1,1]){
      pipe(0xf394ac,s*.19,1.199,.438,.053,.386,-s*.32);
      eye(.25*s,1.404,.438,.147);
      for(let i=0;i<2;i++)part(geo('tor',.32-i*.19,.042,6,26),0xffb233,.45*s,.757,-.216).rotation.y=Math.PI/2;
      pipe(orange,.43*s,.532,-.556,.146,.609).rotation.x=Math.PI/2;
    }
    ball(dark,0,.698,.717,.136,.048,.02);
  }
}
export function stageTrick(kind,g,camera){
  const mascot=cachedMerged('trick-'+kind,root=>model(root,kind));
  const actors=[];
  for(const side of [-1,1]){
    const o=new THREE.Mesh(mascot,vcMat);g.add(o);
    let signal;
    if(kind==='traffic'){
      signal=new THREE.Mesh(geo('sph',.131,12,9),mat(green));o.add(signal);
    }
    actors.push({o,side,signal});
  }
  const dir=new THREE.Vector3(),focus=new THREE.Vector3();
  const animate=t=>{
    camera.getWorldDirection(dir);dir.y=0;
    if(dir.lengthSq()<.001)dir.set(0,0,-1);dir.normalize();
    focus.copy(camera.position).addScaledVector(dir,4.9);focus.y=.24;
    if(!t||reduced.matches||focus.distanceToSquared(g.position)>144)g.position.copy(focus);
    else g.position.lerp(focus,1-Math.exp(-4*Math.max(0,t-last)));
    last=t;g.rotation.y=Math.atan2(-dir.x,-dir.z);
    for(const {o,side,signal} of actors){
      const wave=reduced.matches?0:Math.sin(t*(kind==='snail'?8:4)+side),hop=Math.abs(wave);
      const h=kind==='frog'?1.45:kind==='honey'?.42:kind==='skate'?0:.115;
      const sideSpace=Math.min(2.1,Math.max(.97,camera.aspect*1.4));
      o.position.set(side*sideSpace+.35*wave,h*hop,reduced.matches?0:.25*Math.cos(t*2+side));
      o.rotation.set(0,-side*.27+.25*wave,.12*wave);
      const stretch=kind==='frog'?1+.16*wave:1;
      o.scale.set(1/Math.sqrt(stretch),stretch,1/Math.sqrt(stretch)).multiplyScalar(Math.min(1,.55+camera.aspect*.37));
      if(signal){
        const stop=t%3.6<1.75;
        signal.material=stop?stopLight:goLight;
        signal.position.set(.7,stop?1.531:1.168,.18);
      }
    }
  };
  const stopLight=mat(red,{emissive:red}),goLight=mat(green,{emissive:green});
  let last=0;
  return {animate,radius:4,height:1};
}

// Cada efeito dura apenas durante a brincadeira. Nenhum atributo do save é alterado.
export function movement(kind,t,grounded){
  switch(kind){
    case 'honey':return grounded?.48:1;
    case 'frog':return grounded?1:.56;
    case 'traffic':return t%3.6<1.75?.23:1;
    case 'snail':return t%4<2?.38:1.48;
    default:return 1;
  }
}
export function hint(kind,t){
  if(kind==='traffic')return t%3.6<1.75?'Sinal vermelho':'Sinal verde';
  if(kind==='snail')return t%4<2?'Modo lesma':'Modo turbo';
  return {crab:'Laterais invertidas',honey:'Pés grudados',frog:'Gravidade lunar',skate:'Piso escorregadio'}[kind];
}
