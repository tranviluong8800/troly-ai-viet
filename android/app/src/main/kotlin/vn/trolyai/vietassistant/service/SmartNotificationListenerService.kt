package vn.trolyai.vietassistant.service

import android.app.Notification
import android.app.RemoteInput
import android.content.Intent
import android.os.Bundle
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import vn.trolyai.vietassistant.audio.AssistantTtsEngine
import vn.trolyai.vietassistant.util.SmartFilterOptions
import vn.trolyai.vietassistant.util.VietnameseTtsFilter
import java.util.Calendar
import java.util.concurrent.ConcurrentHashMap

class SmartNotificationListenerService : NotificationListenerService() {

    companion object {
        val pendingReplyActions = ConcurrentHashMap<String, Notification.Action>()
        @Volatile
        var lastReplyPackage: String? = null
        @Volatile
        var lastSenderName: String? = null
        var onNotificationSpeakRequest: ((pkg: String, appName: String, sender: String, rawContent: String, spokenPrompt: String) -> Unit)? = null
        @Volatile
        private var activeInstance: SmartNotificationListenerService? = null

        fun sendReplyToLatest(replyMessage: String): Boolean {
            val pkg = lastReplyPackage ?: return false
            return activeInstance?.sendVoiceReply(pkg, replyMessage) ?: false
        }

        fun sendReplyForPackage(packageNameOrId: String, replyMessage: String): Boolean {
            val instance = activeInstance ?: return false
            if (pendingReplyActions.containsKey(packageNameOrId)) {
                return instance.sendVoiceReply(packageNameOrId, replyMessage)
            }
            val matchedPkg = pendingReplyActions.keys.firstOrNull {
                it.contains(packageNameOrId, ignoreCase = true)
            } ?: lastReplyPackage ?: return false
            return instance.sendVoiceReply(matchedPkg, replyMessage)
        }
    }

    override fun onListenerConnected() {
        super.onListenerConnected()
        activeInstance = this
    }

    override fun onListenerDisconnected() {
        if (activeInstance === this) {
            activeInstance = null
        }
        super.onListenerDisconnected()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        // Không tự đọc thông báo nền của chính app Trợ Lý AI
        if (sbn.packageName == packageName) return
        val flags = sbn.notification.flags
        if ((flags and Notification.FLAG_GROUP_SUMMARY) != 0) return
        if ((flags and Notification.FLAG_ONGOING_EVENT) != 0) return

        val prefs = getSharedPreferences("assistant_prefs", MODE_PRIVATE)
        if (!prefs.getBoolean("assistant_enabled", true)) return

        val currentHour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)

        // 0. Kiểm tra chế độ Ngủ sâu qua đêm (tắt hoàn toàn đọc thông báo)
        if (prefs.getBoolean("deep_sleep_enabled", false)) {
            val start = prefs.getInt("deep_sleep_start_hour", 23)
            val end = prefs.getInt("deep_sleep_end_hour", 6)
            val inDeepSleep = if (start < end) {
                currentHour in start until end
            } else {
                currentHour >= start || currentHour < end
            }
            if (inDeepSleep) return
        }

        if (!prefs.getBoolean("notif_reader_enabled", true)) return

        // 1. Kiểm tra App có được tích chọn hay không
        val allowedApps = prefs.getStringSet("allowed_apps", null)
        if (allowedApps != null && !allowedApps.contains(sbn.packageName)) return

        // 2. Kiểm tra Bảng 24 giờ (00h -> 23h)
        val isHourChecked = prefs.getBoolean("hour_enabled_$currentHour", currentHour in 7..21)
        if (!isHourChecked) return

        // 3. Kiểm tra khung giờ im lặng nếu bật
        if (prefs.getBoolean("quiet_timer_enabled", false)) {
            val qStart = prefs.getInt("quiet_start_hour", 22)
            val qEnd = prefs.getInt("quiet_end_hour", 7)
            val inQuiet = if (qStart <= qEnd) {
                currentHour in qStart..qEnd
            } else {
                currentHour >= qStart || currentHour <= qEnd
            }
            if (inQuiet) return
        }

        val extras = sbn.notification.extras ?: return
        val sender = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim() ?: return
        val content = (extras.getCharSequence(Notification.EXTRA_BIG_TEXT)
            ?: extras.getCharSequence(Notification.EXTRA_TEXT))?.toString()?.trim() ?: ""
        if (content.isBlank()) return

        // Lưu RemoteInput Action để trả lời bằng giọng nói ngay sau khi đọc
        sbn.notification.actions?.firstOrNull { !it.remoteInputs.isNullOrEmpty() }?.let { action ->
            pendingReplyActions[sbn.packageName] = action
            lastReplyPackage = sbn.packageName
            lastSenderName = sender
        }

        val appLabel = try {
            packageManager.getApplicationLabel(
                packageManager.getApplicationInfo(sbn.packageName, 0)
            ).toString()
        } catch (_: Exception) {
            sbn.packageName
        }

        val senderOnly = prefs.getBoolean("sender_only_privacy", false)
        val askToReply = prefs.getBoolean("ask_to_reply", true)

        val filterOptions = SmartFilterOptions(
            punctuationPauses = prefs.getBoolean("filter_punctuation_pauses", true),
            formatCurrency = prefs.getBoolean("filter_format_currency", true),
            spellPhoneNumbers = prefs.getBoolean("filter_spell_phone_numbers", true),
            replaceLinks = prefs.getBoolean("filter_replace_links", true),
            translateEmojis = prefs.getBoolean("filter_translate_emojis", true),
            spellOtpCodes = prefs.getBoolean("filter_spell_otp_codes", true),
            summarizeLongMessages = prefs.getBoolean("filter_summarize_long", true)
        )

        val normalized = VietnameseTtsFilter.normalize(content, filterOptions, sender)
        val baseSpeech = when {
            senderOnly -> "Bạn có tin nhắn mới từ $appLabel của $sender"
            normalized.isLongMessage -> normalized.spokenText
            else -> "Thông báo từ $appLabel của $sender: ${normalized.spokenText}"
        }

        val finalPrompt = if (askToReply && !normalized.isLongMessage && pendingReplyActions.containsKey(sbn.packageName)) {
            "$baseSpeech. Bạn có muốn trả lời không?"
        } else {
            baseSpeech
        }

        // Nối trực tiếp với AssistantTtsEngine để đọc ngay cả khi màn hình tắt/app đóng
        AssistantTtsEngine.getInstance(applicationContext).speakWithPreferences(finalPrompt) {
            if (askToReply && prefs.getBoolean("driving_mode", false)) {
                val resumeIntent = Intent(applicationContext, AssistantForegroundService::class.java).apply {
                    action = AssistantForegroundService.ACTION_RESUME_LISTENING
                }
                applicationContext.startService(resumeIntent)
            }
        }

        // Đồng thời đẩy callback về MainActivity / WebView khi app đang mở
        onNotificationSpeakRequest?.invoke(sbn.packageName, appLabel, sender, content, finalPrompt)
    }

    fun sendVoiceReply(packageName: String, replyMessage: String): Boolean {
        val action = pendingReplyActions[packageName] ?: return false
        val remoteInputs = action.remoteInputs ?: return false
        val intent = Intent()
        val bundle = Bundle()
        for (input in remoteInputs) {
            bundle.putCharSequence(input.resultKey, replyMessage)
        }
        RemoteInput.addResultsToIntent(remoteInputs, intent, bundle)
        return try {
            action.actionIntent.send(this, 0, intent)
            pendingReplyActions.remove(packageName)
            true
        } catch (_: Exception) {
            false
        }
    }
}
