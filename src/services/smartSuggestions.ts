import {
  AssistantSettings,
  IncomingNotificationItem,
  ScreenMode,
  WeatherForecastData,
} from "../types/assistant";
import { evaluateOneHourAheadWeatherAlert } from "./weatherSpeech";

export type SuggestionCategory =
  | "ai"
  | "typing"
  | "notification"
  | "weather"
  | "time"
  | "device"
  | "shopping";

export interface SmartSuggestionItem {
  id: string;
  command: string;
  badge: string;
  category: SuggestionCategory;
}

interface BuildSmartSuggestionsParams {
  textInput: string;
  aiSuggestions: string[];
  currentHour: number;
  screenMode: ScreenMode;
  settings: AssistantSettings;
  weatherData: WeatherForecastData | null;
  isMusicPlaying: boolean;
  isFlashlightOn: boolean;
  notifications: IncomingNotificationItem[];
  pendingNotifContext: {
    notifId: string;
    sender: string;
    fullText?: string;
    awaitingFullConfirm?: boolean;
  } | null;
  lastIntent?: string;
}

const TYPING_CATALOG: { keywords: string[]; command: string; badge: string }[] = [
  { keywords: ["đồ ăn", "quán ăn", "link bán", "shopee", "món ăn", "thức ăn"], command: "Cho tôi link bán đồ ăn ngon", badge: "Trang web" },
  { keywords: ["quần áo", "váy", "đầm", "áo", "thời trang", "gợi ý", "chỗ bán", "shopee"], command: "Gợi ý chỗ bán quần áo đẹp", badge: "Shopee" },
  { keywords: ["tìm link", "mua", "sản phẩm", "tai nghe", "tiki", "lazada"], command: "Tìm link tai nghe bluetooth", badge: "Mua sắm" },
  { keywords: ["youtube", "bài hát", "anh nhớ em", "tuấn hưng", "mở bài"], command: "Mở bài hát anh nhớ em của Tuấn Hưng", badge: "YouTube" },
  { keywords: ["nhạc", "bài", "hát", "chill", "nghe"], command: "Mở nhạc", badge: "Âm thanh" },
  { keywords: ["tắt nhạc", "dừng nhạc", "im"], command: "Tắt nhạc", badge: "Âm thanh" },
  { keywords: ["đèn", "pin", "sáng", "tối"], command: "Bật đèn pin", badge: "Thiết bị" },
  { keywords: ["gọi", "điện", "mẹ", "ba", "bố", "sơn", "danh bạ"], command: "Gọi điện thoại cho anh Sơn", badge: "Danh bạ" },
  { keywords: ["nhắn", "tin", "sms", "gửi tin"], command: "Nhắn tin cho anh Sơn tối nay đi ăn nhé", badge: "Tin nhắn" },
  { keywords: ["thời", "tiết", "mưa", "nắng", "nhiệt", "gió"], command: "Thời tiết hôm nay thế nào", badge: "Thời tiết" },
  { keywords: ["nhắc", "lịch", "báo", "thức", "hẹn", "giờ"], command: "Nhắc tôi 7h sáng uống cà phê", badge: "Nhắc nhở" },
  { keywords: ["âm", "lượng", "to", "nhỏ", "thầm"], command: "Tăng âm lượng trợ lý lên", badge: "Âm lượng" },
  { keywords: ["thì thầm", "nhỏ lại", "yên"], command: "Đặt âm lượng trợ lý mức thì thầm", badge: "Âm lượng" },
  { keywords: ["lái", "xe", "rảnh", "đường"], command: "Bật chế độ lái xe", badge: "Chế độ" },
  { keywords: ["thông", "báo", "tin", "zalo", "nhắn"], command: "Đọc thông báo mới", badge: "Thông báo" },
];

export function buildSmartSuggestions({
  textInput,
  aiSuggestions,
  currentHour,
  screenMode,
  settings,
  weatherData,
  isMusicPlaying,
  isFlashlightOn,
  notifications,
  pendingNotifContext,
  lastIntent,
}: BuildSmartSuggestionsParams): SmartSuggestionItem[] {
  const results: SmartSuggestionItem[] = [];
  const seen = new Set<string>();

  const push = (command: string, badge: string, category: SuggestionCategory) => {
    const clean = command.trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) return;
    seen.add(key);
    results.push({
      id: `${category}-${results.length}-${key.slice(0, 16)}`,
      command: clean,
      badge,
      category,
    });
  };

  // 1. Live autocomplete when user is typing
  const query = textInput.trim().toLowerCase();
  if (query.length >= 2) {
    for (const item of TYPING_CATALOG) {
      if (
        item.command.toLowerCase().includes(query) ||
        item.keywords.some((kw) => kw.includes(query) || query.includes(kw))
      ) {
        push(item.command, `Gợi ý · ${item.badge}`, "typing");
      }
    }
    if (results.length > 0) {
      return results.slice(0, 5);
    }
  }

  // 2. Pending notification context quick actions
  if (pendingNotifContext?.awaitingFullConfirm) {
    push("Đọc hết tin nhắn", "Đang chờ xác nhận", "notification");
  } else if (pendingNotifContext) {
    push(`Trả lời ${pendingNotifContext.sender}: OK lát mình gọi lại nhé`, "Trả lời nhanh", "notification");
  }

  // 3. Dynamic AI follow-up suggestions from Gemini
  for (const s of aiSuggestions) {
    push(s, "AI gợi ý", "ai");
  }

  // 4. Device active toggles (high relevance)
  if (isMusicPlaying) {
    push("Tắt nhạc", "Đang phát nhạc", "device");
  }
  if (isFlashlightOn) {
    push("Tắt đèn pin", "Đèn pin bật", "device");
  }

  // 5. Weather context (1-hour ahead alert or current weather)
  if (weatherData) {
    const ahead = evaluateOneHourAheadWeatherAlert(
      weatherData,
      settings.weatherAlertMode,
      currentHour
    );
    if (ahead.shouldAlert) {
      push("Thời tiết hôm nay thế nào", "Cảnh báo 1h tới", "weather");
    } else {
      push("Thời tiết hôm nay thế nào", `${Math.round(weatherData.current.tempC)}°C`, "weather");
    }
  } else {
    push("Thời tiết hôm nay thế nào", "Thời tiết", "weather");
  }

  // 6. Screen mode context
  if (screenMode === "driving") {
    push("Đọc thông báo mới", "Lái xe an toàn", "notification");
    push("Gọi cho mẹ", "Rảnh tay", "device");
  } else if (screenMode === "background") {
    if (!isMusicPlaying) push("Mở bài hát anh nhớ em của Tuấn Hưng", "YouTube", "device");
    push("Tăng âm lượng trợ lý lên", "Tách âm lượng", "device");
  } else if (screenMode === "lockscreen") {
    push("Đọc thông báo mới", "Màn hình khóa", "notification");
  }

  // 7. Time-of-day contextual suggestions
  if (currentHour >= 5 && currentHour < 11) {
    push("Nhắc tôi 7h sáng uống cà phê", "Buổi sáng", "time");
    if (notifications.length > 0) {
      push("Đọc thông báo mới", "Tin buổi sáng", "notification");
    }
  } else if (currentHour >= 11 && currentHour < 14) {
    if (!isMusicPlaying) push("Mở bài hát anh nhớ em của Tuấn Hưng", "YouTube", "time");
    push("Gợi ý chỗ bán quần áo đẹp", "Shopee", "shopping");
  } else if (currentHour >= 17 && currentHour < 22) {
    push("Gợi ý chỗ bán quần áo đẹp", "Shopee", "shopping");
    push("Mở bài hát anh nhớ em của Tuấn Hưng", "YouTube", "device");
  } else {
    push("Đặt âm lượng trợ lý mức thì thầm", "Ban đêm", "time");
    push("Nhắc tôi 7h sáng mai thức dậy", "Hẹn sáng mai", "time");
  }

  // 8. Fallback useful commands
  if (lastIntent !== "open_youtube") {
    push("Mở bài hát anh nhớ em của Tuấn Hưng", "YouTube", "device");
  }
  push("Gợi ý chỗ bán quần áo đẹp", "Shopee", "shopping");
  if (!isFlashlightOn) {
    push("Bật đèn pin", "Tiện ích", "device");
  }

  return results.slice(0, 6);
}
