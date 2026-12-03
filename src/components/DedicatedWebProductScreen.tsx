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
      ? `https://www.google.com/search?q=${encodeURIComponent(q)}` : `https://www.bing.com/search?q=${encodeURIComponent(q)}`;
  }, [webUrl, webQuery, isNativeAndroid]);

  const quickPortals = useMemo(() => {
    const q = (webQuery || "đồ ăn ngon").trim();
    if (isFoodQuery) {
      return [
        {
          id: "bing-food",
          label: "Tìm nhanh",
          url: `https://www.bing.com/search?q=${encodeURIComponent(q + " ngon gần đây")}`, }, { id: "google-food", label: "Google", url: `https://www.google.com/search?q=${encodeURIComponent(q + " ngon gần đây")}`,
        },
        {
          id: "shopeefood",
          label: "ShopeeFood",
          url: `https://shopeefood.vn/ho-chi-minh/food/danh-sach-dia-diem-giao-tan-noi?q=${encodeURIComponent(q)}`, }, { id: "foody", label: "Foody", url: `https://www.foody.vn/ho-chi-minh/tim-kiem?q=${encodeURIComponent(q)}`,
        },
      ];
    }
    return [
      {
        id: "bing",
        label: "Tìm nhanh",
        url: `https://www.bing.com/search?q=${encodeURIComponent(q)}`, }, { id: "google", label: "Google", url: `https://www.google.com/search?q=${encodeURIComponent(q)}`,
      },
      {
        id: "shopee",
        label: "Shopee",
        url: `https://shopee.vn/search?keyword=${encodeURIComponent(q)}`, }, ]; }, [webQuery, isFoodQuery]);  const navigateToUrl = (targetUrl: string, queryLabel?: string) => { setUrlOrQueryInput(targetUrl); onNavigateWeb(targetUrl, queryLabel ?? webQuery); if (isNativeAndroid) { nativeCommandBridge.openInAppBrowser(targetUrl, queryLabel \vert{}\vert{} webQuery \vert{}\vert{} "Trình duyệt"); } };  const handleSubmitBar = (e: React.FormEvent) => { e.preventDefault(); const raw = urlOrQueryInput.trim(); if (!raw) return; if (/^https?:\/\//i.test(raw) \vert{}\vert{} (/^[^\s]+\.[^\s]{2,}$/.test(raw) && !raw.includes(" "))) { const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      navigateToUrl(normalized, webQuery);
      return;
    }
    const target = isNativeAndroid
      ? `https://www.google.com/search?q=${encodeURIComponent(raw)}` : `https://www.bing.com/search?q=${encodeURIComponent(raw)}`;
    navigateToUrl(target, raw);
  };

  const handleOpenExternal = (url: string, preferShopee = false) => {
    if (nativeCommandBridge.isNativeAndroid()) {
      nativeCommandBridge.openShoppingLink(url, preferShopee);
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  // Mode "products": dedicated shopping product recommendations with images & direct Shopee launch
  if (mode === "products") {
    return (
      <div className="space-y-4">
        <div
          className={`rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 ${

