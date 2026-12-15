package com.studypad.app;

import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;

public class MainActivity extends BridgeActivity {
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private boolean ttsFailed = false;
    private String pending = null;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                int r = tts.setLanguage(Locale.US);
                ttsReady = (r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED);
                if (!ttsReady) ttsFailed = true;
                if (ttsReady && pending != null) {
                    tts.speak(pending, TextToSpeech.QUEUE_FLUSH, null, "studypad");
                    pending = null;
                }
            } else {
                ttsFailed = true;
            }
        });
        // WebView 里的 speechSynthesis 常常不可用，暴露一个原生桥给页面调用。
        // 时机：super.onCreate 里已经 loadUrl 过一次，所以注入后需要 reload 才能让页面看到接口。
        WebView webView = getBridge().getWebView();
        webView.addJavascriptInterface(this, "AndroidTTS");
        webView.post(() -> webView.reload());
    }

    @JavascriptInterface
    public void speak(String text) {
        if (text == null || text.isEmpty()) return;
        if (!ttsReady) { pending = text; return; }
        tts.stop();
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "studypad");
    }

    @JavascriptInterface
    public boolean available() {
        return ttsReady;
    }

    @JavascriptInterface
    public boolean failed() {
        return ttsFailed;
    }

    @Override
    public void onDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        super.onDestroy();
    }
}
