import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  X,
} from "lucide-react";
import { EmbeddedBrowserState, ProductLinkItem } from "../types/assistant";
import {
  ECOMMERCE_STORES,
  normalizeBrowserInputToUrl,
} from "../services/productSearchService";
import { nativeCommandBridge } from "../services/nativeCommandBridge";
import { GlassGlobe3D } from "./GlassIcons3D";

interface EmbeddedProductBrowserProps {
  browserState: EmbeddedBrowserState;
  productLinks?: ProductLinkItem[];
  lastQuery?: string;
  onNavigate: (url: string, title?: string) => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onReload: () => void;
  onSearchProductFromBar: (keyword: string) => void;
  onClose: () => void;
}

export const EmbeddedProductBrowser: React.FC<EmbeddedProductBrowserProps> = ({
  browserState,
  productLinks = [],
  lastQuery = "",
  onNavigate,
  onGoBack,
  onGoForward,
  onReload,
  onSearchProductFromBar,
  onClose,
}) => {
  const [addressInput, setAddressInput] = useState(browserState.url);
  const [isFrameLoading, setIsFrameLoading] = useState(true);
  const [selectedStoreId, setSelectedStoreId] = useState("tiki");

  useEffect(() => {
    setAddressInput(browserState.url);
    setIsFrameLoading(true);
  }, [browserState.url, browserState.reloadKey]);

  if (!browserState.isOpen) return null;

  const canGoBack = browserState.historyIndex > 0;
  const canGoForward = browserState.historyIndex < browserState.history.length - 1;
  const isAndroidNative = nativeCommandBridge.isNativeAndroid();

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = addressInput.trim();
    if (!raw) return;

    const normalized = normalizeBrowserInputToUrl(raw, selectedStoreId);
    if (normalized.isDirectUrl) {
      onNavigate(normalized.url, normalized.title);
    } else {
      onSearchProductFromBar(raw);
      onNavigate(normalized.url, normalized.title);
    }
  };

  const handleStoreSwitch = (storeId: string) => {
    setSelectedStoreId(storeId);
    const store = ECOMMERCE_STORES.find((s) => s.id === storeId);
    if (!store) return;
    const kw = lastQuery.trim();
    const nextUrl = kw ? store.buildUrl(kw) : `https://${store.domain}`;
    onNavigate(nextUrl, kw ? `${kw} - ${store.name}` : store.name);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl h-[92vh] flex flex-col rounded-3xl bg-[#140A35] border border-white/25 shadow-2xl overflow-hidden">
        {/* Top Browser Bar */}
        <div className="px-3 sm:px-4 py-3 border-b border-white/15 bg-[#1B0E45] flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onGoBack}
              disabled={!canGoBack}
              aria-label="Quay lại"
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 border border-white/15 flex items-center justify-center text-white cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft size={16} />
            </button>
            <button
              type="button"
              onClick={onGoForward}
              disabled={!canGoForward}
              aria-label="Tiến tới"
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 border border-white/15 flex items-center justify-center text-white cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              onClick={onReload}
              aria-label="Tải lại trang"
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white cursor-pointer"
            >
              <RefreshCw size={15} className={isFrameLoading ? "animate-spin" : ""} />
            </button>
          </div>

          {/* URL / Keyword Input */}
          <form onSubmit={handleAddressSubmit} className="flex-1 min-w-[200px] flex items-center gap-2">
            <div className="relative flex-1">
              <Globe size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-200" />
              <input
                type="text"
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                placeholder="Nhập URL trang web hoặc từ khóa sản phẩm..."
                aria-label="Nhập URL hoặc từ khóa tìm kiếm"
                className="w-full h-10 pl-8 pr-3 rounded-xl bg-black/35 border border-white/25 text-xs text-white placeholder-white/45 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-white/55"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-3.5 rounded-xl bg-white text-violet-950 text-xs font-bold hover:bg-white/90 cursor-pointer shrink-0"
            >
              Đi tới
            </button>
          </form>

          {/* Native WebView / External Browser / Close Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            {isAndroidNative && (
              <button
                type="button"
                onClick={() => nativeCommandBridge.openInAppBrowser(browserState.url, browserState.title)}
                className="h-10 px-3 rounded-xl bg-violet-500/40 hover:bg-violet-500/60 border border-white/30 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Smartphone size={14} />
                <span className="hidden md:inline">WebView Android</span>
              </button>
            )}

            {isAndroidNative ? (
              <button
                type="button"
                onClick={() => nativeCommandBridge.openExternalUrl(browserState.url)}
                className="h-10 px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ExternalLink size={14} />
                <span className="hidden sm:inline">Mở trình duyệt ngoài</span>
              </button>
            ) : (
              <a
                href={browserState.url}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <ExternalLink size={14} />
                <span className="hidden sm:inline">Mở trình duyệt ngoài</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng trình duyệt nhúng"
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-rose-500/50 border border-white/20 flex items-center justify-center text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Store Quick Switcher & Suggested Links */}
        <div className="px-3 sm:px-4 py-2 border-b border-white/10 bg-[#0F0729] flex items-center gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 shrink-0 pr-2 border-r border-white/15">
            <GlassGlobe3D size={18} />
            <span className="text-[11px] font-bold text-white/80 whitespace-nowrap">Chọn sàn:</span>
          </div>
          {ECOMMERCE_STORES.map((store) => {
            const active = browserState.url.includes(store.domain);
            return (
              <button
                key={store.id}
                type="button"
                onClick={() => handleStoreSwitch(store.id)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? "bg-white text-violet-950 font-bold"
                    : "bg-white/10 text-white/80 hover:bg-white/20"
                }`}
              >
                {store.name}
              </button>
            );
          })}
          {productLinks.slice(0, 4).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.url, item.title)}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer border transition-colors ${
                browserState.url === item.url
                  ? "bg-blue-500/35 border-blue-300/60 text-white"
                  : "bg-black/25 border-white/15 text-blue-200 hover:bg-white/10"
              }`}
            >
              {item.storeName}: {item.title.slice(0, 26)}
            </button>
          ))}
        </div>

        {/* Security / Iframe Policy Banner */}
        <div className="px-4 py-2 bg-violet-950/80 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/80">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert size={14} className="text-amber-300 shrink-0" />
            <span className="truncate">
              Đang xem nhúng: <strong className="text-white">{browserState.title}</strong>. Nếu trang TMĐT chặn hiển thị trong iframe trình duyệt, hãy bấm{" "}
              <strong className="text-blue-200">
                {isAndroidNative ? "WebView Android" : "Mở trình duyệt ngoài"}
              </strong>.
            </span>
          </div>
          {isAndroidNative ? (
            <button
              type="button"
              onClick={() => nativeCommandBridge.openInAppBrowser(browserState.url, browserState.title)}
              className="px-2.5 py-1 rounded-lg bg-white text-violet-950 font-bold cursor-pointer shrink-0"
            >
              Mở WebView đầy đủ
            </button>
          ) : (
            <a
              href={browserState.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold shrink-0"
            >
              Mở tab mới ↗
            </a>
          )}
        </div>

        {/* Embedded Iframe Viewport */}
        <div className="relative flex-1 bg-white">
          {isFrameLoading && (
            <div className="absolute top-0 left-0 right-0 h-1 bg-violet-900/20 overflow-hidden z-10">
              <div className="h-full w-1/2 bg-gradient-to-r from-violet-500 to-blue-500 animate-pulse" />
            </div>
          )}
          <iframe
            key={`${browserState.url}-${browserState.reloadKey}`}
            src={browserState.url}
            title={browserState.title || "Trình duyệt sản phẩm trong app"}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer"
            onLoad={() => setIsFrameLoading(false)}
            className="w-full h-full border-0 bg-white"
          />
        </div>
      </div>
    </div>
  );
};
