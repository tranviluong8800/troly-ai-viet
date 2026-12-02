import {
  AssistantSettings,
  ChatHistoryItem,
  WeatherForecastData,
} from "../types/assistant";
import { VOICE_PACKS } from "../data/defaultData";

export interface AssistantApiResponse {
  replyText: string;
  intent: string;
  intentData?: {
    contactName?: string;
    reminderTime?: string;
    reminderText?: string;
    volumeLevel?: number;
    replyText?: string;
    productQuery?: string;
  };
  suggestions?: string[];
  source: "gemini" | "local";
}

function buildLocalFallbackResponse(
  query: string,
  settings: AssistantSettings,
  weather: WeatherForecastData | null
): AssistantApiResponse {
  const q = query.trim().toLowerCase();
  const pack = VOICE_PACKS.find((p) => p.id === settings.activeVoicePackId);
  const stylePrefix =
    pack?.id === "chau-tinh-tri"
      ? "Ây da đại ca, "
      : pack?.id === "ong-chu-mien-tay"
        ? "Dạ cháu ơi, "
        : "";

  if (/(tắt nhạc|dừng nhạc|ngừng nhạc)/.test(q)) {
    return {
      replyText: `${stylePrefix}Đã dừng phát nhạc theo yêu cầu của bạn.`,
      intent: "stop_music",
      suggestions: ["Mở nhạc lofi chill nhẹ", "Thời tiết hôm nay thế nào"],
      source: "local",
    };
  }

  if (/(mở nhạc|phát nhạc|nghe nhạc|lofi|bolero|chill)/.test(q)) {
    return {
      replyText: `${stylePrefix}Đang mở nhạc thư giãn cho bạn nghe đây.`,
      intent: "play_music",
      suggestions: ["Tăng âm lượng trợ lý", "Tắt nhạc đi"],
      source: "local",
    };
  }

  if (/(bật đèn|mở đèn|đèn pin|flash)/.test(q) && !/(tắt|đóng)/.test(q)) {
    return {
      replyText: `${stylePrefix}Đã bật đèn pin điện thoại.`,
      intent: "flashlight_on",
      suggestions: ["Tắt đèn pin", "Hôm nay mấy giờ rồi"],
      source: "local",
    };
  }

  if (/(tắt đèn|đóng đèn|tắt flash)/.test(q)) {
    return {
      replyText: `${stylePrefix}Đã tắt đèn pin.`,
      intent: "flashlight_off",
      suggestions: ["Bật đèn pin", "Thời tiết hôm nay thế nào"],
      source: "local",
    };
  }

  if (/(gọi cho|gọi điện|alo)\s+(.+)/i.test(query)) {
    const match = query.match(/(?:gọi cho|gọi điện|alo)\s+(.+)/i);
    const contactName = (match?.[1] || "Mẹ").trim();
    return {
      replyText: `${stylePrefix}Đang thực hiện cuộc gọi cho ${contactName}.`,
      intent: "call_contact",
      intentData: { contactName },
      suggestions: ["Thời tiết hôm nay thế nào", "Mở nhạc lofi chill nhẹ"],
      source: "local",
    };
  }

  if (/(nhắc|báo thức)/.test(q)) {
    const timeMatch = query.match(/(\d{1,2})\s*(?:h|giờ|:)\s*(\d{0,2})/i);
    const hh = timeMatch ? timeMatch[1].padStart(2, "0") : "07";
    const mm = timeMatch && timeMatch[2] ? timeMatch[2].padStart(2, "0") : "00";
    const reminderTime = `${hh}:${mm}`;
    return {
      replyText: `${stylePrefix}Đã lưu lời nhắc lúc ${reminderTime}: ${query}.`,
      intent: "set_reminder",
      intentData: { reminderTime, reminderText: query },
      suggestions: ["Hôm nay mấy giờ rồi", "Thời tiết hôm nay thế nào"],
      source: "local",
    };
  }

  if (/(tăng âm|nói to|to hơn)/.test(q)) {
    return {
      replyText: `${stylePrefix}Đã tăng âm lượng của trợ lý.`,
      intent: "volume_up",
      suggestions: ["Nói nhỏ lại chế độ thì thầm", "Mở nhạc lofi chill nhẹ"],
      source: "local",
    };
  }

  if (/(nhỏ lại|thì thầm|giảm âm|nhỏ hơn)/.test(q)) {
    return {
      replyText: `${stylePrefix}Đã chuyển sang âm lượng nhỏ nhẹ.`,
      intent: "volume_down",
      suggestions: ["Tăng âm lượng trợ lý", "Đọc thông báo mới cho tôi"],
      source: "local",
    };
  }

  if (/(lái xe|đang chạy xe|chế độ lái)/.test(q)) {
    return {
      replyText: `${stylePrefix}Đã bật chế độ rảnh tay khi lái xe.`,
      intent: "driving_mode",
      suggestions: ["Gọi cho mẹ", "Mở nhạc lái xe"],
      source: "local",
    };
  }

  if (/(mấy giờ|ngày bao nhiêu|hôm nay)/.test(q) && !/(thời tiết|mưa|nắng)/.test(q)) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    const dateStr = now.toLocaleDateString("vi-VN", {
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    return {
      replyText: `${stylePrefix}Bây giờ là ${timeStr}, ${dateStr}.`,
      intent: "time_info",
      suggestions: ["Thời tiết hôm nay thế nào", "Nhắc tôi 7h sáng uống thuốc"],
      source: "local",
    };
  }

  if (/(thời tiết|mưa|nắng|nhiệt độ|trời)/.test(q)) {
    if (weather) {
      return {
        replyText: `${stylePrefix}Hiện tại ở ${weather.locationName} đang ${weather.current.condition}, nhiệt độ ${Math.round(weather.current.tempC)} độ, xác suất mưa ${weather.current.rainChance} phần trăm.`,
        intent: "weather_info",
        suggestions: ["1 giờ tới có mưa không", "Mở nhạc lofi chill nhẹ"],
        source: "local",
      };
    }
    return {
      replyText: `${stylePrefix}Đang cập nhật dữ liệu thời tiết hiện tại cho bạn.`,
      intent: "weather_info",
      suggestions: ["Hôm nay mấy giờ rồi", "Mở nhạc lofi chill nhẹ"],
      source: "local",
    };
  }

  return {
    replyText: `${stylePrefix}Tôi đã ghi nhận yêu cầu "${query}". Bạn cần tôi nhắc việc, kiểm tra thời tiết hay tìm link sản phẩm không?`,
    intent: "general_chat",
    suggestions: [
      "Thời tiết hôm nay thế nào",
      "Nhắc tôi 7h sáng uống thuốc",
      "Tìm link mua tai nghe bluetooth",
    ],
    source: "local",
  };
}

export const assistantApiService = {
  async sendMessage(params: {
    message: string;
    history: ChatHistoryItem[];
    settings: AssistantSettings;
    weather: WeatherForecastData | null;
  }): Promise<AssistantApiResponse> {
    const { message, history, settings, weather } = params;

    try {
      const resp = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          history: history.slice(-8).map((h) => ({
            role: h.role,
            text: h.text,
          })),
          settings: {
            assistantName: settings.assistantName,
            voiceGender: settings.voiceGender,
            voiceRegion: settings.voiceRegion,
            activeVoicePackId: settings.activeVoicePackId,
            drivingMode: settings.drivingMode,
          },
          weather,
        }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as Partial<AssistantApiResponse>;
        if (data && typeof data.replyText === "string" && data.replyText.trim()) {
          return {
            replyText: data.replyText.trim(),
            intent: data.intent || "general_chat",
            intentData: data.intentData,
            suggestions: Array.isArray(data.suggestions) ? data.suggestions : undefined,
            source: data.source === "gemini" ? "gemini" : "local",
          };
        }
      }
    } catch {
      // fallback to local handler below
    }

    return buildLocalFallbackResponse(message, settings, weather);
  },
};
