import React from "react";
import { Trash2, Volume2 } from "lucide-react";
import { ChatHistoryItem } from "../types/assistant";
import { VOICE_PACKS } from "../data/defaultData";
import { GlassHistory3D } from "./GlassIcons3D";

interface HistoryPanelProps {
  history: ChatHistoryItem[];
  glass3DEffects: boolean;
  onReplayAudio: (item: ChatHistoryItem) => void;
  onClearHistory: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  history,
  glass3DEffects,
  onReplayAudio,
  onClearHistory,
}) => {
  return (
    <div className="space-y-4">
      <div className={`rounded-3xl p-5 flex items-center justify-between gap-3 ${glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
        <div className="flex items-center gap-3">
          <GlassHistory3D size={28} />
          <div>
            <h3 className="text-base font-bold text-white">Lịch Sử Trò Chuyện</h3>
            <p className="text-xs text-white/75">Bấm vào bất kỳ câu trả lời nào để nghe lại giọng nói</p>
          </div>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white/85 cursor-pointer"
          >
            <Trash2 size={14} />
            Xóa lịch sử
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-3xl p-8 bg-white/8 border border-white/15 text-center">
          <p className="text-sm font-medium text-white/80">Chưa có cuộc trò chuyện nào được lưu.</p>
          <p className="text-xs text-white/60 mt-1">
            Hãy bấm vào Mic 3D hoặc nói "Hey trợ lý" để bắt đầu.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {history.map((item) => {
            const isUser = item.role === "user";
            const packName = VOICE_PACKS.find((p) => p.id === item.voicePackId)?.name;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onReplayAudio(item)}
                className={`w-full text-left rounded-2xl p-4 border transition-all cursor-pointer group ${
                  isUser
                    ? "bg-white/12 border-white/20 hover:bg-white/18"
                    : "bg-gradient-to-br from-violet-600/35 to-blue-600/35 border-white/30 hover:border-white/55"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-white/75 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{isUser ? "Bạn" : "Trợ lý AI"}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{item.timestamp}</span>
                    {packName && !isUser && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-[160px]">{packName}</span>
                      </>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-white opacity-80 group-hover:opacity-100">
                    <Volume2 size={14} />
                    Nghe lại
                  </span>
                </div>
                <p className="text-sm text-white leading-relaxed">{item.text}</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
