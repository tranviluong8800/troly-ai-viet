import React, { useEffect, useState } from "react";
import { nativeCommandBridge } from "../services/nativeCommandBridge";

interface AppDefaultIconProps {
  packageName: string;
  appName: string;
  iconDataUrl?: string;
  size?: number;
  className?: string;
}

// Module-level memory cache so native app icons stay fast and never re-fetch repeatedly
const memoryIconCache = new Map<string, string>();

export function cacheAppIconDataUrl(packageName: string, dataUrl?: string): void {
  if (packageName && dataUrl && dataUrl.startsWith("data:image/")) {
    memoryIconCache.set(packageName, dataUrl);
  }
}

export function getCachedAppIconDataUrl(packageName: string): string | undefined {
  return memoryIconCache.get(packageName);
}

const renderSystemFallbackVector = (pkg: string, name: string) => {
  const lowerPkg = pkg.toLowerCase();
  const lowerName = name.toLowerCase();

  // Zalo
  if (lowerPkg.includes("zalo") || lowerName.includes("zalo")) {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="zaloBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0091FF" />
            <stop offset="100%" stopColor="#005BEA" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#zaloBg)" />
        <path
          d="M15 22C15 16.5 22 12 32 12C42 12 49 16.5 49 26C49 35.5 42 40 32 40C29.3 40 26.8 39.6 24.5 38.9L16 44L18.4 35.9C16.2 33.4 15 29.8 15 22Z"
          fill="#FFFFFF"
        />
        <path d="M24 22H33L24 31H33.5M37 22V31M41 25.5A3 3 0 1 0 41 31.5A3 3 0 1 0 41 25.5Z" stroke="#0068FF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    );
  }

  // Messenger
  if (lowerPkg.includes("orca") || lowerName.includes("messenger")) {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="msgBg" x1="10" y1="54" x2="54" y2="10" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0084FF" />
            <stop offset="55%" stopColor="#A033FF" />
            <stop offset="100%" stopColor="#FF5280" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="#FFFFFF" />
        <path
          d="M32 12C20.4 12 11 20.6 11 31.2C11 37.3 14 42.7 18.8 46.2V53L25.5 49.3C27.5 49.9 29.7 50.2 32 50.2C43.6 50.2 53 41.6 53 31C53 20.4 43.6 12 32 12Z"
          fill="url(#msgBg)"
        />
        <path d="M21 35.5L28.5 27.2L34.2 31.5L43 27.2L35.5 35.5L29.8 31.2L21 35.5Z" fill="#FFFFFF" />
      </svg>
    );
  }

  // Facebook
  if (lowerPkg.includes("facebook") || lowerName.includes("facebook")) {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="fbBg" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#18ACFE" />
            <stop offset="100%" stopColor="#0163E0" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#fbBg)" />
        <path
          d="M36 56V37H42.4L43.4 29.5H36V24.8C36 22.6 36.6 21.1 39.8 21.1H43.7V14.4C43 14.3 40.7 14.1 38 14.1C32.3 14.1 28.4 17.6 28.4 23.9V29.5H22V37H28.4V56H36Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  // SMS / Messages
  if (lowerPkg.includes("mms") || lowerPkg.includes("messaging") || lowerName.includes("tin nhắn") || lowerName.includes("sms")) {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="smsBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#smsBg)" />
        <path
          d="M15 20C15 16.7 17.7 14 21 14H43C46.3 14 49 16.7 49 20V37C49 40.3 46.3 43 43 43H26L17 50V43C15.9 42.2 15 40.2 15 37V20Z"
          fill="#FFFFFF"
        />
        <path d="M22 25H42M22 32H36" stroke="#0284C7" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  }

  // Gmail / Email
  if (lowerPkg.includes("gm") || lowerPkg.includes("mail") || lowerName.includes("gmail")) {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#FFFFFF" />
        <path d="M13 22V44C13 46.2 14.8 48 17 48H21V28.5L13 22Z" fill="#4285F4" />
        <path d="M51 22V44C51 46.2 49.2 48 47 48H43V28.5L51 22Z" fill="#34A853" />
        <path d="M13 22L32 36L51 22V19C51 16.8 49.2 15 47 15C45.9 15 44.8 15.4 44 16.1L32 25.2L20 16.1C19.2 15.4 18.1 15 17 15C14.8 15 13 16.8 13 19V22Z" fill="#EA4335" />
        <path d="M43 28.5V48H21V28.5L32 36.8L43 28.5Z" fill="#F1F5F9" />
      </svg>
    );
  }

  // Phone / Dialer
  if (lowerPkg.includes("dialer") || lowerPkg.includes("telecom") || lowerPkg.includes("incallui") || lowerName.includes("điện thoại")) {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="phoneBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22C55E" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#phoneBg)" />
        <path
          d="M21.5 16H26.8L29.2 23.2L25.6 26.8C27.9 31.3 31.7 35.1 36.2 37.4L39.8 33.8L47 36.2V41.5C47 44.5 44.5 47 41.5 47C27.4 47 16 35.6 16 21.5C16 18.5 18.5 16 21.5 16Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  // Shopee
  if (lowerPkg.includes("shopee") || lowerName.includes("shopee")) {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="shpBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF7337" />
            <stop offset="100%" stopColor="#EE4D2D" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#shpBg)" />
        <path d="M24 22C24 17.6 27.6 14 32 14C36.4 14 40 17.6 40 22" stroke="#FFFFFF" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <rect x="16" y="22" width="32" height="27" rx="5" fill="#FFFFFF" />
        <path d="M36 29C34.5 27.8 29.5 27.8 28.5 30.2C27.5 32.8 36 33 35.5 37C35 40.2 29 40.5 27 38.5" stroke="#EE4D2D" strokeWidth="3" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  // Generic Android default app icon fallback (no raw 2-letter text boxes!)
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="androidAppBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#androidAppBg)" />
      <path
        d="M22 25L18.5 19M42 25L45.5 19"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M17 36C17 27.7 23.7 21 32 21C40.3 21 47 27.7 47 36V38H17V36Z"
        fill="#A3E635"
        stroke="#FFFFFF"
        strokeWidth="1.8"
      />
      <circle cx="25.5" cy="31" r="2.2" fill="#0F172A" />
      <circle cx="38.5" cy="31" r="2.2" fill="#0F172A" />
      <rect x="20" y="40" width="24" height="7" rx="3.5" fill="rgba(255,255,255,0.92)" />
    </svg>
  );
};

export const AppDefaultIcon: React.FC<AppDefaultIconProps> = ({
  packageName,
  appName,
  iconDataUrl,
  size = 34,
  className = "",
}) => {
  const [resolvedIcon, setResolvedIcon] = useState<string | undefined>(() => {
    if (iconDataUrl) {
      cacheAppIconDataUrl(packageName, iconDataUrl);
      return iconDataUrl;
    }
    return getCachedAppIconDataUrl(packageName);
  });
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    if (iconDataUrl && iconDataUrl.startsWith("data:image/")) {
      cacheAppIconDataUrl(packageName, iconDataUrl);
      setResolvedIcon(iconDataUrl);
      return;
    }
    const cached = getCachedAppIconDataUrl(packageName);
    if (cached) {
      setResolvedIcon(cached);
      return;
    }
    if (packageName && nativeCommandBridge.isNativeAndroid()) {
      let cancelled = false;
      const timer = window.setTimeout(() => {
        const fetched = nativeCommandBridge.getAppIconDataUrl(packageName);
        if (!cancelled && fetched) {
          cacheAppIconDataUrl(packageName, fetched);
          setResolvedIcon(fetched);
        }
      }, 0);
      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }
  }, [packageName, iconDataUrl]);

  const showNativeImg = Boolean(resolvedIcon && !imgFailed);

  return (
    <span
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-[10px] overflow-hidden flex items-center justify-center bg-white/10 border border-white/25 shadow-[0_3px_10px_rgba(0,0,0,0.3)] ${className}`}
    >
      {showNativeImg ? (
        <img
          src={resolvedIcon}
          alt={appName}
          className="w-full h-full object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        renderSystemFallbackVector(packageName, appName)
      )}
    </span>
  );
};
