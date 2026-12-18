import * as THREE from 'three';
import { toonGradient } from './toon.js';

const ink=0x292138, milk=0xfff3d9, pink=0xf48b94, gold=0xffc556;
const sides=[-1,1], {sin,cos,PI}=Math, TAU=2*PI;
const material=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:toonGradient});
const ball=new THREE.SphereGeometry(1,16,12), bead=new THREE.SphereGeometry(1,10,8);
const V=THREE.Vector3;

// Bind pose axes are parallel. Author each piece in its joint's local space,
// then pack the entire animal into one indexed, vertex-coloured skin.
function sculpture(){
  const bones=[], origins=new Map(), pos=[], normals=[], colors=[], ids=[], weights=[], faces=[];
  const color=new THREE.Color();
  function joint(parent,name,x=0,y=0,z=0){
    const b=new THREE.Bone();
    b.name=name;
    b.position.set(x,y,z);
    if(parent)parent.add(b);
    const origin=b.position.clone();
    if(parent)origin.add(origins.get(parent));
    origins.set(b,origin);
    b.userData.index=bones.length;
    bones.push(b);
    return b;
  }
  function add(b,c,g,blend){
    const o=origins.get(b), first=pos.length/3;
    color.setHex(c);
    const {position:p,normal:n}=g.attributes;
    for(let i=0;i<p.count;i++){
      pos.push(p.getX(i)+o.x,p.getY(i)+o.y,p.getZ(i)+o.z);
      normals.push(n.getX(i),n.getY(i),n.getZ(i));
      colors.push(color.r,color.g,color.b);
      const w=blend ? blend[1](p.getX(i),p.getY(i),p.getZ(i)) : 0;
      ids.push(b.userData.index,blend ? blend[0].userData.index : 0,0,0);
      weights.push(1-w,w,0,0);
    }
    for(const i of g.index.array)faces.push(first+i);
  }
  function oval(b,c,x,y,z,w,h,d,rz=0,rx=0,ry=0,blend){
    const g=(Math.max(w,h,d)>.12?ball:bead).clone();
    g.scale(w,h,d).rotateZ(rz).rotateX(rx).rotateY(ry).translate(x,y,z);
    add(b,c,g,blend);
  }
  // Elliptical rings [x,y,z,radius,depth]. Keep the section frame
  // continuous around bends, including the return of the cat's hook.
  function sweep(b,c,rows,axis=[0,0,1],blend,N=10){
    const points=rows.map(r=>new V(...r)), vertices=[], indices=[];
    let ref=new V(...axis);
    for(let i=0;i<rows.length;i++){
      const tangent=points[Math.min(i+1,rows.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize();
      const u=ref.clone().cross(tangent).normalize();
      ref=tangent.clone().cross(u).normalize();
      const [,,,r,d=r]=rows[i];
      for(let j=0;j<N;j++){
        const a=TAU*j/N, p=points[i].clone().addScaledVector(u,r*cos(a)).addScaledVector(ref,d*sin(a));
        vertices.push(p.x,p.y,p.z);
        if(i){
          const k=(i-1)*N+j,l=(i-1)*N+(j+1)%N;
          indices.push(k,l,k+N,l,l+N,k+N);
        }
      }
    }
    const last=(rows.length-1)*N;
    for(let j=1;j<N-1;j++)indices.push(0,j+1,j,last,last+j,last+j+1);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    g.setIndex(indices); g.computeVertexNormals();
    add(b,c,g,blend);
  }
  function finish(root){
    const g=new THREE.BufferGeometry();
    for(const [key,values] of [['position',pos],['normal',normals],['color',colors]])
      g.setAttribute(key,new THREE.Float32BufferAttribute(values,3));
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ids,4));
    g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
    g.setIndex(faces);
    const mesh=new THREE.SkinnedMesh(g,material);
    mesh.name='Companion';
    mesh.add(bones[0]);
    root.add(mesh);
    mesh.bind(new THREE.Skeleton(bones));
    mesh.boundingSphere=new THREE.Sphere(new V(0,.5,0),1.65);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.userData.ownedGeometry=true;
    g.addEventListener('dispose',()=>mesh.skeleton.dispose());
  }
  return {joint,oval,sweep,finish};
}

// Head centre and radii, hip spacing, stride frequency (radians/sec).
const breeds={
  moth:   {fur:0x9c8af7,head:[.58,.225,.257,.251,.228],hips:[.102,.132],rate:14},
  panda:  {fur:0xc95836,head:[.581,.282,.33,.272,.251],hips:[.153,.221],rate:11},
  deer:   {fur:0xd9803d,head:[.777,.311,.236,.231,.239],hips:[.115,.226],rate:12},
  cat:    {fur:0x8496b3,head:[.635,.245,.292,.253,.249],hips:[.137,.191],rate:12},
  dog:    {fur:0xed9b47,head:[.558,.316,.304,.259,.256],hips:[.151,.255],rate:15},
  rabbit: {fur:0xd4c5ef,head:[.555,.234,.275,.255,.242],hips:[.126,.17],rate:10},
  fox:    {fur:0xeb6d32,head:[.631,.321,.287,.249,.252],hips:[.131,.212],rate:13},
  turtle: {fur:0x91cb79,head:[.303,.412,.22,.19,.215],hips:[.247,.222],rate:6},
  axolotl:{fur:0xffbacb,head:[.298,.319,.341,.198,.246],hips:[.146,.162],rate:9}
};
const clamp=x=>Math.min(1,Math.max(0,x));
const alongX=[1,0,0];

function face(m,p){
  const {oval,sweep,joint}=m,{type,head:h,spec:{fur,head:[,,w,H,d]}}=p;
  const cat=type==='cat', dog=type==='dog',fox=type==='fox',bun=type==='rabbit';
  oval(h,fur,0,0,0,w,H,d);
  const spacing=w*(p.low?.58:.475), eyeY=.014;
  const eyes=p.eyes=joint(h,'Blink',0,eyeY,0);
  const iris=cat?0x60d7bd:bun?0xb082ce:p.low?0x6fc9c7:0xe48c45;
  for(const s of sides){
    const x=s*spacing,z=d*Math.sqrt(1-(spacing/w)**2)-.004;
    if(type==='panda'){
      oval(h,milk,x*1.06,.032,z-.046,.107,.095,.055,-s*.28,0,s*.55);
      oval(h,0x582e3d,x*1.05,-.018,z-.02,.087,.065,.035,-s*.38,0,s*.5);
    }
    const r=type==='turtle'?.041:.052;
    const eye=joint(eyes,'Eye'+s,x,0,z);
    eye.userData.turn=s*.39;
    oval(eye,ink,0,0,0,r,r*1.2,.027);
    oval(eye,iris,0,-r*.47,.018,r*.66,r*.49,.011);
    oval(eye,ink,0,r*.09,.021,r*.76,r*.88,.011);
    oval(eye,0xffffff,-.014,.022,.032,.014,.016,.007);
    oval(eye,milk,.016,-.014,.031,.006,.006,.004);
    if(dog||fox)oval(h,milk,x,.101,z-.021,.046,.019,.014,-s*.26,0,s*.45);
    if(!fox&&!dog)oval(h,cat?0xf09491:p.low?0xf77e94:0xf39cb5,x*1.22,-.046,z-.027,.044,.019,.014,0,0,s*.64);
  }
  if(p.low){
    oval(h,type==='turtle'?0xdaf19e:0xffdae0,0,-.091,.061,w*.84,.105,d*.69);
    sweep(h,ink,[[-.09,-.016,d-.014,.005],[-.063,-.034,d-.006,.009],[0,-.043,d,.009],[.063,-.034,d-.006,.009],[.09,-.016,d-.014,.005]],[0,1,0]);
    for(const s of sides){
      oval(h,ink,s*.028,.005,d,.006,.006,.004);
      for(let j=0;j<3;j++)oval(h,milk,s*(.05+j*.036),H-.012-j*.011,.034+(j%2)*.024,.014,.009,.016);
    }
    return;
  }
  const noseZ=d+(fox?.126:dog?.082:.035);
  if(dog||fox){
    oval(h,milk,0,-.104,.108,.252,.122,.129);
    sweep(h,milk,[[0,-.06,.15,.088,.167],[0,-.064,d,.079,.123],[0,-.049,noseZ,.041,.057]],alongX);
    oval(h,ink,0,-.125,d+.009,.076,.048,.04);
    const tongue=p.tongue=joint(h,'Tongue',0,-.13,d+.03);
    oval(tongue,0xfc7083,0,-.026,.006,.043,.05,.022,0,-.32);
    oval(tongue,0xc94e70,0,-.015,.026,.004,.023,.004,0,-.3);
  }
  for(const s of sides){
    oval(h,milk,s*.043,-.068,noseZ-.055,.071,.053,.059);
    if(cat||bun){
      sweep(h,ink,[[0,-.06,noseZ,.006],[s*.023,-.077,noseZ+.003,.006],[s*.046,-.068,noseZ+.006,.004]],[0,1,0]);
      if(cat)for(let i=0;i<2;i++)
        sweep(h,0x39405b,[[s*.084,-.07+i*.018,d+.009,.005],[s*.206,-.083+i*.044,d,.004],[s*.342,-.118+i*.083,d-.039,.001]],[0,1,0],null,6);
    }
  }
  oval(h,cat||bun?0xcb6377:ink,0,-.038,noseZ,cat||bun?.031:.052,cat||bun?.021:.034,.027);
  oval(h,0xffdecb,-.011,-.028,noseZ+.024,.01,.005,.004);
  if(dog)oval(h,milk,0,.088,.217,.044,.154,.033,0,-.41);
  if(cat){
    for(const s of [-1,0,1])oval(h,0x435274,s*.074,.182,.151,.019,.097,.025,-s*.3,-.77,s*.2);
    for(const s of sides)for(let i=0;i<2;i++)
      oval(h,0x485979,s*.271,-.046+i*.073,.033,.021,.021,.107,0,.17,-s*.13);
  }
  if(bun||fox){
    const y=.147;
    for(const a of [0,PI/2])oval(h,gold,0,y,.202,.016,.049,.01,a,-.62);
  }
}

function ears(m,p){
  const {joint,oval,sweep}=m,{head:h,spec:{fur},type}=p;
  for(const s of sides){
    if(type==='moth'){
      const g=joint(h,'Antenna'+s,s*.087,.19,0);
      p.ears.push({g,s,i:0,angle:.42});
      sweep(g,ink,[[0,0,0,.019],[0,.135,.022,.013],[.035*s,.223,.062,.012]]);
      oval(g,gold,.035*s,.227,.062,.038,.047,.038);
    }else if(type==='deer'){
      const g=joint(h,'Velvet'+s,s*.154,.079,-.04);
      p.ears.push({g,s,i:0,angle:1.03});
      oval(g,fur,0,.118,0,.08,.155,.044);
      oval(g,milk,0,.119,.025,.049,.128,.031);
      for(const [x,y,len,rz] of [[.119,.26,.137,-.24],[.175,.401,.111,-.6],[.121,.395,.078,.41],[.24,.465,.066,-1.31]])
        oval(h,gold,x*s,y,-.04,.031,len,.031,s*rz);
      oval(h,0x76fadd,.239*s,.489,-.04,.038,.071,.033,-s*.49);
      for(let j=0;j<3;j++)oval(h,milk,s*(.033+j*.038),.169-j*.019,.158,.015,.017,.015);
    }else if(type==='panda'){
      const g=joint(h,'Fluff'+s,.211*s,.18,-.067);
      p.ears.push({g,s,i:0,angle:.46});
      oval(g,milk,0,.05,0,.109,.125,.065);
      oval(g,ink,0,.066,.036,.075,.084,.043);
    }else if(type==='axolotl'){
      for(let i=0;i<3;i++){
        const g=joint(h,'Gill'+s+i,s*(.27-.028*i),-.062+.065*i,-.043);
        p.ears.push({g,s,i,angle:1.81-i*.58});
        sweep(g,0xd84578,[[0,0,0,.024],[0,.14,0,.022],[0,.27,0,.01]]);
        for(let j=0;j<4;j++)for(const a of sides)
          oval(g,j>1?0xff809a:0xf85b85,a*.026,.107+j*.044,0,.02,.052-j*.003,.017,-a*.71);
        oval(g,0xff969f,0,.258,0,.022,.044,.024);
      }
    }else if(type!=='turtle'){
      const bun=type==='rabbit',dog=type==='dog',fox=type==='fox';
      const g=joint(h,'Ear'+s,s*(bun?.112:.165),.148,-.042);
      const ear={g,s,i:0,angle:bun?(s>0?.7:.19):dog?.43:fox?.315:.22};
      p.ears.push(ear);
      if(bun){
        const tip=ear.tip=joint(g,'Fold'+s,0,.26,0);
        const bend=[tip,(x,y)=>clamp((y-.185)/.15)];
        oval(g,fur,0,.235,0,.098,.298,.065,0,0,0,bend);
        oval(g,0xf28eae,0,.252,.037,.059,.228,.036,0,0,0,bend);
        oval(g,0xffbdc4,0,.234,.067,.026,.137,.011,0,0,0,bend);
      }else{
        const height=dog?.33:fox?.345:.259,W=dog?.139:.116;
        const shape=(c,w,l,y,z,d)=>sweep(g,c,[[0,y,z,w*.74,d*.8],[0,y+l*.28,z,w,d],[0,y+l*.61,z,w*.71,d*.72],[0,y+l*.91,z,w*.29,d*.36],[0,y+l,z,.009,.008]]);
        shape(fox?0x482f40:fur,W,height,0,0,.085);
        if(fox)shape(fur,W*.995,height*.82,0,.013,.081);
        shape(fox?0xffcfaa:0xef8893,W*.64,height*.66,.054,.052,.037);
        oval(g,milk,0,.096,.081,.035,.044,.019);
      }
    }
  }
}

export function makeCompanion(type){
  const root=new THREE.Group(),m=sculpture(),{joint,oval,sweep}=m;
  const spec=breeds[type],{fur,hips:[X,Z],head:[Y,D]}=spec;
  const turtle=type==='turtle',ax=type==='axolotl',low=turtle||ax;
  const dog=type==='dog',bun=type==='rabbit',fox=type==='fox';
  const height=type==='deer'?.515:low?.216:dog?.335:.386;
  const base=joint(null,'Root'),body=joint(base,'Spine',0,height,0);
  const head=joint(body,'Head',0,Y-height,D);
  const p=root.userData.pet={type,spec,body,head,low,height,legs:[],ears:[],phase:0};
  face(m,p);ears(m,p);
  if(type==='moth'){
    p.wings=[];
    for(const s of sides){
      const wing=joint(body,'Luna'+s,.118*s,.106,-.07);p.wings.push({wing,s});
      for(const [x,y,z,w,h,c] of [[.239,.092,0,.353,.18,0x45377e],[.242,.117,.016,.305,.143,0x7cdaca],[.316,.157,.049,.104,.094,0x524497],[.318,.161,.071,.051,.046,gold],[.159,-.102,-.032,.267,.118,0x6d52bd],[.173,-.108,-.011,.213,.083,0xf2a0df]]){
        oval(wing,c,x*s,y,z,w,h,.042,s*(y<0?-.54:.54));
      }
    }
    oval(body,0xfce1a4,0,.126,.11,.248,.14,.144);
  }
  if(type==='panda')for(const s of sides){
    oval(body,0x194657,s*.208,.018,-.105,.097,.159,.175);
    oval(body,0x43b4ab,s*.235,.085,-.104,.097,.087,.184);
    oval(body,gold,s*.324,.049,-.103,.019,.036,.037);
  }
  if(type==='deer')for(const s of sides)for(let i=0;i<5;i++)
    oval(body,milk,s*.18,.052+.042*(i%2),-.245+.075*i,.018,.029,.028);

  const w=turtle?.334:ax?.176:dog?.232:.203;
  oval(body,fur,0,0,-.035,w,low?.125:.211,Z+.156);
  oval(body,milk,0,low?-.068:-.057,.043,w*.91,low?.079:.16,Z+.066);
  if(turtle){
    oval(body,0xf8ce83,0,.022,-.04,.37,.112,.403);
    oval(body,0x26685a,0,.076,-.04,.355,.244,.387);
    oval(body,0x9fd054,0,.263,-.04,.176,.076,.19);
    for(let i=0;i<7;i++){
      const a=i*TAU/7;
      oval(body,i%2?0x76b349:0x509e51,.227*sin(a),.188,.25*cos(a)-.04,.118,.072,.143,0,.7,a);
    }
    for(const s of sides)oval(body,0xc6ea68,s*.051,.384,-.04,.039,.099,.027,-s*.94);
  }else if(!ax){
    oval(body,milk,0,.081,Z-.012,.205,.188,.159);
    if(dog||fox){
      oval(body,fox?0x207d91:0xd44148,0,.13,Z,.222,.069,.169,0,-.26);
      oval(body,gold,0,.085,Z+.168,.048,.05,.021);
    }
  }
  for(const s of sides)for(const f of [-1,1]){
    const x=s*X,z=f*Z,leg=joint(base,'Leg'+s+f,x,height-.04,z);
    const reach=height-.096,foot=joint(leg,'Boot',0,-reach,.012);
    const r=low?.058:bun&&f<0?.116:dog?.094:.077;
    oval(leg,fox?0x553440:fur,0,-reach*.39,0,r,.077+reach*.42,r*1.14);
    oval(foot,low?fur:milk,0,0,.034,r*1.08,.061,r*(bun?1.9:1.32));
    if(ax)for(let j=-1;j<=1;j++)oval(foot,pink,.039*j,0,.08,.014,.02,.044);
    p.legs.push({leg,foot,s,f,z,reach});
  }
  const tail=p.tail=joint(body,'Tail',0,.013,-Z-.07);
  const tip=p.tip=joint(tail,'Tip',0,.19,-.274),bend=[tip,(x,y,z)=>clamp((-z+y-.23)*2.6)];
  if(type==='panda'){
    for(let i=0;i<8;i++)oval(tail,i%2?0x713438:0xee9044,0,.027*i,-.086*i,.116,.118,.104,0,0,0,bend);
  }else if(type==='deer'||type==='moth'){
    oval(tail,type==='moth'?gold:milk,0,.036,-.081,.085,.074,.119,0,.33);
  }else if(fox||dog){
    const k=dog?.49:1;
    const plume=(c,rows)=>sweep(tail,c,rows.map(r=>[0,...r.map(v=>v*k)]),alongX,bend,16);
    plume(fur,[[0,0,.056],[.042,-.17,.12],[.12,-.29,.153],[.226,-.411,.16],[.304,-.48,.131]]);
    plume(milk,[[.3,-.476,.133],[.38,-.55,.104],[.441,-.64,.063],[.49,-.739,.003]]);
  }else if(bun)oval(tail,milk,0,.046,-.066,.112,.108,.105);
  else if(ax){
    sweep(tail,fur,[[0,0,0,.09,.131],[0,0,-.32,.082,.055],[0,.04,-.62,.005,.003]],alongX,bend);
    oval(tail,0xf97899,0,.037,-.29,.022,.119,.323,0,.12,0,bend);
  }else if(turtle)oval(tail,fur,0,0,-.104,.054,.049,.122);
  else{
    sweep(tail,fur,[[0,0,0,.062],[0,.048,-.145,.061],[0,.174,-.21,.057],[0,.43,-.238,.054],[0,.518,-.302,.054],[0,.518,-.386,.054]],alongX,bend);
    for(let j=0;j<2;j++)oval(tip,0x435274,0,.076+j*.124,.053-j*.014,.059,.036,.059);
    oval(tip,milk,0,.316,-.13,.059,.059,.08);
  }
  m.finish(root);
  for(const eye of p.eyes.children)eye.rotation.y=eye.userData.turn;
  animateCompanion(root,0,0,0);
  return root;
}

export function animateCompanion(root,dt,t,pace){
  const p=root.userData.pet,{type,low,spec,head,body,height}=p;
  const bun=type==='rabbit',dog=type==='dog',turtle=type==='turtle',ax=type==='axolotl';
  const a=p.phase+=dt*spec.rate*(.57+.7*pace);
  const bounce=pace*(bun?.194*Math.max(0,sin(a)):low?.013:.042)* (bun?1:.5-.5*cos(2*a));
  body.position.y=height+bounce+.008*sin(3*t);
  if(p.wings){
    body.position.y+=.27+.065*sin(t*3);
    for(const {wing,s} of p.wings){
      wing.rotation.y=s*(.32+.68*sin(t*(9+pace*5)));
      wing.rotation.z=s*(.38+.15*cos(9*t));
    }
  }
  body.rotation.set((bun?.22:.047)*cos(a)*pace,(low?.19:.083)*sin(a)*pace,.06*cos(a)*pace);
  body.scale.y=1+.026*sin(3*t);
  head.rotation.set(.062*sin(2*t)+.07*pace*cos(a-.4),.23*sin(1.43*t)*(1-pace),.139*sin(1.78*t)*(1-pace));
  p.eyes.scale.y=.04+.96*clamp(Math.abs((t+.62)%3.8-1.2)*11);
  if(p.tongue)p.tongue.scale.y=.82+.22*sin(10*t);
  for(const {g,s,i,angle,tip} of p.ears){
    g.rotation.z=-s*(angle+.075*sin(4*t+i+s)+.17*pace*sin(a-.45+i));
    g.rotation.x=-.08-.19*pace*cos(a-.52);
    if(tip)tip.rotation.z=s===1?-1.32+.19*cos(a-.7):-.16+.09*sin(4*t);
  }
  p.tail.rotation.y=(dog?.76:ax?.43:.31)*sin(t*(dog?8:3))+.28*pace*sin(a-.6);
  p.tail.rotation.x=.13*sin(t*3)+.09*pace*cos(a);
  p.tip.rotation.y=.35*sin(3*t-.61)+.19*pace*sin(a-1);
  for(const {leg,foot,s,f,z,reach} of p.legs){
    const phase=a+(bun?f*.61:s*f*PI/2)+(turtle&&f<0?.96:0);
    leg.position.y=body.position.y-.04;
    leg.position.z=z-.017*s*pace*sin(a);
    leg.rotation.x=pace*(low?.61:.73)*cos(phase);
    const lift=pace*Math.max(0,sin(phase))*(low?.036:.077);
    foot.position.y=-(reach+(bun?0:bounce)-lift)/Math.cos(leg.rotation.x);
    foot.rotation.x=-leg.rotation.x+.12*lift;
  }
}
