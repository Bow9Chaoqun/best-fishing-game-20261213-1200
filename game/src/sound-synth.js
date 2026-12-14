// Every sound is synthesised with WebAudio — no audio files.
// Cast whoosh, splash, the bite blip, reel clicks, a catch chime,
// and a soft lake ambience of filtered noise and distant birds.

let audioCtx = null;
let masterGain = null;
let ambienceStarted = false;

export function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audioCtx = new AC();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(audioCtx.destination);
  return audioCtx;
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (!ensureAudio()) return;
  const t0 = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(masterGain);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

function noiseBurst(seconds, filterFreq, volume, delay = 0, sweepTo = null) {
  if (!ensureAudio()) return;
  const t0 = audioCtx.currentTime + delay;
  const frames = Math.floor(audioCtx.sampleRate * seconds);
  const buffer = audioCtx.createBuffer(1, frames, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + seconds);
  filter.Q.value = 0.9;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  source.connect(filter).connect(gain).connect(masterGain);
  source.start(t0);
}

export const lakeSounds = {
  castWhoosh() { noiseBurst(0.42, 500, 0.22, 0, 1900); },
  lureSplash() { noiseBurst(0.3, 1100, 0.3); tone(420, 160, 0.18, "sine", 0.1); },
  nibbleTick() { tone(900, 700, 0.07, "sine", 0.08); },
  biteAlarm() { tone(1180, 1180, 0.1, "square", 0.1); tone(1180, 1180, 0.1, "square", 0.1, 0.14); noiseBurst(0.35, 900, 0.32); },
  hookSet() { noiseBurst(0.2, 1600, 0.25); tone(300, 620, 0.16, "triangle", 0.16); },
  reelClick() { tone(2100, 1900, 0.025, "square", 0.045); },
  lineStrain() { tone(1400, 1750, 0.22, "sawtooth", 0.035); },
  lineSnap() { tone(2400, 300, 0.24, "sawtooth", 0.2); noiseBurst(0.2, 2400, 0.2); },
  fishSplash() { noiseBurst(0.4, 800, 0.3); },
  catchChime(rare) {
    const notes = rare ? [659, 880, 1108, 1318, 1760] : [523, 659, 784, 1046];
    notes.forEach((n, i) => tone(n, n, 0.34, "triangle", 0.17, i * 0.09));
  },
  coinClink() { tone(1568, 1568, 0.09, "square", 0.07); tone(2093, 2093, 0.16, "square", 0.07, 0.06); },
  uiClick() { tone(660, 660, 0.05, "sine", 0.08); },
  dayEnd() { [392, 523, 659, 523].forEach((n, i) => tone(n, n, 0.5, "triangle", 0.14, i * 0.22)); },
};

export function startLakeAmbience() {
  if (ambienceStarted || !ensureAudio()) return;
  ambienceStarted = true;
  // Gentle water: looped brown-ish noise through a slow LFO filter.
  const frames = audioCtx.sampleRate * 3;
  const buffer = audioCtx.createBuffer(1, frames, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < frames; i++) {
    last = last * 0.97 + (Math.random() * 2 - 1) * 0.05;
    data[i] = last * 2.4;
  }
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const gain = audioCtx.createGain();
  gain.gain.value = 0.16;
  const lfo = audioCtx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = audioCtx.createGain();
  lfoGain.gain.value = 130;
  lfo.connect(lfoGain).connect(filter.frequency);
  source.connect(filter).connect(gain).connect(masterGain);
  source.start();
  lfo.start();
  // A distant bird now and then.
  const chirp = () => {
    if (!audioCtx) return;
    const base = 2200 + Math.random() * 900;
    tone(base, base * 1.25, 0.12, "sine", 0.03);
    tone(base * 1.1, base * 0.9, 0.14, "sine", 0.025, 0.16);
    setTimeout(chirp, 5000 + Math.random() * 9000);
  };
  setTimeout(chirp, 2600);
}
