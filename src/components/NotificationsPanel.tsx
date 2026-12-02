import React, { useState } from "react";
import { Bell, Send, Volume2, ShieldAlert, Clock } from "lucide-react";
import { AssistantSettings, IncomingNotificationItem } from "../types/assistant";

interface NotificationsPanelProps {
  notifications: IncomingNotificationItem[];
  settings: AssistantSettings;
  onSimulateNotification: (params: {
    appId: string;
    appName: string;
    sender: string;
    rawContent: string;
    hour: number;
  }) => void;
  onSpeakText: (text: string) => void;
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({
  notifications,
  settings,
  onSimulateNotification,
  onSpeakText,
}) => {
  const [selectedAppId, setSelectedAppId] = useState(
    settings.installedApps[0]?.id || "zalo"
  );
  const [sender, setSender] = useState("Anh Tuấn");
  const [rawContent, setRawContent] = useState(
    "Chiều nay 4h30 họp xưởng nha, chuyển khoản trước 500k đặt cọc nhé."
  );
  const [hour, setHour] = useState<number>(new Date().getHours());

  const selectedApp =
    settings.installedApps.find((a) => a.id === selectedAppId) ||
    settings.installedApps[0] || { id: "zalo", name: "Zalo" };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawContent.trim()) return;
    onSimulateNotification({
      appId: selectedApp.id,
      appName: selectedApp.name,
      sender: sender.trim() || "Người gửi",
      rawContent: rawContent.trim(),
      hour,
    });
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-2xl border border-white/15 bg-white/8 p-3.5 text-xs text-white backdrop-blur-md"
      >
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-semibold text-cyan-200">
            <Bell className="h-3.5 w-3.5" />
            <span>Giả lập thông báo đến</span>
          </span>
          <span className="flex items-center gap-1 text-[11px] text-white/60">
            <Clock className="h-3 w-3" />
            <span>Khung giờ test: {hour}h</span>
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="mb-1 block text-[10px] text-white/60">Ứng dụng</label>
            <select
              value={selectedApp.id}
              onChange={(e) => setSelectedAppId(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-slate-900 px-2.5 py-2 text-xs text-white outline-none"
            >
              {settings.installedApps.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[10px] text-white/60">Người gửi</label>
            <input
              type="text"
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-slate-900 px-2.5 py-2 text-xs text-white outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[10px] text-white/60">Giờ (0-23)</label>
            <input
              type="number"
              min={0}
              max={23}
              value={hour}
              onChange={(e) =>
                setHour(Math.max(0, Math.min(23, Number(e.target.value) || 0)))
              }
              className="w-full rounded-xl border border-white/15 bg-slate-900 px-2.5 py-2 text-xs text-white outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[10px] text-white/60">Nội dung thông báo</label>
          <textarea
            rows={2}
            value={rawContent}
            onChange={(e) => setRawContent(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-slate-900 px-2.5 py-2 text-xs text-white outline-none"
          />
        </div>

        <button
          type="submit"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-500/30 px-3 py-2 text-xs font-semibold text-cyan-100 ring-1 ring-cyan-300/40 transition hover:bg-cyan-500/40"
        >
          <Send className="h-3.5 w-3.5" />
          <span>Gửi thông báo & kiểm tra đọc</span>
        </button>
      </form>

      <div className="space-y-2.5">
        <p className="px-1 text-[11px] font-semibold text-white/70">
          Lịch sử thông báo ({notifications.length})
        </p>

        {notifications.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center text-xs text-white/55">
            Chưa có thông báo nào.
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item.id}
              className="space-y-2 rounded-2xl border border-white/12 bg-slate-900/70 p-3 text-xs text-white"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold text-cyan-200">
                  {item.appName} • {item.sender}
                </div>
                <span className="text-[10px] text-white/50">
                  {item.timestamp} ({item.hourOfDay}h)
                </span>
              </div>

              <p className="text-[11px] text-white/65">Gốc: {item.rawContent}</p>
              <p className="rounded-xl bg-white/5 p-2 text-xs text-white/95">
                Đọc: {item.normalizedContent}
              </p>

              {item.wasSilencedReason && (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-300">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                  <span>Không đọc: {item.wasSilencedReason}</span>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onSpeakText(item.normalizedContent)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition hover:bg-white/20"
                >
                  <Volume2 className="h-3 w-3" />
                  <span>Đọc lại</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
