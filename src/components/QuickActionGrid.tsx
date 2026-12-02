import React from "react";
import {
  Music,
  VolumeX,
  Flashlight,
  Volume2,
  Volume1,
  BellRing,
  ShoppingBag,
  Car,
} from "lucide-react";

interface QuickActionGridProps {
  isMusicPlaying: boolean;
  isFlashlightOn: boolean;
  drivingMode: boolean;
  onToggleMusic: () => void;
  onToggleFlashlight: () => void;
  onVolumeUp: () => void;
  onVolumeDown: () => void;
  onReadLatestNotification: () => void;
  onOpenProductSearch: () => void;
  onToggleDrivingMode: () => void;
}

export const QuickActionGrid: React.FC<QuickActionGridProps> = ({
  isMusicPlaying,
  isFlashlightOn,
  drivingMode,
  onToggleMusic,
  onToggleFlashlight,
  onVolumeUp,
  onVolumeDown,
  onReadLatestNotification,
  onOpenProductSearch,
  onToggleDrivingMode,
}) => {
  const actions = [
    {
      id: "music",
      label: isMusicPlaying ? "Tắt nhạc" : "Phát nhạc",
      icon: isMusicPlaying ? VolumeX : Music,
      active: isMusicPlaying,
      onClick: onToggleMusic,
    },
    {
      id: "flashlight",
      label: isFlashlightOn ? "Tắt đèn" : "Đèn pin",
      icon: Flashlight,
      active: isFlashlightOn,
      onClick: onToggleFlashlight,
    },
    {
      id: "vol-up",
      label: "Tăng âm",
      icon: Volume2,
      active: false,
      onClick: onVolumeUp,
    },
    {
      id: "vol-down",
      label: "Giảm âm",
      icon: Volume1,
      active: false,
      onClick: onVolumeDown,
    },
    {
      id: "notif",
      label: "Đọc tin",
      icon: BellRing,
      active: false,
      onClick: onReadLatestNotification,
    },
    {
      id: "shop",
      label: "Tìm đồ",
      icon: ShoppingBag,
      active: false,
      onClick: onOpenProductSearch,
    },
    {
      id: "drive",
      label: drivingMode ? "Tắt lái xe" : "Lái xe",
      icon: Car,
      active: drivingMode,
      onClick: onToggleDrivingMode,
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-2">
      {actions.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            className={`flex flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2.5 text-center transition active:scale-95 ${
              item.active
                ? "border-cyan-300/60 bg-cyan-500/25 text-cyan-100 shadow-md"
                : "border-white/12 bg-white/8 text-white/85 hover:border-white/25 hover:bg-white/12"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate text-[11px] font-medium">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};
