// Efectos de sonido sintetizados con Web Audio API (0 KB de archivos de audio).
type Sfx = 'open' | 'talk' | 'tick' | 'success' | 'error' | 'badge' | 'step' | 'door';

let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(v: boolean) {
  enabled = v;
}

function ac(): AudioContext | null {
  if (!enabled) return null;
  try {
    if (!ctx) {
      const C = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext | undefined;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, delay = 0) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export function sfx(kind: Sfx) {
  switch (kind) {
    case 'open': tone(660, 0.08, 'sine', 0.05); break;
    case 'tick': tone(880, 0.05, 'triangle', 0.04); break;
    case 'talk': tone(520, 0.06, 'square', 0.025); tone(640, 0.06, 'square', 0.025, 0.07); break;
    case 'success': [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.06, i * 0.1)); break;
    case 'error': tone(220, 0.2, 'sawtooth', 0.04); break;
    case 'badge': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'sine', 0.07, i * 0.12)); break;
    case 'step': tone(120 + Math.random() * 30, 0.04, 'triangle', 0.015); break;
    case 'door': tone(300, 0.12, 'sine', 0.05); tone(450, 0.12, 'sine', 0.05, 0.1); break;
  }
}

// ---------------- Sonido ambiental sintetizado (0 KB) ----------------
type Ambient = 'city' | 'indoor' | 'mine' | null;
let amb: { src: AudioBufferSourceNode; gain: GainNode; timer?: number } | null = null;

function noiseBuffer(a: AudioContext) {
  const b = a.createBuffer(1, a.sampleRate * 3, a.sampleRate);
  const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // ruido marrón
  return b;
}

export function setAmbient(kind: Ambient) {
  if (amb) {
    const old = amb;
    const a = ctx;
    if (a) old.gain.gain.setTargetAtTime(0, a.currentTime, 0.3);
    if (old.timer) clearInterval(old.timer);
    setTimeout(() => { try { old.src.stop(); } catch { /* ya detenido */ } }, 1200);
    amb = null;
  }
  if (!kind) return;
  const a = ac();
  if (!a) return;
  const src = a.createBufferSource();
  src.buffer = noiseBuffer(a);
  src.loop = true;
  const filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = kind === 'city' ? 420 : kind === 'mine' ? 260 : 180;
  const gain = a.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(kind === 'city' ? 0.05 : kind === 'mine' ? 0.06 : 0.025, a.currentTime, 0.8);
  src.connect(filter).connect(gain).connect(a.destination);
  src.start();
  amb = { src, gain };
  if (kind === 'city') {
    // trinos ocasionales de pájaros
    amb.timer = window.setInterval(() => {
      if (Math.random() < 0.5) return;
      const base = 2200 + Math.random() * 1400;
      for (let i = 0; i < 3; i++) tone(base + i * 180, 0.07, 'sine', 0.012, i * 0.09);
    }, 2600);
  }
}

// ---------------- Sirena de vehículos de emergencia (volumen según la distancia) ----------------
let siren: { o: OscillatorNode; lfo: OscillatorNode; gain: GainNode } | null = null;
/** level 0..1 (0 = silencio). Se crea al primer uso y se reutiliza. */
export function setSirenLevel(level: number) {
  const a = level > 0.001 ? ac() : ctx;
  if (!a) return;
  if (!siren) {
    if (level <= 0.001) return;
    const o = a.createOscillator(); o.type = 'sine'; o.frequency.value = 690;
    const lfo = a.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.45; // ulular lento
    const depth = a.createGain(); depth.gain.value = 170;
    lfo.connect(depth).connect(o.frequency);
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; // sonido lejano, menos estridente
    const gain = a.createGain(); gain.gain.value = 0;
    o.connect(lp).connect(gain).connect(a.destination);
    o.start(); lfo.start();
    siren = { o, lfo, gain };
  }
  siren.gain.gain.setTargetAtTime(enabled ? Math.min(1, level) * 0.006 : 0, a.currentTime, 0.3);
}
