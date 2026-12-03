import React from "react";
import { ExternalLink, Trash2, Volume2, Youtube } from "lucide-react";
import { ChatExternalLink, ChatHistoryItem } from "../types/assistant";
import { VOICE_PACKS } from "../data/defaultData";
import { GlassHistory3D } from "./GlassIcons3D";
import { nativeCommandBridge } from "../services/nativeCommandBridge";

interface HistoryPanelProps {
  history: ChatHistoryItem[];
  glass3DEffects: boolean;
  isLightTheme?: boolean;
  onReplayAudio: (item: ChatHistoryItem) => void;
  onClearHistory: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  history,
  glass3DEffects,
  isLightTheme = false,
  onReplayAudio,
  onClearHistory,
}) => {
  const handleOpenLink = (link: ChatExternalLink) => {
    if (link.kind === "youtube") {
      const opened = nativeCommandBridge.openYouTube(link.label.replace(/^Mở YouTube:\s*/i, ""));
      if (!opened) {
        nativeCommandBridge.openExternalUrl(link.url);
      }
      return;
    }
    nativeCommandBridge.openShoppingLink(link.url, link.kind === "shopee");
  };

  const txtPrimary = isLightTheme ? "text-slate-900" : "text-white";
  const txtMuted = isLightTheme ? "text-slate-600" : "text-white/75";

  return (
    <div className="space-y-4">
      <div className={`rounded-3xl p-5 flex items-center justify-between gap-3 ${glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
        <div className="flex items-center gap-3">
          <GlassHistory3D size={28} />
          <div>
            <h3 className={`text-base font-bold ${txtPrimary}`}>Lịch Sử Trò Chuyện</h3>
            <p className={`text-xs ${txtMuted}`}>Bấm vào bất kỳ câu trả lời nào để nghe lại giọng nói</p>
          </div>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
              isLightTheme
                ? "bg-white border-indigo-200 text-slate-700 hover:bg-rose-50 hover:text-rose-700"
                : "bg-white/10 border-transparent hover:bg-white/20 text-white/85"
            }`}
          >
            <Trash2 size={14} />
            Xóa lịch sử
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className={`rounded-3xl p-8 border text-center ${
          isLightTheme ? "bg-white/90 border-indigo-200" : "bg-white/8 border-white/15"
        }`}>
          <p className={`text-sm font-medium ${txtPrimary}`}>Chưa có cuộc trò chuyện nào được lưu.</p>
          <p className={`text-xs mt-1 ${txtMuted}`}>
            Hãy bấm vào Mic 3D hoặc nói "Hey trợ lý" để bắt đầu.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {history.map((item) => {
            const isUser = item.role === "user";
            const packName = VOICE_PACKS.find((p) => p.id === item.voicePackId)?.name;

            return (
              <div
                key={item.id}
                className={`w-full text-left rounded-2xl p-4 border transition-all ${
                  isUser
                    ? isLightTheme
                      ? "bg-white/95 border-indigo-200 hover:bg-indigo-50/60"
                      : "bg-white/12 border-white/20 hover:bg-white/18"
                    : isLightTheme
                      ? "bg-gradient-to-br from-indigo-50 to-sky-50 border-indigo-300/80 hover:border-indigo-400"
                      : "bg-gradient-to-br from-violet-600/35 to-blue-600/35 border-white/30 hover:border-white/55"
                }`}
              >
                <div className={`flex items-center justify-between gap-2 text-xs ${txtMuted} mb-1.5`}>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`font-bold shrink-0 ${txtPrimary}`}>{isUser ? "Bạn" : "Trợ lý AI"}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular shrink-0">{item.timestamp}</span>
                    {packName && !isUser && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-[160px]">{packName}</span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onReplayAudio(item)}
                    className={`inline-flex items-center gap-1 text-xs font-semibold opacity-85 hover:opacity-100 cursor-pointer shrink-0 ${
                      isLightTheme ? "text-indigo-700" : "text-white"
                    }`}
                  >
                    <Volume2 size={14} />
                    Nghe lại
                  </button>
                </div>
                <p
                  onClick={() => onReplayAudio(item)}
                  className={`text-sm leading-relaxed cursor-pointer ${txtPrimary}`}
                >
                  {item.text}
                </p>
                {item.externalLink && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {nativeCommandBridge.isNativeAndroid() ? (
                      <button
                        type="button"
                        onClick={() => handleOpenLink(item.externalLink!)}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl liquid-glass-btn text-xs font-bold cursor-pointer"
                      >
                        {item.externalLink.kind === "youtube" ? (
                          <Youtube size={14} />
                        ) : (
                          <ExternalLink size={14} />
                        )}
                        <span>{item.externalLink.label}</span>
                      </button>
                    ) : (
                      <a
                        href={item.externalLink.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl liquid-glass-btn text-xs font-bold"
                      >
                        {item.externalLink.kind === "youtube" ? (
                          <Youtube size={14} />
                        ) : (
                          <ExternalLink size={14} />
                        )}
                        <span>{item.externalLink.label}</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
