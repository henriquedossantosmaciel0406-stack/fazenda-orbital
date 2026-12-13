// Audio procedural (Web Audio API). Nenhum arquivo externo e necessario.
import { state } from './state.js';

let ctx = null, master = null, sfxGain = null, musicGain = null, noiseBuf = null;
let droneOsc = null, droneGain = null, musicTimer = null, chordIndex = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.connect(ctx.destination);
  sfxGain = ctx.createGain(); sfxGain.connect(master);
  musicGain = ctx.createGain(); musicGain.connect(master);
  // Buffer de ruido reutilizavel (passos, agua, chuva)
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Zumbido continuo do drone (volume controlado por distancia)
  droneOsc = ctx.createOscillator(); droneOsc.type = 'sawtooth'; droneOsc.frequency.value = 95;
  const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 380;
  droneGain = ctx.createGain(); droneGain.gain.value = 0;
  droneOsc.connect(filt); filt.connect(droneGain); droneGain.connect(sfxGain); droneOsc.start();
  applyVolumes();
  startMusic();
}

export function applyVolumes() {
  if (!ctx) return;
  const s = state.settings;
  master.gain.value = s.volume;
  musicGain.gain.value = s.music * 0.35;
  sfxGain.gain.value = 0.9;
}

function tone(freq, start, dur, type = 'sine', vol = 0.2, slideTo = null) {
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + dur + 0.05);
}

function noise(start, dur, freq, vol = 0.15, q = 1) {
  const t = ctx.currentTime + start;
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(sfxGain); src.start(t); src.stop(t + dur + 0.05);
}

const SOUNDS = {
  step:    () => noise(0, 0.09, 260 + Math.random() * 120, 0.12, 0.8),
  plant:   () => { tone(260, 0, 0.12, 'sine', 0.2, 180); noise(0, 0.1, 500, 0.08); },
  water:   () => { noise(0, 0.35, 1800, 0.12, 2); tone(700, 0, 0.2, 'sine', 0.05, 420); },
  harvest: () => { tone(520, 0, 0.1, 'triangle', 0.2); tone(780, 0.08, 0.16, 'triangle', 0.2); },
  buy:     () => { tone(660, 0, 0.09, 'square', 0.1); tone(990, 0.08, 0.14, 'square', 0.1); },
  sell:    () => { tone(880, 0, 0.08, 'triangle', 0.2); tone(1175, 0.07, 0.08, 'triangle', 0.2); tone(1480, 0.14, 0.18, 'triangle', 0.2); },
  build:   () => { tone(120, 0, 0.18, 'square', 0.14); tone(120, 0.22, 0.18, 'square', 0.14); tone(180, 0.44, 0.3, 'sawtooth', 0.12, 360); noise(0, 0.5, 300, 0.1); },
  upgrade: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.08, 0.2, 'triangle', 0.18)); },
  error:   () => { tone(180, 0, 0.18, 'sawtooth', 0.15, 110); },
  mission: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'sine', 0.22)); },
  rain:    () => noise(0, 0.6, 3000, 0.06, 0.6),
  alert:   () => { tone(740, 0, 0.14, 'sine', 0.18); tone(554, 0.16, 0.2, 'sine', 0.18); },
  vortexScare: () => { tone(135,0,.55,'triangle',.18,53);tone(310,.015,.42,'sawtooth',.09,92);noise(.02,.36,880,.12,1.1); },
  prisonArrival: () => { tone(90,0,1.4,'triangle',.15,145);noise(.14,.8,300,.07,.7);tone(390,.45,.7,'sine',.09,210); },
  prisonLaunch:()=>{noise(0,.65,410,.062,.8);tone(122,0,.75,'triangle',.11,422);},
  prisonLane:()=>tone(310,0,.105,'sine',.05,546),
  prisonGem:()=>{tone(784,0,.155,'sine',.095);tone(1175,.085,.22,'sine',.08);},
  prisonPass: () => { tone(440,0,.12,'triangle',.13);tone(660,.08,.18,'triangle',.12); },
  prisonFail: () => { tone(170,0,.17,'triangle',.12,125); },
  event_frostfront:()=>{tone(880,0,.6,'sine',.07);tone(1320,.14,.45,'triangle',.06);noise(0,.85,2300,.035);},
  event_vortex:()=>{tone(110,0,.8,'triangle',.07,72);tone(165,.15,.55,'sine',.05,117);},
  event_lenticular:()=>{tone(392,0,.8,'sine',.08);tone(587,.18,.9,'triangle',.06);},
  event_pollen:()=>{[587,784,988].forEach((f,i)=>tone(f,i*.12,.30,'triangle',.06));},
  event_dew:()=>{tone(1047,0,.25,'sine',.07,784);tone(1568,.24,.35,'sine',.04);},
  event_solstice:()=>{[262,392,523,659].forEach((f,i)=>tone(f,i*.12,.7,'sine',.07));},
  event_tempest:()=>{noise(0,1.3,140,.075,.7);tone(75,.08,.9,'triangle',.08,48);},
  event_aurora:()=>{[330,494,659,880].forEach((f,i)=>tone(f,i*.15,1.05,'sine',.055));},
  event_rain:()=>{noise(0,1,2100,.06,.55);tone(660,.15,.3,'sine',.045,440);},
  event_drought:()=>{noise(0,1.2,570,.05,.6);tone(185,.2,.55,'sine',.045,128);},
  event_solar:()=>{tone(185,0,.65,'triangle',.07,285);tone(440,.2,.6,'sine',.06,620);},
  event_pest:()=>{tone(230,0,.18,'triangle',.06,160);tone(260,.24,.18,'triangle',.06,190);},
  event_rainbow:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,i*.13,.36,'triangle',.065));},
  event_festival:()=>{[392,523,659,784,659,1047].forEach((f,i)=>tone(f,i*.105,.23,'triangle',.065));},
  event_boom:()=>{[440,554,740,880].forEach((f,i)=>tone(f,i*.095,.23,'triangle',.07));},
  event_urgent:()=>{tone(660,0,.12,'sine',.08);tone(880,.17,.22,'sine',.08);},
  event_merchant:()=>{[294,440,587,440].forEach((f,i)=>tone(f,i*.13,.34,'triangle',.07));},
  event_meteor:()=>{tone(210,0,.9,'triangle',.08,58);noise(.16,.8,400,.07,.8);},
  prank_crab:()=>{[392,262,392,262].forEach((f,i)=>tone(f,i*.095,.13,'triangle',.06,f*.88));},
  prank_frog:()=>{tone(171,0,.22,'triangle',.09,423);tone(112,.27,.32,'triangle',.08,552);},
  prank_honey:()=>{tone(342,0,.5,'sine',.065,118);tone(453,.22,.4,'triangle',.055,131);},
  prank_skate:()=>{noise(0,.44,2900,.045);tone(843,0,.54,'sine',.05,271);},
  prank_snail:()=>{[130,165,231,440,880].forEach((f,i)=>tone(f,i*.105,.2,'triangle',.07,f*1.4));},
  prank_traffic:()=>{[313,313,626].forEach((f,i)=>tone(f,i*.24,.134,'triangle',.073));},
  prank_saucer:()=>{[330,440,660].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  prank_parade:()=>{[494,659,784].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  prank_train:()=>{[294,392,494].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  prank_moon:()=>{[262,523,784].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  prank_portal:()=>{[440,587,880].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  prank_carrots:()=>{[523,784,988].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  prank_mushrooms:()=>{[392,494,587].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  prank_balloon:()=>{[660,880,1047].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  prank_jelly:()=>{[294,440,587].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  prank_disco:()=>{[392,523,784].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  prank_confetti:()=>{[523,659,1047].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  prank_snow:()=>{[784,988,1175].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  prank_bubbles:()=>{[440,660,990].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  prank_orchestra:()=>{[330,494,659].forEach((f,j)=>tone(f,j*.13,.28,'triangle',.07));},
  click:   () => tone(900, 0, 0.04, 'square', 0.06)
};

export function play(name) {
  if (!ctx || ctx.state !== 'running') return;
  const fn = SOUNDS[name];
  if (fn) fn();
}

// Volume do zumbido: 0 (longe) a 1 (perto). Chamado a cada quadro, sem alocar objetos.
export function setDroneHum(level, pitch = 1) {
  if (!ctx) return;
  droneGain.gain.setTargetAtTime(level * 0.05, ctx.currentTime, 0.2);
  droneOsc.frequency.setTargetAtTime(95 * pitch, ctx.currentTime, 0.3);
}

// ---------- Musica ambiente relaxante (acordes suaves gerados) ----------
const CHORDS = [
  [196.0, 246.94, 293.66, 392.0], // Sol maior
  [164.81, 220.0, 261.63, 329.63], // Mi menor
  [130.81, 196.0, 261.63, 329.63], // Do maior
  [146.83, 220.0, 293.66, 369.99]  // Re maior
];
const PENTA = [392, 440, 493.88, 587.33, 659.25, 783.99];

function startMusic() {
  if (musicTimer) return;
  const playChord = () => {
    if (!ctx || ctx.state !== 'running') return;
    const chord = CHORDS[chordIndex++ % CHORDS.length];
    const t = ctx.currentTime;
    for (const f of chord) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 8;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 2.2);
      g.gain.linearRampToValueAtTime(0.0001, t + 7.5);
      o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 8);
    }
    // Notas suaves de pentatonica
    for (let i = 0; i < 3; i++) {
      const f = PENTA[Math.floor(Math.random() * PENTA.length)];
      const st = t + 1 + i * 2 + Math.random();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.exponentialRampToValueAtTime(0.07, st + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 1.8);
      o.connect(g); g.connect(musicGain); o.start(st); o.stop(st + 2);
    }
  };
  playChord();
  musicTimer = setInterval(playChord, 7000);
}
