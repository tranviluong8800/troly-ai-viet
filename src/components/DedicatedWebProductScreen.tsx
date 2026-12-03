import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ExternalLink,
  Globe,
  RotateCw,
  Search,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";
import { DedicatedScreenMode, ProductSearchResult } from "../types/assistant";
import { nativeCommandBridge } from "../services/nativeCommandBridge";
import { ProductSearchPanel } from "./ProductSearchPanel";

interface DedicatedWebProductScreenProps {
  mode: DedicatedScreenMode;
  webUrl: string;
  webQuery: string;
  productResult: ProductSearchResult | null;
  isSearchingProducts: boolean;
  glass3DEffects: boolean;
  isLightTheme?: boolean;
  onBackHome: () => void;
  onNavigateWeb: (url: string, query?: string) => void;
  onSearchProductKeyword: (keyword: string) => void;
  onSpeakSummary: (text: string) => void;
}

export const DedicatedWebProductScreen: React.FC<DedicatedWebProductScreenProps> = ({
  mode,
  webUrl,
  webQuery,
  productResult,
  isSearchingProducts,
  glass3DEffects,
  isLightTheme = false,
  onBackHome,
  onNavigateWeb,
  onSearchProductKeyword,
  onSpeakSummary,
}) => {
  const [urlOrQueryInput, setUrlOrQueryInput] = useState(webUrl || webQuery);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    setUrlOrQueryInput(webUrl || webQuery);
  }, [webUrl, webQuery]);

  const isFoodQuery = useMemo(
    () =>
      /(đồ\s*ăn|món\s*ăn|quán\s*ăn|trà\s*sữa|cơm|bún|phở|đặt\s*đồ|nhà\s*hàng|ăn\s*vặt)/i.test(
        webQuery || ""
      ),
    [webQuery]
  );

  const isNativeAndroid = nativeCommandBridge.isNativeAndroid();

  const activeBrowserUrl = useMemo(() => {
    const base = (webUrl || "").trim();
    if (base) return base;
    const q = (webQuery || "đồ ăn ngon").trim();
    return isNativeAndroid
      ? `https://www.google.com/search?q=${encodeURIComponent(q)}`
      : `https://www.bing.com/search?q=${encodeURIComponent(q)}`;
  }, [webUrl, webQuery, isNativeAndroid]);

  const quickPortals = useMemo(() => {
    const q = (webQuery || "đồ ăn ngon").trim();
    if (isFoodQuery) {
      return [
        {
          id: "bing-food",
          label: "Tìm nhanh",
          url: `https://www.bing.com/search?q=${encodeURIComponent(q + " ngon gần đây")}`,
        },
        {
          id: "google-food",
          label: "Google",
          url: `https://www.google.com/search?q=${encodeURIComponent(q + " ngon gần đây")}`,
        },
        {
          id: "shopeefood",
          label: "ShopeeFood",
          url: `https://shopeefood.vn/ho-chi-minh/food/danh-sach-dia-diem-giao-tan-noi?q=${encodeURIComponent(q)}`,
        },
        {
          id: "foody",
          label: "Foody",
          url: `https://www.foody.vn/ho-chi-minh/tim-kiem?q=${encodeURIComponent(q)}`,
        },
      ];
    }
    return [
      {
        id: "bing",
        label: "Tìm nhanh",
        url: `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
      },
      {
        id: "google",
        label: "Google",
        url: `https://www.google.com/search?q=${encodeURIComponent(q)}`,
      },
      {
        id: "shopee",
        label: "Shopee",
        url: `https://shopee.vn/search?keyword=${encodeURIComponent(q)}`,
      },
    ];
  }, [webQuery, isFoodQuery]);

  const navigateToUrl = (targetUrl: string, queryLabel?: string) => {
    setUrlOrQueryInput(targetUrl);
    onNavigateWeb(targetUrl, queryLabel ?? webQuery);
    if (isNativeAndroid) {
      nativeCommandBridge.openInAppBrowser(
        targetUrl,
        queryLabel || webQuery || "Trình duyệt"
      );
    }
  };

  const handleSubmitBar = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = urlOrQueryInput.trim();
    if (!raw) return;
    if (/^https?:\/\//i.test(raw) || (/^[^\s]+\.[^\s]{2,}$/.test(raw) && !raw.includes(" "))) {
      const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      navigateToUrl(normalized, webQuery);
      return;
    }
    const target = isNativeAndroid
      ? `https://www.google.com/search?q=${encodeURIComponent(raw)}`
      : `https://www.bing.com/search?q=${encodeURIComponent(raw)}`;
    navigateToUrl(target, raw);
  };

  const handleOpenExternal = (url: string, preferShopee = false) => {
    if (nativeCommandBridge.isNativeAndroid()) {
      nativeCommandBridge.openShoppingLink(url, preferShopee);
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const cardSurfaceClass = glass3DEffects
    ? isLightTheme
      ? "liquid-glass-card text-slate-900"
      : "liquid-glass-card text-white"
    : isLightTheme
      ? "bg-white/85 border border-slate-200 text-slate-900 shadow-sm"
      : "bg-slate-900/80 border border-white/15 text-white";

  if (mode === "products") {
    return (
      <div className="space-y-4">
        <div
          className={`rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 ${cardSurfaceClass}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              className="px-3.5 py-2 rounded-xl liquid-glass-btn text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Trang chính</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-amber-300 shrink-0" />
                <h2 className="text-sm sm:text-base font-extrabold truncate">
                  Màn hình Gợi ý Mua sắm & Sản phẩm
                </h2>
              </div>
              <p className="text-xs opacity-75 truncate">
                Từ khóa: {webQuery || productResult?.query || "Quần áo đẹp"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              navigateToUrl(
                `https://shopee.vn/search?keyword=${encodeURIComponent(
                  webQuery || productResult?.query || "quần áo đẹp"
                )}`,
                webQuery || productResult?.query
              )
            }
            className="px-3.5 py-2 rounded-xl bg-orange-500/85 hover:bg-orange-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Mở màn hình Web</span>
          </button>
        </div>

        <ProductSearchPanel
          result={productResult}
          isSearching={isSearchingProducts}
          glass3DEffects={glass3DEffects}
          isLightTheme={isLightTheme}
          onSearchKeyword={onSearchProductKeyword}
          onSpeakSummary={onSpeakSummary}
        />
      </div>
    );
  }

  const iframeSrc = `${activeBrowserUrl}${
    activeBrowserUrl.includes("?") ? "&" : "?"
  }_r=${reloadNonce}`;

  return (
    <div className="space-y-4">
      <div className={`rounded-3xl p-4 sm:p-5 space-y-3.5 ${cardSurfaceClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              className="px-3.5 py-2 rounded-xl liquid-glass-btn text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Trang chính</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {isFoodQuery ? (
                  <UtensilsCrossed className="w-4 h-4 text-emerald-300 shrink-0" />
                ) : (
                  <Globe className="w-4 h-4 text-sky-300 shrink-0" />
                )}
                <h2 className="text-sm sm:text-base font-extrabold truncate">
                  Màn hình Web & Liên kết
                </h2>
              </div>
              <p className="text-xs opacity-75 truncate">
                {webQuery ? `Tìm kiếm: ${webQuery}` : activeBrowserUrl}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="p-2 rounded-xl liquid-glass-btn cursor-pointer"
              title="Tải lại trang"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleOpenExternal(activeBrowserUrl, false)}
              className="px-3 py-2 rounded-xl liquid-glass-btn text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Mở ngoài</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmitBar} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 opacity-60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={urlOrQueryInput}
              onChange={(e) => setUrlOrQueryInput(e.target.value)}
              placeholder="Nhập từ khóa (ví dụ: đồ ăn ngon) hoặc địa chỉ URL..."
              className={`w-full pl-9 pr-3.5 py-2.5 rounded-xl text-xs sm:text-sm outline-none border ${
                isLightTheme
                  ? "bg-white/90 border-slate-300 text-slate-900 placeholder:text-slate-400"
                  : "bg-black/30 border-white/20 text-white placeholder:text-white/50"
              }`}
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl liquid-glass-btn text-xs font-bold cursor-pointer shrink-0"
          >
            Đi tới
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {quickPortals.map((portal) => (
            <button
              key={portal.id}
              type="button"
              onClick={() => navigateToUrl(portal.url, webQuery)}
              className="px-3 py-1.5 rounded-xl liquid-glass-btn text-[11px] font-bold cursor-pointer"
            >
              {portal.label}
            </button>
          ))}
        </div>
      </div>

      <div className={`rounded-3xl overflow-hidden ${cardSurfaceClass}`}>
        <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 text-[11px] opacity-80">
          <span className="truncate">{activeBrowserUrl}</span>
          <button
            type="button"
            onClick={() =>
              handleOpenExternal(
                activeBrowserUrl,
                activeBrowserUrl.toLowerCase().includes("shopee")
              )
            }
            className="underline font-semibold shrink-0 cursor-pointer"
          >
            Mở bằng trình duyệt / App
          </button>
        </div>

        {isNativeAndroid ? (
          <div className="p-6 text-center space-y-3">
            <p className="text-sm font-semibold">
              Đang chạy trên Android — bấm nút bên dưới nếu cần mở lại cửa sổ In-App Browser.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  nativeCommandBridge.openInAppBrowser(
                    activeBrowserUrl,
                    webQuery || "Trình duyệt"
                  )
                }
                className="px-4 py-2.5 rounded-xl liquid-glass-btn text-xs font-bold cursor-pointer"
              >
                Mở In-App Browser
              </button>
              <button
                type="button"
                onClick={() => handleOpenExternal(activeBrowserUrl, false)}
                className="px-4 py-2.5 rounded-xl liquid-glass-btn text-xs font-bold cursor-pointer"
              >
                Mở trình duyệt ngoài
              </button>
            </div>
          </div>
        ) : (
          <iframe
            key={iframeSrc}
            src={iframeSrc}
            title={webQuery || "Kết quả tìm kiếm web"}
            className="w-full h-[65vh] min-h-[420px] bg-white border-0"
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
          />
        )}
      </div>
    </div>
  );
};

export default DedicatedWebProductScreen;
