import { ChatHistoryItem, VoiceRegion } from "../types/assistant";
import {
  buildApiUrl,
  fetchApiWithTimeout,
  isBackendAvailable,
  parseJsonResponse,
} from "../utils/apiConfig";
import {
  extractProductSearchQuery,
  isFashionQuery,
  isProductSearchCommand,
} from "./productSearchService";

export interface AssistantChatRequest {
  message: string;
  assistantName: string;
  voicePackId: string;
  region: VoiceRegion;
  history: ChatHistoryItem[];
  pendingNotificationReply: boolean;
  pendingNotificationSender: string;
}

export interface AssistantChatResponse {
  reply: string;
  intent: string;
  suggestions: string[];
  intentData: {
    contactName?: string;
    smsBody?: string;
    reminderTime?: string;
    reminderText?: string;
    volumeLevel?: number;
    songQuery?: string;
    replyText?: string;
    productQuery?: string;
    targetUrl?: string;
  };
}

function extractYouTubeSongQuery(text: string): string | null {
  const cleaned = text.trim();
  const explicitYt = cleaned.match(
    /^(?:hãy\s+|giúp\s+tôi\s+|làm\s+ơn\s+)?(?:mở|vào|tìm|phát|xem)\s+(?:ứng\s+dụng\s+)?youtube\s*(?:bài\s+hát|bài|video|nhạc|tìm)?\s*(.*)$/i
  );
  if (explicitYt) {
    return explicitYt[1]?.trim() || "";
  }

  const songMatch = cleaned.match(
    /^(?:hãy\s+|giúp\s+tôi\s+|làm\s+ơn\s+)?(?:mở|phát|nghe|tìm|bật)\s+(?:bài\s+hát|ca\s+khúc|bài|mv|video|nhạc)\s+(.+)$/i
  );
  if (songMatch && songMatch[1]) {
    const candidate = songMatch[1]
      .replace(/\b(?:trên\s+youtube|giúp\s+tôi|nhé|nha|nghen|đi)\b/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (
      candidate &&
      !/^(?:lofi|chill|nhẹ|không\s+lời|nền|vui|buồn)$/i.test(candidate)
    ) {
      return candidate;
    }
  }
  return null;
}

export function isGeneralWebLinkQuery(text: string): boolean {
  const cleaned = text.trim().toLowerCase();
  if (!cleaned) return false;
  if (isFashionQuery(cleaned)) return false;

  const explicitUrlOrSite =
    /(https?:\/\/\S+|mở\s+(?:trang\s+)?web|tìm\s+(?:trang\s+)?web|tra\s+cứu\s+web|trình\s+duyệt)/i.test(
      cleaned
    );
  if (explicitUrlOrSite) return true;

  const hasLinkCue =
    /(?:cho\s+(?:tôi|mình|xin)\s+(?:đường\s+)?link|gửi\s+(?:đường\s+)?link|tìm\s+(?:đường\s+)?link|mở\s+(?:đường\s+)?link|xin\s+link|link\s+bán|link\s+(?:trang|web)|trang\s+web\s+bán)/i.test(
      cleaned
    );
  const isFoodOrService =
    /(đồ\s*ăn|món\s*ăn|quán\s*ăn|trà\s*sữa|cơm|bún|phở|đặt\s*đồ|giao\s*đồ\s*ăn|nhà\s*hàng|siêu\s*thị|du\s*lịch|khách\s*sạn|vé\s*máy\s*bay)/i.test(
      cleaned
    );

  return (
    (hasLinkCue && isFoodOrService) ||
    (hasLinkCue && !/(?:shopee|tiki|lazada|thế\s*giới\s*di\s*động)/i.test(cleaned))
  );
}

export function buildWebTargetForQuery(text: string, preferGoogle = false): { query: string; url: string } {
  const explicitUrl = text.match(/https?:\/\/\S+/i)?.[0];
  if (explicitUrl) {
    return { query: text, url: explicitUrl };
  }

  const cleanedQuery = text
    .replace(
      /^(?:hãy\s+|giúp\s+tôi\s+|làm\s+ơn\s+)?(?:cho\s+(?:tôi|mình|xin)\s+(?:đường\s+)?link\s+bán|cho\s+(?:tôi|mình|xin)\s+(?:đường\s+)?link|gửi\s+link\s+bán|gửi\s+link|tìm\s+link\s+bán|tìm\s+link|mở\s+link|mở\s+trang\s+web|mở\s+web|tìm\s+trang\s+web)\s*/i,
      ""
    )
    .replace(/\b(?:nhé|nha|giúp\s+tôi|giùm)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const q = cleanedQuery || text.trim();
  const isFood = /(đồ\s*ăn|món\s*ăn|quán\s*ăn|trà\s*sữa|cơm|bún|phở|đặt\s*đồ|nhà\s*hàng)/i.test(q);
  const searchQuery = isFood ? `${q} ngon gần đây` : q;
  return {
    query: q,
    url: preferGoogle
      ? `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`
      : `https://www.bing.com/search?q=${encodeURIComponent(searchQuery)}`,
  };
}

function extractSmsParts(text: string): { contactName: string; smsBody: string } | null {
  const cleaned = text.trim();
  const smsRegex =
    /^(?:hãy\s+|giúp\s+tôi\s+|làm\s+ơn\s+)?(?:gửi\s+tin\s+nhắn|nhắn\s+tin\s+sms|nhắn\s+tin|gửi\s+sms|nhắn)\s+(?:cho\s+|tới\s+|đến\s+)?(.+)$/i;
  const m = cleaned.match(smsRegex);
  if (!m || !m[1]) return null;

  const rest = m[1].trim();
  const explicitContent = rest.match(
    /^(.+?)\s+(?:với\s+nội\s+dung|nội\s+dung\s+là|nội\s+dung|bảo\s+là|bảo|nói\s+là|rằng|là|:)\s+(.+)$/i
  );
  if (explicitContent) {
    return {
      contactName: explicitContent[1].trim(),
      smsBody: explicitContent[2].trim(),
    };
  }

  // Try matching typical Vietnamese kinship/name prefix like "anh Sơn tối nay về muộn"
  const honorificSplit = rest.match(
    /^((?:anh|chị|em|bác|chú|cô|dì|cậu|mợ|ông|bà|thầy|cô|bạn|sếp)\s+[^\s,]+(?:\s+[A-ZÀ-Ỹ][^\s,]*)?)\s+(.+)$/i
  );
  if (honorificSplit && honorificSplit[2].trim().length >= 2) {
    return {
      contactName: honorificSplit[1].trim(),
      smsBody: honorificSplit[2].trim(),
    };
  }

  const parts = rest.split(/\s+/);
  if (parts.length >= 3) {
    return {
      contactName: parts[0].trim(),
      smsBody: parts.slice(1).join(" ").trim(),
    };
  }

  return { contactName: rest, smsBody: "" };
}

function extractCallTarget(text: string): string {
  const cleaned = text.trim();
  const match = cleaned.match(
    /(?:gọi\s+điện\s+thoại|gọi\s+điện|gọi\s+thoại|gọi|alo|liên\s+lạc)\s*(?:cho|tới|đến)?\s+(.+)/i
  );
  const raw = (match?.[1] || "Mẹ")
    .replace(/\b(?:giúp\s+tôi|giùm\s+tôi|giùm|nhé|nha|đi)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return raw || "Mẹ";
}

function trySimpleMathReply(text: string): string | null {
  const normalized = text
    .toLowerCase()
    .replace(/cộng/g, "+")
    .replace(/trừ/g, "-")
    .replace(/nhân|x/g, "*")
    .replace(/chia/g, "/");
  const m = normalized.match(/(\d+(?:\.\d+)?)\s*([+\-*/])\s*(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const a = Number(m[1]);
  const op = m[2];
  const b = Number(m[3]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  let result = 0;
  if (op === "+") result = a + b;
  else if (op === "-") result = a - b;
  else if (op === "*") result = a * b;
  else if (op === "/") {
    if (b === 0) return "Không thể chia cho 0 được nhé.";
    result = Number((a / b).toFixed(2));
  }
  return `Kết quả là ${result} nhé.`;
}

function buildLocalFallbackResponse(req: AssistantChatRequest): AssistantChatResponse {
  const text = req.message.trim();
  const lower = text.toLowerCase();
  const polite = req.region === "north" ? "Vâng" : "Dạ";
  const suffix = req.region === "north" ? "nhé" : "nghen";

  if (req.pendingNotificationReply && req.pendingNotificationSender) {
    return {
      reply: `${polite}, đã gửi câu trả lời cho ${req.pendingNotificationSender}: ${text}.`,
      intent: "reply_notification",
      suggestions: ["Đọc thông báo mới", "Mở nhạc", "Thời tiết hôm nay thế nào"],
      intentData: { replyText: text },
    };
  }

  // Specific song / YouTube intent
  const songQuery = extractYouTubeSongQuery(text);
  if (songQuery !== null) {
    const cleanSong = songQuery.trim();
    return {
      reply: cleanSong
        ? `${polite}, đang mở ứng dụng YouTube và tìm bài "${cleanSong}" cho bạn ${suffix}.`
        : `${polite}, đang mở ứng dụng YouTube cho bạn ${suffix}.`,
      intent: "open_youtube",
      suggestions: [
        "Gợi ý chỗ bán quần áo đẹp",
        "Đọc thông báo mới",
        "Thời tiết hôm nay thế nào",
      ],
      intentData: { songQuery: cleanSong },
    };
  }

  // General web / food / place link command -> Separate Web Screen
  if (isGeneralWebLinkQuery(text)) {
    const webTarget = buildWebTargetForQuery(text);
    return {
      reply: `${polite}, ${req.assistantName} đã mở trang kết quả và link cho "${webTarget.query}" ở màn hình riêng ${suffix}.`,
      intent: "open_web_url",
      suggestions: [
        "Gợi ý chỗ bán quần áo đẹp",
        "Đọc thông báo mới",
        "Thời tiết hôm nay thế nào",
      ],
      intentData: {
        productQuery: webTarget.query,
        targetUrl: webTarget.url,
      },
    };
  }

  if (isProductSearchCommand(text)) {
    const productQuery = extractProductSearchQuery(text) || text;
    return {
      reply: `${polite}, ${req.assistantName} đã mở màn hình gợi ý ${productQuery} kèm hình ảnh và link Shopee cho bạn ${suffix}.`,
      intent: "search_product",
      suggestions: [
        "Cho tôi link bán đồ ăn ngon",
        "Mở bài hát anh nhớ em của Tuấn Hưng",
        "Thời tiết hôm nay thế nào",
      ],
      intentData: { productQuery },
    };
  }

  // SMS via Contacts
  const smsParts = extractSmsParts(text);
  if (smsParts) {
    return {
      reply: smsParts.smsBody
        ? `${polite}, đang tìm số của ${smsParts.contactName} trong danh bạ để soạn tin nhắn "${smsParts.smsBody}" ${suffix}.`
        : `${polite}, đang tìm số của ${smsParts.contactName} trong danh bạ để nhắn tin ${suffix}.`,
      intent: "send_sms",
      suggestions: ["Gọi điện thoại cho anh Sơn", "Đọc thông báo mới", "Mở nhạc"],
      intentData: {
        contactName: smsParts.contactName,
        smsBody: smsParts.smsBody,
      },
    };
  }

  if (/(tắt|dừng|ngưng)\s*(nhạc|bài hát|âm nhạc)/i.test(lower)) {
    return {
      reply: `${polite}, đã tắt nhạc nền rồi ${suffix}.`,
      intent: "stop_music",
      suggestions: ["Mở nhạc", "Đọc thông báo mới", "Thời tiết hôm nay thế nào"],
      intentData: {},
    };
  }

  if (/(mở|phát|nghe)\s*(nhạc|bài hát|chill|lofi)/i.test(lower)) {
    return {
      reply: `${polite}, đang phát nhạc nền cho bạn thư giãn ${suffix}.`,
      intent: "play_music",
      suggestions: ["Tắt nhạc", "Giảm âm lượng trợ lý", "Đọc thông báo mới"],
      intentData: { songQuery: text },
    };
  }

  if (/(tắt)\s*(đèn|đèn pin|flash)/i.test(lower)) {
    return {
      reply: `${polite}, đã tắt đèn pin rồi ${suffix}.`,
      intent: "flashlight_off",
      suggestions: ["Bật đèn pin", "Mở nhạc", "Thời tiết hôm nay thế nào"],
      intentData: {},
    };
  }

  if (/(bật|mở)\s*(đèn|đèn pin|flash)/i.test(lower)) {
    return {
      reply: `${polite}, đã bật đèn pin lên rồi ${suffix}.`,
      intent: "flashlight_on",
      suggestions: ["Tắt đèn pin", "Đọc thông báo mới", "Gọi điện thoại cho anh Sơn"],
      intentData: {},
    };
  }

  if (/(gọi\s+điện|gọi\s+thoại|gọi|alo|liên\s+lạc)\s*(cho)?\s+(.+)/i.test(lower)) {
    const contactName = extractCallTarget(text);
    return {
      reply: `${polite}, đang tìm số của ${contactName} trong danh bạ để gọi điện ${suffix}.`,
      intent: "call_contact",
      suggestions: ["Nhắn tin cho anh Sơn", "Đọc thông báo mới", "Mở nhạc"],
      intentData: { contactName },
    };
  }

  if (/(nhắc|hẹn|báo thức)/i.test(lower)) {
    const timeMatch = text.match(/(\d{1,2})\s*(?:h|giờ|:)\s*(\d{1,2})?/i);
    const hour = timeMatch ? String(Math.min(23, Number(timeMatch[1]))).padStart(2, "0") : "07";
    const minute = timeMatch?.[2] ? String(Math.min(59, Number(timeMatch[2]))).padStart(2, "0") : "00";
    const reminderTime = `${hour}:${minute}`;
    return {
      reply: `${polite}, đã đặt nhắc nhở lúc ${hour} giờ ${minute === "00" ? "" : minute + " phút "}cho bạn rồi ${suffix}.`,
      intent: "set_reminder",
      suggestions: ["Thời tiết hôm nay thế nào", "Đọc thông báo mới", "Mở nhạc"],
      intentData: { reminderTime, reminderText: text },
    };
  }

  if (/(thì thầm|mức nhỏ nhất)/i.test(lower)) {
    return {
      reply: `${polite}, đã chuyển giọng trợ lý sang mức thì thầm 25 phần trăm.`,
      intent: "set_volume",
      suggestions: ["Tăng âm lượng trợ lý lên", "Đọc thông báo mới", "Mở nhạc"],
      intentData: { volumeLevel: 25 },
    };
  }

  if (/(tăng|to hơn|lớn hơn).*(âm lượng|giọng|tiếng)|(âm lượng|nói).*(to|lớn)/i.test(lower)) {
    return {
      reply: `${polite}, đã tăng âm lượng trợ lý lên rõ hơn rồi ${suffix}.`,
      intent: "volume_up",
      suggestions: ["Giảm âm lượng trợ lý", "Đọc thông báo mới", "Mở nhạc"],
      intentData: {},
    };
  }

  if (/(giảm|nhỏ lại|bé lại).*(âm lượng|giọng|tiếng)|(âm lượng|nói).*(nhỏ|bé)/i.test(lower)) {
    return {
      reply: `${polite}, đã giảm âm lượng trợ lý xuống nhẹ nhàng hơn rồi ${suffix}.`,
      intent: "volume_down",
      suggestions: ["Tăng âm lượng trợ lý lên", "Đọc thông báo mới", "Mở nhạc"],
      intentData: {},
    };
  }

  if (/(thời tiết|nắng|mưa|nhiệt độ|dự báo)/i.test(lower)) {
    return {
      reply: `${polite}, để ${req.assistantName} kiểm tra dự báo thời tiết hiện tại cho bạn ${suffix}.`,
      intent: "weather_forecast",
      suggestions: ["Mở nhạc", "Đọc thông báo mới", "Nhắc tôi 7h sáng uống cà phê"],
      intentData: {},
    };
  }

  if (/(đọc thông báo|thông báo mới|tin nhắn mới)/i.test(lower)) {
    return {
      reply: `${polite}, đang kiểm tra thông báo mới nhất của bạn.`,
      intent: "read_notifications",
      suggestions: ["Mở nhạc", "Thời tiết hôm nay thế nào", "Gọi điện thoại cho anh Sơn"],
      intentData: {},
    };
  }

  if (/(lái xe|rảnh tay)/i.test(lower)) {
    return {
      reply: `${polite}, đã bật chế độ lái xe rảnh tay an toàn rồi ${suffix}.`,
      intent: "driving_mode",
      suggestions: ["Đọc thông báo mới", "Gọi điện thoại cho anh Sơn", "Thời tiết hôm nay thế nào"],
      intentData: {},
    };
  }

  if (/(mấy giờ|giờ rồi)/i.test(lower)) {
    const now = new Date();
    return {
      reply: `${polite}, bây giờ là ${now.getHours()} giờ ${now.getMinutes()} phút ${suffix}.`,
      intent: "chat",
      suggestions: ["Hôm nay thứ mấy", "Thời tiết hôm nay thế nào", "Đọc thông báo mới"],
      intentData: {},
    };
  }

  if (/(hôm nay.*(thứ mấy|ngày mấy|ngày bao nhiêu)|ngày hôm nay)/i.test(lower)) {
    const now = new Date();
    const dayNames = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
    return {
      reply: `${polite}, hôm nay là ${dayNames[now.getDay()]}, ngày ${now.getDate()} tháng ${now.getMonth() + 1} năm ${now.getFullYear()} ${suffix}.`,
      intent: "chat",
      suggestions: ["Mấy giờ rồi", "Thời tiết hôm nay thế nào", "Cho tôi link bán đồ ăn ngon"],
      intentData: {},
    };
  }

  const mathRes = trySimpleMathReply(text);
  if (mathRes) {
    return {
      reply: `${polite}, ${mathRes}`,
      intent: "chat",
      suggestions: ["Thời tiết hôm nay thế nào", "Mở nhạc", "Đọc thông báo mới"],
      intentData: {},
    };
  }

  if (/^(chào|xin chào|hello|hi|alo|ê|này)/i.test(lower)) {
    return {
      reply: `${polite}, chào bạn! Tôi là ${req.assistantName}, trợ lý giọng nói tiếng Việt. Bạn cần gọi điện/nhắn tin theo danh bạ, mở YouTube, tìm link đồ ăn hoặc đọc thông báo cứ nói 'Ok trợ lý' nhé!`,
      intent: "chat",
      suggestions: [
        "Gọi điện thoại cho anh Sơn",
        "Cho tôi link bán đồ ăn ngon",
        "Đọc thông báo mới",
      ],
      intentData: {},
    };
  }

  if (/(bạn tên gì|tên là gì|bạn là ai|giới thiệu)/i.test(lower)) {
    return {
      reply: `${polite}, tôi là ${req.assistantName}, trợ lý AI tiếng Việt giúp bạn gọi điện & nhắn tin danh bạ, đọc thông báo Zalo Facebook, mở nhạc YouTube, báo thời tiết và tìm link mua sắm.`,
      intent: "chat",
      suggestions: [
        "Cho tôi link bán đồ ăn ngon",
        "Gợi ý chỗ bán quần áo đẹp",
        "Thời tiết hôm nay thế nào",
      ],
      intentData: {},
    };
  }

  if (/(cảm ơn|thanks|thank you|tuyệt vời|giỏi quá)/i.test(lower)) {
    return {
      reply: `${polite}, không có chi đâu ạ! Khi nào cần hỗ trợ bạn cứ gọi ${req.assistantName} nhé.`,
      intent: "chat",
      suggestions: ["Đọc thông báo mới", "Thời tiết hôm nay thế nào", "Gợi ý chỗ bán quần áo đẹp"],
      intentData: {},
    };
  }

  if (/(kể chuyện cười|chuyện vui|buồn quá)/i.test(lower)) {
    return {
      reply: `${polite}, có anh kia hỏi điện thoại: Sao pin tụt nhanh thế? Điện thoại trả lời: Tại anh bật sáng cả ngày để ngắm người yêu cũ đó ạ!`,
      intent: "chat",
      suggestions: ["Mở bài hát anh nhớ em của Tuấn Hưng", "Thời tiết hôm nay thế nào", "Mở nhạc"],
      intentData: {},
    };
  }

  return {
    reply: `${polite}, ${req.assistantName} đã nghe bạn nói "${text}". Bạn có thể bảo tôi gọi điện, nhắn tin theo danh bạ, mở YouTube, tìm link đồ ăn hoặc đọc thông báo nhé.`,
    intent: "chat",
    suggestions: [
      "Gọi điện thoại cho anh Sơn",
      "Cho tôi link bán đồ ăn ngon",
      "Thời tiết hôm nay thế nào",
    ],
    intentData: {},
  };
}

export const assistantApiService = {
  async sendCommand(req: AssistantChatRequest): Promise<AssistantChatResponse> {
    if (isBackendAvailable()) {
      try {
        const res = await fetchApiWithTimeout(
          buildApiUrl("/api/assistant/chat"),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(req),
          },
          10000
        );

        const data = await parseJsonResponse<Partial<AssistantChatResponse>>(res);
        if (data) {
          return {
            reply: data.reply || `Dạ, ${req.assistantName} đã ghi nhận yêu cầu của bạn.`,
            intent: data.intent || "chat",
            suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
            intentData: data.intentData || {},
          };
        }
      } catch {
        // Fallback cleanly to on-device Vietnamese intent & conversation handler
      }
    }

    return buildLocalFallbackResponse(req);
  },
};
