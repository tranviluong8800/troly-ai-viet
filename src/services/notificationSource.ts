import {
  AssistantSettings,
  IncomingNotificationItem,
} from "../types/assistant";
import { normalizeVietnameseForSpeech } from "../utils/vietnameseNormalizer";

export interface ProcessNotificationParams {
  appId: string;
  appName: string;
  sender: string;
  rawContent: string;
  hour: number;
  settings: AssistantSettings;
}

export interface ProcessedNotificationResult {
  notification: IncomingNotificationItem;
  shouldSpeak: boolean;
  skipReason?: string;
  spokenPrompt: string;
  fullText: string;
  awaitingFullConfirm: boolean;
}

export const notificationSource = {
  getInitialNotifications(): IncomingNotificationItem[] {
    return [
      {
        id: "notif-1",
        appId: "zalo",
        appName: "Zalo",
        sender: "Anh Minh",
        rawContent: "Chiều nay 5h đá bóng sân Tao Đàn nha, nhớ mang 250k tiền sân!",
        normalizedContent:
          "Zalo từ Anh Minh: Chiều nay 5h đá bóng sân Tao Đàn nha, nhớ mang hai trăm năm mươi nghìn đồng tiền sân!",
        timestamp: "10:15",
        hourOfDay: 10,
      },
      {
        id: "notif-2",
        appId: "sms",
        appName: "Tin nhắn SMS",
        sender: "Ngân hàng ACB",
        rawContent: "Ma OTP xac thuc giao dich cua ban la 849201. Khong chia se ma nay.",
        normalizedContent:
          "Tin nhắn SMS từ Ngân hàng ACB: Mã xác thực giao dịch của bạn là tám bốn chín hai không một.",
        timestamp: "09:42",
        hourOfDay: 9,
      },
    ];
  },

  isHourInDeepSleep(settings: AssistantSettings, hour: number): boolean {
    if (!settings.deepSleepEnabled) return false;
    const start = settings.deepSleepStartHour;
    const end = settings.deepSleepEndHour;
    if (start === end) return true;
    if (start < end) {
      return hour >= start && hour < end;
    }
    return hour >= start || hour < end;
  },

  processIncomingNotification(params: ProcessNotificationParams): ProcessedNotificationResult {
    const { appId, appName, sender, rawContent, hour, settings } = params;
    const nowStr = new Date().toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const normalizedResult = normalizeVietnameseForSpeech(rawContent, settings.smartFilter);
    const fullBody = normalizedResult.fullSpokenText || rawContent;
    const shortBody = normalizedResult.spokenText || rawContent;

    const notifItem: IncomingNotificationItem = {
      id: `notif-${Date.now()}`,
      appId,
      appName,
      sender,
      rawContent,
      normalizedContent: `${appName} từ ${sender}: ${shortBody}`,
      fullNormalizedContent: `${appName} từ ${sender}: ${fullBody}`,
      isLongMessage: normalizedResult.isLongMessage,
      timestamp: nowStr,
      hourOfDay: hour,
    };

    if (!settings.assistantEnabled) {
      return {
        notification: { ...notifItem, wasSilencedReason: "Trợ lý đang TẮT" },
        shouldSpeak: false,
        skipReason: "Trợ lý đang TẮT",
        spokenPrompt: "",
        fullText: fullBody,
        awaitingFullConfirm: false,
      };
    }

    if (this.isHourInDeepSleep(settings, hour)) {
      return {
        notification: { ...notifItem, wasSilencedReason: "Đang trong giờ Ngủ sâu" },
        shouldSpeak: false,
        skipReason: "Đang trong giờ Ngủ sâu",
        spokenPrompt: "",
        fullText: fullBody,
        awaitingFullConfirm: false,
      };
    }

    if (!settings.notificationReaderEnabled) {
      return {
        notification: { ...notifItem, wasSilencedReason: "Đã tắt đọc thông báo" },
        shouldSpeak: false,
        skipReason: "Đã tắt đọc thông báo",
        spokenPrompt: "",
        fullText: fullBody,
        awaitingFullConfirm: false,
      };
    }

    const appConfig = settings.installedApps.find((a) => a.id === appId);
    if (appConfig && !appConfig.enabled) {
      return {
        notification: { ...notifItem, wasSilencedReason: `Ứng dụng ${appName} đang tắt` },
        shouldSpeak: false,
        skipReason: `Ứng dụng ${appName} đang tắt`,
        spokenPrompt: "",
        fullText: fullBody,
        awaitingFullConfirm: false,
      };
    }

    if (settings.allowedHours && settings.allowedHours[hour] === false) {
      return {
        notification: { ...notifItem, wasSilencedReason: `Ngoài khung giờ ${hour}h cho phép` },
        shouldSpeak: false,
        skipReason: `Ngoài khung giờ ${hour}h cho phép`,
        spokenPrompt: "",
        fullText: fullBody,
        awaitingFullConfirm: false,
      };
    }

    if (settings.senderOnlyPrivacy) {
      const senderOnlyText = `Bạn có thông báo mới từ ${sender} trên ${appName}.`;
      return {
        notification: { ...notifItem, normalizedContent: senderOnlyText },
        shouldSpeak: true,
        spokenPrompt: senderOnlyText,
        fullText: fullBody,
        awaitingFullConfirm: false,
      };
    }

    const baseSpoken = `${appName} từ ${sender}: ${shortBody}`;
    const spokenPrompt =
      settings.askToReply && !normalizedResult.isLongMessage
        ? `${baseSpoken}. Bạn có muốn trả lời không?`
        : baseSpoken;

    return {
      notification: notifItem,
      shouldSpeak: true,
      spokenPrompt,
      fullText: fullBody,
      awaitingFullConfirm: Boolean(normalizedResult.isLongMessage),
    };
  },
};
