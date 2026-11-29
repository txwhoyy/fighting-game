// Duel Arena — synthesized sound effects.
// One clear job: every sound the game makes, built with WebAudio, no audio files.
// The context is created lazily on the first user gesture so autoplay rules never block it.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (Ctor) this.ctx = new Ctor();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  unlock() {
    this.ensure();
  }

  tone(freq, duration, type, volume, slideTo) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noise(duration, volume, filterFreq) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(now);
  }

  punch() {
    this.noise(0.09, 0.5, 900);
    this.tone(140, 0.1, 'sine', 0.5, 55);
  }

  kick() {
    this.noise(0.14, 0.6, 600);
    this.tone(100, 0.16, 'sine', 0.6, 40);
  }

  bolt() {
    this.tone(700, 0.28, 'sawtooth', 0.16, 180);
    this.noise(0.25, 0.25, 2400);
  }

  block() {
    this.tone(880, 0.06, 'square', 0.12, 660);
    this.noise(0.05, 0.2, 3200);
  }

  jump() {
    this.tone(280, 0.12, 'sine', 0.12, 520);
  }

  bell() {
    this.tone(1244, 0.7, 'sine', 0.3);
    this.tone(1866, 0.5, 'sine', 0.14);
  }

  ko() {
    this.noise(0.5, 0.7, 400);
    this.tone(90, 0.6, 'sine', 0.7, 30);
    this.tone(55, 0.8, 'triangle', 0.5, 28);
  }

  win() {
    [523, 659, 784, 1046].forEach((freq, i) => {
      window.setTimeout(() => this.tone(freq, 0.22, 'triangle', 0.25), i * 110);
    });
  }
}
