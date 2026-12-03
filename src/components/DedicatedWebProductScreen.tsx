import { ProductLinkItem, ProductSearchResult, VoiceRegion } from "../types/assistant";
import {
  buildApiUrl,
  fetchApiWithTimeout,
  isBackendAvailable,
  parseJsonResponse,
} from "../utils/apiConfig";

function makeFashionSvgDataUrl(
  label: string,
  subtitle: string,
  bgStart: string,
  bgEnd: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgStart}"/><stop offset="100%" stop-color="${bgEnd}"/></linearGradient></defs><rect width="480" height="320" rx="24" fill="url(#g)"/><circle cx="400" cy="68" r="78" fill="rgba(255,255,255,0.12)"/><circle cx="80" cy="265" r="95" fill="rgba(255,255,255,0.08)"/><rect x="36" y="36" width="126" height="30" rx="15" fill="rgba(0,0,0,0.28)"/><text x="99" y="56" fill="#FFFFFF" font-family="Arial,sans-serif" font-size="13" font-weight="bold" text-anchor="middle">SHOPEE MALL</text><text x="36" y="155" fill="#FFFFFF" font-family="Arial,sans-serif" font-size="28" font-weight="bold">${label}</text><text x="36" y="192" fill="rgba(255,255,255,0.9)" font-family="Arial,sans-serif" font-size="16">${subtitle}</text><rect x="36" y="232" width="176" height="40" rx="12" fill="rgba(255,255,255,0.2)"/><text x="124" y="257" fill="#FFFFFF" font-family="Arial,sans-serif" font-size="14" font-weight="bold" text-anchor="middle">Xem trên Shopee</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const fashionStreetwearImg = makeFashionSvgDataUrl(
  "Streetwear Unisex",
  "Áo khoác & Set đồ năng động",
  "#7C3AED",
  "#2563EB"
);
const fashionDressImg = makeFashionSvgDataUrl(
  "Thời Trang Nữ",
  "Đầm thiết kế & Áo kiểu",
  "#EC4899",
  "#8B5CF6"
);
const fashionMenswearImg = makeFashionSvgDataUrl(
  "Thời Trang Nam",
  "Sơ mi Linen & Quần Chino",
  "#0EA5E9",
  "#1E3A8A"
);

export interface ECommerceStoreDef {
  id: string;
  name: string;
  domain: string;
  buildUrl: (keyword: string) => string;
}

export const ECOMMERCE_STORES: ECommerceStoreDef[] = [
  {
    id: "shopee",
    name: "Shopee",
    domain: "shopee.vn",
    buildUrl: (kw) => `https://shopee.vn/search?keyword=${encodeURIComponent(kw)}`,
  },
  {
    id: "tiki",
    name: "Tiki",
    domain: "tiki.vn",
    buildUrl: (kw) => `https://tiki.vn/search?q=${encodeURIComponent(kw)}`,
  },
  {
    id: "lazada",
    name: "Lazada",
    domain: "lazada.vn",
    buildUrl: (kw) => `https://www.lazada.vn/catalog/?q=${encodeURIComponent(kw)}`,
  },
  {
    id: "tgdd",
    name: "Thế Giới Di Động",
    domain: "thegioididong.com",
    buildUrl: (kw) => `https://www.thegioididong.com/tim-kiem?key=${encodeURIComponent(kw)}`,
  },
  {
    id: "cellphones",
    name: "CellphoneS",
    domain: "cellphones.com.vn",
    buildUrl: (kw) => `https://cellphones.com.vn/catalogsearch/result?q=${encodeURIComponent(kw)}`,
  },
];

const PRODUCT_COMMAND_PREFIX_REGEX =
  /^(?:hãy\s+|giúp\s+tôi\s+|làm\s+ơn\s+|cho\s+tôi\s+|tôi\s+muốn\s+)?(?:gợi\s+ý\s+chỗ\s+bán|gợi\s+ý\s+shop\s+bán|gợi\s+ý\s+mua|gợi\s+ý\s+nơi\s+bán|chỗ\s+nào\s+bán|shop\s+nào\s+bán|mua\s+ở\s+đâu|tìm\s+link\s+mua|tìm\s+link\s+sản\s+phẩm|tìm\s+link|kiếm\s+link|tìm\s+mua|tìm\s+sản\s+phẩm|tìm\s+shop\s+bán|tìm\s+chỗ\s+bán|tra\s+giá|đặt\s+mua|mua\s+giúp\s+tôi|mua)\s+(.+)$/i;

const FASHION_KEYWORD_REGEX =
  /(quần\s*áo|áo\s*khoác|áo\s*thun|áo\s*sơ\s*mi|áo\s*kiểu|váy|đầm|quần\s*jean|quần\s*tây|chân\s*váy|thời\s*trang|đồ\s*nữ|đồ\s*nam|đồ\s*bộ|outfit|hoodie|jacket|streetwear)/i;

export function isFashionQuery(text: string): boolean {
  return FASHION_KEYWORD_REGEX.test(text);
}

export function isProductSearchCommand(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return false;
  if (PRODUCT_COMMAND_PREFIX_REGEX.test(cleaned)) return true;
  return /(gợi\s+ý.*(quần\s+áo|mua\s+sắm|shop|chỗ\s+bán)|chỗ\s+bán.*(đẹp|uy\s+tín)|mua\s+.+\s+ở\s+đâu)/i.test(
    cleaned
  );
}

export function extractProductSearchQuery(text: string): string | null {
  const cleaned = text.trim();
  const match = cleaned.match(PRODUCT_COMMAND_PREFIX_REGEX);
  const rawPart =
    match?.[1] ||
    cleaned
      .replace(/^(?:gợi\s+ý|tìm|cho\s+mình\s+hỏi)\s+/i, "")
      .replace(/\b(?:ở\s+đâu\s+đẹp|ở\s+đâu|uy\s+tín|chỗ\s+nào)\b/gi, " ")
      .trim();
  if (!rawPart) return null;
  const kw = rawPart
    .replace(
      /\b(?:trên\s+(?:shopee|tiki|lazada|mạng|web)|giá\s+rẻ|chính\s+hãng|ngay|nhé|nha|giúp\s+mình|giùm)\b/gi,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();
  return kw || rawPart;
}

export function detectPreferredStoreId(text: string): string | null {
  const lower = text.toLowerCase();
  if (lower.includes("shopee")) return "shopee";
  if (lower.includes("tiki")) return "tiki";
  if (lower.includes("lazada")) return "lazada";
  if (lower.includes("thế giới di động") || lower.includes("thegioididong")) return "tgdd";
  if (lower.includes("cellphones")) return "cellphones";
  return "shopee";
}

function pickProductImage(query: string, index: number): string | undefined {
  if (!isFashionQuery(query)) {
    return undefined;
  }
  const images = [fashionStreetwearImg, fashionDressImg, fashionMenswearImg];
  const lower = query.toLowerCase();
  if (/(váy|đầm|nữ|chân\s*váy)/i.test(lower) && index === 0) return fashionDressImg;
  if (/(sơ\s*mi|nam|quần\s*tây|polo)/i.test(lower) && index === 0) return fashionMenswearImg;
  return images[index % images.length];
}

export function buildLocalProductLinks(
  keyword: string,
  preferredStoreId?: string | null
): ProductLinkItem[] {
  const cleanKw = keyword.trim() || "quần áo đẹp";

  if (isFashionQuery(cleanKw)) {
    return [
      {
        id: "fashion-shopee-streetwear",
        title: `Áo khoác & Set đồ Streetwear Unisex (${cleanKw})`,
        storeName: "Shopee Mall · Local Brand Việt",
        storeDomain: "shopee.vn",
        priceHint: "189.000đ – 450.000đ · Freeship Extra",
        description: "Nhiều shop Local Brand đánh giá 4.9★ trên Shopee, form rộng trẻ trung, hỗ trợ mở thẳng trong app Shopee.",
        url: `https://shopee.vn/search?keyword=${encodeURIComponent(cleanKw + " local brand")}`,
        shopeeUrl: `https://shopee.vn/search?keyword=${encodeURIComponent(cleanKw + " local brand")}`,
        isShopee: true,
        imageUrl: fashionStreetwearImg,
        category: "Thời trang Streetwear",
        isDirectSearch: true,
      },
      {
        id: "fashion-shopee-dress",
        title: `Đầm thiết kế & Thời trang nữ thanh lịch`,
        storeName: "Shopee Yêu Thích · Boutique Nữ",
        storeDomain: "shopee.vn",
        priceHint: "220.000đ – 590.000đ · Voucher 15%",
        description: "Các shop váy đầm, áo kiểu bán chạy top đầu Shopee với ảnh thật và phản hồi tốt từ khách hàng.",
        url: `https://shopee.vn/search?keyword=${encodeURIComponent(cleanKw + " nữ đẹp")}`,
        shopeeUrl: `https://shopee.vn/search?keyword=${encodeURIComponent(cleanKw + " nữ đẹp")}`,
        isShopee: true,
        imageUrl: fashionDressImg,
        category: "Thời trang Nữ",
        isDirectSearch: true,
      },
      {
        id: "fashion-shopee-menswear",
        title: `Áo sơ mi Linen & Quần Chino Nam công sở`,
        storeName: "Shopee Mall · Thời Trang Nam",
        storeDomain: "shopee.vn",
        priceHint: "199.000đ – 490.000đ · Đổi trả 15 ngày",
        description: "Chất liệu linen/cotton thoáng mát, chuẩn form, nhiều ưu đãi khi mở trực tiếp bằng ứng dụng Shopee.",
        url: `https://shopee.vn/search?keyword=${encodeURIComponent(cleanKw + " nam cao cấp")}`,
        shopeeUrl: `https://shopee.vn/search?keyword=${encodeURIComponent(cleanKw + " nam cao cấp")}`,
        isShopee: true,
        imageUrl: fashionMenswearImg,
        category: "Thời trang Nam",
        isDirectSearch: true,
      },
      {
        id: "fashion-lazada-alt",
        title: `Bộ sưu tập ${cleanKw} trên Lazada Mall`,
        storeName: "Lazada",
        storeDomain: "lazada.vn",
        priceHint: "Voucher Freeship & Hoàn tiền",
        description: `Tìm nhanh các shop bán "${cleanKw}" chính hãng tại Lazada.`,
        url: `https://www.lazada.vn/catalog/?q=${encodeURIComponent(cleanKw)}`,
        isShopee: false,
        imageUrl: fashionStreetwearImg,
        category: "Tham khảo thêm",
        isDirectSearch: true,
      },
    ];
  }

  const orderedStores = [...ECOMMERCE_STORES];
  const storePref = preferredStoreId || "shopee";
  orderedStores.sort((a, b) => (a.id === storePref ? -1 : b.id === storePref ? 1 : 0));

  return orderedStores.map((store, idx) => ({
    id: `local-prod-${store.id}-${idx}`,
    title: `${cleanKw} — Xem trên ${store.name}`,
    storeName: store.name,
    storeDomain: store.domain,
    priceHint:
      store.id === "shopee"
        ? "Ưu tiên mở thẳng App Shopee · Nhiều mã giảm giá"
        : store.id === "tiki"
          ? "Giao nhanh TikiNOW · Chính hãng"
          : store.id === "lazada"
            ? "LazMall · Voucher freeship"
            : "Bảo hành chính hãng VN",
    description: `Mở trực tiếp kết quả "${cleanKw}" tại ${store.name}.`,
    url: store.buildUrl(cleanKw),
    shopeeUrl: store.id === "shopee" ? store.buildUrl(cleanKw) : undefined,
    isShopee: store.id === "shopee",
    imageUrl: pickProductImage(cleanKw, idx),
    category: store.id === "shopee" ? "Ưu tiên Shopee" : "Tìm kiếm trực tiếp",
    isDirectSearch: true,
  }));
}

interface BackendProductSearchResponse {
  query?: string;
  summaryText?: string;
  suggestions?: Array<{
    title?: string;
    storeId?: string;
    priceHint?: string;
    description?: string;
    refinedKeyword?: string;
  }>;
}

export const productSearchService = {
  isProductSearchCommand,
  extractProductSearchQuery,
  detectPreferredStoreId,
  buildLocalProductLinks,

  async searchProducts(
    rawQuery: string,
    region: VoiceRegion = "south",
    preferredStoreId?: string | null
  ): Promise<ProductSearchResult> {
    const keyword = extractProductSearchQuery(rawQuery) || rawQuery.trim();
    const detectedStore = preferredStoreId || detectPreferredStoreId(rawQuery);
    const baseLinks = buildLocalProductLinks(keyword, detectedStore);
    const nowStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

    if (isBackendAvailable()) {
      try {
        const res = await fetchApiWithTimeout(
          buildApiUrl("/api/assistant/product-search"),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: keyword, region, preferredStoreId: detectedStore }),
          },
          9000
        );

        const data = await parseJsonResponse<BackendProductSearchResponse>(res);
        if (data && Array.isArray(data.suggestions) && data.suggestions.length > 0) {
          const aiItems: ProductLinkItem[] = data.suggestions.map((item, idx) => {
            const store =
              ECOMMERCE_STORES.find((s) => s.id === item.storeId) ||
              ECOMMERCE_STORES[0];
            const searchKw = (item.refinedKeyword || item.title || keyword).trim();
            const url = store.buildUrl(searchKw);
            const isShopee = store.id === "shopee";
            return {
              id: `ai-prod-${idx}-${store.id}`,
              title: item.title?.trim() || `${keyword} (${store.name})`,
              storeName: store.name,
              storeDomain: store.domain,
              priceHint: item.priceHint?.trim() || "Giá tham khảo theo sàn",
              description:
                item.description?.trim() ||
                `Gợi ý mua "${searchKw}" tại ${store.name}.`,
              url,
              shopeeUrl: isShopee ? url : undefined,
              isShopee,
              imageUrl: pickProductImage(keyword, idx),
              category: isShopee ? "Mở thẳng Shopee" : "Gợi ý thông minh",
              isDirectSearch: true,
            };
          });

          // Sort Shopee suggestions first
          aiItems.sort((a, b) => (a.isShopee === b.isShopee ? 0 : a.isShopee ? -1 : 1));

          return {
            query: keyword,
            createdAt: nowStr,
            summaryText:
              data.summaryText ||
              `Đã tổng hợp ${aiItems.length} gợi ý mua "${keyword}" ngay trong ứng dụng. Chạm để mở thẳng app Shopee nhé.`,
            items: aiItems,
          };
        }
      } catch {
        // Fallback to local suggestions when offline or standalone APK
      }
    }

    return {
      query: keyword,
      createdAt: nowStr,
      summaryText: isFashionQuery(keyword)
        ? `Đây là các gợi ý quần áo đẹp kèm hình ảnh và link Shopee cho "${keyword}". Bấm vào để mở thẳng ứng dụng Shopee nhé.`
        : `Đã tạo ${baseLinks.length} gợi ý tìm mua "${keyword}" (ưu tiên mở thẳng app Shopee nếu đã cài).`,
      items: baseLinks,
    };
  },
};
