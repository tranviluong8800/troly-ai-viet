const rawBaseUrl =
  typeof import.meta !== "undefined" &&
  import.meta.env &&
  typeof import.meta.env.VITE_API_BASE_URL === "string"
    ? import.meta.env.VITE_API_BASE_URL.trim()
    : "";

const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath;
}

export function isNativeCapacitorOrWebView(): boolean {
  if (typeof window === "undefined") return false;
  const win = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean };
    AndroidAssistant?: unknown;
  };
  if (win.Capacitor?.isNativePlatform?.()) return true;
  if (win.AndroidAssistant) return true;
  const proto = window.location?.protocol || "";
  return proto === "capacitor:" || proto === "file:";
}

/**
 * Returns false when running packaged inside an APK without VITE_API_BASE_URL configured,
 * so services skip pointless localhost /api/* calls and use on-device logic immediately.
 */
export function isBackendAvailable(): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return false;
  }
  if (API_BASE_URL.length > 0) {
    return true;
  }
  return !isNativeCapacitorOrWebView();
}

export async function fetchApiWithTimeout(
  pathOrUrl: string,
  init: RequestInit = {},
  timeoutMs = 10000
): Promise<Response> {
  const controller = new AbortController();
  const timer =
    typeof window !== "undefined"
      ? window.setTimeout(() => controller.abort(), timeoutMs)
      : setTimeout(() => controller.abort(), timeoutMs);

  const targetUrl = /^https?:\/\//i.test(pathOrUrl) ? pathOrUrl : buildApiUrl(pathOrUrl);

  try {
    return await fetch(targetUrl, {
      ...init,
      signal: init.signal ?? controller.signal,
    });
  } finally {
    if (typeof window !== "undefined") {
      window.clearTimeout(timer);
    } else {
      clearTimeout(timer);
    }
  }
}

export async function parseJsonResponse<T>(res: Response): Promise<T | null> {
  if (!res.ok) return null;
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return null;
  }
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
