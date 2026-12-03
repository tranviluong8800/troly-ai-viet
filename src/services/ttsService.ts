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
  speak?: (text: string, rate: number, pitch: number, volume: number) => void;
  stop?: () => void;
  stopSpeaking?: () => void;
}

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
 * 2) Native Capacitor TextToSpeech plugin / Android WebView JS Bridge if bundled in APK.
 * 3) Browser / WebView SpeechSynthesis (vi-VN) with Android WebView async voice & cancel-yield fixes.
 */
class WebTtsService {
  private activeSpeakId = 0;

  public stop(): void {
    this.activeSpeakId++;
    audioEngine.stopSpeaking();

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
      onAmplitude,
      onEnded,
    } = options;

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
              text,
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
      text,
      { rate: speechRate, gender: voiceGender },
      requestId,
      onAmplitude,
      onEnded
    );
  }

  public async speakWithBrowserSynthesis(
    text: string,
    options: { rate?: SpeechRate; gender?: VoiceGender },
    onAmplitude?: (level: number) => void,
    onEnded?: () => void
  ): Promise<void> {
    this.stop();
    const currentId = this.activeSpeakId;
    return this.speakWithBrowserSynthesisInternal(text, options, currentId, onAmplitude, onEnded);
  }

  private async speakWithBrowserSynthesisInternal(
    text: string,
    options: { rate?: SpeechRate; gender?: VoiceGender },
    currentId: number,
    onAmplitude?: (level: number) => void,
    onEnded?: () => void
  ): Promise<void> {
    audioEngine.beginExternalSpeechDucking();

    const rateNum = options.rate === "slow" ? 0.85 : options.rate === "fast" ? 1.2 : 1.0;
    const pitchNum = options.gender === "male" ? 0.88 : 1.08;
    const volumeNum = audioEngine.getAssistantVolume();

    // 1) Capacitor TextToSpeech Plugin (Android/iOS APK)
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
      } catch {
        // continue fallback if plugin errors
      } finally {
        clearInterval(simInterval);
        onAmplitude?.(0);
        audioEngine.endExternalSpeechDucking();
        onEnded?.();
      }
      return;
    }

    // 2) Custom Android WebView JavascriptInterface bridge (window.AndroidTTS)
    const androidBridge = getAndroidBridgeTts();
    if (androidBridge?.speak) {
      const estMs = Math.max(1500, Math.min(15000, text.length * 75));
      const simInterval = window.setInterval(() => {
        if (this.activeSpeakId === currentId) {
          onAmplitude?.(0.35 + Math.random() * 0.55);
        }
      }, 110);
      try {
        androidBridge.speak(text, rateNum, pitchNum, volumeNum);
      } catch {
        // ignore
      }
      await new Promise<void>((resolve) => {
        window.setTimeout(() => {
          clearInterval(simInterval);
          onAmplitude?.(0);
          audioEngine.endExternalSpeechDucking();
          onEnded?.();
          resolve();
        }, estMs);
      });
      return;
    }

    // 3) Standard Browser & Android System WebView SpeechSynthesis
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      audioEngine.endExternalSpeechDucking();
      onEnded?.();
      return;
    }

    const viVoice = await resolveVietnameseVoice();
    if (this.activeSpeakId !== currentId) {
      audioEngine.endExternalSpeechDucking();
      return;
    }

    // Small delay after cancel() prevents Android WebView from silently dropping speak()
    await new Promise<void>((r) => window.setTimeout(r, 40));
    if (this.activeSpeakId !== currentId) {
      audioEngine.endExternalSpeechDucking();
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

      // Safety timeout so Android WebView never stalls if onend is dropped
      const maxDurationMs = Math.max(3000, Math.min(25000, text.length * 110));
      const safetyTimer = window.setTimeout(() => {
        cleanup();
      }, maxDurationMs);

      const cleanup = () => {
        if (settled) return;
        settled = true;
        clearInterval(simInterval);
        clearTimeout(safetyTimer);
        onAmplitude?.(0);
        audioEngine.endExternalSpeechDucking();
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
