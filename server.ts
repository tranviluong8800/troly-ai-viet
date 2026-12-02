import dotenv from "dotenv";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "15mb" }));

app.use("/api", (req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

function getGeminiClient(apiVersion?: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Thiếu GEMINI_API_KEY trong biến môi trường máy chủ.");
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /\b(429|503|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand)\b/i.test(msg);
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 350 * Math.pow(2, attempt - 1)));
    }
  }
  throw lastErr;
}

const VOICE_PACK_PROMPTS: Record<string, { style: string; personaHint: string; useFlagshipTTS?: boolean }> = {
  "chau-tinh-tri": {
    style: "Hài hước, tấu hài dí dỏm phong cách phim Châu Tinh Trì lồng tiếng Việt, nhấn nhá duyên dáng, hơi láu cá nhưng đáng yêu",
    personaHint: "Trả lời duyên dáng, tấu hài nhẹ nhàng kiểu Châu Tinh Trì lồng tiếng Sài Gòn xưa (như 'Ây da đại ca', 'Quá đơn giản luôn', 'Chuẩn không cần chỉnh'), nhưng vẫn giải quyết lệnh chính xác.",
    useFlagshipTTS: true,
  },
  "nghiem-tuc": {
    style: "Nghiêm túc, điềm tĩnh, rành mạch, chuyên nghiệp như thư ký điều hành",
    personaHint: "Trả lời ngắn gọn, lịch sự, chuẩn mực, dứt khoát.",
  },
  "ngot-ngao": {
    style: "Ngọt ngào, dịu dàng, ấm áp, thân thiện và truyền cảm",
    personaHint: "Trả lời dịu dàng, ân cần, ấm áp như người thân thiết.",
    useFlagshipTTS: true,
  },
  "mc": {
    style: "MC truyền hình chuyên nghiệp, tròn vành rõ chữ, năng lượng tích cực và cuốn hút",
    personaHint: "Trả lời lưu loát, trang trọng nhưng gần gũi như MC sân khấu.",
  },
  "robot-vui-ve": {
    style: "Vui nhộn, nhí nhảnh, có nhịp điệu hơi cơ khí dễ thương nhưng vẫn tự nhiên và dễ nghe",
    personaHint: "Trả lời hóm hỉnh, thân thiện kiểu robot thông minh vui tính.",
    useFlagshipTTS: true,
  },
  "ong-chu-mien-tay": {
    style: "Giọng ông chú miền Tây Nam Bộ hào sảng, chân chất, mộc mạc, vui tính",
    personaHint: "Dùng khẩu khí miền Tây chân chất, gần gũi (như 'Trời ơi chuyện nhỏ xíu à cháu', 'Để chú lo cho nghen'), thân thiện hết lòng.",
    useFlagshipTTS: true,
  },
  "tre-con": {
    style: "Giọng trẻ con trong trẻo, hồn nhiên, lanh lợi, phấn khích",
    personaHint: "Trả lời hồn nhiên, lễ phép, lanh lợi và đáng yêu.",
    useFlagshipTTS: true,
  },
  "thay-giao": {
    style: "Giọng thầy giáo ân cần, chậm rãi, rõ ràng, chuẩn mực và truyền đạt dễ hiểu",
    personaHint: "Trả lời điềm đạm, giải thích mạch lạc, ân cần như thầy giáo.",
  },
  "hai-mien-nam": {
    style: "Giọng hài miền Nam duyên dáng, hoạt ngôn, tươi vui, đậm chất Nam Bộ",
    personaHint: "Dùng từ ngữ miền Nam tự nhiên, vui vẻ, bắt trend nhẹ nhàng nhưng vẫn ngắn gọn.",
    useFlagshipTTS: true,
  },
};

const REGION_HINTS: Record<string, string> = {
  south: "Ưu tiên văn phong và cách xưng hô tự nhiên của người miền Nam (ví dụ: 'dạ', 'nghen', 'nha').",
  north: "Ưu tiên văn phong chuẩn xác, lịch sự tự nhiên của người miền Bắc (ví dụ: 'vâng', 'nhé', 'ạ').",
  central: "Ưu tiên văn phong mộc mạc, chân thành của người miền Trung.",
};

app.post("/api/assistant/chat", async (req, res) => {
  try {
    const {
      message,
      assistantName = "Trợ lý",
      voicePackId = "ngot-ngao",
      region = "south",
      history = [],
      pendingNotificationReply = false,
      pendingNotificationSender = "",
    } = req.body ?? {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Vui lòng nhập hoặc nói nội dung lệnh." });
    }

    const ai = getGeminiClient();
    const pack = VOICE_PACK_PROMPTS[voicePackId] || VOICE_PACK_PROMPTS["ngot-ngao"];
    const regionHint = REGION_HINTS[region] || REGION_HINTS.south;

    const systemInstruction = [
      `Bạn là "${assistantName}", trợ lý giọng nói AI tiếng Việt chạy trên Android (tương tự Google Assistant).`,
      `Bạn hiểu hoàn hảo cả 3 giọng miền Bắc, miền Trung, miền Nam, tiếng lóng và cách nói tắt của người Việt.`,
      regionHint,
      pack.personaHint,
      `QUY TẮC TRẢ LỜI ĐỂ ĐỌC BẰNG GIỌNG NÓI:`,
      `- Trả lời bằng tiếng Việt 100%, câu chữ tự nhiên để đọc thành tiếng, ngắn gọn súc tích (1-3 câu trừ khi người dùng hỏi kiến thức cần giải thích).`,
      `- Không dùng markdown phức tạp như **, ##, bullet list dài dòng vì câu trả lời sẽ được đọc trực tiếp bằng giọng nói.`,
      `- Phân tích ý định (intent) chính xác:`,
      `  + "play_music": khi yêu cầu mở nhạc, phát nhạc, nghe bài hát.`,
      `  + "stop_music": khi yêu cầu tắt nhạc, dừng nhạc.`,
      `  + "flashlight_on": khi yêu cầu bật đèn pin, mở đèn flash.`,
      `  + "flashlight_off": khi yêu cầu tắt đèn pin.`,
      `  + "call_contact": khi yêu cầu gọi điện cho ai đó (ví dụ "gọi cho mẹ", "gọi anh Ba"). Trích xuất contactName.`,
      `  + "set_reminder": khi yêu cầu đặt báo thức / nhắc nhở (ví dụ "nhắc tôi 7h sáng uống thuốc"). Trích xuất reminderTime và reminderText.`,
      `  + "volume_up": khi yêu cầu tăng âm lượng trợ lý / nói to hơn.`,
      `  + "volume_down": khi yêu cầu giảm âm lượng trợ lý / nói nhỏ lại.`,
      `  + "set_volume": khi yêu cầu mức âm lượng cụ thể (thì thầm=25, bình thường=65, to=100, hoặc số phần trăm).`,
      `  + "read_notifications": khi yêu cầu đọc thông báo mới.`,
      `  + "weather_forecast": khi hỏi thời tiết hôm nay, có mưa không, nhiệt độ ngoài trời.`,
      `  + "driving_mode": khi yêu cầu bật chế độ lái xe / rảnh tay.`,
      `  + "search_product": khi người dùng nói hoặc gõ "tìm link ...", "tìm mua ...", "tìm sản phẩm ...", "kiếm link ...", "tra giá ..." hoặc muốn tìm mua một món đồ. Trích xuất productQuery là tên/từ khóa sản phẩm sạch.`,
      `  + "open_web_url": khi người dùng yêu cầu mở một trang web hoặc link bán hàng cụ thể (trích xuất targetUrl).`,
      `  + "reply_notification": khi đang có câu hỏi chờ trả lời thông báo (pendingNotificationReply=${pendingNotificationReply}) và người dùng muốn gửi phản hồi cho ${pendingNotificationSender || "người gửi"}.`,
      `  + "read_full_message": khi người dùng nói "có", "nghe hết", "đọc hết đi" để nghe toàn bộ tin nhắn dài.`,
      `  + "chat": các câu hỏi thông thường, trò chuyện, tra cứu, viết nội dung.`,
      `- Luôn kèm trường "suggestions": mảng 2 đến 3 câu lệnh tiếng Việt ngắn gọn (dưới 9 từ mỗi câu) gợi ý bước tiếp theo hợp lý cho người dùng (ví dụ sau khi mở nhạc thì gợi ý tăng/giảm âm lượng hoặc tắt nhạc).`,
    ].join("\n");

    const historyText = Array.isArray(history)
      ? history
          .slice(-6)
          .map((h: { role?: string; text?: string }) => `${h.role === "user" ? "Người dùng" : assistantName}: ${h.text || ""}`)
          .join("\n")
      : "";

    const prompt = historyText
      ? `Lịch sử gần đây:\n${historyText}\n\nNgười dùng vừa nói: "${message}"`
      : `Người dùng vừa nói: "${message}"`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: "Câu trả lời bằng tiếng Việt tự nhiên để đọc thành tiếng.",
              },
              intent: {
                type: Type.STRING,
                description:
                  "Một trong các giá trị: chat, play_music, stop_music, flashlight_on, flashlight_off, call_contact, set_reminder, volume_up, volume_down, set_volume, read_notifications, weather_forecast, driving_mode, search_product, open_web_url, reply_notification, read_full_message",
              },
              contactName: {
                type: Type.STRING,
                description: "Tên người cần gọi nếu intent là call_contact",
              },
              reminderTime: {
                type: Type.STRING,
                description: "Thời gian nhắc nhở nếu intent là set_reminder, ví dụ 07:00",
              },
              reminderText: {
                type: Type.STRING,
                description: "Nội dung nhắc nhở nếu intent là set_reminder",
              },
              volumeLevel: {
                type: Type.INTEGER,
                description: "Mức âm lượng 0-100 nếu intent là set_volume",
              },
              songQuery: {
                type: Type.STRING,
                description: "Tên bài hát hoặc thể loại nhạc nếu có",
              },
              productQuery: {
                type: Type.STRING,
                description: "Từ khóa tên sản phẩm cần tìm mua nếu intent là search_product",
              },
              targetUrl: {
                type: Type.STRING,
                description: "URL trang web bán hàng nếu intent là open_web_url",
              },
              replyText: {
                type: Type.STRING,
                description: "Nội dung tin nhắn trả lời nếu intent là reply_notification",
              },
              suggestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "2 đến 3 gợi ý lệnh giọng nói tiếng Việt ngắn gọn tiếp theo phù hợp ngữ cảnh.",
              },
            },
            required: ["reply", "intent", "suggestions"],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? "{}").trim());
    const suggestions = Array.isArray(parsed.suggestions)
      ? parsed.suggestions
          .filter((item: unknown): item is string => typeof item === "string" && item.trim().length > 0)
          .slice(0, 3)
      : [];
    return res.json({
      reply: parsed.reply || `Dạ, ${assistantName} đã ghi nhận yêu cầu của bạn.`,
      intent: parsed.intent || "chat",
      suggestions,
      intentData: {
        contactName: parsed.contactName,
        reminderTime: parsed.reminderTime,
        reminderText: parsed.reminderText,
        volumeLevel: parsed.volumeLevel,
        songQuery: parsed.songQuery,
        productQuery: parsed.productQuery,
        targetUrl: parsed.targetUrl,
        replyText: parsed.replyText,
      },
    });
  } catch (error: unknown) {
    console.error("Assistant chat error:", error);
    const errMsg = error instanceof Error ? error.message : "Lỗi xử lý trợ lý AI";
    return res.status(500).json({ error: errMsg });
  }
});

app.post("/api/assistant/product-search", async (req, res) => {
  try {
    const { query, region = "south", preferredStoreId } = req.body ?? {};
    if (!query || typeof query !== "string" || !query.trim()) {
      return res.status(400).json({ error: "Thiếu từ khóa tìm kiếm sản phẩm." });
    }

    const cleanQuery = query.trim();
    const ai = getGeminiClient();
    const regionHint = REGION_HINTS[region] || REGION_HINTS.south;

    const systemInstruction = [
      "Bạn là trợ lý mua sắm thông minh tại Việt Nam.",
      regionHint,
      `Người dùng muốn tìm link mua sản phẩm với từ khóa: "${cleanQuery}".`,
      "Hãy đề xuất 4 lựa chọn tìm kiếm cụ thể nhất (các phiên bản, mẫu mã phổ biến hoặc từ khóa tối ưu theo nhu cầu) trên các sàn thương mại điện tử uy tín tại Việt Nam (storeId thuộc: shopee, tiki, lazada, tgdd, cellphones).",
      preferredStoreId ? `Ưu tiên đưa gợi ý liên quan đến sàn "${preferredStoreId}" lên đầu.` : "",
      "Không bịa đặt URL cụ thể hay mã ID sản phẩm giả; chỉ trả về từ khóa tìm kiếm tinh gọn (refinedKeyword), tên gợi ý (title), khoảng giá VNĐ tham khảo (priceHint) và mô tả ngắn (description).",
    ]
      .filter(Boolean)
      .join("\n");

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Gợi ý các lựa chọn sản phẩm và sàn mua sắm phù hợp cho từ khóa: "${cleanQuery}"`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summaryText: {
                type: Type.STRING,
                description: "Câu tóm tắt ngắn gọn tiếng Việt tự nhiên.",
              },
              suggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    storeId: { type: Type.STRING },
                    priceHint: { type: Type.STRING },
                    description: { type: Type.STRING },
                    refinedKeyword: { type: Type.STRING },
                  },
                  required: ["title", "storeId", "priceHint", "description", "refinedKeyword"],
                },
              },
            },
            required: ["summaryText", "suggestions"],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? "{}").trim());
    return res.json({
      query: cleanQuery,
      summaryText: parsed.summaryText || `Đã tổng hợp gợi ý sản phẩm cho "${cleanQuery}".`,
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 4) : [],
    });
  } catch (error: unknown) {
    console.error("Product search error:", error);
    const errMsg = error instanceof Error ? error.message : "Không thể gợi ý sản phẩm từ AI";
    return res.status(500).json({ error: errMsg });
  }
});

app.post("/api/assistant/tts", async (req, res) => {
  try {
    const {
      text,
      voiceGender = "female",
      region = "south",
      voicePackId = "ngot-ngao",
      speechRate = "normal",
    } = req.body ?? {};

    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Thiếu văn bản cần đọc." });
    }

    const ai = getGeminiClient("v1beta");
    const pack = VOICE_PACK_PROMPTS[voicePackId] || VOICE_PACK_PROMPTS["ngot-ngao"];
    const regionDesc =
      region === "north"
        ? "giọng Hà Nội miền Bắc"
        : region === "central"
          ? "giọng miền Trung ấm áp"
          : "giọng Sài Gòn miền Nam";
    const speedDesc =
      speechRate === "slow"
        ? "tốc độ chậm rãi, rõ từng chữ"
        : speechRate === "fast"
          ? "tốc độ nhanh nhẹn, hoạt bát"
          : "tốc độ tự nhiên vừa phải";

    // Choose voice preset based on gender and persona
    let voiceName = voiceGender === "male" ? "Puck" : "Kore";
    if (voicePackId === "ong-chu-mien-tay" || voicePackId === "thay-giao") {
      voiceName = "Charon";
    } else if (voicePackId === "chau-tinh-tri" || voicePackId === "robot-vui-ve") {
      voiceName = "Puck";
    } else if (voicePackId === "ngot-ngao" || voicePackId === "tre-con") {
      voiceName = "Zephyr";
    } else if (voiceGender === "male") {
      voiceName = "Fenrir";
    }

    const modelName = pack.useFlagshipTTS ? "gemini-3.8-flash-tts" : "gemini-3.8-flash-lite-tts";
    const fullStyle = `Nói tiếng Việt tự nhiên như người thật, ${regionDesc}, ${speedDesc}. Phong cách: ${pack.style}`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: modelName,
        contents: [
          {
            role: "user",
            parts: [
              {
                text,
                speechMetadata: {
                  style: fullStyle,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName,
              },
            },
          },
        },
      })
    );

    const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inlineData?.data) {
      return res.status(502).json({ error: "Không nhận được dữ liệu âm thanh từ Gemini TTS." });
    }

    return res.json({
      audioBase64: inlineData.data,
      mimeType: inlineData.mimeType || "audio/wav",
    });
  } catch (error: unknown) {
    console.error("TTS error:", error);
    const errMsg = error instanceof Error ? error.message : "Không thể tạo giọng nói";
    return res.status(500).json({ error: errMsg });
  }
});

app.post("/api/assistant/transcribe", async (req, res) => {
  try {
    const { audioBase64, mimeType = "audio/webm" } = req.body ?? {};
    if (!audioBase64 || typeof audioBase64 !== "string") {
      return res.status(400).json({ error: "Thiếu dữ liệu ghi âm." });
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-transcribe",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: audioBase64,
            },
          },
          {
            text: "Chép lại chính xác lời nói tiếng Việt trong đoạn âm thanh này (bao gồm cả giọng miền Bắc, miền Trung, miền Nam). Chỉ trả về nội dung văn bản đã nói.",
          },
        ],
      },
    });

    return res.json({ text: (response.text || "").trim() });
  } catch (error: unknown) {
    console.error("Transcribe error:", error);
    const errMsg = error instanceof Error ? error.message : "Lỗi nhận dạng giọng nói";
    return res.status(500).json({ error: errMsg });
  }
});

function mapWmoWeather(
  code: number,
  tempC: number,
  rainChance: number
): {
  condition: string;
  category: "rain" | "storm" | "hot" | "cold" | "cloudy" | "sunny";
} {
  if (code >= 95) {
    return { condition: "có mưa giông", category: "storm" };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || rainChance >= 60) {
    return { condition: code >= 63 || code >= 81 ? "có mưa rào" : "có mưa nhẹ", category: "rain" };
  }
  if (tempC >= 35) {
    return { condition: "nắng gắt", category: "hot" };
  }
  if (tempC <= 18) {
    return { condition: "trời lạnh", category: "cold" };
  }
  if (code === 0 || code === 1) {
    return { condition: "trời nắng đẹp", category: "sunny" };
  }
  return { condition: "nhiều mây", category: "cloudy" };
}

async function resolveVietnameseCityName(lat: number, lon: number): Promise<string> {
  try {
    const geoRes = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=vi`
    );
    if (geoRes.ok) {
      const geo = await geoRes.json();
      const rawCity = geo.city || geo.principalSubdivision || geo.locality || "";
      if (rawCity) {
        return String(rawCity)
          .replace(/^Thành phố\s+/i, "")
          .replace(/^Tỉnh\s+/i, "")
          .trim();
      }
    }
  } catch {
    // ignore geocode fallback
  }
  if (Math.abs(lat - 10.8231) < 0.3 && Math.abs(lon - 106.6297) < 0.3) {
    return "Hồ Chí Minh";
  }
  return "khu vực của bạn";
}

app.get("/api/weather/hourly", async (req, res) => {
  try {
    const rawLat = Number(req.query.lat);
    const rawLon = Number(req.query.lon);
    const lat = Number.isFinite(rawLat) && Math.abs(rawLat) <= 90 ? rawLat : 10.8231;
    const lon = Number.isFinite(rawLon) && Math.abs(rawLon) <= 180 ? rawLon : 106.6297;

    const owmKey = process.env.OPENWEATHER_API_KEY;
    const cityName = await resolveVietnameseCityName(lat, lon);

    if (owmKey) {
      const owmRes = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&lang=vi&appid=${owmKey}`
      );
      if (owmRes.ok) {
        const owmData = await owmRes.json();
        const list = Array.isArray(owmData.list) ? owmData.list.slice(0, 12) : [];
        const hourly = list.map((item: { dt: number; main: { temp: number; humidity: number }; wind: { speed: number }; pop?: number; weather?: { id: number; description: string }[] }) => {
          const dt = new Date(item.dt * 1000);
          const tempC = item.main?.temp ?? 28;
          const rainChance = Math.round((item.pop ?? 0) * 100);
          const wId = item.weather?.[0]?.id ?? 800;
          const category =
            wId >= 200 && wId < 300
              ? "storm"
              : wId >= 300 && wId < 700
                ? "rain"
                : tempC >= 35
                  ? "hot"
                  : tempC <= 18
                    ? "cold"
                    : wId === 800
                      ? "sunny"
                      : "cloudy";
          return {
            hour: dt.getHours(),
            isoTime: dt.toISOString(),
            tempC,
            condition: item.weather?.[0]?.description || "có mây",
            category,
            humidity: item.main?.humidity ?? 70,
            windKmh: Math.round((item.wind?.speed ?? 3) * 3.6),
            rainChance,
          };
        });
        const first = hourly[0] || {
          tempC: 30,
          condition: "nhiều mây",
          category: "cloudy" as const,
          humidity: 72,
          windKmh: 12,
          rainChance: 20,
        };
        return res.json({
          locationName: owmData.city?.name || cityName,
          lat,
          lon,
          provider: "OpenWeatherMap",
          updatedAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
          current: first,
          hourly,
        });
      }
    }

    // Live Open-Meteo Hourly Forecast
    const omRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m&forecast_days=2&timezone=auto`
    );

    if (!omRes.ok) {
      return res.status(502).json({ error: "Không lấy được dữ liệu dự báo thời tiết theo giờ." });
    }

    const omData = await omRes.json();
    const times: string[] = omData.hourly?.time || [];
    const temps: number[] = omData.hourly?.temperature_2m || [];
    const humids: number[] = omData.hourly?.relative_humidity_2m || [];
    const rains: number[] = omData.hourly?.precipitation_probability || [];
    const codes: number[] = omData.hourly?.weather_code || [];
    const winds: number[] = omData.hourly?.wind_speed_10m || [];

    const nowTime = Date.now();
    let startIdx = times.findIndex((t) => new Date(t).getTime() >= nowTime - 3600000);
    if (startIdx < 0) startIdx = 0;

    const hourly = times.slice(startIdx, startIdx + 24).map((iso, offset) => {
      const idx = startIdx + offset;
      const hourNum = Number(iso.slice(11, 13));
      const tempC = temps[idx] ?? 29;
      const rainChance = rains[idx] ?? 10;
      const code = codes[idx] ?? 2;
      const mapped = mapWmoWeather(code, tempC, rainChance);

      return {
        hour: Number.isFinite(hourNum) ? hourNum : offset % 24,
        isoTime: iso,
        tempC,
        condition: mapped.condition,
        category: mapped.category,
        humidity: humids[idx] ?? 70,
        windKmh: winds[idx] ?? 10,
        rainChance,
      };
    });

    const curTemp = omData.current?.temperature_2m ?? hourly[0]?.tempC ?? 29;
    const curHumidity = omData.current?.relative_humidity_2m ?? hourly[0]?.humidity ?? 72;
    const curWind = omData.current?.wind_speed_10m ?? hourly[0]?.windKmh ?? 10;
    const curCode = omData.current?.weather_code ?? 2;
    const curRain = hourly[0]?.rainChance ?? 15;
    const curMapped = mapWmoWeather(curCode, curTemp, curRain);

    return res.json({
      locationName: cityName,
      lat,
      lon,
      provider: "Open-Meteo Hourly",
      updatedAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
      current: {
        tempC: curTemp,
        condition: curMapped.condition,
        category: curMapped.category,
        humidity: curHumidity,
        windKmh: curWind,
        rainChance: curRain,
      },
      hourly,
    });
  } catch (error: unknown) {
    console.error("Weather forecast error:", error);
    const errMsg = error instanceof Error ? error.message : "Lỗi lấy dữ liệu thời tiết";
    return res.status(500).json({ error: errMsg });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
      
