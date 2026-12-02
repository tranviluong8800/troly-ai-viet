package vn.trolyai.vietassistant

import android.Manifest
import android.annotation.SuppressLint
import android.app.Dialog
import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.graphics.Color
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
import android.util.TypedValue
import android.view.Gravity
import android.view.ViewGroup
import android.view.WindowManager
import android.view.inputmethod.EditorInfo
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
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

        // Cấu hình WebView cho phép audio autoplay, micro WebRTC & cầu nối JavascriptInterface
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
        } catch (_: Exception) {
            // ignore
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
        } catch (_: Exception) {
            // ignore
        }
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
            val payload = JSONObject().put("text", cmd).toString()
            emitEventToWeb("wake_command", payload)
        }
        AssistantForegroundService.onProximityStateChanged = { faceDown ->
            val payload = JSONObject().put("faceDown", faceDown).toString()
            emitEventToWeb("proximity_changed", payload)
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
            val payload = JSONObject().put("text", spokenText).toString()
            emitEventToWeb("weather_alert", payload)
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

    private fun sanitizeHttpUrl(rawUrl: String?): String? {
        val trimmed = rawUrl?.trim().orEmpty()
        if (trimmed.isEmpty()) return null
        val candidate = if (trimmed.startsWith("http://", ignoreCase = true) ||
            trimmed.startsWith("https://", ignoreCase = true)
        ) {
            trimmed
        } else if (!trimmed.contains("://") && trimmed.contains(".") && !trimmed.contains(" ")) {
            "https://$trimmed"
        } else {
            return null
        }

        return try {
            val uri = Uri.parse(candidate)
            val scheme = uri.scheme?.lowercase()
            if ((scheme == "http" || scheme == "https") && !uri.host.isNullOrBlank()) {
                uri.toString()
            } else {
                null
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun launchExternalHttpUrl(safeUrl: String): Boolean {
        return try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(safeUrl)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)
            true
        } catch (_: Exception) {
            false
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun showNativeInAppBrowserDialog(initialUrl: String) {
        mainHandler.post {
            val dialog = Dialog(this, android.R.style.Theme_DeviceDefault_NoActionBar_Fullscreen)
            val rootLayout = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setBackgroundColor(Color.parseColor("#140A35"))
                layoutParams = ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
                )
            }

            val topBar = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setBackgroundColor(Color.parseColor("#1B0E45"))
                val pad = TypedValue.applyDimension(
                    TypedValue.COMPLEX_UNIT_DIP,
                    8f,
                    resources.displayMetrics
                ).toInt()
                setPadding(pad, pad, pad, pad)
            }

            val webView = WebView(this)
            val urlInput = EditText(this).apply {
                setText(initialUrl)
                setTextColor(Color.WHITE)
                setHintTextColor(Color.parseColor("#94A3B8"))
                setBackgroundColor(Color.parseColor("#0B061E"))
                setSingleLine(true)
                textSize = 13f
                imeOptions = EditorInfo.IME_ACTION_GO
                val hPad = TypedValue.applyDimension(
                    TypedValue.COMPLEX_UNIT_DIP,
                    10f,
                    resources.displayMetrics
                ).toInt()
                setPadding(hPad, hPad / 2, hPad, hPad / 2)
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            }

            fun makeNavButton(label: String): Button {
                return Button(this).apply {
                    text = label
                    setTextColor(Color.WHITE)
                    setBackgroundColor(Color.TRANSPARENT)
                    textSize = 14f
                    minWidth = 0
                    minimumWidth = 0
                    val btnPad = TypedValue.applyDimension(
                        TypedValue.COMPLEX_UNIT_DIP,
                        10f,
                        resources.displayMetrics
                    ).toInt()
                    setPadding(btnPad, 0, btnPad, 0)
                }
            }

            val backBtn = makeNavButton("←").apply {
                setOnClickListener {
                    if (webView.canGoBack()) {
                        webView.goBack()
                    }
                }
            }
            val reloadBtn = makeNavButton("↻").apply {
                setOnClickListener { webView.reload() }
            }
            val extBtn = makeNavButton("↗").apply {
                setOnClickListener {
                    val target = sanitizeHttpUrl(webView.url ?: urlInput.text.toString())
                    if (target != null) {
                        launchExternalHttpUrl(target)
                    }
                }
            }
            val closeBtn = makeNavButton("✕").apply {
                setOnClickListener { dialog.dismiss() }
            }

            urlInput.setOnEditorActionListener { _, actionId, _ ->
                if (actionId == EditorInfo.IME_ACTION_GO || actionId == EditorInfo.IME_ACTION_DONE) {
                    val nextUrl = sanitizeHttpUrl(urlInput.text.toString())
                    if (nextUrl != null) {
                        webView.loadUrl(nextUrl)
                    }
                    true
                } else {
                    false
                }
            }

            topBar.addView(backBtn)
            topBar.addView(reloadBtn)
            topBar.addView(urlInput)
            topBar.addView(extBtn)
            topBar.addView(closeBtn)

            webView.layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
            webView.settings.javaScriptEnabled = true
            webView.settings.domStorageEnabled = true
            webView.settings.allowFileAccess = false
            webView.settings.allowContentAccess = false
            webView.settings.setSupportMultipleWindows(false)
            webView.webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(
                    view: WebView?,
                    request: WebResourceRequest?
                ): Boolean {
                    val reqUri = request?.url ?: return true
                    val scheme = reqUri.scheme?.lowercase()
                    return if (scheme == "http" || scheme == "https") {
                        false
                    } else {
                        true
                    }
                }

                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    if (!url.isNullOrBlank()) {
                        urlInput.setText(url)
                    }
                }
            }

            rootLayout.addView(topBar)
            rootLayout.addView(webView)
            dialog.setContentView(rootLayout)
            dialog.setOnDismissListener {
                val lastUrl = webView.url ?: initialUrl
                try {
                    webView.stopLoading()
                    webView.destroy()
                } catch (_: Exception) {
                    // ignore
                }
                emitEventToWeb(
                    "in_app_browser_closed",
                    JSONObject().put("url", lastUrl).toString()
                )
            }
            dialog.show()
            webView.loadUrl(initialUrl)
        }
    }

    inner class AssistantJsBridge {

        @JavascriptInterface
        fun syncAssistantEnabled(enabled: Boolean) {
            val prefs = getSharedPreferences("assistant_prefs", MODE_PRIVATE)
            prefs.edit().putBoolean("assistant_enabled", enabled).apply()

            val fgIntent = Intent(this@MainActivity, AssistantForegroundService::class.java).apply {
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

                obj.optJSONObject("smartFilter")?.let { sf ->
                    editor.putBoolean("filter_punctuation_pauses", sf.optBoolean("punctuationPauses", true))
                    editor.putBoolean("filter_format_currency", sf.optBoolean("formatCurrency", true))
                    editor.putBoolean("filter_spell_phone_numbers", sf.optBoolean("spellPhoneNumbers", true))
                    editor.putBoolean("filter_replace_links", sf.optBoolean("replaceLinks", true))
                    editor.putBoolean("filter_translate_emojis", sf.optBoolean("translateEmojis", true))
                    editor.putBoolean("filter_spell_otp_codes", sf.optBoolean("spellOtpCodes", true))
                    editor.putBoolean("filter_summarize_long", sf.optBoolean("summarizeLongMessages", true))
                }

                editor.apply()

                // Cập nhật service chạy nền theo trạng thái mới
                if (obj.optBoolean("assistantEnabled", true) && obj.optBoolean("backgroundListening", true)) {
                    val fgIntent = Intent(this@MainActivity, AssistantForegroundService::class.java).apply {
                        action = AssistantForegroundService.ACTION_REFRESH_STATE
                    }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        startForegroundService(fgIntent)
                    } else {
                        startService(fgIntent)
                    }
                }
            } catch (_: Exception) {
                // ignore malformed JSON
            }
        }

        @JavascriptInterface
        fun speak(text: String, rate: Float, pitch: Float, volume: Float) {
            ttsEngine.speak(text, rate, pitch, volume)
        }

        @JavascriptInterface
        fun stopSpeaking() {
            ttsEngine.stop()
        }

        @JavascriptInterface
        fun setVolumes(assistantPercent: Int, mediaPercent: Int, autoDuck: Boolean) {
            ttsEngine.duckingManager.updateAssistantVolumePercent(assistantPercent)
            ttsEngine.duckingManager.updateMediaVolumePercent(mediaPercent)
            ttsEngine.duckingManager.autoDuckEnabled = autoDuck
        }

        @JavascriptInterface
        fun setFlashlight(enabled: Boolean): Boolean {
            return try {
                val cm = getSystemService(Context.CAMERA_SERVICE) as CameraManager
                val cameraId = cm.cameraIdList.firstOrNull { id ->
                    cm.getCameraCharacteristics(id)
                        .get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
                } ?: return false
                cm.setTorchMode(cameraId, enabled)
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun callContact(contactOrNumber: String): Boolean {
            return try {
                val digitsOnly = contactOrNumber.replace(Regex("[^0-9+]"), "")
                if (digitsOnly.length >= 3) {
                    val hasCallPerm = ContextCompat.checkSelfPermission(
                        this@MainActivity,
                        Manifest.permission.CALL_PHONE
                    ) == PackageManager.PERMISSION_GRANTED
                    val action = if (hasCallPerm) Intent.ACTION_CALL else Intent.ACTION_DIAL
                    startActivity(Intent(action, Uri.parse("tel:$digitsOnly")).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    })
                    true
                } else {
                    startActivity(Intent(Intent.ACTION_DIAL).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    })
                    true
                }
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun controlMedia(action: String) {
            val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val keyCode = if (action == "play") {
                android.view.KeyEvent.KEYCODE_MEDIA_PLAY
            } else {
                android.view.KeyEvent.KEYCODE_MEDIA_PAUSE
            }
            am.dispatchMediaKeyEvent(android.view.KeyEvent(android.view.KeyEvent.ACTION_DOWN, keyCode))
            am.dispatchMediaKeyEvent(android.view.KeyEvent(android.view.KeyEvent.ACTION_UP, keyCode))
        }

        @JavascriptInterface
        fun setReminder(time: String, text: String): Boolean {
            return try {
                val parts = time.split(":")
                val hour = parts.getOrNull(0)?.toIntOrNull() ?: 7
                val minute = parts.getOrNull(1)?.toIntOrNull() ?: 0
                val alarmIntent = Intent(AlarmClock.ACTION_SET_ALARM).apply {
                    putExtra(AlarmClock.EXTRA_HOUR, hour.coerceIn(0, 23))
                    putExtra(AlarmClock.EXTRA_MINUTES, minute.coerceIn(0, 59))
                    putExtra(AlarmClock.EXTRA_MESSAGE, text)
                    putExtra(AlarmClock.EXTRA_SKIP_UI, true)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                startActivity(alarmIntent)
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun sendNotificationReply(packageOrAppId: String, replyText: String): Boolean {
            return SmartNotificationListenerService.sendReplyForPackage(packageOrAppId, replyText)
        }

        @JavascriptInterface
        fun requestPermission(permKey: String) {
            mainHandler.post {
                when (permKey) {
                    "microphone" -> ActivityCompat.requestPermissions(
                        this@MainActivity,
                        arrayOf(Manifest.permission.RECORD_AUDIO),
                        1001
                    )
                    "location" -> ActivityCompat.requestPermissions(
                        this@MainActivity,
                        arrayOf(
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                        ),
                        1002
                    )
                    "notificationAccess" -> {
                        startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
                    }
                    "lockScreenOverlay" -> {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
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
                            startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
                        }
                    }
                    else -> {
                        val perms = mutableListOf(
                            Manifest.permission.RECORD_AUDIO,
                            Manifest.permission.CAMERA,
                            Manifest.permission.CALL_PHONE,
                            Manifest.permission.ACCESS_FINE_LOCATION
                        )
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                            perms.add(Manifest.permission.POST_NOTIFICATIONS)
                        }
                        ActivityCompat.requestPermissions(this@MainActivity, perms.toTypedArray(), 1003)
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
                    val rec = SpeechRecognizer.createSpeechRecognizer(this@MainActivity)
                    activeSpeechRecognizer = rec
                    rec.setRecognitionListener(object : RecognitionListener {
                        override fun onReadyForSpeech(params: Bundle?) {}
                        override fun onBeginningOfSpeech() {}
                        override fun onRmsChanged(rmsdB: Float) {}
                        override fun onBufferReceived(buffer: ByteArray?) {}
                        override fun onEndOfSpeech() {}

                        override fun onError(error: Int) {
                            emitEventToWeb("speech_error", "{}")
                        }

                        override fun onPartialResults(partialResults: Bundle?) {
                            val txt = partialResults
                                ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                ?.firstOrNull()
                                .orEmpty()
                            if (txt.isNotEmpty()) {
                                emitEventToWeb("speech_interim", JSONObject().put("text", txt).toString())
                            }
                        }

                        override fun onResults(results: Bundle?) {
                            val txt = results
                                ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                ?.firstOrNull()
                                .orEmpty()
                            if (txt.isNotEmpty()) {
                                emitEventToWeb("speech_final", JSONObject().put("text", txt).toString())
                            } else {
                                emitEventToWeb("speech_error", "{}")
                            }
                        }

                        override fun onEvent(eventType: Int, params: Bundle?) {}
                    })

                    val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                        putExtra(
                            RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                            RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
                        )
                        putExtra(RecognizerIntent.EXTRA_LANGUAGE, "vi-VN")
                        putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                    }
                    rec.startListening(intent)
                } catch (_: Exception) {
                    emitEventToWeb("speech_error", "{}")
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
                    // ignore
                }
            }
        }

        @JavascriptInterface
        fun openExternalUrl(rawUrl: String): Boolean {
            val safeUrl = sanitizeHttpUrl(rawUrl) ?: return false
            return launchExternalHttpUrl(safeUrl)
        }

        @JavascriptInterface
        fun openInAppBrowser(rawUrl: String, title: String?): Boolean {
            val safeUrl = sanitizeHttpUrl(rawUrl) ?: return false
            showNativeInAppBrowserDialog(safeUrl)
            return true
        }
    }
}
