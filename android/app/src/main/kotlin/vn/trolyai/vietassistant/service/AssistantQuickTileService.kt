package com.trolyai.viet

import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import androidx.core.content.ContextCompat

class AssistantQuickTileService : TileService() {

    private val mainHandler = Handler(Looper.getMainLooper())
    private var isToggling = false

    override fun onStartListening() {
        super.onStartListening()
        syncTileWithSavedState()
    }

    override fun onClick() {
        super.onClick()
        if (isToggling) return
        isToggling = true

        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val currentEnabled = prefs.getBoolean(KEY_ASSISTANT_ENABLED, false)
        val nextEnabled = !currentEnabled

        prefs.edit().putBoolean(KEY_ASSISTANT_ENABLED, nextEnabled).apply()
        applyTileState(nextEnabled)

        mainHandler.post {
            try {
                if (nextEnabled) {
                    startAssistantServices(prefs.getBoolean(KEY_BUBBLE_ENABLED, false))
                } else {
                    stopAssistantServices()
                }
            } finally {
                mainHandler.postDelayed({ isToggling = false }, 180L)
            }
        }
    }

    private fun syncTileWithSavedState() {
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val enabled = prefs.getBoolean(KEY_ASSISTANT_ENABLED, false)
        applyTileState(enabled)
    }

    private fun applyTileState(enabled: Boolean) {
        val tile = qsTile ?: return
        tile.state = if (enabled) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        tile.label = "Trợ lý AI"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            tile.subtitle = if (enabled) "Đang bật" else "Đang tắt"
        }
        tile.updateTile()
    }

    private fun startAssistantServices(withBubble: Boolean) {
        val fgIntent = Intent(applicationContext, AssistantForegroundService::class.java).apply {
            action = ACTION_START_ASSISTANT
        }
        ContextCompat.startForegroundService(applicationContext, fgIntent)

        if (withBubble) {
            val bubbleIntent = Intent(applicationContext, FloatingBubbleService::class.java).apply {
                action = ACTION_SHOW_BUBBLE
            }
            ContextCompat.startForegroundService(applicationContext, bubbleIntent)
        }
    }

    private fun stopAssistantServices() {
        val fgIntent = Intent(applicationContext, AssistantForegroundService::class.java).apply {
            action = ACTION_STOP_ASSISTANT
        }
        applicationContext.startService(fgIntent)
        applicationContext.stopService(Intent(applicationContext, AssistantForegroundService::class.java))

        val bubbleIntent = Intent(applicationContext, FloatingBubbleService::class.java).apply {
            action = ACTION_HIDE_BUBBLE
        }
        applicationContext.startService(bubbleIntent)
        applicationContext.stopService(Intent(applicationContext, FloatingBubbleService::class.java))
    }

    companion object {
        const val PREFS_NAME = "tro_ly_ai_prefs"
        const val KEY_ASSISTANT_ENABLED = "assistant_enabled"
        const val KEY_BUBBLE_ENABLED = "bubble_enabled"
        const val ACTION_START_ASSISTANT = "com.trolyai.viet.action.START_ASSISTANT"
        const val ACTION_STOP_ASSISTANT = "com.trolyai.viet.action.STOP_ASSISTANT"
        const val ACTION_SHOW_BUBBLE = "com.trolyai.viet.action.SHOW_BUBBLE"
        const val ACTION_HIDE_BUBBLE = "com.trolyai.viet.action.HIDE_BUBBLE"
    }
}
