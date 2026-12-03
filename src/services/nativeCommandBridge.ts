import { AssistantSettings, PermissionState, ReminderItem } from "../types/assistant";
import { audioEngine } from "../utils/audioEngine";

interface IntentDispatchCallbacks {
  assistantVolume: number;
  mediaVolume: number;
  autoDuckMusic: boolean;
  setMusicPlaying: (playing: boolean) => void;
  setFlashlightOn: (on: boolean) => void;
  setActiveCallContact: (contact: string | null) => void;
  addReminder: (reminder: ReminderItem) => void;
  setScreenModeDriving: () => void;
  updateAssistantVolume: (nextVol: number) => void;
  onReplyNotification: (sentMsg: string) => void;
}

interface NativeEventSubscriptions {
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
}

class NativeCommandBridge {
  private getBridge(): Record<string, ((...args: unknown[]) => unknown) | undefined> | null {
    if (typeof window === "undefined") return null;
    const w = window as unknown as {
      TroLyNativeBridge?: Record<string, ((...args: unknown[]) => unknown) | undefined>;
      AndroidBridge?: Record<string, ((...args: unknown[]) => unknown) | undefined>;
    };
    return w.TroLyNativeBridge || w.AndroidBridge || null;
  }

  syncSettings(settings: AssistantSettings): void {
    const bridge = this.getBridge();
    try {
      bridge?.syncSettings?.(JSON.stringify(settings));
    } catch {
      // ignore
    }
  }

  syncVolumes(assistantVolume: number, mediaVolume: number, autoDuckMusic: boolean): void {
    const bridge = this.getBridge();
    try {
      bridge?.syncVolumes?.(assistantVolume, mediaVolume, autoDuckMusic);
    } catch {
      // ignore
    }
  }

  syncAssistantEnabled(enabled: boolean): void {
    const bridge = this.getBridge();
    try {
      bridge?.setAssistantEnabled?.(enabled);
    } catch {
      // ignore
    }
  }

  setMusicPlayback(playing: boolean): void {
    if (playing) {
      audioEngine.startBackgroundMusic(80);
    } else {
      audioEngine.stopBackgroundMusic();
    }
    const bridge = this.getBridge();
    try {
      bridge?.setMusicPlayback?.(playing);
    } catch {
      // ignore
    }
  }

  setFlashlight(enabled: boolean): void {
    const bridge = this.getBridge();
    try {
      bridge?.setFlashlight?.(enabled);
    } catch {
      // ignore
    }
  }

  requestNativePermission(permKey: keyof PermissionState): void {
    const bridge = this.getBridge();
    try {
      bridge?.requestPermission?.(permKey);
    } catch {
      // ignore
    }
  }

  sendNotificationReply(packageName: string, replyText: string): void {
    const bridge = this.getBridge();
    try {
      bridge?.replyNotification?.(packageName, replyText);
    } catch {
      // ignore
    }
  }

  dispatchIntent(
    intent: string,
    intentData: {
      contactName?: string;
      reminderTime?: string;
      reminderText?: string;
      volumeLevel?: number;
      replyText?: string;
    },
    rawQuery: string,
    cb: IntentDispatchCallbacks
  ): void {
    if (intent === "play_music") {
      audioEngine.startBackgroundMusic(cb.mediaVolume);
      cb.setMusicPlaying(true);
      this.getBridge()?.playMusic?.();
      return;
    }

    if (intent === "stop_music") {
      audioEngine.stopBackgroundMusic();
      cb.setMusicPlaying(false);
      this.getBridge()?.stopMusic?.();
      return;
    }

    if (intent === "flashlight_on") {
      cb.setFlashlightOn(true);
      this.setFlashlight(true);
      return;
    }

    if (intent === "flashlight_off") {
      cb.setFlashlightOn(false);
      this.setFlashlight(false);
      return;
    }

    if (intent === "call_contact") {
      const target = (intentData.contactName || rawQuery.replace(/^gọi(\s+cho)?/i, "").trim()) || "Liên hệ";
      cb.setActiveCallContact(target);
      try {
        this.getBridge()?.makeCall?.(target);
      } catch {
        // ignore
      }
      return;
    }

    if (intent === "set_reminder") {
      const nowStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      const timeVal = intentData.reminderTime || "07:00";
      const textVal = intentData.reminderText || rawQuery;
      cb.addReminder({
        id: `rem-${Date.now()}`,
        time: timeVal,
        text: textVal,
        createdAt: nowStr,
        completed: false,
      });
      try {
        this.getBridge()?.setReminder?.(timeVal, textVal);
      } catch {
        // ignore
      }
      return;
    }

    if (intent === "volume_up") {
      const next = Math.min(100, cb.assistantVolume + 15);
      cb.updateAssistantVolume(next);
      return;
    }

    if (intent === "volume_down") {
      const next = Math.max(10, cb.assistantVolume - 15);
      cb.updateAssistantVolume(next);
      return;
    }

    if (intent === "set_volume") {
      const val = typeof intentData.volumeLevel === "number" ? intentData.volumeLevel : cb.assistantVolume;
      const clamped = Math.max(0, Math.min(100, val));
      cb.updateAssistantVolume(clamped);
      return;
    }

    if (intent === "driving_mode") {
      cb.setScreenModeDriving();
      return;
    }

    if (intent === "reply_notification") {
      const reply = (intentData.replyText || rawQuery).trim();
      if (reply) {
        cb.onReplyNotification(reply);
      }
    }
  }

  subscribeNativeEvents(subs: NativeEventSubscriptions): () => void {
    if (typeof window === "undefined") return () => {};

    const onState = (ev: Event) => {
      const detail = (ev as CustomEvent<{ enabled?: boolean }>).detail;
      if (typeof detail?.enabled === "boolean") {
        subs.onAssistantStateChanged?.(detail.enabled);
      }
    };
    const onWake = (ev: Event) => {
      const detail = (ev as CustomEvent<{ text?: string }>).detail;
      subs.onWakeCommand?.(detail?.text || "");
    };
    const onNotif = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{ appId?: string; appName?: string; sender?: string; rawContent?: string }>
      ).detail;
      if (detail?.rawContent) {
        subs.onIncomingNotification?.({
          appId: detail.appId || "zalo",
          appName: detail.appName || "Zalo",
          sender: detail.sender || "Thông báo",
          rawContent: detail.rawContent,
        });
      }
    };
    const onProx = (ev: Event) => {
      const detail = (ev as CustomEvent<{ faceDown?: boolean }>).detail;
      if (typeof detail?.faceDown === "boolean") {
        subs.onProximityChanged?.(detail.faceDown);
      }
    };
    const onFlash = (ev: Event) => {
      const detail = (ev as CustomEvent<{ enabled?: boolean }>).detail;
      if (typeof detail?.enabled === "boolean") {
        subs.onFlashlightChanged?.(detail.enabled);
      }
    };

    window.addEventListener("troly:assistant-state", onState);
    window.addEventListener("troly:wake-command", onWake);
    window.addEventListener("troly:incoming-notification", onNotif);
    window.addEventListener("troly:proximity-changed", onProx);
    window.addEventListener("troly:flashlight-changed", onFlash);

    return () => {
      window.removeEventListener("troly:assistant-state", onState);
      window.removeEventListener("troly:wake-command", onWake);
      window.removeEventListener("troly:incoming-notification", onNotif);
      window.removeEventListener("troly:proximity-changed", onProx);
      window.removeEventListener("troly:flashlight-changed", onFlash);
    };
  }
}

export const nativeCommandBridge = new NativeCommandBridge();
