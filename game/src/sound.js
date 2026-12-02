// Tiny synthesised blips, made with the Web Audio API. No audio files, no network.
let context = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (!context) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

/** A short tone: frequency in Hz, length in seconds, kind of wave. */
export function blip(frequency, length, kind) {
  if (muted) return;
  const audio = ensureContext();
  if (!audio) return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = kind || 'sine';
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.08, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + length);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + length);
}

export function soundPlant() { blip(320, 0.12, 'triangle'); }
export function soundWater() { blip(520, 0.18, 'sine'); setTimeout(() => blip(660, 0.15, 'sine'), 70); }
export function soundHarvest() { blip(660, 0.1, 'triangle'); setTimeout(() => blip(880, 0.16, 'triangle'), 80); }
export function soundCoin() { blip(990, 0.1, 'square'); setTimeout(() => blip(1320, 0.18, 'square'), 90); }
export function soundSeason() { blip(440, 0.15, 'sine'); setTimeout(() => blip(554, 0.15, 'sine'), 120); setTimeout(() => blip(659, 0.22, 'sine'), 240); }
