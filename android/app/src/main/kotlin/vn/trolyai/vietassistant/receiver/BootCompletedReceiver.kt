package vn.trolyai.vietassistant.receiver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import vn.trolyai.vietassistant.service.AssistantForegroundService
import vn.trolyai.vietassistant.service.AssistantQuickTileService
import vn.trolyai.vietassistant.worker.WeatherAlertWorker

class BootCompletedReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (action != Intent.ACTION_BOOT_COMPLETED && action != Intent.ACTION_MY_PACKAGE_REPLACED) {
            return
        }

        val prefs = context.getSharedPreferences("assistant_prefs", Context.MODE_PRIVATE)
        val enabled = prefs.getBoolean("assistant_enabled", true)

        if (enabled && prefs.getBoolean("background_listening", true)) {
            val fgIntent = Intent(context, AssistantForegroundService::class.java).apply {
                this.action = AssistantForegroundService.ACTION_START
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(fgIntent)
            } else {
                context.startService(fgIntent)
            }
        }

        WeatherAlertWorker.schedulePeriodic(context)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            AssistantQuickTileService.syncTileFromApp(context)
        }
    }
}
