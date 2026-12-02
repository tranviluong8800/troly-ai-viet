import { SpeechRate, VoiceGender, VoiceRegion } from "../types/assistant";
import { audioEngine } from "../utils/audioEngine";

interface NativeSpeechBridge {
  speak?: (text: string, rate: number, pitch: number, volume: number) => void;
  stopSpeaking?: () => void;
}

function getNativeSpeechBridge(): NativeSpeechBridge | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as { AndroidAssistant?: NativeSpeechBridge };
  return win.AndroidAssistant || null;
}

export interface SpeakOptions {
  text: string;
  voiceGender: VoiceGender;
  voiceRegion: VoiceRegion;
  voicePackId: string;
  speechRate: SpeechRate;
  onAmplitude: (level: number) => void;
  onEnded: () => void;
}

class TtsService {
  private amplitudeTimer: number | null = null;
  private activeAudio: HTMLAudioElement | null = null;
  private fallbackTimer: number | null = null;
  private endedCallback: (() => void) | null = null;

  public stop(): void {
    if (this.amplitudeTimer !== null) {
      clearInterval(this.amplitudeTimer);
      this.amplitudeTimer = null;
    }
    if (this.fallbackTimer !== null) {
      clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.src = "";
      } catch {
        // ignore
      }
      this.activeAudio = null;
    }
    try {
      getNativeSpeechBridge()?.stopSpeaking?.();
    } catch {
      // ignore
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    audioEngine.setDucked(false);
    this.endedCallback?.();
    this.endedCallback = null;
  }

  public async speak(options: SpeakOptions): Promise<void> {
    const {
      text,
      voiceGender,
      voiceRegion,
      voicePackId,
      speechRate,
      onAmplitude,
      onEnded,
    } = options;

    this.stop();
    this.endedCallback = onEnded;

    const cleanText = text.trim();
    if (!cleanText) {
      this.stop();
      return;
    }

    audioEngine.setDucked(true);

    const rateMultiplier = speechRate === "slow" ? 0.84 : speechRate === "fast" ? 1.18 : 1.0;
    const basePitch =
      voicePackId === "chau-tinh-tri"
        ? 1.24
        : voicePackId === "tre-con"
          ? 1.38
          : voicePackId === "ong-chu-mien-tay"
            ? 0.86
            : voicePackId === "thay-giao"
              ? 0.94
              : voicePackId === "nghiem-tuc"
                ? 0.96
                : voiceGender === "male"
                  ? 0.88
                  : 1.08;

    const vol = audioEngine.getAssistantVolume();

    // Start animated speech amplitude loop
    let tick = 0;
    this.amplitudeTimer = window.setInterval(() => {
      tick += 1;
      const lvl = 0.25 + Math.abs(Math.sin(tick * 0.45)) * 0.65;
      onAmplitude(lvl);
    }, 90);

    const finishSpeaking = () => {
      if (this.amplitudeTimer !== null) {
        clearInterval(this.amplitudeTimer);
        this.amplitudeTimer = null;
      }
      if (this.fallbackTimer !== null) {
        clearTimeout(this.fallbackTimer);
        this.fallbackTimer = null;
      }
      onAmplitude(0);
      audioEngine.setDucked(false);
      const cb = this.endedCallback;
      this.endedCallback = null;
      cb?.();
    };

    // 1. Native Android TTS bridge if available
    const nativeBridge = getNativeSpeechBridge();
    if (nativeBridge?.speak) {
      try {
        nativeBridge.speak(cleanText, rateMultiplier, basePitch, vol);
        const estimatedMs = Math.max(1800, Math.min(18000, cleanText.length * 75));
        this.fallbackTimer = window.setTimeout(finishSpeaking, estimatedMs);
        return;
      } catch {
        // fallback below
      }
    }

    // 2. Try backend TTS synthesis endpoint if available
    try {
      const resp = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: cleanText,
          voiceGender,
          voiceRegion,
          voicePackId,
          speechRate,
        }),
      });
      if (resp.ok) {
        const contentType = resp.headers.get("content-type") || "";
        if (contentType.includes("audio")) {
          const blob = await resp.blob();
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          audio.volume = Math.max(0.05, Math.min(1, vol));
          this.activeAudio = audio;
          audio.onended = () => {
            URL.revokeObjectURL(url);
            this.activeAudio = null;
            finishSpeaking();
          };
          audio.onerror = () => {
            URL.revokeObjectURL(url);
            this.activeAudio = null;
            finishSpeaking();
          };
          await audio.play();
          return;
        }
      }
    } catch {
      // fallback to browser Web Speech API
    }

    // 3. Browser SpeechSynthesis fallback
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        const utter = new SpeechSynthesisUtterance(cleanText);
        utter.lang = "vi-VN";
        utter.rate = rateMultiplier;
        utter.pitch = basePitch;
        utter.volume = Math.max(0.05, Math.min(1, vol));

        const voices = window.speechSynthesis.getVoices();
        const viVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith("vi")) || voices[0];
        if (viVoice) utter.voice = viVoice;

        utter.onend = finishSpeaking;
        utter.onerror = finishSpeaking;

        const estimatedMs = Math.max(2000, Math.min(20000, cleanText.length * 80));
        this.fallbackTimer = window.setTimeout(finishSpeaking, estimatedMs);

        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // fallback below
      }
    }

    // 4. Pure visual simulation fallback if no TTS engine is present
    const simMs = Math.max(1500, Math.min(10000, cleanText.length * 65));
    this.fallbackTimer = window.setTimeout(finishSpeaking, simMs);
  }
}

export const ttsService = new TtsService();
