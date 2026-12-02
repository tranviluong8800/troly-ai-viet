import { SmartFilterSettings } from "../types/assistant";

const EMOJI_MAP: Record<string, string> = {
  "😂": "cười ra nước mắt",
  "🤣": "cười lăn lộn",
  "😊": "mỉm cười",
  "😁": "cười tươi",
  "😍": "thả tim",
  "❤️": "trái tim",
  "♥": "trái tim",
  "💕": "hai trái tim",
  "🔥": "cháy quá",
  "👍": "ok ngón tay cái",
  "👌": "ok chuẩn luôn",
  "🙏": "cảm ơn",
  "😢": "buồn",
  "😭": "khóc",
  "😡": "tức giận",
  "🎉": "chúc mừng",
  "🥳": "ăn mừng",
  "🤔": "đang suy nghĩ",
  "😴": "buồn ngủ",
  "💪": "cố lên",
  "👏": "vỗ tay khen",
  "☀️": "trời nắng",
  "🌧️": "trời mưa",
  "☔": "nhớ mang dù",
};

const DIGIT_WORDS: Record<string, string> = {
  "0": "không",
  "1": "một",
  "2": "hai",
  "3": "ba",
  "4": "bốn",
  "5": "năm",
  "6": "sáu",
  "7": "bảy",
  "8": "tám",
  "9": "chín",
};

function spellDigits(raw: string): string {
  return raw
    .split("")
    .map((ch) => DIGIT_WORDS[ch] ?? ch)
    .join(" ");
}

function formatVietnameseMoney(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "";
  if (amount >= 1_000_000_000) {
    const ty = Math.floor(amount / 1_000_000_000);
    const trieu = Math.round((amount % 1_000_000_000) / 1_000_000);
    return trieu > 0 ? `${ty} tỷ ${trieu} triệu đồng` : `${ty} tỷ đồng`;
  }
  if (amount >= 1_000_000) {
    const trieu = Math.floor(amount / 1_000_000);
    const nghin = Math.round((amount % 1_000_000) / 1_000);
    return nghin > 0 ? `${trieu} triệu ${nghin} nghìn đồng` : `${trieu} triệu đồng`;
  }
  if (amount >= 1_000) {
    const nghin = Math.round(amount / 1_000);
    return `${nghin} nghìn đồng`;
  }
  return `${Math.round(amount)} đồng`;
}

export interface NormalizedSpeechResult {
  spokenText: string;
  fullSpokenText: string;
  isLongMessage: boolean;
}

export function normalizeVietnameseForSpeech(
  rawText: string,
  filter: SmartFilterSettings
): NormalizedSpeechResult {
  let text = rawText.trim();
  if (!text) {
    return { spokenText: "", fullSpokenText: "", isLongMessage: false };
  }

  // 1. Replace URLs / links
  if (filter.replaceLinks) {
    text = text.replace(/https?:\/\/[^\s]+|www\.[^\s]+/gi, " một đường link ");
  }

  // 2. Format currency like 500.000đ, 250k, 1.500.000 đ, $20
  if (filter.formatCurrency) {
    text = text.replace(/(\d[\d.,]*)\s*(k|nghìn|ngàn)\b/gi, (_m, numStr) => {
      const cleaned = Number(numStr.replace(/[.,]/g, ""));
      if (!Number.isFinite(cleaned)) return numStr;
      return formatVietnameseMoney(cleaned * 1000);
    });

    text = text.replace(/(\d[\d.,]*)\s*(tr|triệu)\b/gi, (_m, numStr) => {
      const cleaned = parseFloat(numStr.replace(/,/g, "."));
      if (!Number.isFinite(cleaned)) return numStr;
      return `${cleaned} triệu đồng`;
    });

    text = text.replace(/(\d{1,3}(?:[.,]\d{3})+|\d+)\s*(đ|vnd|vnđ)\b/gi, (_m, numStr) => {
      const cleaned = Number(numStr.replace(/[.,]/g, ""));
      return formatVietnameseMoney(cleaned) || numStr;
    });
  }

  // 3. Spell phone numbers (9 to 11 digits, optionally starting with 0 or +84)
  if (filter.spellPhoneNumbers) {
    text = text.replace(/(?:\+84|0)\d[\d\s.-]{7,11}\d/g, (match) => {
      const digits = match.replace(/\D/g, "");
      if (digits.length >= 9 && digits.length <= 12) {
        return `số ${spellDigits(digits)}`;
      }
      return match;
    });
  }

  // 4. Spell OTP / verification codes (4 to 8 digits near keywords like OTP, mã, xác thực)
  if (filter.spellOtpCodes) {
    text = text.replace(
      /\b(otp|mã(?:\s+xác\s+ thực|\s+otp)?|code)\s*[:#-]?\s*(\d{4,8})\b/gi,
      (_m, label, code) => `${label} ${spellDigits(code)}`
    );
  }

  // 5. Translate common emojis into Vietnamese phrases
  if (filter.translateEmojis) {
    for (const [emoji, meaning] of Object.entries(EMOJI_MAP)) {
      if (text.includes(emoji)) {
        text = text.split(emoji).join(`, ${meaning}, `);
      }
    }
    // Strip any remaining surrogate emoji characters cleanly
    text = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ");
  }

  // 6. Punctuation pauses for natural TTS pacing
  if (filter.punctuationPauses) {
    text = text
      .replace(/\s*([.!?…])\s*/g, "$1 ")
      .replace(/\s*([,;:])\s*/g, "$1 ")
      .replace(/\s{2,}/g, " ")
      .trim();
  } else {
    text = text.replace(/\s{2,}/g, " ").trim();
  }

  const fullSpokenText = text;
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const isLongMessage = filter.summarizeLongMessages && (text.length > 160 || wordCount > 32);

  if (!isLongMessage) {
    return {
      spokenText: text,
      fullSpokenText,
      isLongMessage: false,
    };
  }

  // Summarize long message into first ~18 words + ask whether user wants full reading
  const words = text.split(/\s+/);
  const shortPart = words.slice(0, 18).join(" ").replace(/[,;:.!?…]+$/, "");
  const spokenText = `Tin nhắn dài: ${shortPart}... Bạn có muốn nghe hết không?`;

  return {
    spokenText,
    fullSpokenText,
    isLongMessage: true,
  };
}
