import { audioEngine } from "../utils/audioEngine";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export interface SpeechRecognitionCallbacks {
  onPermissionGranted?: () => void;
  onVoiceLevel: (level: number) => void;
  onInterimTranscript: (text: string) => void;
  onFinalTranscript: (text: string) => void;
  onTranscribingStart?: () => void;
  onTranscribingEnd?: () => void;
  onNoSpeech?: () => void;
  onError?: () => void;
  onEnded: () => void;
}

class SpeechRecognitionService {
  private recognition: SpeechRecognitionInstance | null = null;
  private mediaStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private levelRafId: number | null = null;
  private cleanupAnalyser: (() => void) | null = null;
  private isRecording = false;
  private callbacks: SpeechRecognitionCallbacks | null = null;

  public isRecordingMedia(): boolean {
    return this.isRecording;
  }

  public stop(flushRecorder = false): void {
    this.isRecording = false;

    if (this.levelRafId !== null) {
      cancelAnimationFrame(this.levelRafId);
      this.levelRafId = null;
    }
    this.cleanupAnalyser?.();
    this.cleanupAnalyser = null;

    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // ignore
      }
      this.recognition = null;
    }

    if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
      try {
        if (flushRecorder) {
          this.mediaRecorder.stop();
        } else {
          this.recordedChunks = [];
          this.mediaRecorder.stop();
        }
      } catch {
        // ignore
      }
    }
    this.mediaRecorder = null;

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }

    this.callbacks?.onVoiceLevel(0);
    this.callbacks?.onEnded();
  }

  private startLevelMeter(stream: MediaStream, onLevel: (level: number) => void): void {
    const built = audioEngine.createAnalyserForStream(stream);
    if (!built) return;
    this.cleanupAnalyser = built.cleanup;

    const buffer = new Uint8Array(built.analyser.frequencyBinCount);
    const tick = () => {
      if (!this.isRecording) return;
      built.analyser.getByteFrequencyData(buffer);
      let sum = 0;
      for (let i = 0; i < buffer.length; i += 1) {
        sum += buffer[i];
      }
      const avg = sum / buffer.length / 255;
      onLevel(Math.min(1, avg * 2.2));
      this.levelRafId = requestAnimationFrame(tick);
    };
    this.levelRafId = requestAnimationFrame(tick);
  }

  private async transcribeBlobFallback(blob: Blob): Promise<string> {
    if (!blob || blob.size < 400) return "";
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const res = typeof reader.result === "string" ? reader.result : "";
          const parts = res.split(",");
          resolve(parts[1] || "");
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      if (!base64) return "";
      const resp = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: blob.type || "audio/webm",
        }),
      });
      if (!resp.ok) return "";
      const data = (await resp.json()) as { text?: string };
      return (data.text || "").trim();
    } catch {
      return "";
    }
  }

  public async start(callbacks: SpeechRecognitionCallbacks): Promise<void> {
    this.stop(false);
    this.callbacks = callbacks;

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      throw new Error("NO_MEDIA_DEVICES");
    }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.mediaStream = stream;
    this.isRecording = true;
    callbacks.onPermissionGranted?.();
    this.startLevelMeter(stream, callbacks.onVoiceLevel);

    // Prepare MediaRecorder fallback for environments without Web Speech API
    this.recordedChunks = [];
    if (typeof MediaRecorder !== "undefined") {
      try {
        const recorder = new MediaRecorder(stream);
        this.mediaRecorder = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            this.recordedChunks.push(ev.data);
          }
        };
        recorder.onstop = async () => {
          const blob = new Blob(this.recordedChunks, { type: recorder.mimeType || "audio/webm" });
          this.recordedChunks = [];
          if (blob.size >= 400) {
            callbacks.onTranscribingStart?.();
            const text = await this.transcribeBlobFallback(blob);
            callbacks.onTranscribingEnd?.();
            if (text) {
              callbacks.onFinalTranscript(text);
            } else {
              callbacks.onNoSpeech?.();
            }
          }
        };
        recorder.start();
      } catch {
        this.mediaRecorder = null;
      }
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (SpeechRecCtor) {
      let receivedFinal = false;
      const rec = new SpeechRecCtor();
      this.recognition = rec;
      rec.lang = "vi-VN";
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.continuous = false;

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = "";
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const item = event.results[i];
          const transcript = item[0]?.transcript || "";
          if (item.isFinal) {
            finalText += transcript;
          } else {
            interim += transcript;
          }
        }
        if (interim.trim()) {
          callbacks.onInterimTranscript(interim.trim());
        }
        if (finalText.trim()) {
          receivedFinal = true;
          this.recordedChunks = [];
          callbacks.onFinalTranscript(finalText.trim());
          this.stop(false);
        }
      };

      rec.onerror = () => {
        if (!receivedFinal) {
          callbacks.onError?.();
        }
        this.stop(false);
      };

      rec.onend = () => {
        if (!receivedFinal && this.isRecording) {
          callbacks.onNoSpeech?.();
        }
        this.stop(false);
      };

      try {
        rec.start();
      } catch {
        callbacks.onError?.();
        this.stop(false);
      }
    }
  }
}

export const speechRecognitionService = new SpeechRecognitionService();
