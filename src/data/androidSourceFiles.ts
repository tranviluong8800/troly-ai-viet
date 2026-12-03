export interface AndroidSourceFile {
  path: string;
  language: string;
  description: string;
  code: string;
}

export const ANDROID_SOURCE_FILES: AndroidSourceFile[] = [
  {
    path: "android/app/src/main/AndroidManifest.xml",
    language: "xml",
    description: "Khai báo đầy đủ 5 nhóm quyền: Micro, Đọc Thông Báo, Chạy Nền, Màn Hình Khóa, Danh sách App đã cài đặt, Floating Widget & BootReceiver.",
    code: `<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools"
    package="vn.trolyai.vietassistant">

    <!-- 1. Quyền Micro & Âm thanh -->
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />

    <!-- 2. Quyền Chạy nền & Giữ WakeLock khi tắt màn hình -->
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <!-- 3. Quyền Màn hình khóa & Widget nổi (Overlay) -->
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.USE_FULL_SCREEN_INTENT" />
    <uses-permission android:name="android.permission.DISABLE_KEYGUARD" />

    <!-- 4. Quyền Đọc danh sách App đã cài đặt -->
    <uses-permission android:name="android.permission.QUERY_ALL_PACKAGES"
        tools:ignore="QueryAllPackagesPermission" />

    <!-- 5. Quyền Tiện ích phần cứng (Đèn pin, Gọi điện, Rung, Internet, Vị trí GPS) -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CALL_PHONE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />

    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        android:icon="@drawable/ic_launcher_3d"
        android:roundIcon="@drawable/ic_launcher_3d"
        android:supportsRtl="true"
        android:theme="@style/LaunchTheme"
        android:usesCleartextTraffic="false">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:showWhenLocked="true"
            android:turnScreenOn="true"
            android:launchMode="singleTop"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode"
            android:theme="@style/LaunchTheme">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            <!-- Đăng ký làm Voice Assistant mặc định -->
            <intent-filter>
                <action android:name="android.intent.action.ASSIST" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
            <!-- Bấm giữ (Long Press) vào Quick Settings Tile sẽ mở thẳng vào app -->
            <intent-filter>
                <action android:name="android.service.quicksettings.action.QS_TILE_PREFERENCES" />
            </intent-filter>
        </activity>

        <!-- Quick Settings Tile: Ô "Trợ lý AI" trong Bảng Cài Đặt Nhanh -->
        <service
            android:name=".service.AssistantQuickTileService"
            android:label="@string/quick_tile_label"
            android:icon="@drawable/ic_mic_3d_glass"
            android:permission="android:permission.BIND_QUICK_SETTINGS_TILE"
            android:exported="true">
            <intent-filter>
                <action android:name="android.service.quicksettings.action.QS_TILE" />
            </intent-filter>
        </service>

        <!-- Service lắng nghe từ đánh thức chạy nền khi trợ lý BẬT -->
        <service
            android:name=".service.AssistantForegroundService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="microphone" />

        <!-- Service đọc thông báo đến theo App & Khung giờ 24h -->
        <service
            android:name=".service.SmartNotificationListenerService"
            android:label="Trợ Lý AI - Đọc Thông Báo"
            android:permission="android:permission.BIND_NOTIFICATION_LISTENER_SERVICE"
            android:exported="true">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>

        <!-- Service nút tròn tím 3D nổi (Floating Bubble Widget) -->
        <service
            android:name=".service.FloatingBubbleService"
            android:enabled="true"
            android:exported="false" />

        <!-- Tự động khôi phục dịch vụ khi khởi động lại điện thoại -->
        <receiver
            android:name=".receiver.BootCompletedReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>
    </application>
</manifest>`,
  },
  {
    path: "android/app/src/main/res/drawable/ic_mic_3d_glass.xml",
    language: "xml",
    description: "Icon vector kính 3D trong suốt dành cho ô Quick Settings Tile 'Trợ lý AI'.",
    code: `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">

    <!-- Viền sáng khối kính 3D bao ngoài viên nang Micro -->
    <path
        android:fillColor="#00000000"
        android:strokeColor="#FFFFFFFF"
        android:strokeWidth="1.6"
        android:pathData="M12,2.5C9.79,2.5 8,4.29 8,6.5v5c0,2.21 1.79,4 4,4s4,-1.79 4,-4v-5C16,4.29 14.21,2.5 12,2.5z" />

    <!-- Thân Micro kính mờ 3D -->
    <path
        android:fillColor="#D9FFFFFF"
        android:pathData="M12,3.4c-1.71,0 -3.1,1.39 -3.1,3.1v5c0,1.71 1.39,3.1 3.1,3.1s3.1,-1.39 3.1,-3.1v-5C15.1,4.79 13.71,3.4 12,3.4z" />

    <!-- Điểm nhấn ánh sáng phản chiếu (Specular Highlight) tạo chiều sâu 3D -->
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M10.4,4.8c-0.35,0 -0.65,0.3 -0.65,0.65v3.1c0,0.35 0.3,0.65 0.65,0.65s0.65,-0.3 0.65,-0.65v-3.1C11.05,5.1 10.75,4.8 10.4,4.8z" />

    <!-- Vòng cung đỡ Micro -->
    <path
        android:fillColor="#00000000"
        android:strokeColor="#FFFFFFFF"
        android:strokeWidth="1.8"
        android:strokeLineCap="round"
        android:pathData="M5.5,11.5c0,3.59 2.91,6.5 6.5,6.5s6.5,-2.91 6.5,-6.5" />

    <!-- Trục đứng & đế Micro -->
    <path
        android:fillColor="#00000000"
        android:strokeColor="#FFFFFFFF"
        android:strokeWidth="1.8"
        android:strokeLineCap="round"
        android:pathData="M12,18v3.2M8.5,21.2h7" />
</vector>`,
  },
  {
    path: "android/app/src/main/kotlin/vn/trolyai/vietassistant/MainActivity.kt",
    language: "kotlin",
    description: "Capacitor BridgeActivity chính: đăng ký JavascriptInterface AndroidAssistant, xử lý gọi điện, đèn pin, media, nhắc nhở, âm lượng, màn hình khóa & đồng bộ Quick Settings.",
    code: `package vn.trolyai.vietassistant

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
import vn.trolyai.vietassistant.worker.WeatherAlertWorker

class MainActivity : BridgeActivity() {

    private val mainHandler = Handler(Looper.getMainLooper())
    private var activeSpeechRecognizer: SpeechRecognizer? = null
    private lateinit var ttsEngine: AssistantTtsEngine

    private val tileStateReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action == AssistantQuickTileService.ACTION_ASSISTANT_STATE_CHANGED) {
                val enabled = intent.getBooleanExtra(AssistantQuickTileService.EXTRA_ENABLED, true)
                val payload = JSONObject().put("enabled", enabled).toString()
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
            webView.addJavascriptInterface(AssistantJsBridge(), "AndroidAssistant")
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
        val filter = IntentFilter(AssistantQuickTileService.ACTION_ASSISTANT_STATE_CHANGED)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(tileStateReceiver, filter, RECEIVER_NOT_EXPORTED)
        } else {
            @Suppress("DEPRECATION")
            registerReceiver(tileStateReceiver, filter)
        }
    }

    override fun onStop() {
        try {
            unregisterReceiver(tileStateReceiver)
        } catch (_: Exception) {}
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
        } catch (_: Exception) {}
        super.onDestroy()
    }

    private fun configureLockScreenBehavior() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
            val km = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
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

    private fun registerServiceCallbacks() {
        AssistantForegroundService.onWakeWordDetected = { cmd ->
            emitEventToWeb("wake_command", JSONObject().put("text", cmd).toString())
        }
        AssistantForegroundService.onProximityStateChanged = { faceDown ->
            emitEventToWeb("proximity_changed", JSONObject().put("faceDown", faceDown).toString())
        }
        SmartNotificationListenerService.onNotificationSpeakRequest = { pkg, appName, sender, rawContent, _ ->
            val payload = JSONObject()
                .put("appId", pkg)
                .put("appName", appName)
                .put("sender", sender)
                .put("rawContent", rawContent)
                .toString()
            emitEventToWeb("notification_received", payload)
        }
        WeatherAlertWorker.onSpeakWeatherAlert = { spokenText ->
            emitEventToWeb("weather_alert", JSONObject().put("text", spokenText).toString())
        }
    }

    private fun handleIncomingIntent(intent: Intent?) {
        val wakeCmd = intent?.getStringExtra(AssistantForegroundService.EXTRA_WAKE_COMMAND)
        if (wakeCmd != null) {
            val payload = JSONObject().put("text", wakeCmd).toString()
            mainHandler.postDelayed({ emitEventToWeb("wake_command", payload) }, 450L)
        }
    }

    private fun emitEventToWeb(eventName: String, payloadJson: String) {
        mainHandler.post {
            val webView = bridge?.webView ?: return@post
            val safeName = JSONObject.quote(eventName)
            val safePayload = JSONObject.quote(payloadJson)
            webView.evaluateJavascript(
                "window.__onNativeAssistantEvent && window.__onNativeAssistantEvent($safeName, $safePayload);",
                null
            )
        }
    }

    inner class AssistantJsBridge {
        @JavascriptInterface
        fun syncAssistantEnabled(enabled: Boolean) {
            val prefs = getSharedPreferences("assistant_prefs", MODE_PRIVATE)
            prefs.edit().putBoolean("assistant_enabled", enabled).apply()
            val fgIntent = Intent(this@MainActivity, AssistantForegroundService::class.java).apply {
                action = if (enabled) AssistantForegroundService.ACTION_START else AssistantForegroundService.ACTION_STOP
            }
            if (enabled) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(fgIntent) else startService(fgIntent)
            } else {
                stopService(fgIntent)
                stopService(Intent(this@MainActivity, FloatingBubbleService::class.java))
                ttsEngine.stop()
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                AssistantQuickTileService.syncTileFromApp(this@MainActivity)
            }
        }

        @JavascriptInterface
        fun syncSettingsJson(jsonStr: String) {
            try {
                val obj = JSONObject(jsonStr)
                val prefs = getSharedPreferences("assistant_prefs", MODE_PRIVATE)
                val editor = prefs.edit()
                editor.putString("assistant_name", obj.optString("assistantName", "Trợ lý AI"))
                editor.putString("wake_phrase", obj.optString("customWakePhrase", "Hey trợ lý"))
                editor.putBoolean("assistant_enabled", obj.optBoolean("assistantEnabled", true))
                editor.putBoolean("wake_word_enabled", obj.optBoolean("wakeWordEnabled", true))
                editor.putBoolean("lock_screen_activation", obj.optBoolean("lockScreenActivation", true))
                editor.putBoolean("background_listening", obj.optBoolean("backgroundListening", true))
                editor.putBoolean("battery_saver_facedown", obj.optBoolean("batterySaverFaceDown", true))
                editor.putBoolean("deep_sleep_enabled", obj.optBoolean("deepSleepEnabled", false))
                editor.putInt("deep_sleep_start_hour", obj.optInt("deepSleepStartHour", 23))
                editor.putInt("deep_sleep_end_hour", obj.optInt("deepSleepEndHour", 6))
                editor.putBoolean("notif_reader_enabled", obj.optBoolean("notificationReaderEnabled", true))
                editor.putBoolean("sender_only_privacy", obj.optBoolean("senderOnlyPrivacy", false))
                editor.putBoolean("ask_to_reply", obj.optBoolean("askToReply", true))
                editor.putBoolean("quiet_timer_enabled", obj.optBoolean("quietTimerEnabled", false))
                editor.putInt("quiet_start_hour", obj.optInt("quietStartHour", 22))
                editor.putInt("quiet_end_hour", obj.optInt("quietEndHour", 7))
                editor.putBoolean("weather_alert_enabled", obj.optBoolean("weatherAlertEnabled", true))
                editor.putString("weather_alert_mode", obj.optString("weatherAlertMode", "all_changes"))
                editor.putInt("assistant_volume", obj.optInt("assistantVolume", 70))
                editor.putInt("media_volume", obj.optInt("mediaVolume", 65))
                editor.putBoolean("auto_duck_music", obj.optBoolean("autoDuckMusic", true))
                editor.putString("voice_gender", obj.optString("voiceGender", "female"))
                editor.putString("voice_region", obj.optString("voiceRegion", "south"))
                editor.putString("speech_rate", obj.optString("speechRate", "normal"))
                editor.putBoolean("floating_widget_enabled", obj.optBoolean("floatingWidgetEnabled", true))
                obj.optJSONArray("allowedHours")?.let { arr ->
                    for (h in 0 until minOf(24, arr.length())) {
                        editor.putBoolean("hour_enabled_$h", arr.optBoolean(h, true))
                    }
                }
                obj.optJSONArray("installedApps")?.let { appsArr ->
                    val allowedSet = mutableSetOf<String>()
                    for (i in 0 until appsArr.length()) {
                        val appObj = appsArr.optJSONObject(i) ?: continue
                        if (appObj.optBoolean("enabled", false)) {
                            val pkg = appObj.optString("packageName", "")
                            if (pkg.isNotBlank()) allowedSet.add(pkg)
                        }
                    }
                    editor.putStringSet("allowed_apps", allowedSet)
                }
                editor.apply()
            } catch (_: Exception) {}
        }

        @JavascriptInterface
        fun speak(text: String, rate: Float, pitch: Float, volume: Float) = ttsEngine.speak(text, rate, pitch, volume)

        @JavascriptInterface
        fun stopSpeaking() = ttsEngine.stop()

        @JavascriptInterface
        fun setVolumes(assistantPercent: Int, mediaPercent: Int, autoDuck: Boolean) {
            ttsEngine.duckingManager.updateAssistantVolumePercent(assistantPercent)
            ttsEngine.duckingManager.updateMediaVolumePercent(mediaPercent)
            ttsEngine.duckingManager.autoDuckEnabled = autoDuck
        }

        @JavascriptInterface
        fun setFlashlight(enabled: Boolean): Boolean = try {
            val cm = getSystemService(Context.CAMERA_SERVICE) as CameraManager
            val cameraId = cm.cameraIdList.firstOrNull { id ->
                cm.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
            } ?: return false
            cm.setTorchMode(cameraId, enabled)
            true
        } catch (_: Exception) { false }

        @JavascriptInterface
        fun callContact(contactOrNumber: String): Boolean = try {
            val digitsOnly = contactOrNumber.replace(Regex("[^0-9+]"), "")
            val hasCallPerm = ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED
            val intent = if (digitsOnly.length >= 3) {
                Intent(if (hasCallPerm) Intent.ACTION_CALL else Intent.ACTION_DIAL, Uri.parse("tel:$digitsOnly"))
            } else {
                Intent(Intent.ACTION_DIAL)
            }
            startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            true
        } catch (_: Exception) { false }

        @JavascriptInterface
        fun controlMedia(action: String) {
            val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val keyCode = if (action == "play") android.view.KeyEvent.KEYCODE_MEDIA_PLAY else android.view.KeyEvent.KEYCODE_MEDIA_PAUSE
            am.dispatchMediaKeyEvent(android.view.KeyEvent(android.view.KeyEvent.ACTION_DOWN, keyCode))
            am.dispatchMediaKeyEvent(android.view.KeyEvent(android.view.KeyEvent.ACTION_UP, keyCode))
        }

        @JavascriptInterface
        fun setReminder(time: String, text: String): Boolean = try {
            val parts = time.split(":")
            startActivity(Intent(AlarmClock.ACTION_SET_ALARM).apply {
                putExtra(AlarmClock.EXTRA_HOUR, (parts.getOrNull(0)?.toIntOrNull() ?: 7).coerceIn(0, 23))
                putExtra(AlarmClock.EXTRA_MINUTES, (parts.getOrNull(1)?.toIntOrNull() ?: 0).coerceIn(0, 59))
                putExtra(AlarmClock.EXTRA_MESSAGE, text)
                putExtra(AlarmClock.EXTRA_SKIP_UI, true)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            })
            true
        } catch (_: Exception) { false }

        @JavascriptInterface
        fun sendNotificationReply(packageOrAppId: String, replyText: String): Boolean =
            SmartNotificationListenerService.sendReplyForPackage(packageOrAppId, replyText)

        @JavascriptInterface
        fun requestPermission(permKey: String) {
            mainHandler.post {
                when (permKey) {
                    "microphone" -> ActivityCompat.requestPermissions(this@MainActivity, arrayOf(Manifest.permission.RECORD_AUDIO), 1001)
                    "location" -> ActivityCompat.requestPermissions(this@MainActivity, arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION), 1002)
                    "notificationAccess" -> startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
                    "lockScreenOverlay" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this@MainActivity)) {
                        startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
                    }
                    "backgroundService" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
                    }
                    else -> ActivityCompat.requestPermissions(this@MainActivity, arrayOf(Manifest.permission.RECORD_AUDIO, Manifest.permission.CAMERA, Manifest.permission.CALL_PHONE), 1003)
                }
            }
        }

        @JavascriptInterface
        fun startListening(): Boolean {
            if (ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                requestPermission("microphone")
                return false
            }
            mainHandler.post {
                try {
                    activeSpeechRecognizer?.destroy()
                    val rec = SpeechRecognizer.createSpeechRecognizer(this@MainActivity)
                    activeSpeechRecognizer = rec
                    rec.setRecognitionListener(object : RecognitionListener {
                        override fun onReadyForSpeech(params: Bundle?) {}
                        override fun onBeginningOfSpeech() {}
                        override fun onRmsChanged(rmsdB: Float) {}
                        override fun onBufferReceived(buffer: ByteArray?) {}
                        override fun onEndOfSpeech() {}
                        override fun onError(error: Int) { emitEventToWeb("speech_error", "{}") }
                        override fun onPartialResults(partialResults: Bundle?) {
                            val txt = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
                            if (txt.isNotEmpty()) emitEventToWeb("speech_interim", JSONObject().put("text", txt).toString())
                        }
                        override fun onResults(results: Bundle?) {
                            val txt = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
                            if (txt.isNotEmpty()) emitEventToWeb("speech_final", JSONObject().put("text", txt).toString())
                            else emitEventToWeb("speech_error", "{}")
                        }
                        override fun onEvent(eventType: Int, params: Bundle?) {}
                    })
                    rec.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                        putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                        putExtra(RecognizerIntent.EXTRA_LANGUAGE, "vi-VN")
                        putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                    })
                } catch (_: Exception) {
                    emitEventToWeb("speech_error", "{}")
                }
            }
            return true
        }

        @JavascriptInterface
        fun stopListening() {
            mainHandler.post { try { activeSpeechRecognizer?.stopListening() } catch (_: Exception) {} }
        }
    }
}`,
  },
  {
    path: "android/app/src/main/kotlin/vn/trolyai/vietassistant/service/AssistantForegroundService.kt",
    language: "kotlin",
    description: "Foreground Service chạy nền 24/7: lắng nghe từ đánh thức liên tục bằng SpeechRecognizer, tự ngắt mic khi cảm biến tiệm cận báo úp máy/bỏ túi hoặc vào giờ Ngủ sâu, và đánh thức màn hình khóa.",
    code: `package vn.trolyai.vietassistant.service

import android.Manifest
import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import vn.trolyai.vietassistant.MainActivity
import vn.trolyai.vietassistant.R
import vn.trolyai.vietassistant.audio.AssistantTtsEngine
import java.util.Calendar

class AssistantForegroundService : Service(), SensorEventListener {

    companion object {
        const val ACTION_START = "vn.trolyai.vietassistant.action.START"
        const val ACTION_STOP = "vn.trolyai.vietassistant.action.STOP"
        const val ACTION_PAUSE_LISTENING = "vn.trolyai.vietassistant.action.PAUSE_LISTENING"
        const val ACTION_RESUME_LISTENING = "vn.trolyai.vietassistant.action.RESUME_LISTENING"
        const val ACTION_REFRESH_STATE = "vn.trolyai.vietassistant.action.REFRESH_STATE"

        const val EXTRA_WAKE_COMMAND = "extra_wake_command"
        private const val CHANNEL_ID = "troly_ai_channel"
        private const val NOTIFICATION_ID = 101

        var onWakeWordDetected: ((commandText: String) -> Unit)? = null
        var onProximityStateChanged: ((isFaceDown: Boolean) -> Unit)? = null
    }

    private val mainHandler = Handler(Looper.getMainLooper())
    private lateinit var sensorManager: SensorManager
    private var proximitySensor: Sensor? = null
    private var wakeLock: PowerManager.WakeLock? = null

    private var speechRecognizer: SpeechRecognizer? = null
    private var isListeningActive = false
    private var isManuallyPaused = false
    private var isPocketOrFaceDown = false

    private val deepSleepMonitor = object : Runnable {
        override fun run() {
            evaluateListeningState()
            mainHandler.postDelayed(this, 30_000L)
        }
    }

    private val restartRecognizerRunnable = Runnable {
        startHotwordRecognizerInternal()
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        startForeground(NOTIFICATION_ID, buildPersistentNotification())

        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "TroLyAI::WakeWordLock").apply {
            setReferenceCounted(false)
            acquire(10 * 60 * 1000L)
        }

        sensorManager = getSystemService(Context.SENSOR_SERVICE) as SensorManager
        proximitySensor = sensorManager.getDefaultSensor(Sensor.TYPE_PROXIMITY)
        proximitySensor?.let {
            sensorManager.registerListener(this, it, SensorManager.SENSOR_DELAY_NORMAL)
        }

        mainHandler.post(deepSleepMonitor)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                pauseHotwordDetector()
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
                return START_NOT_STICKY
            }
            ACTION_PAUSE_LISTENING -> {
                isManuallyPaused = true
                pauseHotwordDetector()
            }
            ACTION_RESUME_LISTENING -> {
                isManuallyPaused = false
                evaluateListeningState()
            }
            ACTION_REFRESH_STATE, ACTION_START, null -> {
                isManuallyPaused = false
                evaluateListeningState()
            }
        }
        return START_STICKY
    }

    private fun isInDeepSleepWindow(): Boolean {
        val prefs = getSharedPreferences("assistant_prefs", MODE_PRIVATE)
        if (!prefs.getBoolean("deep_sleep_enabled", false)) return false
        val start = prefs.getInt("deep_sleep_start_hour", 23)
        val end = prefs.getInt("deep_sleep_end_hour", 6)
        if (start == end) return false
        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        return if (start < end) hour in start until end else (hour >= start || hour < end)
    }

    private fun shouldKeepListening(): Boolean {
        val prefs = getSharedPreferences("assistant_prefs", MODE_PRIVATE)
        val assistantEnabled = prefs.getBoolean("assistant_enabled", true)
        val wakeEnabled = prefs.getBoolean("wake_word_enabled", true)
        val faceDownSaver = prefs.getBoolean("battery_saver_facedown", true)

        if (!assistantEnabled || !wakeEnabled || isManuallyPaused) return false
        if (isInDeepSleepWindow()) return false
        if (faceDownSaver && isPocketOrFaceDown) return false
        return ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
    }

    private fun evaluateListeningState() {
        if (shouldKeepListening()) resumeHotwordDetector() else pauseHotwordDetector()
    }

    override fun onSensorChanged(event: SensorEvent) {
        if (event.sensor.type == Sensor.TYPE_PROXIMITY) {
            val nextFaceDown = event.values[0] < event.sensor.maximumRange
            if (nextFaceDown != isPocketOrFaceDown) {
                isPocketOrFaceDown = nextFaceDown
                onProximityStateChanged?.invoke(isPocketOrFaceDown)
            }
            evaluateListeningState()
        }
    }

    private fun pauseHotwordDetector() {
        mainHandler.removeCallbacks(restartRecognizerRunnable)
        isListeningActive = false
        mainHandler.post {
            try {
                speechRecognizer?.cancel()
                speechRecognizer?.destroy()
            } catch (_: Exception) {} finally {
                speechRecognizer = null
            }
        }
    }

    private fun resumeHotwordDetector() {
        if (isListeningActive || !SpeechRecognizer.isRecognitionAvailable(this)) return
        isListeningActive = true
        mainHandler.removeCallbacks(restartRecognizerRunnable)
        mainHandler.post(restartRecognizerRunnable)
    }

    private fun startHotwordRecognizerInternal() {
        if (!shouldKeepListening()) {
            pauseHotwordDetector()
            return
        }
        try {
            speechRecognizer?.destroy()
            val recognizer = SpeechRecognizer.createSpeechRecognizer(applicationContext)
            speechRecognizer = recognizer
            recognizer.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {}
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}
                override fun onError(error: Int) {
                    if (shouldKeepListening()) {
                        val delay = if (error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY) 1200L else 550L
                        mainHandler.postDelayed(restartRecognizerRunnable, delay)
                    } else isListeningActive = false
                }
                override fun onResults(results: Bundle?) {
                    val text = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()?.trim().orEmpty()
                    if (text.isNotEmpty()) handleRecognizedPhrase(text)
                    if (shouldKeepListening()) mainHandler.postDelayed(restartRecognizerRunnable, 350L)
                    else isListeningActive = false
                }
                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, "vi-VN")
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            }
            recognizer.startListening(intent)
        } catch (_: Exception) {
            isListeningActive = false
        }
    }

    private fun handleRecognizedPhrase(rawText: String) {
        val prefs = getSharedPreferences("assistant_prefs", MODE_PRIVATE)
        val assistantName = prefs.getString("assistant_name", "trợ lý") ?: "trợ lý"
        val customWake = prefs.getString("wake_phrase", "Hey $assistantName") ?: "Hey trợ lý"
        val escapedName = Regex.escape(assistantName.trim().ifEmpty { "trợ lý" })
        val escapedCustom = Regex.escape(customWake.trim().ifEmpty { "Hey trợ lý" })

        val wakeRegex = Regex(
            "^(?:$escapedCustom|hey\\s+$escapedName|này\\s+$escapedName|hey\\s+trợ\\s+lý|này\\s+trợ\\s+lý|trợ\\s+lý\\s+ơi)[,:\\s]*(.*)$",
            RegexOption.IGNORE_CASE
        )
        val match = wakeRegex.find(rawText.trim()) ?: return
        val trailingCommand = match.groupValues[1].trim()

        val km = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
        if (km.isKeyguardLocked && prefs.getBoolean("lock_screen_activation", true)) {
            wakeUpOverLockScreen(trailingCommand)
        } else if (trailingCommand.isNotEmpty()) {
            onWakeWordDetected?.invoke(trailingCommand)
        } else {
            AssistantTtsEngine.getInstance(applicationContext).speakWithPreferences("Dạ, $assistantName đang nghe đây ạ.")
            onWakeWordDetected?.invoke("")
        }
    }

    private fun wakeUpOverLockScreen(commandText: String) {
        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        @Suppress("DEPRECATION")
        val screenLock = pm.newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP, "TroLyAI::ScreenWake")
        screenLock.acquire(5_000L)
        startActivity(Intent(this, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            putExtra(EXTRA_WAKE_COMMAND, commandText)
        })
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        mainHandler.removeCallbacksAndMessages(null)
        pauseHotwordDetector()
        try { sensorManager.unregisterListener(this) } catch (_: Exception) {}
        wakeLock?.let { if (it.isHeld) it.release() }
        super.onDestroy()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(CHANNEL_ID, "Dịch vụ nền Trợ Lý AI", NotificationManager.IMPORTANCE_MIN)
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }

    private fun buildPersistentNotification(): Notification {
        val openAppIntent = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle(getString(R.string.app_name))
            .setContentText("Đang lắng nghe từ đánh thức")
            .setSmallIcon(R.drawable.ic_mic_3d_glass)
            .setContentIntent(openAppIntent)
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .setSilent(true)
            .build()
    }
}`,
  },
  {
    path: "android/app/src/main/kotlin/vn/trolyai/vietassistant/service/SmartNotificationListenerService.kt",
    language: "kotlin",
    description: "Kotlin NotificationListenerService: lọc App, bảng 24h, Ngủ sâu, chuẩn hóa bằng VietnameseTtsFilter.kt, nối callback gọi AssistantTtsEngine đọc thành tiếng & trả lời qua RemoteInput.",
    code: `package vn.trolyai.vietassistant.service

import android.app.Notification
import android.app.RemoteInput
import android.content.Intent
import android.os.Bundle
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import vn.trolyai.vietassistant.audio.AssistantTtsEngine
import vn.trolyai.vietassistant.util.SmartFilterOptions
import vn.trolyai.vietassistant.util.VietnameseTtsFilter
import java.util.Calendar
import java.util.concurrent.ConcurrentHashMap

class SmartNotificationListenerService : NotificationListenerService() {

    companion object {
        val pendingReplyActions = ConcurrentHashMap<String, Notification.Action>()
        @Volatile var lastReplyPackage: String? = null
        @Volatile var lastSenderName: String? = null
        var onNotificationSpeakRequest: ((pkg: String, appName: String, sender: String, rawContent: String, spokenPrompt: String) -> Unit)? = null
        @Volatile private var activeInstance: SmartNotificationListenerService? = null

        fun sendReplyForPackage(packageNameOrId: String, replyMessage: String): Boolean {
            val instance = activeInstance ?: return false
            if (pendingReplyActions.containsKey(packageNameOrId)) {
                return instance.sendVoiceReply(packageNameOrId, replyMessage)
            }
            val matchedPkg = pendingReplyActions.keys.firstOrNull {
                it.contains(packageNameOrId, ignoreCase = true)
            } ?: lastReplyPackage ?: return false
            return instance.sendVoiceReply(matchedPkg, replyMessage)
        }
    }

    override fun onListenerConnected() {
        super.onListenerConnected()
        activeInstance = this
    }

    override fun onListenerDisconnected() {
        if (activeInstance === this) activeInstance = null
        super.onListenerDisconnected()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (sbn.packageName == packageName) return
        val flags = sbn.notification.flags
        if ((flags and Notification.FLAG_GROUP_SUMMARY) != 0) return
        if ((flags and Notification.FLAG_ONGOING_EVENT) != 0) return

        val prefs = getSharedPreferences("assistant_prefs", MODE_PRIVATE)
        if (!prefs.getBoolean("assistant_enabled", true)) return
        val currentHour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)

        if (prefs.getBoolean("deep_sleep_enabled", false)) {
            val start = prefs.getInt("deep_sleep_start_hour", 23)
            val end = prefs.getInt("deep_sleep_end_hour", 6)
            val inDeepSleep = if (start < end) currentHour in start until end else (currentHour >= start || currentHour < end)
            if (inDeepSleep) return
        }

        if (!prefs.getBoolean("notif_reader_enabled", true)) return
        val allowedApps = prefs.getStringSet("allowed_apps", null)
        if (allowedApps != null && !allowedApps.contains(sbn.packageName)) return
        if (!prefs.getBoolean("hour_enabled_$currentHour", currentHour in 7..21)) return

        val extras = sbn.notification.extras ?: return
        val sender = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim() ?: return
        val content = (extras.getCharSequence(Notification.EXTRA_BIG_TEXT)
            ?: extras.getCharSequence(Notification.EXTRA_TEXT))?.toString()?.trim() ?: ""
        if (content.isBlank()) return

        sbn.notification.actions?.firstOrNull { !it.remoteInputs.isNullOrEmpty() }?.let { action ->
            pendingReplyActions[sbn.packageName] = action
            lastReplyPackage = sbn.packageName
            lastSenderName = sender
        }

        val appLabel = try {
            packageManager.getApplicationLabel(packageManager.getApplicationInfo(sbn.packageName, 0)).toString()
        } catch (_: Exception) { sbn.packageName }

        val senderOnly = prefs.getBoolean("sender_only_privacy", false)
        val askToReply = prefs.getBoolean("ask_to_reply", true)
        val normalized = VietnameseTtsFilter.normalize(content, SmartFilterOptions(), sender)
        val baseSpeech = when {
            senderOnly -> "Bạn có tin nhắn mới từ $appLabel của $sender"
            normalized.isLongMessage -> normalized.spokenText
            else -> "Thông báo từ $appLabel của $sender: \${normalized.spokenText}"
        }
        val finalPrompt = if (askToReply && !normalized.isLongMessage && pendingReplyActions.containsKey(sbn.packageName)) {
            "$baseSpeech. Bạn có muốn trả lời không?"
        } else baseSpeech

        AssistantTtsEngine.getInstance(applicationContext).speakWithPreferences(finalPrompt)
        onNotificationSpeakRequest?.invoke(sbn.packageName, appLabel, sender, content, finalPrompt)
    }

    fun sendVoiceReply(packageName: String, replyMessage: String): Boolean {
        val action = pendingReplyActions[packageName] ?: return false
        val remoteInputs = action.remoteInputs ?: return false
        val intent = Intent()
        val bundle = Bundle()
        for (input in remoteInputs) {
            bundle.putCharSequence(input.resultKey, replyMessage)
        }
        RemoteInput.addResultsToIntent(remoteInputs, intent, bundle)
        return try {
            action.actionIntent.send(this, 0, intent)
            pendingReplyActions.remove(packageName)
            true
        } catch (_: Exception) { false }
    }
}`,
  },
  {
    path: "android/app/src/main/kotlin/vn/trolyai/vietassistant/service/AssistantQuickTileService.kt",
    language: "kotlin",
    description: "Android TileService chính thức cho Quick Settings: icon @drawable/ic_mic_3d_glass, bấm BẬT/TẮT đồng bộ với AssistantForegroundService, TTS và MainActivity.",
    code: `package vn.trolyai.vietassistant.service

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import androidx.annotation.RequiresApi
import vn.trolyai.vietassistant.R
import vn.trolyai.vietassistant.audio.AssistantTtsEngine

@RequiresApi(Build.VERSION_CODES.N)
class AssistantQuickTileService : TileService() {

    companion object {
        const val ACTION_ASSISTANT_STATE_CHANGED = "vn.trolyai.vietassistant.ASSISTANT_STATE_CHANGED"
        const val EXTRA_ENABLED = "enabled"

        fun syncTileFromApp(context: Context) {
            requestListeningState(context, ComponentName(context, AssistantQuickTileService::class.java))
        }
    }

    override fun onStartListening() {
        super.onStartListening()
        updateTileAppearance()
    }

    override fun onClick() {
        super.onClick()
        val prefs = getSharedPreferences("assistant_prefs", MODE_PRIVATE)
        val nextEnabled = !prefs.getBoolean("assistant_enabled", true)
        prefs.edit().putBoolean("assistant_enabled", nextEnabled).apply()

        val fgIntent = Intent(this, AssistantForegroundService::class.java).apply {
            action = if (nextEnabled) AssistantForegroundService.ACTION_START else AssistantForegroundService.ACTION_STOP
        }
        val bubbleIntent = Intent(this, FloatingBubbleService::class.java)

        if (nextEnabled) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(fgIntent) else startService(fgIntent)
            if (prefs.getBoolean("floating_widget_enabled", false)) startService(bubbleIntent)
        } else {
            stopService(fgIntent)
            stopService(bubbleIntent)
            AssistantTtsEngine.getInstance(applicationContext).stop()
        }

        sendBroadcast(Intent(ACTION_ASSISTANT_STATE_CHANGED).apply {
            setPackage(packageName)
            putExtra(EXTRA_ENABLED, nextEnabled)
        })
        updateTileAppearance()
    }

    private fun updateTileAppearance() {
        val tile = qsTile ?: return
        val prefs = getSharedPreferences("assistant_prefs", MODE_PRIVATE)
        val isEnabled = prefs.getBoolean("assistant_enabled", true)

        tile.label = getString(R.string.quick_tile_label)
        tile.icon = Icon.createWithResource(this, R.drawable.ic_mic_3d_glass)
        tile.state = if (isEnabled) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val name = prefs.getString("assistant_name", "Trợ lý AI") ?: "Trợ lý AI"
            tile.subtitle = if (isEnabled) "Đang BẬT · $name" else "Đã TẮT"
        }
        tile.updateTile()
    }
}`,
  },
  {
    path: "android/app/src/main/kotlin/vn/trolyai/vietassistant/util/VietnameseTtsFilter.kt",
    language: "kotlin",
    description: "Bộ lọc chuẩn hóa văn bản tiếng Việt trên Android Kotlin (thay thế file Dart): chuẩn hóa dấu câu, tiền VNĐ, SĐT, link URL, emoji, mã OTP và tóm tắt tin nhắn dài.",
    code: `package vn.trolyai.vietassistant.util

import java.util.Locale

data class NormalizedSpeechResult(
    val spokenText: String,
    val fullSpokenText: String,
    val isLongMessage: Boolean
)

data class SmartFilterOptions(
    val punctuationPauses: Boolean = true,
    val formatCurrency: Boolean = true,
    val spellPhoneNumbers: Boolean = true,
    val replaceLinks: Boolean = true,
    val translateEmojis: Boolean = true,
    val spellOtpCodes: Boolean = true,
    val summarizeLongMessages: Boolean = true
)

object VietnameseTtsFilter {
    private val digitWords = mapOf(
        '0' to "không", '1' to "một", '2' to "hai", '3' to "ba", '4' to "bốn",
        '5' to "năm", '6' to "sáu", '7' to "bảy", '8' to "tám", '9' to "chín"
    )
    private val emojiWords = linkedMapOf(
        "😂" to " cười ", "❤️" to " thả tim ", "😡" to " tức giận ",
        "😭" to " khóc ", "👍" to " thích ", "🙏" to " cảm ơn "
    )

    fun normalize(
        rawText: String,
        options: SmartFilterOptions = SmartFilterOptions(),
        sender: String = "người gửi"
    ): NormalizedSpeechResult {
        var text = rawText.trim()
        if (text.isEmpty()) return NormalizedSpeechResult("", "", false)

        text = Regex("bạn nhận được", RegexOption.IGNORE_CASE).replace(text, "Bạn vừa nhận được")
        if (options.replaceLinks) {
            text = Regex("https?://\\S+|www\\.\\S+", RegexOption.IGNORE_CASE).replace(text, ", có kèm đường link, ")
        }
        if (options.translateEmojis) {
            for ((emoji, word) in emojiWords) text = text.replace(emoji, word)
        }
        if (options.spellOtpCodes) {
            text = Regex("(?:mã\\s*otp|otp)\\s*(?:là|:)?\\s*(\\d{4,8})", RegexOption.IGNORE_CASE).replace(text) { m ->
                "mã OTP là \${m.groupValues[1].map { digitWords[it] ?: it.toString() }.joinToString(", ")}"
            }
        }
        if (options.spellPhoneNumbers) {
            text = Regex("(?:\\+84|0)(?:[\\s.-]?\\d){8,10}").replace(text) { m ->
                var digits = m.value.replace(Regex("\\\\D"), "")
                if (digits.startsWith("84") && digits.length >= 10) digits = "0" + digits.substring(2)
                digits.map { digitWords[it] ?: it.toString() }.joinToString(", ")
            }
        }
        if (options.formatCurrency) {
            text = Regex("(\\d{1,3}(?:[.,]\\d{3})+|\\d+)\\s*(đồng|vnđ|vnd|đ)", RegexOption.IGNORE_CASE).replace(text) { m ->
                val amount = m.groupValues[1].replace(Regex("[.,]"), "").toLongOrNull() ?: return@replace m.value
                formatVietnameseNumber(amount)
            }
        }

        val fullSpoken = text.replace(Regex("\\s+"), " ").trim()
        val isLongMessage = rawText.trim().length > 120
        val spoken = if (options.summarizeLongMessages && isLongMessage) {
            "Tin nhắn dài từ \${sender.lowercase(Locale.getDefault())}, bạn có muốn nghe hết không?"
        } else fullSpoken

        return NormalizedSpeechResult(spoken, fullSpoken, isLongMessage)
    }

    private fun formatVietnameseNumber(value: Long): String {
        if (value == 0L) return "không đồng"
        val parts = mutableListOf<String>()
        var rem = value
        if (rem >= 1_000_000_000L) { parts.add("\${rem / 1_000_000_000L} tỷ"); rem %= 1_000_000_000L }
        if (rem >= 1_000_000L) { parts.add("\${rem / 1_000_000L} triệu"); rem %= 1_000_000L }
        if (rem >= 1_000L) { parts.add("\${rem / 1_000L} nghìn"); rem %= 1_000L }
        if (rem > 0L) parts.add(rem.toString())
        return "\${parts.joinToString(" ")} đồng"
    }
}`,
  },
  {
    path: "android/app/src/main/kotlin/vn/trolyai/vietassistant/audio/AudioDuckingManager.kt",
    language: "kotlin",
    description: "Quản lý âm lượng trợ lý độc lập với STREAM_MUSIC và tự động giảm âm lượng nhạc nền (Audio Focus Ducking) khi trợ lý nói.",
    code: `package vn.trolyai.vietassistant.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build

class AudioDuckingManager(context: Context) {
    private val audioManager = context.applicationContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private var focusRequest: AudioFocusRequest? = null

    @Volatile var assistantVolumeGain: Float = 0.70f
    @Volatile var autoDuckEnabled: Boolean = true

    fun updateAssistantVolumePercent(percent: Int) {
        assistantVolumeGain = (percent.coerceIn(0, 100)) / 100f
    }

    fun updateMediaVolumePercent(percent: Int) {
        val maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
        val target = ((percent.coerceIn(0, 100) / 100f) * maxVol).toInt().coerceIn(0, maxVol)
        try { audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, target, 0) } catch (_: SecurityException) {}
    }

    fun requestDuckingBeforeSpeak(duck: Boolean = autoDuckEnabled) {
        if (!duck) return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val attrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ASSISTANT)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build()
            val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                .setAudioAttributes(attrs)
                .build()
            focusRequest = req
            audioManager.requestAudioFocus(req)
        } else {
            @Suppress("DEPRECATION")
            audioManager.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
        }
    }

    fun releaseDuckingAfterSpeak() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            focusRequest?.let { audioManager.abandonAudioFocusRequest(it); focusRequest = null }
        } else {
            @Suppress("DEPRECATION")
            audioManager.abandonAudioFocus(null)
        }
    }
}`,
  },
  {
    path: "android/app/src/main/kotlin/vn/trolyai/vietassistant/audio/AssistantTtsEngine.kt",
    language: "kotlin",
    description: "Engine TextToSpeech tiếng Việt chạy nền dùng chung cho Thông báo, Thời tiết, Wake Word & WebView JS Bridge.",
    code: `package vn.trolyai.vietassistant.audio

import android.content.Context
import android.media.AudioAttributes
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale
import java.util.UUID
import java.util.concurrent.ConcurrentLinkedQueue

class AssistantTtsEngine private constructor(context: Context) : TextToSpeech.OnInitListener {
    private val appContext = context.applicationContext
    val duckingManager = AudioDuckingManager(appContext)
    private var tts: TextToSpeech? = null
    @Volatile private var isReady = false

    private data class QueuedSpeech(val text: String, val rate: Float, val pitch: Float, val volume: Float, val onDone: (() -> Unit)?)
    private val pendingQueue = ConcurrentLinkedQueue<QueuedSpeech>()
    private val completionCallbacks = mutableMapOf<String, () -> Unit>()

    companion object {
        @Volatile private var instance: AssistantTtsEngine? = null
        fun getInstance(context: Context): AssistantTtsEngine =
            instance ?: synchronized(this) { instance ?: AssistantTtsEngine(context).also { instance = it } }
    }

    init { tts = TextToSpeech(appContext, this) }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            val res = tts?.setLanguage(Locale("vi", "VN"))
            if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                tts?.language = Locale.getDefault()
            }
            tts?.setAudioAttributes(
                AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()
            )
            tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {}
                override fun onDone(utteranceId: String?) {
                    duckingManager.releaseDuckingAfterSpeak()
                    utteranceId?.let { completionCallbacks.remove(it)?.invoke() }
                }
                @Deprecated("Deprecated in Java")
                override fun onError(utteranceId: String?) {
                    duckingManager.releaseDuckingAfterSpeak()
                    utteranceId?.let { completionCallbacks.remove(it)?.invoke() }
                }
            })
            isReady = true
            while (true) {
                val next = pendingQueue.poll() ?: break
                speakInternal(next.text, next.rate, next.pitch, next.volume, next.onDone)
            }
        }
    }

    fun speakWithPreferences(text: String, onDone: (() -> Unit)? = null) {
        val prefs = appContext.getSharedPreferences("assistant_prefs", Context.MODE_PRIVATE)
        if (!prefs.getBoolean("assistant_enabled", true)) return
        duckingManager.updateAssistantVolumePercent(prefs.getInt("assistant_volume", 70))
        duckingManager.autoDuckEnabled = prefs.getBoolean("auto_duck_music", true)
        val rate = when (prefs.getString("speech_rate", "normal")) { "slow" -> 0.85f; "fast" -> 1.2f; else -> 1.0f }
        val pitch = if (prefs.getString("voice_gender", "female") == "male") 0.88f else 1.08f
        speak(text, rate, pitch, duckingManager.assistantVolumeGain, onDone)
    }

    fun speak(text: String, rate: Float = 1.0f, pitch: Float = 1.05f, volume: Float = duckingManager.assistantVolumeGain, onDone: (() -> Unit)? = null) {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) { onDone?.invoke(); return }
        if (!isReady) { pendingQueue.add(QueuedSpeech(trimmed, rate, pitch, volume, onDone)); return }
        speakInternal(trimmed, rate, pitch, volume, onDone)
    }

    private fun speakInternal(text: String, rate: Float, pitch: Float, volume: Float, onDone: (() -> Unit)?) {
        val engine = tts ?: return
        val id = UUID.randomUUID().toString()
        if (onDone != null) completionCallbacks[id] = onDone
        duckingManager.requestDuckingBeforeSpeak()
        engine.setSpeechRate(rate.coerceIn(0.5f, 2.0f))
        engine.setPitch(pitch.coerceIn(0.5f, 1.8f))
        val params = Bundle().apply {
            putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, volume.coerceIn(0f, 1f))
            putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, id)
        }
        engine.speak(text, TextToSpeech.QUEUE_FLUSH, params, id)
    }

    fun stop() {
        pendingQueue.clear()
        completionCallbacks.clear()
        tts?.stop()
        duckingManager.releaseDuckingAfterSpeak()
    }
}`,
  },
  {
    path: "android/app/src/main/kotlin/vn/trolyai/vietassistant/worker/WeatherAlertWorker.kt",
    language: "kotlin",
    description: "WorkManager Worker dự báo thời tiết trước 1 tiếng: dùng LocationManager + OpenWeather / Open-Meteo fallback, kiểm tra Ngủ sâu + Bảng 24h và gọi AssistantTtsEngine phát cảnh báo.",
    code: `package vn.trolyai.vietassistant.worker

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

class WeatherAlertWorker(appContext: Context, params: WorkerParameters) : CoroutineWorker(appContext, params) {

    companion object {
        private const val WORK_NAME = "TroLyAI_WeatherAlertWorker"
        var onSpeakWeatherAlert: ((spokenText: String) -> Unit)? = null

        fun schedulePeriodic(context: Context) {
            val req = PeriodicWorkRequestBuilder<WeatherAlertWorker>(1, TimeUnit.HOURS).build()
            WorkManager.getInstance(context.applicationContext)
                .enqueueUniquePeriodicWork(WORK_NAME, ExistingPeriodicWorkPolicy.KEEP, req)
        }
    }

    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val prefs = applicationContext.getSharedPreferences("assistant_prefs", Context.MODE_PRIVATE)
        if (!prefs.getBoolean("assistant_enabled", true)) return@withContext Result.success()
        if (!prefs.getBoolean("weather_alert_enabled", true)) return@withContext Result.success()

        val currentHour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        if (prefs.getBoolean("deep_sleep_enabled", false)) {
            val start = prefs.getInt("deep_sleep_start_hour", 23)
            val end = prefs.getInt("deep_sleep_end_hour", 6)
            val inDeepSleep = if (start < end) currentHour in start until end else (currentHour >= start || currentHour < end)
            if (inDeepSleep) return@withContext Result.success()
        }
        if (!prefs.getBoolean("hour_enabled_$currentHour", currentHour in 7..21)) return@withContext Result.success()

        val alertKey = "\${Calendar.getInstance().get(Calendar.DAY_OF_YEAR)}-$currentHour"
        if (prefs.getString("last_weather_alert_key", "") == alertKey) return@withContext Result.success()

        val (lat, lon) = resolveBestCoordinates()
        val nextHour = (currentHour + 1) % 24
        val alertMode = prefs.getString("weather_alert_mode", "all_changes") ?: "all_changes"
        val apiKey = prefs.getString("openweather_api_key", "") ?: ""

        val spokenWarning = try {
            if (apiKey.isNotBlank()) evaluateOpenWeather(lat, lon, apiKey, nextHour, alertMode)
            else evaluateOpenMeteo(lat, lon, nextHour, alertMode)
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
        val def = 10.8231 to 106.6297
        val hasPerm = ContextCompat.checkSelfPermission(applicationContext, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(applicationContext, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
        if (!hasPerm) return def
        return try {
            val lm = applicationContext.getSystemService(Context.LOCATION_SERVICE) as LocationManager
            var best: Location? = null
            for (p in listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)) {
                @Suppress("MissingPermission")
                val loc = lm.getLastKnownLocation(p) ?: continue
                if (best == null || loc.time > best.time) best = loc
            }
            if (best != null) best.latitude to best.longitude else def
        } catch (_: Exception) { def }
    }

    private fun httpGetText(urlString: String): String {
        val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
            connectTimeout = 8_000
            readTimeout = 8_000
        }
        return conn.inputStream.bufferedReader().use { it.readText() }
    }

    private fun evaluateOpenWeather(lat: Double, lon: Double, apiKey: String, nextHour: Int, alertMode: String): String? {
        val json = JSONObject(httpGetText("https://api.openweathermap.org/data/2.5/forecast?lat=$lat&lon=$lon&units=metric&lang=vi&appid=$apiKey"))
        val city = json.optJSONObject("city")?.optString("name").orEmpty().ifBlank { "khu vực của bạn" }
        val list = json.optJSONArray("list") ?: return null
        if (list.length() == 0) return null
        val slot = list.getJSONObject(0)
        val temp = slot.getJSONObject("main").getDouble("temp").roundToInt()
        val pop = (slot.optDouble("pop", 0.0) * 100).roundToInt()
        val id = slot.getJSONArray("weather").getJSONObject(0).getInt("id")
        return formatWarning(city, nextHour, temp, pop, id in 200..299, id in 300..699 || pop >= 50, alertMode)
    }

    private fun evaluateOpenMeteo(lat: Double, lon: Double, nextHour: Int, alertMode: String): String? {
        val json = JSONObject(httpGetText("https://api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon&hourly=temperature_2m,precipitation_probability,weather_code&forecast_days=1&timezone=auto"))
        val hourly = json.optJSONObject("hourly") ?: return null
        val temps = hourly.optJSONArray("temperature_2m") ?: return null
        val pops = hourly.optJSONArray("precipitation_probability") ?: return null
        val codes = hourly.optJSONArray("weather_code") ?: return null
        val idx = nextHour.coerceIn(0, temps.length() - 1)
        val temp = temps.optDouble(idx, 29.0).roundToInt()
        val pop = pops.optInt(idx, 10)
        val code = codes.optInt(idx, 2)
        return formatWarning("khu vực của bạn", nextHour, temp, pop, code >= 95, (code in 51..67) || (code in 80..82) || pop >= 55, alertMode)
    }

    private fun formatWarning(city: String, nextHour: Int, temp: Int, pop: Int, isStorm: Boolean, isRain: Boolean, alertMode: String): String? = when {
        isStorm -> "Trong 1 tiếng nữa, lúc $nextHour giờ ở $city sẽ có mưa giông, khả năng mưa $pop phần trăm, bạn nhớ mang theo áo mưa và chú ý an toàn nhé."
        isRain -> "Trong 1 tiếng nữa, lúc $nextHour giờ ở $city sẽ có mưa, khả năng mưa $pop phần trăm, bạn nhớ mang theo áo mưa nhé."
        alertMode == "all_changes" && temp >= 35 -> "Trong 1 tiếng nữa, lúc $nextHour giờ ở $city trời sẽ nắng gắt $temp độ, bạn nhớ che nắng và uống đủ nước nhé."
        alertMode == "all_changes" && temp <= 18 -> "Trong 1 tiếng nữa, lúc $nextHour giờ ở $city trời sẽ chuyển lạnh $temp độ, bạn nhớ mặc thêm áo ấm nhé."
        else -> null
    }
}`,
  },
  {
    path: ".github/workflows/build-apk.yml",
    language: "yaml",
    description: "GitHub Actions workflow tự động build web bundle (dist/), đồng bộ Capacitor Android và xuất file APK với version_code / version_name.",
    code: `name: Build Android APK

on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]
  workflow_dispatch:
    inputs:
      vite_api_base_url:
        description: "Optional backend API origin (e.g. https://your-backend.run.app)"
        required: false
        default: ""
      version_code:
        description: "Android versionCode (tăng dần mỗi lần cập nhật đè APK)"
        required: false
        default: "5"
      version_name:
        description: "Android versionName"
        required: false
        default: "1.0.4"

jobs:
  build-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install Node dependencies & Capacitor Android runtime
        run: |
          npm install
          npm install --no-save @capacitor/core@^6.1.2 @capacitor/cli@^6.1.2 @capacitor/android@^6.1.2

      - name: Build web bundle (dist/)
        env:
          VITE_API_BASE_URL: \${{ inputs.vite_api_base_url || vars.VITE_API_BASE_URL || '' }}
          ANDROID_VERSION_CODE: \${{ inputs.version_code || github.run_number || '5' }}
          ANDROID_VERSION_NAME: \${{ inputs.version_name || '1.0.4' }}
        run: npm run build

      - name: Sync web assets with Capacitor Android project
        run: npx cap sync android

      - name: Setup Java 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Setup Android SDK
        uses: android-actions/setup-android@v3

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'

      - name: Build Debug APK
        working-directory: android
        run: gradle assembleDebug --no-daemon --stacktrace

      - name: Upload Debug APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: TroLyAIViet-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error`,
  },
];
