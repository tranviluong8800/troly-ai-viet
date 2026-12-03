import { AssistantSettings, VoicePackItem } from "../types/assistant";

export const VOICE_PACKS: VoicePackItem[] = [
  {
    id: "chau-tinh-tri",
    name: "Châu Tinh Trì (Tấu hài)",
    subtitle: "Duyên dáng, láu cá kiểu lồng tiếng xưa",
    sampleText: "Ây da đại ca, chuyện nhỏ như con thỏ, để trợ lý lo cho liền nè!",
    sizeMb: 18,
    tag: "Vui nhộn",
  },
  {
    id: "nghiem-tuc",
    name: "Thư Ký Nghiêm Túc",
    subtitle: "Điềm tĩnh, rành mạch, chuẩn mực",
    sampleText: "Đã ghi nhận yêu cầu. Hệ thống đang thực thi lệnh của bạn.",
    sizeMb: 14,
    tag: "Công việc",
  },
  {
    id: "ngot-ngao",
    name: "Ngọt Ngào Ấm Áp",
    subtitle: "Dịu dàng, thân thiện, dễ nghe",
    sampleText: "Chào bạn nha, hôm nay mình giúp gì cho bạn được nè?",
    sizeMb: 16,
    tag: "Mặc định",
  },
  {
    id: "mc",
    name: "MC Chuyên Nghiệp",
    subtitle: "Tròn vành rõ chữ, tràn đầy năng lượng",
    sampleText: "Xin chào quý vị, bản tin và trợ lý giọng nói đã sẵn sàng!",
    sizeMb: 15,
    tag: "Truyền cảm",
  },
  {
    id: "robot-vui-ve",
    name: "Robot Vui Vẻ",
    subtitle: "Nhí nhảnh, thân thiện, nhịp điệu sinh động",
    sampleText: "Bíp bíp! Trợ lý AI đã kết nối và sẵn sàng nhận lệnh!",
    sizeMb: 13,
    tag: "Sáng tạo",
  },
  {
    id: "ong-chu-mien-tay",
    name: "Ông Chú Miền Tây",
    subtitle: "Hào sảng, mộc mạc, đậm chất Nam Bộ",
    sampleText: "Trời ơi chuyện nhỏ xíu à, để chú lo cho nghen!",
    sizeMb: 17,
    tag: "Miền Tây",
  },
  {
    id: "tre-con",
    name: "Giọng Trẻ Con",
    subtitle: "Trong trẻo, hồn nhiên, lanh lợi",
    sampleText: "Dạ em nghe đây ạ, mình cùng làm việc này nhé!",
    sizeMb: 15,
    tag: "Dễ thương",
  },
  {
    id: "thay-giao",
    name: "Thầy Giáo Ân Cần",
    subtitle: "Chậm rãi, rõ ràng, giải thích dễ hiểu",
    sampleText: "Chúng ta cùng đi từng bước chậm rãi và rõ ràng nhé.",
    sizeMb: 14,
    tag: "Rõ chữ",
  },
  {
    id: "hai-mien-nam",
    name: "Hài Miền Nam",
    subtitle: "Hoạt ngôn, tươi vui, bắt trend nhẹ nhàng",
    sampleText: "Chuẩn bài luôn nha, có liền cho bạn liền đây!",
    sizeMb: 17,
    tag: "Sài Gòn",
  },
];

export const DEFAULT_SETTINGS: AssistantSettings = {
  // Tab 1: Trợ lý AI
  assistantEnabled: true,
  assistantName: "Trợ Lý AI Việt",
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

  // Tab 2: Đọc thông báo
  notificationReaderEnabled: true,
  senderOnlyPrivacy: false,
  askToReply: true,
  quietTimerEnabled: false,
  quietStartHour: 22,
  quietEndHour: 7,
  allowedHours: Array.from({ length: 24 }, (_, h) => h >= 6 && h <= 22),
  installedApps: [
    { id: "zalo", name: "Zalo", packageName: "com.zing.zalo", category: "Nhắn tin", enabled: true, accentColor: "#0068FF" },
    { id: "messenger", name: "Messenger", packageName: "com.facebook.orca", category: "Nhắn tin", enabled: true, accentColor: "#0084FF" },
    { id: "sms", name: "Tin nhắn SMS", packageName: "com.google.android.apps.messaging", category: "SMS / OTP", enabled: true, accentColor: "#10B981" },
    { id: "bank", name: "Ngân hàng / Ví", packageName: "vn.com.bank.mobile", category: "Tài chính", enabled: true, accentColor: "#8B5CF6" },
    { id: "email", name: "Gmail / Mail", packageName: "com.google.android.gm", category: "Công việc", enabled: false, accentColor: "#EF4444" },
  ],
  smartFilter: {
    punctuationPauses: true,
    formatCurrency: true,
    spellPhoneNumbers: true,
    replaceLinks: true,
    translateEmojis: true,
    spellOtpCodes: true,
    summarizeLongMessages: true,
    longMessageThreshold: 140,
  },
  weatherAlertEnabled: true,
  weatherAlertMode: "all_changes",

  // Tab 3: Âm lượng riêng
  assistantVolume: 75,
  volumePreset: "normal",
  mediaVolume: 80,
  autoDuckMusic: true,

  // Tab 4: Chọn giọng nói
  voiceGender: "female",
  voiceRegion: "south",
  speechRate: "normal",

  // Tab 5: Gói TTS riêng
  activeVoicePackId: "ngot-ngao",
  downloadedPacks: ["ngot-ngao", "nghiem-tuc"],

  // Tab 6: Giao diện
  themeIntensity: "vibrant",
  glass3DEffects: true,
  soundwaveAnimations: true,
};
