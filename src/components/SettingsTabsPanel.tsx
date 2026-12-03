import React, { useState } from "react";
import { CloudRain, Check, Download, Play, Square, Volume2, Music, Sparkles, Sliders, Sun, MapPin } from "lucide-react";
import {
  AssistantSettings,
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

interface SettingsTabsPanelProps {
  settings: AssistantSettings;
  activeTab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  onUpdateSettings: (updater: (prev: AssistantSettings) => AssistantSettings) => void;
  onTestVoicePack: (packId: string, sampleText: string) => void;
  testingPackId: string | null;
  isMusicPlaying: boolean;
  onToggleMusic: () => void;
  isFaceDownSimulated: boolean;
  onToggleFaceDown: () => void;
  weatherData: WeatherForecastData | null;
  onSpeakTodayWeather: () => void;
  onTestWeatherOneHourAlert: (scenario?: "rain" | "hot" | "cold" | "storm") => void;
  onRequestLocation: () => void;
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
  isMusicPlaying,
  onToggleMusic,
  isFaceDownSimulated,
  onToggleFaceDown,
  weatherData,
  onSpeakTodayWeather,
  onTestWeatherOneHourAlert,
  onRequestLocation,
}) => {
  const [downloadingPackId, setDownloadingPackId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [filterTestInput, setFilterTestInput] = useState<string>(
    "Bạn nhận được 5.000.000đ. Mã OTP 123456. Gọi 0795678923 😂 https://bank.vn/xac-thuc"
  );

  const toggleSwitch = (
    key: keyof AssistantSettings,
    label: string,
    description: string
  ) => {
    const val = Boolean(settings[key]);
    return (
      <div className="flex items-center justify-between gap-4 py-3.5 border-b border-white/10 last:border-b-0">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white">{label}</div>
          <p className="text-xs text-white/70 mt-0.5 leading-relaxed">{description}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={val}
          aria-label={label}
          onClick={() =>
            onUpdateSettings((prev) => ({ ...prev, [key]: !prev[key] }))
          }
          className={`relative shrink-0 w-14 h-8 rounded-full transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            val ? "bg-white text-violet-900" : "bg-white/20"
          }`}
        >
          <span
            className={`absolute top-1 left-1 w-6 h-6 rounded-full transition-transform duration-200 shadow-md ${
              val
                ? "translate-x-6 bg-gradient-to-br from-violet-600 to-blue-600"
                : "translate-x-0 bg-white/80"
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
      {/* 6 Separate Settings Tabs Navigation */}
      <div
        role="tablist"
        aria-label="Danh mục cài đặt"
        className="grid grid-cols-3 sm:grid-cols-6 gap-2 p-1.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xl"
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
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 px-2 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? "bg-white text-violet-900 shadow-lg"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={20} className={active ? "drop-shadow-sm" : "opacity-90"} />
              <span className="truncate max-w-full">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Cài đặt Trợ Lý AI riêng */}
      {activeTab === "ai" && (
        <div className="space-y-5">
          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <h3 className="text-base font-bold text-white mb-4">Định danh & Từ đánh thức</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="assistant-name-input" className="block text-xs font-medium text-white/80 mb-1.5">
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
                  className="w-full h-11 px-3.5 rounded-xl bg-white/10 border border-white/25 text-white placeholder-white/40 text-sm focus:outline-none focus:ring-2 focus:ring-white/60"
                />
              </div>
              <div>
                <label htmlFor="wake-phrase-input" className="block text-xs font-medium text-white/80 mb-1.5">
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
                  className="w-full h-11 px-3.5 rounded-xl bg-white/10 border border-white/25 text-white placeholder-white/40 text-sm focus:outline-none focus:ring-2 focus:ring-white/60"
                />
              </div>
            </div>
            <p className="text-xs text-white/75 mt-3">
              Hệ thống nhận diện cả 2 cụm từ: <strong className="text-white">"{settings.customWakePhrase}"</strong> và{" "}
              <strong className="text-white">"Này {settings.assistantName || "trợ lý"}"</strong> không cần bấm nút.
            </p>
          </div>

          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <h3 className="text-base font-bold text-white mb-1">Vận hành thông minh & Tiết kiệm pin</h3>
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
              "Widget nút tròn tím 3D nổi trên màn hình",
              "Hiển thị bong bóng 3D nổi đè lên mọi ứng dụng khác để bấm là nói ngay."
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
              <div className="mt-3 p-4 rounded-2xl bg-black/25 border border-white/15 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="deep-sleep-start" className="block text-xs font-medium text-white/80 mb-1">
                      Giờ bắt đầu ngủ sâu
                    </label>
                    <select
                      id="deep-sleep-start"
                      value={settings.deepSleepStartHour}
                      onChange={(e) =>
                        onUpdateSettings((p) => ({ ...p, deepSleepStartHour: Number(e.target.value) }))
                      }
                      className="w-full h-10 px-3 rounded-xl bg-violet-950/90 border border-white/25 text-white text-sm font-mono-tabular"
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>
                          {String(h).padStart(2, "0")}:00
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="deep-sleep-end" className="block text-xs font-medium text-white/80 mb-1">
                      Giờ thức dậy hoạt động lại
                    </label>
                    <select
                      id="deep-sleep-end"
                      value={settings.deepSleepEndHour}
                      onChange={(e) =>
                        onUpdateSettings((p) => ({ ...p, deepSleepEndHour: Number(e.target.value) }))
                      }
                      className="w-full h-10 px-3 rounded-xl bg-violet-950/90 border border-white/25 text-white text-sm font-mono-tabular"
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>
                          {String(h).padStart(2, "0")}:00
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="text-xs text-blue-200 leading-relaxed">
                  Lịch ngủ sâu: <strong className="text-white font-mono-tabular">{String(settings.deepSleepStartHour).padStart(2, "0")}:00</strong> đến{" "}
                  <strong className="text-white font-mono-tabular">{String(settings.deepSleepEndHour).padStart(2, "0")}:00</strong>. Toàn bộ dịch vụ đánh thức & đọc thông báo sẽ tự ngắt hoàn toàn trong khung giờ này.
                </p>
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">Kiểm tra cảm biến úp máy</div>
                <div className="text-xs text-white/70">Mô phỏng trạng thái bỏ túi hoặc úp màn hình xuống bàn</div>
              </div>
              <button
                type="button"
                onClick={onToggleFaceDown}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isFaceDownSimulated
                    ? "bg-amber-300 text-slate-950 shadow-md"
                    : "bg-white/15 text-white border border-white/25 hover:bg-white/25"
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
            <h3 className="text-base font-bold text-white mb-1">Quyền đọc & Chế độ riêng tư</h3>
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
              <div className="mt-3 grid grid-cols-2 gap-3 p-3 rounded-2xl bg-white/10">
                <div>
                  <label className="text-xs text-white/80 block mb-1">Bắt đầu im lặng (giờ)</label>
                  <select
                    value={settings.quietStartHour}
                    onChange={(e) =>
                      onUpdateSettings((p) => ({ ...p, quietStartHour: Number(e.target.value) }))
                    }
                    className="w-full h-10 px-3 rounded-xl bg-violet-950/90 border border-white/25 text-white text-sm"
                  >
                    {Array.from({ length: 24 }, (_, h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, "0")}:00
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-white/80 block mb-1">Kết thúc im lặng (giờ)</label>
                  <select
                    value={settings.quietEndHour}
                    onChange={(e) =>
                      onUpdateSettings((p) => ({ ...p, quietEndHour: Number(e.target.value) }))
                    }
                    className="w-full h-10 px-3 rounded-xl bg-violet-950/90 border border-white/25 text-white text-sm"
                  >
                    {Array.from({ length: 24 }, (_, h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, "0")}:00
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-base font-bold text-white">Chọn khung giờ cho phép đọc (00h – 23h)</h3>
                <p className="text-xs text-white/70">Chạm từng ô giờ để bật/tắt đọc thông báo & cảnh báo thời tiết theo khung giờ</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setQuickHours("all")}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                >
                  Cả ngày
                </button>
                <button
                  type="button"
                  onClick={() => setQuickHours("day")}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                >
                  07h–21h
                </button>
                <button
                  type="button"
                  onClick={() => setQuickHours("work")}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                >
                  Giờ HC
                </button>
                <button
                  type="button"
                  onClick={() => setQuickHours("none")}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                >
                  Tắt hết
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
              {settings.allowedHours.map((enabled, hour) => (
                <button
                  key={hour}
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => {
                      const next = [...prev.allowedHours];
                      next[hour] = !next[hour];
                      return { ...prev, allowedHours: next };
                    })
                  }
                  className={`h-11 rounded-xl text-xs font-semibold font-mono-tabular transition-all cursor-pointer border ${
                    enabled
                      ? "bg-white text-violet-950 border-white shadow-sm"
                      : "bg-white/10 text-white/60 border-white/15 hover:bg-white/15"
                  }`}
                >
                  {String(hour).padStart(2, "0")}h
                </button>
              ))}
            </div>
          </div>

          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <h3 className="text-base font-bold text-white mb-3">Ứng dụng được phép đọc thông báo</h3>
            <div className="space-y-2.5">
              {settings.installedApps.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/10 border border-white/10"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{app.name}</div>
                    <div className="text-xs text-white/65 truncate font-mono">{app.packageName}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={app.enabled}
                    onClick={() =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        installedApps: prev.installedApps.map((item) =>
                          item.id === app.id ? { ...item, enabled: !item.enabled } : item
                        ),
                      }))
                    }
                    className={`relative shrink-0 w-12 h-7 rounded-full transition-colors cursor-pointer ${
                      app.enabled ? "bg-white" : "bg-white/20"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full transition-transform ${
                        app.enabled
                          ? "translate-x-5 bg-gradient-to-br from-violet-600 to-blue-600"
                          : "translate-x-0 bg-white/80"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <h3 className="text-base font-bold text-white">Bộ lọc thông minh cho tiếng Việt</h3>
            </div>
            <p className="text-xs text-white/70 mb-3">
              Chuẩn hóa số tiền, số điện thoại, mã OTP, emoji, đường link và ngắt nhịp tự nhiên trước khi đọc.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
              {(
                [
                  ["punctuationPauses", "Ngắt nhịp dấu câu tự nhiên"],
                  ["formatCurrency", "Đọc số tiền VNĐ dễ hiểu"],
                  ["spellPhoneNumbers", "Đọc từng số điện thoại"],
                  ["replaceLinks", "Thay URL dài bằng 'có kèm đường link'"],
                  ["translateEmojis", "Đọc cảm xúc thay vì ký tự lạ"],
                  ["spellOtpCodes", "Đọc từng số mã OTP"],
                  ["summarizeLongMessages", "Tóm tắt khi tin nhắn quá dài (>120 ký tự)"],
                ] as const
              ).map(([key, label]) => {
                const checked = settings.smartFilter[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        smartFilter: {
                          ...prev.smartFilter,
                          [key]: !prev.smartFilter[key],
                        },
                      }))
                    }
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-left text-xs font-medium border transition-all cursor-pointer ${
                      checked
                        ? "bg-white/20 border-white/40 text-white"
                        : "bg-white/5 border-white/10 text-white/60"
                    }`}
                  >
                    <span>{label}</span>
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                        checked ? "bg-white text-violet-900" : "bg-white/15 text-transparent"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="p-3.5 rounded-2xl bg-black/25 border border-white/15 space-y-2.5">
              <label className="block text-xs font-semibold text-white/80">
                Thử nghiệm văn bản đầu vào:
              </label>
              <input
                type="text"
                value={filterTestInput}
                onChange={(e) => setFilterTestInput(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-white/10 border border-white/20 text-white text-xs"
              />
              <div className="text-xs text-emerald-200 leading-relaxed">
                <strong className="text-white">Văn bản sau chuẩn hóa:</strong> {filterPreview.spokenText}
              </div>
            </div>
          </div>

          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <CloudRain className="w-5 h-5 text-sky-300" />
                <div>
                  <h3 className="text-base font-bold text-white">Cảnh báo thời tiết trước 1 tiếng</h3>
                  <p className="text-xs text-white/70">Tự động báo trước khi mưa, mưa giông hoặc nắng/lạnh đột ngột</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onRequestLocation}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Cập nhật vị trí</span>
              </button>
            </div>

            {toggleSwitch(
              "weatherAlertEnabled",
              "Bật cảnh báo thời tiết tự động trước 1 tiếng",
              "Kiểm tra dự báo giờ kế tiếp và đọc cảnh báo qua giọng nói."
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              {(
                [
                  ["all_changes", "Mọi biến động (Mưa / Nắng gắt / Lạnh)"],
                  ["rain_only", "Chỉ báo khi sắp có mưa / giông"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, weatherAlertMode: mode }))
                  }
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    settings.weatherAlertMode === mode
                      ? "bg-white text-violet-950 border-white"
                      : "bg-white/10 text-white/80 border-white/20 hover:bg-white/15"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {weatherData && (
              <div className="mt-4 p-3.5 rounded-2xl bg-black/25 border border-white/15 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-white/90 space-y-0.5">
                  <div className="font-bold text-sm text-white">
                    {weatherData.locationName} · {weatherData.currentTemp}°C · {weatherData.condition}
                  </div>
                  <div className="text-white/75">
                    Giờ tới ({weatherData.nextHourLabel}): {weatherData.nextHourTemp}°C · Khả năng mưa {weatherData.rainProbability}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSpeakTodayWeather}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-violet-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Đọc thời tiết hôm nay</span>
                </button>
              </div>
            )}

            <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onTestWeatherOneHourAlert("rain")}
                className="px-3 py-1.5 rounded-xl bg-sky-500/25 hover:bg-sky-500/35 border border-sky-300/30 text-xs font-semibold text-white cursor-pointer"
              >
                Test báo mưa 1h
              </button>
              <button
                type="button"
                onClick={() => onTestWeatherOneHourAlert("storm")}
                className="px-3 py-1.5 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/35 border border-indigo-300/30 text-xs font-semibold text-white cursor-pointer"
              >
                Test mưa giông 1h
              </button>
              <button
                type="button"
                onClick={() => onTestWeatherOneHourAlert("hot")}
                className="px-3 py-1.5 rounded-xl bg-amber-500/25 hover:bg-amber-500/35 border border-amber-300/30 text-xs font-semibold text-white cursor-pointer"
              >
                Test nắng gắt 1h
              </button>
              <button
                type="button"
                onClick={() => onTestWeatherOneHourAlert("cold")}
                className="px-3 py-1.5 rounded-xl bg-cyan-500/25 hover:bg-cyan-500/35 border border-cyan-300/30 text-xs font-semibold text-white cursor-pointer"
              >
                Test trời lạnh 1h
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Cài đặt Âm Lượng & Auto-Ducking độc lập */}
      {activeTab === "volume" && (
        <div className="space-y-5">
          <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <div className="flex items-center gap-2 mb-3">
              <Sliders className="w-5 h-5 text-violet-200" />
              <div>
                <h3 className="text-base font-bold text-white">Mức âm lượng nhanh</h3>
                <p className="text-xs text-white/70">Chuyển nhanh giữa nói thầm ban đêm, cân bằng hoặc lớn rõ</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  ["whisper", "Nói thầm (25%)"],
                  ["balanced", "Cân bằng (65%)"],
                  ["loud", "To rõ (100%)"],
                ] as const
              ).map(([preset, label]) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setVolumePreset(preset)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    settings.volumePreset === preset
                      ? "bg-white text-violet-950 border-white shadow-md"
                      : "bg-white/10 text-white/85 border-white/20 hover:bg-white/20"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className={`rounded-3xl p-5 space-y-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="assistant-volume-slider" className="text-sm font-semibold text-white flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-emerald-300" />
                  <span>Âm lượng giọng nói Trợ lý (Độc lập)</span>
                </label>
                <span className="text-sm font-bold text-white font-mono-tabular">
                  {settings.assistantVolume}%
                </span>
              </div>
              <input
                id="assistant-volume-slider"
                type="range"
                min={0}
                max={100}
                value={settings.assistantVolume}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    assistantVolume: Number(e.target.value),
                  }))
                }
                className="w-full accent-white cursor-pointer"
              />
              <p className="text-xs text-white/65 mt-1">
                Không làm thay đổi mức âm lượng nhạc nền khi bạn chỉnh thanh này.
              </p>
            </div>

            <div className="pt-4 border-t border-white/10">
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="media-volume-slider" className="text-sm font-semibold text-white flex items-center gap-2">
                  <Music className="w-4 h-4 text-pink-300" />
                  <span>Âm lượng nhạc / Media</span>
                </label>
                <span className="text-sm font-bold text-white font-mono-tabular">
                  {settings.mediaVolume}%
                </span>
              </div>
              <input
                id="media-volume-slider"
                type="range"
                min={0}
                max={100}
                value={settings.mediaVolume}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    mediaVolume: Number(e.target.value),
                  }))
                }
                className="w-full accent-white cursor-pointer"
              />
            </div>

            <div className="pt-2">
              {toggleSwitch(
                "autoDuckMusic",
                "Tự động giảm nhỏ nhạc khi Trợ lý đang nói",
                "Tự hạ âm lượng nhạc/video tạm thời để nghe rõ giọng đọc, nói xong sẽ trả lại bình thường."
              )}
            </div>

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">Nhạc nền thử nghiệm Auto-Ducking</div>
                <div className="text-xs text-white/70">Bật nhạc mẫu rồi bấm đọc thông báo hoặc nghe thử để kiểm tra</div>
              </div>
              <button
                type="button"
                onClick={onToggleMusic}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                  isMusicPlaying
                    ? "bg-rose-400 text-slate-950 font-bold"
                    : "bg-white/15 hover:bg-white/25 text-white border border-white/25"
                }`}
              >
                <Music className="w-4 h-4" />
                <span>{isMusicPlaying ? "Tắt nhạc nền" : "Bật nhạc nền"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Cài đặt Giọng Nói */}
      {activeTab === "voice" && (
        <div className={`rounded-3xl p-5 space-y-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
          <div>
            <h3 className="text-base font-bold text-white mb-2.5">Giới tính giọng đọc</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  ["female", "Giọng Nữ"],
                  ["male", "Giọng Nam"],
                ] as [VoiceGender, string][]
              ).map(([gender, label]) => (
                <button
                  key={gender}
                  type="button"
                  onClick={() => onUpdateSettings((prev) => ({ ...prev, voiceGender: gender }))}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border cursor-pointer ${
                    settings.voiceGender === gender
                      ? "bg-white text-violet-950 border-white shadow-md"
                      : "bg-white/10 text-white/85 border-white/20 hover:bg-white/20"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10">
            <h3 className="text-base font-bold text-white mb-2.5">Vùng miền giọng tiếng Việt</h3>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  ["north", "Miền Bắc"],
                  ["central", "Miền Trung"],
                  ["south", "Miền Nam"],
                ] as [VoiceRegion, string][]
              ).map(([region, label]) => (
                <button
                  key={region}
                  type="button"
                  onClick={() => onUpdateSettings((prev) => ({ ...prev, voiceRegion: region }))}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer ${
                    settings.voiceRegion === region
                      ? "bg-white text-violet-950 border-white shadow-md"
                      : "bg-white/10 text-white/85 border-white/20 hover:bg-white/20"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10">
            <h3 className="text-base font-bold text-white mb-2.5">Tốc độ nói</h3>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  ["slow", "Chậm (0.85x)"],
                  ["normal", "Bình thường (1.0x)"],
                  ["fast", "Nhanh (1.2x)"],
                ] as [SpeechRate, string][]
              ).map(([rate, label]) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onUpdateSettings((prev) => ({ ...prev, speechRate: rate }))}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer ${
                    settings.speechRate === rate
                      ? "bg-white text-violet-950 border-white shadow-md"
                      : "bg-white/10 text-white/85 border-white/20 hover:bg-white/20"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
            <div className="text-xs text-white/75">
              Nghe thử cấu hình giọng hiện tại của <strong className="text-white">{settings.assistantName || "Trợ lý AI"}</strong>
            </div>
            <button
              type="button"
              onClick={() =>
                onTestVoicePack(
                  settings.activeVoicePackId,
                  `Xin chào, tôi là ${settings.assistantName || "Trợ lý AI Việt"}. Giọng đọc hiện tại đã sẵn sàng hỗ trợ bạn.`
                )
              }
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-violet-950 text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0"
            >
              {testingPackId === settings.activeVoicePackId ? (
                <>
                  <Square className="w-3.5 h-3.5" />
                  <span>Dừng đọc</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Nghe thử giọng</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Tab 5: Gói giọng TTS mở rộng */}
      {activeTab === "tts_packs" && (
        <div className="space-y-4">
          {VOICE_PACKS.map((pack) => {
            const isDownloaded = settings.downloadedPacks.includes(pack.id);
            const isActive = settings.activeVoicePackId === pack.id;
            const isDownloading = downloadingPackId === pack.id;
            const isTesting = testingPackId === pack.id;

            return (
              <div
                key={pack.id}
                className={`rounded-3xl p-5 border transition-all ${
                  isActive
                    ? "border-white/60 bg-white/15"
                    : "border-white/15 bg-white/10"
                } ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm sm:text-base font-bold text-white">{pack.name}</h4>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/15 text-white/90">
                        {pack.sizeLabel}
                      </span>
                      {isActive && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-300 text-slate-950">
                          Đang chọn
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-white/75 leading-relaxed">{pack.description}</p>
                    <p className="text-xs text-white/60 italic pt-1">"{pack.sampleText}"</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onTestVoicePack(pack.id, pack.sampleText)}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      {isTesting ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isTesting ? "Dừng" : "Nghe thử"}</span>
                    </button>

                    {isDownloaded ? (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            activeVoicePackId: pack.id,
                            voiceGender: pack.gender,
                            voiceRegion: pack.region,
                          }))
                        }
                        className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                          isActive
                            ? "bg-emerald-300 text-slate-950"
                            : "bg-white text-violet-950 hover:bg-white/90"
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{isActive ? "Đang dùng" : "Kích hoạt"}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={Boolean(downloadingPackId)}
                        onClick={() => handleDownloadPack(pack.id)}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white text-violet-950 hover:bg-white/90 disabled:opacity-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{isDownloading ? `${downloadProgress}%` : "Tải gói"}</span>
                      </button>
                    )}
                  </div>
                </div>

                {isDownloading && (
                  <div className="mt-3 w-full h-2 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-violet-400 to-sky-300 transition-all duration-150"
                      style={{ width: `${downloadProgress}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 6: Cài đặt Giao Diện 3D Liquid Glass */}
      {activeTab === "appearance" && (
        <div className={`rounded-3xl p-5 space-y-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
          <div>
            <h3 className="text-base font-bold text-white mb-1">Hiệu ứng kính 3D Liquid Glass</h3>
            <p className="text-xs text-white/70 mb-3">
              Điều chỉnh độ bóng kính và chiều sâu hiển thị trên toàn bộ ứng dụng
            </p>
            {toggleSwitch(
              "glass3DEffects",
              "Bật hiệu ứng kính nổi 3D (Liquid Glass)",
              "Tạo lớp phủ kính mờ, ánh sáng phản chiếu và chiều sâu cho các thẻ chức năng."
            )}
          </div>

          <div className="pt-4 border-t border-white/10">
            <h3 className="text-base font-bold text-white mb-2.5">Cường độ hiệu ứng giao diện</h3>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  ["subtle", "Nhẹ nhàng"],
                  ["balanced", "Cân bằng"],
                  ["vivid", "Rực rỡ 3D"],
                ] as [ThemeIntensity, string][]
              ).map(([intensity, label]) => (
                <button
                  key={intensity}
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, themeIntensity: intensity }))
                  }
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer ${
                    settings.themeIntensity === intensity
                      ? "bg-white text-violet-950 border-white shadow-md"
                      : "bg-white/10 text-white/85 border-white/20 hover:bg-white/20"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
