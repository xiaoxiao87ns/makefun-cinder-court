// Synthesised WebAudio sounds: deal, play, burn whoosh, hits, win chord.
// No audio files, starts on first user gesture, M mutes.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
let ctx = null;
let muted = false;

function setMuted(value) { muted = value; }
function isMuted() { return muted; }

function ensure() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.14, slideTo = null, delay = 0) {
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.12, filterFreq = 900, delay = 0) {
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = filterFreq; filter.Q.value = 0.8;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

const sfx = {
  deal() { noise(0.09, 0.05, 2400); },
  play() { tone(420, 0.14, 'triangle', 0.12, 660); noise(0.07, 0.05, 1800); },
  burn() { noise(0.45, 0.16, 500); tone(140, 0.4, 'sawtooth', 0.05, 320); },
  hit(big = false) { tone(big ? 90 : 130, 0.22, 'square', 0.13, 55); noise(0.14, 0.1, 700); },
  hurt() { tone(220, 0.25, 'sawtooth', 0.1, 110); },
  block() { tone(300, 0.12, 'triangle', 0.1, 240); },
  heal() { tone(520, 0.3, 'sine', 0.1, 780); },
  select() { tone(700, 0.06, 'sine', 0.05); },
  error() { tone(160, 0.16, 'square', 0.07, 120); },
  win() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.5, 'triangle', 0.13, null, i * 0.13)); },
  lose() { [330, 262, 196, 147].forEach((f, i) => tone(f, 0.55, 'triangle', 0.12, null, i * 0.16)); },
};
  Object.assign(globalThis.CC, { setMuted, isMuted, sfx });
})();
