# Keep WebView JavascriptInterface methods
-keepclassmembers class vn.trolyai.vietassistant.MainActivity$AssistantJsBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
