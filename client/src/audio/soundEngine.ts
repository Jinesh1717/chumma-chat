class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private lastSoundboardTime: number = 0;

  constructor() {}

  private initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public toggleMute(): boolean {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  // --- Soundboard Triggers ---
  public playSoundboard(soundId: string, bypassDebounce: boolean = false): boolean {
    if (this.isMuted) return false;
    const now = Date.now();
    if (!bypassDebounce && now - this.lastSoundboardTime < 4000) {
      return false; // Debounce active
    }
    this.lastSoundboardTime = now;

    switch (soundId) {
      case 'vine-boom':
        this.playVineBoom();
        break;
      case 'bruh':
        this.playBruh();
        break;
      case 'cricket':
        this.playCricket();
        break;
      case 'suspense':
        this.playSuspense();
        break;
      case 'badumtss':
        this.playBaDumTss();
        break;
      case 'airhorn':
        this.playAirhorn();
        break;
    }
    return true;
  }

  // 1. Vine Boom: heavy sub-bass impact with distortion drop
  private playVineBoom() {
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(32, ctx.currentTime + 0.45);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(250, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.8);

    gain.gain.setValueAtTime(0.45, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.95);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 1.0);
  }

  // 2. Bruh: formant vocal drop
  private playBruh() {
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(88, ctx.currentTime + 0.4);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(550, ctx.currentTime);
    filter.Q.setValueAtTime(4.0, ctx.currentTime);

    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.5);
  }

  // 3. Cricket chirps
  private playCricket() {
    const ctx = this.initContext();
    if (!ctx) return;

    for (let chirp = 0; chirp < 3; chirp++) {
      const startTime = ctx.currentTime + chirp * 0.18;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(4600, startTime);
      osc.frequency.setValueAtTime(4900, startTime + 0.04);
      osc.frequency.setValueAtTime(4500, startTime + 0.08);

      gain.gain.setValueAtTime(0.08, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.13);
    }
  }

  // 4. Suspense strings
  private playSuspense() {
    const ctx = this.initContext();
    if (!ctx) return;

    const notes = [1318.5, 1396.9, 1567.9]; // E6, F6, G6 dissonance
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.06);

      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.85);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + idx * 0.06);
      osc.stop(ctx.currentTime + 0.9);
    });
  }

  // 5. Ba-Dum-Tss drum combo
  private playBaDumTss() {
    const ctx = this.initContext();
    if (!ctx) return;

    // Ba (snare/kick)
    const t0 = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.frequency.setValueAtTime(140, t0);
    osc1.frequency.exponentialRampToValueAtTime(45, t0 + 0.12);
    g1.gain.setValueAtTime(0.3, t0);
    g1.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
    osc1.connect(g1);
    g1.connect(ctx.destination);
    osc1.start(t0);
    osc1.stop(t0 + 0.15);

    // Dum
    const t1 = t0 + 0.18;
    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.frequency.setValueAtTime(160, t1);
    osc2.frequency.exponentialRampToValueAtTime(50, t1 + 0.14);
    g2.gain.setValueAtTime(0.3, t1);
    g2.gain.exponentialRampToValueAtTime(0.001, t1 + 0.16);
    osc2.connect(g2);
    g2.connect(ctx.destination);
    osc2.start(t1);
    osc2.stop(t1 + 0.17);

    // Tss (cymbal splash)
    const t2 = t0 + 0.38;
    const bufferSize = ctx.sampleRate * 0.4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6000, t2);

    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.18, t2);
    g3.gain.exponentialRampToValueAtTime(0.001, t2 + 0.38);

    noise.connect(filter);
    filter.connect(g3);
    g3.connect(ctx.destination);
    noise.start(t2);
    noise.stop(t2 + 0.4);
  }

  // 6. Airhorn: reggae triple blast
  private playAirhorn() {
    const ctx = this.initContext();
    if (!ctx) return;

    const blasts = [0, 0.12, 0.24];
    blasts.forEach(dt => {
      const startTime = ctx.currentTime + dt;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(466.16, startTime); // Bb4
      osc.frequency.setValueAtTime(493.88, startTime + 0.05); // B4

      gain.gain.setValueAtTime(0.18, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.11);
    });
  }

  // --- Chat UI Micro-Interactions ---
  public playMatchSuccess() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const chords = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    chords.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08);

      gain.gain.setValueAtTime(0.1, ctx.currentTime + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.08);
      osc.stop(ctx.currentTime + i * 0.08 + 0.45);
    });
  }

  public playMessagePing() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.06);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.15);
  }

  public playWarningBuzzer() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, ctx.currentTime);
    osc.frequency.setValueAtTime(110, ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.32);
  }

  public playSkipWhoosh() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(700, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.18);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.24);
  }

  public playDropToken() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.11);
  }

  // Connection sequence cues
  public playWhoosh() {
    this.playSkipWhoosh();
  }

  public playChime() {
    this.playMatchSuccess();
  }

  public playLinkClick() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1100, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1600, ctx.currentTime + 0.04);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.08);
  }

  public triggerHaptic(pattern: number | number[] = 25) {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  }

  // Legacy stubs for backwards compatibility
  public updateEngine(_speed: number, _accel: boolean) {}
  public playZoneChime() {
    this.playMatchSuccess();
  }
}

export const sounds = new SoundEngine();
