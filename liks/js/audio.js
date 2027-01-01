const STORAGE_KEY = "liksksks_muted_v1";

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.rainGain = null;
    this.rainStarted = false;
    this.rainLevel = 0;
    this.lastPurr = 0;
    this.muted = false;
    try {
      this.muted = localStorage.getItem(STORAGE_KEY) === "1";
    } catch (_) {
      this.muted = false;
    }
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === "suspended" && !this.muted) {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.72;
      this.master.connect(this.ctx.destination);
      return true;
    } catch (_) {
      return false;
    }
  }

  unlock() {
    this.ensureContext();
  }

  setSuspended(paused) {
    if (!this.ctx) return;
    if (paused && this.ctx.state === "running") {
      this.ctx.suspend().catch(() => {});
    } else if (!paused && !this.muted && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(value) {
    this.muted = Boolean(value);
    try {
      localStorage.setItem(STORAGE_KEY, this.muted ? "1" : "0");
    } catch (_) {}
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, now, 0.08);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) this.unlock();
    return this.muted;
  }

  playBoxTap(step) {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(140 + step * 35, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.14);
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.18);

    if (step < 3) {
      this.playNote(step === 1 ? 523.25 : 659.25, now + 0.05, 0.35, 0.12);
    } else {
      const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      chord.forEach((f, i) => this.playNote(f, now + i * 0.075, 0.8, 0.13));
    }
  }

  playMeow(pitchMul = 1.0) {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(490 * pitchMul, now);
    osc.frequency.exponentialRampToValueAtTime(790 * pitchMul, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(620 * pitchMul, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(420 * pitchMul, now + 0.42);

    filt.type = "bandpass";
    filt.Q.value = 3.2;
    filt.frequency.setValueAtTime(880 * pitchMul, now);
    filt.frequency.exponentialRampToValueAtTime(1650 * pitchMul, now + 0.12);
    filt.frequency.exponentialRampToValueAtTime(1020 * pitchMul, now + 0.42);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.47);
  }

  playPurr() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastPurr < 0.55) return;
    this.lastPurr = now;

    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.value = 54;
    lfo.type = "sine";
    lfo.frequency.value = 25;
    lfoGain.gain.value = 0.055;
    filt.type = "lowpass";
    filt.frequency.value = 170;

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    lfo.connect(lfoGain);
    lfoGain.connect(g.gain);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.master);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.65);
    lfo.stop(now + 0.65);
  }

  playPurrFinale() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
    notes.forEach((f, i) => {
      this.playNote(f, now + i * 0.085, 1.45, 0.105);
      this.playNote(f * 0.5, now + i * 0.085 + 0.04, 1.2, 0.045);
    });
    this.lastPurr = 0;
    this.playPurr();
  }

  playCall() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.14;
      const bufSize = Math.floor(this.ctx.sampleRate * 0.06);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let j = 0; j < bufSize; j++) data[j] = (Math.random() * 2 - 1) * (1 - j / bufSize);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const hp = this.ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.value = 5200 + i * 350;
      hp.Q.value = 2.0;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

      src.connect(hp);
      hp.connect(g);
      g.connect(this.master);
      src.start(t);
    }
    this.playNote(783.99, now + 0.1, 0.55, 0.08);
    this.playNote(1046.5, now + 0.22, 0.65, 0.07);
  }

  playSplash() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const base = 420 + Math.random() * 140;
    this.playNote(base, now, 0.22, 0.09);
    this.playNote(base * 1.48, now + 0.05, 0.3, 0.06);
  }

  playChime(index = 0) {
    if (this.muted || !this.ensureContext()) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const now = this.ctx.currentTime;
    const f = scale[index % scale.length];
    this.playNote(f, now, 0.65, 0.12);
    this.playNote(f * 1.5, now + 0.07, 0.7, 0.07);
  }

  playNote(freq, startTime, duration, volume = 0.12) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, startTime);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(volume, startTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(g);
    g.connect(this.master);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}