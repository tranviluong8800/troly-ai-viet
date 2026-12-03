import { SmartFilterConfig } from "../types/assistant";

export interface NormalizedSpeechResult {
  spokenSummary: string;
  fullSpokenText: string;
  isLongMessage: boolean;
}

const EMOJI_MAP: [RegExp, string][] = [
  [/❤️|❤|💕|💖|💗|💓|💞|😍|🥰|😘/g, " trái tim "],
  [/😂|🤣|😄|😁|😆|😊|🙂/g, " cười tươi "],
  [/😢|😭|😔|😞|🥺/g, " buồn "],
  [/👍|👏|🙌|👌|🔥/g, " khen ngợi "],
  [/🙏/g, " cảm ơn "],
  [/⚠️|🚨|❗/g, " cảnh báo "],
];

const DIGIT_WORDS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];

function spellDigits(digits: string): string {
  return digits
    .split("")
    .map((ch) => {
      const n = Number(ch);
      return Number.isFinite(n) && DIGIT_WORDS[n] ? DIGIT_WORDS[n] : ch;
    })
    .join(" ");
}

function formatVietnameseCurrencyToken(rawNumberStr: string, suffix: string): string {
  const digitsOnly = rawNumberStr.replace(/[.,_\s]/g, "");
  const val = Number(digitsOnly);
  if (!Number.isFinite(val) || val <= 0) {
    return `${rawNumberStr} ${suffix}`.trim();
  }

  const lowerSuffix = suffix.toLowerCase();
  if (lowerSuffix.includes("tr") || lowerSuffix.includes("m")) {
    return `${rawNumberStr} triệu đồng`;
  }
  if (lowerSuffix.includes("k") || lowerSuffix.includes("nghìn") || lowerSuffix.includes("ngàn")) {
    return `${rawNumberStr} nghìn đồng`;
  }
  if (val >= 1_000_000) {
    const millions = Math.floor(val / 1_000_000);
    const thousands = Math.floor((val % 1_000_000) / 1_000);
    return thousands > 0
      ? `${millions} triệu ${thousands} nghìn đồng`
      : `${millions} triệu đồng`;
  }
  if (val >= 1_000) {
    const thousands = Math.floor(val / 1_000);
    return `${thousands} nghìn đồng`;
  }
  return `${val} đồng`;
}

export function normalizeVietnameseForSpeech(
  rawText: string,
  filter: SmartFilterConfig
): NormalizedSpeechResult {
  let text = String(rawText || "").trim();
  if (!text) {
    return { spokenSummary: "", fullSpokenText: "", isLongMessage: false };
  }

  if (filter.replaceLinks) {
    text = text.replace(/https?:\/\/[^\s]+|www\.[^\s]+/gi, " một đường liên kết ");
  }

  if (filter.translateEmojis) {
    for (const [re, word] of EMOJI_MAP) {
      text = text.replace(re, word);
    }
    text = text.replace(/\p{Extended_Pictographic}/gu, " ");
  } else {
    text = text.replace(/\p{Extended_Pictographic}/gu, " ");
  }

  if (filter.spellPhoneNumbers) {
    text = text.replace(/\b0\d[\d.\s-]{7,11}\d\b/g, (match) => {
      const cleanDigits = match.replace(/\D/g, "");
      return cleanDigits.length >= 9 ? `số ${spellDigits(cleanDigits)}` : match;
    });
  }

  if (filter.spellOtpCodes) {
    text = text.replace(
      /\b(?:mã\s*(?:otp|xác\s*thực)?\s*(?:là|:)?\s*)(\d{4,8})\b/gi,
      (_m, code) => `mã xác thực ${spellDigits(code)}`
    );
  }

  if (filter.formatCurrency) {
    text = text.replace(
      /(\d[\d.,]{1,12})\s*(đ|vnđ|vnd|k|tr|triệu|nghìn|ngàn)\b/gi,
      (_m, num, unit) => formatVietnameseCurrencyToken(num, unit)
    );
  }

  if (filter.punctuationPauses) {
    text = text
      .replace(/\s*([,;:])\s*/g, "$1 ")
      .replace(/\s*([.!?…])\s*/g, "$1 ")
      .replace(/\s+/g, " ")
      .trim();
  } else {
    text = text.replace(/\s+/g, " ").trim();
  }

  const threshold = Math.max(60, filter.longMessageThreshold || 140);
  const isLongMessage = Boolean(filter.summarizeLongMessages && text.length > threshold);

  if (!isLongMessage) {
    return {
      spokenSummary: text,
      fullSpokenText: text,
      isLongMessage: false,
    };
  }

  const cutIdx = text.slice(0, threshold).lastIndexOf(" ");
  const shortPart = text.slice(0, cutIdx > 40 ? cutIdx : threshold).trim();
  const spokenSummary = `${shortPart}... Tin nhắn khá dài, bạn có muốn nghe hết không?`;

  return {
    spokenSummary,
    fullSpokenText: text,
    isLongMessage: true,
  };
}
