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
        '0' to "không",
        '1' to "một",
        '2' to "hai",
        '3' to "ba",
        '4' to "bốn",
        '5' to "năm",
        '6' to "sáu",
        '7' to "bảy",
        '8' to "tám",
        '9' to "chín"
    )

    private val emojiWords = linkedMapOf(
        "😂" to " cười ",
        "🤣" to " cười lớn ",
        "❤️" to " thả tim ",
        "❤" to " thả tim ",
        "♥️" to " thả tim ",
        "😍" to " yêu thích ",
        "🥰" to " dễ thương ",
        "😡" to " tức giận ",
        "😭" to " khóc ",
        "😢" to " buồn ",
        "👍" to " thích ",
        "🙏" to " cảm ơn ",
        "🎉" to " chúc mừng ",
        "🔥" to " tuyệt vời "
    )

    fun normalize(
        rawText: String,
        options: SmartFilterOptions = SmartFilterOptions(),
        sender: String = "người gửi"
    ): NormalizedSpeechResult {
        var text = rawText.trim()
        if (text.isEmpty()) {
            return NormalizedSpeechResult("", "", false)
        }

        // 1. Sửa cách ngắt câu tự nhiên
        text = Regex("bạn nhận được", RegexOption.IGNORE_CASE).replace(text, "Bạn vừa nhận được")

        // 2. Thay link URL dài
        if (options.replaceLinks) {
            text = Regex("https?://\\S+|www\\.\\S+", RegexOption.IGNORE_CASE)
                .replace(text, ", có kèm đường link, ")
        }

        // 3. Chuyển đổi Emoji sang chữ
        if (options.translateEmojis) {
            for ((emoji, word) in emojiWords) {
                text = text.replace(emoji, word)
            }
        }

        // 4. Đọc từng chữ số cho mã OTP
        if (options.spellOtpCodes) {
            val otpRegex = Regex("(?:mã\\s*otp|otp)\\s*(?:là|:)?\\s*(\\d{4,8})", RegexOption.IGNORE_CASE)
            text = otpRegex.replace(text) { match ->
                val digits = match.groupValues[1]
                "mã OTP là ${spellDigits(digits, ", ")}"
            }
        }

        // 5. Đọc từng số cho số điện thoại Việt Nam
        if (options.spellPhoneNumbers) {
            val phoneRegex = Regex("(?:\\+84|0)(?:[\\s.-]?\\d){8,10}")
            text = phoneRegex.replace(text) { match ->
                var digits = match.value.replace(Regex("\\D"), "")
                if (digits.startsWith("84") && digits.length >= 10) {
                    digits = "0" + digits.substring(2)
                }
                spellDigits(digits, ", ")
            }
        }

        // 6. Chuẩn hóa số tiền VNĐ (5.000.000đ -> 5 triệu đồng)
        if (options.formatCurrency) {
            val currencyRegex = Regex("(\\d{1,3}(?:[.,]\\d{3})+|\\d+)\\s*(đồng|vnđ|vnd|đ)", RegexOption.IGNORE_CASE)
            text = currencyRegex.replace(text) { match ->
                val rawDigits = match.groupValues[1].replace(Regex("[.,]"), "")
                val amount = rawDigits.toLongOrNull() ?: return@replace match.value
                formatVietnameseNumber(amount, true)
            }

            val kRegex = Regex("\\b(\\d{1,4})k\\b", RegexOption.IGNORE_CASE)
            text = kRegex.replace(text) { match ->
                val num = match.groupValues[1].toLongOrNull() ?: return@replace match.value
                "$num nghìn đồng"
            }
        }

        // 7. Ngắt nhịp dấu câu
        if (options.punctuationPauses) {
            text = text
                .replace(Regex("\\s*[;:]\\s*"), ", ")
                .replace(Regex("\\s*\\.\\s*"), ". ")
                .replace(Regex("\\s*!\\s*"), "! ")
                .replace(Regex("\\s*\\?\\s*"), "? ")
        }

        val fullSpoken = text.replace(Regex("\\s+"), " ").trim()
        val isLongMessage = rawText.trim().length > 120

        val spoken = if (options.summarizeLongMessages && isLongMessage) {
            "Tin nhắn dài từ ${sender.lowercase(Locale.getDefault()).replaceFirstChar { it.uppercase() }}, bạn có muốn nghe hết không?"
        } else {
            fullSpoken
        }

        return NormalizedSpeechResult(
            spokenText = spoken,
            fullSpokenText = fullSpoken,
            isLongMessage = isLongMessage
        )
    }

    private fun spellDigits(digits: String, separator: String): String {
        return digits.map { ch -> digitWords[ch] ?: ch.toString() }.joinToString(separator)
    }

    private fun formatVietnameseNumber(value: Long, includeUnit: Boolean): String {
        if (value == 0L) return if (includeUnit) "không đồng" else "không"
        val parts = mutableListOf<String>()
        var rem = value
        if (rem >= 1_000_000_000L) {
            parts.add("${rem / 1_000_000_000L} tỷ")
            rem %= 1_000_000_000L
        }
        if (rem >= 1_000_000L) {
            parts.add("${rem / 1_000_000L} triệu")
            rem %= 1_000_000L
        }
        if (rem >= 1_000L) {
            parts.add("${rem / 1_000L} nghìn")
            rem %= 1_000L
        }
        if (rem > 0L) {
            parts.add(rem.toString())
        }
        val joined = parts.joinToString(" ")
        return if (includeUnit) "$joined đồng" else joined
    }
}
