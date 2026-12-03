package vn.trolyai.vietassistant.worker

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import androidx.core.content.ContextCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import vn.trolyai.vietassistant.audio.AssistantTtsEngine
import java.net.HttpURLConnection
import java.net.URL
import java.util.Calendar
import java.util.concurrent.TimeUnit
import kotlin.math.roundToInt

class WeatherAlertWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    companion object {
        private const val WORK_NAME = "TroLyAI_WeatherAlertWorker"
        var onSpeakWeatherAlert: ((spokenText: String) -> Unit)? = null

        fun schedulePeriodic(context: Context) {
            val request = PeriodicWorkRequestBuilder<WeatherAlertWorker>(1, TimeUnit.HOURS)
                .build()
            WorkManager.getInstance(context.applicationContext).enqueueUniquePeriodicWork(
                WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                request
            )
        }
    }

    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val prefs = applicationContext.getSharedPreferences("assistant_prefs", Context.MODE_PRIVATE)
        if (!prefs.getBoolean("assistant_enabled", true)) return@withContext Result.success()
        if (!prefs.getBoolean("weather_alert_enabled", true)) return@withContext Result.success()

        val currentHour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)

        // Tôn trọng chế độ Ngủ sâu qua đêm
        if (prefs.getBoolean("deep_sleep_enabled", false)) {
            val start = prefs.getInt("deep_sleep_start_hour", 23)
            val end = prefs.getInt("deep_sleep_end_hour", 6)
            val inDeepSleep = if (start < end) {
                currentHour in start until end
            } else {
                currentHour >= start || currentHour < end
            }
            if (inDeepSleep) return@withContext Result.success()
        }

        // Dùng chung bảng chọn giờ 00–23h
        val isHourAllowed = prefs.getBoolean("hour_enabled_$currentHour", currentHour in 7..21)
        if (!isHourAllowed) return@withContext Result.success()

        val (lat, lon) = resolveBestCoordinates()
        val nextHour = (currentHour + 1) % 24
        val alertMode = prefs.getString("weather_alert_mode", "all_changes") ?: "all_changes"
        val apiKey = prefs.getString("openweather_api_key", "") ?: ""

        val alertKey = "${Calendar.getInstance().get(Calendar.DAY_OF_YEAR)}-$currentHour"
        if (prefs.getString("last_weather_alert_key", "") == alertKey) {
            return@withContext Result.success()
        }

        val spokenWarning = try {
            if (apiKey.isNotBlank()) {
                evaluateOpenWeather(lat, lon, apiKey, nextHour, alertMode)
            } else {
                evaluateOpenMeteo(lat, lon, nextHour, alertMode)
            }
        } catch (_: Exception) {
            return@withContext Result.retry()
        }

        if (!spokenWarning.isNullOrBlank()) {
            prefs.edit().putString("last_weather_alert_key", alertKey).apply()
            AssistantTtsEngine.getInstance(applicationContext).speakWithPreferences(spokenWarning)
            onSpeakWeatherAlert?.invoke(spokenWarning)
        }

        Result.success()
    }

    private fun resolveBestCoordinates(): Pair<Double, Double> {
        val defaultCoords = 10.8231 to 106.6297 // Hồ Chí Minh mặc định
        val hasFine = ContextCompat.checkSelfPermission(
            applicationContext,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        val hasCoarse = ContextCompat.checkSelfPermission(
            applicationContext,
            Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED

        if (!hasFine && !hasCoarse) return defaultCoords

        return try {
            val lm = applicationContext.getSystemService(Context.LOCATION_SERVICE) as LocationManager
            val providers = listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
            var best: Location? = null
            for (provider in providers) {
                @Suppress("MissingPermission")
                val loc = lm.getLastKnownLocation(provider) ?: continue
                if (best == null || loc.time > best.time) {
                    best = loc
                }
            }
            if (best != null) best.latitude to best.longitude else defaultCoords
        } catch (_: Exception) {
            defaultCoords
        }
    }

    private fun httpGetText(urlString: String): String {
        val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
            connectTimeout = 8_000
            readTimeout = 8_000
            requestMethod = "GET"
        }
        return conn.inputStream.bufferedReader().use { it.readText() }
    }

    private fun evaluateOpenWeather(
        lat: Double,
        lon: Double,
        apiKey: String,
        nextHour: Int,
        alertMode: String
    ): String? {
        val url =
            "https://api.openweathermap.org/data/2.5/forecast?lat=$lat&lon=$lon&units=metric&lang=vi&appid=$apiKey"
        val json = JSONObject(httpGetText(url))
        val city = json.optJSONObject("city")?.optString("name").orEmpty().ifBlank { "khu vực của bạn" }
        val list = json.optJSONArray("list") ?: return null
        if (list.length() == 0) return null

        val nextSlot = list.getJSONObject(0)
        val temp = nextSlot.getJSONObject("main").getDouble("temp").roundToInt()
        val popPercent = (nextSlot.optDouble("pop", 0.0) * 100).roundToInt()
        val weatherId = nextSlot.getJSONArray("weather").getJSONObject(0).getInt("id")

        return formatWarning(city, nextHour, temp, popPercent, isStorm = weatherId in 200..299, isRain = weatherId in 300..699 || popPercent >= 50, alertMode = alertMode)
    }

    private fun evaluateOpenMeteo(
        lat: Double,
        lon: Double,
        nextHour: Int,
        alertMode: String
    ): String? {
        val url =
            "https://api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon&hourly=temperature_2m,precipitation_probability,weather_code&forecast_days=1&timezone=auto"
        val json = JSONObject(httpGetText(url))
        val hourly = json.optJSONObject("hourly") ?: return null
        val temps = hourly.optJSONArray("temperature_2m") ?: return null
        val pops = hourly.optJSONArray("precipitation_probability") ?: return null
        val codes = hourly.optJSONArray("weather_code") ?: return null

        val idx = nextHour.coerceIn(0, temps.length() - 1)
        val temp = temps.optDouble(idx, 29.0).roundToInt()
        val popPercent = pops.optInt(idx, 10)
        val wmoCode = codes.optInt(idx, 2)

        val isStorm = wmoCode >= 95
        val isRain = (wmoCode in 51..67) || (wmoCode in 80..82) || popPercent >= 55

        return formatWarning("khu vực của bạn", nextHour, temp, popPercent, isStorm, isRain, alertMode)
    }

    private fun formatWarning(
        city: String,
        nextHour: Int,
        temp: Int,
        popPercent: Int,
        isStorm: Boolean,
        isRain: Boolean,
        alertMode: String
    ): String? {
        return when {
            isStorm ->
                "Trong 1 tiếng nữa, lúc $nextHour giờ ở $city sẽ có mưa giông, khả năng mưa $popPercent phần trăm, bạn nhớ mang theo áo mưa và chú ý an toàn nhé."
            isRain ->
                "Trong 1 tiếng nữa, lúc $nextHour giờ ở $city sẽ có mưa, khả năng mưa $popPercent phần trăm, bạn nhớ mang theo áo mưa nhé."
            alertMode == "all_changes" && temp >= 35 ->
                "Trong 1 tiếng nữa, lúc $nextHour giờ ở $city trời sẽ nắng gắt $temp độ, bạn nhớ che nắng và uống đủ nước nhé."
            alertMode == "all_changes" && temp <= 18 ->
                "Trong 1 tiếng nữa, lúc $nextHour giờ ở $city trời sẽ chuyển lạnh $temp độ, bạn nhớ mặc thêm áo ấm nhé."
            else -> null
        }
    }
}
