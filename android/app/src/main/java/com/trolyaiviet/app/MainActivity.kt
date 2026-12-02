package com.trolyaiviet.app

import android.content.Context
import android.content.Intent
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import android.webkit.JavascriptInterface
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {

    private var isFlashlightOn = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        bridge?.webView?.post {
            bridge?.webView?.addJavascriptInterface(NativeAssistantBridge(), "TroLyNative")
        }
    }

    private fun setTorchState(enabled: Boolean): Boolean {
        return try {
            val cameraManager = getSystemService(Context.CAMERA_SERVICE) as CameraManager
            val cameraId = cameraManager.cameraIdList.firstOrNull { id ->
                val chars = cameraManager.getCameraCharacteristics(id)
                val hasFlash = chars.get(android.hardware.camera2.CameraCharacteristics.FLASH_INFO_AVAILABLE) ?: false
                val facing = chars.get(android.hardware.camera2.CameraCharacteristics.LENS_FACING)
                hasFlash && facing == android.hardware.camera2.CameraCharacteristics.LENS_FACING_BACK
            } ?: cameraManager.cameraIdList.firstOrNull()

            if (cameraId != null) {
                cameraManager.setTorchMode(cameraId, enabled)
                isFlashlightOn = enabled
                true
            } else {
                false
            }
        } catch (_: Exception) {
            false
        }
    }

    private fun adjustMediaVolume(direction: Int): Int {
        val audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val flag = when (direction) {
            1 -> AudioManager.ADJUST_RAISE
            -1 -> AudioManager.ADJUST_LOWER
            else -> AudioManager.ADJUST_SAME
        }
        if (direction != 0) {
            audioManager.adjustStreamVolume(AudioManager.STREAM_MUSIC, flag, AudioManager.FLAG_SHOW_UI)
        }
        val current = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC)
        val max = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
        return ((current.toFloat() / max.toFloat()) * 100).toInt()
    }

    private fun vibrateShort(durationMs: Long = 45L) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
                vm.defaultVibrator.vibrate(
                    VibrationEffect.createOneShot(durationMs, VibrationEffect.DEFAULT_AMPLITUDE)
                )
            } else {
                @Suppress("DEPRECATION")
                val vibrator = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(
                        VibrationEffect.createOneShot(durationMs, VibrationEffect.DEFAULT_AMPLITUDE)
                    )
                } else {
                    @Suppress("DEPRECATION")
                    vibrator.vibrate(durationMs)
                }
            }
        } catch (_: Exception) {
            // Bỏ qua nếu thiết bị tắt rung hoặc thiếu quyền
        }
    }

    inner class NativeAssistantBridge {

        @JavascriptInterface
        fun setFlashlight(enabled: Boolean): Boolean {
            var ok = false
            runOnUiUnit {
                ok = setTorchState(enabled)
            }
            return ok
        }

        @JavascriptInterface
        fun getFlashlightState(): Boolean = isFlashlightOn

        @JavascriptInterface
        fun volumeUp(): Int = adjustMediaVolume(1)

        @JavascriptInterface
        fun volumeDown(): Int = adjustMediaVolume(-1)

        @JavascriptInterface
        fun getVolumePercent(): Int = adjustMediaVolume(0)

        @JavascriptInterface
        fun vibrate(ms: Long) {
            vibrateShort(ms.coerceIn(15L, 800L))
        }

        @JavascriptInterface
        fun openNotificationListenerSettings() {
            startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }

        @JavascriptInterface
        fun openOverlayPermissionSettings() {
            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                android.net.Uri.parse("package:$packageName")
            ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            startActivity(intent)
        }

        @JavascriptInterface
        fun getLatestNotificationJson(): String? {
            val item = LatestNotificationStore.getLatest() ?: return null
            return org.json.JSONObject().apply {
                put("packageName", item.packageName)
                put("sender", item.sender)
                put("content", item.content)
                put("postTimeMs", item.postTimeMs)
            }.toString()
        }
    }

    private inline fun runOnUiUnit(crossinline block: () -> Unit) {
        if (android.os.Looper.myLooper() == android.os.Looper.getMainLooper()) {
            block()
        } else {
            val latch = java.util.concurrent.CountDownLatch(1)
            runOnUiThread {
                try {
                    block()
                } finally {
                    latch.countDown()
                }
            }
            latch.await()
        }
    }
}
