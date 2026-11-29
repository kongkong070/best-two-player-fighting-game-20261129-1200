// Ember Clash — synthesized sound effects, no audio files needed.
// One clear job: tiny WebAudio blips for hits, blocks, specials and round ends.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Lazily created on the first user gesture so browsers allow playback.
  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  // A short oscillator burst: frequency slide, gain envelope, done.
  blip(freqFrom, freqTo, seconds, type, volume) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  swing() { this.blip(320, 180, 0.07, 'triangle', 0.08); }
  hit() { this.blip(220, 60, 0.14, 'square', 0.22); this.blip(440, 90, 0.08, 'sawtooth', 0.1); }
  heavyHit() { this.blip(160, 40, 0.22, 'square', 0.3); this.blip(90, 30, 0.25, 'sine', 0.25); }
  block() { this.blip(600, 500, 0.06, 'triangle', 0.12); }
  jump() { this.blip(280, 520, 0.12, 'sine', 0.1); }
  special() { this.blip(520, 1200, 0.25, 'sawtooth', 0.14); this.blip(180, 60, 0.2, 'square', 0.12); }
  ko() { this.blip(440, 110, 0.6, 'sawtooth', 0.25); this.blip(220, 55, 0.7, 'square', 0.2); }
  round() { this.blip(523, 523, 0.12, 'triangle', 0.16); this.blip(784, 784, 0.2, 'triangle', 0.16); }
}
