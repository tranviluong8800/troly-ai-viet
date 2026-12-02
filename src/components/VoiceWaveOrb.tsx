import React from "react";
import { Mic, Square, Loader2, Volume2 } from "lucide-react";

interface VoiceWaveOrbProps {
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  isTranscribing: boolean;
  voiceLevel: number;
  speechAmplitude: number;
  soundwaveAnimations: boolean;
  glass3DEffects: boolean;
  statusLabel: string;
  onPressMic: () => void;
}

export const VoiceWaveOrb: React.FC<VoiceWaveOrbProps> = ({
  isListening,
  isSpeaking,
  isProcessing,
  isTranscribing,
  voiceLevel,
  speechAmplitude,
  soundwaveAnimations,
  glass3DEffects,
  statusLabel,
  onPressMic,
}) => {
  const activeLevel = isListening
    ? Math.max(0.15, voiceLevel)
    : isSpeaking
      ? Math.max(0.2, speechAmplitude)
      : 0.08;

  const scale = soundwaveAnimations ? 1 + activeLevel * 0.22 : 1;
  const barHeights = [0.35, 0.7, 1, 0.75, 0.45].map((mult) =>
    soundwaveAnimations
      ? Math.max(18, Math.min(64, Math.round(mult * activeLevel * 72)))
      : 26
  );

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-2">
      <div className="relative flex items-center justify-center">
        {soundwaveAnimations && (isListening || isSpeaking) && (
          <>
            <span
              className={`absolute h-36 w-36 rounded-full border transition-transform duration-150 ${
                isListening
                  ? "border-rose-400/40 bg-rose-500/10"
                  : "border-cyan-300/40 bg-cyan-400/10"
              }`}
              style={{ transform: `scale(${scale * 1.12})` }}
            />
            <span
              className={`absolute h-32 w-32 rounded-full border transition-transform duration-150 ${
                isListening
                  ? "border-rose-300/50 bg-rose-400/10"
                  : "border-sky-300/50 bg-sky-400/10"
              }`}
              style={{ transform: `scale(${scale * 1.04})` }}
            />
          </>
        )}

        <button
          type="button"
          onClick={onPressMic}
          disabled={isProcessing || isTranscribing}
          aria-label={isListening ? "Dừng nghe" : "Bắt đầu nói"}
          style={{ transform: `scale(${scale})` }}
          className={`relative z-10 flex h-28 w-28 flex-col items-center justify-center rounded-full border transition-transform duration-150 active:scale-95 disabled:opacity-70 ${
            glass3DEffects ? "shadow-2xl backdrop-blur-2xl" : "backdrop-blur-md"
          } ${
            isListening
              ? "border-rose-300/80 bg-gradient-to-br from-rose-500/45 via-fuchsia-600/35 to-slate-900/90 ring-4 ring-rose-400/25"
              : isSpeaking
                ? "border-cyan-200/80 bg-gradient-to-br from-cyan-400/40 via-blue-600/35 to-slate-900/90 ring-4 ring-cyan-300/25"
                : "border-white/25 bg-gradient-to-br from-white/15 via-cyan-500/15 to-slate-900/90 hover:border-cyan-300/60"
          }`}
        >
          {isProcessing || isTranscribing ? (
            <Loader2 className="h-8 w-8 animate-spin text-cyan-200" />
          ) : isListening ? (
            <div className="flex h-12 items-center justify-center gap-1.5">
              {barHeights.map((h, idx) => (
                <span
                  key={idx}
                  className="w-1.5 rounded-full bg-rose-200 transition-all duration-75"
                  style={{ height: `${h}px` }}
                />
              ))}
            </div>
          ) : isSpeaking ? (
            <div className="flex flex-col items-center gap-1">
              <Volume2 className="h-7 w-7 text-cyan-200" />
              <div className="flex h-6 items-center justify-center gap-1">
                {barHeights.slice(0, 4).map((h, idx) => (
                  <span
                    key={idx}
                    className="w-1 rounded-full bg-cyan-200 transition-all duration-75"
                    style={{ height: `${Math.max(10, Math.round(h * 0.45))}px` }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <Mic className="h-8 w-8 text-cyan-200" />
          )}

          <span className="mt-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-white/80">
            {isListening ? (
              <>
                <Square className="h-2.5 w-2.5 fill-current text-rose-200" />
                <span>Dừng</span>
              </>
            ) : isSpeaking ? (
              <span>Đang nói</span>
            ) : (
              <span>Chạm nói</span>
            )}
          </span>
        </button>
      </div>

      <p className="max-w-xs text-center text-xs font-medium text-white/80">{statusLabel}</p>
    </div>
  );
};
