export type SpeechRecognitionCallback = (transcript: string) => void;

export const speechRecognitionService = {
  isSupported(): boolean {
    if (typeof window === "undefined") return false;
    const w = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  },

  startListening(
    onResult: SpeechRecognitionCallback,
    onError?: (error: string) => void,
    lang = "vi-VN"
  ): () => void {
    if (typeof window === "undefined") return () => {};
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult:
          | ((event: {
              results: ArrayLike<ArrayLike<{ transcript: string }>>;
            }) => void)
          | null;
        onerror: ((event: { error?: string }) => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult:
          | ((event: {
              results: ArrayLike<ArrayLike<{ transcript: string }>>;
            }) => void)
          | null;
        onerror: ((event: { error?: string }) => void) | null;
        start: () => void;
        stop: () => void;
      };
    };

    const RecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!RecognitionCtor) {
      onError?.("Speech recognition is not supported on this device.");
      return () => {};
    }

    const recognition = new RecognitionCtor();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const firstResult = event.results?.[0]?.[0]?.transcript ?? "";
      if (firstResult) onResult(firstResult);
    };

    recognition.onerror = (event) => {
      onError?.(event?.error || "Speech recognition error");
    };

    try {
      recognition.start();
    } catch (err) {
      onError?.(err instanceof Error ? err.message : String(err));
    }

    return () => {
      try {
        recognition.stop();
      } catch {
        // Bỏ qua nếu đã dừng
      }
    };
  },
};

export default speechRecognitionService;
