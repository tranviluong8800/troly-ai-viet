import {
  buildApiUrl,
  fetchApiWithTimeout,
  isBackendAvailable,
  parseJsonResponse,
} from "../utils/apiConfig";

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

export interface RecognitionCallbacks {
  onPermissionGranted: () => void;
  onVoiceLevel: (level: number) => void;
  onInterimTranscript: (text: string) => void;
  onFinalTranscript: (text: string) => void;
  onTranscribingStart: () => void;
  onTranscribingEnd: () => void;
  onNoSpeech: () => void;
  onError: () => void;
  onEnded: () => void;
}

/**
 * Abstraction layer for browser/WebView Microphone capture, Web Speech API (vi-VN),
 * and MediaRecorder -> /api/assistant/transcribe fallback.
 * Includes proper AudioContext cleanup to prevent WebView hardware audio slot exhaustion.
 */
class WebSpeechRecognitionService {
  private recognition: SpeechRecognitionInstance | null = null;
  private micStream: MediaStream | null = null;
  private micAudioCtx: AudioContext | null = null;
  private micAnalyserRaf: number | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private nativeListeningActive = false;

  public stop(flushRecorder = false): void {
    if (this.nativeListeningActive) {
      this.nativeListeningActive = false;
      try {
        const win = window as unknown as {
          AndroidAssistant?: { stopListening?: () => void };
        };
        win.AndroidAssistant?.stopListening?.();
      } catch {
        // ignore
      }
    }

    if (this.micAnalyserRaf !== null) {
      cancelAnimationFrame(this.micAnalyserRaf);
      this.micAnalyserRaf = null;
    }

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
          this.mediaRecorder.onstop = null;
          this.mediaRecorder.stop();
        }
      } catch {
        // ignore
      }
    }

    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }

    if (this.micAudioCtx) {
      this.micAudioCtx.close().catch(() => {});
      this.micAudioCtx = null;
    }
  }

  public isRecordingMedia(): boolean {
    return Boolean(this.mediaRecorder && this.mediaRecorder.state === "recording");
  }

  public async start(callbacks: RecognitionCallbacks): Promise<void> {
    const win =
      typeof window !== "undefined"
        ? (window as unknown as {
            AndroidAssistant?: { startListening?: () => boolean };
            SpeechRecognition?: new () => SpeechRecognitionInstance;
            webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
          })
        : undefined;

    const hasWebSpeech = Boolean(win?.SpeechRecognition || win?.webkitSpeechRecognition);
    const hasGetUserMedia = Boolean(
      typeof navigator !== "undefined" &&
        navigator.mediaDevices &&
        typeof navigator.mediaDevices.getUserMedia === "function"
    );

    if ((!hasGetUserMedia || (!hasWebSpeech && !isBackendAvailable())) && win?.AndroidAssistant?.startListening) {
      const started = win.AndroidAssistant.startListening();
      if (started) {
        this.nativeListeningActive = true;
        callbacks.onPermissionGranted();
        return;
      }
    }

    if (!hasGetUserMedia) {
      throw new Error("Microphone API is unavailable");
    }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.micStream = stream;
    callbacks.onPermissionGranted();

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    this.micAudioCtx = ctx;

    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    src.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);

    const pumpMicLevel = () => {
      if (!this.micStream) return;
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      const avg = sum / data.length / 255;
      callbacks.onVoiceLevel(Math.min(1, avg * 2.6));
      this.micAnalyserRaf = requestAnimationFrame(pumpMicLevel);
    };
    pumpMicLevel();

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
        .webkitSpeechRecognition;

    if (SpeechRec) {
      const rec = new SpeechRec();
      rec.lang = "vi-VN";
      rec.continuous = false;
      rec.interimResults = true;

      let finalTranscript = "";

      rec.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const text = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += text + " ";
          } else {
            interim += text;
          }
        }
        callbacks.onInterimTranscript((finalTranscript + interim).trim());
      };

      rec.onend = () => {
        const captured = finalTranscript.trim();
        this.stop(false);
        callbacks.onEnded();
        if (captured) {
          callbacks.onFinalTranscript(captured);
        } else {
          callbacks.onNoSpeech();
        }
      };

      rec.onerror = () => {
        this.stop(false);
        callbacks.onEnded();
        callbacks.onError();
      };

      this.recognition = rec;
      rec.start();
    } else if (typeof MediaRecorder !== "undefined") {
      const recorder = new MediaRecorder(stream);
      this.recordedChunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.recordedChunks.push(e.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(this.recordedChunks, {
          type: recorder.mimeType || "audio/webm",
        });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || "").split(",")[1];
          if (!base64) {
            callbacks.onNoSpeech();
            return;
          }
          if (!isBackendAvailable()) {
            callbacks.onNoSpeech();
            return;
          }
          callbacks.onTranscribingStart();
          try {
            const res = await fetchApiWithTimeout(
              buildApiUrl("/api/assistant/transcribe"),
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ audioBase64: base64, mimeType: blob.type }),
              },
              12000
            );
            const data = await parseJsonResponse<{ text?: string }>(res);
            callbacks.onTranscribingEnd();
            if (data?.text) {
              callbacks.onFinalTranscript(data.text);
            } else {
              callbacks.onNoSpeech();
            }
          } catch {
            callbacks.onTranscribingEnd();
            callbacks.onError();
          }
        };
        reader.readAsDataURL(blob);
      };
      this.mediaRecorder = recorder;
      recorder.start();
    } else {
      this.stop(false);
      throw new Error("Trình duyệt/WebView chưa hỗ trợ nhận diện giọng nói.");
    }
  }
}

export const speechRecognitionService = new WebSpeechRecognitionService();
