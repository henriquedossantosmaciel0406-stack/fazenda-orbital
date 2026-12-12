import * as THREE from 'three';

// Zênite, horizonte, luz incidente, transparência das nuvens, alcance da névoa.
// A mesma paleta aparece nas fichas do Observatório e no mundo.
export const skies={
  aurora:[0x070d32,0x307da1,0x8ce8ff,.07,295],
  vortex:[0x170e38,0x9856b6,0xc19dff,.22,216],
  solstice:[0x4792cb,0xffba6a,0xffc36e,.24,320],
  solar:[0x47205f,0xff7655,0xff9b81,.19,248],
  rainbow:[0x3786db,0xffdfdf,0xfff5e9,.20,330],
  lenticular:[0x384694,0xffb49a,0xffceb9,.12,320],
  tempest:[0x101631,0x547ba0,0xa4bffa,.55,148],
  rain:[0x264e85,0x9ccedb,0xabdcff,.69,195],
  frostfront:[0x3168b4,0xd2ffff,0xa4edff,.46,184],
  dew:[0x5055aa,0xfac5cf,0xd4edff,.33,148],
  pollen:[0x419bc5,0xffed99,0xffde7e,.48,252],
  drought:[0x9f4524,0xff963f,0xffac59,.09,135],
  pest:[0x21385c,0xc4d466,0xc8eb72,.61,178],
  festival:[0x25184c,0xff8a73,0xffba94,.11,275]
};
const names=Object.keys(skies);
const palette=Object.values(skies).map(([top,horizon,sun,cloud,far])=>({
  top:new THREE.Color(top),horizon:new THREE.Color(horizon),sun:new THREE.Color(sun),cloud,far
}));
export const skyUniforms={
  phenomenon:{value:0},skyTime:{value:0},power:{value:0},facing:{value:new THREE.Vector2(0,-1)},
  cloudAlpha:{value:1},cloudTint:{value:new THREE.Color()}
};
const facing=new THREE.Vector3();
const still=matchMedia('(prefers-reduced-motion: reduce)');
let current=null;
export function paintSky(dt,id,camera,dome,scene,world,day){
  const u=skyUniforms;
  if(!still.matches)u.skyTime.value+=dt;
  if(id!==current){
    u.power.value=Math.max(0,u.power.value-dt*2.7);
    if(!u.power.value){
      current=id;u.phenomenon.value=names.indexOf(id)+1;
      camera.getWorldDirection(facing);
      if(facing.x*facing.x+facing.z*facing.z<.01)facing.set(0,0,-1);
      u.facing.value.set(facing.x,facing.z).normalize();
    }
  }
  const p=palette[u.phenomenon.value-1];
  if(p&&current===id)u.power.value=Math.min(1,u.power.value+dt*.86);
  const a=THREE.MathUtils.smoothstep(u.power.value,0,1);
  u.cloudAlpha.value=p?1+(p.cloud-1)*a:1;
  scene.fog.near=p?80-57*a:80;scene.fog.far=p?340+(p.far-340)*a:340;
  if(!p)return;
  const night=['aurora','solar','vortex','festival'].includes(current);
  const mix=a*(night?1:.68+.32*day);
  dome.uTop.value.lerp(p.top,mix);
  dome.uHor.value.lerp(p.horizon,mix);
  dome.uGlowAmt.value*=1-a;
  u.cloudTint.value.copy(dome.uHor.value);
  scene.fog.color.lerp(dome.uHor.value,a);
  world.sun.color.lerp(p.sun,.72*a);
  world.hemi.color.lerp(p.horizon,.42*a);
  if(night){
    world.sun.intensity*=1-.47*a;
    world.hemi.intensity+=a*.16;
    world.stars.material.opacity=Math.max(world.stars.material.opacity,.9*a);
  }
}

// As coordenadas angulares mantêm os fenômenos no horizonte ao atravessar a ilha.
export const skyCode=`
uniform int phenomenon;
uniform float power,skyTime;
uniform vec2 facing;
float pulse(float x,float w){return 1.-smoothstep(0.,w,abs(x));}
float dice(vec2 xy){return fract(sin(dot(xy,vec2(13.27,71.92)))*4385.31);}
vec3 spectrum(float x){
  return .53+.46*cos(6.283185*(vec3(.04,.37,.67)+x*.82));
}
vec3 atmospheric(vec3 base,vec3 d){
  if(phenomenon==0||power<.001||d.y<-.04)return base;
  float t=skyTime;
  float x=dot(d.xz,vec2(-facing.y,facing.x)),z=dot(d.xz,facing);
  float az=atan(x,z+.00001),h=d.y;
  float w=sin(az*5.+t*.22)+.4*sin(az*11.-t*.38);
  vec3 c=base;
  vec2 q=vec2(x,h-.34);
  float face=smoothstep(.1,.5,z);
  if(phenomenon==1){
    for(int i=0;i<3;i++){
      float k=float(i),a=az+.61*k+t*.045;
      float edge=.21+.11*k+.062*sin(a*4.+k)+.048*sin(a*7.+sin(t*.4))+.013*sin(a*19.+t*.3);
      float y=h-edge;
      float folds=.7+.15*sin(a*51.+k+t*.5)+.11*sin(a*102.-t)+.04*cos(314.*a);
      float curtain=smoothstep(-.014,.018,y)*exp(-max(0.,y)*7.)*folds;
      vec3 col=mix(vec3(.024,1.,.54),vec3(.32,.1,1.2),smoothstep(0.,.22,y+.05*k));
      c+=col*(curtain*.84+.38*pulse(y,.016)*folds);
    }
  }else if(phenomenon==2){
    vec2 v=d.xz/(.22+max(0.,h));float r=length(v);
    float arms=.5+.5*cos(az*5.+r*8.+2.*sin(r*3.-t*.4)+t*1.05);
    float braid=pow(arms,4.)*(.55+.45*cos(10.*az+24.*r+t));
    c=mix(c,vec3(.014,.005,.055),.6+.25*cos(r*6.));
    c+=vec3(.38,.052,.84)*arms*.58+vec3(1.,.46,.94)*braid*.51;
    c*=smoothstep(.035,.25,r);c+=vec3(.7,.28,1.)*pulse(r-.21,.05);
  }else if(phenomenon==3||phenomenon==4||phenomenon==12){
    bool storm=phenomenon==4;
    if(phenomenon==12){
      q.y+=.13;
      q.x+=.004*sin(h*180.+t*2.);
    }
    float r=length(q),a=atan(q.y,q.x+.00001),R=storm?.134:.103;
    float rays=pow(abs(sin(a*8.+.14*t)),10.)*.64+.36*pow(abs(sin(a*17.-.09*t)),10.);
    float corona=r-R;
    vec3 light=storm?vec3(1.,.16,.047):vec3(1.,.63,.12);
    c+=light*face*(exp(-abs(corona)*12.)*(.8+rays*.85)+.27*exp(-r*2.5));
    if(storm){
      float flare=.019+.058*pow(.5+.5*sin(6.*a+.5*t+sin(a*3.-t*.28)),2.);
      c+=vec3(1.7,.26,.26)*face*(pulse(corona-flare,.015)+.32*pulse(corona-flare*1.9,.035));
      c+=vec3(.72,.08,.14)*pulse(h-.31-.06*w,.08);
    }else if(phenomenon==3){
      c+=vec3(1.,.7,.29)*face*(.53*pulse(r-.17,.004)+.34*pulse(r-.182,.003));
    }
    c=mix(c,storm?vec3(.13,.012,.043):(phenomenon==12?vec3(1.7,.65,.14):vec3(2.8,2.,.97)),face*(1.-smoothstep(R-.005,R,r)));
    c+=vec3(2.2,1.,.43)*pulse(corona,.009)*face;
    if(phenomenon==12)c+=vec3(.44,.17,.035)*pulse(h-.095-.023*sin(12.*az+t*.5),.045);
  }else if(phenomenon==5){
    float r=length(vec2(x,h+.065));
    float band=(r-.394)/.079;
    float halo=(r-.493)/.036;
    c=mix(c,spectrum(band),face*.86*smoothstep(-.05,.055,band)*(1.-smoothstep(.94,1.05,band)));
    c=mix(c,spectrum(1.-halo),face*.32*pulse(halo-.5,.56));
    c+=vec3(.24,.24,.22)*face*(1.-smoothstep(.34,.409,r));
  }else if(phenomenon==6){
    for(int i=0;i<5;i++){
      float k=float(i),p=az*3.+k*1.49+t*.046;
      float width=.041+.014*sin(1.7*k);
      float y=h-.19-.102*k-.046*sin(2.*p)-.018*cos(5.*p);
      float dist=length(vec2(sin(p)*1.06,y/width));
      vec3 pearl=mix(vec3(.36,.34,.73),vec3(1.2,.75,.54),smoothstep(-1.,.7,y/width));
      c=mix(c,pearl,.87*(1.-smoothstep(.83,1.,dist)));
      c+=spectrum(.48+.34*sin(p+k))*.55*pulse(dist-.87,.095);
    }
  }else if(phenomenon==7||phenomenon==8){
    float sheets=.5+.32*sin(19.*az+h*4.-t*.45)+.18*sin(47.*az+h*6.-t*.71);
    c+=vec3(.11,.17,.22)*sheets*pulse(h-.16,.27);
    if(phenomenon==7){
      float cycle=mod(t+4.,7.5),strike=pulse(cycle-5.5,1.25);
      float dx=sin(az-.31*sin(floor((t+4.)/7.5)*7.));
      float bolt=dx+.034*sin(28.*h)+.013*sin(79.*h)+.005*sin(245.*h);
      float branch=bolt-.48*abs(h-.35);
      float glow=pulse(bolt,.14)*.44+2.6*pulse(bolt,.005)+pulse(branch,.004)*pulse(h-.28,.15);
      c+=vec3(.54,.75,1.4)*strike*glow*pulse(h-.31,.3);
    }
  }else if(phenomenon==9){
    float y=h-.42-.06*w;
    c+=vec3(.46,.85,1.)*(.5*pulse(y,.052)+.32*pulse(y-.08,.03)+.18*pulse(y-.13,.024));
  }else if(phenomenon==10||phenomenon==11||phenomenon==13){
    float beams=.5+.5*sin(24.*az+sin(az*13.+t*.16)+h*3.);
    c+=vec3(1.,.93,.61)*(.3*pow(beams,5.)+.14)*pulse(h-.2,.32);
    if(phenomenon==10)c+=vec3(.55,.82,1.)*pulse(h-.075-.017*w,.098);
  }else if(phenomenon==14){
    for(int i=0;i<3;i++){
      float k=float(i),f=t*.285+k*.356,u=fract(f);
      float a=k*2.094+.38*sin(floor(f)*9.+k);
      vec2 v=vec2(sin(az-a),h-.32-.09*k+u*u*.125);
      float r=length(v),b=atan(v.y,v.x+.00001),ray=pow(.5+.5*cos(b*21.),9.);
      float ring=.19*(1.-pow(1.-u,3.));
      c+=(.25+spectrum(k*.4))*ray*pulse(r-ring,.037)*smoothstep(.01,.09,u)*(1.-smoothstep(.38,.88,u))*3.;
    }
  }
  return mix(base,c,smoothstep(0.,1.,power)*smoothstep(-.02,.084,h));
}
`;
