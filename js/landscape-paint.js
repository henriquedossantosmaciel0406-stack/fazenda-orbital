// Pigmentos em sRGB. Os mapas são gerados uma vez e filtrados por distância pela GPU.
import * as THREE from 'three';

function paintedTexture(width,height,sample) {
  const pixels=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const color=sample((x+.5)/width,(y+.5)/height);
    const i=(y*width+x)*4;
    pixels[i]=color>>16; pixels[i+1]=color>>8; pixels[i+2]=color; pixels[i+3]=255;
  }
  const texture=new THREE.DataTexture(pixels,width,height,THREE.RGBAFormat);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true; texture.anisotropy=4; texture.needsUpdate=true;
  return texture;
}

const tau=2*Math.PI;
export function meadowPaint() {
  const texture=paintedTexture(256,256,(u,v)=>{
    const x=u*tau,y=v*tau;
    const wash=Math.sin(x+Math.cos(2*y))+.7*Math.cos(2*y+.9*Math.sin(2*x))+.28*Math.sin(3*x-y);
    const fine=.12*Math.sin(19*x+3*Math.cos(12*y))+.09*Math.cos(23*y+8*x);
    const n=Math.max(0,Math.min(1,(wash+fine+1.8)/3.6));
    const r=Math.round(117+36*n),g=Math.round(175+31*n),b=Math.round(103+19*n);
    return (r<<16)|(g<<8)|b;
  });
  texture.repeat.set(12,12);
  return texture;
}

export function seaPaint() {
  const texture=paintedTexture(256,128,(u,v)=>{
    const x=u*tau,y=v*tau;
    const wave=Math.sin(3*y+.62*Math.sin(x+y)+.28*Math.cos(3*x-y));
    const breaks=Math.cos(2*x+y)+.50*Math.cos(3*x-2*y);
    if(wave>.92 && breaks>.23)return 0x9be4d6;
    if(wave>.66 && breaks>-.12)return 0x63cad1;
    if(wave<-.45)return 0x389bb9;
    return 0x47b1c6;
  });
  texture.repeat.set(110,145);
  return texture;
}

export function planetPaint(){
  const colors=[0x7861ac,0x917abf,0xc39aca,0xe2b0be,0xf0ceb0,0xc88eb2,0xa881bd];
  const texture=paintedTexture(256,128,(u,v)=>{
    const latitude=v+.017*Math.sin(tau*u*2)+.010*Math.cos(tau*(u*3+v));
    const spot=((u-.69)/.085)**2+((latitude-.44)/.049)**2;
    if(spot<.42)return 0x9d698f;
    if(spot<1)return 0xefbdaf;
    return colors[Math.floor(latitude*17+7*colors.length)%colors.length];
  });
  texture.wrapT=THREE.ClampToEdgeWrapping;
  return texture;
}

// Repeatable patches of packed earth with staggered furrows and pebble highlights.
export function soilPaint(){
  const tex=paintedTexture(384,384,(u,v)=>{
    const x=u*tau,y=v*tau;
    const streaks=Math.sin(x*9+.4*Math.cos(y*3)+.28*Math.sin(4*x+y));
    const dab=Math.sin(x*3+Math.cos(2*y))*Math.cos(y*4+Math.sin(x));
    const dx=u*12,dz=v*15;
    const seed=Math.sin(Math.floor(dx)*76.35+Math.floor(dz)*41.82)*735.865;
    const pebble=Math.hypot((dx%1-.5)*.61,dz%1-.5)<.145&&seed%1>.65;
    const grain=Math.sin(137*x+32*y)*Math.cos(81*y-22*x);
    const value=Math.round(222+dab*15+(streaks>.78?10:streaks<-.88?-14:0)+grain*5);
    return pebble?(dz%1>.49?0xffe9c5:0x92766e):(value<<16)|((value-6)<<8)|(value-12);
  });
  tex.repeat.set(6,7);return tex;
}
