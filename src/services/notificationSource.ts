import { AssistantSettings, IncomingNotificationItem } from "../types/assistant";
import { INITIAL_NOTIFICATIONS, SAMPLE_NOTIFICATIONS } from "../data/defaultData";
import { normalizeVietnameseForSpeech } from "../utils/vietnameseNormalizer";

export interface ProcessedNotificationEvent {
  notification: IncomingNotificationItem;
  shouldSpeak: boolean;
  skipReason?: string;
  spokenPrompt: string;
  fullText: string;
  awaitingFullConfirm: boolean;
}

/**
 * Notification data source & rule evaluator.
 * In web preview, exposes simulated incoming notification templates and evaluates
 * Android-equivalent filtering rules (Deep Sleep, App checkboxes, 24h grid, Quiet Hours, Privacy, Smart Filter).
 * On native Android, connect this directly to SmartNotificationListenerService events & RemoteInput replies.
 */
export const notificationSource = {
  getInitialNotifications(): IncomingNotificationItem[] {
    return INITIAL_NOTIFICATIONS;
  },

  getSampleTemplates() {
    return SAMPLE_NOTIFICATIONS;
  },

  isHourInDeepSleep(settings: AssistantSettings, hour: number): boolean {
    if (!settings.deepSleepEnabled) return false;
    const start = settings.deepSleepStartHour;
    const end = settings.deepSleepEndHour;
    if (start === end) return false;
    return start < end ? hour >= start && hour < end : hour >= start || hour < end;
  },

  processIncomingNotification(params: {
    appId: string;
    appName: string;
    sender: string;
    rawContent: string;
    hour: number;
    settings: AssistantSettings;
  }): ProcessedNotificationEvent {
    const { appId, appName, sender, rawContent, hour, settings } = params;
    const appConfig = settings.installedApps.find((a) => a.id === appId);
    const isHourAllowed = settings.allowedHours[hour];
    const isQuietTime =
      settings.quietTimerEnabled &&
      (settings.quietStartHour <= settings.quietEndHour
        ? hour >= settings.quietStartHour && hour <= settings.quietEndHour
        : hour >= settings.quietStartHour || hour <= settings.quietEndHour);

    let skipReason: string | undefined;
    if (!settings.assistantEnabled) {
      skipReason = "Trợ lý đang TẮT trong Cài đặt nhanh";
    } else if (this.isHourInDeepSleep(settings, hour)) {
      skipReason = `Đang trong giờ Ngủ sâu (${String(settings.deepSleepStartHour).padStart(2, "0")}h–${String(settings.deepSleepEndHour).padStart(2, "0")}h)`;
    } else if (!settings.notificationReaderEnabled) {
      skipReason = "Đọc thông báo đang tắt";
    } else if (!appConfig?.enabled) {
      skipReason = `${appName} chưa được tích chọn`;
    } else if (!isHourAllowed) {
      skipReason = `Khung ${String(hour).padStart(2, "0")}h chưa được tích`;
    } else if (isQuietTime) {
      skipReason = "Đang trong giờ im lặng";
    }

    const filterRes = normalizeVietnameseForSpeech(rawContent, settings.smartFilter, sender);
    const privacySpoken = `Bạn có tin nhắn mới từ ${appName} của ${sender}`;
    const finalSpeech = settings.senderOnlyPrivacy
      ? privacySpoken
      : filterRes.isLongMessage
        ? filterRes.spokenText
        : `Thông báo từ ${appName} của ${sender}: ${filterRes.spokenText}`;

    const notification: IncomingNotificationItem = {
      id: `notif-${Date.now()}`,
      appId,
      appName,
      sender,
      rawContent,
      normalizedContent: finalSpeech,
      timestamp: `${String(hour).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`,
      hour,
      wasRead: !skipReason,
      skipReason,
      isLongMessage: filterRes.isLongMessage && !settings.senderOnlyPrivacy,
      fullNormalizedContent: filterRes.fullSpokenText,
    };

    const spokenPrompt =
      settings.askToReply && !filterRes.isLongMessage
        ? `${finalSpeech}. Bạn có muốn trả lời không?`
        : finalSpeech;

    return {
      notification,
      shouldSpeak: !skipReason,
      skipReason,
      spokenPrompt,
      fullText: filterRes.fullSpokenText,
      awaitingFullConfirm: filterRes.isLongMessage && !settings.senderOnlyPrivacy,
    };
  },
};
