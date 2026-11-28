/* ==========================================================================
   Pastel Music Box & Gentle Sound Effects (Pure Web Audio API)
   No external audio files required — works 100% natively on GitHub Pages.
   ========================================================================== */

class PastelAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.bgmTimer = null;
    this.noteIndex = 0;

    // Gentle dreamy waltz / music-box sequence (frequencies in Hz)
    // Inspired by delicate celesta & romantic music box chords
    this.waltzNotes = [
      // Phrase 1 (F major / D minor dreamy feel)
      523.25, 659.25, 783.99, 659.25, 587.33, 659.25,
      523.25, 440.00, 523.25, 659.25, 587.33, 0,
      // Phrase 2
      587.33, 698.46, 880.00, 783.99, 698.46, 659.25,
      587.33, 523.25, 587.33, 659.25, 523.25, 0,
      // Phrase 3 (gentle sparkle lift)
      783.99, 880.00, 1046.50, 880.00, 783.99, 659.25,
      698.46, 783.99, 659.25, 587.33, 523.25, 0
    ];

    this.bassNotes = [
      261.63, 0, 0, 220.00, 0, 0,
      174.61, 0, 0, 196.00, 0, 0,
      293.66, 0, 0, 196.00, 0, 0,
      261.63, 0, 0, 261.63, 0, 0,
      261.63, 0, 0, 220.00, 0, 0,
      174.61, 0, 0, 196.00, 261.63, 0
    ];
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return true;
  }

  toggle() {
    if (!this.enabled) {
      if (!this.ensureContext()) return false;
      this.enabled = true;
      this.startBgm();
      this.chime();
    } else {
      this.enabled = false;
      this.stopBgm();
    }
    return this.enabled;
  }

  playTone(freq, duration = 0.55, volume = 0.06, type = 'sine', delay = 0) {
    if (!this.enabled || !this.ctx || !freq) return;
    const now = this.ctx.currentTime + delay;

    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const harmGain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    // Subtle music-box shimmer overtone
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    harmGain.gain.setValueAtTime(0.0001, now);
    harmGain.gain.exponentialRampToValueAtTime(volume * 0.16, now + 0.02);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.6);

    osc.connect(gain);
    harmonic.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration + 0.04);
    harmonic.stop(now + duration + 0.04);
  }

  startBgm() {
    this.stopBgm();
    this.bgmTimer = setInterval(() => {
      if (!this.enabled) return;
      const idx = this.noteIndex % this.waltzNotes.length;
      const melody = this.waltzNotes[idx];
      const bass = this.bassNotes[idx];

      if (melody) this.playTone(melody, 0.72, 0.036, 'sine', 0);
      if (bass) this.playTone(bass, 1.05, 0.022, 'triangle', 0);
      this.noteIndex++;
    }, 460);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  step() {
    if (!this.enabled) return;
    const pitch = 240 + Math.random() * 45;
    this.playTone(pitch, 0.06, 0.015, 'triangle', 0);
  }

  chime() {
    if (!this.enabled) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      this.playTone(n, 0.45, 0.048, 'sine', i * 0.065);
    });
  }

  ballet() {
    if (!this.enabled) return;
    // Magical Nutcracker-like celesta arpeggio
    [659.25, 783.99, 987.77, 1174.66, 1318.51, 987.77, 1567.98].forEach((n, i) => {
      this.playTone(n, 0.6, 0.045, 'sine', i * 0.075);
    });
  }

  sizzle() {
    if (!this.enabled || !this.ctx) return;
    // Soft warm filtered noise burst for BBQ sizzle + happy chime
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.35);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.5));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 3400;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.045, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();

    this.playTone(587.33, 0.35, 0.04, 'sine', 0.12);
    this.playTone(880.0, 0.45, 0.045, 'sine', 0.22);
  }

  pop() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  blowCandles() {
    if (!this.enabled || !this.ctx) return;
    // Gentle soft breath whoosh
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.42);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.09;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();

    // Cheerful pastel Happy Birthday melody motif!
    const bdayMelody = [
      { f: 523.25, t: 0.38, d: 0.28 }, // C5
      { f: 523.25, t: 0.62, d: 0.22 }, // C5
      { f: 587.33, t: 0.85, d: 0.42 }, // D5
      { f: 523.25, t: 1.28, d: 0.42 }, // C5
      { f: 698.46, t: 1.72, d: 0.45 }, // F5
      { f: 659.25, t: 2.18, d: 0.78 }, // E5
      { f: 783.99, t: 2.85, d: 0.35 }, // sparkle G5
      { f: 1046.5, t: 3.10, d: 0.85 }  // sparkle C6
    ];
    bdayMelody.forEach((n) => this.playTone(n.f, n.d, 0.062, 'sine', n.t));
  }

  hearts() {
    if (!this.enabled) return;
    [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((n, i) => {
      this.playTone(n, 0.5, 0.045, 'sine', i * 0.07);
    });
  }
}

window.pastelAudio = new PastelAudio();
