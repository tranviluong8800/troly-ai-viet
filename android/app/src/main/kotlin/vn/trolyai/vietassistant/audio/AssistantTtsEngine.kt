package com.trolyai.viet

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale
import java.util.UUID

class AssistantTtsEngine private constructor(context: Context) : TextToSpeech.OnInitListener {

    private val appContext: Context = context.applicationContext
    private val audioManager: AudioManager =
        appContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private val mainHandler = Handler(Looper.getMainLooper())

    private var tts: TextToSpeech? = TextToSpeech(appContext, this)
    private var isReady: Boolean = false
    private val pendingQueue = mutableListOf<PendingSpeech>()

    private var savedMediaVolume: Int? = null
    private var isAdjustingVolume: Boolean = false

    private data class PendingSpeech(
        val text: String,
        val assistantVolumePercent: Int?,
        val flush: Boolean
    )

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            val engine = tts ?: return
            configureVietnameseLocale(engine)
            configureAudioAttributes(engine)
            attachUtteranceListener(engine)
            isReady = true
            flushPendingQueue()
        } else {
            isReady = false
        }
    }

    private fun configureVietnameseLocale(engine: TextToSpeech) {
        val viLocale = Locale("vi", "VN")
        val viRes = engine.isLanguageAvailable(viLocale)
        if (viRes == TextToSpeech.LANG_AVAILABLE ||
            viRes == TextToSpeech.LANG_COUNTRY_AVAILABLE ||
            viRes == TextToSpeech.LANG_COUNTRY_VAR_AVAILABLE
        ) {
            engine.language = viLocale
        } else {
            val fallbackVi = Locale("vi")
            if (engine.isLanguageAvailable(fallbackVi) >= TextToSpeech.LANG_AVAILABLE) {
                engine.language = fallbackVi
            } else {
                engine.language = Locale.getDefault()
            }
        }
        engine.setSpeechRate(1.0f)
        engine.setPitch(1.0f)
    }

    private fun configureAudioAttributes(engine: TextToSpeech) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            val attrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build()
            engine.setAudioAttributes(attrs)
        }
    }

    private fun attachUtteranceListener(engine: TextToSpeech) {
        engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) {}

            override fun onDone(utteranceId: String?) {
                mainHandler.post { restoreMediaVolumeIfNeeded() }
            }

            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) {
                mainHandler.post { restoreMediaVolumeIfNeeded() }
            }

            override fun onError(utteranceId: String?, errorCode: Int) {
                mainHandler.post { restoreMediaVolumeIfNeeded() }
            }
        })
    }

    private fun applyAssistantVolume(volumePercent: Int?) {
        val targetPercent = (volumePercent ?: getStoredAssistantVolumePercent()).coerceIn(0, 100)
        val maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
        if (maxVol <= 0) return

        val targetVol = kotlin.math.round((targetPercent / 100f) * maxVol).toInt().coerceIn(0, maxVol)
        val currentVol = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC)

        if (savedMediaVolume == null) {
            savedMediaVolume = currentVol
        }

        if (currentVol != targetVol) {
            isAdjustingVolume = true
            try {
                audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, targetVol, 0)
            } finally {
                isAdjustingVolume = false
            }
        }
    }

    private fun restoreMediaVolumeIfNeeded() {
        if (isAdjustingVolume) return
        val previousVol = savedMediaVolume ?: return
        val maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
        val safeVol = previousVol.coerceIn(0, maxVol)
        if (audioManager.getStreamVolume(AudioManager.STREAM_MUSIC) != safeVol) {
            isAdjustingVolume = true
            try {
                audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, safeVol, 0)
            } finally {
                isAdjustingVolume = false
            }
        }
        savedMediaVolume = null
    }

    private fun getStoredAssistantVolumePercent(): Int {
        val prefs = appContext.getSharedPreferences(AssistantQuickTileService.PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.getInt(KEY_ASSISTANT_VOLUME_PERCENT, 85)
    }

    fun setAssistantVolumePercent(percent: Int) {
        val safe = percent.coerceIn(0, 100)
        appContext.getSharedPreferences(AssistantQuickTileService.PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putInt(KEY_ASSISTANT_VOLUME_PERCENT, safe)
            .apply()
    }

    fun speak(
        text: String?,
        assistantVolumePercent: Int? = null,
        flush: Boolean = true
    ) {
        val cleanText = text?.trim().orEmpty()
        if (cleanText.isEmpty()) return

        mainHandler.post {
            if (!isReady || tts == null) {
                if (flush) pendingQueue.clear()
                pendingQueue.add(PendingSpeech(cleanText, assistantVolumePercent, flush))
                if (tts == null) {
                    tts = TextToSpeech(appContext, this)
                }
                return@post
            }

            executeSpeak(cleanText, assistantVolumePercent, flush)
        }
    }

    private fun executeSpeak(text: String, assistantVolumePercent: Int?, flush: Boolean) {
        val engine = tts ?: return
        applyAssistantVolume(assistantVolumePercent)

        val queueMode = if (flush) TextToSpeech.QUEUE_FLUSH else TextToSpeech.QUEUE_ADD
        val utteranceId = "tts_${UUID.randomUUID()}"

        val params = Bundle().apply {
            putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, utteranceId)
        }

        engine.speak(text, queueMode, params, utteranceId)
    }

    private fun flushPendingQueue() {
        val engine = tts ?: return
        if (pendingQueue.isEmpty()) return

        val items = pendingQueue.toList()
        pendingQueue.clear()

        items.forEachIndexed { index, item ->
            val shouldFlush = if (index == 0) item.flush else false
            executeSpeak(item.text, item.assistantVolumePercent, shouldFlush)
        }
    }

    fun stop() {
        mainHandler.post {
            pendingQueue.clear()
            try {
                tts?.stop()
            } catch (_: Exception) {
            }
            restoreMediaVolumeIfNeeded()
        }
    }

    fun shutdown() {
        mainHandler.post {
            pendingQueue.clear()
            restoreMediaVolumeIfNeeded()
            try {
                tts?.stop()
                tts?.shutdown()
            } catch (_: Exception) {
            } finally {
                tts = null
                isReady = false
            }
        }
    }

    companion object {
        const val KEY_ASSISTANT_VOLUME_PERCENT = "assistant_volume_percent"

        @Volatile
        private var instance: AssistantTtsEngine? = null

        fun getInstance(context: Context): AssistantTtsEngine {
            return instance ?: synchronized(this) {
                instance ?: AssistantTtsEngine(context.applicationContext).also { instance = it }
            }
        }
    }
}
