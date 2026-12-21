import type { Culture, Music } from './content/feria';

// Original short studies. Each step is an eighth or sixteenth subdivision.
// Drum, bass and melody share the audio clock, never the animation loop.
type Pattern = [number, string, number[], OscillatorType];
export const patterns: Record<Music, Pattern> = {
  carranga: [0.132, 'DtssttStDtssttSt', [0, 4, 7, 9, 7, 4, 2, 4], 'triangle'],
  cumbia: [0.164, 'D..tS.t.D.t.S.t.', [7, 9, 7, 4, 2, 0, 2, 4], 'sine'],
  salsa: [0.127, 'S..s..S...s.S...', [4, 7, 11, 9, 7, 4, 9, 7], 'triangle'],
  chirimia: [0.117, 'D.ssS.t.DtssSss.', [0, 7, 9, 10, 12, 10, 9, 7], 'square'],
  sur: [0.18, 'D.tSttD.tSt.', [0, 3, 7, 10, 7, 3], 'triangle'],
  bambuco: [0.145, 'D.tS.t.tDS.t', [4, 7, 9, 12, 7, 4], 'triangle'],
  pasillo: [0.124, 'D.ststD.stst', [12, 11, 9, 7, 4, 2], 'triangle'],
  sanjuanero: [0.126, 'DttS.tDt.Sst', [0, 4, 7, 4, 12, 9], 'triangle'],
  torbellino: [0.113, 'D.ststD.tsts', [0, 7, 4, 7, 9, 7], 'triangle'],
  vallenato: [0.144, 'Dtt.SsttDst.S.t.', [4, 7, 12, 11, 9, 7, 4, 0], 'sawtooth'],
  porro: [0.159, 'D.tsS..tD.S.tS.t', [7, 4, 7, 9, 10, 9, 7, 0], 'square'],
  calipso: [0.152, 'D.s.tS.tD..s.tS.', [0, 4, 9, 7, 4, 2, 4, 7], 'triangle'],
  joropo: [0.112, 'DttStsDtStSt', [0, 7, 12, 16, 14, 7], 'triangle'],
  rio: [0.203, 'D..tS.t.Dt.tS.t.', [0, 3, 5, 7, 10, 7, 5, 3], 'sine'],
  frontera: [0.149, 'D.sSt.t.D.tsSt.t', [7, 4, 2, 4, 7, 9, 7, 4], 'triangle'],
};
export function playStudy(s: Culture, onEnd: () => void) {
  const ctx = new AudioContext();
  const bus = ctx.createGain();
  bus.gain.value = 0.48;
  bus.connect(ctx.destination);
  const filter = ctx.createBiquadFilter();
  filter.frequency.value = 1950;
  filter.connect(bus);
  const seed = Array.from(s.city).reduce((v, c) => v + c.charCodeAt(0), 0);
  const [base, pattern, notes, kind] = patterns[s.music];
  const step = base * (0.97 + (seed % 8) * 0.01),
    root = 196 * 2 ** ((seed % 6) / 12);
  const t0 = ctx.currentTime + 0.08;
  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.14), ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  function hit(
    time: number,
    hz: number,
    duration: number,
    vol: number,
    wave: OscillatorType | 'shaker',
    drum = false,
  ) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(vol, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    gain.connect(filter);
    if (wave === 'shaker') {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.connect(gain);
      src.start(time);
      src.stop(time + duration);
      return;
    }
    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, time);
    if (drum) osc.frequency.exponentialRampToValueAtTime(hz * 0.36, time + 0.105);
    osc.connect(gain);
    osc.start(time);
    osc.stop(time + duration + 0.01);
  }
  for (let bar = 0; bar < 6; bar++) {
    const shift = [0, 5, 7, 0, 7, 0][bar];
    const bass = root * 2 ** (shift / 12);
    for (let i = 0; i < pattern.length; i++) {
      const t = t0 + (bar * pattern.length + i) * step;
      const drum = pattern[i];
      if (drum === 'D' || drum === 'S') hit(t, drum === 'D' ? 154 : 360, 0.19, 0.28, 'sine', true);
      if (drum !== '.') hit(t, 0, 0.086, drum === 's' ? 0.19 : 0.07, 'shaker');
      if (s.city === 'riohacha') continue;
      if (i === 0 || i === pattern.length / 2) hit(t, bass * 0.5, step * 3, 0.22, 'sine');
      if (i % 2 === 0) {
        const note = notes[(i / 2 + seed + bar) % notes.length];
        const hz = bar === 5 && i === pattern.length - 2 ? root * 2 : bass * 2 ** (note / 12);
        hit(t, hz, step * 2.2, kind === 'triangle' || kind === 'sine' ? 0.22 : 0.085, kind);
        if (s.music === 'joropo' || s.music === 'salsa' || s.music === 'pasillo')
          hit(t + step, bass * 1.5, step * 1.6, 0.105, 'triangle');
      }
    }
  }
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    void ctx.close();
  };
  const timer = setTimeout(
    () => {
      stop();
      onEnd();
    },
    (6 * pattern.length * step + 0.55) * 1000,
  );
  void ctx.resume().catch(() => {
    stop();
    onEnd();
  });
  return stop;
}
