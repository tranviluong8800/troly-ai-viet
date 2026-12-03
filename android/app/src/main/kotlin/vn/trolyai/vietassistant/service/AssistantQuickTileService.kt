package vn.trolyai.vietassistant.service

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
            requestListeningState(
                context,
                ComponentName(context, AssistantQuickTileService::class.java)
            )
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
            action = if (nextEnabled) {
                AssistantForegroundService.ACTION_START
            } else {
                AssistantForegroundService.ACTION_STOP
            }
        }
        val bubbleIntent = Intent(this, FloatingBubbleService::class.java)

        if (nextEnabled) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(fgIntent)
            } else {
                startService(fgIntent)
            }
            if (prefs.getBoolean("floating_widget_enabled", false)) {
                startService(bubbleIntent)
            }
        } else {
            // Tắt hoàn toàn micro, TTS & widget nổi để tiết kiệm pin
            stopService(fgIntent)
            stopService(bubbleIntent)
            AssistantTtsEngine.getInstance(applicationContext).stop()
        }

        // Phát broadcast đồng bộ ngay về MainActivity / WebView UI
        sendBroadcast(
            Intent(ACTION_ASSISTANT_STATE_CHANGED).apply {
                setPackage(packageName)
                putExtra(EXTRA_ENABLED, nextEnabled)
            }
        )

        updateTileAppearance()
    }

    private fun updateTileAppearance() {
        val tile = qsTile ?: return
        val prefs = getSharedPreferences("assistant_prefs", MODE_PRIVATE)
        val isEnabled = prefs.getBoolean("assistant_enabled", true)

        tile.label = getString(R.string.quick_tile_label)
        tile.icon = Icon.createWithResource(this, R.drawable.ic_mic_3d_glass)

        if (isEnabled) {
            tile.state = Tile.STATE_ACTIVE
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val name = prefs.getString("assistant_name", "Trợ lý AI") ?: "Trợ lý AI"
                tile.subtitle = "Đang BẬT · $name"
            }
        } else {
            tile.state = Tile.STATE_INACTIVE
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                tile.subtitle = "Đã TẮT"
            }
        }
        tile.updateTile()
    }
}
