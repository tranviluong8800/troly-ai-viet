import { AssistantSettings, PermissionState, ReminderItem } from "../types/assistant";
import { audioEngine } from "../utils/audioEngine";

export interface AndroidAssistantNativeBridge {
  syncAssistantEnabled?: (enabled: boolean) => void;
  syncSettingsJson?: (json: string) => void;
  callContact?: (contactOrNumber: string) => boolean;
  setFlashlight?: (enabled: boolean) => boolean;
  controlMedia?: (action: "play" | "pause") => void;
  setReminder?: (time: string, text: string) => boolean;
  setVolumes?: (assistantPercent: number, mediaPercent: number, autoDuck: boolean) => void;
  sendNotificationReply?: (packageOrAppId: string, replyText: string) => boolean;
  requestPermission?: (permKey: string) => void;
  startListening?: () => boolean;
  stopListening?: () => void;
  speak?: (text: string, rate: number, pitch: number, volume: number) => void;
  stopSpeaking?: () => void;
  openExternalUrl?: (url: string) => boolean;
  openInAppBrowser?: (url: string, title?: string) => boolean;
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
}

export interface NativeBridgeEventHandlers {
  onAssistantStateChanged?: (enabled: boolean) => void;
  onWakeCommand?: (text: string) => void;
  onIncomingNotification?: (payload: {
    appId: string;
    appName: string;
    sender: string;
    rawContent: string;
  }) => void;
  onProximityChanged?: (faceDown: boolean) => void;
  onFlashlightChanged?: (enabled: boolean) => void;
  onSpeechInterim?: (text: string) => void;
  onSpeechFinal?: (text: string) => void;
  onSpeechError?: () => void;
  onInAppBrowserClosed?: (url: string) => void;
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

  syncVolumes(assistantVolume: number, mediaVolume: number, autoDuckMusic: boolean): void {
    audioEngine.setAssistantVolume(assistantVolume);
    audioEngine.setMediaVolume(mediaVolume);
    audioEngine.setAutoDuck(autoDuckMusic);
    try {
      getNativeBridge()?.setVolumes?.(assistantVolume, mediaVolume, autoDuckMusic);
    } catch {
      // ignore
    }
  },

  setMusicPlayback(playing: boolean): void {
    if (playing) {
      audioEngine.startBackgroundMusic();
      try {
        getNativeBridge()?.controlMedia?.("play");
      } catch {
        // ignore
      }
    } else {
      audioEngine.stopBackgroundMusic();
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

  callContact(contactName: string): void {
    try {
      getNativeBridge()?.callContact?.(contactName);
    } catch {
      // ignore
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

  openInAppBrowser(url: string, title = "Trình duyệt sản phẩm"): boolean {
    try {
      return Boolean(getNativeBridge()?.openInAppBrowser?.(url, title));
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
      reminderTime?: string;
      reminderText?: string;
      volumeLevel?: number;
      replyText?: string;
    },
    effectiveQuery: string,
    ctx: NativeCommandDispatchContext
  ): void {
    const nowStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

    switch (intent) {
      case "play_music": {
        this.setMusicPlayback(true);
        ctx.setMusicPlaying(true);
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
        this.callContact(contact);
        ctx.setActiveCallContact(contact);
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
          appId: String(data.appId || "zalo"),
          appName: String(data.appName || "Zalo"),
          sender: String(data.sender || "Thông báo"),
          rawContent: String(data.rawContent || ""),
        });
      } else if (eventName === "proximity_changed" && typeof data.faceDown === "boolean") {
        handlers.onProximityChanged?.(data.faceDown);
      } else if (eventName === "flashlight_changed" && typeof data.enabled === "boolean") {
        handlers.onFlashlightChanged?.(data.enabled);
      } else if (eventName === "speech_interim" && typeof data.text === "string") {
        handlers.onSpeechInterim?.(data.text);
      } else if (eventName === "speech_final" && typeof data.text === "string") {
        handlers.onSpeechFinal?.(data.text);
      } else if (eventName === "speech_error") {
        handlers.onSpeechError?.();
      } else if (eventName === "in_app_browser_closed") {
        handlers.onInAppBrowserClosed?.(String(data.url || ""));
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
