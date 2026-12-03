export type VoiceRegion = "south" | "north" | "central";
export type VoiceGender = "female" | "male";
export type SpeechRate = "slow" | "normal" | "fast";
export type VolumePreset = "whisper" | "normal" | "loud";
export type ThemeIntensity = "vibrant" | "deep" | "cosmic" | "white";
export type WeatherAlertMode = "rain_only" | "all_changes";

export type ScreenMode = "home" | "lockscreen" | "driving" | "background";
export type MainTab = "assistant" | "browser" | "notifications" | "history" | "settings";
export type DedicatedScreenMode = "web" | "products";
export type SettingsTab =
  | "ai"
  | "notifications"
  | "volume"
  | "voice"
  | "tts_packs"
  | "appearance";

export interface InstalledAppConfig {
  id: string;
  name: string;
  packageName: string;
  category: string;
  enabled: boolean;
  accentColor: string;
  isSystem?: boolean;
  iconDataUrl?: string;
}

export interface SmartFilterConfig {
  punctuationPauses: boolean;
  formatCurrency: boolean;
  spellPhoneNumbers: boolean;
  replaceLinks: boolean;
  translateEmojis: boolean;
  spellOtpCodes: boolean;
  summarizeLongMessages: boolean;
  longMessageThreshold: number;
}

export interface AssistantSettings {
  // Tab 1: Trợ lý AI
  assistantEnabled: boolean;
  assistantName: string;
  wakeWordEnabled: boolean;
  customWakePhrase: string;
  drivingMode: boolean;
  backgroundListening: boolean;
  lockScreenActivation: boolean;
  batterySaverFaceDown: boolean;
  deepSleepEnabled: boolean;
  deepSleepStartHour: number;
  deepSleepEndHour: number;
  floatingWidgetEnabled: boolean;

  // Tab 2: Đọc thông báo
  notificationReaderEnabled: boolean;
  senderOnlyPrivacy: boolean;
  askToReply: boolean;
  quietTimerEnabled: boolean;
  quietStartHour: number;
  quietEndHour: number;
  allowedHours: boolean[]; // length 24 (0..23)
  installedApps: InstalledAppConfig[];
  smartFilter: SmartFilterConfig;
  weatherAlertEnabled: boolean;
  weatherAlertMode: WeatherAlertMode;

  // Tab 3: Âm lượng riêng
  assistantVolume: number; // 0..100
  volumePreset: VolumePreset;
  mediaVolume: number; // 0..100
  autoDuckMusic: boolean;

  // Tab 4: Chọn giọng nói
  voiceGender: VoiceGender;
  voiceRegion: VoiceRegion;
  speechRate: SpeechRate;

  // Tab 5: Gói TTS riêng
  activeVoicePackId: string;
  downloadedPacks: string[];

  // Tab 6: Giao diện
  themeIntensity: ThemeIntensity;
  glass3DEffects: boolean;
  soundwaveAnimations: boolean;
}

export interface VoicePackItem {
  id: string;
  name: string;
  subtitle: string;
  sampleText: string;
  sizeMb: number;
  tag: string;
}

export interface ProductLinkItem {
  id: string;
  title: string;
  storeName: string;
  storeDomain: string;
  priceHint?: string;
  description: string;
  url: string;
  shopeeUrl?: string;
  isShopee?: boolean;
  imageUrl?: string;
  category?: string;
  isDirectSearch?: boolean;
}

export interface ProductSearchResult {
  query: string;
  createdAt: string;
  summaryText: string;
  items: ProductLinkItem[];
}

export interface EmbeddedBrowserState {
  isOpen: boolean;
  url: string;
  title: string;
  history: string[];
  historyIndex: number;
  reloadKey: number;
}

export interface ChatExternalLink {
  label: string;
  url: string;
  kind?: "youtube" | "shopee" | "web";
}

export interface ChatHistoryItem {
  id: string;
  role: "user" | "assistant";
  text: string;
  spokenText?: string;
  timestamp: string;
  intent?: string;
  voicePackId?: string;
  productLinks?: ProductLinkItem[];
  externalLink?: ChatExternalLink;
}

export interface IncomingNotificationItem {
  id: string;
  appId: string;
  appName: string;
  sender: string;
  rawContent: string;
  normalizedContent: string;
  timestamp: string;
  hour: number;
  wasRead: boolean;
  skipReason?: string;
  isLongMessage?: boolean;
  fullNormalizedContent?: string;
  repliedText?: string;
}

export interface ReminderItem {
  id: string;
  time: string;
  text: string;
  createdAt: string;
  completed: boolean;
}

export interface WeatherForecastHour {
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
  hourly: WeatherForecastHour[];
}

export interface ContactMatch {
  name: string;
  number: string;
  label?: string;
}

export interface ContactDisambiguationRequest {
  action: "call" | "sms";
  query: string;
  smsBody?: string;
  matches: ContactMatch[];
}

export interface PermissionState {
  microphone: boolean;
  notificationAccess: boolean;
  backgroundService: boolean;
  lockScreenOverlay: boolean;
  installedAppsQuery: boolean;
  location: boolean;
  contacts: boolean;
}
