import * as THREE from 'three';
import {burst} from './effects.js';

const up=new THREE.Vector3(0,1,0),destination=new THREE.Vector3(),direction=new THREE.Vector3();
const ringCount=16,sides=10;
function flameMesh(){
  const position=[],index=[];
  for(let ring=0;ring<=ringCount;ring++){
    for(let i=0;i<sides;i++){
      const a=i*Math.PI*2/sides,u=ring/ringCount;
      position.push(Math.cos(a),u,Math.sin(a));
      if(ring<ringCount){
        const a=ring*sides+i,b=ring*sides+(i+1)%sides;
        index.push(a,b,a+sides,b,b+sides,a+sides);
      }
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));geo.setIndex(index);
  const material=new THREE.ShaderMaterial({
    uniforms:{clock:{value:0},strength:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending,
    vertexShader:`uniform float clock;uniform float strength;varying float v;varying float angle;
      void main(){v=position.y;angle=atan(position.z,position.x);
        float ripple=sin(18.*v-19.*clock+3.*angle);
        float radius=(.036+.20*pow(v,.78))*(1.+.19*ripple)*strength;
        vec3 p=vec3(position.x*radius,v,position.z*radius);
        p.x+=.05*v*sin(15.*v-clock*11.);p.z+=.04*v*sin(21.*v-clock*15.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float clock;uniform float strength;varying float v;varying float angle;
      void main(){float eddy=.5+.5*sin(25.*v-clock*18.+2.*sin(angle*3.+clock));
        vec3 c=mix(vec3(1.,.87,.35),vec3(1.,.13,.025),clamp(v+eddy*.25,0.,1.));
        gl_FragColor=vec4(c,(.42+.44*eddy)*strength*(1.-smoothstep(.82,1.,v)));}`
  });
  const mesh=new THREE.Mesh(geo,material);mesh.visible=false;mesh.frustumCulled=false;return mesh;
}

// Local +Z is forward. The owner controls the root, including terrain height.
const {sin,cos,PI}=Math, {damp,clamp,lerp,smoothstep}=THREE.MathUtils;
const black=0x171724, slate=0x303147, edge=0x51516a, ink=0x090915;
const ruby=0xa30f32, fire=0xff291b, gold=0xffac37;
const shell=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.14});
const light=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
const silk=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,
  roughness:.54,emissive:0x50000a,emissiveIntensity:.42});

function joint(parent,name,x=0,y=0,z=0){
  const g=new THREE.Group();
  g.name=name;g.position.set(x,y,z);parent.add(g);return g;
}
function mesh(parent,geo,material){
  const m=new THREE.Mesh(geo,material);
  m.castShadow=material!==light;m.userData.ownedGeometry=true;
  parent.add(m);return m;
}

// Batch the solid and luminous details of each moving part independently.
function part(parent){
  const batches=new Map();
  function add(g,color,material){
    if(!batches.has(material))batches.set(material,{p:[],n:[],c:[],i:[]});
    const {p,n,c,i}=batches.get(material),base=p.length/3;
    const {position,normal}=g.attributes,tint=new THREE.Color(color);
    for(let j=0;j<position.count;j++){
      p.push(position.getX(j),position.getY(j),position.getZ(j));
      n.push(normal.getX(j),normal.getY(j),normal.getZ(j));
      c.push(tint.r,tint.g,tint.b);
    }
    for(const id of g.index.array)i.push(base+id);
    g.dispose();
  }
  function oval(color,x,y,z,w,h,d,rx=0,ry=0,rz=0,material=shell){
    const steps=w>.2||h>.25?24:12;
    const g=new THREE.SphereGeometry(1,steps,steps*2/3);
    g.scale(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    add(g,color,material);
  }
  // Swept, tapering curves for horns, spines, veins and wing fingers.
  function arc(color,points,r,end=.001,material=shell){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    const steps=points.length*3,sides=r>.03?10:6;
    const g=new THREE.TubeGeometry(curve,steps,1,sides,false);
    const {position:p,normal:n}=g.attributes;
    for(let i=0;i<=steps;i++){
      const center=curve.getPointAt(i/steps),radius=lerp(r,end,i/steps);
      for(let j=i*(sides+1);j<(i+1)*(sides+1);j++)
        p.setXYZ(j,center.x+radius*n.getX(j),center.y+radius*n.getY(j),center.z+radius*n.getZ(j));
    }
    g.computeVertexNormals();add(g,color,material);
  }
  function finish(){
    for(const [material,{p,n,c,i}] of batches){
      const geo=new THREE.BufferGeometry();
      for(const [name,a] of [['position',p],['normal',n],['color',c]])
        geo.setAttribute(name,new THREE.Float32BufferAttribute(a,3));
      geo.setIndex(i);mesh(parent,geo,material);
    }
  }
  return {oval,arc,finish};
}

function face(body){
  const head=joint(body,'Head',0,.54,.48), jaw=joint(head,'Jaw',0,-.105,.103);
  const mouth=joint(head,'Muzzle',0,-.127,.43),eyes=[],ears=[];
  const h=part(head),j=part(jaw);
  h.oval(black,0,.018,0,.381,.307,.315);
  h.oval(black,0,-.042,.263,.224,.126,.183);
  h.oval(ink,0,-.116,.268,.208,.053,.16);
  j.oval(slate,0,-.049,.153,.194,.081,.16);
  j.oval(0x590e25,0,.002,.163,.175,.041,.145);
  j.oval(0xe24c65,0,.019,.217,.122,.032,.081);
  for(const s of [-1,1]){
    h.oval(black,s*.227,-.069,.089,.148,.142,.183);
    h.oval(slate,s*.102,.014,.379,.054,.035,.044);
    h.oval(ink,s*.102,.022,.401,.035,.021,.03,0,0,-s*.32);
    h.arc(0xffebc5,[[s*.144,-.11,.358],[s*.14,-.152,.36],[s*.134,-.185,.352]],.023);
    // Swept crown horns, smaller cheek fins and ember seams.
    h.arc(slate,[[s*.205,.195,-.07],[s*.251,.348,-.158],[s*.27,.41,-.294],[s*.295,.505,-.385]],.095);
    h.arc(fire,[[s*.198,.28,-.077],[s*.226,.369,-.125],[s*.255,.402,-.22],[s*.27,.426,-.3]],.011,.001,light);
    for(let k=0;k<2;k++){
      const y=-.015-k*.087;
      h.arc(slate,[[s*.295,y,.012],[s*.383,y+.018,-.067],[s*(.454-.022*k),y+.062,-.188]],.065);
      h.arc(fire,[[s*.286,y-.042,.215],[s*.346,y-.024,.169],[s*.363,y+.008,.091]],.009,.002,light);
    }
    const ear=joint(head,'Ear',s*.293,.113,-.058),e=part(ear);
    e.arc(black,[[0,0,0],[s*.12,.079,-.068],[s*.232,.175,-.185]],.088);
    e.oval(ruby,s*.096,.073,-.012,.045,.125,.023,-.57,0,-s*.91);
    e.finish();ears.push({ear,s});

    const socket=joint(head,'Eye',s*.202,.05,.235);
    socket.rotation.y=s*.49;
    const lids=part(socket);
    lids.oval(ink,0,0,0,.14,.157,.062);
    lids.oval(0xff1328,0,0,.01,.124,.141,.061,0,0,0,light);
    lids.oval(0xff4931,0,-.018,.019,.112,.117,.06,0,0,0,light);
    lids.finish();
    const pupil=joint(socket,'Pupil'),p=part(pupil);
    p.oval(0x100b1c,-s*.01,.017,.048,.09,.115,.044,0,0,0,light);
    p.oval(0xfffefa,-.037,.074,.084,.032,.033,.014,0,0,0,light);
    p.oval(0xffedcb,.046,.003,.086,.013,.014,.009,0,0,0,light);
    p.finish();
    const brow=joint(head,'Brow',s*.196,.205,.185),b=part(brow);
    brow.rotation.y=s*.48;
    b.arc(slate,[[-s*.114,-.003,0],[0,.035,.008],[s*.144,-.02,-.017]],.032,.009);
    b.finish();eyes.push({socket,pupil,brow,s});
  }
  for(let i=0;i<3;i++){
    h.oval(slate,0,.209+i*.041,.217-i*.065,.053+i*.01,.069,.019,-.74);
  }
  h.oval(fire,0,.184,.252,.024,.043,.011,-.68,0,0,light);
  h.finish();j.finish();
  return {head,jaw,mouth,eyes,ears};
}

function torso(body){
  const b=part(body);
  b.oval(black,0,.008,-.064,.303,.31,.57,-.12);
  b.oval(black,0,.182,.269,.266,.419,.252,.43);
  b.oval(slate,0,.135,.364,.201,.347,.181,.43);
  for(let i=0;i<5;i++){
    const y=-.1+i*.102;
    b.oval(i%2?0x464259:0x39384c,0,y,.413+.47*y,.164-.009*i,.082,.056,.48);
  }
  for(let i=0;i<6;i++){
    const z=.27-i*.147,y=.3+.59*Math.max(0,z+.1)-.27*z*z;
    b.arc(slate,[[0,y-.075,z],[0,y+.052,z-.044],[0,y+.102,z-.112]],.065);
    b.arc(fire,[[0,y+.049,z-.012],[0,y+.082,z-.063],[0,y+.102,z-.111]],.01,.002,light);
  }
  for(const s of [-1,1]){
    b.arc(fire,[[s*.154,.37,.506],[s*.194,.238,.435],[s*.176,.17,.457],[s*.188,.085,.39],[s*.146,-.07,.385]],.014,.004,light);
    b.arc(fire,[[s*.277,.099,.099],[s*.303,.024,-.06],[s*.288,.067,-.165],[s*.279,-.017,-.25]],.012,.003,light);
    b.arc(fire,[[s*.3,.032,-.068],[s*.304,-.03,-.068],[s*.272,-.11,-.166]],.008,.002,light);
  }
  b.finish();
}

function paw(body,s,front){
  const hip=joint(body,front?'Shoulder':'Hip',s*(front?.182:.208),-.025,front?.245:-.335);
  const knee=joint(hip,'Hock',0,-.243,0),foot=joint(knee,'Paw',0,-.244,0);
  const a=part(hip),b=part(knee),c=part(foot);
  const r=front?.111:.146;
  a.oval(black,0,-.087,0,r,.193,r*1.1);
  a.oval(slate,s*r*.68,-.039,0,r*.42,.126,r*.83);
  a.arc(fire,[[s*r,-.013,r*.51],[s*r*1.108,-.051,0],[s*r,-.099,-r*.36]],.008,.002,light);
  b.oval(black,0,-.105,0,.088,.171,.097);
  c.oval(black,0,.012,.045,.115,.088,.148);
  for(let i=-1;i<=1;i++){
    const z=.137-.021*Math.abs(i);
    c.oval(slate,i*.068,-.012,z,.051,.059,.077);
    c.arc(0xb7abc1,[[i*.068,-.006,z+.04],[i*.07,-.015,z+.073],[i*.073,-.045,z+.098]],.023);
  }
  a.finish();b.finish();c.finish();
  return {hip,knee,foot,s,front};
}

function tailChain(body){
  const chain=[];
  let parent=body;
  for(let i=0;i<9;i++){
    const node=joint(parent,'Tail '+i,0,i?0:-.028,i?-.15:-.467);
    const r=.145-i*.014,b=part(node);
    b.arc(black,[[0,0,.022],[0,0,-.07],[0,0,-.178]],r,r-.015);
    b.oval(black,0,0,0,r,r,r);
    b.arc(slate,[[0,r*.69,-.048],[0,r+.043,-.084],[0,r+.08,-.155]],r*.32);
    for(const s of [-1,1])
      b.arc(fire,[[s*r*.87,r*.49,0],[s*(r-.006),r*.08,-.061],[s*(r-.014)*.87,(r-.014)*.49,-.15]],.008,.006,light);
    if(i===8){
      for(const s of [-1,1]){
        b.arc(ruby,[[0,0,-.09],[s*.058,.012,-.19],[0,.034,-.335]],.042);
        b.arc(fire,[[0,.034,-.091],[s*.048,.043,-.19],[0,.034,-.33]],.013,.002,light);
      }
    }
    b.finish();chain.push(node);parent=node;
  }
  return chain;
}

// One flexible surface per wing. The five spars share the membrane's
// vertices so that the trailing edge stays attached through the fold.
const columns=40,rows=10;
function wing(body,s){
  const g=new THREE.BufferGeometry(),idx=[],colors=[];
  for(let i=0;i<=columns;i++)for(let j=0;j<=rows;j++){
    const k=i*(rows+1)+j;
    if(i&&j)idx.push(k-rows-2,k-1,k,k-rows-2,k,k-rows-1);
    const v=j/rows,u=i/columns;
    const c=new THREE.Color(i%8===0||j===0?black:j===rows?ruby:0xe51a38);
    c.multiplyScalar(.48+.56*v+.18*sin(u*PI*5)**2);
    colors.push(c.r,c.g,c.b);
  }
  g.setIndex(idx);
  const p=new THREE.BufferAttribute(new Float32Array(colors.length),3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',p);g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const cloth=mesh(body,g,silk);cloth.frustumCulled=false;
  return (open,beat,glide,rest,flourish)=>{
    for(let i=0;i<=columns;i++){
      const u=i/columns,arch=sin(PI*u),scallop=sin(PI*5*u)**2;
      const span=1.57*u,fly=sin(beat-1.1*u)*(1-glide);
      const angle=.22+.32*arch+.7*fly+flourish;
      const chord=(.68+.43*arch-.14*scallop)*(1-u**5);
      for(let j=0;j<=rows;j++){
        const v=j/rows,fold=sin(PI*v),wrinkle=sin(beat*2-4*u-3*v);
        const x=.192+.145*arch+.079*v+rest*.054*fold;
        const y=.22+.162*arch-.138*u-v*(.23+rest*.17)*(1-u**4);
        const z=.14-.924*u-v*.25*(1-u);
        const ripple=fold*(.077+.026*wrinkle)+v*.061*wrinkle*(1-glide);
        const xx=.185+span*cos(angle)-.12*v*chord;
        const yy=.21+span*sin(angle)+ripple-.26*v*chord-.21*scallop*v**3*(1-u**5);
        const zz=.14+.23*arch-.41*u*u-v*chord;
        p.setXYZ(i*(rows+1)+j,s*lerp(x,xx,open),lerp(y,yy,open),lerp(z,zz,open));
      }
    }
    p.needsUpdate=true;g.computeVertexNormals();
  };
}

export function makeDragon(){
  const pet=new THREE.Group(),body=joint(pet,'Spine');
  torso(body);
  const flame=flameMesh();pet.add(flame);
  flame.userData.ownedGeometry=flame.userData.ownedMaterial=true;
  const rig={body,...face(body),tail:tailChain(body),wings:[],legs:[],flame,smoke:[]};
  for(const s of [-1,1]){
    rig.wings.push(wing(body,s));
    for(const f of [true,false])rig.legs.push(paw(body,s,f));
  }
  for(let i=0;i<9;i++){
    const m=new THREE.MeshBasicMaterial({color:i%3?0xda2442:0xff9c4b,transparent:true,depthWrite:false});
    const puff=mesh(rig.mouth,new THREE.IcosahedronGeometry(1,1),m);
    puff.userData.ownedMaterial=true;puff.castShadow=false;rig.smoke.push(puff);
  }
  pet.userData.pet={type:'dragon',rig,phase:0,beat:0,weights:{},still:0,elapsed:0};
  animateDragon(pet,0,0,0);
  return pet;
}

export function dragonBreath(pet,x,z){
  if(pet?.userData.pet.type==='dragon')pet.userData.pet.breath={x,z,age:0,pulse:0};
}

// Solve in the spine frame. The two leg segments rotate in opposite
// directions, keeping the toes level during stance and compression.
function stride(l,body,a,move,run,air,sit,rest){
  const {s,front,hip,knee,foot}=l;
  const offset=front?0:PI;
  const cycle=a+offset+(s>0?PI-run*2.5:0);
  const swing=sin(cycle),lift=Math.max(0,cos(cycle));
  const dz=move*(.144+.14*run)*swing+air*(front?.062:-.17)+sit*(front?.035:.216)+rest*.078;
  const h=.076+.126*move*lift+.22*rest+.25*air*(front?1:.55+.16*sin(a+s));
  const drop=Math.max(.105,body.position.y+hip.position.y-hip.position.z*sin(body.rotation.x)-h);
  const angle=Math.atan2(-dz,drop)-body.rotation.x;
  const reach=clamp(Math.hypot(drop,dz)/.487,.42,1.1);
  const bend=(front?1:-1)*Math.acos(Math.min(1,reach));
  hip.scale.y=Math.max(1,reach);
  hip.rotation.x=angle+bend;knee.rotation.x=-2*bend;
  foot.rotation.x=-angle+bend-body.rotation.x+.21*move*lift+.42*air;
}

const muzzle=new THREE.Vector3();
export function animateDragon(pet,dt,t,pace){
  const d=pet.userData.pet,r=d.rig,{body,head,jaw,flame}=r,b=d.breath;
  d.still=(pace>.04||b)?0:d.still+dt;
  const mode=d.mood||(b?'breath':pace>.87?'fly':d.still>52?'sleep':d.still>19?'pet':'idle');
  if(d.last!==mode){d.last=mode;d.elapsed=0;}
  const u=d.elapsed+=dt;
  function weight(k,on,speed=6){
    return d.weights[k]=damp(d.weights[k]||0,on?1:0,speed,dt);
  }
  const rest=weight('sleep',mode==='sleep',3),sad=weight('sad',mode==='sad');
  const joy=weight('pet',mode==='pet'),eat=weight('eat',mode==='eat');
  const sneeze=weight('sneeze',mode==='sneeze'),jump=weight('jump',mode==='jump');
  const glide=weight('glide',mode==='glide'),fly=weight('fly',mode==='fly'||mode==='glide',4);
  const spread=weight('spread',mode==='spread',5);
  const step=d.mood?({walk:.32,trot:.63,run:1}[mode]||0):pace;
  const move=d.move=damp(d.move||0,Math.min(1,step*2.6)*(1-fly),8,dt);
  const run=smoothstep(step,.61,1),sit=joy+.55*sad;
  const a=d.phase+=dt*(5+step*11),beat=d.beat+=dt*(9+joy*4);
  const pulse=(at,width)=>Math.exp(-(((u-at)/width)**2));
  const hop=jump*clamp(1-((u-.88)/.48)**2,0,1);
  const crouch=jump*(pulse(.29,.147)+pulse(1.42,.124))+.75*fly*pulse(.22,.13);
  const sneezeKick=sneeze*pulse(1.14,.11),inhale=sneeze*pulse(.76,.34);
  const breath=sin(t*(2.95-rest*1.42));
  const aiming=b?clamp(Math.min(b.age/.48,(1.8-b.age)/.3),0,1):0;
  const flight=d.flight=damp(d.flight||0,mode==='fly'?smoothstep(u,.24,.84):mode==='glide'?1:0,mode==='land'?5:9,dt);
  const landing=mode==='land'?pulse(.68,.17):0;
  const lift=flight*(.72+.091*sin(beat-.92)*(1-glide))+.76*hop;
  const bob=move*(.035+.041*run)*sin(a*2-.7);
  body.position.set(.025*move*sin(a),.555+.009*breath+bob+lift-.135*(crouch+landing)-.146*sit-.225*rest,0);
  body.rotation.set(-.22*sit+.14*flight+.085*run*move*cos(a)-.27*hop*cos(u*3.3-1)+.14*landing,
    .121*sin(a)*move-.44*rest,.049*sin(a-.62)*move+.037*sin(t*3)*flight);
  body.scale.set(1+.04*crouch,1+.026*breath-.07*crouch+.028*hop,1+.034*move*cos(a));
  head.position.set(.31*rest,.54-.39*eat-.17*sad-.423*rest+.021*move*sin(a*2-1.59),.48+.154*eat-.15*rest);
  const look=(1-move)*(1-rest)*(1-aiming)*(1-eat)*(1-spread);
  head.rotation.set(.052*sin(2*t)-body.rotation.x*.72+.68*eat+.29*sad+.13*rest-.17*joy
    -.39*inhale+.71*sneezeKick+aiming*.28,
    .432*look*sin(t*1.41)+1.34*rest+.29*sneeze*sin(24*u)*pulse(1.68,.27),
    .161*look*sin(2.06*t)+.14*joy+.18*rest);
  jaw.rotation.x=.056+.36*joy+.23*eat*(1+sin(17*t))+.57*inhale+.4*sneezeKick+.55*aiming;
  const blink=smoothstep(Math.abs((t+.96)%3.45-2.08),.015,.123);
  for(const {socket,pupil,brow,s} of r.eyes){
    socket.scale.y=.035+blink*(1-rest)*(.965+.089*sad)*(1-sneezeKick);
    pupil.position.x=.015*sin(1.41*t)*look;
    pupil.scale.x=1+.19*sad-.12*inhale;
    brow.rotation.z=-s*(.41*sad+.18*joy-.35*inhale);
  }
  for(const {ear,s} of r.ears)ear.rotation.z=s*(.1*sin(4*t+s)+.25*pulse(1.75,.16)-.7*sad-.45*rest-.17*sneezeKick);
  const opening=clamp(fly+.35*hop+.25*joy+spread+.057*eat*(1+sin(19*t))+(mode==='land'?1-smoothstep(u,0,.81):0),0,1);
  for(const fold of r.wings)fold(opening,beat,Math.min(1,glide+spread+landing),rest,.54*fly*pulse(.3,.21)+.6*landing);
  for(const l of r.legs)stride(l,body,a,move,run,flight+hop,sit,rest);
  for(let i=0;i<r.tail.length;i++){
    const k=r.tail[i],wave=sin(a*.69-i*.48);
    k.rotation.y=.028*i/8*sin(3*t-i*.59)+.14*move*wave+.19*joy*sin(10*t-i*.44)
      +.086*flight*sin(4*t-i*.61)-(rest+.84*sad)*(i<3?.7:.235);
    const curl=clamp(rest+sad,0,1);
    k.rotation.x=lerp((i===0?-.61:i<5?.109:.077)*(1-flight)+.044*flight*wave+.029*joy,
      i===0?-.53:i<4?.022:0,curl);
  }
  r.smoke.forEach((m,i)=>{
    const v=(u-1.1-i*.027)/.62;
    m.visible=mode==='sneeze'&&v>=0&&v<1;
    if(!m.visible)return;
    m.position.set(.19*sin(i*4)*v,v*(.26+.11*cos(i)),v*(.64+.034*i));
    m.scale.setScalar(i%3?.016+.084*v:.023);m.material.opacity=(1-v)*.8;
  });
  flame.visible=false;
  if(!b)return;
  b.age+=dt;
  if(b.age>=1.8){d.breath=null;return;}
  const angle=Math.atan2(b.x-pet.position.x,b.z-pet.position.z)-pet.rotation.y;
  pet.rotation.y+=Math.atan2(sin(angle),cos(angle))*(1-Math.exp(-dt*14));
  destination.set(b.x,.55,b.z);
  r.mouth.getWorldPosition(muzzle);
  if(b.age<.60||b.age>1.46)return;
  const strength=Math.min(1,(b.age-.60)/.18,(1.46-b.age)/.18);
  flame.position.copy(muzzle);pet.worldToLocal(flame.position);
  direction.copy(destination);pet.worldToLocal(direction).sub(flame.position);
  flame.scale.y=Math.max(.01,direction.length()*Math.min(1,(b.age-.60)/.14));
  flame.quaternion.setFromUnitVectors(up,direction.normalize());
  flame.material.uniforms.clock.value=b.age;flame.material.uniforms.strength.value=strength;
  flame.visible=true;
  b.pulse-=dt;
  if(b.pulse<=0){
    b.pulse=.075;
    burst(b.x,.5,b.z,0xff6c25,4,1,1.8);
    burst(muzzle.x,muzzle.y,muzzle.z,0xffc44c,2,.25,.55);
  }
}
