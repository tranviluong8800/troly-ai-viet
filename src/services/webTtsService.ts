import { SpeechRate, VoiceGender, VoiceRegion } from "../types/assistant";
import { audioEngine } from "../utils/audioEngine";
import {
  buildApiUrl,
  fetchApiWithTimeout,
  isBackendAvailable,
  parseJsonResponse,
} from "../utils/apiConfig";

export interface SpeakOptions {
  text: string;
  voiceGender: VoiceGender;
  voiceRegion: VoiceRegion;
  voicePackId: string;
  speechRate: SpeechRate;
  isTest?: boolean;
  onAmplitude?: (level: number) => void;
  onEnded?: () => void;
}

interface NativeCapacitorTtsPlugin {
  speak?: (opts: {
    text: string;
    lang?: string;
    rate?: number;
    pitch?: number;
    volume?: number;
    category?: string;
  }) => Promise<void>;
  stop?: () => Promise<void>;
}

interface AndroidWebViewTtsBridge {
  speak?: (text: string, rate: number, pitch: number, volume: number) => boolean | void;
  stop?: () => void;
  stopSpeaking?: () => void;
}

const VOICE_PACK_AUDIO_PROFILES: Record<string, { rateMul: number; pitchMul: number }> = {
  "chau-tinh-tri": { rateMul: 1.08, pitchMul: 1.14 },
  "nghiem-tuc": { rateMul: 0.96, pitchMul: 0.94 },
  "ngot-ngao": { rateMul: 0.98, pitchMul: 1.12 },
  "mc": { rateMul: 1.05, pitchMul: 1.04 },
  "robot-vui-ve": { rateMul: 1.06, pitchMul: 1.24 },
  "ong-chu-mien-tay": { rateMul: 0.94, pitchMul: 0.78 },
  "tre-con": { rateMul: 1.08, pitchMul: 1.32 },
  "thay-giao": { rateMul: 0.92, pitchMul: 0.88 },
  "hai-mien-nam": { rateMul: 1.06, pitchMul: 1.1 },
};

function getCapacitorTts(): NativeCapacitorTtsPlugin | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    Capacitor?: { Plugins?: { TextToSpeech?: NativeCapacitorTtsPlugin } };
  };
  const plugin = win.Capacitor?.Plugins?.TextToSpeech;
  return plugin && typeof plugin.speak === "function" ? plugin : null;
}

function getAndroidBridgeTts(): AndroidWebViewTtsBridge | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    AndroidAssistant?: AndroidWebViewTtsBridge;
    AndroidTTS?: AndroidWebViewTtsBridge;
  };
  if (win.AndroidAssistant && typeof win.AndroidAssistant.speak === "function") {
    return win.AndroidAssistant;
  }
  return win.AndroidTTS && typeof win.AndroidTTS.speak === "function" ? win.AndroidTTS : null;
}

async function resolveVietnameseVoice(): Promise<SpeechSynthesisVoice | undefined> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
  let voices = window.speechSynthesis.getVoices();
  if (!voices.length) {
    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };
      const timer = window.setTimeout(finish, 180);
      window.speechSynthesis.onvoiceschanged = () => {
        clearTimeout(timer);
        finish();
      };
    });
    voices = window.speechSynthesis.getVoices();
  }
  return (
    voices.find((v) => v.lang.toLowerCase().replace("_", "-").startsWith("vi")) ||
    voices.find((v) => v.name.toLowerCase().includes("vietnam"))
  );
}

/**
 * Abstraction layer for Text-to-Speech.
 * Priority:
 * 1) Server-side Gemini TTS (WAV playback via Web Audio API) when backend is reachable.
 * 2) Native Android WebView JS Bridge (AndroidAssistant.speak) / Capacitor TextToSpeech.
 * 3) Browser / WebView SpeechSynthesis (vi-VN) fallback.
 */
class WebTtsService {
  private activeSpeakId = 0;
  private nativeDoneResolver: (() => void) | null = null;

  public notifyNativeTtsEnded(): void {
    if (this.nativeDoneResolver) {
      const resolve = this.nativeDoneResolver;
      this.nativeDoneResolver = null;
      resolve();
    }
  }

  public stop(): void {
    this.activeSpeakId++;
    this.notifyNativeTtsEnded();

    try {
      audioEngine.stopSpeaking();
    } catch {
      // ignore
    }

    const capTts = getCapacitorTts();
    if (capTts?.stop) {
      capTts.stop().catch(() => {});
    }

    const androidBridge = getAndroidBridgeTts();
    if (androidBridge) {
      try {
        androidBridge.stopSpeaking?.();
        androidBridge.stop?.();
      } catch {
        // ignore
      }
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public async speak(options: SpeakOptions): Promise<void> {
    const {
      text,
      voiceGender,
      voiceRegion,
      voicePackId,
      speechRate,
      isTest,
      onAmplitude,
      onEnded,
    } = options;

    const cleanText = (text || "").trim();
    if (!cleanText) {
      onEnded?.();
      return;
    }

    this.stop();
    const requestId = this.activeSpeakId;

    if (isBackendAvailable()) {
      try {
        const res = await fetchApiWithTimeout(
          buildApiUrl("/api/assistant/tts"),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: cleanText,
              voiceGender,
              region: voiceRegion,
              voicePackId,
              speechRate,
            }),
          },
          8000
        );

        if (this.activeSpeakId !== requestId) {
          return;
        }

        const data = await parseJsonResponse<{ audioBase64?: string }>(res);
        if (this.activeSpeakId !== requestId) {
          return;
        }

        if (data?.audioBase64) {
          await audioEngine.playWavBase64(data.audioBase64, onAmplitude, onEnded);
          return;
        }
      } catch {
        if (this.activeSpeakId !== requestId) {
          return;
        }
        // Fallback cleanly to native / WebView / browser TTS when offline or unreachable
      }
    }

    if (this.activeSpeakId !== requestId) {
      return;
    }

    await this.speakWithBrowserSynthesisInternal(
      cleanText,
      { rate: speechRate, gender: voiceGender, voicePackId, isTest },
      requestId,
      onAmplitude,
      onEnded
    );
  }

  public async speakWithBrowserSynthesis(
    text: string,
    options: { rate?: SpeechRate; gender?: VoiceGender; voicePackId?: string; isTest?: boolean },
    onAmplitude?: (level: number) => void,
    onEnded?: () => void
  ): Promise<void> {
    this.stop();
    const currentId = this.activeSpeakId;
    return this.speakWithBrowserSynthesisInternal(text, options, currentId, onAmplitude, onEnded);
  }

  private async speakWithBrowserSynthesisInternal(
    text: string,
    options: { rate?: SpeechRate; gender?: VoiceGender; voicePackId?: string; isTest?: boolean },
    currentId: number,
    onAmplitude?: (level: number) => void,
    onEnded?: () => void
  ): Promise<void> {
    try {
      audioEngine.beginExternalSpeechDucking();
    } catch {
      // ignore if AudioContext unavailable
    }

    const baseRate = options.rate === "slow" ? 0.85 : options.rate === "fast" ? 1.2 : 1.0;
    const basePitch = options.gender === "male" ? 0.88 : 1.08;
    const packProfile =
      (options.voicePackId && VOICE_PACK_AUDIO_PROFILES[options.voicePackId]) || {
        rateMul: 1.0,
        pitchMul: 1.0,
      };

    const rateNum = Number(Math.max(0.55, Math.min(1.85, baseRate * packProfile.rateMul)).toFixed(2));
    const pitchNum = Number(Math.max(0.6, Math.min(1.75, basePitch * packProfile.pitchMul)).toFixed(2));

    const storedVol = audioEngine.getAssistantVolume();
    const volumeNum = options.isTest
      ? Math.max(0.7, storedVol)
      : Math.max(0.1, storedVol);

    // 1) Android WebView JavascriptInterface bridge (window.AndroidAssistant / window.AndroidTTS)
    const androidBridge = getAndroidBridgeTts();
    if (androidBridge?.speak) {
      let nativeAccepted = false;
      try {
        const res = androidBridge.speak(text, rateNum, pitchNum, volumeNum);
        nativeAccepted = res !== false;
      } catch {
        nativeAccepted = false;
      }

      if (nativeAccepted) {
        const estMs = Math.max(1800, Math.min(18000, Math.round((text.length * 85) / rateNum)));
        const simInterval = window.setInterval(() => {
          if (this.activeSpeakId === currentId) {
            onAmplitude?.(0.35 + Math.random() * 0.55);
          }
        }, 110);

        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            this.nativeDoneResolver = null;
            clearInterval(simInterval);
            clearTimeout(safetyTimer);
            onAmplitude?.(0);
            try {
              audioEngine.endExternalSpeechDucking();
            } catch {
              // ignore
            }
            onEnded?.();
            resolve();
          };
          this.nativeDoneResolver = finish;
          const safetyTimer = window.setTimeout(finish, estMs);
        });
        return;
      }
    }

    // 2) Capacitor TextToSpeech Plugin (Android/iOS APK)
    const capTts = getCapacitorTts();
    if (capTts?.speak) {
      const simInterval = window.setInterval(() => {
        if (this.activeSpeakId === currentId) {
          onAmplitude?.(0.35 + Math.random() * 0.55);
        }
      }, 110);
      try {
        await capTts.speak({
          text,
          lang: "vi-VN",
          rate: rateNum,
          pitch: pitchNum,
          volume: volumeNum,
          category: "playback",
        });
        clearInterval(simInterval);
        onAmplitude?.(0);
        try {
          audioEngine.endExternalSpeechDucking();
        } catch {
          // ignore
        }
        onEnded?.();
        return;
      } catch {
        clearInterval(simInterval);
        // continue fallback if plugin errors
      }
    }

    // 3) Standard Browser & Android System WebView SpeechSynthesis
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      try {
        audioEngine.endExternalSpeechDucking();
      } catch {
        // ignore
      }
      onEnded?.();
      return;
    }

    const viVoice = await resolveVietnameseVoice();
    if (this.activeSpeakId !== currentId) {
      try {
        audioEngine.endExternalSpeechDucking();
      } catch {
        // ignore
      }
      return;
    }

    await new Promise<void>((r) => window.setTimeout(r, 40));
    if (this.activeSpeakId !== currentId) {
      try {
        audioEngine.endExternalSpeechDucking();
      } catch {
        // ignore
      }
      return;
    }

    return new Promise<void>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "vi-VN";
      utterance.volume = volumeNum;
      utterance.rate = rateNum;
      utterance.pitch = pitchNum;
      if (viVoice) {
        utterance.voice = viVoice;
      }

      let settled = false;
      const simInterval = window.setInterval(() => {
        if (!settled && this.activeSpeakId === currentId) {
          onAmplitude?.(0.35 + Math.random() * 0.55);
        }
      }, 110);

      const maxDurationMs = Math.max(2500, Math.min(25000, text.length * 110));
      const safetyTimer = window.setTimeout(() => {
        cleanup();
      }, maxDurationMs);

      const cleanup = () => {
        if (settled) return;
        settled = true;
        clearInterval(simInterval);
        clearTimeout(safetyTimer);
        onAmplitude?.(0);
        try {
          audioEngine.endExternalSpeechDucking();
        } catch {
          // ignore
        }
        onEnded?.();
        resolve();
      };

      utterance.onend = cleanup;
      utterance.onerror = cleanup;

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        cleanup();
      }
    });
  }
}

export const ttsService = new WebTtsService();
