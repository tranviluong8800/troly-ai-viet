import { ChatHistoryItem } from "../types/assistant";

export interface AssistantCommandPayload {
  message: string;
  assistantName: string;
  voicePackId: string;
  region: string;
  history: ChatHistoryItem[];
  pendingNotificationReply: boolean;
  pendingNotificationSender: string;
}

export interface AssistantCommandResponse {
  reply: string;
  intent: string;
  suggestions: string[];
  intentData?: {
    contactName?: string;
    reminderTime?: string;
    reminderText?: string;
    volumeLevel?: number;
    songQuery?: string;
    replyText?: string;
  };
}

class AssistantApiService {
  private getApiBaseUrl(): string {
    const raw = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || "";
    return raw.replace(/\/+$/, "");
  }

  async sendCommand(payload: AssistantCommandPayload): Promise<AssistantCommandResponse> {
    const res = await fetch(`${this.getApiBaseUrl()}/api/assistant/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || "Không thể kết nối tới máy chủ trợ lý AI.");
    }
    return data as AssistantCommandResponse;
  }
}

export const assistantApiService = new AssistantApiService();
