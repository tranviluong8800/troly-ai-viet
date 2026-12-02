import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Bell,
  Clock,
  Flashlight,
  MessageSquare,
  Mic,
  MicOff,
  Music,
  Phone,
  PhoneOff,
  Send,
  Settings,
  Smartphone,
  Sparkles,
  Volume2,
  Youtube,
} from "lucide-react";
import {
  AssistantSettings,
  ChatHistoryItem,
  EmbeddedBrowserState,
  IncomingNotificationItem,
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
} from "./data/defaultData";
import { normalizeVietnameseForSpeech } from "./utils/vietnameseNormalizer";
import {
  buildSimulatedWeatherScenario,
  buildTodayWeatherSpeech,
  evaluateOneHourAheadWeatherAlert,
} from "./utils/weatherSpeech";
import { audioEngine } from "./utils/audioEngine";
import { buildSmartSuggestions } from "./utils/smartSuggestions";
import { ttsService } from "./services/ttsService";
import { speechRecognitionService } from "./services/speechRecognitionService";
import { notificationSource } from "./services/notificationSource";
import { locationService } from "./services/locationService";
import { assistantApiService } from "./services/assistantApiService";
import { productSearchService } from "./services/productSearchService";
import { nativeCommandBridge } from "./services/nativeCommandBridge";
import {
  GlassBell3D,
  GlassBrain3D,
  GlassCar3D,
  GlassCode3D,
  GlassFlashlight3D,
  GlassGear3D,
  GlassGlobe3D,
  GlassHistory3D,
  GlassLock3D,
  GlassMic3DIcon,
  GlassMusic3D,
  GlassShoppingBag3D,
  HeroMic3D,
} from "./components/GlassIcons3D";
import { SettingsTabsPanel } from "./components/SettingsTabsPanel";
import { NotificationsPanel } from "./components/NotificationsPanel";
import { HistoryPanel } from "./components/HistoryPanel";
import { AndroidSourceModal } from "./components/AndroidSourceModal";
import { AndroidQuickSettingsShade } from "./components/AndroidQuickSettingsShade";
import { ProductSearchPanel } from "./components/ProductSearchPanel";
import { EmbeddedProductBrowser } from "./components/EmbeddedProductBrowser";

const STORAGE_SETTINGS_KEY = "troly_ai_viet_settings_v1";
const STORAGE_HISTORY_KEY = "troly_ai_viet_history_v1";
const STORAGE_REMINDERS_KEY = "troly_ai_viet_reminders_v1";

export default function App() {
  const [settings, setSettings] = useState<AssistantSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  const [history, setHistory] = useState<ChatHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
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
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [{ id: "rem-1", time: "07:00", text: "Uống nước và kiểm tra lịch trình", createdAt: "08:00", completed: false }];
  });

  const [notifications, setNotifications] = useState<IncomingNotificationItem[]>(() =>
    notificationSource.getInitialNotifications()
  );
  const [permissions, setPermissions] = useState<PermissionState>({
    microphone: false,
    notificationAccess: true,
    backgroundService: true,
    lockScreenOverlay: true,
    installedAppsQuery: true,
    location: false,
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
  const [browserState, setBrowserState] = useState<EmbeddedBrowserState>({
    isOpen: false,
    url: "https://tiki.vn",
    title: "Mua sắm trực tuyến",
    history: ["https://tiki.vn"],
    historyIndex: 0,
    reloadKey: 0,
  });

  const [pendingNotifContext, setPendingNotifContext] = useState<{
    notifId: string;
    sender: string;
    fullText?: string;
    awaitingFullConfirm?: boolean;
  } | null>(null);

  const lastWeatherAlertKeyRef = useRef<string>("");

  // Persist settings, history, reminders
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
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
  }, [settings]);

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
      options?: { packId?: string; afterSpeak?: () => void }
    ) => {
      const normalized = normalizeVietnameseForSpeech(rawText, {
        ...settings.smartFilter,
        summarizeLongMessages: false,
      }).fullSpokenText;

      const packId = options?.packId || settings.activeVoicePackId;
      setIsSpeaking(true);
      setStatusMessage("Trợ lý đang nói...");

      await ttsService.speak({
        text: normalized,
        voiceGender: settings.voiceGender,
        voiceRegion: settings.voiceRegion,
        voicePackId: packId,
        speechRate: settings.speechRate,
        onAmplitude: (lvl) => setVoiceLevel(lvl),
        onEnded: () => {
          setIsSpeaking(false);
          setVoiceLevel(0);
          setStatusMessage("");
          options?.afterSpeak?.();
        },
      });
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
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  const handleOpenEmbeddedBrowser = useCallback((url: string, title = "Trang sản phẩm") => {
    const safeUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
    setBrowserState((prev) => {
      const baseHistory = prev.history.slice(0, prev.historyIndex + 1);
      const nextHistory =
        baseHistory[baseHistory.length - 1] === safeUrl ? baseHistory : [...baseHistory, safeUrl];
      return {
        isOpen: true,
        url: safeUrl,
        title,
        history: nextHistory,
        historyIndex: nextHistory.length - 1,
        reloadKey: prev.reloadKey + 1,
      };
    });
  }, []);

  const handleNavigateEmbeddedBrowser = useCallback((url: string, title = "Trang sản phẩm") => {
    const safeUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
    setBrowserState((prev) => {
      const trimmedHistory = prev.history.slice(0, prev.historyIndex + 1);
      const nextHistory =
        trimmedHistory[trimmedHistory.length - 1] === safeUrl
          ? trimmedHistory
          : [...trimmedHistory, safeUrl];
      return {
        ...prev,
        isOpen: true,
        url: safeUrl,
        title,
        history: nextHistory,
        historyIndex: nextHistory.length - 1,
        reloadKey: prev.reloadKey + 1,
      };
    });
  }, []);

  const handleGoBackEmbeddedBrowser = useCallback(() => {
    setBrowserState((prev) => {
      if (prev.historyIndex <= 0) return prev;
      const nextIndex = prev.historyIndex - 1;
      return {
        ...prev,
        url: prev.history[nextIndex],
        historyIndex: nextIndex,
        reloadKey: prev.reloadKey + 1,
      };
    });
  }, []);

  const handleGoForwardEmbeddedBrowser = useCallback(() => {
    setBrowserState((prev) => {
      if (prev.historyIndex >= prev.history.length - 1) return prev;
      const nextIndex = prev.historyIndex + 1;
      return {
        ...prev,
        url: prev.history[nextIndex],
        historyIndex: nextIndex,
        reloadKey: prev.reloadKey + 1,
      };
    });
  }, []);

  const handleReloadEmbeddedBrowser = useCallback(() => {
    setBrowserState((prev) => ({ ...prev, reloadKey: prev.reloadKey + 1 }));
  }, []);

  const handleQuickProductSearch = useCallback(
    async (keyword: string) => {
      const cleaned = keyword.trim();
      if (!cleaned) return;
      setMainTab("assistant");
      setIsSearchingProducts(true);
      try {
        const result = await productSearchService.searchProducts(
          cleaned,
          settings.voiceRegion,
          productSearchService.detectPreferredStoreId(cleaned)
        );
        setProductSearchResult(result);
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

      // Strip wake words if spoken at start
      const wakeRegex = new RegExp(
        `^(hey\\s+${settings.assistantName}|này\\s+${settings.assistantName}|hey\\s+trợ\\s+lý|này\\s+trợ\\s+lý)[,:\\s]*`,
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
        const intent: string = data.intent || "chat";
        const intentData = data.intentData || {};
        let foundProductLinks = undefined;

        // Execute device / app intents via unified client & native bridge
        if (intent === "weather_forecast") {
          const activeWeather = weatherData || (await fetchWeather(10.8231, 106.6297));
          if (activeWeather) {
            finalReplyText = buildTodayWeatherSpeech(activeWeather);
          }
        } else if (intent === "search_product") {
          const rawProductQuery =
            intentData.productQuery ||
            productSearchService.extractProductSearchQuery(effectiveQuery) ||
            effectiveQuery;
          setMainTab("assistant");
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
            finalReplyText =
              data.reply ||
              `Dạ, đã tìm thấy ${result.items.length} link gợi ý cho sản phẩm ${result.query}. Bạn có thể bấm Xem trong app để mở trực tiếp nhé.`;
          } finally {
            setIsSearchingProducts(false);
          }
        } else if (intent === "open_web_url") {
          const targetUrl = intentData.targetUrl || productSearchResult?.items[0]?.url || "https://tiki.vn";
          setMainTab("assistant");
          handleOpenEmbeddedBrowser(targetUrl, "Trình duyệt sản phẩm trong app");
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
              setSettings((p) => ({ ...p, drivingMode: true }));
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
                  settings.installedApps.find((a) => a.id === targetNotif.appId)?.packageName ||
                  targetNotif.appId;
                nativeCommandBridge.sendNotificationReply(pkg, sentMsg);
              }
              setNotifications((prev) =>
                prev.map((n) =>
                  n.id === pendingNotifContext.notifId ? { ...n, repliedText: sentMsg } : n
                )
              );
              setPendingNotifContext(null);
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
      productSearchResult,
      handleOpenEmbeddedBrowser,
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
        onError: () => {},
        onEnded: () => {
          setIsListening(false);
          setVoiceLevel(0);
        },
      });
    } catch {
      setIsListening(false);
      setVoiceLevel(0);
      setStatusMessage("Chưa có quyền Micro trên trình duyệt — bạn có thể cấp quyền hoặc nhập lệnh trực tiếp bên dưới.");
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
    rawContent: string
  ) => {
    const processed = notificationSource.processIncomingNotification({
      appId,
      appName,
      sender,
      rawContent,
      hour: simulatedHour,
      settings,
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
    }: {
      appId: string;
      appName: string;
      sender: string;
      rawContent: string;
    }) => {
      handleSimulateNotification(appId, appName, sender, rawContent);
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
    onSpeechError: () => {
      setIsListening(false);
      setVoiceLevel(0);
      setStatusMessage("Không nghe rõ giọng nói, bạn thử nói lại hoặc nhập bên dưới nhé.");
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
    }: {
      appId: string;
      appName: string;
      sender: string;
      rawContent: string;
    }) => {
      handleSimulateNotification(appId, appName, sender, rawContent);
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
    onSpeechError: () => {
      setIsListening(false);
      setVoiceLevel(0);
      setStatusMessage("Không nghe rõ giọng nói, bạn thử nói lại hoặc nhập bên dưới nhé.");
    },
  };

  // Subscribe to native Android events (Quick Settings Tile, Lockscreen Wake, Proximity, Notifications)
  useEffect(() => {
    return nativeCommandBridge.subscribeNativeEvents({
      onAssistantStateChanged: (enabled) => nativeHandlersRef.current.onAssistantStateChanged(enabled),
      onWakeCommand: (text) => nativeHandlersRef.current.onWakeCommand(text),
      onIncomingNotification: (payload) => nativeHandlersRef.current.onIncomingNotification(payload),
      onProximityChanged: (faceDown) => nativeHandlersRef.current.onProximityChanged(faceDown),
      onFlashlightChanged: (enabled) => nativeHandlersRef.current.onFlashlightChanged(enabled),
      onSpeechInterim: (text) => nativeHandlersRef.current.onSpeechInterim(text),
      onSpeechFinal: (text) => nativeHandlersRef.current.onSpeechFinal(text),
      onSpeechError: () => nativeHandlersRef.current.onSpeechError(),
    });
  }, []);

  const handleTestVoicePack = async (packId: string, sampleText: string) => {
    setTestingPackId(packId);
    await speakText(sampleText, {
      packId,
      afterSpeak: () => setTestingPackId(null),
    });
  };

  const requestLocationAndWeather = useCallback(async () => {
    setWeatherLoading(true);
    const gps = await locationService.requestCurrentPosition();
    setPermissions((p) => ({ ...p, location: gps.granted }));
    await fetchWeather(gps.lat, gps.lon);
    setStatusMessage(gps.message);
  }, [fetchWeather]);

  // Initial weather load + periodic 5-minute refresh
  useEffect(() => {
    fetchWeather(10.8231, 106.6297);
    const id = window.setInterval(() => {
      if (weatherData) {
        fetchWeather(weatherData.lat, weatherData.lon);
      } else {
        fetchWeather(10.8231, 106.6297);
      }
    }, 5 * 60 * 1000);
    return () => clearInterval(id);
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

  // Dynamic purple-blue gradient theme based on Tab 6 setting
  const bgGradientClass = useMemo(() => {
    if (settings.themeIntensity === "deep") {
      return "from-[#1A0B42] via-[#31107A] to-[#172554]";
    }
    if (settings.themeIntensity === "cosmic") {
      return "from-[#0D0521] via-[#220B57] to-[#0F172A]";
    }
    return "from-[#2A0E6E] via-[#6D28D9] to-[#2563EB]";
  }, [settings.themeIntensity]);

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
    <div className={`min-h-screen bg-gradient-to-br ${bgGradientClass} text-white relative overflow-x-hidden transition-colors duration-300`}>
      {/* Ambient soft light blooms */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-violet-500/25 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-blue-500/25 blur-3xl" />
      </div>

      {/* Flashlight Active Torch Overlay */}
      {isFlashlightOn && (
        <div className="fixed inset-0 z-40 pointer-events-none bg-gradient-to-b from-white/35 via-white/10 to-transparent flex justify-center pt-14">
          <div className="pointer-events-auto h-11 px-5 rounded-full bg-white text-violet-950 font-bold text-xs flex items-center gap-2 shadow-2xl">
            <Flashlight size={16} />
            <span>Đèn pin đang BẬT</span>
            <button
              type="button"
              onClick={() => {
                nativeCommandBridge.setFlashlight(false);
                setIsFlashlightOn(false);
              }}
              className="ml-2 px-2.5 py-1 rounded-full bg-violet-900 text-white text-[11px] cursor-pointer"
            >
              Tắt
            </button>
          </div>
        </div>
      )}

      {/* Outgoing Call Simulation Overlay */}
      {activeCallContact && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-sm rounded-3xl p-4 bg-violet-950/90 backdrop-blur-xl border border-white/30 shadow-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/30 border border-emerald-300/50 flex items-center justify-center">
              <Phone size={20} className="text-emerald-200 animate-bounce" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Đang gọi {activeCallContact}...</div>
              <div className="text-xs text-white/70">Đang kết nối loa ngoài rảnh tay</div>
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

      {/* Android Top Bar + Pull-Down Quick Settings Panel (2x Swipe) */}
      <AndroidQuickSettingsShade
        assistantName={settings.assistantName}
        assistantEnabled={settings.assistantEnabled}
        isOpen={isStatusShadeOpen}
        isFlashlightOn={isFlashlightOn}
        glass3DEffects={settings.glass3DEffects}
        onToggleShade={() => setIsStatusShadeOpen((v) => !v)}
        onCloseShade={() => setIsStatusShadeOpen(false)}
        onToggleAssistant={toggleAssistantMaster}
        onOpenAppFromTile={() => {
          setIsStatusShadeOpen(false);
          setMainTab("assistant");
          setScreenMode("home");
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
      <header className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 border-b border-white/15">
        <div className="flex items-center gap-3 min-w-0">
          <GlassBrain3D size={32} glass3DEffects={settings.glass3DEffects} />
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap truncate">
            {settings.assistantName || "Trợ Lý AI Việt"}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Synchronized Master BẬT / TẮT Button inside App */}
          <button
            type="button"
            onClick={toggleAssistantMaster}
            aria-pressed={settings.assistantEnabled}
            className={`min-h-[44px] px-3.5 py-2 rounded-2xl border inline-flex items-center gap-2 text-xs font-extrabold cursor-pointer transition-all whitespace-nowrap ${
              settings.assistantEnabled
                ? "bg-white text-violet-950 border-white shadow-[0_0_18px_rgba(255,255,255,0.55)]"
                : "bg-white/10 text-white/55 border-white/20 opacity-75 hover:opacity-100"
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                settings.assistantEnabled
                  ? "bg-gradient-to-r from-violet-600 to-blue-600"
                  : "bg-slate-400"
              }`}
            />
            <span>{settings.assistantEnabled ? "BẬT" : "TẮT"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSourceModalOpen(true)}
            className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/25 inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer transition-all whitespace-nowrap"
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
                ? "bg-white text-violet-950 border-white shadow-lg"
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
            <div className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl bg-black/25 border border-white/15 mb-5">
              {(
                [
                  ["home", "Chính", Smartphone],
                  ["lockscreen", "Khóa máy", GlassLock3D],
                  ["driving", "Lái xe", GlassCar3D],
                  ["background", "Chạy nền", Youtube],
                ] as const
              ).map(([mode, label, IconComp]) => {
                const active = screenMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setScreenMode(mode)}
                    className={`min-h-[42px] px-2 py-1.5 rounded-xl flex items-center justify-center gap-1.5 text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? "bg-white text-violet-950 shadow-md"
                        : "text-white/80 hover:bg-white/10"
                    }`}
                  >
                    <IconComp size={15} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Lock Screen Simulation Header */}
            {screenMode === "lockscreen" && (
              <div className="mb-4 p-4 rounded-2xl bg-black/45 border border-white/20 text-center">
                <div className="text-3xl font-bold font-mono-tabular text-white">
                  {new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                </div>
                <div className="text-xs text-white/75 mt-1">
                  Màn hình đang khóa · Nói "{settings.customWakePhrase}" để đánh thức không cần mở máy
                </div>
                <button
                  type="button"
                  onClick={() => handleUserCommand(`${settings.customWakePhrase} hôm nay mấy giờ rồi`)}
                  className="mt-3 min-h-[38px] px-4 py-1.5 rounded-xl bg-white text-violet-950 text-xs font-bold cursor-pointer"
                >
                  Đánh thức từ màn hình khóa
                </button>
              </div>
            )}

            {/* Background Game / YouTube Simulation */}
            {screenMode === "background" && (
              <div className="mb-4 p-3.5 rounded-2xl bg-black/40 border border-white/20 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    Đang chạy nền: YouTube / Game Liên Quân
                  </div>
                  <div className="text-[11px] text-blue-200 mt-0.5">
                    {isSpeaking && settings.autoDuckMusic
                      ? "Đang tự giảm nhạc nền để trợ lý nói..."
                      : isMusicPlaying
                        ? `Âm lượng nhạc: ${settings.mediaVolume}% · Trợ lý: ${settings.assistantVolume}%`
                        : "Nhấn Phát nhạc để test tính năng tự giảm nhạc khi nói"}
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
                  className="min-h-[40px] shrink-0 px-3 py-1.5 rounded-xl bg-white text-violet-950 text-xs font-bold cursor-pointer"
                >
                  {isMusicPlaying ? "Dừng nhạc" : "Phát nhạc"}
                </button>
              </div>
            )}

            {/* Driving Mode Banner */}
            {screenMode === "driving" && (
              <div className="mb-4 p-3.5 rounded-2xl bg-white/15 border border-white/30 text-center">
                <div className="text-xs font-bold text-white">Chế độ lái xe / Rảnh tay đang bật</div>
                <div className="text-[11px] text-white/80 mt-0.5">
                  Chỉ nghe và nói hoàn toàn — không cần nhìn hay chạm điện thoại
                </div>
              </div>
            )}

            {/* Centerpiece Large 3D Glass Mic + Dynamic Soundwaves */}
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
                onClick={toggleMic}
              />
            </div>

            {/* Active Voice Info & Live Transcript */}
            <div className="text-center space-y-2 mb-5">
              <div className="text-xs text-white/80">
                <span>Từ đánh thức: "{settings.customWakePhrase}"</span>
                <span aria-hidden="true"> · </span>
                <span>{activePack.name}</span>
              </div>

              {(liveTranscript || statusMessage) && (
                <div className="p-3 rounded-2xl bg-black/30 border border-white/15 text-xs text-white leading-relaxed">
                  {liveTranscript ? `"${liveTranscript}"` : statusMessage}
                </div>
              )}

              {history[0]?.role === "assistant" && (
                <button
                  type="button"
                  onClick={() => speakText(history[0].text)}
                  className="w-full text-left p-3.5 rounded-2xl bg-white/12 hover:bg-white/18 border border-white/25 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-[11px] text-white/75 mb-1">
                    <span>Phản hồi gần nhất</span>
                    <span className="inline-flex items-center gap-1 text-white font-semibold">
                      <Volume2 size={13} /> Nghe lại
                    </span>
                  </div>
                  <p className="text-sm text-white leading-relaxed">{history[0].text}</p>
                </button>
              )}
            </div>

            {/* Context-Aware & AI Smart Suggestions */}
            <div className="mb-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="text-[11px] font-semibold text-white/85 flex items-center gap-1.5">
                  <Sparkles size={13} className="text-violet-200" />
                  <span>Gợi ý thông minh</span>
                </div>
                <span className="text-[10px] text-blue-200/90 font-medium">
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
                      item.category === "ai" || item.category === "typing"
                        ? "bg-white/20 hover:bg-white/30 border-white/40 text-white shadow-[0_4px_14px_rgba(139,92,246,0.28)]"
                        : "bg-white/12 hover:bg-white/25 border-white/20 text-white"
                    }`}
                  >
                    <span className="text-xs font-medium">"{item.command}"</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-black/25 text-blue-200 font-semibold whitespace-nowrap">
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
                className="flex-1 h-12 px-4 rounded-2xl bg-white/12 border border-white/25 text-sm text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/60"
              />
              <button
                type="submit"
                aria-label="Gửi lệnh"
                className="w-12 h-12 rounded-2xl bg-white text-violet-950 flex items-center justify-center shrink-0 hover:bg-white/90 cursor-pointer shadow-lg"
              >
                <Send size={18} />
              </button>
            </form>

            {/* Quick Hardware, Volume & Shopping Strip */}
            <div className="mt-4 pt-4 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-2">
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
                    ? "bg-white text-violet-950 border-white"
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
                    ? "bg-white text-violet-950 border-white"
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
                className="min-h-[44px] px-2.5 py-2 rounded-xl border bg-white/10 text-white border-white/20 hover:bg-white/20 flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer font-mono-tabular"
              >
                <Volume2 size={15} />
                <span>{settings.assistantVolume}%</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleOpenEmbeddedBrowser(
                    productSearchResult?.items[0]?.url || "https://tiki.vn",
                    productSearchResult?.items[0]?.title || "Trình duyệt mua sắm trong app"
                  )
                }
                className="min-h-[44px] px-2.5 py-2 rounded-xl border bg-white/10 text-white border-white/20 hover:bg-white/20 flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
              >
                {productSearchResult ? <GlassShoppingBag3D size={18} /> : <GlassGlobe3D size={18} />}
                <span className="truncate">Web SP</span>
              </button>
            </div>

            {/* Active Reminders Mini List */}
            {reminders.length > 0 && (
              <div className="mt-4 pt-4 border-t border-white/15 space-y-1.5">
                <div className="text-[11px] font-semibold text-white/75 flex items-center gap-1.5">
                  <Clock size={12} /> Nhắc nhở đã đặt
                </div>
                {reminders.slice(0, 2).map((rem) => (
                  <div
                    key={rem.id}
                    className="flex items-center justify-between gap-2 text-xs bg-white/10 rounded-xl px-3 py-2"
                  >
                    <span className="truncate text-white">{rem.text}</span>
                    <span className="font-mono-tabular font-bold text-blue-200 shrink-0">
                      {rem.time}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mobile Product Search Results Panel (shown right under Assistant Card on < lg) */}
          {(isSearchingProducts || productSearchResult) && (
            <div className="mt-4 lg:hidden">
              <ProductSearchPanel
                result={productSearchResult}
                isSearching={isSearchingProducts}
                glass3DEffects={settings.glass3DEffects}
                onSearchKeyword={handleQuickProductSearch}
                onOpenInEmbeddedBrowser={handleOpenEmbeddedBrowser}
                onSpeakSummary={(txt) => speakText(txt)}
                onClose={() => setProductSearchResult(null)}
              />
            </div>
          )}
        </section>

        {/* RIGHT WORKSPACE: Desktop Tabs for Notifications / History / 6-Tab Settings */}
        <section className="lg:col-span-7 space-y-5">
          {/* Desktop Sub-View Switcher */}
          <div className="hidden lg:grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xl">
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
                  className={`min-h-[48px] px-4 py-2 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-white text-violet-950 shadow-lg"
                      : "text-white/85 hover:bg-white/10"
                  }`}
                >
                  <IconComp size={20} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Desktop Product Search Results Panel */}
          {(isSearchingProducts || productSearchResult) && mainTab === "assistant" && (
            <div className="hidden lg:block">
              <ProductSearchPanel
                result={productSearchResult}
                isSearching={isSearchingProducts}
                glass3DEffects={settings.glass3DEffects}
                onSearchKeyword={handleQuickProductSearch}
                onOpenInEmbeddedBrowser={handleOpenEmbeddedBrowser}
                onSpeakSummary={(txt) => speakText(txt)}
                onClose={() => setProductSearchResult(null)}
              />
            </div>
          )}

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
                    settings.installedApps.find((a) => a.id === targetNotif.appId)?.packageName ||
                    targetNotif.appId;
                  nativeCommandBridge.sendNotificationReply(pkg, replyText);
                }
                setNotifications((prev) =>
                  prev.map((n) => (n.id === notifId ? { ...n, repliedText: replyText } : n))
                );
                speakText(`Đã gửi câu trả lời: ${replyText}`);
              }}
              onRequestPermission={(permKey) => {
                nativeCommandBridge.requestNativePermission(permKey);
                if (permKey === "location" && !permissions.location) {
                  requestLocationAndWeather();
                  return;
                }
                setPermissions((prev) => ({ ...prev, [permKey]: !prev[permKey] }));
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
                isMusicPlaying={isMusicPlaying}
                onToggleMusic={() => {
                  if (isMusicPlaying) {
                    nativeCommandBridge.setMusicPlayback(false);
                    setIsMusicPlaying(false);
                  } else {
                    nativeCommandBridge.setMusicPlayback(true);
                    setIsMusicPlaying(true);
                  }
                }}
                isFaceDownSimulated={isFaceDownSimulated}
                onToggleFaceDown={() => setIsFaceDownSimulated((v) => !v)}
                weatherData={weatherData}
                onSpeakTodayWeather={handleSpeakTodayWeather}
                onTestWeatherOneHourAlert={handleTestWeatherOneHourAlert}
                onRequestLocation={requestLocationAndWeather}
              />
            </div>
          )}
        </section>
      </main>

      {/* Mobile Bottom Navigation Bar (<= 15% viewport height cap) */}
      <nav
        aria-label="Điều hướng chính"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-[#130833]/90 backdrop-blur-xl border-t border-white/20 grid grid-cols-4 items-center px-2"
      >
        {(
          [
            ["assistant", "Trợ lý", Mic],
            ["notifications", "Thông báo", Bell],
            ["history", "Lịch sử", MessageSquare],
            ["settings", "Cài đặt", Settings],
          ] as const
        ).map(([tabId, label, IconComp]) => {
          const active = mainTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              onClick={() => setMainTab(tabId)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer ${
                active ? "text-white" : "text-white/55"
              }`}
            >
              <IconComp size={20} strokeWidth={active ? 2.4 : 1.8} />
              <span className="text-[10px] font-semibold">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Draggable 3D Purple Floating Widget Bubble */}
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
              ? "bg-slate-700/60 border border-white/20 opacity-60 grayscale"
              : isListening
                ? "bg-gradient-to-br from-blue-500 to-violet-600 ring-4 ring-white/70 shadow-[0_0_32px_rgba(255,255,255,0.65)]"
                : "bg-gradient-to-br from-violet-500/80 to-blue-600/80 backdrop-blur-xl border border-white/50 shadow-[0_12px_30px_rgba(37,99,235,0.55),inset_0_2px_6px_rgba(255,255,255,0.6)]"
          }`}
        >
          {isListening || !settings.assistantEnabled ? (
            <MicOff size={24} className="text-white" />
          ) : (
            <GlassMic3DIcon size={34} glass3DEffects={settings.glass3DEffects} />
          )}
        </motion.button>
      )}

      {/* Embedded Product Browser Modal */}
      <EmbeddedProductBrowser
        browserState={browserState}
        productLinks={productSearchResult?.items}
        lastQuery={productSearchResult?.query}
        onNavigate={handleNavigateEmbeddedBrowser}
        onGoBack={handleGoBackEmbeddedBrowser}
        onGoForward={handleGoForwardEmbeddedBrowser}
        onReload={handleReloadEmbeddedBrowser}
        onSearchProductFromBar={handleQuickProductSearch}
        onClose={() => setBrowserState((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Native Android Flutter + Kotlin Source Code Modal */}
      <AndroidSourceModal
        isOpen={isSourceModalOpen}
        onClose={() => setIsSourceModalOpen(false)}
      />
    </div>
  );
                                     }
                  
