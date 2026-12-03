package com.trolyai.viet

import android.app.Notification
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap

class SmartNotificationListenerService : NotificationListenerService() {

    private val mainHandler = Handler(Looper.getMainLooper())
    private val recentSpokenMap = ConcurrentHashMap<String, Long>()

    override fun onListenerConnected() {
        super.onListenerConnected()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        val statusBarNotification = sbn ?: return
        if (!isNotificationReadingEnabled()) return

        val pkgName = statusBarNotification.packageName.orEmpty().trim()
        if (pkgName.isEmpty() || pkgName == applicationContext.packageName) return

        // Chỉ đọc thông báo của các ứng dụng (cài đặt hoặc hệ thống) đã được người dùng chọn
        if (!isPackageSelectedByUser(pkgName)) return

        val notification = statusBarNotification.notification ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT_WATCH) {
            if ((notification.flags and Notification.FLAG_GROUP_SUMMARY) != 0) return
        }

        val extracted = extractNotificationText(notification) ?: return
        val sender = extracted.sender.trim()
        val body = extracted.body.trim()
        if (body.isEmpty()) return

        val appLabel = resolveAppLabel(pkgName)
        val spokenText = if (sender.isNotEmpty() && !sender.equals(appLabel, ignoreCase = true)) {
            "Thông báo $appLabel từ $sender: $body"
        } else {
            "Thông báo $appLabel: $body"
        }

        val dedupeKey = "$pkgName|$sender|$body"
        val now = System.currentTimeMillis()
        val lastSpokenAt = recentSpokenMap[dedupeKey]
        if (lastSpokenAt != null && (now - lastSpokenAt) < DEDUPE_WINDOW_MS) {
            return
        }
        recentSpokenMap[dedupeKey] = now
        cleanupOldDedupeEntries(now)

        mainHandler.post {
            try {
                AssistantTtsEngine.getInstance(applicationContext).speak(
                    text = spokenText,
                    flush = false
                )
            } catch (_: Exception) {
            }
        }
    }

    private data class ExtractedMessage(
        val sender: String,
        val body: String
    )

    private fun extractNotificationText(notification: Notification): ExtractedMessage? {
        val extras = notification.extras ?: return null

        val rawTitle = extras.getCharSequence(Notification.EXTRA_CONVERSATION_TITLE)
            ?: extras.getCharSequence(Notification.EXTRA_TITLE)
            ?: ""

        val rawText = extras.getCharSequence(Notification.EXTRA_TEXT)
            ?: extras.getCharSequence(Notification.EXTRA_BIG_TEXT)
            ?: ""

        var sender = rawTitle.toString().trim()
        var body = rawText.toString().trim()

        if (body.isEmpty() && Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            val messages = extras.getParcelableArray(Notification.EXTRA_MESSAGES)
            if (!messages.isNullOrEmpty()) {
                val lastBundle = messages.lastOrNull() as? Bundle
                val msgText = lastBundle?.getCharSequence("text")?.toString()?.trim().orEmpty()
                val msgSender = lastBundle?.getCharSequence("sender")?.toString()?.trim().orEmpty()
                if (msgText.isNotEmpty()) {
                    body = msgText
                    if (msgSender.isNotEmpty()) {
                        sender = msgSender
                    }
                }
            }
        }

        if (body.isEmpty()) return null
        return ExtractedMessage(sender = sender, body = body)
    }

    private fun resolveAppLabel(pkgName: String): String {
        return try {
            val appInfo = packageManager.getApplicationInfo(pkgName, 0)
            packageManager.getApplicationLabel(appInfo)?.toString()?.trim().orEmpty().ifEmpty { pkgName }
        } catch (_: Exception) {
            pkgName
        }
    }

    private fun isNotificationReadingEnabled(): Boolean {
        val prefs = getSharedPreferences(AssistantQuickTileService.PREFS_NAME, Context.MODE_PRIVATE)
        if (!prefs.contains(KEY_READ_NOTIFICATIONS_ENABLED)) return true
        return prefs.getBoolean(KEY_READ_NOTIFICATIONS_ENABLED, true)
    }

    private fun isPackageSelectedByUser(pkgName: String): Boolean {
        val prefs = getSharedPreferences(AssistantQuickTileService.PREFS_NAME, Context.MODE_PRIVATE)
        val allowedSet = prefs.getStringSet(KEY_ALLOWED_NOTIFICATION_PACKAGES, null) ?: return false
        return allowedSet.contains(pkgName)
    }

    private fun cleanupOldDedupeEntries(now: Long) {
        if (recentSpokenMap.size < 100) return
        val iterator = recentSpokenMap.entries.iterator()
        while (iterator.hasNext()) {
            val entry = iterator.next()
            if ((now - entry.value) > DEDUPE_WINDOW_MS * 2) {
                iterator.remove()
            }
        }
    }

    companion object {
        const val KEY_READ_NOTIFICATIONS_ENABLED = "read_notifications_enabled"
        const val KEY_ALLOWED_NOTIFICATION_PACKAGES = "allowed_notification_packages"
        private const val DEDUPE_WINDOW_MS = 4000L

        data class InstalledAppItem(
            val packageName: String,
            val appName: String,
            val isSystemApp: Boolean,
            val isSelected: Boolean
        )

        /**
         * Lấy toàn bộ ứng dụng cài đặt + ứng dụng hệ thống có launch intent hoặc có thể gửi thông báo,
         * sắp xếp ứng dụng đã chọn lên trước, sau đó theo tên ứng dụng.
         */
        fun getAllSelectableApps(context: Context): List<InstalledAppItem> {
            val appContext = context.applicationContext
            val pm = appContext.packageManager
            val prefs = appContext.getSharedPreferences(
                AssistantQuickTileService.PREFS_NAME,
                Context.MODE_PRIVATE
            )
            val selectedSet = prefs.getStringSet(KEY_ALLOWED_NOTIFICATION_PACKAGES, emptySet())
                ?: emptySet()

            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                PackageManager.MATCH_UNINSTALLED_PACKAGES or PackageManager.MATCH_DISABLED_COMPONENTS
            } else {
                @Suppress("DEPRECATION")
                PackageManager.GET_UNINSTALLED_PACKAGES or PackageManager.GET_DISABLED_COMPONENTS
            }

            val packages = try {
                pm.getInstalledApplications(flags)
            } catch (_: Exception) {
                emptyList()
            }

            return packages
                .asSequence()
                .filter { appInfo ->
                    appInfo.packageName != appContext.packageName &&
                        appInfo.enabled
                }
                .map { appInfo ->
                    val label = try {
                        pm.getApplicationLabel(appInfo)?.toString()?.trim().orEmpty()
                    } catch (_: Exception) {
                        ""
                    }.ifEmpty { appInfo.packageName }

                    val isSystem = (appInfo.flags and ApplicationInfo.FLAG_SYSTEM) != 0 ||
                        (appInfo.flags and ApplicationInfo.FLAG_UPDATED_SYSTEM_APP) != 0

                    InstalledAppItem(
                        packageName = appInfo.packageName,
                        appName = label,
                        isSystemApp = isSystem,
                        isSelected = selectedSet.contains(appInfo.packageName)
                    )
                }
                .distinctBy { it.packageName }
                .sortedWith(
                    compareByDescending<InstalledAppItem> { it.isSelected }
                        .thenBy { it.appName.lowercase() }
                )
                .toList()
        }

        fun getAllSelectableAppsAsJson(context: Context): String {
            val arr = JSONArray()
            getAllSelectableApps(context).forEach { item ->
                arr.put(
                    JSONObject().apply {
                        put("packageName", item.packageName)
                        put("appName", item.appName)
                        put("isSystemApp", item.isSystemApp)
                        put("isSelected", item.isSelected)
                    }
                )
            }
            return arr.toString()
        }

        fun setSelectedNotificationPackages(context: Context, packageNames: Collection<String>) {
            val appContext = context.applicationContext
            val cleanSet = packageNames
                .map { it.trim() }
                .filter { it.isNotEmpty() && it != appContext.packageName }
                .toSet()

            appContext.getSharedPreferences(
                AssistantQuickTileService.PREFS_NAME,
                Context.MODE_PRIVATE
            )
                .edit()
                .putStringSet(KEY_ALLOWED_NOTIFICATION_PACKAGES, cleanSet)
                .apply()
        }

        fun toggleNotificationPackage(context: Context, packageName: String, enabled: Boolean) {
            val cleanPkg = packageName.trim()
            if (cleanPkg.isEmpty()) return

            val appContext = context.applicationContext
            val prefs = appContext.getSharedPreferences(
                AssistantQuickTileService.PREFS_NAME,
                Context.MODE_PRIVATE
            )
            val current = prefs.getStringSet(KEY_ALLOWED_NOTIFICATION_PACKAGES, emptySet())
                ?.toMutableSet()
                ?: mutableSetOf()

            if (enabled) {
                current.add(cleanPkg)
            } else {
                current.remove(cleanPkg)
            }

            prefs.edit()
                .putStringSet(KEY_ALLOWED_NOTIFICATION_PACKAGES, current)
                .apply()
        }

        fun buildOpenNotificationAccessIntent(): Intent {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP_MR1) {
                Intent(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
            } else {
                @Suppress("DEPRECATION")
                Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS")
            }
        }
    }
}
