/** Lightweight synthesized audio (no external assets) via the Web Audio API. */

type MaybeCtx = AudioContext | null;

let ctx: MaybeCtx = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;

let soundEnabled = true;
let musicEnabled = true;
let musicTimer: number | null = null;

function ensure(): boolean {
  if (ctx) return true;
  try {
    const AC: typeof AudioContext | undefined =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.6;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = musicEnabled ? 0.16 : 0;
    musicGain.connect(master);
  } catch {
    return false;
  }
  return true;
}

function now(): number {
  return ctx ? ctx.currentTime : 0;
}

function tone(
  freq: number,
  duration: number,
  opts: { type?: OscillatorType; gain?: number; delay?: number; slide?: number } = {},
): void {
  if (!ctx || !master || !soundEnabled) return;
  const t0 = now() + (opts.delay ?? 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = opts.type ?? "sine";
  osc.frequency.setValueAtTime(freq, t0);
  if (opts.slide !== undefined) osc.frequency.exponentialRampToValueAtTime(opts.slide, t0 + duration);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(opts.gain ?? 0.3, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

/** Tone routed through the music bus (respects only the music toggle). */
function musicTone(freq: number, duration: number, delay = 0): void {
  if (!ctx || !musicGain) return;
  const t0 = now() + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.1, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g);
  g.connect(musicGain);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function noiseBurst(duration: number, gain: number, delay = 0, freq = 800): void {
  if (!ctx || !master || !soundEnabled) return;
  const t0 = now() + delay;
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(t0);
}

export function setSoundEnabled(v: boolean): void {
  soundEnabled = v;
}

export function setMusicEnabled(v: boolean): void {
  musicEnabled = v;
  if (musicGain && ctx) {
    musicGain.gain.linearRampToValueAtTime(v ? 0.16 : 0, ctx.currentTime + 0.2);
  }
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function isMusicEnabled(): boolean {
  return musicEnabled;
}

export function playShot(): void {
  if (!ensure()) return;
  noiseBurst(0.06, 0.25, 0, 1400);
  tone(320, 0.12, { type: "triangle", gain: 0.2, slide: 180 });
}

export function playBounce(): void {
  if (!ensure()) return;
  tone(520, 0.08, { type: "sine", gain: 0.15, slide: 300 });
}

export function playPop(): void {
  if (!ensure()) return;
  noiseBurst(0.09, 0.3, 0, 1200);
  tone(760, 0.12, { type: "sine", gain: 0.2, slide: 120 });
}

export function playExplosion(): void {
  if (!ensure()) return;
  noiseBurst(0.35, 0.5, 0, 200);
  tone(120, 0.4, { type: "sawtooth", gain: 0.3, slide: 40 });
}

export function playFreeze(): void {
  if (!ensure()) return;
  tone(900, 0.35, { type: "sine", gain: 0.18, slide: 2000 });
  tone(1200, 0.4, { type: "sine", gain: 0.12, slide: 2400 });
}

export function playCombo(level: number): void {
  if (!ensure()) return;
  const base = 440 + level * 40;
  tone(base, 0.1, { type: "triangle", gain: 0.22 });
  tone(base * 1.25, 0.12, { type: "triangle", gain: 0.2, delay: 0.07 });
  tone(base * 1.5, 0.16, { type: "triangle", gain: 0.2, delay: 0.14 });
}

export function playVictory(): void {
  if (!ensure()) return;
  const notes = [523, 659, 784, 1047, 784, 1047];
  notes.forEach((f, i) => tone(f, 0.28, { type: "triangle", gain: 0.24, delay: i * 0.12 }));
}

export function playGameOver(): void {
  if (!ensure()) return;
  const notes = [392, 330, 262, 196];
  notes.forEach((f, i) => tone(f, 0.3, { type: "triangle", gain: 0.22, delay: i * 0.18 }));
}

/** Start a gentle looping background music arpeggio. */
export function startMusic(): void {
  if (!ensure()) return;
  if (musicTimer !== null) return;
  const chords = [
    [220, 330, 440],
    [196, 294, 392],
    [246, 369, 493],
    [261, 392, 523],
  ];
  let step = 0;
  const loop = (): void => {
    if (!ctx || musicTimer === null) return;
    const chord = chords[step % chords.length];
    chord.forEach((f, i) => musicTone(f, 0.6, i * 0.12));
    step++;
    musicTimer = window.setTimeout(loop, 2100);
  };
  loop();
}

export function stopMusic(): void {
  if (musicTimer !== null) {
    window.clearTimeout(musicTimer);
    musicTimer = null;
  }
}