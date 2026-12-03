export interface SpeechRecognitionCallbacks {
  onPermissionGranted?: () => void;
  onVoiceLevel?: (level: number) => void;
  onInterimTranscript?: (text: string) => void;
  onFinalTranscript?: (text: string) => void;
  onTranscribingStart?: () => void;
  onTranscribingEnd?: () => void;
  onNoSpeech?: () => void;
  onError?: (err: unknown) => void;
  onEnded?: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

class SpeechRecognitionService {
  private recognition: SpeechRecognitionInstance | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private mediaStream: MediaStream | null = null;
  private audioChunks: BlobPart[] = [];
  private audioCtx: AudioContext | null = null;
  private levelTimer: number | null = null;
  private recordingMedia = false;
  private callbacks: SpeechRecognitionCallbacks | null = null;

  private getApiBaseUrl(): string {
    const raw = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || "";
    return raw.replace(/\/+$/, "");
  }

  isRecordingMedia(): boolean {
    return this.recordingMedia && this.mediaRecorder?.state === "recording";
  }

  stop(flushRecorder = false): void {
    if (this.levelTimer !== null) {
      clearInterval(this.levelTimer);
      this.levelTimer = null;
    }

    if (this.recognition) {
      try {
        this.recognition.onresult = null;
        this.recognition.onerror = null;
        this.recognition.onend = null;
        this.recognition.stop();
      } catch {
        // ignore
      }
      this.recognition = null;
    }

    if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
      try {
        if (!flushRecorder) {
          this.audioChunks = [];
        }
        this.mediaRecorder.stop();
      } catch {
        // ignore
      }
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      this.mediaStream = null;
    }

    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }

    this.recordingMedia = false;
  }

  private async transcribeRecordedAudio(blob: Blob): Promise<void> {
    if (!blob || blob.size < 400) {
      this.callbacks?.onNoSpeech?.();
      this.callbacks?.onEnded?.();
      return;
    }

    this.callbacks?.onTranscribingStart?.();
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const res = String(reader.result || "");
          const commaIdx = res.indexOf(",");
          resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      const response = await fetch(`${this.getApiBaseUrl()}/api/assistant/transcribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: blob.type || "audio/webm",
        }),
      });

      const data = await response.json();
      const transcript = String(data?.text || "").trim();
      this.callbacks?.onTranscribingEnd?.();

      if (transcript) {
        this.callbacks?.onFinalTranscript?.(transcript);
      } else {
        this.callbacks?.onNoSpeech?.();
      }
    } catch (err) {
      this.callbacks?.onTranscribingEnd?.();
      this.callbacks?.onError?.(err);
      this.callbacks?.onNoSpeech?.();
    } finally {
      this.callbacks?.onEnded?.();
    }
  }

  async start(callbacks: SpeechRecognitionCallbacks): Promise<void> {
    this.stop(false);
    this.callbacks = callbacks;

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      throw new Error("Trình duyệt không hỗ trợ ghi âm micro.");
    }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.mediaStream = stream;
    callbacks.onPermissionGranted?.();

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        this.audioCtx = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const dataArr = new Uint8Array(analyser.frequencyBinCount);
        this.levelTimer = window.setInterval(() => {
          analyser.getByteFrequencyData(dataArr);
          const avg = dataArr.reduce((acc, v) => acc + v, 0) / dataArr.length;
          callbacks.onVoiceLevel?.(Math.min(1, avg / 90));
        }, 80);
      }
    } catch {
      // ignore analyser errors
    }

    const SpeechRecCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance; webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
        .webkitSpeechRecognition;

    let gotFinalFromBrowser = false;

    if (SpeechRecCtor) {
      try {
        const rec = new SpeechRecCtor();
        rec.lang = "vi-VN";
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        rec.continuous = false;

        rec.onresult = (event) => {
          let interim = "";
          let finalText = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0]?.transcript || "";
            if (event.results[i].isFinal) {
              finalText += transcript;
            } else {
              interim += transcript;
            }
          }
          if (interim) {
            callbacks.onInterimTranscript?.(interim);
          }
          if (finalText.trim()) {
            gotFinalFromBrowser = true;
            callbacks.onFinalTranscript?.(finalText.trim());
          }
        };

        rec.onerror = (ev) => {
          if (ev?.error === "no-speech") {
            callbacks.onNoSpeech?.();
          }
        };

        rec.onend = () => {
          if (!gotFinalFromBrowser && this.recordingMedia && this.mediaRecorder?.state === "recording") {
            try {
              this.mediaRecorder.stop();
            } catch {
              // ignore
            }
          } else {
            this.stop(false);
            callbacks.onEnded?.();
          }
        };

        this.recognition = rec;
        rec.start();
      } catch {
        // fallback to MediaRecorder
      }
    }

    if (typeof MediaRecorder !== "undefined") {
      this.audioChunks = [];
      const recorder = new MediaRecorder(stream);
      this.mediaRecorder = recorder;
      this.recordingMedia = true;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          this.audioChunks.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const chunks = this.audioChunks;
        const mime = recorder.mimeType || "audio/webm";
        this.audioChunks = [];
        this.recordingMedia = false;

        if (this.mediaStream) {
          this.mediaStream.getTracks().forEach((t) => {
            try {
              t.stop();
            } catch {
              // ignore
            }
          });
          this.mediaStream = null;
        }

        if (!gotFinalFromBrowser && chunks.length > 0) {
          const blob = new Blob(chunks, { type: mime });
          this.transcribeRecordedAudio(blob);
        } else {
          callbacks.onEnded?.();
        }
      };

      recorder.start();
    }
  }
}

export const speechRecognitionService = new SpeechRecognitionService();
