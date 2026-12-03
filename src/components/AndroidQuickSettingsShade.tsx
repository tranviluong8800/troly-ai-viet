import React, { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BatteryCharging,
  Bluetooth,
  Check,
  ChevronDown,
  ChevronUp,
  Flashlight,
  MapPin,
  Pencil,
  Plane,
  Plus,
  SlidersHorizontal,
  Wifi,
  X,
} from "lucide-react";
import { GlassMic3DIcon } from "./GlassIcons3D";

interface AndroidQuickSettingsShadeProps {
  assistantName: string;
  assistantEnabled: boolean;
  isOpen: boolean;
  isFlashlightOn: boolean;
  glass3DEffects: boolean;
  isLightTheme?: boolean;
  onToggleShade: () => void;
  onCloseShade: () => void;
  onToggleAssistant: () => void;
  onOpenAppFromTile: () => void;
  onToggleFlashlight: () => void;
}

type SystemTileId = "wifi" | "bluetooth" | "flashlight" | "location" | "airplane" | "assistant";

interface SystemTileMeta {
  id: SystemTileId;
  label: string;
}

const ALL_TILES: SystemTileMeta[] = [
  { id: "wifi", label: "Wi-Fi" },
  { id: "bluetooth", label: "Bluetooth" },
  { id: "assistant", label: "Trợ lý AI" },
  { id: "flashlight", label: "Đèn pin" },
  { id: "location", label: "Vị trí" },
  { id: "airplane", label: "Chế độ máy bay" },
];

export const AndroidQuickSettingsShade: React.FC<AndroidQuickSettingsShadeProps> = ({
  assistantName,
  assistantEnabled,
  isOpen,
  isFlashlightOn,
  glass3DEffects,
  isLightTheme = false,
  onToggleShade,
  onCloseShade,
  onToggleAssistant,
  onOpenAppFromTile,
  onToggleFlashlight,
}) => {
  const [activeTileIds, setActiveTileIds] = useState<SystemTileId[]>([
    "wifi",
    "bluetooth",
    "assistant",
    "flashlight",
    "location",
    "airplane",
  ]);
  const [isEditingTiles, setIsEditingTiles] = useState(false);

  const [wifiOn, setWifiOn] = useState(true);
  const [bluetoothOn, setBluetoothOn] = useState(true);
  const [locationOn, setLocationOn] = useState(true);
  const [airplaneOn, setAirplaneOn] = useState(false);

  const longPressTimerRef = useRef<number | null>(null);
  const didLongPressRef = useRef(false);

  const nowStr = new Date().toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const handleAssistantPointerDown = () => {
    if (isEditingTiles) return;
    didLongPressRef.current = false;
    longPressTimerRef.current = window.setTimeout(() => {
      didLongPressRef.current = true;
      onOpenAppFromTile();
    }, 520);
  };

  const handleAssistantPointerEnd = () => {
    if (longPressTimerRef.current !== null) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleAssistantClick = () => {
    if (isEditingTiles) return;
    if (didLongPressRef.current) {
      didLongPressRef.current = false;
      return;
    }
    onToggleAssistant();
  };

  const addTile = (id: SystemTileId) => {
    setActiveTileIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const removeTile = (id: SystemTileId) => {
    setActiveTileIds((prev) => prev.filter((item) => item !== id));
  };

  const availableTiles = ALL_TILES.filter((t) => !activeTileIds.includes(t.id));

  const renderTileCard = (id: SystemTileId) => {
    if (id === "assistant") {
      return (
        <div key="assistant" className="relative">
          <button
            type="button"
            onPointerDown={handleAssistantPointerDown}
            onPointerUp={handleAssistantPointerEnd}
            onPointerLeave={handleAssistantPointerEnd}
            onPointerCancel={handleAssistantPointerEnd}
            onContextMenu={(e) => {
              e.preventDefault();
              if (!isEditingTiles) onOpenAppFromTile();
            }}
            onClick={handleAssistantClick}
            aria-pressed={assistantEnabled}
            aria-label={`Ô Cài đặt nhanh Trợ lý AI (${assistantEnabled ? "Đang BẬT" : "Đang TẮT"})`}
            className={`w-full min-h-[76px] p-3 rounded-2xl border flex items-center gap-3 text-left transition-all duration-200 cursor-pointer select-none ${
              assistantEnabled
                ? "bg-gradient-to-br from-[#6D28D9] to-[#2563EB] border-white/60 text-white shadow-[0_10px_28px_rgba(37,99,235,0.48),inset_0_1px_4px_rgba(255,255,255,0.5)]"
                : "bg-slate-800/75 border-white/10 text-white/45 opacity-70 hover:opacity-90"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center border transition-all ${
                assistantEnabled
                  ? "bg-white/20 border-white/55 shadow-inner"
                  : "bg-slate-700/50 border-white/10 grayscale opacity-60"
              }`}
            >
              <GlassMic3DIcon size={26} glass3DEffects={glass3DEffects} />
            </div>
            <div className="min-w-0 flex-1">
              <div
                className={`text-xs font-extrabold truncate ${
                  assistantEnabled ? "text-white" : "text-white/55"
                }`}
              >
                Trợ lý AI
              </div>
              <div
                className={`text-[11px] truncate mt-0.5 ${
                  assistantEnabled ? "text-white/90 font-semibold" : "text-white/40"
                }`}
              >
                {assistantEnabled ? `Đang BẬT · ${assistantName}` : "Đang TẮT"}
              </div>
            </div>
          </button>

          {isEditingTiles && (
            <button
              type="button"
              onClick={() => removeTile("assistant")}
              aria-label="Gỡ ô Trợ lý AI khỏi Cài đặt nhanh"
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-md cursor-pointer"
            >
              <X size={13} strokeWidth={3} />
            </button>
          )}
        </div>
      );
    }

    const configMap: Record<
      Exclude<SystemTileId, "assistant">,
      {
        label: string;
        active: boolean;
        sub: string;
        Icon: React.FC<{ size?: number; className?: string }>;
        onToggle: () => void;
      }
    > = {
      wifi: {
        label: "Wi-Fi",
        active: wifiOn && !airplaneOn,
        sub: wifiOn && !airplaneOn ? "Đã kết nối" : "Tắt",
        Icon: Wifi,
        onToggle: () => setWifiOn((v) => !v),
      },
      bluetooth: {
        label: "Bluetooth",
        active: bluetoothOn,
        sub: bluetoothOn ? "Đang bật" : "Tắt",
        Icon: Bluetooth,
        onToggle: () => setBluetoothOn((v) => !v),
      },
      flashlight: {
        label: "Đèn pin",
        active: isFlashlightOn,
        sub: isFlashlightOn ? "Đang bật" : "Tắt",
        Icon: Flashlight,
        onToggle: onToggleFlashlight,
      },
      location: {
        label: "Vị trí",
        active: locationOn,
        sub: locationOn ? "Đang bật" : "Tắt",
        Icon: MapPin,
        onToggle: () => setLocationOn((v) => !v),
      },
      airplane: {
        label: "Chế độ máy bay",
        active: airplaneOn,
        sub: airplaneOn ? "Đang bật" : "Tắt",
        Icon: Plane,
        onToggle: () => setAirplaneOn((v) => !v),
      },
    };

    const cfg = configMap[id];
    const IconComp = cfg.Icon;

    return (
      <div key={id} className="relative">
        <button
          type="button"
          onClick={() => {
            if (!isEditingTiles) cfg.onToggle();
          }}
          className={`w-full min-h-[76px] p-3 rounded-2xl border flex items-center gap-3 text-left transition-all cursor-pointer ${
            cfg.active
              ? "bg-white/22 border-white/40 text-white"
              : "bg-slate-800/65 border-white/10 text-white/50"
          }`}
        >
          <div
            className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center ${
              cfg.active ? "liquid-glass-active" : "bg-white/10 text-white/55"
            }`}
          >
            <IconComp size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold truncate">{cfg.label}</div>
            <div className="text-[11px] opacity-80 truncate mt-0.5">{cfg.sub}</div>
          </div>
        </button>

        {isEditingTiles && (
          <button
            type="button"
            onClick={() => removeTile(id)}
            aria-label={`Gỡ ${cfg.label}`}
            className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-md cursor-pointer"
          >
            <X size={13} strokeWidth={3} />
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Clean System Top Bar (No persistent notification on Status Bar) */}
      <div
        className={`relative z-40 w-full backdrop-blur-md border-b ${
          isLightTheme
            ? "bg-white/90 border-indigo-200/80 text-slate-900"
            : "bg-[#090418]/90 border-white/10 text-white"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-3 text-[11px] font-medium">
          <span className={`font-mono-tabular font-bold ${isLightTheme ? "text-slate-900" : "text-white"}`}>{nowStr}</span>

          <button
            type="button"
            onClick={onToggleShade}
            aria-expanded={isOpen}
            aria-label="Mở Bảng Cài đặt nhanh Android"
            className={`h-7 px-3 rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              isLightTheme
                ? "hover:bg-indigo-50 text-slate-800 hover:text-indigo-950"
                : "hover:bg-white/10 text-white/85 hover:text-white"
            }`}
          >
            <SlidersHorizontal size={12} />
            <span className="truncate">Cài đặt nhanh (Quick Settings)</span>
            {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          <div className={`flex items-center gap-2 shrink-0 ${isLightTheme ? "text-slate-700" : "text-white/75"}`}>
            <Wifi size={12} />
            <BatteryCharging size={13} />
            <span className="font-mono-tabular hidden sm:inline">94%</span>
          </div>
        </div>
      </div>

      {/* Pulled-Down Android Quick Settings Panel (2x Swipe Down Grid) */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={onCloseShade}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: -320, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -320, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="fixed top-9 left-0 right-0 z-50 px-3 sm:px-6 pt-3 pb-4"
            >
              <div className="max-w-2xl mx-auto rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-[#17093B]/95 via-[#25105E]/95 to-[#132258]/95 backdrop-blur-2xl border border-white/25 shadow-[0_24px_60px_rgba(0,0,0,0.7)]">
                <div className="flex items-center justify-between gap-3 mb-3.5 px-1">
                  <div>
                    <div className="text-xs font-bold text-white">
                      Bảng Cài Đặt Nhanh (Android Quick Settings)
                    </div>
                    <div className="text-[11px] text-white/70">
                      Bấm 1 lần vào "Trợ lý AI" để BẬT/TẮT nhanh · Bấm giữ để mở thẳng app
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsEditingTiles((v) => !v)}
                      className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isEditingTiles
                          ? "liquid-glass-active"
                          : "bg-white/15 hover:bg-white/25 text-white"
                      }`}
                    >
                      {isEditingTiles ? <Check size={13} /> : <Pencil size={13} />}
                      <span>{isEditingTiles ? "Xong" : "Sửa"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCloseShade}
                      className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>
                </div>

                {/* Active Quick Settings Tiles Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {activeTileIds.map((tileId) => renderTileCard(tileId))}
                </div>

                {/* Edit Mode: Available Tiles to Add Back */}
                {isEditingTiles && (
                  <div className="mt-4 pt-3.5 border-t border-white/15">
                    <div className="text-[11px] font-semibold text-white/75 mb-2">
                      Ô có sẵn (Chạm để thêm vào Cài đặt nhanh):
                    </div>
                    {availableTiles.length === 0 ? (
                      <p className="text-xs text-white/55">
                        Tất cả các ô đã được thêm vào Bảng Cài Đặt Nhanh.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {availableTiles.map((tile) => (
                          <button
                            key={tile.id}
                            type="button"
                            onClick={() => addTile(tile.id)}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/12 hover:bg-white/25 border border-white/25 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Plus size={14} />
                            <span>{tile.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={onCloseShade}
                  aria-label="Thu gọn bảng Cài đặt nhanh"
                  className="mt-4 mx-auto w-14 h-1.5 rounded-full bg-white/30 hover:bg-white/50 block cursor-pointer"
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
