
package vn.trolyai.vietassistant

import android.Manifest
import android.annotation.SuppressLint
import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.AlarmClock
import android.provider.Settings
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.getcapacitor.BridgeActivity
import org.json.JSONObject
import vn.trolyai.vietassistant.audio.AssistantTtsEngine
import vn.trolyai.vietassistant.service.AssistantForegroundService
import vn.trolyai.vietassistant.service.AssistantQuickTileService
import vn.trolyai.vietassistant.service.FloatingBubbleService
import vn.trolyai.vietassistant.service.SmartNotificationListenerService
import vn.trolyai.vietassistant.util.LatestNotificationStore
import vn.trolyai.vietassistant.worker.WeatherAlertWorker
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

class MainActivity : BridgeActivity() {

    private val mainHandler = Handler(Looper.getMainLooper())

    private var activeSpeechRecognizer: SpeechRecognizer? = null

    private lateinit var ttsEngine: AssistantTtsEngine

    @Volatile
    private var isFlashlightOn = false

    private val tileStateReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action == AssistantQuickTileService.ACTION_ASSISTANT_STATE_CHANGED) {
                val enabled = intent.getBooleanExtra(
                    AssistantQuickTileService.EXTRA_ENABLED,
                    true
                )

                val payload = JSONObject()
                    .put("enabled", enabled)
                    .toString()

                emitEventToWeb("assistant_state_changed", payload)
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        configureLockScreenBehavior()

        ttsEngine = AssistantTtsEngine.getInstance(applicationContext)

        WeatherAlertWorker.schedulePeriodic(applicationContext)

        bridge?.webView?.let { webView ->

            webView.settings.javaScriptEnabled = true
            webView.settings.domStorageEnabled = true

            webView.settings.mediaPlaybackRequiresUserGesture = false

            // Cầu nối trợ lý chính
            webView.addJavascriptInterface(
                AssistantJsBridge(),
                "AndroidAssistant"
            )

            // Cầu nối chức năng thiết bị
            webView.addJavascriptInterface(
                NativeAssistantBridge(),
                "TroLyNative"
            )

            webView.webChromeClient = object : WebChromeClient() {

                override fun onPermissionRequest(request: PermissionRequest) {
                    runOnUiThread {
                        request.grant(request.resources)
                    }
                }
            }
        }

        registerServiceCallbacks()

        handleIncomingIntent(intent)
    }

    override fun onStart() {
        super.onStart()

        val filter = IntentFilter(
            AssistantQuickTileService.ACTION_ASSISTANT_STATE_CHANGED
        )

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(
                tileStateReceiver,
                filter,
                RECEIVER_NOT_EXPORTED
            )
        } else {
            @Suppress("DEPRECATION")
            registerReceiver(tileStateReceiver, filter)
        }
    }

    override fun onStop() {
        try {
            unregisterReceiver(tileStateReceiver)
        } catch (_: Exception) {
            // Receiver chưa đăng ký hoặc đã được hủy
        }

        super.onStop()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)

        setIntent(intent)

        handleIncomingIntent(intent)
    }

    override fun onDestroy() {

        try {
            activeSpeechRecognizer?.destroy()
            activeSpeechRecognizer = null
        } catch (_: Exception) {
            // Bỏ qua lỗi giải phóng SpeechRecognizer
        }

        super.onDestroy()
    }

    // =========================================================
    // MÀN HÌNH KHÓA
    // =========================================================

    private fun configureLockScreenBehavior() {

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {

            setShowWhenLocked(true)

            setTurnScreenOn(true)

            val km = getSystemService(
                Context.KEYGUARD_SERVICE
            ) as KeyguardManager

            km.requestDismissKeyguard(this, null)

        } else {

            @Suppress("DEPRECATION")
            window.addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                    WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                    WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
            )
        }
    }

    // =========================================================
    // ĐÈN PIN
    // =========================================================

    private fun setTorchState(enabled: Boolean): Boolean {

        return try {

            val cameraManager = getSystemService(
                Context.CAMERA_SERVICE
            ) as CameraManager

            val cameraId = cameraManager.cameraIdList.firstOrNull { id ->

                val chars = cameraManager.getCameraCharacteristics(id)

                val hasFlash = chars.get(
                    CameraCharacteristics.FLASH_INFO_AVAILABLE
                ) ?: false

                val facing = chars.get(
                    CameraCharacteristics.LENS_FACING
                )

                hasFlash &&
                    facing == CameraCharacteristics.LENS_FACING_BACK

            } ?: return false

            cameraManager.setTorchMode(cameraId, enabled)

            isFlashlightOn = enabled

            true

        } catch (_: Exception) {

            false
        }
    }

    // =========================================================
    // ĐIỀU CHỈNH ÂM LƯỢNG
    // =========================================================

    private fun adjustMediaVolume(direction: Int): Int {

        val audioManager = getSystemService(
            Context.AUDIO_SERVICE
        ) as AudioManager

        val flag = when (direction) {

            1 -> AudioManager.ADJUST_RAISE

            -1 -> AudioManager.ADJUST_LOWER

            else -> AudioManager.ADJUST_SAME
        }

        if (direction != 0) {

            audioManager.adjustStreamVolume(
                AudioManager.STREAM_MUSIC,
                flag,
                AudioManager.FLAG_SHOW_UI
            )
        }

        val current = audioManager.getStreamVolume(
            AudioManager.STREAM_MUSIC
        )

        val max = audioManager.getStreamMaxVolume(
            AudioManager.STREAM_MUSIC
        ).coerceAtLeast(1)

        return (
            current.toFloat() / max.toFloat() * 100
        ).toInt()
    }

    // =========================================================
    // RUNG ĐIỆN THOẠI
    // =========================================================

    private fun vibrateShort(durationMs: Long = 45L) {

        try {

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {

                val vm = getSystemService(
                    Context.VIBRATOR_MANAGER_SERVICE
                ) as VibratorManager

                vm.defaultVibrator.vibrate(
                    VibrationEffect.createOneShot(
                        durationMs,
                        VibrationEffect.DEFAULT_AMPLITUDE
                    )
                )

            } else {

                @Suppress("DEPRECATION")
                val vibrator = getSystemService(
                    Context.VIBRATOR_SERVICE
                ) as Vibrator

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {

                    vibrator.vibrate(
                        VibrationEffect.createOneShot(
                            durationMs,
                            VibrationEffect.DEFAULT_AMPLITUDE
                        )
                    )

                } else {

                    @Suppress("DEPRECATION")
                    vibrator.vibrate(durationMs)
                }
            }

        } catch (_: Exception) {

            // Bỏ qua nếu thiết bị không hỗ trợ rung
        }
    }

    // =========================================================
    // ĐĂNG KÝ CALLBACK SERVICE
    // =========================================================

    private fun registerServiceCallbacks() {

        AssistantForegroundService.onWakeWordDetected = { cmd ->

            val payload = JSONObject()
                .put("text", cmd)
                .toString()

            emitEventToWeb("wake_command", payload)
        }

        AssistantForegroundService.onProximityStateChanged = { faceDown ->

            val payload = JSONObject()
                .put("faceDown", faceDown)
                .toString()

            emitEventToWeb("proximity_changed", payload)
        }

        SmartNotificationListenerService.onNotificationSpeakRequest =
            { pkg, appName, sender, rawContent, spokenPrompt ->

                val payload = JSONObject()
                    .put("appId", pkg)
                    .put("appName", appName)
                    .put("sender", sender)
                    .put("rawContent", rawContent)
                    .put("spokenPrompt", spokenPrompt)
                    .toString()

                emitEventToWeb("notification_received", payload)
            }

        WeatherAlertWorker.onSpeakWeatherAlert = { spokenText ->

            val payload = JSONObject()
                .put("text", spokenText)
                .toString()

            emitEventToWeb("weather_alert", payload)
        }
    }

    // =========================================================
    // NHẬN LỆNH TỪ SERVICE
    // =========================================================

    private fun handleIncomingIntent(intent: Intent?) {

        val wakeCmd = intent?.getStringExtra(
            AssistantForegroundService.EXTRA_WAKE_COMMAND
        )

        if (wakeCmd != null) {

            val payload = JSONObject()
                .put("text", wakeCmd)
                .toString()

            mainHandler.postDelayed(
                {
                    emitEventToWeb("wake_command", payload)
                },
                450L
            )
        }
    }

    // =========================================================
    // GỬI SỰ KIỆN SANG WEBVIEW
    // =========================================================

    private fun emitEventToWeb(
        eventName: String,
        payloadJson: String
    ) {

        mainHandler.post {

            val webView = bridge?.webView ?: return@post

            val safeName = JSONObject.quote(eventName)

            val safePayload = JSONObject.quote(payloadJson)

            webView.evaluateJavascript(
                "window.__onNativeAssistantEvent && " +
                    "window.__onNativeAssistantEvent($safeName, $safePayload);",
                null
            )
        }
    }

    // =========================================================
    // CẦU NỐI ANDROID ASSISTANT
    // =========================================================

    inner class AssistantJsBridge {

        @JavascriptInterface
        fun syncAssistantEnabled(enabled: Boolean) {

            val prefs = getSharedPreferences(
                "assistant_prefs",
                MODE_PRIVATE
            )

            prefs.edit()
                .putBoolean("assistant_enabled", enabled)
                .apply()

            val fgIntent = Intent(
                this@MainActivity,
                AssistantForegroundService::class.java
            ).apply {

                action = if (enabled) {

                    AssistantForegroundService.ACTION_START

                } else {

                    AssistantForegroundService.ACTION_STOP
                }
            }

            if (enabled) {

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {

                    startForegroundService(fgIntent)

                } else {

                    startService(fgIntent)
                }

            } else {

                stopService(fgIntent)

                stopService(
                    Intent(
                        this@MainActivity,
                        FloatingBubbleService::class.java
                    )
                )

                ttsEngine.stop()
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {

                AssistantQuickTileService.syncTileFromApp(
                    this@MainActivity
                )
            }
        }

        @JavascriptInterface
        fun syncSettingsJson(jsonStr: String) {

            try {

                val obj = JSONObject(jsonStr)

                val prefs = getSharedPreferences(
                    "assistant_prefs",
                    MODE_PRIVATE
                )

                val editor = prefs.edit()

                editor.putString(
                    "assistant_name",
                    obj.optString("assistantName", "Trợ lý AI")
                )

                editor.putString(
                    "wake_phrase",
                    obj.optString("customWakePhrase", "Hey trợ lý")
                )

                editor.putBoolean(
                    "assistant_enabled",
                    obj.optBoolean("assistantEnabled", true)
                )

                editor.putBoolean(
                    "wake_word_enabled",
                    obj.optBoolean("wakeWordEnabled", true)
                )

                editor.putBoolean(
                    "lock_screen_activation",
                    obj.optBoolean("lockScreenActivation", true)
                )

                editor.putBoolean(
                    "background_listening",
                    obj.optBoolean("backgroundListening", true)
                )

                editor.putBoolean(
                    "battery_saver_facedown",
                    obj.optBoolean("batterySaverFaceDown", true)
                )

                editor.putBoolean(
                    "deep_sleep_enabled",
                    obj.optBoolean("deepSleepEnabled", false)
                )

                editor.putInt(
                    "deep_sleep_start_hour",
                    obj.optInt("deepSleepStartHour", 23)
                )

                editor.putInt(
                    "deep_sleep_end_hour",
                    obj.optInt("deepSleepEndHour", 6)
                )

                editor.putBoolean(
                    "notif_reader_enabled",
                    obj.optBoolean("notificationReaderEnabled", true)
                )

                editor.putBoolean(
                    "sender_only_privacy",
                    obj.optBoolean("senderOnlyPrivacy", false)
                )

                editor.putBoolean(
                    "ask_to_reply",
                    obj.optBoolean("askToReply", true)
                )

                editor.putBoolean(
                    "quiet_timer_enabled",
                    obj.optBoolean("quietTimerEnabled", false)
                )

                editor.putInt(
                    "quiet_start_hour",
                    obj.optInt("quietStartHour", 22)
                )

                editor.putInt(
                    "quiet_end_hour",
                    obj.optInt("quietEndHour", 7)
                )

                editor.putBoolean(
                    "weather_alert_enabled",
                    obj.optBoolean("weatherAlertEnabled", true)
                )

                editor.putString(
                    "weather_alert_mode",
                    obj.optString("weatherAlertMode", "all_changes")
                )

                editor.putInt(
                    "assistant_volume",
                    obj.optInt("assistantVolume", 70)
                )

                editor.putInt(
                    "media_volume",
                    obj.optInt("mediaVolume", 65)
                )

                editor.putBoolean(
                    "auto_duck_music",
                    obj.optBoolean("autoDuckMusic", true)
                )

                editor.putString(
                    "voice_gender",
                    obj.optString("voiceGender", "female")
                )

                editor.putString(
                    "voice_region",
                    obj.optString("voiceRegion", "south")
                )

                editor.putString(
                    "speech_rate",
                    obj.optString("speechRate", "normal")
                )

                editor.putBoolean(
                    "floating_widget_enabled",
                    obj.optBoolean("floatingWidgetEnabled", true)
                )

                obj.optJSONArray("allowedHours")?.let { arr ->

                    for (h in 0 until minOf(24, arr.length())) {

                        editor.putBoolean(
                            "hour_enabled_$h",
                            arr.optBoolean(h, true)
                        )
                    }
                }

                obj.optJSONArray("installedApps")?.let { appsArr ->

                    val allowedSet = mutableSetOf<String>()

                    for (i in 0 until appsArr.length()) {

                        val appObj = appsArr.optJSONObject(i) ?: continue

                        if (appObj.optBoolean("enabled", false)) {

                            val pkg = appObj.optString(
                                "packageName",
                                ""
                            )

                            if (pkg.isNotBlank()) {

                                allowedSet.add(pkg)
                            }
                        }
                    }

                    editor.putStringSet(
                        "allowed_apps",
                        allowedSet
                    )
                }

                obj.optJSONObject("smartFilter")?.let { sf ->

                    editor.putBoolean(
                        "filter_punctuation_pauses",
                        sf.optBoolean("punctuationPauses", true)
                    )

                    editor.putBoolean(
                        "filter_format_currency",
                        sf.optBoolean("formatCurrency", true)
                    )

                    editor.putBoolean(
                        "filter_spell_phone_numbers",
                        sf.optBoolean("spellPhoneNumbers", true)
                    )

                    editor.putBoolean(
                        "filter_replace_links",
                        sf.optBoolean("replaceLinks", true)
                    )

                    editor.putBoolean(
                        "filter_translate_emojis",
                        sf.optBoolean("translateEmojis", true)
                    )

                    editor.putBoolean(
                        "filter_spell_otp_codes",
                        sf.optBoolean("spellOtpCodes", true)
                    )

                    editor.putBoolean(
                        "filter_summarize_long",
                        sf.optBoolean("summarizeLongMessages", true)
                    )
                }

                editor.apply()

                if (
                    obj.optBoolean("assistantEnabled", true) &&
                    obj.optBoolean("backgroundListening", true)
                ) {

                    val fgIntent = Intent(
                        this@MainActivity,
                        AssistantForegroundService::class.java
                    ).apply {

                        action =
                            AssistantForegroundService.ACTION_REFRESH_STATE
                    }

                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {

                        startForegroundService(fgIntent)

                    } else {

                        startService(fgIntent)
                    }
                }

            } catch (_: Exception) {

                // JSON không hợp lệ
            }
        }

        @JavascriptInterface
        fun speak(
            text: String,
            rate: Float,
            pitch: Float,
            volume: Float
        ) {

            ttsEngine.speak(
                text,
                rate,
                pitch,
                volume
            )
        }

        @JavascriptInterface
        fun stopSpeaking() {

            ttsEngine.stop()
        }

        @JavascriptInterface
        fun setVolumes(
            assistantPercent: Int,
            mediaPercent: Int,
            autoDuck: Boolean
        ) {

            ttsEngine.duckingManager
                .updateAssistantVolumePercent(assistantPercent)

            ttsEngine.duckingManager
                .updateMediaVolumePercent(mediaPercent)

            ttsEngine.duckingManager
                .autoDuckEnabled = autoDuck
        }

        @JavascriptInterface
        fun setFlashlight(enabled: Boolean): Boolean {

            var result = false

            runOnUiUnit {
                result = setTorchState(enabled)
            }

            return result
        }

        @JavascriptInterface
        fun callContact(contactOrNumber: String): Boolean {

            return try {

                val digitsOnly = contactOrNumber.replace(
                    Regex("[^0-9+]"),
                    ""
                )

                if (digitsOnly.length >= 3) {

                    val hasCallPerm = ContextCompat.checkSelfPermission(
                        this@MainActivity,
                        Manifest.permission.CALL_PHONE
                    ) == PackageManager.PERMISSION_GRANTED

                    val action = if (hasCallPerm) {

                        Intent.ACTION_CALL

                    } else {

                        Intent.ACTION_DIAL
                    }

                    startActivity(
                        Intent(
                            action,
                            Uri.parse("tel:$digitsOnly")
                        ).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                    )

                    true

                } else {

                    startActivity(
                        Intent(Intent.ACTION_DIAL).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                    )

                    true
                }

            } catch (_: Exception) {

                false
            }
        }

        @JavascriptInterface
        fun controlMedia(action: String) {

            val am = getSystemService(
                Context.AUDIO_SERVICE
            ) as AudioManager

            val keyCode = if (action == "play") {

                android.view.KeyEvent.KEYCODE_MEDIA_PLAY

            } else {

                android.view.KeyEvent.KEYCODE_MEDIA_PAUSE
            }

            am.dispatchMediaKeyEvent(
                android.view.KeyEvent(
                    android.view.KeyEvent.ACTION_DOWN,
                    keyCode
                )
            )

            am.dispatchMediaKeyEvent(
                android.view.KeyEvent(
                    android.view.KeyEvent.ACTION_UP,
                    keyCode
                )
            )
        }

        @JavascriptInterface
        fun setReminder(time: String, text: String): Boolean {

            return try {

                val parts = time.split(":")

                val hour = parts.getOrNull(0)?.toIntOrNull() ?: 7

                val minute = parts.getOrNull(1)?.toIntOrNull() ?: 0

                val alarmIntent = Intent(
                    AlarmClock.ACTION_SET_ALARM
                ).apply {

                    putExtra(
                        AlarmClock.EXTRA_HOUR,
                        hour.coerceIn(0, 23)
                    )

                    putExtra(
                        AlarmClock.EXTRA_MINUTES,
                        minute.coerceIn(0, 59)
                    )

                    putExtra(
                        AlarmClock.EXTRA_MESSAGE,
                        text
                    )

                    putExtra(
                        AlarmClock.EXTRA_SKIP_UI,
                        true
                    )

                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }

                startActivity(alarmIntent)

                true

            } catch (_: Exception) {

                false
            }
        }

        @JavascriptInterface
        fun sendNotificationReply(
            packageOrAppId: String,
            replyText: String
        ): Boolean {

            return SmartNotificationListenerService
                .sendReplyForPackage(
                    packageOrAppId,
                    replyText
                )
        }

        @JavascriptInterface
        fun requestPermission(permKey: String) {

            mainHandler.post {

                when (permKey) {

                    "microphone" -> {

                        ActivityCompat.requestPermissions(
                            this@MainActivity,
                            arrayOf(
                                Manifest.permission.RECORD_AUDIO
                            ),
                            1001
                        )
                    }

                    "location" -> {

                        ActivityCompat.requestPermissions(
                            this@MainActivity,
                            arrayOf(
                                Manifest.permission.ACCESS_FINE_LOCATION,
                                Manifest.permission.ACCESS_COARSE_LOCATION
                            ),
                            1002
                        )
                    }

                    "notificationAccess" -> {

                        startActivity(
                            Intent(
                                Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS
                            )
                        )
                    }

                    "lockScreenOverlay" -> {

                        if (
                            Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
                            !Settings.canDrawOverlays(this@MainActivity)
                        ) {

                            startActivity(
                                Intent(
                                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                                    Uri.parse("package:$packageName")
                                )
                            )
                        }
                    }

                    "backgroundService" -> {

                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {

                            startActivity(
                                Intent(
                                    Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS
                                )
                            )
                        }
                    }

                    else -> {

                        val perms = mutableListOf(
                            Manifest.permission.RECORD_AUDIO,
                            Manifest.permission.CAMERA,
                            Manifest.permission.CALL_PHONE,
                            Manifest.permission.ACCESS_FINE_LOCATION
                        )

                        if (
                            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                        ) {

                            perms.add(
                                Manifest.permission.POST_NOTIFICATIONS
                            )
                        }

                        ActivityCompat.requestPermissions(
                            this@MainActivity,
                            perms.toTypedArray(),
                            1003
                        )
                    }
                }
            }
        }

        @JavascriptInterface
        fun startListening(): Boolean {

            val hasMic = ContextCompat.checkSelfPermission(
                this@MainActivity,
                Manifest.permission.RECORD_AUDIO
            ) == PackageManager.PERMISSION_GRANTED

            if (!hasMic) {

                requestPermission("microphone")

                return false
            }

            mainHandler.post {

                try {

                    activeSpeechRecognizer?.destroy()

                    val rec = SpeechRecognizer.createSpeechRecognizer(
                        this@MainActivity
                    )

                    activeSpeechRecognizer = rec

                    rec.setRecognitionListener(
                        object : RecognitionListener {

                            override fun onReadyForSpeech(params: Bundle?) {}

                            override fun onBeginningOfSpeech() {}

                            override fun onRmsChanged(rmsdB: Float) {}

                            override fun onBufferReceived(buffer: ByteArray?) {}

                            override fun onEndOfSpeech() {}

                            override fun onError(error: Int) {

                                emitEventToWeb(
                                    "speech_error",
                                    "{}"
                                )
                            }

                            override fun onPartialResults(
                                partialResults: Bundle?
                            ) {

                                val txt = partialResults
                                    ?.getStringArrayList(
                                        SpeechRecognizer.RESULTS_RECOGNITION
                                    )
                                    ?.firstOrNull()
                                    .orEmpty()

                                if (txt.isNotEmpty()) {

                                    emitEventToWeb(
                                        "speech_interim",
                                        JSONObject()
                                            .put("text", txt)
                                            .toString()
                                    )
                                }
                            }

                            override fun onResults(results: Bundle?) {

                                val txt = results
                                    ?.getStringArrayList(
                                        SpeechRecognizer.RESULTS_RECOGNITION
                                    )
                                    ?.firstOrNull()
                                    .orEmpty()

                                if (txt.isNotEmpty()) {

                                    emitEventToWeb(
                                        "speech_final",
                                        JSONObject()
                                            .put("text", txt)
                                            .toString()
                                    )

                                } else {

                                    emitEventToWeb(
                                        "speech_error",
                                        "{}"
                                    )
                                }
                            }

                            override fun onEvent(
                                eventType: Int,
                                params: Bundle?
                            ) {}
                        }
                    )

                    val speechIntent = Intent(
                        RecognizerIntent.ACTION_RECOGNIZE_SPEECH
                    ).apply {

                        putExtra(
                            RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                            RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
                        )

                        putExtra(
                            RecognizerIntent.EXTRA_LANGUAGE,
                            "vi-VN"
                        )

                        putExtra(
                            RecognizerIntent.EXTRA_PARTIAL_RESULTS,
                            true
                        )
                    }

                    rec.startListening(speechIntent)

                } catch (_: Exception) {

                    emitEventToWeb(
                        "speech_error",
                        "{}"
                    )
                }
            }

            return true
        }

        @JavascriptInterface
        fun stopListening() {

            mainHandler.post {

                try {

                    activeSpeechRecognizer?.stopListening()

                } catch (_: Exception) {
                    // Không có phiên nhận diện đang chạy
                }
            }
        }
    }

    // =========================================================
    // CẦU NỐI TROLY NATIVE
    // =========================================================

    inner class NativeAssistantBridge {

        @JavascriptInterface
        fun setFlashlight(enabled: Boolean): Boolean {

            var result = false

            runOnUiUnit {
                result = setTorchState(enabled)
            }

            return result
        }

        @JavascriptInterface
        fun getFlashlightState(): Boolean {

            return isFlashlightOn
        }

        @JavascriptInterface
        fun volumeUp(): Int {

            return adjustMediaVolume(1)
        }

        @JavascriptInterface
        fun volumeDown(): Int {

            return adjustMediaVolume(-1)
        }

        @JavascriptInterface
        fun getVolumePercent(): Int {

            return adjustMediaVolume(0)
        }

        @JavascriptInterface
        fun vibrate(ms: Long) {

            vibrateShort(
                ms.coerceIn(15L, 800L)
            )
        }

        @JavascriptInterface
        fun openNotificationListenerSettings() {

            mainHandler.post {

                startActivity(
                    Intent(
                        Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS
                    )
                )
            }
        }

        @JavascriptInterface
        fun openOverlayPermissionSettings() {

            mainHandler.post {

                val intent = Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:$packageName")
                )

                startActivity(intent)
            }
        }

        @JavascriptInterface
        fun getLatestNotificationJson(): String? {

            return try {

                val item = LatestNotificationStore.getLatest(
                    applicationContext
                ) ?: return null

                JSONObject().apply {

                    put("packageName", item.packageName)

                    put("sender", item.sender)

                    put("content", item.content)

                    put("postTimeMs", item.postTimeMs)

                }.toString()

            } catch (_: Exception) {

                null
            }
        }
    }

    // =========================================================
    // CHẠY TÁC VỤ TRÊN UI THREAD
    // =========================================================

    private fun runOnUiUnit(block: () -> Unit) {

        if (Looper.myLooper() == Looper.getMainLooper()) {

            block()

        } else {

            val latch = CountDownLatch(1)

            var succeeded = false

            runOnUiThread {

                try {

                    block()

                    succeeded = true

                } catch (_: Exception) {

                    succeeded = false

                } finally {

                    latch.countDown()
                }
            }

            if (!latch.await(3, TimeUnit.SECONDS)) {

                return
            }

            if (!succeeded) {

                throw IllegalStateException(
                    "Không thể thực hiện thao tác trên UI thread"
                )
            }
        }
    }
}
