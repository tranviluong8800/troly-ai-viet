// Web Audio API engine for independent Assistant Volume, Background Music Player,
// smooth Auto-Ducking, and real-time voice amplitude level callbacks.

class AssistantAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private assistantGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private musicTimer: number | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private levelRaf: number | null = null;

  private isMusicPlaying = false;
  private mediaVol = 0.65;
  private assistantVol = 0.7;
  private autoDuck = true;
  private isSpeaking = false;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.musicGain) {
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.mediaVol;
      this.musicGain.connect(this.ctx.destination);
    }
    if (!this.assistantGain) {
      this.assistantGain = this.ctx.createGain();
      this.assistantGain.gain.value = this.assistantVol;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.assistantGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  public setMediaVolume(percent: number) {
    this.mediaVol = Math.max(0, Math.min(1, percent / 100));
    if (this.ctx && this.musicGain && !this.isSpeaking) {
      this.musicGain.gain.setTargetAtTime(this.mediaVol, this.ctx.currentTime, 0.08);
    }
  }

  public setAssistantVolume(percent: number) {
    this.assistantVol = Math.max(0, Math.min(1, percent / 100));
    if (this.ctx && this.assistantGain) {
      this.assistantGain.gain.setTargetAtTime(this.assistantVol, this.ctx.currentTime, 0.05);
    }
  }

  public setAutoDuck(enabled: boolean) {
    this.autoDuck = enabled;
  }

  public getAssistantVolume() {
    return this.assistantVol;
  }

  public getIsMusicPlaying() {
    return this.isMusicPlaying;
  }

  public startBackgroundMusic() {
    const ctx = this.ensureContext();
    if (this.isMusicPlaying) return;
    this.isMusicPlaying = true;

    const chords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 349.23], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
    ];
    let step = 0;

    const playBar = () => {
      if (!this.isMusicPlaying || !this.ctx || !this.musicGain) return;
      const now = this.ctx.currentTime;
      const chord = chords[step % chords.length];
      step++;

      chord.forEach((freq, idx) => {
        if (!this.ctx || !this.musicGain) return;
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(950, now);

        noteGain.gain.setValueAtTime(0.001, now);
        noteGain.gain.linearRampToValueAtTime(0.075, now + 0.25);
        noteGain.gain.exponentialRampToValueAtTime(0.001, now + 2.2);

        osc.connect(filter);
        filter.connect(noteGain);
        noteGain.connect(this.musicGain);

        osc.start(now);
        osc.stop(now + 2.3);
      });
    };

    playBar();
    this.musicTimer = window.setInterval(playBar, 2200);
    if (this.musicGain) {
      const target = this.isSpeaking && this.autoDuck ? this.mediaVol * 0.14 : this.mediaVol;
      this.musicGain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
    }
  }

  public stopBackgroundMusic() {
    this.isMusicPlaying = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private duckMusic() {
    this.isSpeaking = true;
    if (this.ctx && this.musicGain && this.autoDuck && this.isMusicPlaying) {
      this.musicGain.gain.setTargetAtTime(this.mediaVol * 0.14, this.ctx.currentTime, 0.12);
    }
  }

  private restoreMusic() {
    this.isSpeaking = false;
    if (this.ctx && this.musicGain && this.isMusicPlaying) {
      this.musicGain.gain.setTargetAtTime(this.mediaVol, this.ctx.currentTime, 0.25);
    }
  }

  public beginExternalSpeechDucking() {
    this.ensureContext();
    this.duckMusic();
  }

  public endExternalSpeechDucking() {
    this.restoreMusic();
  }

  public stopSpeaking() {
    if (this.activeSource) {
      try {
        this.activeSource.stop();
      } catch {
        // ignore
      }
      this.activeSource = null;
    }
    if (this.levelRaf !== null) {
      cancelAnimationFrame(this.levelRaf);
      this.levelRaf = null;
    }
    this.restoreMusic();
  }

  public async playWavBase64(
    base64Audio: string,
    onAmplitude?: (level: number) => void,
    onEnded?: () => void
  ): Promise<void> {
    this.stopSpeaking();
    const ctx = this.ensureContext();
    if (ctx.state === "suspended") {
      await Promise.race([
        ctx.resume().catch(() => {}),
        new Promise<void>((resolve) => window.setTimeout(resolve, 180)),
      ]);
      if ((ctx.state as AudioContextState) !== "running") {
        throw new Error("AudioContext is suspended");
      }
    }

    this.duckMusic();

    const binary = atob(base64Audio);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    if (this.assistantGain) {
      source.connect(this.assistantGain);
    } else {
      source.connect(ctx.destination);
    }

    this.activeSource = source;

    const pumpLevels = () => {
      if (!this.analyser || this.activeSource !== source) return;
      const data = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      const avg = sum / data.length / 255;
      onAmplitude?.(Math.min(1, avg * 2.2));
      this.levelRaf = requestAnimationFrame(pumpLevels);
    };

    return new Promise<void>((resolve) => {
      let settled = false;
      const safetyMs = Math.max(1500, Math.round(audioBuffer.duration * 1000) + 1500);
      const safetyTimer = window.setTimeout(() => {
        finish();
      }, safetyMs);

      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(safetyTimer);
        if (this.activeSource === source) {
          this.activeSource = null;
        }
        if (this.levelRaf !== null) {
          cancelAnimationFrame(this.levelRaf);
          this.levelRaf = null;
        }
        onAmplitude?.(0);
        this.restoreMusic();
        onEnded?.();
        resolve();
      };

      source.onended = finish;
      source.start(0);
      pumpLevels();
    });
  }
}

export const audioEngine = new AssistantAudioEngine();
