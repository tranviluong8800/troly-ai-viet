import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Clock,
  Flashlight,
  Music,
  Phone,
  PhoneOff,
  Send,
  Sparkles,
  UserCheck,
  Volume2,
  X,
} from "lucide-react";
import {
  AssistantSettings,
  ChatExternalLink,
  ChatHistoryItem,
  ContactDisambiguationRequest,
  ContactMatch,
  DedicatedScreenMode,
  IncomingNotificationItem,
  InstalledAppConfig,
  MainTab,
  PermissionState,
  ProductSearchResult,
  ReminderItem,
  ScreenMode,
  SettingsTab,
  WeatherForecastData,
} from "./types/assistant";
import {
  DEFAULT_SETTINGS,
  VOICE_PACKS,
  WEB_PREVIEW_APPS_FALLBACK,
} from "./data/defaultData";
import { normalizeVietnameseForSpeech } from "./utils/vietnameseNormalizer";
import {
  buildSimulatedWeatherScenario,
  buildTodayWeatherSpeech,
  evaluateOneHourAheadWeatherAlert,
} from "./utils/weatherSpeech";
import { buildSmartSuggestions } from "./utils/smartSuggestions";
import { ttsService } from "./services/ttsService";
import { speechRecognitionService } from "./services/speechRecognitionService";
import { notificationSource } from "./services/notificationSource";
import { locationService } from "./services/locationService";
import {
  assistantApiService,
  buildWebTargetForQuery,
  isGeneralWebLinkQuery,
} from "./services/assistantApiService";
import { productSearchService } from "./services/productSearchService";
import { nativeCommandBridge } from "./services/nativeCommandBridge";
import {
  GlassBackground3D,
  GlassBell3D,
  GlassBrain3D,
  GlassCar3D,
  GlassCode3D,
  GlassFlashlight3D,
  GlassGear3D,
  GlassHistory3D,
  GlassHome3D,
  GlassLock3D,
  GlassMic3DIcon,
  GlassMicOff3DIcon,
  GlassMusic3D,
  GlassPower3D,
  GlassShoppingBag3D,
  HeroMic3D,
} from "./components/GlassIcons3D";
import { cacheAppIconDataUrl } from "./components/AppDefaultIcon";
import { SettingsTabsPanel } from "./components/SettingsTabsPanel";
import { NotificationsPanel } from "./components/NotificationsPanel";
import { HistoryPanel } from "./components/HistoryPanel";
import { AndroidSourceModal } from "./components/AndroidSourceModal";
import { AndroidQuickSettingsShade } from "./components/AndroidQuickSettingsShade";
import { DedicatedWebProductScreen } from "./components/DedicatedWebProductScreen";

const STORAGE_SETTINGS_KEY = "troly_ai_viet_settings_v1";
const STORAGE_HISTORY_KEY = "troly_ai_viet_history_v1";
const STORAGE_REMINDERS_KEY = "troly_ai_viet_reminders_v1";
const STORAGE_NATIVE_APPS_INITIALIZED_KEY = "troly_ai_viet_native_apps_init_v1";

const DEFAULT_AUTO_ENABLE_PACKAGES = new Set([
  "com.zing.zalo",
  "com.facebook.katana",
  "com.facebook.orca",
  "com.google.android.apps.messaging",
  "com.android.mms",
]);

function sanitizeLoadedSettings(raw: unknown): AssistantSettings {
  if (!raw || typeof raw !== "object") return DEFAULT_SETTINGS;
  const obj = raw as Partial<AssistantSettings>;
  const allowedHours =
    Array.isArray(obj.allowedHours) && obj.allowedHours.length === 24
      ? obj.allowedHours.map((v) => Boolean(v))
      : DEFAULT_SETTINGS.allowedHours;
  const installedApps = Array.isArray(obj.installedApps)
    ? obj.installedApps.filter(
        (a): a is InstalledAppConfig =>
          Boolean(a && typeof a === "object" && typeof a.packageName === "string" && typeof a.name === "string")
      )
    : DEFAULT_SETTINGS.installedApps;

  return {
    ...DEFAULT_SETTINGS,
    ...obj,
    allowedHours,
    installedApps,
    smartFilter: {
      ...DEFAULT_SETTINGS.smartFilter,
      ...(obj.smartFilter && typeof obj.smartFilter === "object" ? obj.smartFilter : {}),
    },
    downloadedPacks: Array.isArray(obj.downloadedPacks)
      ? obj.downloadedPacks
      : DEFAULT_SETTINGS.downloadedPacks,
  };
}

export default function App() {
  const [settings, setSettings] = useState<AssistantSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (saved) return sanitizeLoadedSettings(JSON.parse(saved));
    } catch {
      // ignore corrupted storage
    }
    return DEFAULT_SETTINGS;
  });

  const [history, setHistory] = useState<ChatHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
    return [
      {
        id: "welcome-1",
        role: "assistant",
        text: "Xin chào! Tôi là trợ lý giọng nói tiếng Việt của bạn. Hãy nói 'Hey trợ lý' hoặc chạm vào Mic 3D để ra lệnh.",
        timestamp: "09:00",
        voicePackId: "ngot-ngao",
      },
    ];
  });

  const [reminders, setReminders] = useState<ReminderItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_REMINDERS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
    return [{ id: "rem-1", time: "07:00", text: "Uống nước và kiểm tra lịch trình", createdAt: "08:00", completed: false }];
  });

  const [notifications, setNotifications] = useState<IncomingNotificationItem[]>(() => {
    try {
      return notificationSource.getInitialNotifications();
    } catch {
      return [];
    }
  });
  const [permissions, setPermissions] = useState<PermissionState>({
    microphone: false,
    notificationAccess: !nativeCommandBridge.isNativeAndroid(),
    backgroundService: true,
    lockScreenOverlay: !nativeCommandBridge.isNativeAndroid(),
    installedAppsQuery: true,
    location: false,
    contacts: !nativeCommandBridge.isNativeAndroid(),
  });

  const [mainTab, setMainTab] = useState<MainTab>("assistant");
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("ai");
  const [screenMode, setScreenMode] = useState<ScreenMode>("home");
  const [simulatedHour, setSimulatedHour] = useState<number>(() => new Date().getHours());

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [textInput, setTextInput] = useState("");
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [testingPackId, setTestingPackId] = useState<string | null>(null);

  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [isFlashlightOn, setIsFlashlightOn] = useState(false);
  const [activeCallContact, setActiveCallContact] = useState<string | null>(null);
  const [isFaceDownSimulated, setIsFaceDownSimulated] = useState(false);
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);
  const [isStatusShadeOpen, setIsStatusShadeOpen] = useState(false);
  const [weatherData, setWeatherData] = useState<WeatherForecastData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [productSearchResult, setProductSearchResult] = useState<ProductSearchResult | null>(null);
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);
  const [dedicatedMode, setDedicatedMode] = useState<DedicatedScreenMode>("products");
  const [dedicatedWebUrl, setDedicatedWebUrl] = useState("");
  const [dedicatedWebQuery, setDedicatedWebQuery] = useState("");
  const [contactDisambiguation, setContactDisambiguation] =
    useState<ContactDisambiguationRequest | null>(null);

  const [pendingNotifContext, setPendingNotifContext] = useState<{
    notifId: string;
    sender: string;
    fullText?: string;
    awaitingFullConfirm?: boolean;
  } | null>(null);

  const lastWeatherAlertKeyRef = useRef<string>("");

  // Persist settings, history, reminders (keep cached icons for enabled apps, strip heavy icons on unselected apps)
  useEffect(() => {
    try {
      const compactSettings: AssistantSettings = {
        ...settings,
        installedApps: settings.installedApps.map((app) => {
          if (app.iconDataUrl) {
            cacheAppIconDataUrl(app.packageName, app.iconDataUrl);
          }
          return app.enabled ? app : { ...app, iconDataUrl: undefined };
        }),
      };
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(compactSettings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history.slice(0, 60)));
    } catch {
      // ignore
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REMINDERS_KEY, JSON.stringify(reminders));
    } catch {
      // ignore
    }
  }, [reminders]);

  // Sync settings & audio engine volumes with browser + native Android bridge
  useEffect(() => {
    nativeCommandBridge.syncSettings(settings);
    if (nativeCommandBridge.isNativeAndroid()) {
      if (settings.assistantEnabled && settings.floatingWidgetEnabled) {
        nativeCommandBridge.showFloatingBubble(isListening || isSpeaking);
      } else {
        nativeCommandBridge.hideFloatingBubble();
      }
    }
  }, [settings, isListening, isSpeaking]);

  useEffect(() => {
    nativeCommandBridge.syncVolumes(
      settings.assistantVolume,
      settings.mediaVolume,
      settings.autoDuckMusic
    );
  }, [settings.assistantVolume, settings.mediaVolume, settings.autoDuckMusic]);

  const stopMicStream = useCallback((flushRecorder = false) => {
    speechRecognitionService.stop(flushRecorder);
    setIsListening(false);
    setVoiceLevel(0);
  }, []);

  const isHourInDeepSleep = useCallback(
    (hour: number) => notificationSource.isHourInDeepSleep(settings, hour),
    [settings]
  );

  const [currentHour, setCurrentHour] = useState<number>(() => new Date().getHours());
  useEffect(() => {
    const timer = window.setInterval(() => setCurrentHour(new Date().getHours()), 30000);
    return () => clearInterval(timer);
  }, []);

  const isDeepSleepNow = isHourInDeepSleep(currentHour);

  const toggleAssistantMaster = useCallback(() => {
    setSettings((prev) => {
      const nextEnabled = !prev.assistantEnabled;
      if (!nextEnabled) {
        stopMicStream();
        ttsService.stop();
        setIsSpeaking(false);
        setStatusMessage("Đã TẮT trợ lý — mic và đọc thông báo đã ngưng hoàn toàn để tiết kiệm pin.");
      } else {
        setStatusMessage(`Đã BẬT ${prev.assistantName || "trợ lý"} — sẵn sàng nghe lệnh và đọc thông báo.`);
      }
      nativeCommandBridge.syncAssistantEnabled(nextEnabled);
      return { ...prev, assistantEnabled: nextEnabled };
    });
  }, [stopMicStream]);

  // Battery saver, Master OFF & Deep Sleep: auto-pause mic
  useEffect(() => {
    if (!settings.assistantEnabled) {
      if (isListening) stopMicStream();
      if (isSpeaking) {
        ttsService.stop();
        setIsSpeaking(false);
      }
      return;
    }
    if (isDeepSleepNow && isListening) {
      stopMicStream();
      setStatusMessage(
        `Đang trong giờ Ngủ sâu (${String(settings.deepSleepStartHour).padStart(2, "0")}:00–${String(settings.deepSleepEndHour).padStart(2, "0")}:00), trợ lý đã tắt mic để tiết kiệm pin.`
      );
      return;
    }
    if (settings.batterySaverFaceDown && isFaceDownSimulated && isListening) {
      stopMicStream();
      setStatusMessage("Đã tự tắt mic để tiết kiệm pin khi úp máy / bỏ túi.");
    }
  }, [
    settings.assistantEnabled,
    isDeepSleepNow,
    settings.deepSleepStartHour,
    settings.deepSleepEndHour,
    settings.batterySaverFaceDown,
    isFaceDownSimulated,
    isListening,
    isSpeaking,
    stopMicStream,
  ]);

  // Natural TTS Speak function (delegated to src/services/ttsService.ts)
  const speakText = useCallback(
    async (
      rawText: string,
      options?: { packId?: string; isTest?: boolean; afterSpeak?: () => void }
    ) => {
      let normalized = rawText;
      try {
        normalized = normalizeVietnameseForSpeech(rawText, {
          ...settings.smartFilter,
          summarizeLongMessages: false,
        }).fullSpokenText;
      } catch {
        normalized = rawText;
      }

      const packId = options?.packId || settings.activeVoicePackId;
      setIsSpeaking(true);
      setStatusMessage("Trợ lý đang nói...");

      try {
        await ttsService.speak({
          text: normalized,
          voiceGender: settings.voiceGender,
          voiceRegion: settings.voiceRegion,
          voicePackId: packId,
          speechRate: settings.speechRate,
          isTest: options?.isTest,
          onAmplitude: (lvl) => setVoiceLevel(lvl),
          onEnded: () => {
            setIsSpeaking(false);
            setVoiceLevel(0);
            setStatusMessage("");
            options?.afterSpeak?.();
          },
        });
      } catch {
        setIsSpeaking(false);
        setVoiceLevel(0);
        setStatusMessage("");
        options?.afterSpeak?.();
      }
    },
    [
      settings.activeVoicePackId,
      settings.smartFilter,
      settings.speechRate,
      settings.voiceGender,
      settings.voiceRegion,
    ]
  );

  // Weather Forecast fetch helper (delegated to src/services/locationService.ts)
  const fetchWeather = useCallback(async (lat: number, lon: number) => {
    setWeatherLoading(true);
    try {
      const data = await locationService.fetchHourlyWeather(lat, lon);
      if (data) {
        setWeatherData(data);
      }
      return data;
    } catch {
      return null;
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  const handleQuickProductSearch = useCallback(
    async (keyword: string) => {
      const cleaned = keyword.trim();
      if (!cleaned) return;
      setDedicatedMode("products");
      setDedicatedWebQuery(cleaned);
      setMainTab("browser");
      setIsSearchingProducts(true);
      try {
        const result = await productSearchService.searchProducts(
          cleaned,
          settings.voiceRegion,
          productSearchService.detectPreferredStoreId(cleaned)
        );
        setProductSearchResult(result);
      } catch {
        // ignore search error
      } finally {
        setIsSearchingProducts(false);
      }
    },
    [settings.voiceRegion]
  );

  // Send command to Gemini AI & execute intent
  const handleUserCommand = useCallback(
    async (commandText: string) => {
      const cleaned = commandText.trim();
      if (!cleaned) return;

      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try {
          navigator.vibrate(100);
        } catch {
          // Ignore if vibration is blocked or unsupported
        }
      }

      // Strip wake words (including "Ok trợ lý") if spoken at start
      const escapedName = (settings.assistantName || "trợ lý")
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const wakeRegex = new RegExp(
        `^((?:ok|okay|hey|này)\\s+${escapedName}|(?:ok|okay|hey|này)\\s+trợ\\s+lý|trợ\\s+lý\\s+ơi)[,:\\s]*`,
        "i"
      );
      const effectiveQuery = cleaned.replace(wakeRegex, "").trim() || cleaned;

      const nowStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      const userEntry: ChatHistoryItem = {
        id: `u-${Date.now()}`,
        role: "user",
        text: cleaned,
        timestamp: nowStr,
      };
      setHistory((prev) => [userEntry, ...prev]);

      // Handle pending long notification read-all confirmation
      if (
        pendingNotifContext?.awaitingFullConfirm &&
        /^(có|nghe hết|đọc hết|ok|đọc đi|được)/i.test(effectiveQuery)
      ) {
        const fullText = pendingNotifContext.fullText || "";
        const followUpPrompt = settings.askToReply ? `${fullText}. Bạn có muốn trả lời không?` : fullText;
        if (settings.askToReply) {
          setPendingNotifContext({
            notifId: pendingNotifContext.notifId,
            sender: pendingNotifContext.sender,
            awaitingFullConfirm: false,
          });
        } else {
          setPendingNotifContext(null);
        }
        const replyMsg: ChatHistoryItem = {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: followUpPrompt,
          timestamp: nowStr,
          voicePackId: settings.activeVoicePackId,
        };
        setHistory((prev) => [replyMsg, ...prev]);
        await speakText(followUpPrompt);
        return;
      }

      setIsProcessing(true);
      setStatusMessage(`${settings.assistantName} đang suy nghĩ...`);

      try {
        const data = await assistantApiService.sendCommand({
          message: effectiveQuery,
          assistantName: settings.assistantName,
          voicePackId: settings.activeVoicePackId,
          region: settings.voiceRegion,
          history: history.slice(0, 6).reverse(),
          pendingNotificationReply: Boolean(pendingNotifContext && !pendingNotifContext.awaitingFullConfirm),
          pendingNotificationSender: pendingNotifContext?.sender || "",
        });

        let finalReplyText: string = data.reply;
        let intent: string = data.intent || "chat";
        const intentData = { ...(data.intentData || {}) };
        if (isGeneralWebLinkQuery(effectiveQuery)) {
          intent = "open_web_url";
        }
        let foundProductLinks = undefined;
        let externalLink: ChatExternalLink | undefined = undefined;

        // Execute device / app intents via unified client & native bridge
        if (intent === "weather_forecast") {
          const activeWeather = weatherData || (await fetchWeather(10.8231, 106.6297));
          if (activeWeather) {
            finalReplyText = buildTodayWeatherSpeech(activeWeather);
          }
        } else if (intent === "open_web_url") {
          const isNative = nativeCommandBridge.isNativeAndroid();
          const computedTarget = buildWebTargetForQuery(effectiveQuery, isNative);
          const queryText = (intentData.productQuery || computedTarget.query || effectiveQuery).trim();
          const targetUrl = (intentData.targetUrl || "").trim() || computedTarget.url;
          setDedicatedMode("web");
          setDedicatedWebQuery(queryText);
          setDedicatedWebUrl(targetUrl);
          setMainTab("browser");
          if (isNative) {
            nativeCommandBridge.openInAppBrowser(targetUrl, queryText);
          }
          externalLink = {
            label: `Xem kết quả: ${queryText}`,
            url: targetUrl,
            kind: "web",
          };
          finalReplyText =
            data.reply || `Đã mở trang web cho "${queryText}" ở màn hình riêng cho bạn.`;
        } else if (intent === "search_product") {
          const rawProductQuery =
            intentData.productQuery ||
            productSearchService.extractProductSearchQuery(effectiveQuery) ||
            effectiveQuery;
          setDedicatedMode("products");
          setDedicatedWebQuery(rawProductQuery);
          setMainTab("browser");
          setIsSearchingProducts(true);
          try {
            const preferredStore = productSearchService.detectPreferredStoreId(effectiveQuery);
            const result = await productSearchService.searchProducts(
              rawProductQuery,
              settings.voiceRegion,
              preferredStore
            );
            setProductSearchResult(result);
            foundProductLinks = result.items;
            finalReplyText = data.reply || result.summaryText;
          } finally {
            setIsSearchingProducts(false);
          }
        } else if (intent === "read_notifications") {
          const latestNotif = notifications[0];
          if (latestNotif) {
            const baseText = latestNotif.fullNormalizedContent || latestNotif.normalizedContent;
            if (settings.askToReply && !latestNotif.repliedText) {
              finalReplyText = `${baseText}. Bạn có muốn trả lời không?`;
              setPendingNotifContext({
                notifId: latestNotif.id,
                sender: latestNotif.sender,
                awaitingFullConfirm: false,
              });
            } else {
              finalReplyText = baseText;
            }
          } else {
            finalReplyText = "Hiện tại bạn không có thông báo mới nào chưa đọc.";
          }
        } else {
          nativeCommandBridge.dispatchIntent(intent, intentData, effectiveQuery, {
            assistantVolume: settings.assistantVolume,
            mediaVolume: settings.mediaVolume,
            autoDuckMusic: settings.autoDuckMusic,
            setMusicPlaying: setIsMusicPlaying,
            setFlashlightOn: setIsFlashlightOn,
            setActiveCallContact: setActiveCallContact,
            addReminder: (newRem) => setReminders((prev) => [newRem, ...prev]),
            setScreenModeDriving: () => {
              setScreenMode("driving");
              setSettings((p) => ({
                ...p,
                assistantEnabled: true,
                drivingMode: true,
                notificationReaderEnabled: true,
                askToReply: true,
                assistantVolume: Math.max(p.assistantVolume, 85),
                volumePreset: "loud",
              }));
            },
            updateAssistantVolume: (nextVol) => {
              setSettings((p) => ({
                ...p,
                assistantVolume: nextVol,
                volumePreset: nextVol >= 85 ? "loud" : nextVol <= 35 ? "whisper" : "normal",
              }));
            },
            onReplyNotification: (sentMsg) => {
              if (!pendingNotifContext) return;
              const targetNotif = notifications.find((n) => n.id === pendingNotifContext.notifId);
              if (targetNotif) {
                const pkg =
                  settings.installedApps.find(
                    (a) => a.id === targetNotif.appId || a.packageName === targetNotif.appId
                  )?.packageName || targetNotif.appId;
                nativeCommandBridge.sendNotificationReply(pkg, sentMsg);
              }
              setNotifications((prev) =>
                prev.map((n) =>
                  n.id === pendingNotifContext.notifId ? { ...n, repliedText: sentMsg } : n
                )
              );
              setPendingNotifContext(null);
            },
            onYouTubeOpened: (songQuery, ytUrl) => {
              externalLink = {
                label: songQuery ? `Mở YouTube: ${songQuery}` : "Mở ứng dụng YouTube",
                url: ytUrl,
                kind: "youtube",
              };
            },
            onSmsPrepared: (recipient, body) => {
              setStatusMessage(
                body
                  ? `Đang chuẩn bị tin nhắn cho ${recipient}: "${body}"`
                  : `Đang mở soạn tin nhắn cho ${recipient}`
              );
            },
          });
        }

        if (Array.isArray(data.suggestions)) {
          setAiSuggestions(data.suggestions);
        }

        const assistantEntry: ChatHistoryItem = {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: finalReplyText,
          timestamp: nowStr,
          intent,
          voicePackId: settings.activeVoicePackId,
          ...(foundProductLinks ? { productLinks: foundProductLinks } : {}),
          ...(externalLink ? { externalLink } : {}),
        };
        setHistory((prev) => [assistantEntry, ...prev]);
        setIsProcessing(false);

        await speakText(finalReplyText);
      } catch (err: unknown) {
        setIsProcessing(false);
        const msg = err instanceof Error ? err.message : "Đã có lỗi xảy ra khi gọi trợ lý.";
        setStatusMessage(msg);
      }
    },
    [
      history,
      notifications,
      pendingNotifContext,
      settings.activeVoicePackId,
      settings.askToReply,
      settings.assistantName,
      settings.assistantVolume,
      settings.autoDuckMusic,
      settings.installedApps,
      settings.mediaVolume,
      settings.voiceRegion,
      speakText,
      fetchWeather,
      weatherData,
    ]
  );

  // Start / Stop real microphone listening (delegated to src/services/speechRecognitionService.ts)
  const startListening = useCallback(async () => {
    if (!settings.assistantEnabled) {
      setStatusMessage("Trợ lý đang TẮT. Hãy bấm nút BẬT trong Cài đặt nhanh (Quick Settings) hoặc trong app.");
      return;
    }
    if (isDeepSleepNow) {
      setStatusMessage(
        `Chế độ Ngủ sâu đang hoạt động (${String(settings.deepSleepStartHour).padStart(2, "0")}:00–${String(settings.deepSleepEndHour).padStart(2, "0")}:00). Tắt ngủ sâu trong Tab 1 nếu muốn dùng ngay.`
      );
      return;
    }
    if (settings.batterySaverFaceDown && isFaceDownSimulated) {
      setStatusMessage("Đang bật Tiết kiệm pin (úp máy / bỏ túi) — hãy lật máy lên để bật mic.");
      return;
    }

    ttsService.stop();
    setIsSpeaking(false);

    try {
      setIsListening(true);
      setLiveTranscript("");
      setStatusMessage(`Đang nghe... Hãy nói lệnh hoặc "${settings.customWakePhrase}"`);

      await speechRecognitionService.start({
        onPermissionGranted: () => setPermissions((p) => ({ ...p, microphone: true })),
        onPermissionPending: () => {
          setIsListening(false);
          setVoiceLevel(0);
          setStatusMessage("Vui lòng chọn Cho phép quyền Micro trên hộp thoại Android rồi nói lại nhé.");
        },
        onVoiceLevel: (lvl) => setVoiceLevel(lvl),
        onInterimTranscript: (text) => setLiveTranscript(text),
        onFinalTranscript: (text) => {
          setLiveTranscript(text);
          handleUserCommand(text);
        },
        onTranscribingStart: () => {
          setIsProcessing(true);
          setStatusMessage("Đang chuyển giọng nói thành văn bản...");
        },
        onTranscribingEnd: () => setIsProcessing(false),
        onNoSpeech: () =>
          setStatusMessage("Không nghe rõ giọng nói, bạn thử nói lại hoặc nhập bên dưới nhé."),
        onError: () => {
          setIsListening(false);
          setVoiceLevel(0);
          setStatusMessage("Không nghe rõ giọng nói, bạn thử nói lại hoặc nhập bên dưới nhé.");
        },
        onEnded: () => {
          setIsListening(false);
          setVoiceLevel(0);
        },
      });
    } catch {
      setIsListening(false);
      setVoiceLevel(0);
      setStatusMessage("Chưa có quyền Micro — bạn có thể cấp quyền trong Tab Thông báo hoặc nhập lệnh bên dưới.");
    }
  }, [
    handleUserCommand,
    isDeepSleepNow,
    isFaceDownSimulated,
    settings.assistantEnabled,
    settings.batterySaverFaceDown,
    settings.customWakePhrase,
    settings.deepSleepEndHour,
    settings.deepSleepStartHour,
  ]);

  const toggleMic = () => {
    if (isListening) {
      stopMicStream(speechRecognitionService.isRecordingMedia());
    } else {
      startListening();
    }
  };

  // Process incoming notification via src/services/notificationSource.ts
  const handleSimulateNotification = async (
    appId: string,
    appName: string,
    sender: string,
    rawContent: string,
    options?: { fromNative?: boolean; alreadySpokenByNative?: boolean }
  ) => {
    const processed = notificationSource.processIncomingNotification({
      appId,
      appName,
      sender,
      rawContent,
      hour: simulatedHour,
      settings,
      fromNative: options?.fromNative,
    });

    setNotifications((prev) => [processed.notification, ...prev]);

    if (!processed.shouldSpeak) {
      setStatusMessage(`Đã nhận thông báo ${appName} nhưng im lặng (${processed.skipReason}).`);
      return;
    }

    setPendingNotifContext({
      notifId: processed.notification.id,
      sender,
      fullText: processed.fullText,
      awaitingFullConfirm: processed.awaitingFullConfirm,
    });

    if (options?.alreadySpokenByNative) {
      setStatusMessage(`Đang đọc thông báo ${appName} từ ${sender}...`);
      return;
    }

    await speakText(processed.spokenPrompt, {
      afterSpeak: () => {
        if (settings.askToReply || processed.awaitingFullConfirm) {
          if (permissions.microphone && settings.assistantEnabled && !isDeepSleepNow) {
            startListening();
          } else {
            setStatusMessage(
              processed.awaitingFullConfirm
                ? `Bấm Mic hoặc gõ "có" để nghe hết tin nhắn từ ${sender}.`
                : `Bấm Mic hoặc gõ để trả lời ${sender}.`
            );
          }
        }
      },
    });
  };

  const mergeNativeInstalledApps = useCallback((scannedApps: InstalledAppConfig[]) => {
    if (!Array.isArray(scannedApps) || scannedApps.length === 0) return;

    let isFirstNativeScan = false;
    try {
      isFirstNativeScan = !localStorage.getItem(STORAGE_NATIVE_APPS_INITIALIZED_KEY);
      if (isFirstNativeScan) {
        localStorage.setItem(STORAGE_NATIVE_APPS_INITIALIZED_KEY, "1");
      }
    } catch {
      // ignore
    }

    setSettings((prev) => {
      const enabledByPkg = new Map<string, boolean>();
      for (const existing of prev.installedApps) {
        if (existing.packageName) {
          enabledByPkg.set(existing.packageName, existing.enabled);
        }
      }

      const merged = scannedApps.map((appItem) => {
        if (appItem.iconDataUrl) {
          cacheAppIconDataUrl(appItem.packageName, appItem.iconDataUrl);
        }
        const prevEnabled = enabledByPkg.get(appItem.packageName);
        const defaultEnabled =
          isFirstNativeScan && DEFAULT_AUTO_ENABLE_PACKAGES.has(appItem.packageName);
        return {
          ...appItem,
          enabled: typeof prevEnabled === "boolean" ? prevEnabled : defaultEnabled,
        };
      });

      return { ...prev, installedApps: merged };
    });
  }, []);

  const nativeHandlersRef = useRef({
    onAssistantStateChanged: (enabled: boolean) => {
      setSettings((prev) => ({ ...prev, assistantEnabled: enabled }));
      if (!enabled) {
        stopMicStream();
        ttsService.stop();
        setIsSpeaking(false);
        setStatusMessage("Đã TẮT trợ lý từ Cài đặt nhanh Android.");
      } else {
        setStatusMessage("Đã BẬT trợ lý từ Cài đặt nhanh Android.");
      }
    },
    onWakeCommand: (text: string) => {
      if (text.trim()) {
        handleUserCommand(text);
      } else {
        startListening();
      }
    },
    onIncomingNotification: ({
      appId,
      appName,
      sender,
      rawContent,
      alreadySpokenByNative,
    }: {
      appId: string;
      appName: string;
      sender: string;
      rawContent: string;
      alreadySpokenByNative?: boolean;
    }) => {
      handleSimulateNotification(appId, appName, sender, rawContent, {
        fromNative: true,
        alreadySpokenByNative,
      });
    },
    onProximityChanged: (faceDown: boolean) => {
      setIsFaceDownSimulated(faceDown);
    },
    onFlashlightChanged: (enabled: boolean) => {
      setIsFlashlightOn(enabled);
    },
    onSpeechInterim: (text: string) => setLiveTranscript(text),
    onSpeechFinal: (text: string) => {
      setIsListening(false);
      setVoiceLevel(0);
      setLiveTranscript(text);
      handleUserCommand(text);
    },
    onSpeechLevel: (lvl: number) => setVoiceLevel(lvl),
    onSpeechError: () => {
      setIsListening(false);
      setVoiceLevel(0);
      setStatusMessage("Không nghe rõ giọng nói, bạn thử nói lại hoặc nhập bên dưới nhé.");
    },
    onTtsEnded: () => {
      ttsService.notifyNativeTtsEnded();
    },
    onInstalledAppsLoaded: (apps: InstalledAppConfig[]) => {
      mergeNativeInstalledApps(apps);
    },
    onPermissionsUpdated: (nextPerms: Partial<PermissionState>) => {
      setPermissions((prev) => ({ ...prev, ...nextPerms }));
    },
    onInAppBrowserClosed: () => {
      setMainTab("assistant");
    },
    onContactDisambiguation: (request: ContactDisambiguationRequest) => {
      setContactDisambiguation(request);
      const count = request.matches.length;
      const msg = `Tìm thấy ${count} liên hệ khớp với ${request.query}. Vui lòng chọn người bạn muốn ${
        request.action === "sms" ? "nhắn tin" : "gọi"
      }.`;
      setStatusMessage(msg);
      speakText(msg);
    },
    onContactNotFound: (payload: { action: "call" | "sms"; query: string }) => {
      setActiveCallContact(null);
      const msg = `Không tìm thấy liên hệ tên "${payload.query}" trong danh bạ của bạn.`;
      setStatusMessage(msg);
      speakText(msg);
    },
    onContactPermissionNeeded: (payload: { action: "call" | "sms"; query: string }) => {
      setActiveCallContact(null);
      const verb = payload.action === "sms" ? "nhắn tin" : "gọi";
      const msg = `Cần quyền truy cập Danh bạ để tìm số ${verb} cho ${payload.query || "liên hệ"}. Hãy bấm Cho phép trên màn hình nhé.`;
      setStatusMessage(msg);
      speakText(msg);
    },
    onContactActionExecuted: (payload: { action: "call" | "sms"; name: string; number: string; body?: string }) => {
      if (payload.action === "call") {
        setActiveCallContact(`${payload.name} (${payload.number})`);
        setStatusMessage(`Đang gọi ${payload.name} (${payload.number})...`);
      } else {
        setStatusMessage(`Đã mở tin nhắn tới ${payload.name} (${payload.number})`);
      }
    },
  });

  nativeHandlersRef.current = {
    onAssistantStateChanged: (enabled: boolean) => {
      setSettings((prev) => ({ ...prev, assistantEnabled: enabled }));
      if (!enabled) {
        stopMicStream();
        ttsService.stop();
        setIsSpeaking(false);
        setStatusMessage("Đã TẮT trợ lý từ Cài đặt nhanh Android.");
      } else {
        setStatusMessage("Đã BẬT trợ lý từ Cài đặt nhanh Android.");
      }
    },
    onWakeCommand: (text: string) => {
      if (text.trim()) {
        handleUserCommand(text);
      } else {
        startListening();
      }
    },
    onIncomingNotification: ({
      appId,
      appName,
      sender,
      rawContent,
      alreadySpokenByNative,
    }: {
      appId: string;
      appName: string;
      sender: string;
      rawContent: string;
      alreadySpokenByNative?: boolean;
    }) => {
      handleSimulateNotification(appId, appName, sender, rawContent, {
        fromNative: true,
        alreadySpokenByNative,
      });
    },
    onProximityChanged: (faceDown: boolean) => {
      setIsFaceDownSimulated(faceDown);
    },
    onFlashlightChanged: (enabled: boolean) => {
      setIsFlashlightOn(enabled);
    },
    onSpeechInterim: (text: string) => setLiveTranscript(text),
    onSpeechFinal: (text: string) => {
      setIsListening(false);
      setVoiceLevel(0);
      setLiveTranscript(text);
      handleUserCommand(text);
    },
    onSpeechLevel: (lvl: number) => setVoiceLevel(lvl),
    onSpeechError: () => {
      setIsListening(false);
      setVoiceLevel(0);
      setStatusMessage("Không nghe rõ giọng nói, bạn thử nói lại hoặc nhập bên dưới nhé.");
    },
    onTtsEnded: () => {
      ttsService.notifyNativeTtsEnded();
    },
    onInstalledAppsLoaded: (apps: InstalledAppConfig[]) => {
      mergeNativeInstalledApps(apps);
    },
    onPermissionsUpdated: (nextPerms: Partial<PermissionState>) => {
      setPermissions((prev) => ({ ...prev, ...nextPerms }));
    },
    onInAppBrowserClosed: () => {
      setMainTab("assistant");
    },
    onContactDisambiguation: (request: ContactDisambiguationRequest) => {
      setContactDisambiguation(request);
      const count = request.matches.length;
      const msg = `Tìm thấy ${count} liên hệ khớp với ${request.query}. Vui lòng chọn người bạn muốn ${
        request.action === "sms" ? "nhắn tin" : "gọi"
      }.`;
      setStatusMessage(msg);
      speakText(msg);
    },
    onContactNotFound: (payload: { action: "call" | "sms"; query: string }) => {
      setActiveCallContact(null);
      const msg = `Không tìm thấy liên hệ tên "${payload.query}" trong danh bạ của bạn.`;
      setStatusMessage(msg);
      speakText(msg);
    },
    onContactPermissionNeeded: (payload: { action: "call" | "sms"; query: string }) => {
      setActiveCallContact(null);
      const verb = payload.action === "sms" ? "nhắn tin" : "gọi";
      const msg = `Cần quyền truy cập Danh bạ để tìm số ${verb} cho ${payload.query || "liên hệ"}. Hãy bấm Cho phép trên màn hình nhé.`;
      setStatusMessage(msg);
      speakText(msg);
    },
    onContactActionExecuted: (payload: { action: "call" | "sms"; name: string; number: string; body?: string }) => {
      if (payload.action === "call") {
        setActiveCallContact(`${payload.name} (${payload.number})`);
        setStatusMessage(`Đang gọi ${payload.name} (${payload.number})...`);
      } else {
        setStatusMessage(`Đã mở tin nhắn tới ${payload.name} (${payload.number})`);
      }
    },
  };

  // Handle hardware / browser Back cleanly when dedicated browser/product screen is active
  useEffect(() => {
    const win = window as unknown as { __handleNativeBack?: () => boolean };
    win.__handleNativeBack = () => {
      if (mainTab === "browser") {
        setMainTab("assistant");
        return true;
      }
      if (mainTab !== "assistant") {
        setMainTab("assistant");
        return true;
      }
      return false;
    };

    if (mainTab === "browser") {
      try {
        window.history.pushState({ trolyScreen: "browser" }, "");
      } catch {
        // ignore history error
      }
    }

    const onPopState = () => {
      if (mainTab === "browser") {
        setMainTab("assistant");
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      delete win.__handleNativeBack;
    };
  }, [mainTab]);

  // Subscribe to native Android events (Quick Settings Tile, Lockscreen Wake, Proximity, Notifications, Contacts, TTS, App Scan, Browser)
  useEffect(() => {
    return nativeCommandBridge.subscribeNativeEvents({
      onAssistantStateChanged: (enabled) => nativeHandlersRef.current.onAssistantStateChanged(enabled),
      onWakeCommand: (text) => nativeHandlersRef.current.onWakeCommand(text),
      onIncomingNotification: (payload) => nativeHandlersRef.current.onIncomingNotification(payload),
      onProximityChanged: (faceDown) => nativeHandlersRef.current.onProximityChanged(faceDown),
      onFlashlightChanged: (enabled) => nativeHandlersRef.current.onFlashlightChanged(enabled),
      onSpeechInterim: (text) => nativeHandlersRef.current.onSpeechInterim(text),
      onSpeechFinal: (text) => nativeHandlersRef.current.onSpeechFinal(text),
      onSpeechLevel: (lvl) => nativeHandlersRef.current.onSpeechLevel(lvl),
      onSpeechError: () => nativeHandlersRef.current.onSpeechError(),
      onTtsEnded: () => nativeHandlersRef.current.onTtsEnded(),
      onInstalledAppsLoaded: (apps) => nativeHandlersRef.current.onInstalledAppsLoaded(apps),
      onPermissionsUpdated: (perms) => nativeHandlersRef.current.onPermissionsUpdated(perms),
      onInAppBrowserClosed: () => nativeHandlersRef.current.onInAppBrowserClosed(),
      onContactDisambiguation: (req) => nativeHandlersRef.current.onContactDisambiguation(req),
      onContactNotFound: (p) => nativeHandlersRef.current.onContactNotFound(p),
      onContactPermissionNeeded: (p) => nativeHandlersRef.current.onContactPermissionNeeded(p),
      onContactActionExecuted: (p) => nativeHandlersRef.current.onContactActionExecuted(p),
    });
  }, []);

  const handleTestVoicePack = async (packId: string, sampleText: string) => {
    setTestingPackId(packId);
    try {
      await speakText(sampleText, {
        packId,
        isTest: true,
        afterSpeak: () => setTestingPackId(null),
      });
    } finally {
      setTestingPackId((prev) => (prev === packId ? null : prev));
    }
  };

  const requestLocationAndWeather = useCallback(async () => {
    setWeatherLoading(true);
    try {
      if (nativeCommandBridge.isNativeAndroid()) {
        nativeCommandBridge.requestNativePermission("location");
      }
      const gps = await locationService.requestCurrentPosition();
      setPermissions((p) => ({ ...p, location: gps.granted }));
      await fetchWeather(gps.lat, gps.lon);
      setStatusMessage(gps.message);
    } catch {
      setWeatherLoading(false);
    }
  }, [fetchWeather]);

  // Non-blocking startup initialization: paint UI immediately, then sync native permissions, installed apps & weather
  useEffect(() => {
    const bootTimer = window.setTimeout(() => {
      try {
        if (nativeCommandBridge.isNativeAndroid()) {
          const permStatus = nativeCommandBridge.getPermissionStatus();
          if (permStatus) {
            setPermissions((prev) => ({ ...prev, ...permStatus }));
          }
          nativeCommandBridge.requestInstalledAppsAsync();
        } else if (settings.installedApps.length === 0) {
          setSettings((prev) =>
            prev.installedApps.length === 0
              ? { ...prev, installedApps: WEB_PREVIEW_APPS_FALLBACK }
              : prev
          );
        }
      } catch {
        // ignore startup native sync errors on first launch
      }

      fetchWeather(10.8231, 106.6297).catch(() => {});
    }, 150);

    const intervalId = window.setInterval(() => {
      if (weatherData) {
        fetchWeather(weatherData.lat, weatherData.lon).catch(() => {});
      } else {
        fetchWeather(10.8231, 106.6297).catch(() => {});
      }
    }, 5 * 60 * 1000);

    return () => {
      clearTimeout(bootTimer);
      clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Proactive 1-hour-ahead weather alert reader
  useEffect(() => {
    if (
      !weatherData ||
      !settings.assistantEnabled ||
      isDeepSleepNow ||
      !settings.weatherAlertEnabled ||
      !settings.allowedHours[currentHour]
    ) {
      return;
    }

    const result = evaluateOneHourAheadWeatherAlert(
      weatherData,
      settings.weatherAlertMode,
      currentHour
    );

    if (result.shouldAlert && result.alertKey !== lastWeatherAlertKeyRef.current) {
      lastWeatherAlertKeyRef.current = result.alertKey;
      const nowStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      setHistory((prev) => [
        {
          id: `weather-${Date.now()}`,
          role: "assistant",
          text: result.spokenText,
          timestamp: nowStr,
          intent: "weather_alert",
          voicePackId: settings.activeVoicePackId,
        },
        ...prev,
      ]);
      speakText(result.spokenText);
    }
  }, [
    weatherData,
    settings.assistantEnabled,
    settings.weatherAlertEnabled,
    settings.weatherAlertMode,
    settings.allowedHours,
    settings.activeVoicePackId,
    isDeepSleepNow,
    currentHour,
    speakText,
  ]);

  const handleSpeakTodayWeather = useCallback(async () => {
    const activeWeather = weatherData || (await fetchWeather(10.8231, 106.6297));
    if (!activeWeather) {
      setStatusMessage("Chưa lấy được dữ liệu thời tiết, vui lòng thử lại.");
      return;
    }
    const speech = buildTodayWeatherSpeech(activeWeather);
    setStatusMessage(speech);
    await speakText(speech);
  }, [weatherData, fetchWeather, speakText]);

  const handleTestWeatherOneHourAlert = useCallback(
    async (scenario: "rain" | "hot" | "cold" | "storm" = "rain") => {
      if (!settings.assistantEnabled) {
        setStatusMessage("Trợ lý đang TẮT — hãy BẬT trợ lý để nghe thử thông báo thời tiết.");
        return;
      }
      if (isDeepSleepNow) {
        setStatusMessage("Đang trong giờ Ngủ sâu qua đêm — thông báo thời tiết tạm tắt.");
        return;
      }
      if (!settings.weatherAlertEnabled) {
        setStatusMessage("Bạn đang tắt mục 'Đọc dự báo thời tiết' — hãy tích bật lại để thử.");
        return;
      }
      if (settings.weatherAlertMode === "rain_only" && (scenario === "hot" || scenario === "cold")) {
        setStatusMessage("Bạn đang chọn chế độ 'Chỉ đọc khi sắp mưa', chuyển sang 'Đọc cả nắng / lạnh' để báo nắng gắt hoặc lạnh.");
        return;
      }

      const city = weatherData?.locationName || "Hồ Chí Minh";
      const spoken = buildSimulatedWeatherScenario(scenario, city, currentHour);
      const nowStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      setStatusMessage(spoken);
      setHistory((prev) => [
        {
          id: `weather-test-${Date.now()}`,
          role: "assistant",
          text: spoken,
          timestamp: nowStr,
          intent: "weather_alert",
          voicePackId: settings.activeVoicePackId,
        },
        ...prev,
      ]);
      await speakText(spoken);
    },
    [
      settings.assistantEnabled,
      settings.weatherAlertEnabled,
      settings.weatherAlertMode,
      settings.activeVoicePackId,
      isDeepSleepNow,
      weatherData?.locationName,
      currentHour,
      speakText,
    ]
  );

  // Dynamic gradient theme based on Tab 6 setting
  const isWhiteTheme = settings.themeIntensity === "white";
  const bgGradientClass = useMemo(() => {
    if (settings.themeIntensity === "white") {
      return "from-[#F8FAFF] via-[#EEF2FF] to-[#E0ECFF]";
    }
    if (settings.themeIntensity === "deep") {
      return "from-[#1A0B42] via-[#31107A] to-[#172554]";
    }
    if (settings.themeIntensity === "cosmic") {
      return "from-[#0D0521] via-[#220B57] to-[#0F172A]";
    }
    return "from-[#2A0E6E] via-[#6D28D9] to-[#2563EB]";
  }, [settings.themeIntensity]);

  // Functional Mode Switcher: Home / Lockscreen / Driving / Background
  const handleSelectScreenMode = useCallback(
    (mode: ScreenMode) => {
      setScreenMode(mode);
      if (mode === "home") {
        setSettings((prev) => (prev.drivingMode ? { ...prev, drivingMode: false } : prev));
        setStatusMessage("Đã chuyển về chế độ Chính (cân bằng).");
        return;
      }

      if (mode === "lockscreen") {
        setSettings((prev) => ({
          ...prev,
          assistantEnabled: true,
          lockScreenActivation: true,
          wakeWordEnabled: true,
          drivingMode: false,
        }));
        nativeCommandBridge.syncAssistantEnabled(true);
        setStatusMessage(
          `Đã kích hoạt chế độ Màn hình khóa — sẵn sàng nghe "${settings.customWakePhrase}" khi khóa máy.`
        );
        return;
      }

      if (mode === "driving") {
        const boostedVol = Math.max(settings.assistantVolume, 85);
        setSettings((prev) => ({
          ...prev,
          assistantEnabled: true,
          drivingMode: true,
          notificationReaderEnabled: true,
          askToReply: true,
          assistantVolume: boostedVol,
          volumePreset: "loud",
        }));
        nativeCommandBridge.syncAssistantEnabled(true);
        setStatusMessage(
          `Đã bật chế độ Lái xe rảnh tay: tăng âm lượng ${boostedVol}% & tự động đọc tin nhắn.`
        );
        speakText("Đã bật chế độ lái xe rảnh tay. Tôi sẽ tự động đọc thông báo và hỏi bạn trả lời.");
        return;
      }

      if (mode === "background") {
        setSettings((prev) => ({
          ...prev,
          assistantEnabled: true,
          backgroundListening: true,
          floatingWidgetEnabled: true,
          wakeWordEnabled: true,
          autoDuckMusic: true,
          drivingMode: false,
        }));
        nativeCommandBridge.syncAssistantEnabled(true);
        if (nativeCommandBridge.isNativeAndroid()) {
          nativeCommandBridge.showFloatingBubble(true, "Đang chạy nền");
        }
        setStatusMessage("Đã bật chế độ Chạy nền & bong bóng 3D nổi trên các ứng dụng khác.");
      }
    },
    [settings.assistantVolume, settings.customWakePhrase, speakText]
  );

  const activePack = VOICE_PACKS.find((p) => p.id === settings.activeVoicePackId) || VOICE_PACKS[2];

  const smartSuggestions = useMemo(
    () =>
      buildSmartSuggestions({
        textInput,
        aiSuggestions,
        currentHour,
        screenMode,
        settings,
        weatherData,
        isMusicPlaying,
        isFlashlightOn,
        notifications,
        pendingNotifContext,
        lastIntent: history[0]?.intent,
      }),
    [
      textInput,
      aiSuggestions,
      currentHour,
      screenMode,
      settings,
      weatherData,
      isMusicPlaying,
      isFlashlightOn,
      notifications,
      pendingNotifContext,
      history,
    ]
  );

  return (
    <div
      data-theme={settings.themeIntensity}
      className={`min-h-screen bg-gradient-to-br ${bgGradientClass} ${
        isWhiteTheme ? "text-slate-900" : "text-white"
      } relative overflow-x-hidden transition-colors duration-300`}
    >
      {/* Ambient soft light blooms */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className={`absolute -top-32 -left-24 w-96 h-96 rounded-full blur-3xl ${
            isWhiteTheme ? "bg-indigo-300/30" : "bg-violet-500/25"
          }`}
        />
        <div
          className={`absolute top-1/3 -right-24 w-96 h-96 rounded-full blur-3xl ${
            isWhiteTheme ? "bg-sky-300/30" : "bg-blue-500/25"
          }`}
        />
      </div>

      {/* Flashlight Active Torch Overlay */}
      {isFlashlightOn && (
        <div className="fixed inset-0 z-40 pointer-events-none bg-gradient-to-b from-white/35 via-white/10 to-transparent flex justify-center pt-14">
          <div className="pointer-events-auto h-11 px-5 rounded-full liquid-glass-active font-bold text-xs flex items-center gap-2 shadow-2xl">
            <Flashlight size={16} />
            <span>Đèn pin đang BẬT</span>
            <button
              type="button"
              onClick={() => {
                nativeCommandBridge.setFlashlight(false);
                setIsFlashlightOn(false);
              }}
              className="ml-2 px-2.5 py-1 rounded-full bg-white/20 hover:bg-white/30 text-white text-[11px] cursor-pointer"
            >
              Tắt
            </button>
          </div>
        </div>
      )}

      {/* Outgoing Call Simulation Overlay */}
      {activeCallContact && (
        <div
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-sm rounded-3xl p-4 backdrop-blur-xl border shadow-2xl flex items-center justify-between gap-3 ${
            isWhiteTheme
              ? "bg-white/95 border-indigo-200 text-slate-900"
              : "bg-violet-950/90 border-white/30 text-white"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/25 border border-emerald-400/50 flex items-center justify-center">
              <Phone size={20} className="text-emerald-500 animate-bounce" />
            </div>
            <div>
              <div className={`text-sm font-bold ${isWhiteTheme ? "text-slate-900" : "text-white"}`}>
                Đang gọi {activeCallContact}...
              </div>
              <div className={`text-xs ${isWhiteTheme ? "text-slate-600" : "text-white/70"}`}>
                Đang kết nối loa ngoài rảnh tay
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveCallContact(null)}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <PhoneOff size={14} />
            Kết thúc
          </button>
        </div>
      )}

      {/* Contact Disambiguation Modal when multiple device contacts match */}
      {contactDisambiguation && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl glass-surface p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl liquid-glass-active flex items-center justify-center shrink-0">
                  <UserCheck size={18} />
                </div>
                <div>
                  <h3 className={`text-sm font-bold ${isWhiteTheme ? "text-slate-900" : "text-white"}`}>
                    Chọn liên hệ cho "{contactDisambiguation.query}"
                  </h3>
                  <p className={`text-xs ${isWhiteTheme ? "text-slate-600" : "text-white/75"}`}>
                    {contactDisambiguation.action === "sms"
                      ? "Chọn số muốn gửi tin nhắn SMS"
                      : "Chọn số muốn gọi điện thoại"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setContactDisambiguation(null)}
                aria-label="Đóng chọn liên hệ"
                className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${
                  isWhiteTheme
                    ? "bg-indigo-100 hover:bg-indigo-200 text-slate-800"
                    : "bg-white/10 hover:bg-white/20 text-white"
                }`}
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2 max-h-[52vh] overflow-y-auto">
              {contactDisambiguation.matches.map((match: ContactMatch, idx: number) => (
                <button
                  key={`${match.number}-${idx}`}
                  type="button"
                  onClick={() => {
                    const req = contactDisambiguation;
                    setContactDisambiguation(null);
                    if (req.action === "sms") {
                      nativeCommandBridge.sendSmsDirect(
                        match.number,
                        req.smsBody || "",
                        match.name
                      );
                    } else {
                      nativeCommandBridge.callDirectNumber(match.number, match.name);
                      setActiveCallContact(`${match.name} (${match.number})`);
                    }
                  }}
                  className="w-full p-3.5 rounded-2xl liquid-glass-btn flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className={`text-sm font-bold truncate ${isWhiteTheme ? "text-slate-900" : "text-white"}`}>
                      {match.name}
                    </div>
                    <div className={`text-xs font-mono-tabular mt-0.5 ${isWhiteTheme ? "text-indigo-700" : "text-blue-200"}`}>
                      {match.number} {match.label ? `· ${match.label}` : ""}
                    </div>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl liquid-glass-active text-xs font-bold shrink-0">
                    {contactDisambiguation.action === "sms" ? "Nhắn tin" : "Gọi ngay"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Android Top Bar + Pull-Down Quick Settings Panel (2x Swipe) */}
      <AndroidQuickSettingsShade
        assistantName={settings.assistantName}
        assistantEnabled={settings.assistantEnabled}
        isOpen={isStatusShadeOpen}
        isFlashlightOn={isFlashlightOn}
        glass3DEffects={settings.glass3DEffects}
        isLightTheme={isWhiteTheme}
        onToggleShade={() => setIsStatusShadeOpen((v) => !v)}
        onCloseShade={() => setIsStatusShadeOpen(false)}
        onToggleAssistant={toggleAssistantMaster}
        onOpenAppFromTile={() => {
          setIsStatusShadeOpen(false);
          setMainTab("assistant");
          handleSelectScreenMode("home");
        }}
        onToggleFlashlight={() =>
          setIsFlashlightOn((v) => {
            const next = !v;
            nativeCommandBridge.setFlashlight(next);
            return next;
          })
        }
      />

      {/* Top Navigation Bar */}
      <header
        className={`relative z-20 max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 border-b ${
          isWhiteTheme ? "border-indigo-200/80" : "border-white/15"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <GlassBrain3D size={32} glass3DEffects={settings.glass3DEffects} />
          <span
            className={`font-display text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap truncate ${
              isWhiteTheme ? "text-slate-900" : "text-white"
            }`}
          >
            {settings.assistantName || "Trợ Lý AI Việt"}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Synchronized Master BẬT / TẮT Button inside App */}
          <button
            type="button"
            onClick={toggleAssistantMaster}
            aria-pressed={settings.assistantEnabled}
            className={`min-h-[44px] px-3 py-2 rounded-2xl border inline-flex items-center gap-2 text-xs font-extrabold cursor-pointer transition-all whitespace-nowrap ${
              settings.assistantEnabled
                ? "liquid-glass-active"
                : isWhiteTheme
                  ? "bg-white/85 text-slate-700 border-indigo-200 hover:bg-white shadow-sm"
                  : "bg-white/10 text-white/60 border-white/20 opacity-80 hover:opacity-100"
            }`}
          >
            <GlassPower3D size={20} active={settings.assistantEnabled} />
            <span>{settings.assistantEnabled ? "BẬT" : "TẮT"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSourceModalOpen(true)}
            className={`min-h-[44px] px-3.5 py-2 rounded-2xl border inline-flex items-center gap-2 text-xs font-bold cursor-pointer transition-all whitespace-nowrap ${
              isWhiteTheme
                ? "bg-white/85 hover:bg-white border-indigo-200 text-slate-800 shadow-sm"
                : "bg-white/12 hover:bg-white/20 border-white/25 text-white"
            }`}
          >
            <GlassCode3D size={22} />
            <span className="hidden sm:inline">Mã nguồn Android</span>
          </button>

          {/* 3D Settings Gear at Top-Right */}
          <button
            type="button"
            aria-label="Mở Cài đặt"
            onClick={() => setMainTab("settings")}
            className={`min-h-[44px] min-w-[44px] px-3 py-2 rounded-2xl border inline-flex items-center gap-2 text-xs font-bold cursor-pointer transition-all ${
              mainTab === "settings"
                ? "liquid-glass-active"
                : isWhiteTheme
                  ? "bg-white/85 hover:bg-white text-slate-800 border-indigo-200 shadow-sm"
                  : "bg-white/15 hover:bg-white/25 text-white border-white/30"
            }`}
          >
            <GlassGear3D size={26} glass3DEffects={settings.glass3DEffects} />
            <span className="hidden sm:inline">Cài đặt</span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {mainTab === "browser" ? (
          /* SEPARATE DEDICATED SCREEN FOR WEB / FOOD / SHOPPING LINKS (Never below main assistant card) */
          <section className="lg:col-span-12">
            <DedicatedWebProductScreen
              mode={dedicatedMode}
              webUrl={dedicatedWebUrl}
              webQuery={dedicatedWebQuery}
              productResult={productSearchResult}
              isSearchingProducts={isSearchingProducts}
              glass3DEffects={settings.glass3DEffects}
              isLightTheme={isWhiteTheme}
              onBackHome={() => setMainTab("assistant")}
              onNavigateWeb={(url, query) => {
                setDedicatedWebUrl(url);
                if (query) setDedicatedWebQuery(query);
              }}
              onSearchProductKeyword={handleQuickProductSearch}
              onSpeakSummary={(txt) => speakText(txt)}
            />
          </section>
        ) : (
          <>
        {/* LEFT / CENTER STAGE: 3D Mic Hero & Mode Switcher */}
        <section
          className={`lg:col-span-5 ${
            mainTab !== "assistant" ? "hidden lg:block" : "block"
          }`}
        >
          <div
            className={`rounded-3xl p-5 sm:p-6 relative overflow-hidden ${
              settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"
            }`}
          >
            {/* Mode Switcher: Home / Lock Screen / Driving / Background Game-YouTube */}
            <div
              className={`grid grid-cols-4 gap-1.5 p-1 rounded-2xl border mb-5 ${
                isWhiteTheme ? "bg-indigo-100/75 border-indigo-200" : "bg-black/25 border-white/15"
              }`}
            >
              {(
                [
                  ["home", "Chính", GlassHome3D],
                  ["lockscreen", "Khóa máy", GlassLock3D],
                  ["driving", "Lái xe", GlassCar3D],
                  ["background", "Chạy nền", GlassBackground3D],
                ] as const
              ).map(([mode, label, IconComp]) => {
                const active = screenMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleSelectScreenMode(mode)}
                    className={`min-h-[42px] px-2 py-1.5 rounded-xl flex items-center justify-center gap-1.5 text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap border ${
                      active
                        ? "liquid-glass-active"
                        : isWhiteTheme
                          ? "border-transparent text-slate-700 hover:bg-white/85"
                          : "border-transparent text-white/80 hover:bg-white/10"
                    }`}
                  >
                    <IconComp size={18} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Lock Screen Functional Mode Panel */}
            {screenMode === "lockscreen" && (
              <div
                className={`mb-4 p-4 rounded-2xl border text-center ${
                  isWhiteTheme
                    ? "bg-indigo-50/95 border-indigo-200 text-slate-900"
                    : "bg-black/45 border-white/20 text-white"
                }`}
              >
                <div className="text-3xl font-bold font-mono-tabular">
                  {new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                </div>
                <div className={`text-xs mt-1 ${isWhiteTheme ? "text-slate-600" : "text-white/75"}`}>
                  Chế độ khóa máy đang BẬT · Nói "{settings.customWakePhrase}" để đánh thức không cần mở khóa
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={startListening}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl liquid-glass-active text-xs font-bold cursor-pointer"
                  >
                    Nghe lệnh ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUserCommand("Ok trợ lý hôm nay mấy giờ rồi")}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl liquid-glass-btn text-xs font-bold cursor-pointer"
                  >
                    Thử đánh thức
                  </button>
                  {nativeCommandBridge.isNativeAndroid() && !permissions.lockScreenOverlay && (
                    <button
                      type="button"
                      onClick={() => nativeCommandBridge.requestNativePermission("lockScreenOverlay")}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Cấp quyền màn khóa
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Background Game / YouTube Functional Mode Panel */}
            {screenMode === "background" && (
              <div
                className={`mb-4 p-3.5 rounded-2xl border space-y-2.5 ${
                  isWhiteTheme
                    ? "bg-indigo-50/95 border-indigo-200 text-slate-900"
                    : "bg-black/40 border-white/20 text-white"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      Chế độ Chạy nền & Bong bóng 3D đang BẬT
                    </div>
                    <div className={`text-[11px] mt-0.5 ${isWhiteTheme ? "text-indigo-700" : "text-blue-200"}`}>
                      {isSpeaking && settings.autoDuckMusic
                        ? "Đang tự giảm nhạc nền để trợ lý nói..."
                        : isMusicPlaying
                          ? `Âm lượng nhạc: ${settings.mediaVolume}% · Trợ lý: ${settings.assistantVolume}%`
                          : "Sẵn sàng nghe lệnh & tự giảm âm lượng app khác khi nói"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (isMusicPlaying) {
                        nativeCommandBridge.setMusicPlayback(false);
                        setIsMusicPlaying(false);
                      } else {
                        nativeCommandBridge.setMusicPlayback(true);
                        setIsMusicPlaying(true);
                      }
                    }}
                    className="min-h-[38px] shrink-0 px-3 py-1.5 rounded-xl liquid-glass-btn text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Music size={14} />
                    <span>{isMusicPlaying ? "Dừng nhạc" : "Phát nhạc"}</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isMusicPlaying) {
                        nativeCommandBridge.setMusicPlayback(true);
                        setIsMusicPlaying(true);
                      }
                      speakText("Trợ lý đang chạy nền và tự động giảm nhỏ nhạc để bạn nghe rõ lời.");
                    }}
                    className="min-h-[36px] px-3 py-1 rounded-xl liquid-glass-active text-[11px] font-bold cursor-pointer"
                  >
                    Thử Auto-Ducking
                  </button>
                  {nativeCommandBridge.isNativeAndroid() && !permissions.backgroundService && (
                    <button
                      type="button"
                      onClick={() => nativeCommandBridge.requestNativePermission("backgroundService")}
                      className="min-h-[36px] px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Cho phép chạy nền
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Driving Hands-Free Mode Banner */}
            {screenMode === "driving" && (
              <div
                className={`mb-4 p-3.5 rounded-2xl border text-center ${
                  isWhiteTheme
                    ? "bg-indigo-50/95 border-indigo-200 text-slate-900"
                    : "bg-white/15 border-white/30 text-white"
                }`}
              >
                <div className="text-xs font-bold">
                  Chế độ Lái xe / Rảnh tay đang BẬT (Âm lượng {settings.assistantVolume}%)
                </div>
                <div className={`text-[11px] mt-0.5 ${isWhiteTheme ? "text-slate-600" : "text-white/80"}`}>
                  Tự đọc thông báo đến và hỏi trả lời bằng giọng nói — không cần chạm máy
                </div>
                <div className="mt-2.5 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={startListening}
                    className="min-h-[36px] px-3.5 py-1 rounded-xl liquid-glass-active text-xs font-bold cursor-pointer"
                  >
                    Nghe lệnh rảnh tay
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectScreenMode("home")}
                    className="min-h-[36px] px-3.5 py-1 rounded-xl liquid-glass-btn text-xs font-bold cursor-pointer"
                  >
                    Thoát Lái xe
                  </button>
                </div>
              </div>
            )}

            {/* Centerpiece Large 3D Glass Mic + Dynamic Soundwaves & Orbiting Music Notes */}
            <div className="my-2">
              <HeroMic3D
                isListening={isListening}
                isSpeaking={isSpeaking}
                isProcessing={isProcessing}
                isBatteryPaused={
                  !settings.assistantEnabled ||
                  isDeepSleepNow ||
                  (settings.batterySaverFaceDown && isFaceDownSimulated)
                }
                pausedReason={
                  !settings.assistantEnabled
                    ? "Trợ lý đang TẮT (Cài đặt nhanh)"
                    : isDeepSleepNow
                      ? `Đang ngủ sâu (${String(settings.deepSleepStartHour).padStart(2, "0")}h–${String(settings.deepSleepEndHour).padStart(2, "0")}h)`
                      : "Tạm tắt mic (Úp máy)"
                }
                voiceLevel={voiceLevel}
                glass3DEffects={settings.glass3DEffects}
                soundwaveAnimations={settings.soundwaveAnimations}
                isLightTheme={isWhiteTheme}
                onClick={toggleMic}
              />
            </div>

            {/* Active Voice Info & Live Transcript */}
            <div className="text-center space-y-2 mb-5">
              <div className={`text-xs ${isWhiteTheme ? "text-slate-600 font-medium" : "text-white/80"}`}>
                <span>Từ đánh thức: "{settings.customWakePhrase}"</span>
                <span aria-hidden="true"> · </span>
                <span>{activePack.name}</span>
              </div>

              {(liveTranscript || statusMessage) && (
                <div
                  className={`p-3 rounded-2xl border text-xs leading-relaxed ${
                    isWhiteTheme
                      ? "bg-indigo-50/90 border-indigo-200 text-slate-800"
                      : "bg-black/30 border-white/15 text-white"
                  }`}
                >
                  {liveTranscript ? `"${liveTranscript}"` : statusMessage}
                </div>
              )}

              {history[0]?.role === "assistant" && (
                <button
                  type="button"
                  onClick={() => speakText(history[0].text)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                    isWhiteTheme
                      ? "bg-white/95 hover:bg-white border-indigo-200 text-slate-900 shadow-sm"
                      : "bg-white/12 hover:bg-white/18 border-white/25 text-white"
                  }`}
                >
                  <div
                    className={`flex items-center justify-between text-[11px] mb-1 ${
                      isWhiteTheme ? "text-slate-500" : "text-white/75"
                    }`}
                  >
                    <span>Phản hồi gần nhất</span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isWhiteTheme ? "text-indigo-700" : "text-white"
                      }`}
                    >
                      <Volume2 size={13} /> Nghe lại
                    </span>
                  </div>
                  <p className={`text-sm leading-relaxed ${isWhiteTheme ? "text-slate-900" : "text-white"}`}>
                    {history[0].text}
                  </p>
                </button>
              )}
            </div>

            {/* Context-Aware & AI Smart Suggestions */}
            <div className="mb-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div
                  className={`text-[11px] font-semibold flex items-center gap-1.5 ${
                    isWhiteTheme ? "text-slate-800" : "text-white/85"
                  }`}
                >
                  <Sparkles size={13} className={isWhiteTheme ? "text-indigo-600" : "text-violet-200"} />
                  <span>Gợi ý thông minh</span>
                </div>
                <span className={`text-[10px] font-medium ${isWhiteTheme ? "text-indigo-600" : "text-blue-200/90"}`}>
                  {textInput.trim().length >= 2
                    ? "Theo nội dung đang gõ"
                    : aiSuggestions.length > 0
                      ? "Theo AI & ngữ cảnh hiện tại"
                      : "Theo thời tiết, giờ & thiết bị"}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {smartSuggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.category === "typing") {
                        setTextInput("");
                      }
                      handleUserCommand(item.command);
                    }}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-left cursor-pointer transition-all flex items-center gap-2 ${
                      isWhiteTheme
                        ? item.category === "ai" || item.category === "typing"
                          ? "bg-indigo-50/90 hover:bg-indigo-100 border-indigo-300 text-slate-900 shadow-sm"
                          : "bg-white/95 hover:bg-indigo-50 border-indigo-200 text-slate-800 shadow-sm"
                        : item.category === "ai" || item.category === "typing"
                          ? "bg-white/20 hover:bg-white/30 border-white/40 text-white shadow-[0_4px_14px_rgba(139,92,246,0.28)]"
                          : "bg-white/12 hover:bg-white/25 border-white/20 text-white"
                    }`}
                  >
                    <span className="text-xs font-medium">"{item.command}"</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold whitespace-nowrap ${
                        isWhiteTheme ? "bg-indigo-100 text-indigo-700" : "bg-black/25 text-blue-200"
                      }`}
                    >
                      {item.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Text Command Input Fallback */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!textInput.trim()) return;
                handleUserCommand(textInput);
                setTextInput("");
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={`Nói hoặc gõ lệnh cho ${settings.assistantName}...`}
                className={`flex-1 h-12 px-4 rounded-2xl border text-sm focus:outline-none focus:ring-2 ${
                  isWhiteTheme
                    ? "bg-white/95 border-indigo-200 text-slate-900 placeholder-slate-400 focus:ring-indigo-400"
                    : "bg-white/12 border-white/25 text-white placeholder-white/50 focus:ring-white/60"
                }`}
              />
              <button
                type="submit"
                aria-label="Gửi lệnh"
                className="w-12 h-12 rounded-2xl liquid-glass-btn flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Send size={18} />
              </button>
            </form>

            {/* Quick Hardware, Volume & Shopping Strip */}
            <div
              className={`mt-4 pt-4 border-t grid grid-cols-2 sm:grid-cols-4 gap-2 ${
                isWhiteTheme ? "border-indigo-200/70" : "border-white/15"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  if (isMusicPlaying) {
                    nativeCommandBridge.setMusicPlayback(false);
                    setIsMusicPlaying(false);
                  } else {
                    nativeCommandBridge.setMusicPlayback(true);
                    setIsMusicPlaying(true);
                  }
                }}
                className={`min-h-[44px] px-2.5 py-2 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer ${
                  isMusicPlaying
                    ? "liquid-glass-active"
                    : isWhiteTheme
                      ? "bg-white/90 text-slate-800 border-indigo-200 hover:bg-indigo-50 shadow-sm"
                      : "bg-white/10 text-white border-white/20"
                }`}
              >
                <GlassMusic3D size={18} />
                <span className="truncate">{isMusicPlaying ? "Tắt nhạc" : "Mở nhạc"}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setIsFlashlightOn((v) => {
                    const next = !v;
                    nativeCommandBridge.setFlashlight(next);
                    return next;
                  })
                }
                className={`min-h-[44px] px-2.5 py-2 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer ${
                  isFlashlightOn
                    ? "liquid-glass-active"
                    : isWhiteTheme
                      ? "bg-white/90 text-slate-800 border-indigo-200 hover:bg-indigo-50 shadow-sm"
                      : "bg-white/10 text-white border-white/20"
                }`}
              >
                <GlassFlashlight3D size={18} />
                <span className="truncate">Đèn pin</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMainTab("settings");
                  setSettingsTab("volume");
                }}
                className={`min-h-[44px] px-2.5 py-2 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer font-mono-tabular ${
                  isWhiteTheme
                    ? "bg-white/90 text-slate-800 border-indigo-200 hover:bg-indigo-50 shadow-sm"
                    : "bg-white/10 text-white border-white/20 hover:bg-white/20"
                }`}
              >
                <Volume2 size={15} />
                <span>{settings.assistantVolume}%</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleQuickProductSearch(productSearchResult?.query || "quần áo đẹp")
                }
                className={`min-h-[44px] px-2.5 py-2 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer ${
                  isWhiteTheme
                    ? "bg-white/90 text-slate-800 border-indigo-200 hover:bg-indigo-50 shadow-sm"
                    : "bg-white/10 text-white border-white/20 hover:bg-white/20"
                }`}
              >
                <GlassShoppingBag3D size={18} />
                <span className="truncate">Mua sắm</span>
              </button>
            </div>

            {/* Active Reminders Mini List */}
            {reminders.length > 0 && (
              <div
                className={`mt-4 pt-4 border-t space-y-1.5 ${
                  isWhiteTheme ? "border-indigo-200/70" : "border-white/15"
                }`}
              >
                <div
                  className={`text-[11px] font-semibold flex items-center gap-1.5 ${
                    isWhiteTheme ? "text-slate-600" : "text-white/75"
                  }`}
                >
                  <Clock size={12} /> Nhắc nhở đã đặt
                </div>
                {reminders.slice(0, 2).map((rem) => (
                  <div
                    key={rem.id}
                    className={`flex items-center justify-between gap-2 text-xs rounded-xl px-3 py-2 ${
                      isWhiteTheme
                        ? "bg-white/90 border border-indigo-100 text-slate-800"
                        : "bg-white/10 text-white"
                    }`}
                  >
                    <span className="truncate">{rem.text}</span>
                    <span
                      className={`font-mono-tabular font-bold shrink-0 ${
                        isWhiteTheme ? "text-indigo-700" : "text-blue-200"
                      }`}
                    >
                      {rem.time}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT WORKSPACE: Desktop Tabs for Notifications / History / 6-Tab Settings */}
        <section className="lg:col-span-7 space-y-5">
          {/* Desktop Sub-View Switcher */}
          <div
            className={`hidden lg:grid grid-cols-3 gap-2 p-1.5 rounded-2xl border backdrop-blur-xl ${
              isWhiteTheme ? "bg-white/80 border-indigo-200 shadow-sm" : "bg-white/10 border-white/15"
            }`}
          >
            {(
              [
                ["notifications", "Đọc Thông Báo & Quyền", GlassBell3D],
                ["history", "Lịch Sử Trò Chuyện", GlassHistory3D],
                ["settings", "Cài Đặt (6 Tab)", GlassGear3D],
              ] as const
            ).map(([tabId, label, IconComp]) => {
              const active =
                mainTab === tabId || (mainTab === "assistant" && tabId === "settings");
              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setMainTab(tabId)}
                  className={`min-h-[48px] px-4 py-2 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap border ${
                    active
                      ? "liquid-glass-active"
                      : isWhiteTheme
                        ? "border-transparent text-slate-700 hover:bg-indigo-50"
                        : "border-transparent text-white/85 hover:bg-white/10"
                  }`}
                >
                  <IconComp size={20} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Workspace Content */}
          {mainTab === "notifications" && (
            <NotificationsPanel
              settings={settings}
              notifications={notifications}
              permissions={permissions}
              simulatedHour={simulatedHour}
              weatherData={weatherData}
              weatherLoading={weatherLoading}
              onChangeSimulatedHour={setSimulatedHour}
              onSimulateNotification={handleSimulateNotification}
              onReadNotificationItem={(item, forceFull) => {
                const text =
                  forceFull && item.fullNormalizedContent
                    ? item.fullNormalizedContent
                    : item.normalizedContent;
                speakText(text);
              }}
              onSendReply={(notifId, replyText) => {
                const targetNotif = notifications.find((n) => n.id === notifId);
                if (targetNotif) {
                  const pkg =
                    settings.installedApps.find(
                      (a) => a.id === targetNotif.appId || a.packageName === targetNotif.appId
                    )?.packageName || targetNotif.appId;
                  nativeCommandBridge.sendNotificationReply(pkg, replyText);
                }
                setNotifications((prev) =>
                  prev.map((n) => (n.id === notifId ? { ...n, repliedText: replyText } : n))
                );
                speakText(`Đã gửi câu trả lời: ${replyText}`);
              }}
              onRequestPermission={(permKey) => {
                nativeCommandBridge.requestNativePermission(permKey);
                if (permKey === "location") {
                  requestLocationAndWeather();
                  return;
                }
                if (!nativeCommandBridge.isNativeAndroid()) {
                  setPermissions((prev) => ({ ...prev, [permKey]: !prev[permKey] }));
                }
              }}
              onOpenNotificationsSettings={() => {
                setMainTab("settings");
                setSettingsTab("notifications");
              }}
              onRefreshWeatherGps={requestLocationAndWeather}
              onSpeakTodayWeather={handleSpeakTodayWeather}
              onTestWeatherOneHourAlert={handleTestWeatherOneHourAlert}
            />
          )}

          {mainTab === "history" && (
            <HistoryPanel
              history={history}
              glass3DEffects={settings.glass3DEffects}
              isLightTheme={isWhiteTheme}
              onReplayAudio={(item) => speakText(item.text, { packId: item.voicePackId })}
              onClearHistory={() => setHistory([])}
            />
          )}

          {(mainTab === "settings" || mainTab === "assistant") && (
            <div className={mainTab === "assistant" ? "hidden lg:block" : "block"}>
              <SettingsTabsPanel
                settings={settings}
                activeTab={settingsTab}
                onTabChange={setSettingsTab}
                onUpdateSettings={setSettings}
                onTestVoicePack={handleTestVoicePack}
                testingPackId={testingPackId}
                isFaceDownSimulated={isFaceDownSimulated}
                onToggleFaceDown={() => setIsFaceDownSimulated((v) => !v)}
                weatherData={weatherData}
                permissions={permissions}
                onSpeakTodayWeather={handleSpeakTodayWeather}
                onTestWeatherOneHourAlert={handleTestWeatherOneHourAlert}
                onRequestLocation={requestLocationAndWeather}
                onRequestNotificationAccess={() =>
                  nativeCommandBridge.requestNativePermission("notificationAccess")
                }
                onRequestBatteryOptimization={() =>
                  nativeCommandBridge.requestNativePermission("backgroundService")
                }
                onRefreshInstalledApps={() => nativeCommandBridge.requestInstalledAppsAsync()}
              />
            </div>
          )}
        </section>
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (<= 15% viewport height cap) */}
      <nav
        aria-label="Điều hướng chính"
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 backdrop-blur-xl border-t grid grid-cols-4 items-center px-2 ${
          isWhiteTheme
            ? "bg-white/92 border-indigo-200"
            : "bg-[#130833]/90 border-white/20"
        }`}
      >
        {(
          [
            ["assistant", "Trợ lý", GlassMic3DIcon],
            ["notifications", "Thông báo", GlassBell3D],
            ["history", "Lịch sử", GlassHistory3D],
            ["settings", "Cài đặt", GlassGear3D],
          ] as const
        ).map(([tabId, label, IconComp]) => {
          const active = mainTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              onClick={() => setMainTab(tabId)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all cursor-pointer ${
                active
                  ? isWhiteTheme
                    ? "text-indigo-700 scale-105 font-bold drop-shadow-[0_2px_8px_rgba(79,70,229,0.22)]"
                    : "text-white scale-105 drop-shadow-[0_2px_10px_rgba(103,232,249,0.45)]"
                  : isWhiteTheme
                    ? "text-slate-500 hover:text-slate-800"
                    : "text-white/65 opacity-80 hover:opacity-100"
              }`}
            >
              <IconComp size={23} />
              <span className="text-[10px] font-semibold">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Draggable 3D Colorful Floating Widget Bubble */}
      {settings.floatingWidgetEnabled && (
        <motion.button
          type="button"
          drag
          dragMomentum={false}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          onClick={toggleMic}
          aria-label="Widget Trợ lý AI nổi — Bấm để nói"
          title="Widget nổi 3D (có thể kéo thả) — Bấm để nói"
          className={`fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-40 w-16 h-16 rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing ${
            !settings.assistantEnabled
              ? "bg-slate-700/60 border border-white/25 opacity-75"
              : isListening
                ? "bg-gradient-to-br from-cyan-400 via-blue-500 to-fuchsia-600 ring-4 ring-white/75 shadow-[0_0_32px_rgba(103,232,249,0.65)]"
                : "bg-gradient-to-br from-cyan-400/35 via-violet-500/45 to-fuchsia-500/45 backdrop-blur-xl border border-white/60 shadow-[0_12px_30px_rgba(37,99,235,0.58),inset_0_2px_8px_rgba(255,255,255,0.7)]"
          }`}
        >
          {isListening || !settings.assistantEnabled ? (
            <GlassMicOff3DIcon size={32} />
          ) : (
            <GlassMic3DIcon size={36} glass3DEffects={settings.glass3DEffects} />
          )}
        </motion.button>
      )}

      {/* Native Android Kotlin Source Code Modal */}
      <AndroidSourceModal
        isOpen={isSourceModalOpen}
        onClose={() => setIsSourceModalOpen(false)}
      />
    </div>
  );
        }
      
