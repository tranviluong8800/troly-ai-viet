package vn.trolyai.vietassistant.audio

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
    @Volatile
    private var isReady = false

    private data class QueuedSpeech(
        val text: String,
        val rate: Float,
        val pitch: Float,
        val volume: Float,
        val onDone: (() -> Unit)?
    )

    private val pendingQueue = ConcurrentLinkedQueue<QueuedSpeech>()
    private val completionCallbacks = mutableMapOf<String, () -> Unit>()

    companion object {
        @Volatile
        private var instance: AssistantTtsEngine? = null

        fun getInstance(context: Context): AssistantTtsEngine {
            return instance ?: synchronized(this) {
                instance ?: AssistantTtsEngine(context).also { instance = it }
            }
        }
    }

    init {
        tts = TextToSpeech(appContext, this)
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            val viLocale = Locale("vi", "VN")
            val result = tts?.setLanguage(viLocale)
            if (result == TextToSpeech.LANG_MISSING_DATA || result == TextToSpeech.LANG_NOT_SUPPORTED) {
                tts?.language = Locale.getDefault()
            }
            tts?.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ASSISTANT)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build()
            )
            tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {}

                override fun onDone(utteranceId: String?) {
                    duckingManager.releaseDuckingAfterSpeak()
                    utteranceId?.let { id ->
                        completionCallbacks.remove(id)?.invoke()
                    }
                }

                @Deprecated("Deprecated in Java")
                override fun onError(utteranceId: String?) {
                    duckingManager.releaseDuckingAfterSpeak()
                    utteranceId?.let { id ->
                        completionCallbacks.remove(id)?.invoke()
                    }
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

        val volPercent = prefs.getInt("assistant_volume", 70)
        val autoDuck = prefs.getBoolean("auto_duck_music", true)
        val gender = prefs.getString("voice_gender", "female") ?: "female"
        val rateKey = prefs.getString("speech_rate", "normal") ?: "normal"

        duckingManager.updateAssistantVolumePercent(volPercent)
        duckingManager.autoDuckEnabled = autoDuck

        val rate = when (rateKey) {
            "slow" -> 0.85f
            "fast" -> 1.2f
            else -> 1.0f
        }
        val pitch = if (gender == "male") 0.88f else 1.08f
        speak(text, rate, pitch, duckingManager.assistantVolumeGain, onDone)
    }

    fun speak(
        text: String,
        rate: Float = 1.0f,
        pitch: Float = 1.05f,
        volume: Float = duckingManager.assistantVolumeGain,
        onDone: (() -> Unit)? = null
    ) {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) {
            onDone?.invoke()
            return
        }
        if (!isReady) {
            pendingQueue.add(QueuedSpeech(trimmed, rate, pitch, volume, onDone))
            return
        }
        speakInternal(trimmed, rate, pitch, volume, onDone)
    }

    private fun speakInternal(
        text: String,
        rate: Float,
        pitch: Float,
        volume: Float,
        onDone: (() -> Unit)?
    ) {
        val engine = tts ?: return
        val utteranceId = UUID.randomUUID().toString()
        if (onDone != null) {
            completionCallbacks[utteranceId] = onDone
        }

        duckingManager.requestDuckingBeforeSpeak()
        engine.setSpeechRate(rate.coerceIn(0.5f, 2.0f))
        engine.setPitch(pitch.coerceIn(0.5f, 1.8f))

        val params = Bundle().apply {
            putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, volume.coerceIn(0f, 1f))
            putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, utteranceId)
        }
        engine.speak(text, TextToSpeech.QUEUE_FLUSH, params, utteranceId)
    }

    fun stop() {
        pendingQueue.clear()
        completionCallbacks.clear()
        tts?.stop()
        duckingManager.releaseDuckingAfterSpeak()
    }
}
