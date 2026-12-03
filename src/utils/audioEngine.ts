class AudioEngine {
  private ctx: AudioContext | null = null;
  private duckGain: GainNode | null = null;
  private bgOsc: OscillatorNode | null = null;
  private isPlayingBg = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  startBackgroundMusic(mediaVolumePercent: number): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      this.isPlayingBg = true;
      return;
    }
    this.stopBackgroundMusic();

    const gain = ctx.createGain();
    gain.gain.value = Math.max(0.01, Math.min(0.18, (mediaVolumePercent / 100) * 0.14));
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = 220;
    osc.connect(gain);
    osc.start();

    this.bgOsc = osc;
    this.duckGain = gain;
    this.isPlayingBg = true;
  }

  stopBackgroundMusic(): void {
    try {
      this.bgOsc?.stop();
      this.bgOsc?.disconnect();
      this.duckGain?.disconnect();
    } catch {
      // ignore
    }
    this.bgOsc = null;
    this.duckGain = null;
    this.isPlayingBg = false;
  }

  setMusicDucking(ducked: boolean, mediaVolumePercent: number, autoDuck: boolean): void {
    if (!this.duckGain || !this.ctx) return;
    const baseGain = Math.max(0.01, Math.min(0.18, (mediaVolumePercent / 100) * 0.14));
    const targetGain = ducked && autoDuck ? baseGain * 0.25 : baseGain;
    try {
      this.duckGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.08);
    } catch {
      this.duckGain.gain.value = targetGain;
    }
  }

  isBackgroundMusicActive(): boolean {
    return this.isPlayingBg;
  }
}

export const audioEngine = new AudioEngine();
