import { WeatherAlertMode, WeatherForecastData, WeatherForecastHour } from "../types/assistant";

export interface WeatherAlertEvaluation {
  shouldAlert: boolean;
  alertKey: string;
  spokenText: string;
}

export function buildTodayWeatherSpeech(data: WeatherForecastData): string {
  const { locationName, current, hourly } = data;
  const nextHours = hourly.slice(1, 4);
  const rainSoon = nextHours.find((h) => h.category === "rain" || h.category === "storm" || h.rainChance >= 60);

  let extra = "";
  if (rainSoon) {
    extra = ` Khoảng ${rainSoon.hour} giờ tới có khả năng mưa ${Math.round(rainSoon.rainChance)} phần trăm.`;
  } else if (current.tempC >= 35) {
    extra = " Trời đang nắng gắt, nhớ mang theo nước và che chắn khi ra ngoài.";
  } else if (current.tempC <= 18) {
    extra = " Trời khá lạnh, nhớ mặc thêm áo ấm nhé.";
  }

  return `Thời tiết tại ${locationName} hiện khoảng ${Math.round(current.tempC)} độ, ${current.condition}, độ ẩm ${Math.round(current.humidity)} phần trăm.${extra}`;
}

export function evaluateOneHourAheadWeatherAlert(
  data: WeatherForecastData,
  mode: WeatherAlertMode,
  currentHour: number
): WeatherAlertEvaluation {
  const nextHourItem: WeatherForecastHour | undefined =
    data.hourly.find((h) => h.hour === (currentHour + 1) % 24) || data.hourly[1];

  if (!nextHourItem) {
    return { shouldAlert: false, alertKey: "", spokenText: "" };
  }

  const targetHour = nextHourItem.hour;
  const tempRound = Math.round(nextHourItem.tempC);
  const rainRound = Math.round(nextHourItem.rainChance);

  if (nextHourItem.category === "storm" || nextHourItem.category === "rain" || rainRound >= 65) {
    return {
      shouldAlert: true,
      alertKey: `${data.locationName}-${targetHour}-rain`,
      spokenText: `Cảnh báo thời tiết tại ${data.locationName}: khoảng ${targetHour} giờ tới sắp có mưa, khả năng mưa ${rainRound} phần trăm, nhiệt độ khoảng ${tempRound} độ.`,
    };
  }

  if (mode === "all_changes") {
    if (nextHourItem.category === "hot" || tempRound >= 35) {
      return {
        shouldAlert: true,
        alertKey: `${data.locationName}-${targetHour}-hot`,
        spokenText: `Cảnh báo thời tiết tại ${data.locationName}: khoảng ${targetHour} giờ tới trời nắng gắt, nhiệt độ lên tới ${tempRound} độ.`,
      };
    }
    if (nextHourItem.category === "cold" || tempRound <= 18) {
      return {
        shouldAlert: true,
        alertKey: `${data.locationName}-${targetHour}-cold`,
        spokenText: `Cảnh báo thời tiết tại ${data.locationName}: khoảng ${targetHour} giờ tới trời lạnh khoảng ${tempRound} độ, nhớ giữ ấm.`,
      };
    }
  }

  return { shouldAlert: false, alertKey: "", spokenText: "" };
}

export function buildSimulatedWeatherScenario(
  scenario: "rain" | "hot" | "cold" | "storm",
  cityName: string,
  currentHour: number
): string {
  const nextH = (currentHour + 1) % 24;
  if (scenario === "hot") {
    return `Cảnh báo thời tiết tại ${cityName}: khoảng ${nextH} giờ tới trời nắng gắt 36 độ, nhớ mang mũ và uống đủ nước.`;
  }
  if (scenario === "cold") {
    return `Cảnh báo thời tiết tại ${cityName}: khoảng ${nextH} giờ tới trời lạnh 17 độ, nhớ mặc áo khoác giữ ấm.`;
  }
  if (scenario === "storm") {
    return `Cảnh báo thời tiết tại ${cityName}: khoảng ${nextH} giờ tới có thể có mưa giông và gió mạnh, hạn chế đi đường trống trải.`;
  }
  return `Cảnh báo thời tiết tại ${cityName}: khoảng ${nextH} giờ tới sắp có mưa rào, khả năng mưa 80 phần trăm, nhớ mang áo mưa nhé.`;
}
