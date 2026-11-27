// All sound is synthesized with WebAudio — no audio files, no network.
// A tiny step sequencer plays a jaunty banjo-ish farm tune while running,
// and short blips mark jumps, pickups, hits and the farmer's shouts.
const NOTE = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392.0, A: 440.0, B: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99 };

// A cheerful 16-step loop in C major, banjo-pluck timbre (triangle + quick decay).
const TUNE = [
  ['E', 0], ['G', 1], ['C5', 2], ['G', 3], ['A', 4], ['G', 5], ['E', 6], ['D', 7],
  ['E', 8], ['G', 9], ['A', 10], ['G', 11], ['E', 12], ['D', 13], ['C', 14], [null, 15],
];

export function createAudio() {
  let ctx = null;
  let musicTimer = null;
  let step = 0;
  let enabled = true;
  let musicOn = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function pluck(freq, when, duration, type = 'triangle', gain = 0.16) {
    const ac = ensure();
    if (!ac || !enabled) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, when);
    amp.gain.exponentialRampToValueAtTime(0.001, when + duration);
    osc.connect(amp).connect(ac.destination);
    osc.start(when);
    osc.stop(when + duration + 0.02);
  }

  function blip(freqA, freqB, duration, type = 'square', gain = 0.12) {
    const ac = ensure();
    if (!ac || !enabled) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), now + duration);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(amp).connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggle() {
      enabled = !enabled;
      if (!enabled) this.stopMusic();
      return enabled;
    },
    startMusic() {
      const ac = ensure();
      if (!ac || musicOn || !enabled) return;
      musicOn = true;
      const tick = () => {
        if (!musicOn || !enabled) return;
        const now = ac.currentTime + 0.05;
        for (const [name, at] of TUNE) {
          if (name) pluck(NOTE[name], now + at * 0.14, 0.16, 'triangle', 0.11);
        }
        step = (step + 1) % 16;
        musicTimer = window.setTimeout(tick, 16 * 140);
      };
      tick();
    },
    stopMusic() {
      musicOn = false;
      if (musicTimer) window.clearTimeout(musicTimer);
    },
    jump() {
      blip(320, 640, 0.14, 'sine', 0.14);
    },
    gobble() {
      blip(500, 240, 0.12, 'sawtooth', 0.1);
      window.setTimeout(() => blip(520, 260, 0.1, 'sawtooth', 0.09), 90);
    },
    pickup() {
      const ac = ensure();
      if (!ac || !enabled) return;
      const now = ac.currentTime;
      pluck(660, now, 0.12, 'sine', 0.14);
      pluck(880, now + 0.08, 0.16, 'sine', 0.14);
    },
    gravy() {
      const ac = ensure();
      if (!ac || !enabled) return;
      const now = ac.currentTime;
      [523, 659, 784, 1047].forEach((f, i) => pluck(f, now + i * 0.07, 0.2, 'triangle', 0.13));
    },
    hit() {
      blip(220, 55, 0.35, 'sawtooth', 0.2);
    },
    caught() {
      const ac = ensure();
      if (!ac || !enabled) return;
      const now = ac.currentTime;
      [392, 370, 349, 311].forEach((f, i) => pluck(f, now + i * 0.22, 0.3, 'sawtooth', 0.14));
    },
    escaped() {
      const ac = ensure();
      if (!ac || !enabled) return;
      const now = ac.currentTime;
      [523, 659, 784, 1047, 1319].forEach((f, i) => pluck(f, now + i * 0.11, 0.3, 'triangle', 0.14));
    },
    spotted() {
      blip(880, 880, 0.09, 'square', 0.12);
      window.setTimeout(() => blip(880, 880, 0.09, 'square', 0.12), 130);
    },
  };
}
