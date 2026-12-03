import {
  AssistantSettings,
  ContactDisambiguationRequest,
  ContactMatch,
  InstalledAppConfig,
  PermissionState,
  ReminderItem,
} from "../types/assistant";
import { audioEngine } from "../utils/audioEngine";

export interface AndroidAssistantNativeBridge {
  syncAssistantEnabled?: (enabled: boolean) => void;
  syncSettingsJson?: (json: string) => void;
  callContact?: (contactOrNumber: string) => boolean;
  callDirectNumber?: (phoneNumber: string, displayName?: string) => boolean;
  sendSms?: (recipientOrNumber: string, body: string) => boolean;
  sendSmsDirect?: (phoneNumber: string, body: string, displayName?: string) => boolean;
  searchContactsJson?: (query: string) => string;
  setFlashlight?: (enabled: boolean) => boolean;
  controlMedia?: (action: "play" | "pause") => void;
  setReminder?: (time: string, text: string) => boolean;
  setVolumes?: (assistantPercent: number, mediaPercent: number, autoDuck: boolean) => void;
  sendNotificationReply?: (packageOrAppId: string, replyText: string) => boolean;
  requestPermission?: (permKey: string) => void;
  getPermissionStatusJson?: () => string;
  getInstalledAppsJson?: () => string;
  requestInstalledAppsAsync?: () => void;
  getAppIcon?: (packageName: string) => string;
  startListening?: () => boolean;
  stopListening?: () => void;
  speak?: (text: string, rate: number, pitch: number, volume: number) => boolean | void;
  stopSpeaking?: () => void;
  openYouTube?: (query: string) => boolean;
  openShoppingLink?: (url: string, preferShopee: boolean) => boolean;
  openExternalUrl?: (url: string) => boolean;
  openInAppBrowser?: (url: string, title?: string) => boolean;
  showFloatingBubble?: (animated: boolean, label?: string) => void;
  hideFloatingBubble?: () => void;
}

export interface NativeCommandDispatchContext {
  assistantVolume: number;
  mediaVolume: number;
  autoDuckMusic: boolean;
  setMusicPlaying: (playing: boolean) => void;
  setFlashlightOn: (on: boolean) => void;
  setActiveCallContact: (contact: string | null) => void;
  addReminder: (reminder: ReminderItem) => void;
  setScreenModeDriving: () => void;
  updateAssistantVolume: (nextVol: number) => void;
  onReplyNotification?: (replyText: string) => void;
  onYouTubeOpened?: (songQuery: string, url: string, launchedNative: boolean) => void;
  onSmsPrepared?: (recipient: string, body: string) => void;
}

export interface NativeBridgeEventHandlers {
  onAssistantStateChanged?: (enabled: boolean) => void;
  onWakeCommand?: (text: string) => void;
  onIncomingNotification?: (payload: {
    appId: string;
    appName: string;
    sender: string;
    rawContent: string;
    alreadySpokenByNative?: boolean;
  }) => void;
  onProximityChanged?: (faceDown: boolean) => void;
  onFlashlightChanged?: (enabled: boolean) => void;
  onSpeechInterim?: (text: string) => void;
  onSpeechFinal?: (text: string) => void;
  onSpeechLevel?: (level: number) => void;
  onSpeechError?: (message?: string) => void;
  onTtsEnded?: () => void;
  onInstalledAppsLoaded?: (apps: InstalledAppConfig[]) => void;
  onPermissionsUpdated?: (permissions: Partial<PermissionState>) => void;
  onInAppBrowserClosed?: (url: string) => void;
  onContactDisambiguation?: (request: ContactDisambiguationRequest) => void;
  onContactNotFound?: (payload: { action: "call" | "sms"; query: string }) => void;
  onContactPermissionNeeded?: (payload: { action: "call" | "sms"; query: string }) => void;
  onContactActionExecuted?: (payload: { action: "call" | "sms"; name: string; number: string; body?: string }) => void;
}

function getNativeBridge(): AndroidAssistantNativeBridge | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    AndroidAssistant?: AndroidAssistantNativeBridge;
  };
  return win.AndroidAssistant || null;
}

export const nativeCommandBridge = {
  isNativeAndroid(): boolean {
    return Boolean(getNativeBridge());
  },

  syncAssistantEnabled(enabled: boolean): void {
    const bridge = getNativeBridge();
    try {
      bridge?.syncAssistantEnabled?.(enabled);
    } catch {
      // ignore in browser preview
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("trolyai:assistant-state", { detail: { enabled } })
      );
    }
  },

  syncSettings(settings: AssistantSettings): void {
    const bridge = getNativeBridge();
    if (!bridge?.syncSettingsJson) return;
    try {
      bridge.syncSettingsJson(
        JSON.stringify({
          assistantName: settings.assistantName,
          customWakePhrase: settings.customWakePhrase,
          assistantEnabled: settings.assistantEnabled,
          wakeWordEnabled: settings.wakeWordEnabled,
          lockScreenActivation: settings.lockScreenActivation,
          backgroundListening: settings.backgroundListening,
          batterySaverFaceDown: settings.batterySaverFaceDown,
          deepSleepEnabled: settings.deepSleepEnabled,
          deepSleepStartHour: settings.deepSleepStartHour,
          deepSleepEndHour: settings.deepSleepEndHour,
          notificationReaderEnabled: settings.notificationReaderEnabled,
          senderOnlyPrivacy: settings.senderOnlyPrivacy,
          askToReply: settings.askToReply,
          quietTimerEnabled: settings.quietTimerEnabled,
          quietStartHour: settings.quietStartHour,
          quietEndHour: settings.quietEndHour,
          weatherAlertEnabled: settings.weatherAlertEnabled,
          weatherAlertMode: settings.weatherAlertMode,
          allowedHours: settings.allowedHours,
          installedApps: settings.installedApps.map((a) => ({
            id: a.id,
            packageName: a.packageName,
            enabled: a.enabled,
          })),
          assistantVolume: settings.assistantVolume,
          mediaVolume: settings.mediaVolume,
          autoDuckMusic: settings.autoDuckMusic,
          voiceGender: settings.voiceGender,
          voiceRegion: settings.voiceRegion,
          speechRate: settings.speechRate,
          smartFilter: settings.smartFilter,
          floatingWidgetEnabled: settings.floatingWidgetEnabled,
        })
      );
    } catch {
      // ignore serialization/bridge error
    }
  },

  getInstalledApps(): InstalledAppConfig[] {
    const bridge = getNativeBridge();
    if (!bridge?.getInstalledAppsJson) return [];
    try {
      const jsonStr = bridge.getInstalledAppsJson();
      const parsed = JSON.parse(jsonStr);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  requestInstalledAppsAsync(): void {
    try {
      getNativeBridge()?.requestInstalledAppsAsync?.();
    } catch {
      // ignore
    }
  },

  getAppIconDataUrl(packageName: string): string | undefined {
    try {
      const data = getNativeBridge()?.getAppIcon?.(packageName);
      return data && data.startsWith("data:image/") ? data : undefined;
    } catch {
      return undefined;
    }
  },

  getPermissionStatus(): Partial<PermissionState> | null {
    const bridge = getNativeBridge();
    if (!bridge?.getPermissionStatusJson) return null;
    try {
      const jsonStr = bridge.getPermissionStatusJson();
      return JSON.parse(jsonStr) as Partial<PermissionState>;
    } catch {
      return null;
    }
  },

  syncVolumes(assistantVolume: number, mediaVolume: number, autoDuckMusic: boolean): void {
    try {
      audioEngine.setAssistantVolume(assistantVolume);
      audioEngine.setMediaVolume(mediaVolume);
      audioEngine.setAutoDuck(autoDuckMusic);
    } catch {
      // ignore
    }
    try {
      getNativeBridge()?.setVolumes?.(assistantVolume, mediaVolume, autoDuckMusic);
    } catch {
      // ignore
    }
  },

  setMusicPlayback(playing: boolean): void {
    if (playing) {
      try {
        audioEngine.startBackgroundMusic();
      } catch {
        // ignore
      }
      try {
        getNativeBridge()?.controlMedia?.("play");
      } catch {
        // ignore
      }
    } else {
      try {
        audioEngine.stopBackgroundMusic();
      } catch {
        // ignore
      }
      try {
        getNativeBridge()?.controlMedia?.("pause");
      } catch {
        // ignore
      }
    }
  },

  setFlashlight(enabled: boolean): void {
    try {
      getNativeBridge()?.setFlashlight?.(enabled);
    } catch {
      // ignore
    }
  },

  callContact(contactName: string): boolean {
    try {
      return Boolean(getNativeBridge()?.callContact?.(contactName));
    } catch {
      return false;
    }
  },

  callDirectNumber(phoneNumber: string, displayName?: string): boolean {
    try {
      return Boolean(getNativeBridge()?.callDirectNumber?.(phoneNumber, displayName || phoneNumber));
    } catch {
      return false;
    }
  },

  sendSms(recipientOrName: string, body: string): boolean {
    try {
      return Boolean(getNativeBridge()?.sendSms?.(recipientOrName, body));
    } catch {
      return false;
    }
  },

  sendSmsDirect(phoneNumber: string, body: string, displayName?: string): boolean {
    try {
      return Boolean(
        getNativeBridge()?.sendSmsDirect?.(phoneNumber, body, displayName || phoneNumber)
      );
    } catch {
      return false;
    }
  },

  searchContacts(query: string): ContactMatch[] {
    try {
      const jsonStr = getNativeBridge()?.searchContactsJson?.(query);
      if (!jsonStr) return [];
      const parsed = JSON.parse(jsonStr);
      return Array.isArray(parsed) ? (parsed as ContactMatch[]) : [];
    } catch {
      return [];
    }
  },

  showFloatingBubble(animated = true, label?: string): void {
    try {
      getNativeBridge()?.showFloatingBubble?.(animated, label);
    } catch {
      // ignore
    }
  },

  hideFloatingBubble(): void {
    try {
      getNativeBridge()?.hideFloatingBubble?.();
    } catch {
      // ignore
    }
  },

  openInAppBrowser(url: string, title?: string): boolean {
    try {
      return Boolean(getNativeBridge()?.openInAppBrowser?.(url, title || ""));
    } catch {
      return false;
    }
  },

  scheduleReminder(time: string, text: string): void {
    try {
      getNativeBridge()?.setReminder?.(time, text);
    } catch {
      // ignore
    }
  },

  sendNotificationReply(packageOrAppId: string, replyText: string): boolean {
    try {
      return Boolean(getNativeBridge()?.sendNotificationReply?.(packageOrAppId, replyText));
    } catch {
      return false;
    }
  },

  requestNativePermission(permKey: keyof PermissionState): void {
    try {
      getNativeBridge()?.requestPermission?.(permKey);
    } catch {
      // ignore
    }
  },

  openYouTube(query: string): boolean {
    try {
      return Boolean(getNativeBridge()?.openYouTube?.(query));
    } catch {
      return false;
    }
  },

  openShoppingLink(url: string, preferShopee = false): boolean {
    try {
      const bridge = getNativeBridge();
      if (bridge?.openShoppingLink) {
        return Boolean(bridge.openShoppingLink(url, preferShopee));
      }
      if (bridge?.openExternalUrl) {
        return Boolean(bridge.openExternalUrl(url));
      }
      return false;
    } catch {
      return false;
    }
  },

  openExternalUrl(url: string): boolean {
    try {
      return Boolean(getNativeBridge()?.openExternalUrl?.(url));
    } catch {
      return false;
    }
  },

  dispatchIntent(
    intent: string,
    intentData: {
      contactName?: string;
      smsBody?: string;
      reminderTime?: string;
      reminderText?: string;
      volumeLevel?: number;
      songQuery?: string;
      replyText?: string;
    },
    effectiveQuery: string,
    ctx: NativeCommandDispatchContext
  ): void {
    const nowStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

    switch (intent) {
      case "open_youtube": {
        const cleanQuery = (intentData.songQuery ?? "").trim();
        const ytUrl = cleanQuery
          ? `https://www.youtube.com/results?search_query=${encodeURIComponent(cleanQuery)}`
          : "https://www.youtube.com";
        const launched = this.openYouTube(cleanQuery);
        ctx.onYouTubeOpened?.(cleanQuery, ytUrl, launched);
        break;
      }
      case "play_music": {
        const songQuery = (intentData.songQuery ?? "").trim();
        if (
          songQuery &&
          !["mở nhạc", "phát nhạc", "nghe nhạc", "bật nhạc"].includes(songQuery.toLowerCase())
        ) {
          const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(songQuery)}`;
          const launched = this.openYouTube(songQuery);
          ctx.onYouTubeOpened?.(songQuery, ytUrl, launched);
        } else {
          this.setMusicPlayback(true);
          ctx.setMusicPlaying(true);
        }
        break;
      }
      case "stop_music": {
        this.setMusicPlayback(false);
        ctx.setMusicPlaying(false);
        break;
      }
      case "flashlight_on": {
        this.setFlashlight(true);
        ctx.setFlashlightOn(true);
        break;
      }
      case "flashlight_off": {
        this.setFlashlight(false);
        ctx.setFlashlightOn(false);
        break;
      }
      case "call_contact": {
        const contact = intentData.contactName || "Mẹ";
        const started = this.callContact(contact);
        if (started || !this.isNativeAndroid()) {
          ctx.setActiveCallContact(contact);
        }
        break;
      }
      case "send_sms": {
        const recipient = intentData.contactName || "";
        const body = intentData.smsBody || "";
        this.sendSms(recipient, body);
        ctx.onSmsPrepared?.(recipient, body);
        break;
      }
      case "set_reminder": {
        const time = intentData.reminderTime || "07:00";
        const text = intentData.reminderText || effectiveQuery;
        this.scheduleReminder(time, text);
        ctx.addReminder({
          id: `rem-${Date.now()}`,
          time,
          text,
          createdAt: nowStr,
          completed: false,
        });
        break;
      }
      case "volume_up": {
        const nextVol = Math.min(100, ctx.assistantVolume + 20);
        ctx.updateAssistantVolume(nextVol);
        this.syncVolumes(nextVol, ctx.mediaVolume, ctx.autoDuckMusic);
        break;
      }
      case "volume_down": {
        const nextVol = Math.max(10, ctx.assistantVolume - 20);
        ctx.updateAssistantVolume(nextVol);
        this.syncVolumes(nextVol, ctx.mediaVolume, ctx.autoDuckMusic);
        break;
      }
      case "set_volume": {
        if (typeof intentData.volumeLevel === "number") {
          const lvl = Math.max(0, Math.min(100, intentData.volumeLevel));
          ctx.updateAssistantVolume(lvl);
          this.syncVolumes(lvl, ctx.mediaVolume, ctx.autoDuckMusic);
        }
        break;
      }
      case "driving_mode": {
        ctx.setScreenModeDriving();
        break;
      }
      case "reply_notification": {
        const sentMsg = intentData.replyText || effectiveQuery;
        ctx.onReplyNotification?.(sentMsg);
        break;
      }
      default:
        break;
    }
  },

  subscribeNativeEvents(handlers: NativeBridgeEventHandlers): () => void {
    if (typeof window === "undefined") return () => {};
    const win = window as unknown as {
      __onNativeAssistantEvent?: (eventName: string, payloadJson?: string) => void;
    };

    const listener = (eventName: string, payloadJson?: string) => {
      let data: Record<string, unknown> = {};
      if (payloadJson) {
        try {
          data = JSON.parse(payloadJson) as Record<string, unknown>;
        } catch {
          data = { text: payloadJson };
        }
      }

      if (eventName === "assistant_state_changed" && typeof data.enabled === "boolean") {
        handlers.onAssistantStateChanged?.(data.enabled);
      } else if (eventName === "wake_command" && typeof data.text === "string") {
        handlers.onWakeCommand?.(data.text);
      } else if (eventName === "notification_received") {
        handlers.onIncomingNotification?.({
          appId: String(data.appId || "com.zing.zalo"),
          appName: String(data.appName || "Zalo"),
          sender: String(data.sender || "Thông báo"),
          rawContent: String(data.rawContent || ""),
          alreadySpokenByNative: Boolean(data.alreadySpokenByNative ?? true),
        });
      } else if (eventName === "proximity_changed" && typeof data.faceDown === "boolean") {
        handlers.onProximityChanged?.(data.faceDown);
      } else if (eventName === "flashlight_changed" && typeof data.enabled === "boolean") {
        handlers.onFlashlightChanged?.(data.enabled);
      } else if (eventName === "speech_interim" && typeof data.text === "string") {
        handlers.onSpeechInterim?.(data.text);
      } else if (eventName === "speech_final" && typeof data.text === "string") {
        handlers.onSpeechFinal?.(data.text);
      } else if (eventName === "speech_level" && typeof data.level === "number") {
        handlers.onSpeechLevel?.(data.level);
      } else if (eventName === "speech_error") {
        handlers.onSpeechError?.(typeof data.message === "string" ? data.message : undefined);
      } else if (eventName === "tts_ended") {
        handlers.onTtsEnded?.();
      } else if (eventName === "installed_apps_loaded" && Array.isArray(data.apps)) {
        handlers.onInstalledAppsLoaded?.(data.apps as InstalledAppConfig[]);
      } else if (eventName === "permissions_updated") {
        handlers.onPermissionsUpdated?.(data as Partial<PermissionState>);
      } else if (eventName === "in_app_browser_closed") {
        handlers.onInAppBrowserClosed?.(String(data.url || ""));
      } else if (eventName === "contact_disambiguation" && Array.isArray(data.matches)) {
        handlers.onContactDisambiguation?.({
          action: data.action === "sms" ? "sms" : "call",
          query: String(data.query || ""),
          smsBody: typeof data.smsBody === "string" ? data.smsBody : undefined,
          matches: data.matches as ContactMatch[],
        });
      } else if (eventName === "contact_not_found") {
        handlers.onContactNotFound?.({
          action: data.action === "sms" ? "sms" : "call",
          query: String(data.query || ""),
        });
      } else if (eventName === "contact_permission_needed") {
        handlers.onContactPermissionNeeded?.({
          action: data.action === "sms" ? "sms" : "call",
          query: String(data.query || ""),
        });
      } else if (eventName === "contact_action_executed") {
        handlers.onContactActionExecuted?.({
          action: data.action === "sms" ? "sms" : "call",
          name: String(data.name || ""),
          number: String(data.number || ""),
          body: typeof data.body === "string" ? data.body : undefined,
        });
      }
    };

    win.__onNativeAssistantEvent = listener;
    return () => {
      if (win.__onNativeAssistantEvent === listener) {
        delete win.__onNativeAssistantEvent;
      }
    };
  },
};
