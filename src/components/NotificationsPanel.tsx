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
    <div className="space-y
      
