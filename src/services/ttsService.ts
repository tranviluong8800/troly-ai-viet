import { SpeechRate, VoiceGender, VoiceRegion } from "../types/assistant";

export interface SpeakOptions {
  text: string;
  voiceGender: VoiceGender;
  voiceRegion: VoiceRegion;
  voicePackId: string;
  speechRate: SpeechRate;
  onAmplitude?: (level: number) => void;
  onEnded?: () => void;
}

class TtsService {
  private currentAudio: HTMLAudioElement | null = null;
  private rafId: number | null = null;
  private stopped = false;

  stop(): void {
    this.stopped = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.currentAudio = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  private getApiBaseUrl(): string {
    const raw = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || "";
    return raw.replace(/\/+$/, "");
  }

  private fallbackBrowserSpeech(options: SpeakOptions): Promise<void> {
    return new Promise((resolve) => {
      if (this.stopped || typeof window === "undefined" || !("speechSynthesis" in window)) {
        options.onEnded?.();
        resolve();
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(options.text);
        utter.lang = "vi-VN";
        utter.rate = options.speechRate === "slow" ? 0.85 : options.speechRate === "fast" ? 1.18 : 1.0;

        let tick = 0;
        const pulse = () => {
          if (this.stopped) return;
          tick += 1;
          options.onAmplitude?.(0.35 + Math.abs(Math.sin(tick * 0.35)) * 0.55);
          this.rafId = requestAnimationFrame(pulse);
        };

        utter.onstart = () => {
          pulse();
        };
        utter.onend = () => {
          if (this.rafId !== null) cancelAnimationFrame(this.rafId);
          options.onAmplitude?.(0);
          options.onEnded?.();
          resolve();
        };
        utter.onerror = () => {
          if (this.rafId !== null) cancelAnimationFrame(this.rafId);
          options.onAmplitude?.(0);
          options.onEnded?.();
          resolve();
        };

        window.speechSynthesis.speak(utter);
      } catch {
        options.onAmplitude?.(0);
        options.onEnded?.();
        resolve();
      }
    });
  }

  async speak(options: SpeakOptions): Promise<void> {
    this.stop();
    this.stopped = false;

    const baseUrl = this.getApiBaseUrl();
    try {
      const res = await fetch(`${baseUrl}/api/assistant/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: options.text,
          voiceGender: options.voiceGender,
          region: options.voiceRegion,
          voicePackId: options.voicePackId,
          speechRate: options.speechRate,
        }),
      });

      if (!res.ok || this.stopped) {
        await this.fallbackBrowserSpeech(options);
        return;
      }

      const data = await res.json();
      if (!data?.audioBase64 || this.stopped) {
        await this.fallbackBrowserSpeech(options);
        return;
      }

      const mime = data.mimeType || "audio/wav";
      const audio = new Audio(`data:${mime};base64,${data.audioBase64}`);
      this.currentAudio = audio;

      await new Promise<void>((resolve) => {
        let tick = 0;
        const animate = () => {
          if (this.stopped || audio.paused || audio.ended) return;
          tick += 1;
          options.onAmplitude?.(0.3 + Math.abs(Math.sin(tick * 0.28)) * 0.65);
          this.rafId = requestAnimationFrame(animate);
        };

        audio.onplay = () => {
          animate();
        };
        audio.onended = () => {
          if (this.rafId !== null) cancelAnimationFrame(this.rafId);
          options.onAmplitude?.(0);
          this.currentAudio = null;
          options.onEnded?.();
          resolve();
        };
        audio.onerror = () => {
          if (this.rafId !== null) cancelAnimationFrame(this.rafId);
          this.currentAudio = null;
          this.fallbackBrowserSpeech(options).then(resolve);
        };

        audio.play().catch(() => {
          if (this.rafId !== null) cancelAnimationFrame(this.rafId);
          this.currentAudio = null;
          this.fallbackBrowserSpeech(options).then(resolve);
        });
      });
    } catch {
      if (!this.stopped) {
        await this.fallbackBrowserSpeech(options);
      }
    }
  }
}

export const ttsService = new TtsService();
