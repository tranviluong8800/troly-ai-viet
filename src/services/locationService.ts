import { HourlyWeatherPoint, WeatherForecastData } from "../types/assistant";

export interface ResolvedLocation {
  lat: number;
  lon: number;
  locationName: string;
  source: "gps" | "ip" | "default";
}

function mapWeatherCode(code: number, tempC: number): {
  condition: string;
  category: "rain" | "storm" | "hot" | "cold" | "cloudy" | "sunny";
  rainChance: number;
} {
  if (code >= 95) {
    return { condition: "mưa giông", category: "storm", rainChance: 90 };
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { condition: "mưa rào", category: "rain", rainChance: 80 };
  }
  if ((code >= 51 && code <= 57) || code === 45 || code === 48) {
    return { condition: "mưa phùn hoặc sương mù", category: "rain", rainChance: 55 };
  }
  if (tempC >= 35) {
    return { condition: "nắng nóng gay gắt", category: "hot", rainChance: 10 };
  }
  if (tempC <= 18) {
    return { condition: "trời se lạnh", category: "cold", rainChance: 15 };
  }
  if (code === 1 || code === 2 || code === 3) {
    return { condition: "nhiều mây nhẹ", category: "cloudy", rainChance: 20 };
  }
  return { condition: "trời quang nắng đẹp", category: "sunny", rainChance: 10 };
}

function buildFallbackHourly(baseTemp: number, startHour: number): HourlyWeatherPoint[] {
  const pts: HourlyWeatherPoint[] = [];
  for (let i = 0; i < 24; i += 1) {
    const h = (startHour + i) % 24;
    const wave = Math.sin(((h - 6) / 24) * Math.PI * 2);
    const tempC = Math.round((baseTemp + wave * 3.5) * 10) / 10;
    const mapped = mapWeatherCode(h >= 14 && h <= 16 ? 61 : 1, tempC);
    const isoTime = `${String(h).padStart(2, "0")}:00`;
    pts.push({
      hour: h,
      isoTime,
      tempC,
      condition: mapped.condition,
      category: mapped.category,
      humidity: h >= 14 && h <= 16 ? 84 : 72,
      windKmh: 12,
      rainChance: h >= 14 && h <= 16 ? 70 : mapped.rainChance,
    });
  }
  return pts;
}

export const locationService = {
  async resolveCurrentLocation(timeoutMs = 6000): Promise<ResolvedLocation> {
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: timeoutMs,
            maximumAge: 120_000,
          });
        });
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        let locationName = `Vị trí hiện tại (${lat.toFixed(2)}, ${lon.toFixed(2)})`;
        try {
          const geoResp = await fetch(
            `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lon}&count=1&language=vi`
          );
          if (geoResp.ok) {
            const geoJson = (await geoResp.json()) as {
              results?: Array<{ name?: string; admin1?: string }>;
            };
            const top = geoJson.results?.[0];
            if (top?.name) {
              locationName = top.admin1 ? `${top.name}, ${top.admin1}` : top.name;
            }
          }
        } catch {
          // keep coordinate label
        }
        return { lat, lon, locationName, source: "gps" };
      } catch {
        // fallback to IP / default
      }
    }

    try {
      const ipResp = await fetch("/api/location");
      if (ipResp.ok) {
        const ipData = (await ipResp.json()) as {
          lat?: number;
          lon?: number;
          city?: string;
        };
        if (typeof ipData.lat === "number" && typeof ipData.lon === "number") {
          return {
            lat: ipData.lat,
            lon: ipData.lon,
            locationName: ipData.city || "TP. Hồ Chí Minh",
            source: "ip",
          };
        }
      }
    } catch {
      // fallback to default
    }

    return {
      lat: 10.7769,
      lon: 106.7009,
      locationName: "TP. Hồ Chí Minh",
      source: "default",
    };
  },

  async fetchWeatherForecast(loc?: ResolvedLocation): Promise<WeatherForecastData> {
    const resolved = loc || (await this.resolveCurrentLocation());
    const nowHour = new Date().getHours();

    try {
      const backendResp = await fetch(
        `/api/weather?lat=${encodeURIComponent(resolved.lat)}&lon=${encodeURIComponent(resolved.lon)}&locationName=${encodeURIComponent(resolved.locationName)}`
      );
      if (backendResp.ok) {
        const data = (await backendResp.json()) as WeatherForecastData;
        if (data?.current && Array.isArray(data.hourly) && data.hourly.length > 0) {
          return data;
        }
      }
    } catch {
      // try direct Open-Meteo below
    }

    try {
      const omUrl = `https://api.open-meteo.com/v1/forecast?latitude=${resolved.lat}&longitude=${resolved.lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m&timezone=auto&forecast_days=2`;
      const omResp = await fetch(omUrl);
      if (omResp.ok) {
        const om = (await omResp.json()) as {
          current?: {
            temperature_2m?: number;
            relative_humidity_2m?: number;
            weather_code?: number;
            wind_speed_10m?: number;
          };
          hourly?: {
            time?: string[];
            temperature_2m?: number[];
            relative_humidity_2m?: number[];
            precipitation_probability?: number[];
            weather_code?: number[];
            wind_speed_10m?: number[];
          };
        };

        const curTemp = typeof om.current?.temperature_2m === "number" ? om.current.temperature_2m : 31;
        const curHum = typeof om.current?.relative_humidity_2m === "number" ? om.current.relative_humidity_2m : 75;
        const curWind = typeof om.current?.wind_speed_10m === "number" ? om.current.wind_speed_10m : 12;
        const curCode = typeof om.current?.weather_code === "number" ? om.current.weather_code : 1;
        const curMapped = mapWeatherCode(curCode, curTemp);

        const hourly: HourlyWeatherPoint[] = [];
        const times = om.hourly?.time || [];
        for (let i = 0; i < times.length && hourly.length < 24; i += 1) {
          const iso = times[i];
          const parsedHour = Number(iso.slice(11, 13));
          const h = Number.isFinite(parsedHour) ? parsedHour : (nowHour + i) % 24;
          const tVal = om.hourly?.temperature_2m?.[i] ?? curTemp;
          const humVal = om.hourly?.relative_humidity_2m?.[i] ?? curHum;
          const rainProb = om.hourly?.precipitation_probability?.[i] ?? curMapped.rainChance;
          const wCode = om.hourly?.weather_code?.[i] ?? curCode;
          const windVal = om.hourly?.wind_speed_10m?.[i] ?? curWind;
          const mapped = mapWeatherCode(wCode, tVal);

          hourly.push({
            hour: h,
            isoTime: iso.slice(11, 16) || `${String(h).padStart(2, "0")}:00`,
            tempC: tVal,
            condition: mapped.condition,
            category: mapped.category,
            humidity: humVal,
            windKmh: windVal,
            rainChance: Math.max(rainProb, mapped.rainChance),
          });
        }

        return {
          locationName: resolved.locationName,
          lat: resolved.lat,
          lon: resolved.lon,
          provider: "Open-Meteo",
          updatedAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
          current: {
            tempC: curTemp,
            condition: curMapped.condition,
            category: curMapped.category,
            humidity: curHum,
            windKmh: curWind,
            rainChance: curMapped.rainChance,
          },
          hourly: hourly.length > 0 ? hourly : buildFallbackHourly(curTemp, nowHour),
        };
      }
    } catch {
      // fallback below
    }

    const fallbackTemp = 31;
    const mapped = mapWeatherCode(1, fallbackTemp);
    return {
      locationName: resolved.locationName,
      lat: resolved.lat,
      lon: resolved.lon,
      provider: "Dự báo nội bộ",
      updatedAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
      current: {
        tempC: fallbackTemp,
        condition: mapped.condition,
        category: mapped.category,
        humidity: 76,
        windKmh: 11,
        rainChance: 25,
      },
      hourly: buildFallbackHourly(fallbackTemp, nowHour),
    };
  },
};
