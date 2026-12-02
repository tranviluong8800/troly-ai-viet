export type VoiceRegion = "south" | "north" | "central";
export type VoiceGender = "female" | "male";
export type SpeechRate = "slow" | "normal" | "fast";
export type VolumePreset = "whisper" | "normal" | "loud";
export type ScreenMode = "home" | "lockscreen" | "driving" | "background";
export type MainTab = "assistant" | "notifications" | "history" | "settings";
export type SettingsTab =
  | "ai"
  | "notifications"
  | "volume"
  | "voice"
  | "advanced"
  | "appearance";
export type WeatherAlertMode = "all_changes" | "rain_only" | "severe_only";
export type ThemeIntensity = "vibrant" | "deep" | "cosmic";

export interface VoicePack {
  id: string;
  name: string;
  tagline: string;
  description: string;
  sampleText: string;
  badge: string;
}

export interface MonitoredAppConfig {
  id: string;
  name: string;
  packageName: string;
  enabled: boolean;
  category: "chat" | "social" | "system" | "mail";
}

export interface SmartFilterSettings {
  punctuationPauses: boolean;
  formatCurrency: boolean;
  spellPhoneNumbers: boolean;
  replaceLinks: boolean;
  translateEmojis: boolean;
  spellOtpCodes: boolean;
  summarizeLongMessages: boolean;
}

export interface AssistantSettings {
  assistantName: string;
  customWakePhrase: string;
  assistantEnabled: boolean;
  wakeWordEnabled: boolean;
  lockScreenActivation: boolean;
  backgroundListening: boolean;
  batterySaverFaceDown: boolean;
  deepSleepEnabled: boolean;
  deepSleepStartHour: number;
  deepSleepEndHour: number;
  drivingMode: boolean;

  notificationReaderEnabled: boolean;
  senderOnlyPrivacy: boolean;
  askToReply: boolean;
  quietTimerEnabled: boolean;
  quietStartHour: number;
  quietEndHour: number;
  weatherAlertEnabled: boolean;
  weatherAlertMode: WeatherAlertMode;
  allowedHours: boolean[];
  installedApps: MonitoredAppConfig[];
  smartFilter: SmartFilterSettings;

  assistantVolume: number;
  mediaVolume: number;
  volumePreset: VolumePreset;
  autoDuckMusic: boolean;

  voiceGender: VoiceGender;
  voiceRegion: VoiceRegion;
  activeVoicePackId: string;
  speechRate: SpeechRate;

  floatingWidgetEnabled: boolean;
  glass3DEffects: boolean;
  soundwaveAnimations: boolean;
  themeIntensity: ThemeIntensity;
}

export interface ProductLinkItem {
  id: string;
  title: string;
  storeName: string;
  storeDomain: string;
  url: string;
  priceHint?: string;
  description: string;
}

export interface ProductSearchResult {
  query: string;
  summaryText: string;
  items: ProductLinkItem[];
  source: "ai" | "fallback";
}

export interface EmbeddedBrowserState {
  isOpen: boolean;
  url: string;
  title: string;
  history: string[];
  historyIndex: number;
  reloadKey: number;
}

export interface ChatHistoryItem {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  intent?: string;
  voicePackId?: string;
  productLinks?: ProductLinkItem[];
}

export interface IncomingNotificationItem {
  id: string;
  appId: string;
  appName: string;
  sender: string;
  rawContent: string;
  normalizedContent: string;
  fullNormalizedContent?: string;
  isLongMessage?: boolean;
  timestamp: string;
  hourOfDay: number;
  repliedText?: string;
  wasSilencedReason?: string;
}

export interface ReminderItem {
  id: string;
  time: string;
  text: string;
  createdAt: string;
  completed: boolean;
}

export interface HourlyWeatherPoint {
  hour: number;
  isoTime: string;
  tempC: number;
  condition: string;
  category: "rain" | "storm" | "hot" | "cold" | "cloudy" | "sunny";
  humidity: number;
  windKmh: number;
  rainChance: number;
}

export interface WeatherForecastData {
  locationName: string;
  lat: number;
  lon: number;
  provider: string;
  updatedAt: string;
  current: {
    tempC: number;
    condition: string;
    category: "rain" | "storm" | "hot" | "cold" | "cloudy" | "sunny";
    humidity: number;
    windKmh: number;
    rainChance: number;
  };
  hourly: HourlyWeatherPoint[];
}

export interface PermissionState {
  microphone: boolean;
  notificationAccess: boolean;
  backgroundService: boolean;
  lockScreenOverlay: boolean;
  installedAppsQuery: boolean;
  location: boolean;
}
