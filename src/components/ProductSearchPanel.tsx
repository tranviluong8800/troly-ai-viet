import React, { useState } from "react";
import { ExternalLink, Loader2, Search, ShoppingBag, Volume2, X } from "lucide-react";
import { ProductLinkItem, ProductSearchResult } from "../types/assistant";
import { GlassShoppingBag3D } from "./GlassIcons3D";
import { nativeCommandBridge } from "../services/nativeCommandBridge";

interface ProductSearchPanelProps {
  result: ProductSearchResult | null;
  isSearching: boolean;
  glass3DEffects: boolean;
  isLightTheme?: boolean;
  onSearchKeyword: (keyword: string) => void;
  onSpeakSummary: (text: string) => void;
  onClose: () => void;
}

export const ProductSearchPanel: React.FC<ProductSearchPanelProps> = ({
  result,
  isSearching,
  glass3DEffects,
  isLightTheme = false,
  onSearchKeyword,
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

  const handleOpenProduct = (item: ProductLinkItem) => {
    const preferShopee = Boolean(item.isShopee || item.storeDomain.includes("shopee"));
    const target = (preferShopee && item.shopeeUrl) || item.url;
    nativeCommandBridge.openShoppingLink(target, preferShopee);
  };

  const isAndroidNative = nativeCommandBridge.isNativeAndroid();
  const txtPrimary = isLightTheme ? "text-slate-900" : "text-white";
  const txtMuted = isLightTheme ? "text-slate-600" : "text-white/75";
  const txtAccent = isLightTheme ? "text-indigo-700" : "text-blue-200";
  const btnCls = isLightTheme
    ? "bg-white hover:bg-indigo-50 border border-indigo-200 text-slate-800"
    : "bg-white/15 hover:bg-white/25 border border-white/25 text-white";

  return (
    <div
      className={`rounded-3xl p-5 border ${
        isLightTheme ? "border-indigo-200" : "border-white/25"
      } ${glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <GlassShoppingBag3D size={28} />
          <div className="min-w-0">
            <h3 className={`text-base font-bold truncate ${txtPrimary}`}>
              {isSearching
                ? "Đang tìm gợi ý mua sắm..."
                : `Gợi ý mua sắm: "${result?.query || ""}"`}
            </h3>
            <p className={`text-xs truncate ${txtMuted}`}>
              {isSearching
                ? "Đang chuẩn bị hình ảnh & liên kết Shopee phù hợp"
                : result?.summaryText || "Chọn gợi ý để mở thẳng ứng dụng Shopee nếu đã cài"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng gợi ý sản phẩm"
          className={`w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer shrink-0 ${btnCls}`}
        >
          <X size={16} />
        </button>
      </div>

      {/* Quick inline product search bar */}
      <form onSubmit={handleQuickSubmit} className="flex items-center gap-2 mb-4">
        <div className="relative flex-1">
          <Search size={15} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${txtMuted}`} />
          <input
            type="text"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Tìm gợi ý mua đồ (vd: quần áo đẹp, váy nữ, áo sơ mi nam...)"
            className={`w-full h-11 pl-9 pr-3.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
              isLightTheme
                ? "bg-white border-indigo-200 text-slate-900 placeholder-slate-400"
                : "bg-black/25 border-white/20 text-white placeholder-white/45"
            }`}
          />
        </div>
        <button
          type="submit"
          className={`min-h-[44px] px-4 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${btnCls}`}
        >
          Tìm gợi ý
        </button>
        {result?.summaryText && (
          <button
            type="button"
            onClick={() => onSpeakSummary(result.summaryText)}
            aria-label="Đọc lại tóm tắt gợi ý mua sắm"
            className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center cursor-pointer ${btnCls}`}
          >
            <Volume2 size={16} />
          </button>
        )}
      </form>

      {isSearching ? (
        <div className={`py-8 flex flex-col items-center justify-center gap-3 ${txtMuted}`}>
          <Loader2 size={28} className={`animate-spin ${txtAccent}`} />
          <span className="text-xs font-medium">Đang tìm hình ảnh & shop gợi ý trên Shopee...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {result?.items.map((item) => {
            const isShopee = Boolean(item.isShopee || item.storeDomain.includes("shopee"));
            const targetUrl = (isShopee && item.shopeeUrl) || item.url;
            return (
              <div
                key={item.id}
                className={`rounded-2xl overflow-hidden border flex flex-col justify-between transition-colors ${
                  isLightTheme
                    ? "bg-white border-indigo-100 hover:border-indigo-300 shadow-sm"
                    : "bg-white/10 hover:bg-white/14 border-white/20"
                }`}
              >
                {item.imageUrl && (
                  <div className="relative w-full aspect-[4/3] bg-black/20 overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    {item.category && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur-sm text-[10px] font-bold text-white">
                        {item.category}
                      </span>
                    )}
                  </div>
                )}

                <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className={`flex items-center justify-between gap-2 text-[11px] ${txtAccent} mb-1`}>
                      <span className={`font-bold ${txtPrimary} inline-flex items-center gap-1`}>
                        <ShoppingBag size={12} />
                        {item.storeName}
                      </span>
                      <span className="font-mono-tabular truncate">{item.storeDomain}</span>
                    </div>
                    <h4 className={`text-sm font-bold leading-snug line-clamp-2 ${txtPrimary}`}>
                      {item.title}
                    </h4>
                    {item.priceHint && (
                      <div className={`text-xs font-semibold mt-1 font-mono-tabular ${isLightTheme ? "text-emerald-700" : "text-emerald-300"}`}>
                        {item.priceHint}
                      </div>
                    )}
                    <p className={`text-xs mt-1.5 leading-relaxed line-clamp-2 ${txtMuted}`}>
                      {item.description}
                    </p>
                  </div>

                  <div className={`pt-2 border-t ${isLightTheme ? "border-slate-100" : "border-white/10"}`}>
                    {isAndroidNative ? (
                      <button
                        type="button"
                        onClick={() => handleOpenProduct(item)}
                        className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          isShopee
                            ? "bg-[#EE4D2D]/90 hover:bg-[#d94324] border border-white/40 text-white shadow-md backdrop-blur-md"
                            : "liquid-glass-btn"
                        }`}
                      >
                        <ExternalLink size={14} />
                        <span>{isShopee ? "Mở thẳng app Shopee" : `Mở ${item.storeName}`}</span>
                      </button>
                    ) : (
                      <a
                        href={targetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          isShopee
                            ? "bg-[#EE4D2D]/90 hover:bg-[#d94324] border border-white/40 text-white shadow-md backdrop-blur-md"
                            : "liquid-glass-btn"
                        }`}
                      >
                        <ExternalLink size={14} />
                        <span>{isShopee ? "Mở trên Shopee" : `Mở ${item.storeName}`}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
