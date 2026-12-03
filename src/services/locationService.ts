import { WeatherForecastData } from "../types/assistant";

export interface GpsPositionResult {
  granted: boolean;
  lat: number;
  lon: number;
  message: string;
}

class LocationService {
  private getApiBaseUrl(): string {
    const raw = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || "";
    return raw.replace(/\/+$/, "");
  }

  requestCurrentPosition(): Promise<GpsPositionResult> {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        resolve({
          granted: false,
          lat: 10.8231,
          lon: 106.6297,
          message: "Thiết bị không hỗ trợ GPS, đang dùng mặc định Hồ Chí Minh.",
        });
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            granted: true,
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            message: "Đã cập nhật vị trí GPS và dữ liệu thời tiết theo giờ.",
          });
        },
        () => {
          resolve({
            granted: false,
            lat: 10.8231,
            lon: 106.6297,
            message: "Chưa cấp quyền GPS, đang hiển thị thời tiết Hồ Chí Minh.",
          });
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    });
  }

  async fetchHourlyWeather(lat: number, lon: number): Promise<WeatherForecastData | null> {
    try {
      const res = await fetch(`${this.getApiBaseUrl()}/api/weather/hourly?lat=${lat}&lon=${lon}`);
      if (!res.ok) return null;
      const data = await res.json();
      if (!data || !data.current || !Array.isArray(data.hourly)) return null;
      return data as WeatherForecastData;
    } catch {
      return null;
    }
  }
}

export const locationService = new LocationService();
