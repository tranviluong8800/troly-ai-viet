import { WeatherForecastData } from "../types/assistant";
import {
  buildApiUrl,
  fetchApiWithTimeout,
  isBackendAvailable,
  parseJsonResponse,
} from "../utils/apiConfig";

export interface GpsPositionResult {
  granted: boolean;
  lat: number;
  lon: number;
  message: string;
}

const DEFAULT_HCMC_LAT = 10.8231;
const DEFAULT_HCMC_LON = 106.6297;

function mapWmoClientWeather(
  code: number,
  tempC: number,
  rainChance: number
): {
  condition: string;
  category: "rain" | "storm" | "hot" | "cold" | "cloudy" | "sunny";
} {
  if (code >= 95) return { condition: "có mưa giông", category: "storm" };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || rainChance >= 60) {
    return { condition: code >= 63 || code >= 81 ? "có mưa rào" : "có mưa nhẹ", category: "rain" };
  }
  if (tempC >= 35) return { condition: "nắng gắt", category: "hot" };
  if (tempC <= 18) return { condition: "trời lạnh", category: "cold" };
  if (code === 0 || code === 1) return { condition: "trời nắng đẹp", category: "sunny" };
  return { condition: "nhiều mây", category: "cloudy" };
}

async function fetchDirectOpenMeteo(lat: number, lon: number): Promise<WeatherForecastData | null> {
  try {
    let locationName =
      Math.abs(lat - DEFAULT_HCMC_LAT) < 0.3 && Math.abs(lon - DEFAULT_HCMC_LON) < 0.3
        ? "Hồ Chí Minh"
        : "khu vực của bạn";

    try {
      const geoRes = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=vi`
      );
      if (geoRes.ok) {
        const geo = await geoRes.json();
        const rawCity = geo.city || geo.principalSubdivision || geo.locality || "";
        if (rawCity) {
          locationName = String(rawCity)
            .replace(/^Thành phố\s+/i, "")
            .replace(/^Tỉnh\s+/i, "")
            .trim();
        }
      }
    } catch {
      // ignore geocode fallback
    }

    const omRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m&forecast_days=2&timezone=auto`
    );
    if (!omRes.ok) return null;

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
      const mapped = mapWmoClientWeather(code, tempC, rainChance);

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
    const curMapped = mapWmoClientWeather(curCode, curTemp, curRain);

    return {
      locationName,
      lat,
      lon,
      provider: "Open-Meteo Direct",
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
    };
  } catch {
    return null;
  }
}

/**
 * Abstraction layer for GPS location and Hourly Weather Forecast API.
 * Uses backend /api/weather/hourly first, then direct Open-Meteo CORS fallback for standalone Capacitor APK.
 */
export const locationService = {
  async fetchHourlyWeather(
    lat = DEFAULT_HCMC_LAT,
    lon = DEFAULT_HCMC_LON
  ): Promise<WeatherForecastData | null> {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return null;
    }

    if (isBackendAvailable()) {
      try {
        const res = await fetchApiWithTimeout(
          buildApiUrl(`/api/weather/hourly?lat=${lat}&lon=${lon}`),
          {},
          8000
        );
        const data = await parseJsonResponse<WeatherForecastData>(res);
        if (data && Array.isArray(data.hourly)) {
          return data;
        }
      } catch {
        // Fallback to direct Open-Meteo if standalone WebView/APK has no backend server
      }
    }
    return fetchDirectOpenMeteo(lat, lon);
  },

  requestCurrentPosition(): Promise<GpsPositionResult> {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
        resolve({
          granted: true,
          lat: DEFAULT_HCMC_LAT,
          lon: DEFAULT_HCMC_LON,
          message: "Trình duyệt không hỗ trợ GPS — đang dùng vị trí mặc định Hồ Chí Minh.",
        });
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            granted: true,
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            message: "Đã cập nhật vị trí GPS và dự báo thời tiết theo giờ.",
          });
        },
        () => {
          resolve({
            granted: false,
            lat: DEFAULT_HCMC_LAT,
            lon: DEFAULT_HCMC_LON,
            message: "Chưa cấp quyền GPS — đang hiển thị dự báo mẫu tại Hồ Chí Minh.",
          });
        },
        { enableHighAccuracy: false, timeout: 8000 }
      );
    });
  },
};
