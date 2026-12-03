import { AssistantSettings, IncomingNotificationItem } from "../types/assistant";
import { normalizeVietnameseForSpeech } from "../utils/vietnameseNormalizer";

export interface NotificationSampleTemplate {
  id: string;
  label: string;
  appId: string;
  appName: string;
  sender: string;
  rawContent: string;
}

export interface ProcessedNotificationResult {
  notification: IncomingNotificationItem;
  shouldSpeak: boolean;
  skipReason?: string;
  spokenPrompt: string;
  fullText: string;
  awaitingFullConfirm: boolean;
}

class NotificationSource {
  isHourInDeepSleep(settings: AssistantSettings, hour: number): boolean {
    if (!settings.deepSleepEnabled) return false;
    const start = settings.deepSleepStartHour % 24;
    const end = settings.deepSleepEndHour % 24;
    if (start === end) return false;
    if (start < end) {
      return hour >= start && hour < end;
    }
    return hour >= start || hour < end;
  }

  isHourInQuietMode(settings: AssistantSettings, hour: number): boolean {
    if (!settings.quietTimerEnabled) return false;
    const start = settings.quietStartHour % 24;
    const end = settings.quietEndHour % 24;
    if (start === end) return false;
    if (start < end) {
      return hour >= start && hour < end;
    }
    return hour >= start || hour < end;
  }

  getSampleTemplates(): NotificationSampleTemplate[] {
    return [
      {
        id: "tpl-zalo-money",
        label: "Zalo: Tiền & SĐT",
        appId: "zalo",
        appName: "Zalo",
        sender: "Anh Minh",
        rawContent: "Đã chuyển 2.500.000đ, gọi 0901234567 khi nhận được nha 👍",
      },
      {
        id: "tpl-bank-otp",
        label: "Ngân hàng: Biến động & OTP",
        appId: "bank",
        appName: "Ngân hàng / Ví",
        sender: "ACB Alert",
        rawContent: "Biến động -1.250.000đ. Mã OTP là 482910, xem chi tiết tại https://example.com",
      },
      {
        id: "tpl-msg-long",
        label: "Messenger: Tin nhắn dài",
        appId: "messenger",
        appName: "Messenger",
        sender: "Chị Lan",
        rawContent:
          "Hôm nay xưởng giao đủ hàng cho khách ở Bình Tân và Thủ Đức, nhớ kiểm tra lại phiếu xuất kho, hóa đơn VAT và báo lại cho chị trước 5 giờ chiều để kịp chốt sổ cuối ngày nhé.",
      },
    ];
  }

  getInitialNotifications(): IncomingNotificationItem[] {
    return [
      {
        id: "notif-init-1",
        appId: "zalo",
        appName: "Zalo",
        sender: "Khách hàng Ba",
        rawContent: "Gửi mình báo giá máy xén và máy lạng da 1.800.000đ nha",
        normalizedContent: "Zalo từ Khách hàng Ba: Gửi mình báo giá máy xén và máy lạng da 1 triệu 800 nghìn đồng nha",
        timestamp: "09:15",
        hour: 9,
        wasRead: true,
      },
    ];
  }

  processIncomingNotification(params: {
    appId: string;
    appName: string;
    sender: string;
    rawContent: string;
    hour: number;
    settings: AssistantSettings;
  }): ProcessedNotificationResult {
    const { appId, appName, sender, rawContent, hour, settings } = params;
    const nowStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

    const norm = normalizeVietnameseForSpeech(rawContent, settings.smartFilter);
    const bodyText = settings.senderOnlyPrivacy
      ? `Bạn có một thông báo mới từ ${sender} trên ${appName}.`
      : `${appName} từ ${sender}: ${norm.spokenSummary}`;

    const fullSpoken = settings.senderOnlyPrivacy
      ? `Bạn có một thông báo mới từ ${sender} trên ${appName}.`
      : `${appName} từ ${sender}: ${norm.fullSpokenText}`;

    let shouldSpeak = true;
    let skipReason: string | undefined;

    if (!settings.assistantEnabled) {
      shouldSpeak = false;
      skipReason = "Trợ lý đang TẮT";
    } else if (!settings.notificationReaderEnabled) {
      shouldSpeak = false;
      skipReason = "Tính năng đọc thông báo đang tắt";
    } else if (this.isHourInDeepSleep(settings, hour)) {
      shouldSpeak = false;
      skipReason = "Đang trong giờ Ngủ sâu";
    } else if (this.isHourInQuietMode(settings, hour)) {
      shouldSpeak = false;
      skipReason = "Đang trong khung giờ yên tĩnh";
    } else if (!settings.allowedHours[hour]) {
      shouldSpeak = false;
      skipReason = `Khung giờ ${String(hour).padStart(2, "0")}h chưa tích đọc`;
    } else {
      const appCfg = settings.installedApps.find((a) => a.id === appId);
      if (appCfg && !appCfg.enabled) {
        shouldSpeak = false;
        skipReason = `${appName} chưa được tích chọn`;
      }
    }

    const notification: IncomingNotificationItem = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      appId,
      appName,
      sender,
      rawContent,
      normalizedContent: bodyText,
      fullNormalizedContent: fullSpoken,
      isLongMessage: norm.isLongMessage && !settings.senderOnlyPrivacy,
      timestamp: nowStr,
      hour,
      wasRead: shouldSpeak,
      skipReason,
    };

    const awaitingFullConfirm = Boolean(norm.isLongMessage && !settings.senderOnlyPrivacy);
    const spokenPrompt =
      shouldSpeak && settings.askToReply && !awaitingFullConfirm
        ? `${bodyText}. Bạn có muốn trả lời không?`
        : bodyText;

    return {
      notification,
      shouldSpeak,
      skipReason,
      spokenPrompt,
      fullText: fullSpoken,
      awaitingFullConfirm,
    };
  }
}

export const notificationSource = new NotificationSource();
