import React from "react";
import {
  CloudRain,
  Sun,
  Cloud,
  CloudLightning,
  Thermometer,
  Droplets,
  Wind,
  RefreshCw,
  MapPin,
} from "lucide-react";
import { HourlyWeatherPoint, WeatherForecastData } from "../types/assistant";

interface WeatherForecastCardProps {
  weather: WeatherForecastData | null;
  loading?: boolean;
  onRefresh: () => void;
}

function renderWeatherIcon(category: HourlyWeatherPoint["category"], className = "h-5 w-5") {
  switch (category) {
    case "storm":
      return <CloudLightning className={`${className} text-amber-300`} />;
    case "rain":
      return <CloudRain className={`${className} text-sky-300`} />;
    case "cloudy":
      return <Cloud className={`${className} text-slate-300`} />;
    case "cold":
      return <Thermometer className={`${className} text-cyan-300`} />;
    case "hot":
    case "sunny":
    default:
      return <Sun className={`${className} text-amber-300`} />;
  }
}

export const WeatherForecastCard: React.FC<WeatherForecastCardProps> = ({
  weather,
  loading = false,
  onRefresh,
}) => {
  if (!weather) {
    return (
      <div className="rounded-2xl border border-white/15 bg-white/8 p-4 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-white/75">
            {loading ? "Đang cập nhật thời tiết..." : "Chưa có dữ liệu thời tiết"}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs text-cyan-200 transition hover:bg-white/20 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Cập nhật</span>
          </button>
        </div>
      </div>
    );
  }

  const nextHours = weather.hourly.slice(0, 8);

  return (
    <div className="space-y-3 rounded-2xl border border-white/15 bg-gradient-to-br from-cyan-500/15 via-slate-900/75 to-slate-950/85 p-4 text-white backdrop-blur-xl">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-200">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{weather.locationName}</span>
            <span className="text-[10px] font-normal text-white/50">
              • {weather.provider} ({weather.updatedAt})
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold tracking-tight">
              {Math.round(weather.current.tempC)}°C
            </span>
            <span className="text-xs font-medium capitalize text-white/85">
              {weather.current.condition}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {renderWeatherIcon(weather.current.category, "h-8 w-8")}
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Làm mới thời tiết"
            className="rounded-xl border border-white/15 bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] text-white/80">
        <div className="flex items-center gap-1.5">
          <Droplets className="h-3.5 w-3.5 text-sky-300" />
          <span>Mưa: {weather.current.rainChance}%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Thermometer className="h-3.5 w-3.5 text-amber-300" />
          <span>Ẩm: {weather.current.humidity}%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Wind className="h-3.5 w-3.5 text-teal-300" />
          <span>Gió: {Math.round(weather.current.windKmh)} km/h</span>
        </div>
      </div>

      {nextHours.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {nextHours.map((pt, idx) => (
            <div
              key={`${pt.isoTime}-${idx}`}
              className="flex shrink-0 flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-[11px]"
            >
              <span className="font-medium text-white/75">{pt.isoTime}</span>
              {renderWeatherIcon(pt.category, "h-4 w-4")}
              <span className="font-bold text-white">{Math.round(pt.tempC)}°</span>
              <span className="text-[10px] text-sky-200">{pt.rainChance}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
