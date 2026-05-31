// Cartoon Sound Effects synthetically generated using the Web Audio API
// This works offline, requires zero external assets, and plays instantly.

let audioCtx: AudioContext | null = null;
let isMuted = false;

// Initialize audio context lazily on user interaction
function getAudioContext(): AudioContext | null {
  if (isMuted) return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function setMuted(muted: boolean) {
  isMuted = muted;
  if (muted && audioCtx) {
    audioCtx.close().catch(() => {});
    audioCtx = null;
  }
}

export function getMuted(): boolean {
  return isMuted;
}

// Play a funny, springy jump sound (upward pitch sweep)
export function playJumpSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle'; // Cartoonish soft texture
  osc.frequency.setValueAtTime(160, t);
  osc.frequency.exponentialRampToValueAtTime(580, t + 0.18);

  gain.gain.setValueAtTime(0.25, t);
  gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(t);
  osc.stop(t + 0.22);
}

// Play a sharp, metallic spring boost sound for booster pads
export function playSpringSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(220, t);
  osc.frequency.linearRampToValueAtTime(800, t + 0.1);
  osc.frequency.linearRampToValueAtTime(400, t + 0.2);
  osc.frequency.linearRampToValueAtTime(900, t + 0.3);

  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(110, t);
  osc2.frequency.linearRampToValueAtTime(400, t + 0.3);

  gain.gain.setValueAtTime(0.3, t);
  gain.gain.exponentialRampToValueAtTime(0.01, t + 0.35);

  osc.connect(gain);
  osc2.connect(gain);
  gain.connect(ctx.destination);

  osc.start(t);
  osc2.start(t);
  osc.stop(t + 0.36);
  osc2.stop(t + 0.36);
}

// Play a clean shiny chime for collecting coins (two brief bright frequencies)
export function playCoinSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(987.77, t); // B5
  osc.frequency.setValueAtTime(1318.51, t + 0.08); // E6

  gain.gain.setValueAtTime(0.18, t);
  gain.gain.setValueAtTime(0.18, t + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(t);
  osc.stop(t + 0.35);
}

// Play a crunchy "zap/pop" sound for breaking clouds
export function playCloudBreakSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(300, t);
  osc.frequency.linearRampToValueAtTime(60, t + 0.12);

  // Bandpass filter to make it sound dry and paper-like
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(400, t);

  gain.gain.setValueAtTime(0.15, t);
  gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(t);
  osc.stop(t + 0.16);
}

// Play a fun cartoonish "bonk" or "ouch" sound when hitting an obstacle
export function playHitSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(220, t);
  osc.frequency.exponentialRampToValueAtTime(40, t + 0.25);

  gain.gain.setValueAtTime(0.35, t);
  gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(t);
  osc.stop(t + 0.32);
}

// Play a whimsical sad descending "whaa-whaa" when falling off the screen
export function playFallSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const t = ctx.currentTime;
  const duration = 0.6;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(260, t);
  osc.frequency.linearRampToValueAtTime(110, t + duration);

  // Vibrato (pitch wobbler) for comedy effect
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.setValueAtTime(10, t); // 10Hz wobble
  lfoGain.gain.setValueAtTime(15, t); // wobble range +/-15Hz

  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);

  gain.gain.setValueAtTime(0.25, t);
  gain.gain.linearRampToValueAtTime(0.01, t + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  lfo.start(t);
  osc.start(t);
  lfo.stop(t + duration);
  osc.stop(t + duration);
}

// Play a magical arpeggio when completing or leveling up!
export function playLevelUpSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const t = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
  const spacing = 0.08;

  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t + index * spacing);

    gain.gain.setValueAtTime(0, t);
    gain.gain.setValueAtTime(0.15, t + index * spacing);
    gain.gain.exponentialRampToValueAtTime(0.01, t + index * spacing + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t + index * spacing);
    osc.stop(t + index * spacing + 0.35);
  });
}
