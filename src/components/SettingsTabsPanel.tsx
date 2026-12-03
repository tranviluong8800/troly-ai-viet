import React, { useMemo, useState } from "react";
import { CloudRain, Check, Download, Play, Volume2, Sparkles, Sliders, Sun, MapPin, Search, ShieldAlert, RefreshCw, X, Smartphone } from "lucide-react";
import {
  AssistantSettings,
  PermissionState,
  SettingsTab,
  SpeechRate,
  ThemeIntensity,
  VoiceGender,
  VoiceRegion,
  VolumePreset,
  WeatherForecastData,
} from "../types/assistant";
import { VOICE_PACKS } from "../data/defaultData";
import { normalizeVietnameseForSpeech } from "../utils/vietnameseNormalizer";
import {
  GlassBell3D,
  GlassBrain3D,
  GlassPackage3D,
  GlassPalette3D,
  GlassVoice3D,
  GlassVolume3D,
} from "./GlassIcons3D";
import { AppDefaultIcon } from "./AppDefaultIcon";

interface SettingsTabsPanelProps {
  settings: AssistantSettings;
  activeTab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  onUpdateSettings: (updater: (prev: AssistantSettings) => AssistantSettings) => void;
  onTestVoicePack: (packId: string, sampleText: string) => void;
  testingPackId: string | null;
  isFaceDownSimulated: boolean;
  onToggleFaceDown: () => void;
  weatherData: WeatherForecastData | null;
  permissions: PermissionState;
  onSpeakTodayWeather: () => void;
  onTestWeatherOneHourAlert: (scenario?: "rain" | "hot" | "cold" | "storm") => void;
  onRequestLocation: () => void;
  onRequestNotificationAccess: () => void;
  onRequestBatteryOptimization: () => void;
  onRefreshInstalledApps: () => void;
}

const SETTINGS_TABS: { id: SettingsTab; label: string; Icon: React.FC<{ size?: number; className?: string }> }[] = [
  { id: "ai", label: "Trợ Lý AI", Icon: GlassBrain3D },
  { id: "notifications", label: "Thông Báo", Icon: GlassBell3D },
  { id: "volume", label: "Âm Lượng", Icon: GlassVolume3D },
  { id: "voice", label: "Giọng Nói", Icon: GlassVoice3D },
  { id: "tts_packs", label: "Gói TTS", Icon: GlassPackage3D },
  { id: "appearance", label: "Giao Diện", Icon: GlassPalette3D },
];

export const SettingsTabsPanel: React.FC<SettingsTabsPanelProps> = ({
  settings,
  activeTab,
  onTabChange,
  onUpdateSettings,
  onTestVoicePack,
  testingPackId,
  isFaceDownSimulated,
  onToggleFaceDown,
  weatherData,
  permissions,
  onSpeakTodayWeather,
  onTestWeatherOneHourAlert,
  onRequestLocation,
  onRequestNotificationAccess,
  onRequestBatteryOptimization,
  onRefreshInstalledApps,
}) => {
  const [downloadingPackId, setDownloadingPackId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [isAppPickerOpen, setIsAppPickerOpen] = useState(false);
  const [appSearchQuery, setAppSearchQuery] = useState("");
  const [appFilterType, setAppFilterType] = useState<"all" | "user" | "system" | "selected">("all");
  const [draftSelectedPackages, setDraftSelectedPackages] = useState<Set<string>>(new Set());
  const [filterTestInput, setFilterTestInput] = useState<string>(
    "Bạn nhận được 5.000.000đ. Mã OTP 123456. Gọi 0795678923 😂 https://bank.vn/xac-thuc"
  );

  const selectedApps = useMemo(
    () => settings.installedApps.filter((a) => a.enabled),
    [settings.installedApps]
  );

  const filteredModalApps = useMemo(() => {
    const q = appSearchQuery.trim().toLowerCase();
    return settings.installedApps.filter((app) => {
      if (appFilterType === "user" && app.isSystem) return false;
      if (appFilterType === "system" && !app.isSystem) return false;
      if (appFilterType === "selected" && !draftSelectedPackages.has(app.packageName)) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q)
      );
    });
  }, [settings.installedApps, appSearchQuery, appFilterType, draftSelectedPackages]);

  const openAppPickerModal = () => {
    setDraftSelectedPackages(
      new Set(settings.installedApps.filter((a) => a.enabled).map((a) => a.packageName))
    );
    setAppSearchQuery("");
    setAppFilterType("all");
    setIsAppPickerOpen(true);
    onRefreshInstalledApps();
  };

  const saveAppPickerSelection = () => {
    onUpdateSettings((prev) => ({
      ...prev,
      installedApps: prev.installedApps.map((app) => ({
        ...app,
        enabled: draftSelectedPackages.has(app.packageName),
      })),
    }));
    setIsAppPickerOpen(false);
  };

  const isWhiteTheme = settings.themeIntensity === "white";
  const txtPrimary = isWhiteTheme ? "text-slate-900" : "text-white";
  const txtMuted = isWhiteTheme ? "text-slate-600" : "text-white/75";
  const txtSubtle = isWhiteTheme ? "text-slate-500" : "text-white/70";
  const txtAccent = isWhiteTheme ? "text-indigo-700" : "text-blue-200";
  const borderSoft = isWhiteTheme ? "border-slate-200/90" : "border-white/10";
  const inputCls = isWhiteTheme
    ? "bg-white border-indigo-200 text-slate-900 placeholder-slate-400"
    : "bg-white/10 border-white/25 text-white placeholder-white/40";
  const selectCls = isWhiteTheme
    ? "bg-white border-indigo-200 text-slate-900"
    : "bg-violet-950/90 border-white/25 text-white";
  const subCardCls = isWhiteTheme
    ? "bg-indigo-50/75 border-indigo-200/70"
    : "bg-black/25 border-white/15";
  const inactiveBtnCls = isWhiteTheme
    ? "bg-white/90 text-slate-800 border-indigo-200/80 hover:bg-indigo-50"
    : "bg-white/10 text-white border-white/20 hover:bg-white/15";

  const toggleSwitch = (
    key: keyof AssistantSettings,
    label: string,
    description: string
  ) => {
    const val = Boolean(settings[key]);
    return (
      <div className={`flex items-center justify-between gap-4 py-3.5 border-b ${borderSoft} last:border-b-0`}>
        <div className="min-w-0">
          <div className={`text-sm font-semibold ${txtPrimary}`}>{label}</div>
          <p className={`text-xs ${txtSubtle} mt-0.5 leading-relaxed`}>{description}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={val}
          aria-label={label}
          onClick={() =>
            onUpdateSettings((prev) => ({ ...prev, [key]: !prev[key] }))
          }
          className={`relative shrink-0 w-14 h-8 rounded-full transition-all duration-200 cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
            val
              ? "liquid-glass-active"
              : isWhiteTheme
                ? "bg-slate-200 border-slate-300"
                : "bg-white/12 border-white/25"
          }`}
        >
          <span
            className={`absolute top-1 left-1 w-6 h-6 rounded-full transition-transform duration-200 border ${
              val
                ? "translate-x-6 border-white/90 bg-gradient-to-tr from-cyan-300 via-fuchsia-400 to-amber-300 shadow-[0_0_12px_rgba(232,121,249,0.85),0_2px_8px_rgba(56,189,248,0.65),inset_0_1.5px_2px_rgba(255,255,255,0.9)]"
                : isWhiteTheme
                  ? "translate-x-0 border-slate-300 bg-white shadow-sm"
                  : "translate-x-0 border-white/75 bg-white/55"
            }`}
          />
        </button>
      </div>
    );
  };

  const handleDownloadPack = (packId: string) => {
    if (downloadingPackId) return;
    setDownloadingPackId(packId);
    setDownloadProgress(10);
    const interval = window.setInterval(() => {
      setDownloadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setDownloadingPackId(null);
          onUpdateSettings((s) => ({
            ...s,
            downloadedPacks: s.downloadedPacks.includes(packId)
              ? s.downloadedPacks
              : [...s.downloadedPacks, packId],
            activeVoicePackId: packId,
          }));
          return 100;
        }
        return prev + 18;
      });
    }, 180);
  };

  const setVolumePreset = (preset: VolumePreset) => {
    const vol = preset === "whisper" ? 25 : preset === "loud" ? 100 : 65;
    onUpdateSettings((prev) => ({
      ...prev,
      volumePreset: preset,
      assistantVolume: vol,
    }));
  };

  const setQuickHours = (mode: "all" | "none" | "work" | "day") => {
    onUpdateSettings((prev) => ({
      ...prev,
      allowedHours: Array.from({ length: 24 }, (_, h) => {
        if (mode === "all") return true;
        if (mode === "none") return false;
        if (mode === "work") return h >= 8 && h <= 17;
        return h >= 7 && h <= 21;
      }),
    }));
  };

  const filterPreview = normalizeVietnameseForSpeech(
    filterTestInput,
    settings.smartFilter,
    "Ngân hàng"
  );

  return (
    <div className="flex flex-col gap-5">
      {/* 6 Separate Settings Tabs Navigation (2 rows of 3 on mobile) */}
      <div
        role="tablist"
        aria-label="Danh mục cài đặt"
        className={`grid grid-cols-3 sm:grid-cols-6 gap-2 p-1.5 rounded-2xl border backdrop-blur-xl ${
          isWhiteTheme
            ? "bg-white/85 border-indigo-200/80 shadow-sm"
            : "bg-white/10 border-white/15"
        }`}
      >
        {SETTINGS_TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 px-2 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 border ${
                active
                  ? "liquid-glass-active"
                  : isWhiteTheme
                    ? "border-transparent text-slate-700 hover:bg-indigo-50 hover:text-indigo-950"
                    : "border-transparent text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={22} className={active ? "drop-shadow-sm" : "opacity-95"} />
              <span className="truncate max-w-full">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Cài đặt Trợ Lý AI riêng */}
      {activeTab === "ai" && (
        <div className="space-y-5">
          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <h3 className={`text-base font-bold ${txtPrimary} mb-4`}>Định danh & Từ đánh thức</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="assistant-name-input" className={`block text-xs font-medium ${txtMuted} mb-1.5`}>
                  Đặt tên riêng cho Trợ lý
                </label>
                <input
                  id="assistant-name-input"
                  type="text"
                  value={settings.assistantName}
                  onChange={(e) => {
                    const name = e.target.value;
                    onUpdateSettings((prev) => ({
                      ...prev,
                      assistantName: name,
                      customWakePhrase: `Hey ${name.trim() || "trợ lý"}`,
                    }));
                  }}
                  placeholder="Ví dụ: Minh Anh, Nova, Bắp..."
                  className={`w-full h-11 px-3.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${inputCls}`}
                />
              </div>
              <div>
                <label htmlFor="wake-phrase-input" className={`block text-xs font-medium ${txtMuted} mb-1.5`}>
                  Từ đánh thức tự động
                </label>
                <input
                  id="wake-phrase-input"
                  type="text"
                  value={settings.customWakePhrase}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({ ...prev, customWakePhrase: e.target.value }))
                  }
                  placeholder="Hey trợ lý / Này trợ lý"
                  className={`w-full h-11 px-3.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${inputCls}`}
                />
              </div>
            </div>
            <p className={`text-xs ${txtMuted} mt-3`}>
              Hệ thống nhận diện tự động cả ở ngoài app (kể cả khi đang lướt Facebook) với:{" "}
              <strong className={txtPrimary}>"Ok trợ lý"</strong>,{" "}
              <strong className={txtPrimary}>"{settings.customWakePhrase}"</strong> và{" "}
              <strong className={txtPrimary}>"Này {settings.assistantName || "trợ lý"}"</strong>.
            </p>
          </div>

          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <h3 className={`text-base font-bold ${txtPrimary} mb-1`}>Vận hành thông minh & Tiết kiệm pin</h3>
            {toggleSwitch(
              "assistantEnabled",
              "Bật Trợ Lý AI (Đồng bộ Quick Settings Tile)",
              "Khi tắt, micro và đọc thông báo sẽ ngưng hoàn toàn để tiết kiệm pin. Đồng bộ 100% với ô 'Trợ lý AI' trong Cài đặt nhanh."
            )}
            {toggleSwitch(
              "wakeWordEnabled",
              "Lắng nghe từ đánh thức liên tục",
              "Tự động bật mic khi bạn nói từ đánh thức mà không cần chạm màn hình."
            )}
            {toggleSwitch(
              "lockScreenActivation",
              "Kích hoạt khi màn hình TẮT & KHÓA",
              "Cho phép gọi trợ lý và hiển thị giao diện trả lời ngay trên màn hình khóa Android."
            )}
            {toggleSwitch(
              "backgroundListening",
              "Chạy nền khi chơi game / xem YouTube",
              "Giữ dịch vụ trợ lý chạy ngầm ổn định qua Foreground Service, không bị gián đoạn."
            )}
            {toggleSwitch(
              "drivingMode",
              "Chế độ lái xe / rảnh tay",
              "Chỉ nghe và nói hoàn toàn tự động, tự bật lại mic sau khi trợ lý trả lời xong."
            )}
            {toggleSwitch(
              "floatingWidgetEnabled",
              "Bong bóng 3D nổi trên mọi màn hình",
              "Hiển thị icon ứng dụng 3D động lơ lửng đè lên Facebook và mọi app khác khi trợ lý thức hoặc được bật."
            )}
            {toggleSwitch(
              "batterySaverFaceDown",
              "Tiết kiệm pin khi úp máy / bỏ túi",
              "Dùng cảm biến tiệm cận tự động ngắt mic tạm thời khi úp điện thoại hoặc cho vào túi quần."
            )}
            {toggleSwitch(
              "deepSleepEnabled",
              "Chế độ 'Ngủ sâu' qua đêm (Tiết kiệm pin tối đa)",
              "Trong khoảng thời gian đặt trước, trợ lý tắt hoàn toàn mọi hoạt động: không nghe từ đánh thức, không đọc thông báo."
            )}

            {settings.deepSleepEnabled && (
              <div className={`mt-3 p-4 rounded-2xl border space-y-3 ${subCardCls}`}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="deep-sleep-start" className={`block text-xs font-medium ${txtMuted} mb-1`}>
                      Giờ bắt đầu ngủ sâu
                    </label>
                    <select
                      id="deep-sleep-start"
                      value={settings.deepSleepStartHour}
                      onChange={(e) =>
                        onUpdateSettings((p) => ({ ...p, deepSleepStartHour: Number(e.target.value) }))
                      }
                      className={`w-full h-10 px-3 rounded-xl border text-sm font-mono-tabular ${selectCls}`}
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>
                          {String(h).padStart(2, "0")}:00
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="deep-sleep-end" className={`block text-xs font-medium ${txtMuted} mb-1`}>
                      Giờ thức dậy hoạt động lại
                    </label>
                    <select
                      id="deep-sleep-end"
                      value={settings.deepSleepEndHour}
                      onChange={(e) =>
                        onUpdateSettings((p) => ({ ...p, deepSleepEndHour: Number(e.target.value) }))
                      }
                      className={`w-full h-10 px-3 rounded-xl border text-sm font-mono-tabular ${selectCls}`}
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>
                          {String(h).padStart(2, "0")}:00
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className={`text-xs ${txtAccent} leading-relaxed`}>
                  Lịch ngủ sâu: <strong className={`${txtPrimary} font-mono-tabular`}>{String(settings.deepSleepStartHour).padStart(2, "0")}:00</strong> đến{" "}
                  <strong className={`${txtPrimary} font-mono-tabular`}>{String(settings.deepSleepEndHour).padStart(2, "0")}:00</strong>. Toàn bộ dịch vụ đánh thức & đọc thông báo sẽ tự ngắt hoàn toàn trong khung giờ này.
                </p>
              </div>
            )}

            <div className={`mt-4 pt-4 border-t ${borderSoft} flex flex-wrap items-center justify-between gap-3`}>
              <div>
                <div className={`text-sm font-semibold ${txtPrimary}`}>Cho phép chạy nền & Bỏ tối ưu pin</div>
                <div className={`text-xs ${txtSubtle}`}>
                  {permissions.backgroundService
                    ? "Đã tắt giới hạn pin Android — dịch vụ đánh thức nền luôn ổn định"
                    : "Bấm để bật không giới hạn pin giúp gọi 'Ok trợ lý' mọi lúc"}
                </div>
              </div>
              <button
                type="button"
                onClick={onRequestBatteryOptimization}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  permissions.backgroundService
                    ? "liquid-glass-active"
                    : "liquid-glass-btn"
                }`}
              >
                {permissions.backgroundService ? "Đã bỏ tối ưu pin ✓" : "Cho phép bỏ tối ưu pin"}
              </button>
            </div>

            <div className={`mt-4 pt-4 border-t ${borderSoft} flex flex-wrap items-center justify-between gap-3`}>
              <div>
                <div className={`text-sm font-semibold ${txtPrimary}`}>Kiểm tra cảm biến úp máy</div>
                <div className={`text-xs ${txtSubtle}`}>Mô phỏng trạng thái bỏ túi hoặc úp màn hình xuống bàn</div>
              </div>
              <button
                type="button"
                onClick={onToggleFaceDown}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap border ${
                  isFaceDownSimulated
                    ? "liquid-glass-active border-amber-300/65"
                    : inactiveBtnCls
                }`}
              >
                {isFaceDownSimulated ? "Đang úp máy (Mic tạm tắt)" : "Mô phỏng úp máy xuống"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Cài đặt Đọc Thông Báo riêng */}
      {activeTab === "notifications" && (
        <div className="space-y-5">
          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <h3 className={`text-base font-bold ${txtPrimary} mb-1`}>Quyền đọc & Chế độ riêng tư</h3>
            {toggleSwitch(
              "notificationReaderEnabled",
              "Bật đọc thông báo đến bằng giọng nói",
              "Tự động đọc thông báo từ các ứng dụng được tích chọn bên dưới."
            )}
            {toggleSwitch(
              "senderOnlyPrivacy",
              "Chỉ đọc tên người gửi (Giữ riêng tư)",
              "Chỉ đọc 'Bạn có tin nhắn mới từ Zalo của Mẹ', không đọc nội dung tin nhắn."
            )}
            {toggleSwitch(
              "askToReply",
              "Hỏi 'Bạn có muốn trả lời không?' sau khi đọc",
              "Đọc xong tự bật mic nghe câu trả lời và gửi phản hồi ngay lập tức."
            )}
            {toggleSwitch(
              "quietTimerEnabled",
              "Hẹn giờ tạm ngưng đọc thông báo",
              "Tự động im lặng trong khung giờ nghỉ ngơi bạn đặt."
            )}

            {settings.quietTimerEnabled && (
              <div className={`mt-3 grid grid-cols-2 gap-3 p-3 rounded-2xl border ${subCardCls}`}>
                <div>
                  <label className={`text-xs ${txtMuted} block mb-1`}>Bắt đầu im lặng (giờ)</label>
                  <select
                    value={settings.quietStartHour}
                    onChange={(e) =>
                      onUpdateSettings((p) => ({ ...p, quietStartHour: Number(e.target.value) }))
                    }
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${selectCls}`}
                  >
                    {Array.from({ length: 24 }, (_, h) => (
                      <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`text-xs ${txtMuted} block mb-1`}>Kết thúc im lặng (giờ)</label>
                  <select
                    value={settings.quietEndHour}
                    onChange={(e) =>
                      onUpdateSettings((p) => ({ ...p, quietEndHour: Number(e.target.value) }))
                    }
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${selectCls}`}
                  >
                    {Array.from({ length: 24 }, (_, h) => (
                      <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Đọc dự báo thời tiết trước 1 tiếng */}
          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h3 className={`text-base font-bold ${txtPrimary}`}>Đọc dự báo thời tiết</h3>
                <p className={`text-xs ${txtMuted}`}>
                  Tự động nhắc trước 1 tiếng khi sắp mưa, nắng gắt trên 35°C, trở lạnh hoặc có giông
                </p>
              </div>

              {/* Ô vuông tích chọn Bật / Tắt đọc thời tiết */}
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings((p) => ({
                    ...p,
                    weatherAlertEnabled: !p.weatherAlertEnabled,
                  }))
                }
                aria-pressed={settings.weatherAlertEnabled}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border inline-flex items-center gap-2.5 text-xs font-bold cursor-pointer transition-all ${
                  settings.weatherAlertEnabled
                    ? isWhiteTheme
                      ? "bg-indigo-50 border-indigo-300 text-indigo-950"
                      : "bg-white/20 border-white/50 text-white"
                    : isWhiteTheme
                      ? "bg-slate-100 border-slate-200 text-slate-500"
                      : "bg-white/5 border-white/15 text-white/60"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                    settings.weatherAlertEnabled
                      ? "liquid-glass-pill"
                      : isWhiteTheme
                        ? "border-slate-300 text-transparent"
                        : "border-white/35 text-transparent"
                  }`}
                >
                  <Check size={13} strokeWidth={3} />
                </span>
                <span>{settings.weatherAlertEnabled ? "Đã bật đọc thời tiết" : "Đang tắt đọc thời tiết"}</span>
              </button>
            </div>

            {/* Chọn chế độ thời tiết cần đọc */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings((p) => ({ ...p, weatherAlertMode: "rain_only" }))
                }
                className={`min-h-[48px] px-3.5 py-2.5 rounded-2xl border flex items-center gap-2.5 text-left text-xs font-semibold cursor-pointer transition-all ${
                  settings.weatherAlertMode === "rain_only"
                    ? "liquid-glass-active"
                    : inactiveBtnCls
                }`}
              >
                <CloudRain size={16} className="shrink-0" />
                <div>
                  <div className="font-bold">Chỉ đọc khi sắp mưa</div>
                  <div className="text-[11px] opacity-80">Báo trước 1 tiếng nếu sắp mưa hoặc giông</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings((p) => ({ ...p, weatherAlertMode: "all_changes" }))
                }
                className={`min-h-[48px] px-3.5 py-2.5 rounded-2xl border flex items-center gap-2.5 text-left text-xs font-semibold cursor-pointer transition-all ${
                  settings.weatherAlertMode === "all_changes"
                    ? "liquid-glass-active"
                    : inactiveBtnCls
                }`}
              >
                <Sun size={16} className="shrink-0" />
                <div>
                  <div className="font-bold">Đọc cả nắng / lạnh</div>
                  <div className="text-[11px] opacity-75">Báo mưa, nắng gắt &gt;35°C, trời lạnh &amp; giông</div>
                </div>
              </button>
            </div>

            {/* Dùng chung bảng chọn giờ 00-23 giờ */}
            <div className={`p-3 rounded-2xl border text-xs ${txtMuted} flex flex-wrap items-center justify-between gap-2 mb-3 ${subCardCls}`}>
              <span>
                Khung giờ đọc thời tiết dùng chung <strong className={txtPrimary}>Bảng chọn giờ 00–23 giờ</strong> bên dưới ({settings.allowedHours.filter(Boolean).length}/24 giờ đang bật).
              </span>
              <button
                type="button"
                onClick={onRequestLocation}
                className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                  isWhiteTheme ? "text-indigo-700 hover:text-indigo-900" : "text-blue-200 hover:text-white"
                }`}
              >
                <MapPin size={13} />
                {weatherData ? `Vị trí: ${weatherData.locationName}` : "Cấp GPS ngay"}
              </button>
            </div>

            {weatherData && (
              <div className={`p-3 rounded-2xl border text-xs mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-tabular ${subCardCls} ${txtPrimary}`}>
                <span className={`font-sans font-bold ${txtPrimary}`}>{weatherData.locationName}</span>
                <span>{Math.round(weatherData.current.tempC)}°C · {weatherData.current.condition}</span>
                <span>Độ ẩm {Math.round(weatherData.current.humidity)}%</span>
                <span>Gió {Math.round(weatherData.current.windKmh)} km/h</span>
                <span>Mưa {Math.round(weatherData.current.rainChance)}%</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onSpeakTodayWeather}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl liquid-glass-btn text-xs font-bold cursor-pointer"
              >
                <Volume2 size={15} />
                Nghe thử dự báo hôm nay
              </button>
              <button
                type="button"
                onClick={() => onTestWeatherOneHourAlert("rain")}
                className={`min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${inactiveBtnCls}`}
              >
                <CloudRain size={14} />
                Nghe thử báo sắp mưa (1h tới)
              </button>
            </div>
          </div>

          {/* Danh sách Ứng dụng được phép đọc thông báo (chọn qua bong bóng/modal) */}
          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h3 className={`text-base font-bold ${txtPrimary}`}>Ứng dụng được phép đọc thông báo</h3>
                <p className={`text-xs ${txtMuted}`}>
                  Chỉ hiển thị các ứng dụng bạn đã chọn trên máy ({selectedApps.length} đã bật / {settings.installedApps.length} app đã quét)
                </p>
              </div>
              <button
                type="button"
                onClick={openAppPickerModal}
                className="min-h-[42px] px-4 py-2 rounded-xl liquid-glass-btn text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Smartphone size={14} />
                Quản lý / Chọn ứng dụng
              </button>
            </div>

            {!permissions.notificationAccess && (
              <div className={`mb-3 p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2.5 ${
                isWhiteTheme ? "bg-amber-50 border-amber-300" : "bg-amber-400/15 border-amber-300/45"
              }`}>
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <ShieldAlert size={18} className={`${isWhiteTheme ? "text-amber-600" : "text-amber-300"} shrink-0 mt-0.5`} />
                  <div className={`text-xs leading-relaxed ${isWhiteTheme ? "text-slate-700" : "text-white/90"}`}>
                    <div className={`font-bold ${isWhiteTheme ? "text-amber-900" : "text-amber-200"}`}>Chưa bật quyền Đọc Thông Báo Android</div>
                    <div>
                      Hãy cấp quyền "Trợ Lý AI - Đọc Thông Báo" trong Cài đặt hệ thống để đọc tin nhắn Zalo, Facebook và các app đã chọn.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRequestNotificationAccess}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-300 text-slate-950 text-xs font-bold hover:bg-amber-200 cursor-pointer shrink-0"
                >
                  Bật quyền ngay
                </button>
              </div>
            )}

            {selectedApps.length === 0 ? (
              <div className={`p-4 rounded-2xl border text-center space-y-2 ${subCardCls}`}>
                <p className={`text-xs ${txtMuted}`}>
                  Chưa chọn ứng dụng nào để đọc thông báo.
                </p>
                <button
                  type="button"
                  onClick={openAppPickerModal}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${inactiveBtnCls}`}
                >
                  Mở danh sách ứng dụng trên máy
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {selectedApps.map((appItem) => (
                  <div
                    key={appItem.packageName}
                    className={`min-h-[52px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border ${
                      isWhiteTheme
                        ? "bg-white border-indigo-200 text-slate-900 shadow-sm"
                        : "bg-white/18 border-white/45 text-white"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AppDefaultIcon
                        packageName={appItem.packageName}
                        appName={appItem.name}
                        iconDataUrl={appItem.iconDataUrl}
                        size={36}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{appItem.name}</div>
                        <div className="text-[10px] font-mono-tabular opacity-75 truncate">
                          {appItem.packageName}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Bỏ chọn ${appItem.name}`}
                      onClick={() =>
                        onUpdateSettings((p) => ({
                          ...p,
                          installedApps: p.installedApps.map((a) =>
                            a.packageName === appItem.packageName ? { ...a, enabled: false } : a
                          ),
                        }))
                      }
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 cursor-pointer ${
                        isWhiteTheme
                          ? "bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700"
                          : "bg-white/15 hover:bg-rose-500/50 text-white"
                      }`}
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bong bóng / Modal chọn ứng dụng trên máy */}
          {isAppPickerOpen && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
              <div
                className={`w-full max-w-2xl max-h-[86vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden ${
                  isWhiteTheme
                    ? "bg-white border-indigo-200 text-slate-900"
                    : "bg-[#160A3A] border-white/25 text-white"
                }`}
              >
                <div className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${borderSoft}`}>
                  <div>
                    <h4 className={`text-base font-bold ${txtPrimary}`}>Chọn ứng dụng đọc thông báo</h4>
                    <p className={`text-xs ${txtMuted}`}>
                      Quét thực tế từ thiết bị (ứng dụng người dùng & hệ thống). Tích chọn rồi bấm Lưu.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAppPickerOpen(false)}
                    aria-label="Đóng danh sách ứng dụng"
                    className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${
                      isWhiteTheme
                        ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                        : "bg-white/10 hover:bg-white/20 text-white"
                    }`}
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className={`p-4 border-b space-y-3 ${borderSoft}`}>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search size={14} className={`absolute left-3 top-1/2 -translate-y-1/2 ${txtSubtle}`} />
                      <input
                        type="text"
                        value={appSearchQuery}
                        onChange={(e) => setAppSearchQuery(e.target.value)}
                        placeholder="Tìm tên ứng dụng hoặc package (vd: Zalo, Facebook)..."
                        className={`w-full h-10 pl-8 pr-3 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400 ${inputCls}`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={onRefreshInstalledApps}
                      className={`h-10 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${inactiveBtnCls}`}
                    >
                      <RefreshCw size={13} />
                      Quét lại
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          ["all", "Tất cả"],
                          ["user", "Người dùng"],
                          ["system", "Hệ thống"],
                          ["selected", `Đã chọn (${draftSelectedPackages.size})`],
                        ] as const
                      ).map(([tabKey, tabLabel]) => (
                        <button
                          key={tabKey}
                          type="button"
                          onClick={() => setAppFilterType(tabKey)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                            appFilterType === tabKey
                              ? "liquid-glass-active"
                              : inactiveBtnCls
                          }`}
                        >
                          {tabLabel}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setDraftSelectedPackages((prev) => {
                            const next = new Set(prev);
                            filteredModalApps.forEach((a) => next.add(a.packageName));
                            return next;
                          })
                        }
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${inactiveBtnCls}`}
                      >
                        Chọn hết
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftSelectedPackages((prev) => {
                            const next = new Set(prev);
                            filteredModalApps.forEach((a) => next.delete(a.packageName));
                            return next;
                          })
                        }
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${inactiveBtnCls}`}
                      >
                        Bỏ hết
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                  {filteredModalApps.length === 0 ? (
                    <div className={`py-10 text-center text-xs ${txtSubtle}`}>
                      Không tìm thấy ứng dụng phù hợp.
                    </div>
                  ) : (
                    filteredModalApps.map((appItem) => {
                      const checked = draftSelectedPackages.has(appItem.packageName);
                      return (
                        <button
                          key={appItem.packageName}
                          type="button"
                          onClick={() =>
                            setDraftSelectedPackages((prev) => {
                              const next = new Set(prev);
                              if (next.has(appItem.packageName)) next.delete(appItem.packageName);
                              else next.add(appItem.packageName);
                              return next;
                            })
                          }
                          className={`w-full min-h-[52px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                            checked
                              ? isWhiteTheme
                                ? "bg-indigo-50 border-indigo-400 text-indigo-950"
                                : "bg-white/18 border-white/50 text-white"
                              : isWhiteTheme
                                ? "bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50"
                                : "bg-white/5 border-white/10 text-white/70 hover:bg-white/10"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <AppDefaultIcon
                              packageName={appItem.packageName}
                              appName={appItem.name}
                              iconDataUrl={appItem.iconDataUrl}
                              size={36}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold truncate">{appItem.name}</span>
                                <span
                                  className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                                    isWhiteTheme
                                      ? "bg-indigo-100 text-indigo-700"
                                      : "bg-black/30 text-blue-200"
                                  }`}
                                >
                                  {appItem.isSystem ? "Hệ thống" : "Người dùng"}
                                </span>
                              </div>
                              <div className="text-[11px] font-mono-tabular opacity-75 truncate">
                                {appItem.packageName}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`w-6 h-6 rounded-lg shrink-0 flex items-center justify-center border ${
                              checked
                                ? "liquid-glass-pill"
                                : isWhiteTheme
                                  ? "border-slate-300 text-transparent"
                                  : "border-white/35 text-transparent"
                            }`}
                          >
                            <Check size={15} strokeWidth={3} />
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>

                <div
                  className={`px-5 py-3.5 border-t flex items-center justify-between gap-3 ${borderSoft} ${
                    isWhiteTheme ? "bg-slate-50" : "bg-[#11072C]"
                  }`}
                >
                  <span className={`text-xs ${txtMuted}`}>
                    Đang chọn <strong className={txtPrimary}>{draftSelectedPackages.size}</strong> ứng dụng
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAppPickerOpen(false)}
                      className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${inactiveBtnCls}`}
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={saveAppPickerSelection}
                      className="min-h-[40px] px-5 py-2 rounded-xl liquid-glass-btn text-xs font-bold cursor-pointer"
                    >
                      Lưu ({draftSelectedPackages.size})
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CHỌN GIỜ ĐỌC: Bảng 24 giờ từ 00 giờ đến 23 giờ */}
          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <div className="mb-3">
              <h3 className={`text-base font-bold ${txtPrimary}`}>Chọn Giờ Đọc (00 giờ — 23 giờ)</h3>
              <p className={`text-xs ${txtMuted} mt-0.5`}>
                Ô sáng màu nổi bật là giờ được phép đọc, ô mờ là tắt đọc. Ví dụ tích 11h, bỏ tích 12h nghỉ trưa.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              <button
                type="button"
                onClick={() => setQuickHours("all")}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap ${inactiveBtnCls}`}
              >
                Chọn tất cả
              </button>
              <button
                type="button"
                onClick={() => setQuickHours("none")}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap ${inactiveBtnCls}`}
              >
                Bỏ chọn tất cả
              </button>
              <button
                type="button"
                onClick={() => setQuickHours("work")}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap ${inactiveBtnCls}`}
              >
                Chỉ giờ làm việc (8h–17h)
              </button>
              <button
                type="button"
                onClick={() => setQuickHours("day")}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap ${inactiveBtnCls}`}
              >
                Chỉ ban ngày (7h–21h)
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {settings.allowedHours.map((isChecked, hour) => (
                <button
                  key={hour}
                  type="button"
                  onClick={() =>
                    onUpdateSettings((p) => {
                      const next = [...p.allowedHours];
                      next[hour] = !next[hour];
                      return { ...p, allowedHours: next };
                    })
                  }
                  className={`min-h-[46px] px-2.5 py-2 rounded-xl border flex items-center justify-between gap-1.5 font-mono-tabular text-xs font-semibold transition-all cursor-pointer ${
                    isChecked
                      ? "liquid-glass-active"
                      : isWhiteTheme
                        ? "bg-slate-100 text-slate-500 border-slate-200 hover:bg-indigo-50"
                        : "bg-white/5 text-white/40 border-white/10 hover:bg-white/10"
                  }`}
                >
                  <span>{String(hour).padStart(2, "0")}h</span>
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center border ${
                      isChecked
                        ? "liquid-glass-pill"
                        : isWhiteTheme
                          ? "border-slate-300 text-transparent"
                          : "border-white/25 text-transparent"
                    }`}
                  >
                    <Check size={11} strokeWidth={3} />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Bộ lọc chuẩn đọc không bị lỗi */}
          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <h3 className={`text-base font-bold ${txtPrimary} mb-1`}>Bộ Lọc Chuẩn Hóa Đọc Tiếng Việt</h3>
            <p className={`text-xs ${txtSubtle} mb-3`}>
              Tự động chuẩn hóa dấu câu, tiền VNĐ, số điện thoại, link URL, emoji và mã OTP trước khi đọc.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
              {(
                [
                  ["punctuationPauses", "Ngưng nhịp dấu câu (. , ! ? :)"],
                  ["formatCurrency", "Đọc số tiền (5.000.000đ -> 5 triệu đồng)"],
                  ["spellPhoneNumbers", "Đọc từng số điện thoại (0795...)"],
                  ["replaceLinks", "Thay link https:// bằng 'có kèm đường link'"],
                  ["translateEmojis", "Đọc icon 😂 ❤️ 😡 thành chữ"],
                  ["spellOtpCodes", "Đọc từng số mã OTP (123456)"],
                  ["summarizeLongMessages", "Tóm tắt tin nhắn dài trước khi đọc"],
                ] as const
              ).map(([field, label]) => {
                const enabled = settings.smartFilter[field];
                return (
                  <button
                    key={field}
                    type="button"
                    onClick={() =>
                      onUpdateSettings((p) => ({
                        ...p,
                        smartFilter: { ...p.smartFilter, [field]: !p.smartFilter[field] },
                      }))
                    }
                    className={`min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer ${
                      enabled
                        ? isWhiteTheme
                          ? "bg-indigo-50 border-indigo-300 text-indigo-950"
                          : "bg-white/15 border-white/40 text-white"
                        : isWhiteTheme
                          ? "bg-slate-50 border-slate-200 text-slate-500"
                          : "bg-white/5 border-white/10 text-white/50"
                    }`}
                  >
                    <span>{label}</span>
                    <span
                      className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border ${
                        enabled
                          ? "liquid-glass-pill"
                          : isWhiteTheme
                            ? "border-slate-300 text-transparent"
                            : "border-white/30 text-transparent"
                      }`}
                    >
                      <Check size={13} strokeWidth={3} />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className={`p-3.5 rounded-2xl border space-y-2 ${subCardCls}`}>
              <label className={`block text-xs font-semibold ${txtMuted}`}>
                Thử nghiệm bộ lọc trực tiếp
              </label>
              <textarea
                rows={2}
                value={filterTestInput}
                onChange={(e) => setFilterTestInput(e.target.value)}
                className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400 ${inputCls}`}
              />
              <div className={`text-xs rounded-xl p-2.5 leading-relaxed ${
                isWhiteTheme ? "bg-white text-indigo-800 border border-indigo-100" : "text-blue-200 bg-white/10"
              }`}>
                <span className={`font-semibold ${txtPrimary}`}>Văn bản trợ lý sẽ đọc: </span>
                {filterPreview.spokenText}
              </div>
              <button
                type="button"
                onClick={() => onTestVoicePack(settings.activeVoicePackId, filterPreview.spokenText)}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl liquid-glass-btn text-xs font-bold cursor-pointer"
              >
                <Volume2 size={15} />
                Đọc thử câu đã lọc
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Cài đặt Âm Lượng riêng */}
      {activeTab === "volume" && (
        <div className="space-y-5">
          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className={`text-base font-bold ${txtPrimary}`}>Âm Lượng Riêng Của Trợ Lý AI</h3>
                <p className={`text-xs ${txtMuted}`}>Tách biệt hoàn toàn với âm lượng Nhạc / Media / Game</p>
              </div>
              <span className={`text-2xl font-bold font-mono-tabular ${txtPrimary}`}>
                {settings.assistantVolume}%
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={100}
              value={settings.assistantVolume}
              aria-label="Âm lượng riêng của trợ lý"
              onChange={(e) => {
                const v = Number(e.target.value);
                const preset: VolumePreset = v <= 35 ? "whisper" : v >= 85 ? "loud" : "normal";
                onUpdateSettings((p) => ({ ...p, assistantVolume: v, volumePreset: preset }));
              }}
              style={{ "--slider-pct": `${settings.assistantVolume}%` } as React.CSSProperties}
              className="liquid-slider"
            />

            <div className="grid grid-cols-3 gap-2.5 mt-4">
              {(
                [
                  ["whisper", "Thì thầm", "25%"],
                  ["normal", "Bình thường", "65%"],
                  ["loud", "To", "100%"],
                ] as const
              ).map(([preset, title, pct]) => {
                const active = settings.volumePreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setVolumePreset(preset)}
                    className={`min-h-[52px] py-2.5 px-3 rounded-2xl border flex flex-col items-center justify-center transition-all cursor-pointer ${
                      active
                        ? "liquid-glass-active"
                        : inactiveBtnCls
                    }`}
                  >
                    <span className="text-xs font-bold">{title}</span>
                    <span className="text-[11px] font-mono-tabular opacity-85">{pct}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className={`text-base font-bold ${txtPrimary}`}>Âm Lượng Nhạc / Media / Game</h3>
                <p className={`text-xs ${txtMuted}`}>Kiểm chứng tính năng tự giảm nhạc khi trợ lý cất tiếng nói</p>
              </div>
              <span className={`text-xl font-bold font-mono-tabular ${txtAccent}`}>
                {settings.mediaVolume}%
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={100}
              value={settings.mediaVolume}
              aria-label="Âm lượng nhạc và media"
              onChange={(e) =>
                onUpdateSettings((p) => ({ ...p, mediaVolume: Number(e.target.value) }))
              }
              style={{ "--slider-pct": `${settings.mediaVolume}%` } as React.CSSProperties}
              className="liquid-slider mb-4"
            />

            {toggleSwitch(
              "autoDuckMusic",
              "Tự động giảm nhạc xuống khi trợ lý nói",
              "Khi đang nghe nhạc hoặc xem video, nhạc tự nhỏ lại lúc trợ lý nói và tự tăng lại khi nói xong."
            )}

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  onTestVoicePack(
                    settings.activeVoicePackId,
                    "Âm lượng nhạc đang tự động giảm xuống để bạn nghe rõ lời trợ lý nói, sau khi nói xong nhạc sẽ tự tăng trở lại."
                  )
                }
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl liquid-glass-btn text-xs font-bold cursor-pointer"
              >
                <Volume2 size={15} />
                Thử giọng trợ lý ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Chọn Giọng Nói */}
      {activeTab === "voice" && (
        <div className="space-y-5">
          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <h3 className={`text-base font-bold ${txtPrimary} mb-3`}>Giới tính giọng nói</h3>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["female", "Giọng Nữ", "Dịu dàng, tự nhiên"],
                  ["male", "Giọng Nam", "Ấm áp, rõ ràng"],
                ] as [VoiceGender, string, string][]
              ).map(([gender, title, sub]) => {
                const active = settings.voiceGender === gender;
                return (
                  <button
                    key={gender}
                    type="button"
                    onClick={() => onUpdateSettings((p) => ({ ...p, voiceGender: gender }))}
                    className={`min-h-[64px] p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? "liquid-glass-active"
                        : inactiveBtnCls
                    }`}
                  >
                    <div className="text-sm font-bold">{title}</div>
                    <div className="text-xs opacity-80 mt-0.5">{sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <h3 className={`text-base font-bold ${txtPrimary} mb-3`}>Giọng Vùng Miền (Hiểu & Đọc 3 Miền)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  ["south", "Miền Nam", "Sài Gòn — Gần gũi, thoải mái"],
                  ["north", "Miền Bắc", "Hà Nội — Chuẩn mực, rành mạch"],
                  ["central", "Miền Trung", "Huế / Đà Nẵng — Ấm áp, chân thành"],
                ] as [VoiceRegion, string, string][]
              ).map(([region, title, sub]) => {
                const active = settings.voiceRegion === region;
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => onUpdateSettings((p) => ({ ...p, voiceRegion: region }))}
                    className={`min-h-[68px] p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? "liquid-glass-active"
                        : inactiveBtnCls
                    }`}
                  >
                    <div className="text-sm font-bold">{title}</div>
                    <div className="text-xs opacity-80 mt-0.5">{sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <h3 className={`text-base font-bold ${txtPrimary} mb-3`}>Tốc độ đọc</h3>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  ["slow", "Chậm"],
                  ["normal", "Bình thường"],
                  ["fast", "Nhanh"],
                ] as [SpeechRate, string][]
              ).map(([rate, label]) => {
                const active = settings.speechRate === rate;
                return (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => onUpdateSettings((p) => ({ ...p, speechRate: rate }))}
                    className={`min-h-[48px] px-3 py-2.5 rounded-2xl border text-sm font-bold transition-all cursor-pointer ${
                      active
                        ? "liquid-glass-active"
                        : inactiveBtnCls
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Gói TTS Riêng (9 gói giọng đọc Offline + Nghe thử) */}
      {activeTab === "tts_packs" && (
        <div className="space-y-3">
          <div className={`rounded-3xl p-4 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <h3 className={`text-base font-bold ${txtPrimary}`}>Gói Giọng Nói TTS Riêng (Đọc Offline)</h3>
            <p className={`text-xs ${txtMuted} mt-0.5`}>
              Bấm <strong className={txtPrimary}>"Nghe thử"</strong> để nghe trước câu "Xin chào, tôi là trợ lý của bạn" rồi tải về máy để dùng không cần mạng.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {VOICE_PACKS.map((pack) => {
              const isDownloaded = settings.downloadedPacks.includes(pack.id);
              const isActive = settings.activeVoicePackId === pack.id;
              const isDownloading = downloadingPackId === pack.id;
              const isTesting = testingPackId === pack.id;

              return (
                <div
                  key={pack.id}
                  className={`rounded-2xl p-4 border transition-all ${
                    isActive
                      ? isWhiteTheme
                        ? "bg-indigo-50/90 border-indigo-400 shadow-[0_8px_24px_rgba(79,70,229,0.16)]"
                        : "bg-white/20 border-white/60 shadow-[0_8px_28px_rgba(109,40,217,0.4)]"
                      : isWhiteTheme
                        ? "bg-white/95 border-indigo-100 shadow-sm"
                        : "bg-white/10 border-white/15"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className={`flex items-center gap-2 text-xs ${txtSubtle} mb-1`}>
                        <span>{pack.tag}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{pack.sizeMb} MB</span>
                        {isDownloaded && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className={`font-semibold ${isWhiteTheme ? "text-emerald-600" : "text-emerald-300"}`}>Đã tải offline</span>
                          </>
                        )}
                      </div>
                      <div className={`text-sm font-bold ${txtPrimary}`}>{pack.name}</div>
                      <p className={`text-xs ${txtMuted} mt-0.5`}>{pack.subtitle}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onTestVoicePack(pack.id, pack.sampleText)}
                        className={`min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap border ${
                          isTesting
                            ? "liquid-glass-active"
                            : inactiveBtnCls
                        }`}
                      >
                        <Play size={14} fill="currentColor" />
                        {isTesting ? "Đang đọc..." : "Nghe thử"}
                      </button>

                      {isDownloaded ? (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings((p) => ({ ...p, activeVoicePackId: pack.id }))
                          }
                          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap border ${
                            isActive
                              ? "liquid-glass-active"
                              : inactiveBtnCls
                          }`}
                        >
                          {isActive ? "Đang sử dụng" : "Chọn giọng này"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={Boolean(downloadingPackId)}
                          onClick={() => handleDownloadPack(pack.id)}
                          className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl liquid-glass-btn text-xs font-bold disabled:opacity-60 cursor-pointer whitespace-nowrap"
                        >
                          <Download size={14} />
                          {isDownloading ? `Đang tải ${downloadProgress}%` : "Tải gói"}
                        </button>
                      )}
                    </div>
                  </div>

                  {isDownloading && (
                    <div className={`mt-3 h-1.5 w-full rounded-full overflow-hidden ${isWhiteTheme ? "bg-indigo-100" : "bg-white/15"}`}>
                      <div
                        className={`h-full transition-all duration-150 ${isWhiteTheme ? "bg-indigo-600" : "bg-white"}`}
                        style={{ width: `${downloadProgress}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 6: Giao Diện */}
      {activeTab === "appearance" && (
        <div className="space-y-5">
          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <h3 className={`text-base font-bold ${txtPrimary} mb-3`}>Chủ đề & Màu nền Giao diện</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  ["vibrant", "Tím Lam Rực Rỡ", "#6D28D9 → #2563EB"],
                  ["deep", "Tím Đậm Hoàng Hôn", "#4C1D95 → #1D4ED8"],
                  ["cosmic", "Nền Tím Đêm Sâu", "#2E1065 → #1E3A8A"],
                  ["white", "Nền Trắng Thanh Lịch", "#FFFFFF → #E0E7FF"],
                ] as [ThemeIntensity, string, string][]
              ).map(([intensity, title, desc]) => {
                const active = settings.themeIntensity === intensity;
                return (
                  <button
                    key={intensity}
                    type="button"
                    onClick={() => onUpdateSettings((p) => ({ ...p, themeIntensity: intensity }))}
                    className={`min-h-[74px] p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? "liquid-glass-active"
                        : inactiveBtnCls
                    }`}
                  >
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <span
                        className="w-5 h-5 rounded-full border border-slate-300/80 shadow-sm shrink-0"
                        style={{
                          background:
                            intensity === "vibrant"
                              ? "linear-gradient(135deg, #6D28D9, #2563EB)"
                              : intensity === "deep"
                                ? "linear-gradient(135deg, #4C1D95, #1D4ED8)"
                                : intensity === "cosmic"
                                  ? "linear-gradient(135deg, #2E1065, #1E3A8A)"
                                  : "linear-gradient(135deg, #FFFFFF, #CBD5E1)",
                        }}
                      />
                      <span className="text-sm font-bold">{title}</span>
                    </div>
                    <div className="text-[11px] font-mono-tabular opacity-75">{desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <h3 className={`text-base font-bold ${txtPrimary} mb-1`}>Hiệu ứng thị giác 3D</h3>
            {toggleSwitch(
              "glass3DEffects",
              "Hiệu ứng kính 3D trong suốt nổi khối",
              "Bật lớp kính mờ khúc xạ ánh sáng và viền nổi khối trên toàn bộ icon và thẻ giao diện."
            )}
            {toggleSwitch(
              "soundwaveAnimations",
              "Hoạt ảnh dải sóng nhạc & Mic nhảy theo giọng nói",
              "Hiển thị dải sóng âm thanh gợn sóng và nốt nhạc 3D bay vòng khi trợ lý nghe hoặc nói."
            )}
          </div>
        </div>
      )}
    </div>
  );
};
        
