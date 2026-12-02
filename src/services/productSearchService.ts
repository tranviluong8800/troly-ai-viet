import { ProductLinkItem, ProductSearchResult } from "../types/assistant";

export interface EcommerceStoreConfig {
  id: string;
  name: string;
  domain: string;
  buildUrl: (keyword: string) => string;
}

export const ECOMMERCE_STORES: EcommerceStoreConfig[] = [
  {
    id: "tiki",
    name: "Tiki",
    domain: "tiki.vn",
    buildUrl: (kw: string) =>
      `https://tiki.vn/search?q=${encodeURIComponent(kw.trim())}`,
  },
  {
    id: "shopee",
    name: "Shopee",
    domain: "shopee.vn",
    buildUrl: (kw: string) =>
      `https://shopee.vn/search?keyword=${encodeURIComponent(kw.trim())}`,
  },
  {
    id: "lazada",
    name: "Lazada",
    domain: "lazada.vn",
    buildUrl: (kw: string) =>
      `https://www.lazada.vn/catalog/?q=${encodeURIComponent(kw.trim())}`,
  },
];

export function extractProductSearchKeyword(rawQuery: string): string {
  const cleaned = rawQuery
    .replace(/^(tìm(\s+kiếm)?|kiếm|mua|xem|tra\s+cứu|cho\s+tôi|cho\s+mình|giúp\s+mình)\s+(link(\s+mua)?|sản\s+phẩm|đồ|món)?\s*/i, "")
    .replace(/\s+(ở\s+đâu|giá\s+bao\s+nhiêu|trên\s+(tiki|shopee|lazada))$/i, "")
    .trim();
  return cleaned || rawQuery.trim();
}

export function normalizeBrowserInputToUrl(
  rawInput: string,
  storeId = "tiki"
): { url: string; title: string; isDirectUrl: boolean } {
  const trimmed = rawInput.trim();
  const hasProtocol = /^https?:\/\//i.test(trimmed);
  const looksLikeDomain = /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed);

  if (hasProtocol) {
    return {
      url: trimmed,
      title: trimmed,
      isDirectUrl: true,
    };
  }

  if (looksLikeDomain) {
    const fullUrl = `https://${trimmed}`;
    return {
      url: fullUrl,
      title: trimmed,
      isDirectUrl: true,
    };
  }

  const store =
    ECOMMERCE_STORES.find((s) => s.id === storeId) || ECOMMERCE_STORES[0];
  return {
    url: store.buildUrl(trimmed),
    title: `${trimmed} - ${store.name}`,
    isDirectUrl: false,
  };
}

function buildFallbackProductItems(keyword: string): ProductLinkItem[] {
  const kw = keyword.trim() || "sản phẩm";
  return ECOMMERCE_STORES.map((store, idx) => ({
    id: `fallback-${store.id}-${idx}`,
    title: `Tìm "${kw}" trên ${store.name}`,
    storeName: store.name,
    storeDomain: store.domain,
    url: store.buildUrl(kw),
    priceHint: "Xem giá trực tiếp trên sàn",
    description: `Mở kết quả tìm kiếm "${kw}" tại ${store.name} (${store.domain}).`,
  }));
}

export const productSearchService = {
  async searchProducts(rawQuery: string): Promise<ProductSearchResult> {
    const keyword = extractProductSearchKeyword(rawQuery);

    try {
      const resp = await fetch("/api/product-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: keyword }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as Partial<ProductSearchResult>;
        if (Array.isArray(data.items) && data.items.length > 0) {
          return {
            query: data.query || keyword,
            summaryText:
              data.summaryText ||
              `Đã tìm thấy ${data.items.length} gợi ý cho "${keyword}".`,
            items: data.items,
            source: data.source === "ai" ? "ai" : "fallback",
          };
        }
      }
    } catch {
      // fallback below
    }

    const fallbackItems = buildFallbackProductItems(keyword);
    return {
      query: keyword,
      summaryText: `Đã chuẩn bị link tìm kiếm "${keyword}" trên Tiki, Shopee và Lazada. Bạn có thể bấm mở trực tiếp hoặc mở trong trình duyệt nhúng.`,
      items: fallbackItems,
      source: "fallback",
    };
  },
};
