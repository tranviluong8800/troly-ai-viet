import React from "react";
import { Volume2, ExternalLink, Globe, ShoppingBag, User, Bot } from "lucide-react";
import { ChatHistoryItem, ProductLinkItem } from "../types/assistant";

interface ChatConversationFeedProps {
  messages: ChatHistoryItem[];
  onReplayMessage: (text: string) => void;
  onOpenInBrowser: (url: string, title: string) => void;
  onOpenExternalUrl: (url: string) => void;
}

export const ChatConversationFeed: React.FC<ChatConversationFeedProps> = ({
  messages,
  onReplayMessage,
  onOpenInBrowser,
  onOpenExternalUrl,
}) => {
  if (!messages || messages.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center text-xs text-white/60">
        Chưa có tin nhắn nào. Hãy chạm micro hoặc gõ lệnh để trò chuyện với trợ lý.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {messages.map((msg) => {
        const isUser = msg.role === "user";
        const productItems: ProductLinkItem[] = msg.productSearch?.items || [];

        return (
          <div
            key={msg.id}
            className={`flex flex-col gap-1.5 ${isUser ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[90%] rounded-2xl border px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                isUser
                  ? "border-cyan-400/40 bg-cyan-500/20 text-cyan-50"
                  : "border-white/15 bg-slate-900/75 text-white/95 backdrop-blur-md"
              }`}
            >
              <div className="mb-1 flex items-center justify-between gap-3 text-[10px] text-white/55">
                <span className="flex items-center gap-1 font-semibold">
                  {isUser ? (
                    <>
                      <User className="h-3 w-3 text-cyan-300" />
                      <span>Bạn</span>
                    </>
                  ) : (
                    <>
                      <Bot className="h-3 w-3 text-emerald-300" />
                      <span>Trợ lý</span>
                    </>
                  )}
                </span>
                <span>{msg.timestamp}</span>
              </div>

              <p className="whitespace-pre-wrap break-words">{msg.text}</p>

              {!isUser && (
                <div className="mt-2 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => onReplayMessage(msg.text)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[10px] font-medium text-cyan-200 transition hover:bg-white/20"
                  >
                    <Volume2 className="h-3 w-3" />
                    <span>Nghe lại</span>
                  </button>
                </div>
              )}
            </div>

            {!isUser && productItems.length > 0 && (
              <div className="w-full max-w-[95%] space-y-2 rounded-2xl border border-amber-300/25 bg-slate-950/80 p-3 backdrop-blur-md">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>
                    Kết quả tìm kiếm: {msg.productSearch?.query || "Sản phẩm"}
                  </span>
                </div>

                <div className="space-y-2">
                  {productItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-white">{item.title}</p>
                          <p className="text-[11px] text-cyan-200/80">
                            {item.storeName} • {item.priceHint || "Xem trên sàn"}
                          </p>
                        </div>
                      </div>
                      {item.description && (
                        <p className="mt-1 text-[11px] text-white/65">{item.description}</p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenInBrowser(item.url, item.title)}
                          className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/25 px-2.5 py-1 text-[11px] font-medium text-cyan-100 transition hover:bg-cyan-500/35"
                        >
                          <Globe className="h-3 w-3" />
                          <span>Mở trình duyệt nhúng</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenExternalUrl(item.url)}
                          className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/85 transition hover:bg-white/20"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Mở ngoài</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
