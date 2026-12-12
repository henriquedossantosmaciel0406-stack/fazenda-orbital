import * as THREE from 'three';
import {geo,mat,makeLabel} from './world.js';
import {mergeGroupStatic} from './optimize.js';

const tau=Math.PI*2,{sin,cos}=Math;
export const posts=[
  {key:'mill',name:'Moinho do Poente',x:67,z:-49,accent:'#ffbb68',seed:'pitaya',note:'Entre os campos dourados, o moinho transforma vento em energia.'},
  {key:'lake',name:'Lago dos Lótus',x:-66,z:69,accent:'#83ffdd',seed:'bluebell',note:'As carpas nadam entre os lótus e os juncos.'},
  {key:'dome',name:'Mirante de Órion',x:76,z:78,accent:'#d1b4ff',seed:'cocoa',note:'No alto da cúpula, um telescópio segue a órbita dos planetas.'}
];
export function reserve(x,z){
  return posts.some(p=>Math.hypot(x-p.x,z-p.z)<19||
    (x*p.x>0&&Math.abs(x)<Math.abs(p.x)&&Math.abs(z-p.z-2*sin(x*.136))<3.65));
}

const cream=0xffedbf,clay=0xdc6046,night=0x324563,wood=0x875044,gold=0xffbf51,sea=0x3bafab;
const block=new THREE.BoxGeometry(1,1,1);
function piece(p,g,c,x,y,z,w=1,h=1,d=1){
  const m=new THREE.Mesh(g,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);
  m.castShadow=m.receiveShadow=true;p.add(m);return m;
}
const box=(p,c,...args)=>piece(p,block,c,...args);
const stone=(p,c,...args)=>piece(p,geo('ico',1,1),c,...args);
const disk=(p,c,x,y,z,r,h,ratio=1)=>piece(p,geo('cyl',ratio,1,1,24),c,x,y,z,r,h,r);
function ring(p,c,y,r,t){
  const m=piece(p,geo('tor',r,t,6,32),c,0,y,0);
  m.rotation.x=Math.PI/2;return m;
}
function pivot(scene,x,y,z){
  const joint=new THREE.Group();joint.position.set(x,y,z);joint.userData.animated=true;scene.add(joint);return joint;
}

function mill(g,scene,p){
  disk(g,cream,0,4,0,3.72,8,.72);
  disk(g,wood,0,.48,0,3.81,.85,.96);
  for(const h of [2.93,5.97,7.96])disk(g,wood,0,h,0,3.95-h*.128,.27);
  for(let j=0;j<12;j++){
    const a=j*tau/12;
    box(g,wood,3.22*sin(a),4.25,3.22*cos(a),.19,7.73,.18).rotation.set(-.139,a,0,'YXZ');
    for(let k=0;k<2;k++){
      const u=a+.249,r=3.196-k*.4;
      box(g,night,r*sin(u),4.35+k*2.59,r*cos(u),.79,1.28,.159).rotation.y=u;
      box(g,gold,(r+.09)*sin(u),4.35+k*2.59,(r+.09)*cos(u),.55,.99,.08).rotation.y=u;
    }
  }
  disk(g,clay,0,9.69,0,3.84,3.74,.04);
  disk(g,0xff9f52,0,9.44,0,2.52,.21,.88);
  disk(g,wood,0,12,0,.084,2);
  box(g,clay,.89,12.45,0,1.87,.856,.091);
  const rotor=pivot(scene,p.x,6.76,p.z+4.17);
  for(let j=0;j<4;j++){
    const a=tau*j/4;
    function vane(x,y,w,h,c,z){
      box(rotor,c,x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),z,w,h,.114).rotation.z=a;
    }
    vane(0,2.93,.197,5.86,wood,.02);
    vane(.704,3.74,1.33,4.13,cream,0);
    vane(1.386,3.76,.125,4.32,wood,.08);
    for(let k=0;k<6;k++)vane(.71,1.84+.754*k,1.45,.135,k===5?clay:0xc06c45,.093);
    vane(.71,5.29,1.28,.423,clay,.072);
  }
  stone(rotor,wood,0,0,0,.642,.642,1.45);
  stone(rotor,gold,0,0,.91,.349,.349,.95);
  for(const s of [-1,1])for(let j=0;j<8;j++){
    box(g,0xc68938,s*(6+j*.88),.018,-3,.753,.096,12);
    for(let k=0;k<13;k++){
      const x=s*(6+j*.88),z=2.84-k*.96,y=.96+.18*sin(k+j);
      box(g,0xaeb542,x,y*.5,z,.087,y,.081);
      piece(g,geo('oct',1,0),k%3?gold:0xffe181,x,y,z,.268,.57,.226).rotation.z=.19*sin(k);
    }
  }
  mergeGroupStatic(rotor);return t=>rotor.rotation.z=-.436*t;
}
function lake(g,scene,p){
  for(const [i,color] of [0xe7c684,0x78debd,0x3cbbc1,0x3e97ba].entries())
    disk(g,color,0,.018+i*.033,0,[11.4,10,9.55,7.95][i],.055);
  for(let j=0;j<36;j++){
    const a=j*tau/36,x=10*sin(a),z=10*cos(a);
    if(Math.abs(x)<9.2){
      stone(g,j%3?0xa7a6b0:0xc2c3a4,x,.16,z,.96,.48+.29*sin(7*a),.69);
      for(let k=0;k<3;k++)box(g,0x45985b,x+.17*k,.68,z,.097,1.23+.25*k,.1).rotation.z=.25*(k-1);
    }
    if(j%3===0){
      const r=6.87+.42*sin(j),u=r*sin(a),v=r*cos(a);
      disk(g,0x48a771,u,.196,v,1.037,.109);
      for(let k=0;k<9;k++){
        const b=k*tau/9;
        stone(g,k%2?0xff9cab:0xffdbde,u+.284*sin(b),.424,v+.284*cos(b),.21,.18,.418).rotation.set(-.44,b,0,'YXZ');
      }
      stone(g,gold,u,.564,v,.206,.185,.206);
    }
  }
  const fish=pivot(scene,p.x,0,p.z);
  for(let k=0;k<6;k++){
    const a=tau*k/6,r=3.2+1.26*sin(k*4);
    const body=new THREE.Group();body.rotation.y=a;body.position.set(r*sin(a),.168,r*cos(a));fish.add(body);
    stone(body,k%2?cream:clay,0,0,0,.784,.085,.23);
    stone(body,k%2?clay:cream,.32,.036,0,.222,.067,.199);
    for(const side of [-1,1])stone(body,clay,-.806,.017,.113*side,.342,.066,.122).rotation.y=side*.42;
  }
  for(let j=0;j<10;j++)box(g,j%2?0xd69762:0xeaab71,0,.297,5.62+j*.744,3.4,.21,.691);
  for(let x of [-1.62,1.62])for(let z of [5.62,9.34,12.17])disk(g,wood,x,.52,z,.148,1.15);
  mergeGroupStatic(fish);return t=>fish.rotation.y=.306*t;
}
function dome(g,scene,p){
  disk(g,night,0,.56,0,5.59,1.12,.923);disk(g,cream,0,3.48,0,4.58,5.46);
  for(let j=0;j<16;j++){
    const a=j*tau/16;
    box(g,night,4.49*sin(a),3.52,4.49*cos(a),1.288,3.62,.22).rotation.y=a;
    box(g,sea,4.616*sin(a),3.56,4.616*cos(a),.981,3.22,.18).rotation.y=a;
  }
  for(let i=0;i<3;i++)disk(g,i===1?gold:night,0,5.8+i*.278,0,5.1,.28);
  stone(g,0x7375c4,0,6.46,0,4.78,4.4,4.78);
  for(let k=0;k<3;k++)ring(g,0xe5a7ef,7.2+k*1.37,[4.62,4.03,2.64][k],.098);
  const telescope=pivot(scene,p.x,8.19,p.z);
  const tube=new THREE.Group();tube.rotation.x=1.018;telescope.add(tube);
  for(const [y,r,h,color] of [[4,1.264,5.71,night],[5,1.39,.69,gold],[7,1.551,1.46,cream],[7.91,1.638,.524,gold],[8.22,1.401,.186,0x60f1de]])disk(tube,color,0,y,0,r,h);
  for(let k=0;k<3;k++){
    const a=k*2.095;
    const orbit=ring(telescope,0xefa651,4.21,2.32+k*.611,.065);orbit.rotation.set(1.17,a,.29);
    stone(telescope,[sea,gold,clay][k],sin(a)*(2.32+k*.611),4.21,cos(a)*(2.32+k*.611),.541,.541,.541);
  }
  mergeGroupStatic(telescope);return t=>telescope.rotation.y=-.642+.94*sin(t*.119);
}
export function buildDistricts(scene,world){
  const motions=[];
  for(const [i,p] of posts.entries()){
    const g=new THREE.Group();g.name=p.name;g.position.set(p.x,0,p.z);scene.add(g);
    motions.push([mill,lake,dome][i](g,scene,p));
    if(i!==1)world.colliders.push({x:p.x,z:p.z,radius:i===0?3.85:5.56});
    else world.colliders.push({x:p.x,z:p.z,radius:5.17});
    const sign=makeLabel(p.name,p.accent,6.6,1.15);sign.position.set(0,i===1?3:3.8,i===1?6:6.08);g.add(sign);
    for(let j=0;j<26;j++){
      const a=tau*j/26,x=sin(a)*15.5,z=cos(a)*15.5;
      if(Math.abs(z)<4.21||Math.abs(x)<3.85)continue;
      const hue=[0x9abe4f,0x3f9e88,0x8383ce][i];
      stone(g,hue,x,.421,z,1.86,1.04,1.68);
      for(let k=0;k<4;k++){
        const b=k*1.58,bx=x+.89*sin(b),bz=z+.92*cos(b);
        for(let l=0;l<5;l++)piece(g,geo('ico',1,0),[gold,0xff90bd,0xf8c4ff][i],
          bx+.162*sin(l*1.257),1.314,bz+.162*cos(l*1.257),.143,.125,.161);
        piece(g,geo('ico',1,0),cream,bx,1.423,bz,.141,.141,.141);
      }
    }
    const path=new THREE.Group();scene.add(path);
    for(let j=0;j<Math.floor((Math.abs(p.x)-16)/1.55);j++){
      const x=(8+j*1.55)*Math.sign(p.x),z=p.z+2*sin(x*.136);
      if(Math.abs(x-p.x)<(i===1?10:5))break;
      box(path,j%2?0xe7bb82:0xeccc9e,x,.035,z,1.62,.058,3.54).rotation.y=-.264*cos(x*.136);
      for(let s of [-1,1])stone(path,0xae956e,x,.061,z+s*1.897,.654,.117,.206);
    }
  }
  // Chegada à vila, do limite da fazenda à estrada.
  const lane=new THREE.Group();scene.add(lane);
  for(let k=0;k<19;k++)box(lane,k%2?0xd3ad83:0xe8c699,-8-k*1.41,.054,25,1.35,.083,3.35);
  for(let k=0;k<7;k++)box(lane,0xe8c699,-33.34,.054,23-k*1.22,3.28,.083,1.13);
  for(const x of [-10,10])for(const z of [23,27]){
    disk(lane,wood,x,1.64,z,.17,3.33);stone(lane,gold,x,3.36,z,.36,.47,.36);
  }
  // Escarpas distantes ao norte, separadas dos lotes dos visitantes.
  const ridge=new THREE.Group();scene.add(ridge);
  for(let i=0;i<20;i++){
    const x=-175+i*18,z=-258-31*cos(i*3.53),h=36+22*sin(3.81*i)+10*cos(i);
    const radius=21+14*(1+sin(4*i))*.5;
    const rock=piece(ridge,geo('cyl',.34,1,1,7),[0x7a86b5,0x8b83b7,0x587fa1][i%3],x,h*.5-8,z,radius,h,radius);
    rock.rotation.y=i*.47;
    piece(ridge,geo('cyl',.18,.43,1,7),0xc8e8f7,x,h-8,z,radius,h*.225,radius).rotation.y=i*.47;
  }
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const x=side*(43+j*19),z=-134-7*j,y=11+7*sin(j*23+side),r=4.6+1.76*cos(j);
    piece(ridge,geo('cyl',1,.13,1,8),0x756991,x,y-r*.671,z,r,r*1.346,r);
    piece(ridge,geo('cyl',.94,1,1,8),0x74bd85,x,y,z,r,.976,r);
    for(let k=0;k<3;k++){
      const xx=x+r*.59*sin(k*2.09),zz=z+r*.59*cos(k*2.09);
      disk(ridge,wood,xx,y+1.33,zz,.233,2.56);
      stone(ridge,k%2?0xf08dad:0x83ca66,xx,y+2.96,zz,1.68,1.77,1.53);
    }
    for(let k=0;k<4;k++)piece(ridge,geo('oct',1,0),0xaa96d7,x+r*.86*sin(k),y-r-1.63*k,z+2*cos(k),.53,.96,.57);
  }
  // Bordas de plantio com sarrafos, sinalização e uma passarela de entrada.
  const beds=new THREE.Group();scene.add(beds);
  for(const x of [-51.81,-12.22]){
    for(let k=0;k<18;k++){
      box(beds,k%2?0xf2bc77:0xda9857,x,.233,-3.91-k*2.398,.271,.16,2.34);
      if(k%3===0)box(beds,0x82523c,x,.387,-2.76-k*2.398,.34,.47,.29);
    }
  }
  for(let k=0;k<12;k++)box(beds,k%2?0xe5b373:0xd5a56f,-32,.214,-3.05-k*.554,2.85,.067,.51);
  for(let k=0;k<22;k++){
    const x=-50.8+k*1.789;
    if(x<-34||x>-30)box(beds,k%2?0xf1ba72:0xcc8f62,x,.24,-2.77,1.753,.135,.272);
  }
  for(const s of [-1,1]){
    const x=-32+s*3.95;
    disk(beds,wood,x,2.496,-10.4,.096,4.87);
    disk(beds,cream,x,4.52,-10.4,.13,.23);
    stone(beds,gold,x,5.025,-10.4,.205,.21,.205);
  }
  for(let i=0;i<12;i++){
    const a=(i+.5)/12,x=-35.96+7.92*a,y=4.779-2.6*a*(1-a);
    const ribbon=box(beds,0x563849,x,y,-10.4,.7,.039,.039);
    ribbon.rotation.z=(a-.5)*.65;
    piece(beds,geo('cone',.316,.645,3),[clay,gold,sea,cream][i%4],x,y-.321,-10.4).rotation.x=Math.PI;
  }
  const airship=pivot(scene,0,0,0);
  stone(airship,cream,0,0,0,6.8,2.79,2.81);
  for(let k=-2;k<=2;k++){
    const hoop=piece(airship,geo('tor',2.839*Math.sqrt(1-(k*2.14/6.81)**2),.124,5,24),k%2?clay:wood,2.14*k,0,0);
    hoop.rotation.y=Math.PI/2;
  }
  box(airship,wood,0,-3.396,0,4.264,1.584,2.08);
  for(let j=-1;j<=1;j++)for(const s of [-1,1])box(airship,gold,j*1.18,-3.28,s*1.056,.73,.785,.083);
  box(airship,clay,-5.67,1.7,0,2.56,2.867,.29).rotation.z=.48;
  mergeGroupStatic(airship);
  return t=>{
    for(const animate of motions)animate(t);
    airship.position.set(96*sin(.047*t),23+2*sin(.32*t),68*cos(.047*t));
    airship.rotation.set(.062*sin(.23*t),Math.atan2(68*sin(.047*t),96*cos(.047*t)),.047*sin(.32*t));
  };
}
