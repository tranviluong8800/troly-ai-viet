package vn.trolyai.vietassistant

import android.Manifest
import android.annotation.SuppressLint
import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.database.Cursor
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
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
import android.provider.ContactsContract
import android.provider.Settings
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.util.Base64
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.getcapacitor.BridgeActivity
import org.json.JSONArray
import org.json.JSONObject
import vn.trolyai.vietassistant.audio.AssistantTtsEngine
import vn.trolyai.vietassistant.service.AssistantForegroundService
import vn.trolyai.vietassistant.service.AssistantQuickTileService
import vn.trolyai.vietassistant.service.FloatingBubbleService
import vn.trolyai.vietassistant.service.SmartNotificationListenerService
import vn.trolyai.vietassistant.util.LatestNotificationStore
import vn.trolyai.vietassistant.worker.WeatherAlertWorker
import java.io.ByteArrayOutputStream
import java.text.Normalizer
import java.util.Locale
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

class MainActivity : BridgeActivity() {

    private val mainHandler = Handler(Looper.getMainLooper())
    private var activeSpeechRecognizer: SpeechRecognizer? = null
    private var ttsEngine: AssistantTtsEngine? = null

    @Volatile
    private var isFlashlightOn = false

    private val tileStateReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            try {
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
            } catch (_: Exception) {
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        configureLockScreenBehavior()

        try {
            ttsEngine = AssistantTtsEngine.getInstance(applicationContext)
        } catch (_: Exception) {
        }

        try {
            WeatherAlertWorker.schedulePeriodic(applicationContext)
        } catch (_: Exception) {
        }

        try {
            bridge?.webView?.let { webView ->
                webView.settings.javaScriptEnabled = true
                webView.settings.domStorageEnabled = true
                webView.settings.mediaPlaybackRequiresUserGesture = false

                webView.addJavascriptInterface(
                    AssistantJsBridge(),
                    "AndroidAssistant"
                )

                webView.addJavascriptInterface(
                    NativeAssistantBridge(),
                    "TroLyNative"
                )

                webView.webChromeClient = object : WebChromeClient() {
                    override fun onPermissionRequest(request: PermissionRequest) {
                        runOnUiThread {
                            try {
                                val supported = request.resources.filter { res ->
                                    res == PermissionRequest.RESOURCE_AUDIO_CAPTURE ||
                                        res == PermissionRequest.RESOURCE_VIDEO_CAPTURE ||
                                        res == PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID
                                }.toTypedArray()

                                if (supported.isNotEmpty()) {
                                    request.grant(supported)
                                } else {
                                    request.deny()
                                }
                            } catch (_: Exception) {
                            }
                        }
                    }
                }
            }
        } catch (_: Exception) {
        }

        registerServiceCallbacks()
        handleIncomingIntent(intent)
    }

    override fun onStart() {
        super.onStart()

        try {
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
        } catch (_: Exception) {
        }
    }

    override fun onStop() {
        try {
            unregisterReceiver(tileStateReceiver)
        } catch (_: Exception) {
        }

        super.onStop()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingIntent(intent)
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        try {
            if (requestCode == PermissionHelper.REQUEST_CODE_CONTACTS_CALL ||
                requestCode == 1004 ||
                requestCode == 1003
            ) {
                val statusJson = PermissionHelper.getContactsCallPermissionStatusJson(applicationContext)
                emitEventToWeb("contacts_call_permissions_updated", statusJson)
            }
        } catch (_: Exception) {
        }
    }

    override fun onDestroy() {
        releaseSpeechRecognizer()
        super.onDestroy()
    }

    private fun releaseSpeechRecognizer() {
        try {
            activeSpeechRecognizer?.cancel()
        } catch (_: Exception) {
        }
        try {
            activeSpeechRecognizer?.destroy()
        } catch (_: Exception) {
        }
        activeSpeechRecognizer = null
    }

    // =========================================================
    // MÀN HÌNH KHÓA
    // =========================================================

    private fun configureLockScreenBehavior() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                setShowWhenLocked(true)
                setTurnScreenOn(true)

                val km = getSystemService(
                    Context.KEYGUARD_SERVICE
                ) as? KeyguardManager

                km?.requestDismissKeyguard(this, null)
            } else {
                @Suppress("DEPRECATION")
                window.addFlags(
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                        WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
                )
            }
        } catch (_: Exception) {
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

                hasFlash && facing == CameraCharacteristics.LENS_FACING_BACK
            } ?: return false

            cameraManager.setTorchMode(cameraId, enabled)
            isFlashlightOn = enabled
            emitEventToWeb("flashlight_changed", JSONObject().put("enabled", enabled).toString())
            true
        } catch (_: Exception) {
            false
        }
    }

    // =========================================================
    // ĐIỀU CHỈNH ÂM LƯỢNG
    // =========================================================

    private fun adjustMediaVolume(direction: Int): Int {
        return try {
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

            (current.toFloat() / max.toFloat() * 100).toInt()
        } catch (_: Exception) {
            0
        }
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
        }
    }

    // =========================================================
    // DANH BẠ & ỨNG DỤNG CÀI ĐẶT
    // =========================================================

    private fun normalizeLookupKey(input: String): String {
        val decomposed = Normalizer.normalize(input, Normalizer.Form.NFD)
        val withoutDiacritics = decomposed.replace(Regex("\\p{InCombiningDiacriticalMarks}+"), "")
        return withoutDiacritics
            .replace('đ', 'd')
            .replace('Đ', 'D')
            .lowercase(Locale.ROOT)
            .trim()
    }

    private fun launchPackageDirectly(pkgName: String): Boolean {
        val cleanPkg = pkgName.trim()
        if (cleanPkg.isEmpty()) return false
        return try {
            val launchIntent = packageManager.getLaunchIntentForPackage(cleanPkg) ?: return false
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            startActivity(launchIntent)
            emitEventToWeb(
                "app_launched",
                JSONObject().apply {
                    put("packageName", cleanPkg)
                    put("name", resolveAppDisplayName(cleanPkg))
                }.toString()
            )
            true
        } catch (_: Exception) {
            false
        }
    }

    private fun resolveAppDisplayName(pkgName: String): String {
        return try {
            val info = packageManager.getApplicationInfo(pkgName, 0)
            packageManager.getApplicationLabel(info)?.toString().orEmpty().ifEmpty { pkgName }
        } catch (_: Exception) {
            pkgName
        }
    }

    private fun resolveAppByQuery(rawQuery: String): String? {
        val norm = normalizeLookupKey(rawQuery)
        if (norm.isEmpty()) return null

        val aliasPackages = when {
            norm.contains("zalo") -> listOf("com.zing.zalo")
            norm.contains("messenger") || norm.contains("mess") -> listOf("com.facebook.orca")
            norm.contains("facebook") || norm == "fb" || norm.startsWith("fb ") ->
                listOf("com.facebook.katana", "com.facebook.lite")
            norm.contains("youtube") || norm == "yt" -> listOf("com.google.android.youtube")
            norm.contains("tiktok") -> listOf("com.ss.android.ugc.trill", "com.zhiliaoapp.musically")
            norm.contains("shopee") -> listOf("com.shopee.vn")
            else -> emptyList()
        }

        for (candidatePkg in aliasPackages) {
            if (packageManager.getLaunchIntentForPackage(candidatePkg) != null) {
                return candidatePkg
            }
        }

        return try {
            val launchIntent = Intent(Intent.ACTION_MAIN, null).apply {
                addCategory(Intent.CATEGORY_LAUNCHER)
            }
            val resolveList = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                packageManager.queryIntentActivities(launchIntent, PackageManager.ResolveInfoFlags.of(0L))
            } else {
                @Suppress("DEPRECATION")
                packageManager.queryIntentActivities(launchIntent, 0)
            }

            var bestPkg: String? = null
            for (info in resolveList) {
                val pkg = info.activityInfo?.packageName ?: continue
                if (pkg == packageName) continue
                val label = info.loadLabel(packageManager)?.toString().orEmpty()
                val normLabel = normalizeLookupKey(label)
                val normPkg = normalizeLookupKey(pkg)

                if (normLabel == norm) {
                    return pkg
                }
                if (bestPkg == null && (normLabel.contains(norm) || norm.contains(normLabel) || normPkg.contains(norm))) {
                    bestPkg = pkg
                }
            }
            bestPkg
        } catch (_: Exception) {
            null
        }
    }

    private fun hasContactsPermission(): Boolean {
        return ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.READ_CONTACTS
        ) == PackageManager.PERMISSION_GRANTED
    }

    private fun queryContactsByName(query: String): List<JSONObject> {
        val results = mutableListOf<JSONObject>()
        if (!hasContactsPermission()) return results

        val trimmed = query.trim()
        var cursor: Cursor? = null
        try {
            val selection = if (trimmed.isNotEmpty()) {
                "${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} LIKE ?"
            } else {
                null
            }
            val selectionArgs = if (trimmed.isNotEmpty()) {
                arrayOf("%$trimmed%")
            } else {
                null
            }

            cursor = contentResolver.query(
                ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                arrayOf(
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                    ContactsContract.CommonDataKinds.Phone.NUMBER,
                    ContactsContract.CommonDataKinds.Phone.TYPE
                ),
                selection,
                selectionArgs,
                "${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} ASC"
            )

            cursor?.use { c ->
                val nameIdx = c.getColumnIndex(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME)
                val numIdx = c.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER)
                val typeIdx = c.getColumnIndex(ContactsContract.CommonDataKinds.Phone.TYPE)

                while (c.moveToNext() && results.size < 20) {
                    val name = if (nameIdx >= 0) c.getString(nameIdx).orEmpty() else ""
                    val number = if (numIdx >= 0) c.getString(numIdx).orEmpty().trim() else ""
                    val typeInt = if (typeIdx >= 0) c.getInt(typeIdx) else ContactsContract.CommonDataKinds.Phone.TYPE_MOBILE
                    if (number.isNotEmpty()) {
                        val label = ContactsContract.CommonDataKinds.Phone.getTypeLabel(
                            resources,
                            typeInt,
                            ""
                        ).toString()
                        results.add(
                            JSONObject().apply {
                                put("name", name.ifEmpty { number })
                                put("number", number)
                                put("label", label)
                            }
                        )
                    }
                }
            }
        } catch (_: Exception) {
        } finally {
            try {
                cursor?.close()
            } catch (_: Exception) {
            }
        }
        return results
    }

    private fun performDirectCall(phoneNumber: String, displayName: String? = null): Boolean {
        return try {
            val cleanNumber = phoneNumber.replace(Regex("[^0-9+#*]"), "")
            if (cleanNumber.isEmpty()) return false

            val hasCallPerm = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.CALL_PHONE
            ) == PackageManager.PERMISSION_GRANTED

            val intent = Intent(
                if (hasCallPerm) Intent.ACTION_CALL else Intent.ACTION_DIAL,
                Uri.parse("tel:$cleanNumber")
            ).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)

            emitEventToWeb(
                "contact_action_executed",
                JSONObject().apply {
                    put("action", "call")
                    put("name", displayName ?: cleanNumber)
                    put("number", cleanNumber)
                }.toString()
            )
            true
        } catch (_: Exception) {
            false
        }
    }

    private fun performDirectSms(phoneNumber: String, body: String, displayName: String? = null): Boolean {
        return try {
            val cleanNumber = phoneNumber.replace(Regex("[^0-9+#*]"), "")
            val uri = Uri.parse("smsto:$cleanNumber")
            val intent = Intent(Intent.ACTION_SENDTO, uri).apply {
                if (body.isNotEmpty()) {
                    putExtra("sms_body", body)
                    putExtra(Intent.EXTRA_TEXT, body)
                }
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)

            emitEventToWeb(
                "contact_action_executed",
                JSONObject().apply {
                    put("action", "sms")
                    put("name", displayName ?: cleanNumber)
                    put("number", cleanNumber)
                    put("body", body)
                }.toString()
            )
            true
        } catch (_: Exception) {
            false
        }
    }

    private fun handleContactIntent(action: String, contactOrNumber: String, smsBody: String = ""): Boolean {
        val raw = contactOrNumber.trim()
        val digitsOnly = raw.replace(Regex("[^0-9+]"), "")

        if (digitsOnly.length >= 3 && raw.replace(Regex("[0-9+\\s().-]"), "").isEmpty()) {
            return if (action == "sms") {
                performDirectSms(digitsOnly, smsBody, raw)
            } else {
                performDirectCall(digitsOnly, raw)
            }
        }

        if (!hasContactsPermission()) {
            emitEventToWeb(
                "contact_permission_needed",
                JSONObject().apply {
                    put("action", action)
                    put("query", raw)
                }.toString()
            )
            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.READ_CONTACTS),
                1004
            )
            return false
        }

        val matches = queryContactsByName(raw)
        if (matches.isEmpty()) {
            emitEventToWeb(
                "contact_not_found",
                JSONObject().apply {
                    put("action", action)
                    put("query", raw)
                }.toString()
            )
            return false
        }

        if (matches.size == 1) {
            val first = matches[0]
            val number = first.optString("number", "")
            val name = first.optString("name", raw)
            return if (action == "sms") {
                performDirectSms(number, smsBody, name)
            } else {
                performDirectCall(number, name)
            }
        }

        emitEventToWeb(
            "contact_disambiguation",
            JSONObject().apply {
                put("action", action)
                put("query", raw)
                if (smsBody.isNotEmpty()) put("smsBody", smsBody)
                put("matches", JSONArray(matches))
            }.toString()
        )
        return true
    }

    private fun queryInstalledAppsJsonArray(): JSONArray {
        val arr = JSONArray()
        try {
            val pm = packageManager
            val launchIntent = Intent(Intent.ACTION_MAIN, null).apply {
                addCategory(Intent.CATEGORY_LAUNCHER)
            }
            val resolveList = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.queryIntentActivities(launchIntent, PackageManager.ResolveInfoFlags.of(0L))
            } else {
                @Suppress("DEPRECATION")
                pm.queryIntentActivities(launchIntent, 0)
            }

            val seen = mutableSetOf<String>()
            for (info in resolveList) {
                val pkg = info.activityInfo?.packageName ?: continue
                if (pkg == packageName || !seen.add(pkg)) continue
                val label = info.loadLabel(pm)?.toString() ?: pkg
                arr.put(
                    JSONObject().apply {
                        put("id", pkg)
                        put("packageName", pkg)
                        put("name", label)
                        put("enabled", false)
                    }
                )
            }
        } catch (_: Exception) {
        }
        return arr
    }

    private fun drawableToBase64Png(drawable: Drawable): String? {
        return try {
            val bitmap = if (drawable is BitmapDrawable && drawable.bitmap != null) {
                drawable.bitmap
            } else {
                val w = drawable.intrinsicWidth.takeIf { it > 0 } ?: 72
                val h = drawable.intrinsicHeight.takeIf { it > 0 } ?: 72
                val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
                val canvas = Canvas(bmp)
                drawable.setBounds(0, 0, canvas.width, canvas.height)
                drawable.draw(canvas)
                bmp
            }
            val scaled = Bitmap.createScaledBitmap(bitmap, 72, 72, true)
            val out = ByteArrayOutputStream()
            scaled.compress(Bitmap.CompressFormat.PNG, 85, out)
            "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        } catch (_: Exception) {
            null
        }
    }

    // =========================================================
    // ĐĂNG KÝ CALLBACK SERVICE
    // =========================================================

    private fun registerServiceCallbacks() {
        try {
            AssistantForegroundService.onWakeWordDetected = { cmd: String ->
                val payload = JSONObject()
                    .put("text", cmd)
                    .toString()

                emitEventToWeb("wake_command", payload)
            }

            AssistantForegroundService.onProximityStateChanged = { faceDown: Boolean ->
                val payload = JSONObject()
                    .put("faceDown", faceDown)
                    .toString()

                emitEventToWeb("proximity_changed", payload)
            }

            SmartNotificationListenerService.onNotificationSpeakRequest =
                { pkg: String, appName: String, sender: String, rawContent: String, spokenPrompt: String ->
                    val payload = JSONObject()
                        .put("appId", pkg)
                        .put("appName", appName)
                        .put("sender", sender)
                        .put("rawContent", rawContent)
                        .put("spokenPrompt", spokenPrompt)
                        .put("alreadySpokenByNative", true)
                        .toString()

                    emitEventToWeb("notification_received", payload)
                }

            WeatherAlertWorker.onSpeakWeatherAlert = { spokenText: String ->
                val payload = JSONObject()
                    .put("text", spokenText)
                    .toString()

                emitEventToWeb("weather_alert", payload)
            }
        } catch (_: Exception) {
        }
    }

    // =========================================================
    // NHẬN LỆNH TỪ SERVICE
    // =========================================================

    private fun handleIncomingIntent(intent: Intent?) {
        try {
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
        } catch (_: Exception) {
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
            try {
                val webView = bridge?.webView ?: return@post

                val safeName = JSONObject.quote(eventName)
                val safePayload = JSONObject.quote(payloadJson)

                webView.evaluateJavascript(
                    "window.__onNativeAssistantEvent && " +
                        "window.__onNativeAssistantEvent($safeName, $safePayload);",
                    null
                )
            } catch (_: Exception) {
            }
        }
    }

    private fun hasMicrophonePermission(): Boolean {
        return ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
    }

    private fun startForegroundServiceSafely(intent: Intent) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(intent)
            } else {
                startService(intent)
            }
        } catch (_: Exception) {
        }
    }

    // =========================================================
    // CẦU NỐI ANDROID ASSISTANT
    // =========================================================

    inner class AssistantJsBridge {

        private fun stripWakePrefix(rawText: String): String {
            var cleaned = rawText.trim()
            val prefixes = listOf(
                "ok trợ lý",
                "o k trợ lý",
                "hey trợ lý",
                "trợ lý ơi",
                "trợ lý"
            )
            val lower = cleaned.lowercase(Locale.ROOT)
            for (p in prefixes) {
                if (lower.startsWith(p)) {
                    cleaned = cleaned.substring(p.length).trimStart(',', ':', '.', ' ', '-')
                    break
                }
            }
            return cleaned
        }

        @JavascriptInterface
        fun dispatchVoiceCommand(rawCommand: String): Boolean {
            val cmd = stripWakePrefix(rawCommand)
            if (cmd.isEmpty()) return false

            val norm = normalizeLookupKey(cmd)

            return when {
                norm.startsWith("mo ") || norm.startsWith("bat app ") || norm.startsWith("mo ung dung ") -> {
                    val target = cmd.replaceFirst(
                        Regex("^(mở ứng dụng|mở app|mở|bật app)\\s+", RegexOption.IGNORE_CASE),
                        ""
                    ).trim()
                    launchAppByQuery(target)
                }

                norm.startsWith("goi ") || norm.startsWith("goi dien ") -> {
                    val target = cmd.replaceFirst(
                        Regex("^(gọi điện cho|gọi cho|gọi điện|gọi)\\s+", RegexOption.IGNORE_CASE),
                        ""
                    ).trim()
                    callContact(target)
                }

                norm.startsWith("nhan tin ") || norm.startsWith("gui tin nhan ") || norm.startsWith("sms ") -> {
                    val target = cmd.replaceFirst(
                        Regex("^(nhắn tin cho|gửi tin nhắn cho|nhắn tin|gửi tin nhắn|sms)\\s+", RegexOption.IGNORE_CASE),
                        ""
                    ).trim()
                    sendSms(target, "")
                }

                norm.contains("bat den pin") || norm.contains("mo den pin") -> {
                    setFlashlight(true)
                }

                norm.contains("tat den pin") -> {
                    setFlashlight(false)
                }

                norm.contains("tang am luong") -> {
                    adjustMediaVolume(1)
                    true
                }

                norm.contains("giam am luong") -> {
                    adjustMediaVolume(-1)
                    true
                }

                else -> {
                    emitEventToWeb(
                        "voice_command_routed",
                        JSONObject().apply {
                            put("rawText", rawCommand)
                            put("command", cmd)
                            put("normalized", norm)
                        }.toString()
                    )
                    true
                }
            }
        }

        @JavascriptInterface
        fun getContactsCallPermissionStatus(): String {
            return PermissionHelper.getContactsCallPermissionStatusJson(applicationContext)
        }

        @JavascriptInterface
        fun requestContactsCallPermissions() {
            runOnUiThread {
                PermissionHelper.requestContactsCallPermissions(this@MainActivity)
            }
        }

        @JavascriptInterface
        fun openAppPermissionSettingsFromHelper() {
            PermissionHelper.openAppPermissionSettings(applicationContext)
        }

        @JavascriptInterface
        fun launchAppByQuery(query: String): Boolean {
            val trimmedQuery = query.trim()
            if (trimmedQuery.isEmpty()) return false

            var launched = false
            runOnUiUnit {
                val matchedPkg = resolveAppByQuery(trimmedQuery)
                if (matchedPkg != null) {
                    launched = launchPackageDirectly(matchedPkg)
                } else if (
                    trimmedQuery.startsWith("https://", ignoreCase = true) ||
                    trimmedQuery.startsWith("http://", ignoreCase = true)
                ) {
                    launched = openExternalUrl(trimmedQuery)
                } else {
                    emitEventToWeb(
                        "app_not_found",
                        JSONObject().apply {
                            put("query", trimmedQuery)
                        }.toString()
                    )
                }
            }
            return launched
        }

        @JavascriptInterface
        fun launchPackage(packageName: String): Boolean {
            var launched = false
            runOnUiUnit {
                launched = launchPackageDirectly(packageName)
            }
            return launched
        }

        @JavascriptInterface
        fun syncAssistantEnabled(enabled: Boolean) {
            try {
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
                    startForegroundServiceSafely(fgIntent)
                } else {
                    try {
                        stopService(fgIntent)
                    } catch (_: Exception) {
                    }
                    try {
                        stopService(
                            Intent(
                                this@MainActivity,
                                FloatingBubbleService::class.java
                            )
                        )
                    } catch (_: Exception) {
                    }
                    try {
                        ttsEngine?.stop()
                        emitEventToWeb("tts_ended", "{}")
                    } catch (_: Exception) {
                    }
                }

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    try {
                        AssistantQuickTileService.syncTileFromApp(
                            this@MainActivity
                        )
                    } catch (_: Exception) {
                    }
                }
            } catch (_: Exception) {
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
                            val pkg = appObj.optString("packageName", "")
                            if (pkg.isNotBlank()) {
                                allowedSet.add(pkg)
                            }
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

                if (
                    obj.optBoolean("assistantEnabled", true) &&
                    obj.optBoolean("backgroundListening", true) &&
                    hasMicrophonePermission()
                ) {
                    val fgIntent = Intent(
                        this@MainActivity,
                        AssistantForegroundService::class.java
                    ).apply {
                        action = AssistantForegroundService.ACTION_REFRESH_STATE
                    }

                    startForegroundServiceSafely(fgIntent)
                }
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun speak(
            text: String,
            rate: Float,
            pitch: Float,
            volume: Float
        ): Boolean {
            return try {
                val engine = ttsEngine ?: AssistantTtsEngine.getInstance(applicationContext).also {
                    ttsEngine = it
                }
                engine.speak(text, rate, pitch, volume)
                mainHandler.postDelayed({
                    emitEventToWeb("tts_ended", "{}")
                }, (text.length * 65L).coerceIn(800L, 12000L))
                true
            } catch (_: Exception) {
                emitEventToWeb("tts_ended", "{}")
                false
            }
        }

        @JavascriptInterface
        fun stopSpeaking() {
            try {
                ttsEngine?.stop()
                emitEventToWeb("tts_ended", "{}")
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun setVolumes(
            assistantPercent: Int,
            mediaPercent: Int,
            autoDuck: Boolean
        ) {
            try {
                ttsEngine?.duckingManager?.updateAssistantVolumePercent(assistantPercent)
                ttsEngine?.duckingManager?.updateMediaVolumePercent(mediaPercent)
                ttsEngine?.duckingManager?.autoDuckEnabled = autoDuck
            } catch (_: Exception) {
            }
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
            var ok = false
            runOnUiUnit {
                ok = handleContactIntent("call", contactOrNumber)
            }
            return ok
        }

        @JavascriptInterface
        fun callDirectNumber(phoneNumber: String, displayName: String? = null): Boolean {
            var ok = false
            runOnUiUnit {
                ok = performDirectCall(phoneNumber, displayName)
            }
            return ok
        }

        @JavascriptInterface
        fun sendSms(recipientOrNumber: String, body: String): Boolean {
            var ok = false
            runOnUiUnit {
                ok = handleContactIntent("sms", recipientOrNumber, body)
            }
            return ok
        }

        @JavascriptInterface
        fun sendSmsDirect(phoneNumber: String, body: String, displayName: String? = null): Boolean {
            var ok = false
            runOnUiUnit {
                ok = performDirectSms(phoneNumber, body, displayName)
            }
            return ok
        }

        @JavascriptInterface
        fun searchContactsJson(query: String): String {
            return JSONArray(queryContactsByName(query)).toString()
        }

        @JavascriptInterface
        fun controlMedia(action: String) {
            try {
                val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager

                val keyCode = if (action == "play") {
                    android.view.KeyEvent.KEYCODE_MEDIA_PLAY
                } else {
                    android.view.KeyEvent.KEYCODE_MEDIA_PAUSE
                }

                am.dispatchMediaKeyEvent(
                    android.view.KeyEvent(android.view.KeyEvent.ACTION_DOWN, keyCode)
                )
                am.dispatchMediaKeyEvent(
                    android.view.KeyEvent(android.view.KeyEvent.ACTION_UP, keyCode)
                )
            } catch (_: Exception) {
            }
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
        fun sendNotificationReply(
            packageOrAppId: String,
            replyText: String
        ): Boolean {
            return try {
                SmartNotificationListenerService.sendReplyForPackage(
                    packageOrAppId,
                    replyText
                )
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun requestPermission(permKey: String) {
            mainHandler.post {
                try {
                    when (permKey) {
                        "microphone" -> {
                            ActivityCompat.requestPermissions(
                                this@MainActivity,
                                arrayOf(Manifest.permission.RECORD_AUDIO),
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

                        "contacts" -> {
                            ActivityCompat.requestPermissions(
                                this@MainActivity,
                                arrayOf(Manifest.permission.READ_CONTACTS),
                                1004
                            )
                        }

                        "notificationAccess" -> {
                            startActivity(
                                Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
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
                                    Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
                                )
                            }
                        }

                        else -> {
                            val perms = mutableListOf(
                                Manifest.permission.RECORD_AUDIO,
                                Manifest.permission.CAMERA,
                                Manifest.permission.CALL_PHONE,
                                Manifest.permission.READ_CONTACTS,
                                Manifest.permission.ACCESS_FINE_LOCATION
                            )

                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                perms.add(Manifest.permission.POST_NOTIFICATIONS)
                            }

                            ActivityCompat.requestPermissions(
                                this@MainActivity,
                                perms.toTypedArray(),
                                1003
                            )
                        }
                    }
                } catch (_: Exception) {
                }
            }
        }

        @JavascriptInterface
        fun getPermissionStatusJson(): String {
            val mic = hasMicrophonePermission()
            val loc = ContextCompat.checkSelfPermission(
                this@MainActivity,
                Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
            val contacts = hasContactsPermission()
            val overlay = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Settings.canDrawOverlays(this@MainActivity)
            } else {
                true
            }
            val notifEnabled = try {
                val flat = Settings.Secure.getString(contentResolver, "enabled_notification_listeners")
                !flat.isNullOrEmpty() && flat.contains(packageName)
            } catch (_: Exception) {
                false
            }

            return JSONObject().apply {
                put("microphone", mic)
                put("location", loc)
                put("contacts", contacts)
                put("lockScreenOverlay", overlay)
                put("notificationAccess", notifEnabled)
                put("backgroundService", true)
                put("installedAppsQuery", true)
            }.toString()
        }

        @JavascriptInterface
        fun getInstalledAppsJson(): String {
            return queryInstalledAppsJsonArray().toString()
        }

        @JavascriptInterface
        fun requestInstalledAppsAsync() {
            Thread {
                try {
                    val apps = queryInstalledAppsJsonArray()
                    emitEventToWeb(
                        "installed_apps_loaded",
                        JSONObject().put("apps", apps).toString()
                    )
                } catch (_: Exception) {
                }
            }.start()
        }

        @JavascriptInterface
        fun getAppIcon(packageName: String): String {
            return try {
                val icon = packageManager.getApplicationIcon(packageName)
                drawableToBase64Png(icon).orEmpty()
            } catch (_: Exception) {
                ""
            }
        }

        @JavascriptInterface
        fun openYouTube(query: String): Boolean {
            return try {
                val q = query.trim()
                val uri = if (q.isNotEmpty()) {
                    Uri.parse("https://www.youtube.com/results?search_query=${Uri.encode(q)}")
                } else {
                    Uri.parse("https://www.youtube.com")
                }
                val intent = Intent(Intent.ACTION_VIEW, uri).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                startActivity(intent)
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun openShoppingLink(url: String, preferShopee: Boolean): Boolean {
            return openExternalUrl(url)
        }

        @JavascriptInterface
        fun openExternalUrl(url: String): Boolean {
            return try {
                if (url.isBlank()) return false
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                startActivity(intent)
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun openInAppBrowser(url: String, title: String = ""): Boolean {
            return openExternalUrl(url)
        }

        @JavascriptInterface
        fun showFloatingBubble(animated: Boolean, label: String = "") {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this@MainActivity)) {
                    return
                }
                val intent = Intent(this@MainActivity, FloatingBubbleService::class.java).apply {
                    putExtra("animated", animated)
                    putExtra("label", label)
                }
                startForegroundServiceSafely(intent)
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun hideFloatingBubble() {
            try {
                stopService(Intent(this@MainActivity, FloatingBubbleService::class.java))
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun startListening(): Boolean {
            if (!hasMicrophonePermission()) {
                requestPermission("microphone")
                return false
            }

            mainHandler.post {
                try {
                    if (!SpeechRecognizer.isRecognitionAvailable(this@MainActivity)) {
                        releaseSpeechRecognizer()
                        emitEventToWeb("speech_error", "{}")
                        return@post
                    }

                    releaseSpeechRecognizer()

                    val rec = SpeechRecognizer.createSpeechRecognizer(this@MainActivity)
                    activeSpeechRecognizer = rec

                    rec.setRecognitionListener(
                        object : RecognitionListener {
                            override fun onReadyForSpeech(params: Bundle?) {}
                            override fun onBeginningOfSpeech() {}
                            override fun onRmsChanged(rmsdB: Float) {
                                val norm = ((rmsdB + 2f) / 12f).coerceIn(0f, 1f)
                                emitEventToWeb(
                                    "speech_level",
                                    JSONObject().put("level", norm.toDouble()).toString()
                                )
                            }
                            override fun onBufferReceived(buffer: ByteArray?) {}
                            override fun onEndOfSpeech() {}

                            override fun onError(error: Int) {
                                releaseSpeechRecognizer()
                                emitEventToWeb(
                                    "speech_error",
                                    JSONObject().put("code", error).toString()
                                )
                            }

                            override fun onPartialResults(partialResults: Bundle?) {
                                val txt = partialResults
                                    ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                    ?.firstOrNull()
                                    .orEmpty()

                                if (txt.isNotEmpty()) {
                                    emitEventToWeb(
                                        "speech_interim",
                                        JSONObject().put("text", txt).toString()
                                    )
                                }
                            }

                            override fun onResults(results: Bundle?) {
                                val txt = results
                                    ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                    ?.firstOrNull()
                                    .orEmpty()

                                releaseSpeechRecognizer()

                                if (txt.isNotEmpty()) {
                                    emitEventToWeb(
                                        "speech_final",
                                        JSONObject().put("text", txt).toString()
                                    )
                                } else {
                                    emitEventToWeb("speech_error", "{}")
                                }
                            }

                            override fun onEvent(eventType: Int, params: Bundle?) {}
                        }
                    )

                    val speechIntent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                        putExtra(
                            RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                            RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
                        )
                        putExtra(RecognizerIntent.EXTRA_LANGUAGE, "vi-VN")
                        putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                    }

                    rec.startListening(speechIntent)
                } catch (_: Exception) {
                    releaseSpeechRecognizer()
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
                }
                mainHandler.postDelayed({
                    if (activeSpeechRecognizer != null) {
                        releaseSpeechRecognizer()
                    }
                }, 400L)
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
            vibrateShort(ms.coerceIn(15L, 800L))
        }

        @JavascriptInterface
        fun openNotificationListenerSettings() {
            mainHandler.post {
                try {
                    startActivity(
                        Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
                    )
                } catch (_: Exception) {
                }
            }
        }

        @JavascriptInterface
        fun openOverlayPermissionSettings() {
            mainHandler.post {
                try {
                    val intent = Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:$packageName")
                    )
                    startActivity(intent)
                } catch (_: Exception) {
                }
            }
        }

        @JavascriptInterface
        fun getLatestNotificationJson(): String? {
            return try {
                val item = LatestNotificationStore.getLatest(applicationContext) ?: return null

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
            try {
                block()
            } catch (_: Exception) {
            }
            return
        }

        val latch = CountDownLatch(1)
        runOnUiThread {
            try {
                block()
            } catch (_: Exception) {
            } finally {
                latch.countDown()
            }
        }

        latch.await(3, TimeUnit.SECONDS)
    }
}
