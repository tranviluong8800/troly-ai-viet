import { HourlyWeatherPoint, WeatherAlertMode, WeatherForecastData } from "../types/assistant";

export interface WeatherAlertEvaluation {
  shouldAlert: boolean;
  alertKey: string;
  spokenText: string;
  reasonLabel: string;
}

function formatHourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  return `${h} giờ`;
}

export function findNextHourPoint(
  hourly: HourlyWeatherPoint[],
  currentHour: number
): HourlyWeatherPoint | null {
  if (!hourly || hourly.length === 0) return null;
  const targetHour = (currentHour + 1) % 24;
  const exact = hourly.find((pt) => pt.hour === targetHour);
  if (exact) return exact;
  return hourly[1] || hourly[0];
}

export function evaluateOneHourAheadWeatherAlert(
  weather: WeatherForecastData,
  mode: WeatherAlertMode,
  currentHour: number
): WeatherAlertEvaluation {
  const nextPt = findNextHourPoint(weather.hourly, currentHour);
  if (!nextPt) {
    return { shouldAlert: false, alertKey: "", spokenText: "", reasonLabel: "" };
  }

  const nextHourLabel = formatHourLabel(nextPt.hour);
  const roundedTemp = Math.round(nextPt.tempC);
  const isStorm = nextPt.category === "storm" || nextPt.condition.toLowerCase().includes("giông");
  const isRain =
    !isStorm &&
    (nextPt.category === "rain" ||
      nextPt.rainChance >= 60 ||
      nextPt.condition.toLowerCase().includes("mưa"));
  const isHot = !isStorm && !isRain && (nextPt.category === "hot" || nextPt.tempC >= 35);
  const isCold = !isStorm && !isRain && (nextPt.category === "cold" || nextPt.tempC <= 18);

  if (mode === "rain_only") {
    if (isStorm || isRain) {
      const label = isStorm ? "mưa giông" : "mưa";
      return {
        shouldAlert: true,
        alertKey: `${weather.locationName}-${nextPt.hour}-${label}`,
        reasonLabel: isStorm ? "Cảnh báo mưa giông sau 1 giờ" : "Cảnh báo có mưa sau 1 giờ",
        spokenText: isStorm
          ? `Cảnh báo thời tiết: khoảng 1 giờ tới, lúc ${nextHourLabel} tại ${weather.locationName} có thể có mưa giông, nhớ tìm chỗ trú an toàn và mang theo áo mưa.`
          : `Thông báo thời tiết: khoảng 1 giờ tới, lúc ${nextHourLabel} tại ${weather.locationName} có khả năng ${nextPt.condition}, xác suất mưa khoảng ${nextPt.rainChance} phần trăm, bạn nhớ mang theo áo mưa nhé.`,
      };
    }
    return { shouldAlert: false, alertKey: "", spokenText: "", reasonLabel: "" };
  }

  if (mode === "severe_only") {
    if (isStorm || isHot || isCold) {
      const kind = isStorm ? "storm" : isHot ? "hot" : "cold";
      return {
        shouldAlert: true,
        alertKey: `${weather.locationName}-${nextPt.hour}-${kind}`,
        reasonLabel: isStorm ? "Mưa giông nguy hiểm" : isHot ? "Nắng gắt sau 1 giờ" : "Trời lạnh sau 1 giờ",
        spokenText: isStorm
          ? `Cảnh báo thời tiết xấu: khoảng 1 giờ tới, lúc ${nextHourLabel} tại ${weather.locationName} có mưa giông, nhiệt độ khoảng ${roundedTemp} độ, hạn chế di chuyển ngoài trời.`
          : isHot
            ? `Cảnh báo nắng nóng: khoảng 1 giờ tới, lúc ${nextHourLabel} tại ${weather.locationName} trời nắng gắt, nhiệt độ khoảng ${roundedTemp} độ, bạn nhớ đội mũ và uống đủ nước.`
            : `Cảnh báo trời lạnh: khoảng 1 giờ tới, lúc ${nextHourLabel} tại ${weather.locationName} trời chuyển lạnh khoảng ${roundedTemp} độ, nhớ mặc thêm áo ấm nhé.`,
      };
    }
    return { shouldAlert: false, alertKey: "", spokenText: "", reasonLabel: "" };
  }

  // mode === "all_changes": alert for rain, storm, hot, cold, or notable condition shift
  if (isStorm) {
    return {
      shouldAlert: true,
      alertKey: `${weather.locationName}-${nextPt.hour}-storm`,
      reasonLabel: "Mưa giông sau 1 giờ",
      spokenText: `Dự báo 1 giờ tới: lúc ${nextHourLabel} tại ${weather.locationName} có mưa giông, nhiệt độ khoảng ${roundedTemp} độ, nhớ mang áo mưa và cẩn thận khi ra ngoài.`,
    };
  }
  if (isRain) {
    return {
      shouldAlert: true,
      alertKey: `${weather.locationName}-${nextPt.hour}-rain`,
      reasonLabel: "Có mưa sau 1 giờ",
      spokenText: `Dự báo 1 giờ tới: lúc ${nextHourLabel} tại ${weather.locationName} có khả năng ${nextPt.condition}, xác suất mưa ${nextPt.rainChance} phần trăm, bạn nhớ mang áo mưa nhé.`,
    };
  }
  if (isHot) {
    return {
      shouldAlert: true,
      alertKey: `${weather.locationName}-${nextPt.hour}-hot`,
      reasonLabel: "Nắng gắt sau 1 giờ",
      spokenText: `Dự báo 1 giờ tới: lúc ${nextHourLabel} tại ${weather.locationName} trời nắng gắt, nhiệt độ khoảng ${roundedTemp} độ, nhớ che chắn và uống nước đầy đủ.`,
    };
  }
  if (isCold) {
    return {
      shouldAlert: true,
      alertKey: `${weather.locationName}-${nextPt.hour}-cold`,
      reasonLabel: "Trời lạnh sau 1 giờ",
      spokenText: `Dự báo 1 giờ tới: lúc ${nextHourLabel} tại ${weather.locationName} trời lạnh khoảng ${roundedTemp} độ, bạn nhớ khoác thêm áo ấm nhé.`,
    };
  }

  const curCat = weather.current.category;
  if (nextPt.category !== curCat && Math.abs(nextPt.tempC - weather.current.tempC) >= 2) {
    return {
      shouldAlert: true,
      alertKey: `${weather.locationName}-${nextPt.hour}-${nextPt.category}`,
      reasonLabel: "Thay đổi thời tiết sau 1 giờ",
      spokenText: `Dự báo 1 giờ tới: lúc ${nextHourLabel} tại ${weather.locationName} trời chuyển sang ${nextPt.condition}, nhiệt độ khoảng ${roundedTemp} độ.`,
    };
  }

  return { shouldAlert: false, alertKey: "", spokenText: "", reasonLabel: "" };
}

export function buildTodayWeatherSpeech(weather: WeatherForecastData): string {
  const curTemp = Math.round(weather.current.tempC);
  const rainVal = weather.current.rainChance;
  const nextPt = weather.hourly[1] || weather.hourly[0];
  const nextTemp = nextPt ? Math.round(nextPt.tempC) : curTemp;
  const nextCond = nextPt ? nextPt.condition : weather.current.condition;

  return `Thời tiết hiện tại ở ${weather.locationName} đang ${weather.current.condition}, nhiệt độ ${curTemp} độ, độ ẩm ${weather.current.humidity} phần trăm, khả năng mưa ${rainVal} phần trăm. Khoảng 1 giờ tới trời ${nextCond}, nhiệt độ khoảng ${nextTemp} độ.`;
}

export function buildSimulatedWeatherScenario(
  scenario: "rain" | "hot" | "cold" | "storm",
  locationName: string,
  currentHour: number
): string {
  const nextHourLabel = formatHourLabel(currentHour + 1);
  if (scenario === "storm") {
    return `Cảnh báo thời tiết: khoảng 1 giờ tới, lúc ${nextHourLabel} tại ${locationName} có mưa giông, nhiệt độ khoảng 26 độ, nhớ mang áo mưa và cẩn thận khi di chuyển.`;
  }
  if (scenario === "hot") {
    return `Dự báo 1 giờ tới: lúc ${nextHourLabel} tại ${locationName} trời nắng gắt, nhiệt độ khoảng 36 độ, nhớ mang mũ và uống đủ nước nhé.`;
  }
  if (scenario === "cold") {
    return `Dự báo 1 giờ tới: lúc ${nextHourLabel} tại ${locationName} trời se lạnh khoảng 17 độ, bạn nhớ khoác thêm áo ấm khi ra ngoài.`;
  }
  return `Dự báo 1 giờ tới: lúc ${nextHourLabel} tại ${locationName} có khả năng mưa rào, xác suất mưa 75 phần trăm, bạn nhớ mang theo áo mưa nhé.`;
}
