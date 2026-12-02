import React, { useState } from "react";
import { Mic, Volume2, X, Sparkles, Music } from "lucide-react";

interface FloatingBubbleWidgetProps {
  visible: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  isMusicPlaying: boolean;
  assistantName: string;
  onOpenAssistant: () => void;
  onQuickListen: () => void;
  onHideWidget: () => void;
}

export const FloatingBubbleWidget: React.FC<FloatingBubbleWidgetProps> = ({
  visible,
  isListening,
  isSpeaking,
  isMusicPlaying,
  assistantName,
  onOpenAssistant,
  onQuickListen,
  onHideWidget,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (!visible) return null;

  const statusText = isListening
    ? "Đang nghe..."
    : isSpeaking
      ? "Đang nói..."
      : isMusicPlaying
        ? "Đang phát nhạc"
        : assistantName;

  return (
    <div className="fixed bottom-24 right-4 z-40 flex flex-col items-end gap-2">
      {expanded && (
        <div className="flex items-center gap-1.5 rounded-2xl border border-white/20 bg-slate-900/90 p-1.5 shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            onClick={() => {
              setExpanded(false);
              onQuickListen();
            }}
            className="flex items-center gap-1.5 rounded-xl bg-cyan-500/25 px-3 py-1.5 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/35"
          >
            <Mic className="h-3.5 w-3.5" />
            <span>Nói nhanh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setExpanded(false);
              onOpenAssistant();
            }}
            className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>Mở trợ lý</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setExpanded(false);
              onHideWidget();
            }}
            title="Ẩn bong bóng"
            className="rounded-xl p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        onDoubleClick={onOpenAssistant}
        className={`flex items-center gap-2 rounded-full border px-3.5 py-2.5 shadow-2xl backdrop-blur-xl transition active:scale-95 ${
          isListening
            ? "border-rose-400/70 bg-rose-500/30 text-white ring-4 ring-rose-500/20"
            : isSpeaking
              ? "border-cyan-300/70 bg-cyan-500/30 text-white ring-4 ring-cyan-400/20"
              : "border-white/25 bg-slate-900/85 text-white hover:border-cyan-300/50"
        }`}
      >
        <span className="relative flex h-3 w-3 items-center justify-center">
          {(isListening || isSpeaking || isMusicPlaying) && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-75" />
          )}
          {isSpeaking ? (
            <Volume2 className="h-3.5 w-3.5 text-cyan-200" />
          ) : isMusicPlaying ? (
            <Music className="h-3.5 w-3.5 text-emerald-300" />
          ) : (
            <Mic className="h-3.5 w-3.5 text-cyan-300" />
          )}
        </span>
        <span className="max-w-[110px] truncate text-xs font-semibold">{statusText}</span>
      </button>
    </div>
  );
};
