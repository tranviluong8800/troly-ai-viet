import React, { useState } from "react";
import { Bell, CheckCircle2, Clock, CloudRain, Droplets, MapPin, Send, Volume2, Wind, XCircle } from "lucide-react";
import {
  AssistantSettings,
  IncomingNotificationItem,
  PermissionState,
  WeatherForecastData,
} from "../types/assistant";
import { notificationSource } from "../services/notificationSource";
import { GlassBell3D, GlassShield3D } from "./GlassIcons3D";

interface NotificationsPanelProps {
  settings: AssistantSettings;
  notifications: IncomingNotificationItem[];
  permissions: PermissionState;
  simulatedHour: number;
  weatherData: WeatherForecastData | null;
  weatherLoading: boolean;
  onChangeSimulatedHour: (hour: number) => void;
  onSimulateNotification: (appId: string, appName: string, sender: string, rawContent: string) => void;
  onReadNotificationItem: (item: IncomingNotificationItem, forceFull?: boolean) => void;
  onSendReply: (notifId: string, replyText: string) => void;
  onRequestPermission: (permKey: keyof PermissionState) => void;
  onOpenNotificationsSettings: () => void;
  onRefreshWeatherGps: () => void;
  onSpeakTodayWeather: () => void;
  onTestWeatherOneHourAlert: (scenario?: "rain" | "hot" | "cold" | "storm") => void;
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({
  settings,
  notifications,
  permissions,
  simulatedHour,
  weatherData,
  weatherLoading,
  onChangeSimulatedHour,
  onSimulateNotification,
  onReadNotificationItem,
  onSendReply,
  onRequestPermission,
  onOpenNotificationsSettings,
  onRefreshWeatherGps,
  onSpeakTodayWeather,
  onTestWeatherOneHourAlert,
}) => {
  const [customAppId, setCustomAppId] = useState("zalo");
  const [customSender, setCustomSender] = useState("Mẹ");
  const [customMessage, setCustomMessage] = useState(
    "Chuyển khoản 5.500.000đ xong gọi 0795678923 nha con ❤️"
  );
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const permissionItems: { key: keyof PermissionState; title: string; detail: string }[] = [
    { key: "microphone", title: "Quyền Micro (RECORD_AUDIO)", detail: "Nghe lệnh thoại & từ đánh thức" },
    { key: "notificationAccess", title: "Quyền Đọc Thông Báo", detail: "Lắng nghe Zalo, Messenger, Ngân hàng" },
    { key: "backgroundService", title: "Quyền Chạy Nền 24/7", detail: "Nghe khi chơi game, xem YouTube" },
    { key: "lockScreenOverlay", title: "Màn Hình Khóa & Widget Nổi", detail: "Mở trợ lý khi tắt máy & nút tím 3D" },
    { key: "installedAppsQuery", title: "Đọc Danh Sách App Đã Cài Đặt", detail: "Hiển thị tất cả App để tích chọn" },
    { key: "location", title: "Quyền Vị Trí (GPS)", detail: "Xác định thành phố để báo thời tiết trước 1h" },
  ];

  const isSimulatedHourAllowed = settings.allowedHours[simulatedHour];

  return (
    <div className="space-y-5">
      {/* Quyền hệ thống Android */}
      <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
        <div className="flex items-center gap-3 mb-3">
          <GlassShield3D size={28} />
          <div>
            <h3 className="text-base font-bold text-white">Cấp Quyền Hoạt Động Đầy Đủ</h3>
            <p className="text-xs text-white/75">Bấm từng mục để cấp quyền Micro, Thông báo, Chạy nền, Màn hình khóa & Danh sách App</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {permissionItems.map((perm) => {
            const granted = permissions[perm.key];
            return (
              <button
                key={perm.key}
                type="button"
                onClick={() => onRequestPermission(perm.key)}
                className={`min-h-[54px] p-3 rounded-2xl border flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
                  granted
                    ? "bg-white/15 border-white/40 text-white"
                    : "bg-amber-400/15 border-amber-300/45 text-white hover:bg-amber-400/25"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{perm.title}</div>
                  <div className="text-[11px] opacity-75 truncate">{perm.detail}</div>
                </div>
                <span className="shrink-0 text-xs font-bold px-2.5 py-1 rounded-lg bg-white/15">
                  {granted ? "Đã cấp" : "Cấp quyền"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dự báo thời tiết GPS theo giờ & Cảnh báo trước 1 tiếng */}
      <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-400/40 to-violet-500/40 border border-white/40 flex items-center justify-center">
              <CloudRain size={20} className="text-white" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Dự Báo Thời Tiết Theo Giờ {weatherData ? `· ${weatherData.locationName}` : ""}
              </h3>
              <p className="text-xs text-white/75">
                {weatherData
                  ? `${weatherData.provider} · Cập nhật ${weatherData.updatedAt}`
                  : "Cấp GPS để lấy nhiệt độ, độ ẩm, gió và khả năng mưa từng giờ"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefreshWeatherGps}
            disabled={weatherLoading}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
          >
            <MapPin size={14} />
            {weatherLoading ? "Đang lấy GPS..." : "Cập nhật vị trí GPS"}
          </button>
        </div>

        {weatherData && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-3">
              <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                <div className="text-[11px] text-white/70">Hiện tại</div>
                <div className="text-xl font-bold font-mono-tabular text-white">
                  {Math.round(weatherData.current.tempC)}°C
                </div>
                <div className="text-xs text-blue-200 truncate">{weatherData.current.condition}</div>
              </div>
              <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                <div className="text-[11px] text-white/70 flex items-center gap-1">
                  <Droplets size={12} /> Độ ẩm
                </div>
                <div className="text-xl font-bold font-mono-tabular text-white">
                  {Math.round(weatherData.current.humidity)}%
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                <div className="text-[11px] text-white/70 flex items-center gap-1">
                  <Wind size={12} /> Gió
                </div>
                <div className="text-xl font-bold font-mono-tabular text-white">
                  {Math.round(weatherData.current.windKmh)} km/h
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                <div className="text-[11px] text-white/70 flex items-center gap-1">
                  <CloudRain size={12} /> Khả năng mưa
                </div>
                <div className="text-xl font-bold font-mono-tabular text-white">
                  {Math.round(weatherData.current.rainChance)}%
                </div>
              </div>
            </div>

            {/* Upcoming 6 hours strip */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
              {weatherData.hourly.slice(0, 6).map((h, i) => (
                <div
                  key={`${h.isoTime}-${i}`}
                  className="p-2 rounded-xl bg-black/25 border border-white/10 text-center"
                >
                  <div className="text-[11px] font-mono-tabular text-white/75">
                    {String(h.hour).padStart(2, "0")}:00
                  </div>
                  <div className="text-sm font-bold font-mono-tabular text-white mt-0.5">
                    {Math.round(h.tempC)}°
                  </div>
                  <div className="text-[10px] text-blue-200 font-mono-tabular">
                    Mưa {Math.round(h.rainChance)}%
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onSpeakTodayWeather}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-violet-950 text-xs font-bold hover:bg-white/90 cursor-pointer"
          >
            <Volume2 size={14} />
            Nghe thử dự báo hôm nay
          </button>
          <button
            type="button"
            onClick={() => onTestWeatherOneHourAlert("rain")}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white cursor-pointer"
          >
            Thử báo sắp mưa (1h tới)
          </button>
          <button
            type="button"
            onClick={() => onTestWeatherOneHourAlert("hot")}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white cursor-pointer"
          >
            Thử báo nắng gắt 36°C
          </button>
          <button
            type="button"
            onClick={() => onTestWeatherOneHourAlert("cold")}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white cursor-pointer"
          >
            Thử báo trời lạnh 17°C
          </button>
        </div>
      </div>

      {/* Giả lập thông báo đến & Kiểm tra khung giờ 24h */}
      <div className={`rounded-3xl p-5 ${settings.glass3DEffects ? "glass-surface" : "glass-surface-flat"}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <GlassBell3D size={28} />
            <div>
              <h3 className="text-base font-bold text-white">Thử Đọc Thông Báo Đến</h3>
              <p className="text-xs text-white/75">
                Kiểm tra lọc theo App đã tích, Bảng 24 giờ và Bộ lọc chuẩn hóa tiếng Việt
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenNotificationsSettings}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
          >
            Chọn App & Bảng 24 Giờ
          </button>
        </div>

        {/* Giờ thử nghiệm để kiểm chứng bảng 24h */}
        <div className="p-3.5 rounded-2xl bg-black/25 border border-white/15 mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-white">
            <Clock size={15} />
            <span>Giờ giả lập hiện tại:</span>
            <select
              value={simulatedHour}
              onChange={(e) => onChangeSimulatedHour(Number(e.target.value))}
              aria-label="Chọn giờ giả lập"
              className="px-2.5 py-1.5 rounded-lg bg-violet-900 border border-white/30 text-white font-mono-tabular font-bold"
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, "0")}:00
                </option>
              ))}
            </select>
          </div>
          <div className="text-xs font-semibold">
            {isSimulatedHourAllowed ? (
              <span className="text-emerald-300 inline-flex items-center gap-1">
                <CheckCircle2 size={14} /> Giờ {String(simulatedHour).padStart(2, "0")}h đang ĐƯỢC TÍCH — Sẽ đọc thành tiếng
              </span>
            ) : (
              <span className="text-amber-300 inline-flex items-center gap-1">
                <XCircle size={14} /> Giờ {String(simulatedHour).padStart(2, "0")}h đang BỎ TÍCH — Im lặng không đọc
              </span>
            )}
          </div>
        </div>

        {/* Nút bấm nhanh các mẫu thông báo thực tế */}
        <div className="flex flex-wrap gap-2 mb-4">
          {notificationSource.getSampleTemplates().map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSimulateNotification(tpl.appId, tpl.appName, tpl.sender, tpl.rawContent)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              + {tpl.label}
            </button>
          ))}
        </div>

        {/* Form tự nhập thông báo đến */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={customAppId}
            onChange={(e) => setCustomAppId(e.target.value)}
            aria-label="Chọn ứng dụng gửi thông báo"
            className="h-11 px-3 rounded-xl bg-violet-950/90 border border-white/25 text-white text-xs font-semibold"
          >
            {settings.installedApps.map((appItem) => (
              <option key={appItem.id} value={appItem.id}>
                {appItem.name} {appItem.enabled ? "(Đã tích)" : "(Chưa tích)"}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={customSender}
            onChange={(e) => setCustomSender(e.target.value)}
            placeholder="Tên người gửi..."
            className="h-11 px-3 rounded-xl bg-white/10 border border-white/25 text-white text-xs placeholder-white/40"
          />
          <button
            type="button"
            onClick={() => {
              const appObj = settings.installedApps.find((a) => a.id === customAppId);
              if (!customMessage.trim()) return;
              onSimulateNotification(
                customAppId,
                appObj?.name || "Zalo",
                customSender.trim() || "Ai đó",
                customMessage.trim()
              );
            }}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white text-violet-950 text-xs font-bold hover:bg-white/90 cursor-pointer"
          >
            <Bell size={14} />
            Gửi thông báo thử
          </button>
        </div>
        <input
          type="text"
          value={customMessage}
          onChange={(e) => setCustomMessage(e.target.value)}
          placeholder="Nhập nội dung tin nhắn có số tiền, SĐT, OTP, link, emoji..."
          className="mt-2.5 w-full h-11 px-3.5 rounded-xl bg-white/10 border border-white/25 text-white text-xs placeholder-white/40"
        />
      </div>

      {/* Danh sách thông báo đã nhận */}
      <div className="space-y-3">
        {notifications.map((item) => (
          <div
            key={item.id}
            className={`rounded-2xl p-4 border ${
              item.wasRead
                ? "bg-white/12 border-white/25"
                : "bg-white/5 border-white/10 opacity-85"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2 text-xs text-white/80">
                <span className="font-bold text-white">{item.appName}</span>
                <span aria-hidden="true">·</span>
                <span>{item.sender}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{item.timestamp} ({String(item.hour).padStart(2, "0")}h)</span>
              </div>
              <span className="text-[11px] font-semibold text-white/80">
                {item.wasRead ? "Đã đọc thành tiếng" : `Bỏ qua: ${item.skipReason}`}
              </span>
            </div>

            <p className="text-sm text-white mb-2">{item.rawContent}</p>

            <div className="text-xs text-blue-200 bg-black/25 rounded-xl p-2.5 mb-3">
              <span className="font-semibold text-white">Câu trợ lý đọc: </span>
              "{item.normalizedContent}"
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onReadNotificationItem(item, false)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-violet-950 text-xs font-bold hover:bg-white/90 cursor-pointer"
              >
                <Volume2 size={14} />
                Đọc lại
              </button>

              {item.isLongMessage && (
                <button
                  type="button"
                  onClick={() => onReadNotificationItem(item, true)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
                >
                  Nghe hết nội dung
                </button>
              )}

              {item.repliedText ? (
                <span className="text-xs text-emerald-300 font-semibold">
                  Đã trả lời: "{item.repliedText}"
                </span>
              ) : (
                <div className="flex-1 min-w-[200px] flex gap-1.5">
                  <input
                    type="text"
                    value={replyDrafts[item.id] ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Trả lời nhanh tin nhắn này..."
                    className="flex-1 h-10 px-3 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder-white/40"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const txt = (replyDrafts[item.id] || "").trim();
                      if (!txt) return;
                      onSendReply(item.id, txt);
                      setReplyDrafts((prev) => ({ ...prev, [item.id]: "" }));
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Send size={13} />
                    Gửi
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
