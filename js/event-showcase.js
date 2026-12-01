import * as THREE from 'three';
import {state,bus} from './state.js';
import {CONFIG} from './config.js';

// Um único campo de partículas na GPU, reutilizado por todos os climas.
// A posição é periódica no mundo (não é uma camada colada à câmera).
const profiles={
  frostfront:{color:0xc1ecff,accent:0x6ca6da,kind:1,count:240,speed:.45,height:16,size:.16,subtitle:'Cristais de gelo e cirros polares'},
  vortex:{color:0xb47bf5,accent:0x6f3cb1,kind:2,count:180,speed:.65,height:25,size:.22,subtitle:'Anomalia gravitacional detectada'},
  lenticular:{color:0xffddca,accent:0x88d3dc,kind:3,count:160,speed:.33,height:22,size:.17,subtitle:'Ondas nacaradas de altitude'},
  pollen:{color:0xffd078,accent:0xf4a347,kind:2,count:310,speed:.40,height:9,size:.16,subtitle:'Partículas de pólen suspensas'},
  dew:{color:0xc3ecf7,accent:0x89aac6,kind:3,count:200,speed:.19,height:3.5,size:.13,subtitle:'Orvalho cristalino junto ao solo'},
  solstice:{color:0xffca79,accent:0xe88c4d,kind:2,count:160,speed:.25,height:19,size:.20,subtitle:'Luz de uma estrela âmbar'},
  tempest:{color:0xa4bed3,accent:0x527a9f,kind:3,count:150,speed:1.65,height:5,size:.23,subtitle:'Frente de monção intensa'},
  aurora:{color:0x65ffd2,accent:0xb68af9,kind:2,count:190,speed:.52,height:35,size:.21,subtitle:'Correntes magnéticas luminosas'},
  rain:{color:0xbfe5f7,accent:0x88b6ca,kind:3,count:100,speed:.85,height:3,size:.12,subtitle:'Nuvens de precipitação'},
  drought:{color:0xd6a77a,accent:0xa2754d,kind:3,count:220,speed:1.1,height:4,size:.23,subtitle:'Vento quente e poeira mineral'},
  solar:{color:0xffb175,accent:0xe867ab,kind:2,count:230,speed:1.05,height:30,size:.23,subtitle:'Partículas carregadas na atmosfera'},
  pest:{color:0xaed177,accent:0x73964b,kind:4,count:180,speed:.62,height:5,size:.13,subtitle:'Esporos sobre os cultivos'},
  rainbow:{color:0xffd6a6,accent:0x80bdfd,kind:1,count:160,speed:.26,height:17,size:.15,subtitle:'Luz refratada na atmosfera'},
  festival:{color:0xffcb72,accent:0xec9db5,kind:4,count:330,speed:.52,height:10,size:.16,subtitle:'Celebração da colheita'},
  boom:{color:0xffd47b,accent:0xffa757,kind:2,count:120,speed:.48,height:9,size:.18,subtitle:'Bônus temporário de mercado'},
  urgent:{color:0x9cdef5,accent:0x6ea3e7,kind:2,count:90,speed:.7,height:7,size:.18,subtitle:'Novo contrato especial'},
  merchant:{color:0xcce9b0,accent:0xffce81,kind:2,count:100,speed:.28,height:7,size:.18,subtitle:'Caravana interplanetária'},
  meteor:{color:0xffb461,accent:0xff7e55,kind:2,count:160,speed:.8,height:12,size:.20,subtitle:'Objeto celeste detectado'}
};
let field,uniforms,cam,world,root,beacon,beaconRings,sky,skyRings,lightning,clock=0,lastClimate=null,lastBoom=null,lastMerchant=false,lastLeft=0,instant=null,notice=null,noticeTimer=0,activeId=null;
const center=new THREE.Vector3(),skyPos=new THREE.Vector3(),axis=new THREE.Vector3(0,1,0);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const colorStr=x=>'#'+x.toString(16).padStart(6,'0');
function announce(id){
  const def=CONFIG.events[id],p=profiles[id];if(!def||!p||state.mode!=='play'||state.prisonActive||document.hidden)return;
  notice?.remove();clearTimeout(noticeTimer);
  const div=document.createElement('div');
  div.setAttribute('role','status');div.style.cssText='position:fixed;z-index:45;left:50%;top:17%;transform:translateX(-50%);pointer-events:none;width:min(440px,86vw);box-sizing:border-box;padding:12px 18px 14px;background:linear-gradient(110deg,#0d1929ee,#152338e6);color:#f2f6fb;border:1px solid #53667c;border-left:4px solid '+colorStr(p.color)+';font:14px system-ui;text-align:left;box-shadow:0 10px 36px #0005;border-radius:4px;';
  const label=document.createElement('div');label.textContent=def.kind==='climate'?'EVENTO ATMOSFÉRICO':'TRANSMISSÃO DA COLÔNIA';label.style.cssText='color:'+colorStr(p.color)+';font-size:10px;letter-spacing:.15em;font-weight:700;margin-bottom:5px;';
  const title=document.createElement('strong');title.textContent=def.name;title.style.fontSize='21px';
  const sub=document.createElement('div');sub.textContent=p.subtitle;sub.style.cssText='font-size:12px;color:#b6c9d8;margin-top:4px;';
  div.append(label,title,sub);document.body.append(div);notice=div;
  if(!reduced.matches&&div.animate)div.animate([{opacity:0,transform:'translate(-50%, -6px)'},{opacity:1,transform:'translate(-50%,0)',offset:.15},{opacity:1,offset:.83},{opacity:0}],{duration:3100,fill:'forwards'});
  noticeTimer=setTimeout(()=>{if(notice===div)notice=null;div.remove();},3150);
}
function makeRing(parent,r,w,color){
  const m=new THREE.Mesh(new THREE.TorusGeometry(r,w,8,96),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.65,depthWrite:false,fog:false}));
  parent.add(m);return m;
}
export function initEventShowcase(scene,camera,worldRef){
  cam=camera;world=worldRef;root=new THREE.Group();root.name='Efeitos atmosféricos de eventos';scene.add(root);
  const data=new Float32Array(360*3);
  for(let i=0;i<360;i++){data[i*3]=(i*.61803398875)%1;data[i*3+1]=(i*.41421356237)%1;data[i*3+2]=(i*.73205080757)%1;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(data,3));
  uniforms={uTime:{value:0},uColor:{value:new THREE.Color()},uAccent:{value:new THREE.Color()},uKind:{value:0},uSpeed:{value:1},uHeight:{value:10},uSize:{value:.2},uOpacity:{value:0},uPixel:{value:1},uFocus:{value:new THREE.Vector3()},uLocal:{value:0}};
  const mat=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`uniform float uTime,uSpeed,uHeight,uSize,uOpacity,uPixel,uLocal;uniform vec3 uFocus;varying float vAlpha,vSeed,vPhase;
      void main(){
        vec3 seed=position;float phase=seed.x*6.2831853;
        float span=mix(112.,16.,uLocal);
        vec3 base=vec3(seed.x*span,fract(seed.y+uTime*.045*uSpeed)*uHeight+.14,seed.z*span);
        base.x+=uTime*uSpeed*1.8+sin(uTime*.45+phase)*1.1;
        base.z+=uTime*uSpeed*.42+cos(uTime*.33+phase)*.75;
        vec2 relative=mod(base.xz-uFocus.xz+span*.5,span)-span*.5;
        vec3 p=vec3(relative.x+uFocus.x,base.y,relative.y+uFocus.z);
        vec4 mv=viewMatrix*vec4(p,1.);
        float edge=1.-smoothstep(span*.38,span*.49,max(abs(relative.x),abs(relative.y)));
        vAlpha=uOpacity*edge*smoothstep(.8,3.,-mv.z)*(.45+.55*sin(phase+uTime*.7)*sin(phase+uTime*.7));
        vSeed=seed.z;vPhase=phase+uTime*uSpeed;
        gl_Position=projectionMatrix*mv;gl_PointSize=clamp(uSize*uPixel/max(1.,-mv.z),1.,20.);
      }`,
    fragmentShader:`uniform vec3 uColor,uAccent;uniform float uKind;varying float vAlpha,vSeed,vPhase;
      void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);float a=0.;
        if(uKind<1.5){float angle=atan(p.y,p.x);a=(1.-smoothstep(.12,.92,r))*(.45+.55*pow(abs(cos(angle*3.)),5.));}
        else if(uKind<2.5){a=exp(-r*r*4.)*(1.-smoothstep(.8,1.,r));}
        else if(uKind<3.5){a=exp(-dot(p*vec2(.75,1.2),p*vec2(.75,1.2))*2.9)*(1.-smoothstep(.8,1.,r));}
        else{mat2 rot=mat2(cos(vPhase),-sin(vPhase),sin(vPhase),cos(vPhase));vec2 q=rot*p;a=1.-smoothstep(.60,.85,max(abs(q.x),abs(q.y)*1.4));}
        if(a<.008)discard;gl_FragColor=vec4(mix(uColor,uAccent,vSeed),a*vAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  field=new THREE.Points(geo,mat);field.frustumCulled=false;root.add(field);field.visible=false;
  // Indicadores em 3D para o mercado, a caravana e pedidos.
  beacon=new THREE.Group();root.add(beacon);beaconRings=[];
  for(let i=0;i<3;i++){const r=makeRing(beacon,1.9+i*.65,.035,0xffd47b);r.rotation.x=-Math.PI/2;r.position.y=.09+i*.05;beaconRings.push(r);}
  const tip=new THREE.Mesh(new THREE.OctahedronGeometry(.55),new THREE.MeshBasicMaterial({color:0xffd47b,transparent:true,opacity:.8}));tip.position.y=4.6;beacon.add(tip);beacon.userData.tip=tip;beacon.visible=false;
  // Halo de tempestade solar/solstício com volume, sem clarões de tela.
  sky=new THREE.Group();root.add(sky);skyRings=[];
  const disk=new THREE.Mesh(new THREE.SphereGeometry(9,40,24),new THREE.MeshBasicMaterial({color:0xffa850,fog:false}));sky.add(disk);sky.userData.disk=disk;
  for(let i=0;i<4;i++){const r=makeRing(sky,12+i*3,.10+i*.04,0xffbb77);r.rotation.set(.2+i*.3,.2*i,i*.65);skyRings.push(r);}
  sky.visible=false;
  // Ramificações finas nas nuvens. Uma descarga lenta e distante, sem piscar a tela.
  const pts=[];
  for(let i=0;i<13;i++){const x=Math.sin(i*9.7)*2.9,y=45-i*3.0,z=Math.cos(i*5.9)*2.3;pts.push(x,y,z);if(i>1&&i%3===0){pts.push(x+3,y-4,z+2,x,y,z);}}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  lightning=new THREE.Line(lg,new THREE.LineBasicMaterial({color:0xcad9f7,transparent:true,opacity:0,depthWrite:false}));root.add(lightning);lightning.visible=false;
  lastClimate=state.event?.id||null;lastLeft=state.event?.left||0;lastBoom=state.boom?.crop||null;lastMerchant=Date.now()<state.merchantUntil;
  bus.on('eventStart',id=>{if(!profiles[id])return;announce(id);if(CONFIG.events[id]?.kind==='instant')instant={id,until:performance.now()+7500};if(id===state.event?.id){lastClimate=id;lastLeft=state.event.left;}if(id==='boom')lastBoom=state.boom?.crop;if(id==='merchant')lastMerchant=true;});
}
function locate(id){
  const p=id==='merchant'?world.wagon?.position:world.marketPosition;
  center.set(p?.x??cam.position.x,0,p?.z??cam.position.z);
}
export function updateEventShowcase(dt,renderer){
  if(!field)return;
  const playing=state.mode==='play'&&!state.prisonActive;
  root.visible=playing;
  if(!playing){notice?.remove();notice=null;return;}
  const t=performance.now(),climate=state.event?.id||null,left=state.event?.left||0,boom=state.boom?.crop||null,merchant=Date.now()<state.merchantUntil;
  if(climate&&(climate!==lastClimate||left>lastLeft+8))announce(climate);
  if(boom&&boom!==lastBoom)announce('boom');
  if(merchant&&!lastMerchant)announce('merchant');
  lastClimate=climate;lastLeft=left;lastBoom=boom;lastMerchant=merchant;
  if(instant&&t>instant.until)instant=null;
  const id=climate||instant?.id||(boom?'boom':merchant?'merchant':null),p=profiles[id];
  const quality=state.settings.quality;
  clock+=Math.min(.1,dt);
  if(p){
    if(id!==activeId){activeId=id;uniforms.uColor.value.setHex(p.color);uniforms.uAccent.value.setHex(p.accent);uniforms.uKind.value=p.kind;uniforms.uSpeed.value=p.speed;uniforms.uHeight.value=p.height;uniforms.uSize.value=p.size;}
    field.visible=true;field.geometry.setDrawRange(0,Math.round(p.count*(quality==='baixa'?.30:quality==='media'?.64:1)));
    const local=['boom','urgent','merchant'].includes(id);uniforms.uLocal.value=local?1:0;
    if(local)locate(id);else center.copy(cam.position);
    uniforms.uFocus.value.copy(center);uniforms.uTime.value=clock;
    uniforms.uPixel.value=renderer.domElement.height*.9;uniforms.uOpacity.value+=((reduced.matches?.25:.75)-uniforms.uOpacity.value)*Math.min(1,dt*2);
  }else{uniforms.uOpacity.value*=Math.max(0,1-dt*2);field.visible=uniforms.uOpacity.value>.005;activeId=null;}
  const marketEvent=instant?.id==='urgent'?'urgent':boom?'boom':merchant?'merchant':null;
  beacon.visible=false; // assinaturas individuais substituem o marcador genérico
  if(marketEvent){
    const p=profiles[marketEvent];locate(marketEvent);beacon.position.copy(center);
    beacon.userData.tip.position.y=4.2+.27*Math.sin(clock*1.7);beacon.userData.tip.rotation.y=clock*.5;beacon.userData.tip.material.color.setHex(p.color);
    beaconRings.forEach((r,i)=>{r.material.color.setHex(p.color);r.material.opacity=.22+.17*Math.sin(clock*1.3+i*.9);r.scale.setScalar(1+.04*Math.sin(clock*1.1+i));});
  }
  sky.visible=false; // o solstício e a tempestade solar têm modelos independentes
  if(sky.visible){
    skyPos.set(cam.position.x+100,cam.position.y+65,cam.position.z-124);sky.position.copy(skyPos);
    const c=climate==='solar'?0xff826c:0xffc668;sky.userData.disk.material.color.setHex(c);
    skyRings.forEach((r,i)=>{r.material.color.setHex(i%2?0xef83ba:c);r.material.opacity=.17+.035*Math.sin(clock*.8+i);r.rotation.z=clock*(.025+i*.013)+i*.65;});
  }
  lightning.visible=climate==='tempest'&&quality!=='baixa'&&!reduced.matches;
  if(lightning.visible){const cycle=clock%13,phase=clock/13|0;lightning.position.set(cam.position.x+Math.sin(phase*1.8)*32,0,cam.position.z-70);lightning.material.opacity=cycle<1?Math.sin(cycle*Math.PI)*.35:0;}
}
