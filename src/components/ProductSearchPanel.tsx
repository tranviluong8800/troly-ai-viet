import React, { useState } from "react";
import { ExternalLink, Globe, Loader2, Search, ShoppingBag, Volume2, X } from "lucide-react";
import { ProductLinkItem, ProductSearchResult } from "../types/assistant";
import { GlassGlobe3D, GlassShoppingBag3D } from "./GlassIcons3D";
import { nativeCommandBridge } from "../services/nativeCommandBridge";

interface ProductSearchPanelProps {
  result: ProductSearchResult | null;
  isSearching: boolean;
  glass3DEffects: boolean;
  onSearchKeyword: (keyword: string) => void;
  onOpenInEmbeddedBrowser: (url: string, title: string) => void;
  onSpeakSummary: (text: string) => void;
  onClose: () => void;
}

export const ProductSearchPanel: React.FC<ProductSearchPanelProps> = ({
  result,
  isSearching,
  glass3DEffects,
  onSearchKeyword,
  onOpenInEmbeddedBrowser,
  onSpeakSummary,
  onClose,
}) => {
  const [quickQuery, setQuickQuery] = useState("");

  if (!isSearching && !result) return null;

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickQuery.trim();
    if (!cleaned) return;
    onSearchKeyword(cleaned);
    setQuickQuery("");
  };

  const handleOpenExternal = (item: ProductLinkItem) => {
    nativeCommandBridge.openExternalUrl(item.url);
  };

  return (
    <div
      className={`rounded-3xl p-5 border border-white/25 ${
        glass3DEffects ? "glass-surface" : "glass-surface-flat"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <GlassShoppingBag3D size={28} />
          <div className="min-w-0">
            <h3 className="text-base font-bold text-white truncate">
              {isSearching
                ? "Đang tìm link sản phẩm..."
                : `Kết quả tìm sản phẩm: "${result?.query || ""}"`}
            </h3>
            <p className="text-xs text-white/75 truncate">
              {isSearching
                ? "Đang tổng hợp các sàn TMĐT & gợi ý phù hợp"
                : result?.summaryText || "Chọn sản phẩm để mở trực tiếp trong app"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {result && result.items.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenInEmbeddedBrowser(result.items[0].url, result.items[0].title)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-violet-950 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-white/90 cursor-pointer"
            >
              <GlassGlobe3D size={16} />
              <span>Mở khung web</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng kết quả tìm sản phẩm"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Quick inline product search bar */}
      <form onSubmit={handleQuickSubmit} className="flex items-center gap-2 mb-4">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/55" />
          <input
            type="text"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Tìm sản phẩm khác (vd: bàn phím cơ, sữa rửa mặt...)"
            className="w-full h-11 pl-9 pr-3.5 rounded-xl bg-black/25 border border-white/20 text-xs text-white placeholder-white/45 focus:outline-none focus:ring-2 focus:ring-white/50"
          />
        </div>
        <button
          type="submit"
          className="min-h-[44px] px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
        >
          Tìm link
        </button>
        {result?.summaryText && (
          <button
            type="button"
            onClick={() => onSpeakSummary(result.summaryText)}
            aria-label="Đọc lại tóm tắt tìm sản phẩm"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center text-white cursor-pointer"
          >
            <Volume2 size={16} />
          </button>
        )}
      </form>

      {isSearching ? (
        <div className="py-8 flex flex-col items-center justify-center gap-3 text-white/80">
          <Loader2 size={28} className="animate-spin text-blue-200" />
          <span className="text-xs font-medium">Đang tìm kiếm link sản phẩm chính hãng...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {result?.items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl p-3.5 bg-white/10 hover:bg-white/14 border border-white/20 flex flex-col justify-between gap-3 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-blue-200 mb-1">
                  <span className="font-bold text-white inline-flex items-center gap-1">
                    <ShoppingBag size={12} />
                    {item.storeName}
                  </span>
                  <span className="font-mono-tabular truncate">{item.storeDomain}</span>
                </div>
                <h4 className="text-sm font-bold text-white leading-snug line-clamp-2">
                  {item.title}
                </h4>
                {item.priceHint && (
                  <div className="text-xs font-semibold text-emerald-300 mt-1 font-mono-tabular">
                    {item.priceHint}
                  </div>
                )}
                <p className="text-xs text-white/75 mt-1.5 leading-relaxed line-clamp-2">
                  {item.description}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => onOpenInEmbeddedBrowser(item.url, item.title)}
                  className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-white text-violet-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-white/90 cursor-pointer"
                >
                  <Globe size={14} />
                  <span>Xem trong app</span>
                </button>

                {nativeCommandBridge.isNativeAndroid() ? (
                  <button
                    type="button"
                    onClick={() => handleOpenExternal(item)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ExternalLink size={13} />
                    <span>Ngoài</span>
                  </button>
                ) : (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold text-white inline-flex items-center gap-1"
                  >
                    <ExternalLink size={13} />
                    <span>Ngoài</span>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
