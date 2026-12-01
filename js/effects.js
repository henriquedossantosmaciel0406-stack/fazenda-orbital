import {rainField} from './weather.js';
// Efeitos visuais: particulas em pool, chuva e meteorito. Nada e alocado dentro do loop.
import * as THREE from 'three';

const MAX_PARTICLES = 500;
let scene, camera;
let pPoints, pPos, pCol, pVel, pLife, pMax, pCursor = 0;
let rain, rainIntensity = 0, rainTarget = 0;
let meteor = null,impactRing=null,impactAge=0;
const meteorAxis=new THREE.Vector3(0,1,0),meteorDirection=new THREE.Vector3();
const tmpColor = new THREE.Color();
let particleScale = 1;

function makeDotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

export function initEffects(currentScene, currentCamera) {
  scene = currentScene; camera = currentCamera;

  // --- Particulas ---
  const geo = new THREE.BufferGeometry();
  pPos = new Float32Array(MAX_PARTICLES * 3);
  pCol = new Float32Array(MAX_PARTICLES * 3);
  pVel = new Float32Array(MAX_PARTICLES * 3);
  pLife = new Float32Array(MAX_PARTICLES);
  pMax = new Float32Array(MAX_PARTICLES);
  for (let i = 0; i < MAX_PARTICLES; i++) pPos[i * 3 + 1] = -100;
  geo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  pPoints = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.35, map: makeDotTexture(), vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending
  }));
  pPoints.frustumCulled = false;
  scene.add(pPoints);

  rain=rainField(scene);

  // --- Meteorito (um unico objeto reutilizado) ---
  meteor = new THREE.Group();
  const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 2), new THREE.MeshStandardMaterial({ color: 0x70504a, emissive: 0xff682d, emissiveIntensity: .68, roughness:.84, flatShading: true }));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1.42, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffa764, transparent: true, opacity: 0.17, depthWrite:false, blending:THREE.AdditiveBlending }));
  meteor.add(rock,glow);
  const tail=new THREE.Group();meteor.add(tail);
  for(let i=0;i<3;i++){
    const length=7+i*3.2;const cone=new THREE.Mesh(new THREE.ConeGeometry(1.28+i*.30,length,32,1,true),new THREE.MeshBasicMaterial({color:[0xffe5ae,0xff9d52,0xd95742][i],transparent:true,opacity:[.36,.20,.10][i],side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
    cone.position.y=length*.5;tail.add(cone);
  }
  meteor.userData.rock=rock;meteor.userData.tail=tail;
  meteor.visible = false; Object.assign(meteor.userData,{active:false,target:new THREE.Vector3(),t:0,done:null});
  scene.add(meteor);
  impactRing=new THREE.Mesh(new THREE.TorusGeometry(1,.07,8,80),new THREE.MeshBasicMaterial({color:0xffbd77,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending}));
  impactRing.rotation.x=-Math.PI/2;impactRing.visible=false;scene.add(impactRing);
}

export function setEffectsQuality(quality) {
  if (quality === 'baixa') {
    particleScale = 0.35;
  } else if (quality === 'alta') {
    particleScale = 1;
  } else {
    particleScale = 0.7;
  }
  rain?.quality(quality);
  if (pPoints) pPoints.material.size = quality === 'baixa' ? 0.28 : quality === 'alta' ? 0.38 : 0.34;
}

// Explosao de particulas coloridas
export function burst(x, y, z, color = 0xFFD166, count = 18, speed = 3, up = 2.5) {
  tmpColor.setHex(color);
  const activeCount = Math.max(1, Math.round(count * particleScale));
  for (let n = 0; n < activeCount; n++) {
    const i = pCursor; pCursor = (pCursor + 1) % MAX_PARTICLES;
    pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
    const a = Math.random() * Math.PI * 2, s = (0.3 + Math.random()) * speed;
    pVel[i * 3] = Math.cos(a) * s; pVel[i * 3 + 1] = up * (0.4 + Math.random()); pVel[i * 3 + 2] = Math.sin(a) * s;
    pCol[i * 3] = tmpColor.r; pCol[i * 3 + 1] = tmpColor.g; pCol[i * 3 + 2] = tmpColor.b;
    pLife[i] = pMax[i] = 0.6 + Math.random() * 0.6;
  }
}

// Coluna de particulas subindo (usada na construcao)
export function pillar(x, z, color, count = 30) {
  tmpColor.setHex(color);
  const activeCount = Math.max(1, Math.round(count * particleScale));
  for (let n = 0; n < activeCount; n++) {
    const i = pCursor; pCursor = (pCursor + 1) % MAX_PARTICLES;
    const a = Math.random() * Math.PI * 2, r = Math.random() * 1.4;
    pPos[i * 3] = x + Math.cos(a) * r; pPos[i * 3 + 1] = 0.2; pPos[i * 3 + 2] = z + Math.sin(a) * r;
    pVel[i * 3] = 0; pVel[i * 3 + 1] = 3 + Math.random() * 3; pVel[i * 3 + 2] = 0;
    pCol[i * 3] = tmpColor.r; pCol[i * 3 + 1] = tmpColor.g; pCol[i * 3 + 2] = tmpColor.b;
    pLife[i] = pMax[i] = 0.8 + Math.random() * 0.8;
  }
}

export function setRain(intensity) { rainTarget = intensity; }
export const rainLevel = () => rainIntensity;

export function launchMeteor(x, z, onLand) {
  const d = meteor.userData;
  d.active = true; d.t = 0; d.done = onLand; d.target.set(x, 0.5, z);
  meteor.position.set(x - 40, 70, z - 25);
  meteor.visible = true;
}

export function updateEffects(dt) {
  // Particulas
  let alive = false;
  for (let i = 0; i < MAX_PARTICLES; i++) {
    if (pLife[i] <= 0) continue;
    alive = true;
    pLife[i] -= dt;
    if (pLife[i] <= 0) { pPos[i * 3 + 1] = -100; continue; }
    pVel[i * 3 + 1] -= 6 * dt;
    pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
    // Desbotar sem alocar: escurecer cor (blend aditivo)
    const f = pLife[i] / pMax[i];
    pCol[i * 3] *= 1 - dt * (1.5 - f); pCol[i * 3 + 1] *= 1 - dt * (1.5 - f); pCol[i * 3 + 2] *= 1 - dt * (1.5 - f);
  }
  if (alive) { pPoints.geometry.attributes.position.needsUpdate = true; pPoints.geometry.attributes.color.needsUpdate = true; }

  // Chuva
  rainIntensity += (rainTarget - rainIntensity) * Math.min(1, dt * 1.5);
  rain.update(dt,rainIntensity,camera.position);

  // O anel de chegada se dissipa sem clarão de tela.
  if(impactRing?.visible){impactAge+=dt;impactRing.scale.setScalar(.5+impactAge*9);impactRing.material.opacity=.45*Math.max(0,1-impactAge/1.3);if(impactAge>=1.3)impactRing.visible=false;}
  // Meteorito
  const m = meteor.userData;
  if (m.active) {
    m.t += dt / 1.8;
    const t = Math.min(1, m.t);
    meteor.position.set(m.target.x - 40 * (1 - t), 70 * (1 - t * t) + 0.5, m.target.z - 25 * (1 - t));
    meteorDirection.set(-40,140*Math.max(.08,t),-25).normalize();
    m.tail.quaternion.setFromUnitVectors(meteorAxis,meteorDirection);m.rock.rotation.x+=dt*3.4;m.rock.rotation.z+=dt*2.3;
    burst(meteor.position.x, meteor.position.y, meteor.position.z, 0xFF9A3C, 2, 0.5, 0.5);
    if (t >= 1) {
      m.active = false; meteor.visible = false;
      if(impactRing){impactAge=0;impactRing.visible=true;impactRing.position.set(m.target.x,.18,m.target.z);impactRing.scale.setScalar(.5);}
      burst(m.target.x, 0.6, m.target.z, 0xFFB060, 40, 6, 5);
      burst(m.target.x, 0.6, m.target.z, 0xFFE9A0, 25, 3, 7);
      if (m.done) m.done();
    }
  }
}
