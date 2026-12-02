import React from "react";
import { Smartphone, Lock, Car, Layers } from "lucide-react";
import { ScreenMode } from "../types/assistant";

interface ScreenModeSwitcherProps {
  activeMode: ScreenMode;
  onChangeMode: (mode: ScreenMode) => void;
}

const MODE_OPTIONS: Array<{
  id: ScreenMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "home", label: "Trang chủ", icon: Smartphone },
  { id: "lockscreen", label: "Màn hình khóa", icon: Lock },
  { id: "driving", label: "Lái xe", icon: Car },
  { id: "background", label: "Chạy nền", icon: Layers },
];

export const ScreenModeSwitcher: React.FC<ScreenModeSwitcherProps> = ({
  activeMode,
  onChangeMode,
}) => {
  return (
    <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-white/15 bg-white/5 p-1 backdrop-blur-md">
      {MODE_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const selected = activeMode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChangeMode(opt.id)}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-medium transition ${
              selected
                ? "bg-cyan-400/25 text-cyan-100 ring-1 ring-cyan-300/50 shadow-sm"
                : "text-white/70 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
