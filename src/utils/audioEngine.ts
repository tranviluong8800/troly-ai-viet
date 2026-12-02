class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private isMusicPlaying = false;
  private mediaVolume = 0.65;
  private assistantVolume = 0.7;
  private autoDuck = true;
  private isDucked = false;
  private noteTimer: number | null = null;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.musicGain && this.ctx) {
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.computeEffectiveMusicGain();
      this.musicGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private computeEffectiveMusicGain(): number {
    if (!this.isMusicPlaying) return 0.0001;
    const base = Math.max(0.02, Math.min(1, this.mediaVolume)) * 0.14;
    return this.isDucked && this.autoDuck ? base * 0.22 : base;
  }

  private applyMusicGain() {
    if (!this.ctx || !this.musicGain) return;
    const target = this.computeEffectiveMusicGain();
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  setMediaVolume(percent: number) {
    this.mediaVolume = Math.max(0, Math.min(1, percent / 100));
    this.applyMusicGain();
  }

  setAssistantVolume(percent: number) {
    this.assistantVolume = Math.max(0, Math.min(1, percent / 100));
  }

  getAssistantVolume(): number {
    return this.assistantVolume;
  }

  setAutoDuck(enabled: boolean) {
    this.autoDuck = enabled;
    this.applyMusicGain();
  }

  setDucked(ducked: boolean) {
    this.isDucked = ducked;
    this.applyMusicGain();
  }

  startBackgroundMusic() {
    const ctx = this.ensureContext();
    this.isMusicPlaying = true;
    this.applyMusicGain();

    if (!ctx || this.noteTimer !== null) return;

    // Gentle lofi chord frequencies (Cmaj7 / Am7 / Fmaj7 / G6 style)
    const freqs = [261.63, 329.63, 392.0, 493.88, 220.0, 261.63, 329.63, 392.0];
    this.noteTimer = window.setInterval(() => {
      if (!this.isMusicPlaying || !this.ctx || !this.musicGain) return;
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freqs[this.step % freqs.length], now);

      noteGain.gain.setValueAtTime(0.001, now);
      noteGain.gain.linearRampToValueAtTime(0.35, now + 0.08);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

      osc.connect(noteGain);
      noteGain.connect(this.musicGain);

      osc.start(now);
      osc.stop(now + 1.2);
      this.step += 1;
    }, 1200);
  }

  stopBackgroundMusic() {
    this.isMusicPlaying = false;
    this.applyMusicGain();
    if (this.noteTimer !== null) {
      clearInterval(this.noteTimer);
      this.noteTimer = null;
    }
  }

  isPlayingMusic(): boolean {
    return this.isMusicPlaying;
  }

  playTone(freq = 587.33, durationSec = 0.14) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.05, this.assistantVolume * 0.22), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  createAnalyserForStream(stream: MediaStream): {
    analyser: AnalyserNode;
    cleanup: () => void;
  } | null {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    return {
      analyser,
      cleanup: () => {
        try {
          source.disconnect();
        } catch {
          // ignore
        }
      },
    };
  }
}

export const audioEngine = new AmbientAudioEngine();
