import { AssistantSettings, IncomingNotificationItem, InstalledAppConfig, VoicePackItem } from "../types/assistant";

// On Android APK, apps are dynamically scanned from PackageManager (no hardcoded fake/bank apps).
export const INSTALLED_APPS_DEFAULT: InstalledAppConfig[] = [];

// Minimal fallback only for Desktop/Web browser preview where PackageManager is unavailable.
export const WEB_PREVIEW_APPS_FALLBACK: InstalledAppConfig[] = [
  { id: "zalo", name: "Zalo", packageName: "com.zing.zalo", category: "Nhắn tin", enabled: true, accentColor: "#3B82F6", isSystem: false },
  { id: "messenger", name: "Messenger", packageName: "com.facebook.orca", category: "Nhắn tin", enabled: true, accentColor: "#8B5CF6", isSystem: false },
  { id: "facebook", name: "Facebook", packageName: "com.facebook.katana", category: "Mạng xã hội", enabled: true, accentColor: "#2563EB", isSystem: false },
  { id: "sms", name: "Tin nhắn SMS", packageName: "com.android.mms", category: "Hệ thống", enabled: true, accentColor: "#6366F1", isSystem: true },
  { id: "gmail", name: "Gmail", packageName: "com.google.android.gm", category: "Email", enabled: false, accentColor: "#EF4444", isSystem: true },
  { id: "telegram", name: "Telegram", packageName: "org.telegram.messenger", category: "Nhắn tin", enabled: false, accentColor: "#0EA5E9", isSystem: false },
];

export const VOICE_PACKS: VoicePackItem[] = [
  {
    id: "chau-tinh-tri",
    name: "Giọng hài phong cách Châu Tinh Trì",
    subtitle: "Hài hước tấu hài, nhấn nhá duyên dáng lồng tiếng xưa",
    sampleText: "Ây da đại ca, tôi là trợ lý AI giọng hài phong cách Châu Tinh Trì, chuyện gì cứ để tôi lo nhé!",
    sizeMb: 42,
    tag: "Phổ biến",
  },
  {
    id: "nghiem-tuc",
    name: "Giọng nghiêm túc",
    subtitle: "Chuẩn mực, điềm tĩnh, rành mạch cho công việc",
    sampleText: "Xin chào, tôi là trợ lý giọng nghiêm túc, sẵn sàng hỗ trợ công việc và đọc thông báo cho bạn.",
    sizeMb: 28,
    tag: "Công việc",
  },
  {
    id: "ngot-ngao",
    name: "Giọng ngọt ngào",
    subtitle: "Dịu dàng, ấm áp, truyền cảm và thân thiện",
    sampleText: "Xin chào bạn thân mến, tôi là trợ lý giọng ngọt ngào, luôn lắng nghe và hỗ trợ bạn mỗi ngày.",
    sizeMb: 34,
    tag: "Mặc định",
  },
  {
    id: "mc",
    name: "Giọng MC",
    subtitle: "Tròn vành rõ chữ, tràn đầy năng lượng sân khấu",
    sampleText: "Xin kính chào quý vị và các bạn! Tôi là trợ lý giọng MC truyền hình đầy năng lượng của bạn.",
    sizeMb: 36,
    tag: "Chuyên nghiệp",
  },
  {
    id: "robot-vui-ve",
    name: "Giọng robot vui vẻ",
    subtitle: "Nhí nhảnh, thông minh, vui nhộn không khô khan",
    sampleText: "Bíp bíp! Xin chào chủ nhân, hệ thống trợ lý rô bốt vui vẻ đã sẵn sàng nhận lệnh.",
    sizeMb: 24,
    tag: "Giải trí",
  },
  {
    id: "ong-chu-mien-tay",
    name: "Giọng ông chú miền Tây",
    subtitle: "Hào sảng, chân chất, mộc mạc đậm chất Nam Bộ",
    sampleText: "Trời ơi chuyện nhỏ xíu à cháu, để chú miền Tây lo phụ cho nghen!",
    sizeMb: 39,
    tag: "Miền Tây",
  },
  {
    id: "tre-con",
    name: "Giọng trẻ con",
    subtitle: "Trong trẻo, hồn nhiên, lanh lợi và dễ thương",
    sampleText: "Dạ em chào anh chị ạ! Có gì cần tìm hay cần đọc tin nhắn cứ gọi em liền nha!",
    sizeMb: 31,
    tag: "Đáng yêu",
  },
  {
    id: "thay-giao",
    name: "Giọng thầy giáo",
    subtitle: "Ân cần, rõ ràng, tốc độ vừa phải dễ tiếp thu",
    sampleText: "Chào em, thầy là trợ lý giọng nói, hôm nay chúng ta cùng kiểm tra lịch trình và tin nhắn nhé.",
    sizeMb: 33,
    tag: "Học tập",
  },
  {
    id: "hai-mien-nam",
    name: "Giọng hài miền Nam",
    subtitle: "Hoạt ngôn, tươi vui, bắt nhịp tự nhiên Sài Gòn",
    sampleText: "Hello bạn hiền, bữa nay cần mở nhạc hay săn đồ đẹp trên Shopee thì cứ nói tui nha!",
    sizeMb: 38,
    tag: "Vui nhộn",
  },
];

// Default 24 hours: 7h..21h enabled
export const DEFAULT_ALLOWED_HOURS: boolean[] = Array.from({ length: 24 }, (_, hour) => hour >= 7 && hour <= 21);

export const DEFAULT_SETTINGS: AssistantSettings = {
  assistantEnabled: true,
  assistantName: "Trợ lý",
  wakeWordEnabled: true,
  customWakePhrase: "Hey trợ lý",
  drivingMode: false,
  backgroundListening: true,
  lockScreenActivation: true,
  batterySaverFaceDown: true,
  deepSleepEnabled: false,
  deepSleepStartHour: 23,
  deepSleepEndHour: 6,
  floatingWidgetEnabled: true,

  notificationReaderEnabled: true,
  senderOnlyPrivacy: false,
  askToReply: true,
  quietTimerEnabled: false,
  quietStartHour: 22,
  quietEndHour: 6,
  allowedHours: DEFAULT_ALLOWED_HOURS,
  installedApps: INSTALLED_APPS_DEFAULT,
  smartFilter: {
    punctuationPauses: true,
    formatCurrency: true,
    spellPhoneNumbers: true,
    replaceLinks: true,
    translateEmojis: true,
    spellOtpCodes: true,
    summarizeLongMessages: true,
    longMessageThreshold: 120,
  },
  weatherAlertEnabled: true,
  weatherAlertMode: "all_changes",

  assistantVolume: 75,
  volumePreset: "normal",
  mediaVolume: 65,
  autoDuckMusic: true,

  voiceGender: "female",
  voiceRegion: "south",
  speechRate: "normal",

  activeVoicePackId: "ngot-ngao",
  downloadedPacks: ["ngot-ngao", "nghiem-tuc"],

  themeIntensity: "vibrant",
  glass3DEffects: true,
  soundwaveAnimations: true,
};

export interface SampleNotificationTemplate {
  id: string;
  label: string;
  appId: string;
  appName: string;
  sender: string;
  rawContent: string;
}

export const SAMPLE_NOTIFICATIONS: SampleNotificationTemplate[] = [
  {
    id: "zalo-mom",
    label: "Tin nhắn Zalo của Mẹ",
    appId: "com.zing.zalo",
    appName: "Zalo",
    sender: "Mẹ",
    rawContent: "Con ơi tối nay về ăn cơm sớm nha ❤️ nhớ gọi số 0795678923 cho cậu Tư trước khi ghé 😂",
  },
  {
    id: "facebook-post",
    label: "Thông báo Facebook",
    appId: "com.facebook.katana",
    appName: "Facebook",
    sender: "Lan Anh",
    rawContent: "Lan Anh đã nhắc đến bạn trong một bình luận: Cuối tuần này đi cà phê không bạn ơi?",
  },
  {
    id: "otp-sms",
    label: "Mã OTP tin nhắn SMS",
    appId: "com.android.mms",
    appName: "Tin nhắn SMS",
    sender: "Tin nhắn hệ thống",
    rawContent: "Mã OTP 123456 để xác thực giao dịch 50.000đ. Tuyệt đối không chia sẻ!",
  },
  {
    id: "messenger-link",
    label: "Messenger kèm Link + Icon",
    appId: "com.facebook.orca",
    appName: "Messenger",
    sender: "Minh Tuấn",
    rawContent: "Ê xem gấp cái này đi hay lắm 😂 https://example.com/du-an-moi-2026 😡 nhớ trả lời liền nha!",
  },
  {
    id: "long-message",
    label: "Tin nhắn dài cần tóm tắt",
    appId: "com.zing.zalo",
    appName: "Zalo",
    sender: "Mẹ",
    rawContent:
      "Con nhớ mang áo khoác theo nhé, chiều nay dự báo trời có mưa lớn lắm đó. Với lại ghé ngang siêu thị mua giúp mẹ hai chai nước mắm, một ký gạo ST25, và ít trái cây để mai cúng rằm luôn nha con yêu.",
  },
];

export const INITIAL_NOTIFICATIONS: IncomingNotificationItem[] = [
  {
    id: "notif-1",
    appId: "com.zing.zalo",
    appName: "Zalo",
    sender: "Mẹ",
    rawContent: "Chiều nay về ăn cơm nghen con ❤️ Gọi ba số 0795678923 nha.",
    normalizedContent:
      "Chiều nay về ăn cơm nghen con thả tim Gọi ba số không, bảy, chín, năm, sáu, bảy, tám, chín, hai, ba nha.",
    timestamp: "11:05",
    hour: 11,
    wasRead: true,
  },
  {
    id: "notif-2",
    appId: "com.facebook.orca",
    appName: "Messenger",
    sender: "Minh Tuấn",
    rawContent: "Chiều 5 giờ đá banh sân cũ nhé!",
    normalizedContent: "Thông báo từ Messenger của Minh Tuấn: Chiều 5 giờ đá banh sân cũ nhé!",
    timestamp: "14:20",
    hour: 14,
    wasRead: true,
  },
];
