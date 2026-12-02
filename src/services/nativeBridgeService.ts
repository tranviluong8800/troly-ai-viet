export interface NativeNotificationPayload {
  packageName: string;
  sender: string;
  content: string;
  postTimeMs: number;
}

interface TroLyNativeInterface {
  setFlashlight?: (enabled: boolean) => boolean;
  getFlashlightState?: () => boolean;
  volumeUp?: () => number;
  volumeDown?: () => number;
  getVolumePercent?: () => number;
  vibrate?: (ms: number) => void;
  openNotificationListenerSettings?: () => void;
  openOverlayPermissionSettings?: () => void;
  getLatestNotificationJson?: () => string | null;
}

function getNativeBridge(): TroLyNativeInterface | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { TroLyNative?: TroLyNativeInterface };
  return w.TroLyNative || null;
}

export const nativeBridgeService = {
  isAvailable(): boolean {
    return Boolean(getNativeBridge());
  },

  setFlashlight(enabled: boolean): boolean {
    const bridge = getNativeBridge();
    if (bridge?.setFlashlight) {
      return Boolean(bridge.setFlashlight(enabled));
    }
    return false;
  },

  getFlashlightState(): boolean {
    const bridge = getNativeBridge();
    return Boolean(bridge?.getFlashlightState?.());
  },

  volumeUp(): number | null {
    const bridge = getNativeBridge();
    return typeof bridge?.volumeUp === "function" ? bridge.volumeUp() : null;
  },

  volumeDown(): number | null {
    const bridge = getNativeBridge();
    return typeof bridge?.volumeDown === "function" ? bridge.volumeDown() : null;
  },

  getVolumePercent(): number | null {
    const bridge = getNativeBridge();
    return typeof bridge?.getVolumePercent === "function"
      ? bridge.getVolumePercent()
      : null;
  },

  vibrate(ms = 45): void {
    const bridge = getNativeBridge();
    if (bridge?.vibrate) {
      bridge.vibrate(ms);
      return;
    }
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(ms);
      } catch {
        // ignore
      }
    }
  },

  openNotificationListenerSettings(): boolean {
    const bridge = getNativeBridge();
    if (bridge?.openNotificationListenerSettings) {
      bridge.openNotificationListenerSettings();
      return true;
    }
    return false;
  },

  openOverlayPermissionSettings(): boolean {
    const bridge = getNativeBridge();
    if (bridge?.openOverlayPermissionSettings) {
      bridge.openOverlayPermissionSettings();
      return true;
    }
    return false;
  },

  getLatestNativeNotification(): NativeNotificationPayload | null {
    const bridge = getNativeBridge();
    if (!bridge?.getLatestNotificationJson) return null;
    try {
      const raw = bridge.getLatestNotificationJson();
      if (!raw) return null;
      const parsed = JSON.parse(raw) as NativeNotificationPayload;
      if (!parsed.content && !parsed.sender) return null;
      return parsed;
    } catch {
      return null;
    }
  },
};
