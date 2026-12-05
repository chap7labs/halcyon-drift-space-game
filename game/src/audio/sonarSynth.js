// sonarSynth.js — Pure Web Audio API Procedural Acoustic Telemetry & Chimes

export function createSonarAudio() {
  return { audioCtx: null, muted: false, lastThrusterAt: 0, lastDrillAt: 0 };
}

export function playScanPing(audio) {
  const ac = ensureAudio(audio);
  if (!ac) return;
  const t = ac.currentTime;
  tone(ac, t, 620, 930, 0.24, 0.08, 'sine');
  tone(ac, t + 0.06, 1240, 1480, 0.18, 0.04, 'triangle');
}

export function playRelayChime(audio) {
  const ac = ensureAudio(audio);
  if (!ac) return;
  const t = ac.currentTime;
  tone(ac, t, 440, 442, 0.28, 0.07, 'triangle');
  tone(ac, t + 0.07, 554.37, 554.37, 0.3, 0.06, 'sine');
  tone(ac, t + 0.14, 659.25, 659.25, 0.36, 0.06, 'sine');
}

export function playHaulTone(audio) {
  const ac = ensureAudio(audio);
  if (!ac) return;
  const t = ac.currentTime;
  tone(ac, t, 330, 495, 0.22, 0.07, 'triangle');
  tone(ac, t + 0.1, 495, 660, 0.28, 0.06, 'sine');
}

export function playThrusterPulse(audio) {
  const ac = ensureAudio(audio);
  if (!ac || ac.currentTime - audio.lastThrusterAt < 0.09) return;
  audio.lastThrusterAt = ac.currentTime;
  noise(ac, ac.currentTime, 0.08, 0.028, 320);
}

export function playDrillHum(audio) {
  const ac = ensureAudio(audio);
  if (!ac || ac.currentTime - audio.lastDrillAt < 0.11) return;
  audio.lastDrillAt = ac.currentTime;
  tone(ac, ac.currentTime, 118, 134, 0.1, 0.045, 'sawtooth');
}

function ensureAudio(audio) {
  if (!audio || audio.muted || typeof globalThis.window === 'undefined') return null;
  const Ctor = globalThis.window.AudioContext || globalThis.window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audio.audioCtx) { try { audio.audioCtx = new Ctor(); } catch { return null; } }
  if (audio.audioCtx.state === 'suspended') audio.audioCtx.resume().catch(() => {});
  return audio.audioCtx;
}

function tone(ac, t, f0, f1, dur, gainPeak, type = 'sine') {
  const osc = ac.createOscillator(), gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(gainPeak, t + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain); gain.connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(ac, t, dur, gainPeak, cutoff) {
  const n = Math.max(128, Math.floor(ac.sampleRate * dur)), buf = ac.createBuffer(1, n, ac.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < n; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource(), flt = ac.createBiquadFilter(), gain = ac.createGain();
  src.buffer = buf; flt.type = 'lowpass'; flt.frequency.setValueAtTime(cutoff, t);
  gain.gain.setValueAtTime(gainPeak, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(flt); flt.connect(gain); gain.connect(ac.destination); src.start(t);
}
