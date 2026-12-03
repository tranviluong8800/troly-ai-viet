package vn.trolyai.vietassistant.util

import java.util.Locale

data class NormalizedSpeechResult(
    val spokenText: String,
    val fullSpokenText: String,
    val isLongMessage: Boolean
)

data class SmartFilterOptions(
    val punctuationPauses: Boolean = true,
    val formatCurrency: Boolean = true,
    val spellPhoneNumbers: Boolean = true,
    val replaceLinks: Boolean = true,
    val translateEmojis: Boolean = true,
    val spellOtpCodes: Boolean = true,
    val summarizeLongMessages: Boolean = true
)

object VietnameseTtsFilter {
    private val digitWords = mapOf(
        '0' to "không", '1' to "một", '2' to "hai", '3' to "ba", '4' to "bốn",
        '5' to "năm", '6' to "sáu", '7' to "bảy", '8' to "tám", '9' to "chín"
    )
    private val emojiWords = linkedMapOf(
        "😂" to " cười ", "❤️" to " thả tim ", "😡" to " tức giận ",
        "😭" to " khóc ", "👍" to " thích ", "🙏" to " cảm ơn "
    )

    fun normalize(
        rawText: String,
        options: SmartFilterOptions = SmartFilterOptions(),
        sender: String = "người gửi"
    ): NormalizedSpeechResult {
        var text = rawText.trim()
        if (text.isEmpty()) return NormalizedSpeechResult("", "", false)

        text = Regex("bạn nhận được", RegexOption.IGNORE_CASE).replace(text, "Bạn vừa nhận được")
        if (options.replaceLinks) {
            text = Regex("https?://\\S+|www\\.\\S+", RegexOption.IGNORE_CASE).replace(text, ", có kèm đường link, ")
        }
        if (options.translateEmojis) {
            for ((emoji, word) in emojiWords) text = text.replace(emoji, word)
        }
        if (options.spellOtpCodes) {
            text = Regex("(?:mã\\s*otp|otp)\\s*(?:là|:)?\\s*(\\d{4,8})", RegexOption.IGNORE_CASE).replace(text) { m ->
                "mã OTP là \${m.groupValues[1].map { digitWords[it] ?: it.toString() }.joinToString(", ")}"
            }
        }
        if (options.spellPhoneNumbers) {
            text = Regex("(?:\\+84|0)(?:[\\s.-]?\\d){8,10}").replace(text) { m ->
                var digits = m.value.replace(Regex("\\\\D"), "")
                if (digits.startsWith("84") && digits.length >= 10) digits = "0" + digits.substring(2)
                digits.map { digitWords[it] ?: it.toString() }.joinToString(", ")
            }
        }
        if (options.formatCurrency) {
            text = Regex("(\\d{1,3}(?:[.,]\\d{3})+|\\d+)\\s*(đồng|vnđ|vnd|đ)", RegexOption.IGNORE_CASE).replace(text) { m ->
                val amount = m.groupValues[1].replace(Regex("[.,]"), "").toLongOrNull() ?: return@replace m.value
                formatVietnameseNumber(amount)
            }
        }

        val fullSpoken = text.replace(Regex("\\s+"), " ").trim()
        val isLongMessage = rawText.trim().length > 120
        val spoken = if (options.summarizeLongMessages && isLongMessage) {
            "Tin nhắn dài từ \${sender.lowercase(Locale.getDefault())}, bạn có muốn nghe hết không?"
        } else fullSpoken

        return NormalizedSpeechResult(spoken, fullSpoken, isLongMessage)
    }

    private fun formatVietnameseNumber(value: Long): String {
        if (value == 0L) return "không đồng"
        val parts = mutableListOf<String>()
        var rem = value
        if (rem >= 1_000_000_000L) { parts.add("\${rem / 1_000_000_000L} tỷ"); rem %= 1_000_000_000L }
        if (rem >= 1_000_000L) { parts.add("\${rem / 1_000_000L} triệu"); rem %= 1_000_000L }
        if (rem >= 1_000L) { parts.add("\${rem / 1_000L} nghìn"); rem %= 1_000L }
        if (rem > 0L) parts.add(rem.toString())
        return "\${parts.joinToString(" ")} đồng"
    }
}
