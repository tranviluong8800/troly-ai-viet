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
                      <option key={h} value={h}>{String(h).
                        
