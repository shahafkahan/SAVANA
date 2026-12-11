class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq, endFreq, dur, type = 'square', vol = 0.14) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  noise(dur, vol = 0.12, highpass = 600) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  uiClick() { this.tone(520, 780, 0.07, 'triangle', 0.1); }
  jump() { this.tone(180, 420, 0.14, 'sine', 0.12); }
  hitLight() { this.tone(240, 70, 0.1, 'square', 0.15); this.noise(0.08, 0.12, 900); }
  hitHeavy() { this.tone(150, 42, 0.2, 'sawtooth', 0.22); this.noise(0.16, 0.2, 400); }
  block() { this.tone(680, 320, 0.08, 'triangle', 0.13); }
  parry() { this.tone(920, 1480, 0.14, 'triangle', 0.18); this.tone(1320, 1760, 0.12, 'sine', 0.12); }
  guardBreak() { this.tone(180, 55, 0.28, 'sawtooth', 0.22); this.noise(0.22, 0.2, 320); }
  clash() { this.tone(760, 1180, 0.12, 'square', 0.16); this.noise(0.1, 0.15, 1600); }
  splash() { this.noise(0.18, 0.14, 1400); this.tone(480, 260, 0.14, 'sine', 0.08); }
  scrubber() { this.tone(110, 145, 0.55, 'sawtooth', 0.13); this.noise(0.5, 0.09, 1100); }
  v8Rev() {
    this.tone(68, 128, 0.35, 'sawtooth', 0.14);
    this.tone(102, 190, 0.35, 'triangle', 0.09);
  }
  horn() {
    this.tone(330, 325, 0.36, 'sawtooth', 0.14);
    this.tone(415, 410, 0.36, 'sawtooth', 0.12);
  }
  screech() { this.tone(1150, 740, 0.28, 'sawtooth', 0.09); this.noise(0.24, 0.1, 1800); }
  roundBeep(high = false) { this.tone(high ? 880 : 440, high ? 1020 : 440, 0.18, 'square', 0.12); }
  koExplosion() { this.tone(130, 28, 0.55, 'sawtooth', 0.25); this.noise(0.45, 0.25, 220); }
}

export const sound = new SoundEngine();

const unlockAudio = () => {
  sound.init();
  document.removeEventListener('pointerdown', unlockAudio);
  document.removeEventListener('touchstart', unlockAudio);
};

document.addEventListener('pointerdown', unlockAudio, { passive: true });
document.addEventListener('touchstart', unlockAudio, { passive: true });
