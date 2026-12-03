import { ChatHistoryItem, VoiceRegion } from "../types/assistant";
import {
  buildApiUrl,
  fetchApiWithTimeout,
  isBackendAvailable,
  parseJsonResponse,
} from "../utils/apiConfig";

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
    reminderTime?: string;
    reminderText?: string;
    volumeLevel?: number;
    songQuery?: string;
    replyText?: string;
  };
}

function buildLocalFallbackResponse(req: AssistantChatRequest): AssistantChatResponse {
  const text = req.message.trim();
  const lower = text.toLowerCase();
  const polite = req.region === "north" ? "Vâng" : "Dạ";
  const suffix = req.region === "north" ? "nhé" : "nghen";

  if (req.pendingNotificationReply && req.pendingNotificationSender) {
    return {
      reply: `${polite}, đã ghi nhận nội dung trả lời cho ${req.pendingNotificationSender}: ${text}.`,
      intent: "reply_notification",
      suggestions: ["Đọc thông báo mới", "Mở nhạc", "Thời tiết hôm nay thế nào"],
      intentData: { replyText: text },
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
      suggestions: ["Tắt đèn pin", "Đọc thông báo mới", "Gọi cho mẹ"],
      intentData: {},
    };
  }

  if (/(gọi|alo|liên lạc)\s*(cho)?\s+(.+)/i.test(lower)) {
    const match = text.match(/(?:gọi|alo|liên lạc)\s*(?:cho)?\s+(.+)/i);
    const contactName = (match?.[1] || "Mẹ").trim();
    return {
      reply: `${polite}, đang thực hiện cuộc gọi loa ngoài cho ${contactName} ${suffix}.`,
      intent: "call_contact",
      suggestions: ["Đọc thông báo mới", "Bật chế độ lái xe", "Mở nhạc"],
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
      suggestions: ["Mở nhạc", "Thời tiết hôm nay thế nào", "Gọi cho mẹ"],
      intentData: {},
    };
  }

  if (/(lái xe|rảnh tay)/i.test(lower)) {
    return {
      reply: `${polite}, đã bật chế độ lái xe rảnh tay an toàn rồi ${suffix}.`,
      intent: "driving_mode",
      suggestions: ["Đọc thông báo mới", "Gọi cho mẹ", "Thời tiết hôm nay thế nào"],
      intentData: {},
    };
  }

  if (/(mấy giờ|giờ rồi|hôm nay ngày)/i.test(lower)) {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    return {
      reply: `${polite}, bây giờ là ${h} giờ ${m} phút ${suffix}.`,
      intent: "chat",
      suggestions: ["Thời tiết hôm nay thế nào", "Đọc thông báo mới", "Mở nhạc"],
      intentData: {},
    };
  }

  return {
    reply: `${polite}, ${req.assistantName} đã nghe rõ yêu cầu "${text}". Bạn cần mở nhạc, bật đèn pin, đặt nhắc nhở hay xem thời tiết cứ nói nhé.`,
    intent: "chat",
    suggestions: ["Thời tiết hôm nay thế nào", "Mở nhạc", "Đọc thông báo mới"],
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
        // Fallback to local on-device Vietnamese intent handler when offline or in standalone Capacitor APK
      }
    }

    return buildLocalFallbackResponse(req);
  },
};
