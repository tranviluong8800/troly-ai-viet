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
                  
