import React, { useState } from "react";
import {
  X,
  Volume2,
  Moon,
  Bell,
  Sparkles,
  RotateCcw,
  Check,
} from "lucide-react";
import { AssistantSettings } from "../types/assistant";
import { VOICE_PACKS } from "../data/defaultData";

interface SettingsDrawerProps {
  isOpen: boolean;
  settings: AssistantSettings;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AssistantSettings>) => void;
  onToggleApp: (appId: string) => void;
  onToggleHour: (hour: number) => void;
  onResetDefaults: () => void;
  onTestVoice: () => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  isOpen,
  settings,
  onClose,
  onUpdateSettings,
  onToggleApp,
  onToggleHour,
  onResetDefaults,
  onTestVoice,
}) => {
  const [activeTab, setActiveTab] = useState<"voice" | "notif" | "ui">("voice");

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-white/15 bg-slate-950/95 text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/15 px-4 py-3.5">
          <div>
            <h2 className="text-sm font-bold text-white">Cài đặt Trợ Lý AI Việt</h2>
            <p className="text-[11px] text-white/55">
              Tùy chỉnh giọng đọc, khung giờ, thông báo và giao diện
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-white/10 bg-slate-900/60 p-2">
          <button
            type="button"
            onClick={() => setActiveTab("voice")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition ${
              activeTab === "voice"
                ? "bg-cyan-500/25 text-cyan-100 ring-1 ring-cyan-300/40"
                : "text-white/70 hover:bg-white/10"
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>Giọng nói</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("notif")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition ${
              activeTab === "notif"
                ? "bg-cyan-500/25 text-cyan-100 ring-1 ring-cyan-300/40"
                : "text-white/70 hover:bg-white/10"
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span>Thông báo</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ui")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition ${
              activeTab === "ui"
                ? "bg-cyan-500/25 text-cyan-100 ring-1 ring-cyan-300/40"
                : "text-white/70 hover:bg-white/10"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Giao diện</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {activeTab === "voice" && (
            <>
              <div className="space-y-2 rounded-2xl border border-white/12 bg-white/5 p-3">
                <label className="block font-semibold text-cyan-200">Tên trợ lý</label>
                <input
                  type="text"
                  value={settings.assistantName}
                  onChange={(e) =>
                    onUpdateSettings({ assistantName: e.target.value || "Trợ Lý AI" })
                  }
                  className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div className="space-y-2 rounded-2xl border border-white/12 bg-white/5 p-3">
                <label className="block font-semibold text-cyan-200">Giới tính & vùng miền</label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={settings.voiceGender}
                    onChange={(e) =>
                      onUpdateSettings({
                        voiceGender: e.target.value as AssistantSettings["voiceGender"],
                      })
                    }
                    className="rounded-xl border border-white/15 bg-slate-900 px-2.5 py-2 text-xs text-white outline-none"
                  >
                    <option value="female">Giọng Nữ</option>
                    <option value="male">Giọng Nam</option>
                  </select>
                  <select
                    value={settings.voiceRegion}
                    onChange={(e) =>
                      onUpdateSettings({
                        voiceRegion: e.target.value as AssistantSettings["voiceRegion"],
                      })
                    }
                    className="rounded-xl border border-white/15 bg-slate-900 px-2.5 py-2 text-xs text-white outline-none"
                  >
                    <option value="south">Miền Nam</option>
                    <option value="north">Miền Bắc</option>
                    <option value="central">Miền Trung</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-white/12 bg-white/5 p-3">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-cyan-200">Gói giọng nhân vật</label>
                  <button
                    type="button"
                    onClick={onTestVoice}
                    className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/25 px-2.5 py-1 text-[11px] font-medium text-cyan-100 hover:bg-cyan-500/35"
                  >
                    <Volume2 className="h-3 w-3" />
                    <span>Nghe thử</span>
                  </button>
                </div>
                <div className="space-y-1.5">
                  {VOICE_PACKS.map((pack) => {
                    const selected = settings.activeVoicePackId === pack.id;
                    return (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            activeVoicePackId: pack.id,
                            voiceGender: pack.gender,
                            voiceRegion: pack.region,
                          })
                        }
                        className={`flex w-full items-center justify-between rounded-xl border p-2.5 text-left transition ${
                          selected
                            ? "border-cyan-300/60 bg-cyan-500/20"
                            : "border-white/10 bg-white/5 hover:bg-white/10"
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-white">{pack.name}</p>
                          <p className="text-[11px] text-white/65">{pack.description}</p>
                        </div>
                        {selected && <Check className="h-4 w-4 text-cyan-300" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-white/12 bg-white/5 p-3">
                <div>
                  <div className="flex justify-between text-[11px]">
                    <span>Tốc độ đọc</span>
                    <span>{settings.speechRate.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.7}
                    max={1.4}
                    step={0.05}
                    value={settings.speechRate}
                    onChange={(e) =>
                      onUpdateSettings({ speechRate: Number(e.target.value) })
                    }
                    className="mt-1 w-full accent-cyan-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px]">
                    <span>Âm lượng trợ lý</span>
                    <span>{Math.round(settings.assistantVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={settings.assistantVolume}
                    onChange={(e) =>
                      onUpdateSettings({ assistantVolume: Number(e.target.value) })
                    }
                    className="mt-1 w-full accent-cyan-400"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === "notif" && (
            <>
              <div className="space-y-2.5 rounded-2xl border border-white/12 bg-white/5 p-3">
                <label className="flex items-center justify-between">
                  <span className="font-semibold text-cyan-200">Bật đọc thông báo đến</span>
                  <input
                    type="checkbox"
                    checked={settings.notificationReaderEnabled}
                    onChange={(e) =>
                      onUpdateSettings({ notificationReaderEnabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Chỉ đọc tên người gửi (riêng tư)</span>
                  <input
                    type="checkbox"
                    checked={settings.senderOnlyPrivacy}
                    onChange={(e) =>
                      onUpdateSettings({ senderOnlyPrivacy: e.target.checked })
                    }
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Hỏi xem có muốn trả lời lại không</span>
                  <input
                    type="checkbox"
                    checked={settings.askToReply}
                    onChange={(e) =>
                      onUpdateSettings({ askToReply: e.target.checked })
                    }
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>
              </div>

              <div className="space-y-2.5 rounded-2xl border border-white/12 bg-white/5 p-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-semibold text-indigo-200">
                    <Moon className="h-3.5 w-3.5" />
                    <span>Giờ Ngủ sâu (không làm phiền)</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.deepSleepEnabled}
                    onChange={(e) =>
                      onUpdateSettings({ deepSleepEnabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-cyan-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-white/60">Bắt đầu (giờ)</label>
                    <input
                      type="number"
                      min={0}
                      max={23}
                      value={settings.deepSleepStartHour}
                      onChange={(e) =>
                        onUpdateSettings({
                          deepSleepStartHour: Math.max(
                            0,
                            Math.min(23, Number(e.target.value) || 0)
                          ),
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-white/15 bg-slate-900 px-2.5 py-1.5 text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-white/60">Kết thúc (giờ)</label>
                    <input
                      type="number"
                      min={0}
                      max={23}
                      value={settings.deepSleepEndHour}
                      onChange={(e) =>
                        onUpdateSettings({
                          deepSleepEndHour: Math.max(
                            0,
                            Math.min(23, Number(e.target.value) || 0)
                          ),
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-white/15 bg-slate-900 px-2.5 py-1.5 text-white outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-white/12 bg-white/5 p-3">
                <span className="block font-semibold text-cyan-200">Ứng dụng đọc thông báo</span>
                <div className="grid grid-cols-2 gap-2">
                  {settings.installedApps.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => onToggleApp(app.id)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                        app.enabled
                          ? "border-cyan-300/50 bg-cyan-500/15 text-white"
                          : "border-white/10 bg-white/5 text-white/50"
                      }`}
                    >
                      <span className="truncate font-medium">{app.name}</span>
                      <span className="text-[10px]">{app.enabled ? "Bật" : "Tắt"}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-white/12 bg-white/5 p-3">
                <span className="block font-semibold text-cyan-200">Khung giờ cho phép đọc</span>
                <div className="grid grid-cols-6 gap-1.5">
                  {Array.from({ length: 24 }, (_, h) => {
                    const allowed = settings.allowedHours?.[h] !== false;
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => onToggleHour(h)}
                        className={`rounded-lg py-1.5 text-[11px] font-medium transition ${
                          allowed
                            ? "bg-cyan-500/25 text-cyan-100 ring-1 ring-cyan-300/40"
                            : "bg-white/5 text-white/40"
                        }`}
                      >
                        {h}h
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === "ui" && (
            <div className="space-y-2.5 rounded-2xl border border-white/12 bg-white/5 p-3">
              <label className="flex items-center justify-between">
                <span>Hiệu ứng kính & chiều sâu 3D</span>
                <input
                  type="checkbox"
                  checked={settings.glass3DEffects}
                  onChange={(e) =>
                    onUpdateSettings({ glass3DEffects: e.target.checked })
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>
              <label className="flex items-center justify-between">
                <span>Sóng âm động khi nghe & nói</span>
                <input
                  type="checkbox"
                  checked={settings.soundwaveAnimations}
                  onChange={(e) =>
                    onUpdateSettings({ soundwaveAnimations: e.target.checked })
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>
              <label className="flex items-center justify-between">
                <span>Hiển thị bong bóng nổi</span>
                <input
                  type="checkbox"
                  checked={settings.floatingBubbleEnabled}
                  onChange={(e) =>
                    onUpdateSettings({ floatingBubbleEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>
              <label className="flex items-center justify-between">
                <span>Chế độ rảnh tay khi lái xe</span>
                <input
                  type="checkbox"
                  checked={settings.drivingMode}
                  onChange={(e) =>
                    onUpdateSettings({ drivingMode: e.target.checked })
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/15 bg-slate-900/80 px-4 py-3">
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-white/80 transition hover:bg-white/20 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Khôi phục mặc định</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-cyan-500/35 px-4 py-2 text-xs font-semibold text-cyan-100 ring-1 ring-cyan-300/40 transition hover:bg-cyan-500/45"
          >
            Xong
          </button>
        </div>
      </div>
    </div>
  );
};
          
