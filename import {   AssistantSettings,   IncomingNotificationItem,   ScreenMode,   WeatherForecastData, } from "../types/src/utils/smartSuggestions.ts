import {
  AssistantSettings,
  IncomingNotificationItem,
  ScreenMode,
  WeatherForecastData,
} from "../types/assistant";

export interface SmartSuggestionItem {
  id: string;
  command: string;
  badge: string;
  category: "context" | "ai" | "typing";
}

interface BuildSuggestionsParams {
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

export function buildSmartSuggestions(params: BuildSuggestionsParams): SmartSuggestionItem[] {
  const {
    textInput,
    aiSuggestions,
    currentHour,
    screenMode,
    isMusicPlaying,
    isFlashlightOn,
    pendingNotifContext,
    lastIntent,
  } = params;

  const q = textInput.trim().toLowerCase();
  if (q.length >= 2) {
    if (q.includes("nhạc") || q.includes("bài")) {
      return [
        { id: "t-1", command: "Mở nhạc chill nhẹ nhàng", badge: "Gợi ý", category: "typing" },
        { id: "t-2", command: "Tăng âm lượng trợ lý lên 85%", badge: "Âm lượng", category: "typing" },
        { id: "t-3", command: "Tắt nhạc giúp mình", badge: "Điều khiển", category: "typing" },
      ];
    }
    if (q.includes("mưa") || q.includes("thời tiết") || q.includes("nắng")) {
      return [
        { id: "t-4", command: "Hôm nay có mưa không?", badge: "Thời tiết", category: "typing" },
        { id: "t-5", command: "Dự báo thời tiết hôm nay", badge: "GPS", category: "typing" },
      ];
    }
  }

  if (pendingNotifContext?.awaitingFullConfirm) {
    return [
      { id: "p-1", command: "Nghe hết tin nhắn đi", badge: "Đọc tiếp", category: "context" },
      { id: "p-2", command: "Dạ ok rồi, cảm ơn nhé", badge: "Trả lời", category: "context" },
    ];
  }

  if (aiSuggestions.length > 0) {
    return aiSuggestions.slice(0, 3).map((cmd, idx) => ({
      id: `ai-${idx}-${cmd.slice(0, 12)}`,
      command: cmd,
      badge: "AI gợi ý",
      category: "ai",
    }));
  }

  const items: SmartSuggestionItem[] = [];

  if (isMusicPlaying || lastIntent === "play_music") {
    items.push({ id: "s-vol-up", command: "Nói to hơn chút nhé", badge: "Âm lượng", category: "context" });
    items.push({ id: "s-stop-m", command: "Tắt nhạc giúp mình", badge: "Nhạc nền", category: "context" });
  } else {
    items.push({ id: "s-play-m", command: "Mở nhạc thư giãn", badge: "Giải trí", category: "context" });
  }

  if (isFlashlightOn) {
    items.push({ id: "s-fl-off", command: "Tắt đèn pin đi", badge: "Đèn pin", category: "context" });
  } else if (currentHour >= 18 || currentHour < 6) {
    items.push({ id: "s-fl-on", command: "Bật đèn pin giúp mình", badge: "Buổi tối", category: "context" });
  }

  items.push({ id: "s-weather", command: "Hôm nay thời tiết thế nào?", badge: "Thời tiết", category: "context" });

  if (screenMode === "driving") {
    items.unshift({ id: "s-notif", command: "Đọc thông báo mới nhất", badge: "Rảnh tay", category: "context" });
  } else {
    items.push({ id: "s-rem", command: "Nhắc tôi 7h sáng uống nước", badge: "Nhắc nhở", category: "context" });
  }

  return items.slice(0, 3);
}
