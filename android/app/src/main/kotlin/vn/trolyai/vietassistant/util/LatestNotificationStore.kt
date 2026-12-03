package vn.trolyai.vietassistant.util

import android.content.Context
import org.json.JSONObject

data class StoredNotificationItem(
    val packageName: String,
    val sender: String,
    val content: String,
    val postTimeMs: Long
)

object LatestNotificationStore {
    private const val PREFS_NAME = "latest_notification_store"
    private const val KEY_JSON = "latest_json"

    fun saveLatest(
        context: Context,
        packageName: String,
        sender: String,
        content: String,
        postTimeMs: Long = System.currentTimeMillis()
    ) {
        try {
            val obj = JSONObject().apply {
                put("packageName", packageName)
                put("sender", sender)
                put("content", content)
                put("postTimeMs", postTimeMs)
            }
            context.applicationContext
                .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_JSON, obj.toString())
                .apply()
        } catch (_: Exception) {
        }
    }

    fun getLatest(context: Context): StoredNotificationItem? {
        return try {
            val raw = context.applicationContext
                .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getString(KEY_JSON, null) ?: return null
            val obj = JSONObject(raw)
            StoredNotificationItem(
                packageName = obj.optString("packageName", ""),
                sender = obj.optString("sender", ""),
                content = obj.optString("content", ""),
                postTimeMs = obj.optLong("postTimeMs", 0L)
            )
        } catch (_: Exception) {
            null
        }
    }

    fun clear(context: Context) {
        try {
            context.applicationContext
                .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .remove(KEY_JSON)
                .apply()
        } catch (_: Exception) {
        }
    }
}
