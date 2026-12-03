package vn.trolyai.vietassistant.service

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
        return ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
    }

    private fun evaluateListeningState() {
        if (shouldKeepListening()) {
            resumeHotwordDetector()
        } else {
            pauseHotwordDetector()
        }
    }

    override fun onSensorChanged(event: SensorEvent) {
        if (event.sensor.type == Sensor.TYPE_PROXIMITY) {
            val distance = event.values[0]
            val maxRange = event.sensor.maximumRange
            val nextFaceDown = distance < maxRange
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
            } catch (_: Exception) {
                // ignore
            } finally {
                speechRecognizer = null
            }
        }
    }

    private fun resumeHotwordDetector() {
        if (isListeningActive) return
        if (!SpeechRecognizer.isRecognitionAvailable(this)) return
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
                    } else {
                        isListeningActive = false
                    }
                }

                override fun onResults(results: Bundle?) {
                    val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    val text = matches?.firstOrNull()?.trim().orEmpty()
                    if (text.isNotEmpty()) {
                        handleRecognizedPhrase(text)
                    }
                    if (shouldKeepListening()) {
                        mainHandler.postDelayed(restartRecognizerRunnable, 350L)
                    } else {
                        isListeningActive = false
                    }
                }

                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })

            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, "vi-VN")
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, false)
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
        val lockActivation = prefs.getBoolean("lock_screen_activation", true)
        if (km.isKeyguardLocked && lockActivation) {
            wakeUpOverLockScreen(trailingCommand)
        } else if (trailingCommand.isNotEmpty()) {
            onWakeWordDetected?.invoke(trailingCommand)
        } else {
            AssistantTtsEngine.getInstance(applicationContext)
                .speakWithPreferences("Dạ, $assistantName đang nghe đây ạ.")
            onWakeWordDetected?.invoke("")
        }
    }

    private fun wakeUpOverLockScreen(commandText: String) {
        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        @Suppress("DEPRECATION")
        val screenLock = pm.newWakeLock(
            PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP,
            "TroLyAI::ScreenWake"
        )
        screenLock.acquire(5_000L)

        val launchIntent = Intent(this, MainActivity::class.java).apply {
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP
            )
            putExtra(EXTRA_WAKE_COMMAND, commandText)
        }
        startActivity(launchIntent)
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        mainHandler.removeCallbacksAndMessages(null)
        pauseHotwordDetector()
        try {
            sensorManager.unregisterListener(this)
        } catch (_: Exception) {
            // ignore
        }
        wakeLock?.let {
            if (it.isHeld) {
                it.release()
            }
        }
        super.onDestroy()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Dịch vụ nền Trợ Lý AI",
                NotificationManager.IMPORTANCE_MIN
            ).apply {
                setShowBadge(false)
            }
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }

    private fun buildPersistentNotification(): Notification {
        val openAppIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle(getString(R.string.app_name))
            .setContentText("Đang lắng nghe từ đánh thức")
            .setSmallIcon(R.drawable.ic_mic_3d_glass)
            .setContentIntent(openAppIntent)
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .setSilent(true)
            .build()
    }
}
