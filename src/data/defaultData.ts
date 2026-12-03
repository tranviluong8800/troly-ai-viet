import { AssistantSettings, IncomingNotificationItem, InstalledAppConfig, VoicePackItem } from "../types/assistant";

export const INSTALLED_APPS_DEFAULT: InstalledAppConfig[] = [
  { id: "zalo", name: "Zalo", packageName: "com.zing.zalo", category: "Nhắn tin", enabled: true, accentColor: "#3B82F6" },
  { id: "messenger", name: "Messenger", packageName: "com.facebook.orca", category: "Nhắn tin", enabled: true, accentColor: "#8B5CF6" },
  { id: "facebook", name: "Facebook", packageName: "com.facebook.katana", category: "Mạng xã hội", enabled: true, accentColor: "#2563EB" },
  { id: "vcb", name: "Vietcombank", packageName: "com.VCB", category: "Ngân hàng", enabled: true, accentColor: "#10B981" },
  { id: "momo", name: "MoMo", packageName: "com.mservice.momotransfer", category: "Ví điện tử", enabled: true, accentColor: "#EC4899" },
  { id: "telegram", name: "Telegram", packageName: "org.telegram.messenger", category: "Nhắn tin", enabled: false, accentColor: "#0EA5E9" },
  { id: "gmail", name: "Gmail", packageName: "com.google.android.gm", category: "Email", enabled: false, accentColor: "#EF4444" },
  { id: "tcb", name: "Techcombank", packageName: "vn.com.techcombank.bb.app", category: "Ngân hàng", enabled: true, accentColor: "#F43F5E" },
  { id: "shopee", name: "Shopee", packageName: "com.shopee.vn", category: "Mua sắm", enabled: false, accentColor: "#F97316" },
  { id: "grab", name: "Grab", packageName: "com.grabtaxi.passenger", category: "Di chuyển", enabled: true, accentColor: "#22C55E" },
  { id: "sms", name: "Tin nhắn SMS", packageName: "com.android.mms", category: "Hệ thống", enabled: true, accentColor: "#6366F1" },
  { id: "tiktok", name: "TikTok", packageName: "com.ss.android.ugc.trill", category: "Giải trí", enabled: false, accentColor: "#A855F7" },
];

export const VOICE_PACKS: VoicePackItem[] = [
  {
    id: "chau-tinh-tri",
    name: "Giọng hài phong cách Châu Tinh Trì",
    subtitle: "Hài hước tấu hài, nhấn nhá duyên dáng lồng tiếng xưa",
    sampleText: "Xin chào, tôi là trợ lý của bạn",
    sizeMb: 42,
    tag: "Phổ biến",
  },
  {
    id: "nghiem-tuc",
    name: "Giọng nghiêm túc",
    subtitle: "Chuẩn mực, điềm tĩnh, rành mạch cho công việc",
    sampleText: "Xin chào, tôi là trợ lý của bạn",
    sizeMb: 28,
    tag: "Công việc",
  },
  {
    id: "ngot-ngao",
    name: "Giọng ngọt ngào",
    subtitle: "Dịu dàng, ấm áp, truyền cảm và thân thiện",
    sampleText: "Xin chào, tôi là trợ lý của bạn",
    sizeMb: 34,
    tag: "Mặc định",
  },
  {
    id: "mc",
    name: "Giọng MC",
    subtitle: "Tròn vành rõ chữ, tràn đầy năng lượng sân khấu",
    sampleText: "Xin chào, tôi là trợ lý của bạn",
    sizeMb: 36,
    tag: "Chuyên nghiệp",
  },
  {
    id: "robot-vui-ve",
    name: "Giọng robot vui vẻ",
    subtitle: "Nhí nhảnh, thông minh, vui nhộn không khô khan",
    sampleText: "Xin chào, tôi là trợ lý của bạn",
    sizeMb: 24,
    tag: "Giải trí",
  },
  {
    id: "ong-chu-mien-tay",
    name: "Giọng ông chú miền Tây",
    subtitle: "Hào sảng, chân chất, mộc mạc đậm chất Nam Bộ",
    sampleText: "Xin chào, tôi là trợ lý của bạn",
    sizeMb: 39,
    tag: "Miền Tây",
  },
  {
    id: "tre-con",
    name: "Giọng trẻ con",
    subtitle: "Trong trẻo, hồn nhiên, lanh lợi và dễ thương",
    sampleText: "Xin chào, tôi là trợ lý của bạn",
    sizeMb: 31,
    tag: "Đáng yêu",
  },
  {
    id: "thay-giao",
    name: "Giọng thầy giáo",
    subtitle: "Ân cần, rõ ràng, tốc độ vừa phải dễ tiếp thu",
    sampleText: "Xin chào, tôi là trợ lý của bạn",
    sizeMb: 33,
    tag: "Học tập",
  },
  {
    id: "hai-mien-nam",
    name: "Giọng hài miền Nam",
    subtitle: "Hoạt ngôn, tươi vui, bắt nhịp tự nhiên Sài Gòn",
    sampleText: "Xin chào, tôi là trợ lý của bạn",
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

  assistantVolume: 70,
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
    id: "bank-transfer",
    label: "Chuyển khoản 5.000.000đ",
    appId: "vcb",
    appName: "Vietcombank",
    sender: "Vietcombank",
    rawContent: "Bạn nhận được 5.000.000đ từ NGUYEN VAN AN. Số dư hiện tại: 5.500.000đ.",
  },
  {
    id: "zalo-mom",
    label: "Tin nhắn Zalo của Mẹ",
    appId: "zalo",
    appName: "Zalo",
    sender: "Mẹ",
    rawContent: "Con ơi tối nay về ăn cơm sớm nha ❤️ nhớ gọi số 0795678923 cho cậu Tư trước khi ghé 😂",
  },
  {
    id: "otp-sms",
    label: "Mã OTP ngân hàng",
    appId: "sms",
    appName: "Tin nhắn SMS",
    sender: "VIETCOMBANK",
    rawContent: "Mã OTP 123456 để xác thực giao dịch 50.000đ. Tuyệt đối không chia sẻ!",
  },
  {
    id: "messenger-link",
    label: "Messenger kèm Link + Icon",
    appId: "messenger",
    appName: "Messenger",
    sender: "Minh Tuấn",
    rawContent: "Ê xem gấp cái này đi hay lắm 😂 https://example.com/du-an-moi-2026 😡 nhớ trả lời liền nha!",
  },
  {
    id: "long-message",
    label: "Tin nhắn dài cần tóm tắt",
    appId: "zalo",
    appName: "Zalo",
    sender: "Mẹ",
    rawContent:
      "Con nhớ mang áo khoác theo nhé, chiều nay dự báo trời có mưa lớn lắm đó. Với lại ghé ngang siêu thị mua giúp mẹ hai chai nước mắm, một ký gạo ST25, và ít trái cây để mai cúng rằm luôn nha con yêu.",
  },
];

export const INITIAL_NOTIFICATIONS: IncomingNotificationItem[] = [
  {
    id: "notif-1",
    appId: "vcb",
    appName: "Vietcombank",
    sender: "Vietcombank",
    rawContent: "Bạn nhận được 5.000.000đ từ TRAN MINH. Số dư: 1.200.000.000đ.",
    normalizedContent: "Bạn vừa nhận được 5 triệu đồng từ TRAN MINH. Số dư: 1 tỷ 200 triệu đồng.",
    timestamp: "09:15",
    hour: 9,
    wasRead: true,
  },
  {
    id: "notif-2",
    appId: "zalo",
    appName: "Zalo",
    sender: "Mẹ",
    rawContent: "Chiều nay về ăn cơm nghen con ❤️ Gọi ba số 0795678923 nha.",
    normalizedContent:
      "Chiều nay về ăn cơm nghen con thả tim Gọi ba số không, bảy, chín, năm, sáu, bảy, tám, chín, hai, ba nha.",
    timestamp: "11:05",
    hour: 11,
    wasRead: true,
  },
];
