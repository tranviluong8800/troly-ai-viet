
package vn.trolyai.vietassistant.util

import android.content.Context

data class LatestNotification(
    val packageName: String,
    val sender: String,
    val content: String,
    val postTimeMs: Long
)

object LatestNotificationStore {

    private const val PREFS_NAME = "latest_notification_store"
    private const val KEY_PACKAGE = "packageName"
    private const val KEY_SENDER = "sender"
    private const val KEY_CONTENT = "content"
    private const val KEY_POST_TIME = "postTimeMs"

    @Volatile
    private var latest: LatestNotification? = null

    fun save(
        context: Context,
        packageName: String,
        sender: String,
        content: String,
        postTimeMs: Long
    ) {
        val item = LatestNotification(
            packageName,
            sender,
            content,
            postTimeMs
        )

        latest = item

        context.applicationContext
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_PACKAGE, packageName)
            .putString(KEY_SENDER, sender)
            .putString(KEY_CONTENT, content)
            .putLong(KEY_POST_TIME, postTimeMs)
            .apply()
    }

    fun getLatest(context: Context): LatestNotification? {
        latest?.let { return it }

        val prefs = context.applicationContext
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

        val packageName = prefs.getString(KEY_PACKAGE, null) ?: return null
        val sender = prefs.getString(KEY_SENDER, null) ?: return null
        val content = prefs.getString(KEY_CONTENT, null) ?: return null

        return LatestNotification(
            packageName,
            sender,
            content,
            prefs.getLong(KEY_POST_TIME, 0L)
        ).also {
            latest = it
        }
    }
}
