package com.studypad.app;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Locale;

public class MainActivity extends BridgeActivity {
    private static final int REQ_RECORD_AUDIO = 9001;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private boolean ttsFailed = false;
    private String pending = null;
    private SpeechRecognizer recognizer;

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
        tts.setSpeechRate(1.0f);
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "studypad");
    }

    @JavascriptInterface
    public void speakSlow(String text) {
        if (text == null || text.isEmpty()) return;
        if (!ttsReady) { pending = text; return; }
        tts.stop();
        tts.setSpeechRate(0.6f);
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "studypad");
    }

    // ---------- 发音跟读：系统语音识别 ----------
    @JavascriptInterface
    public boolean pronAvailable() {
        try {
            return SpeechRecognizer.isRecognitionAvailable(this);
        } catch (Exception e) {
            return false;
        }
    }

    @JavascriptInterface
    public void pronListen() {
        runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= 23
                    && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_RECORD_AUDIO);
                return;
            }
            startPronRecognizer();
        });
    }

    @JavascriptInterface
    public void pronStop() {
        runOnUiThread(() -> {
            if (recognizer != null) {
                try { recognizer.stopListening(); } catch (Exception ignored) {}
            }
        });
    }

    @JavascriptInterface
    public void pronCancel() {
        runOnUiThread(() -> {
            if (recognizer != null) {
                try { recognizer.cancel(); } catch (Exception ignored) {}
            }
            releasePronRecognizer();
        });
    }

    private void releasePronRecognizer() {
        if (recognizer != null) {
            try { recognizer.destroy(); } catch (Exception ignored) {}
            recognizer = null;
        }
    }

    private void startPronRecognizer() {
        try {
            if (recognizer != null) {
                try { recognizer.cancel(); } catch (Exception ignored) {}
                recognizer.destroy();
                recognizer = null;
            }
            if (!SpeechRecognizer.isRecognitionAvailable(this)) {
                callPronError("unavailable");
                return;
            }
            recognizer = SpeechRecognizer.createSpeechRecognizer(this);
            recognizer.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle params) {}
                @Override public void onBeginningOfSpeech() {}
                @Override public void onRmsChanged(float rmsdB) {}
                @Override public void onBufferReceived(byte[] buffer) {}
                @Override public void onEndOfSpeech() {}
                @Override public void onPartialResults(Bundle partialResults) {}
                @Override public void onEvent(int eventType, Bundle params) {}

                @Override
                public void onResults(Bundle results) {
                    ArrayList<String> list = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    StringBuilder sb = new StringBuilder("[");
                    if (list != null) {
                        for (int i = 0; i < list.size(); i++) {
                            if (i > 0) sb.append(",");
                            sb.append(org.json.JSONObject.quote(list.get(i)));
                        }
                    }
                    sb.append("]");
                    callPronResult("{\"texts\":" + sb + "}");
                    releasePronRecognizer();
                }

                @Override
                public void onError(int error) {
                    callPronError("speech-" + error);
                    releasePronRecognizer();
                }
            });
            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US");
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "en-US");
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
            recognizer.startListening(intent);
        } catch (Exception e) {
            callPronError("native");
        }
    }

    private void callPronResult(String json) {
        WebView w = getBridge() == null ? null : getBridge().getWebView();
        if (w == null) return;
        final String js = "(function(){try{if(window.__pronResult)window.__pronResult(" + json + ")}catch(e){}})()";
        w.post(() -> w.evaluateJavascript(js, null));
    }

    private void callPronError(String code) {
        WebView w = getBridge() == null ? null : getBridge().getWebView();
        if (w == null) return;
        final String js = "(function(){try{if(window.__pronError)window.__pronError(" + org.json.JSONObject.quote(code) + ")}catch(e){}})()";
        w.post(() -> w.evaluateJavascript(js, null));
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_RECORD_AUDIO) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                startPronRecognizer();
            } else {
                callPronError("permission");
            }
        }
    }

    @JavascriptInterface
    public boolean available() {
        return ttsReady;
    }

    @JavascriptInterface
    public boolean failed() {
        return ttsFailed;
    }

    @JavascriptInterface
    public void openUrl(String url) {
        if (url == null || url.isEmpty()) return;
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception ignored) {}
    }

    // 把备份文本交给系统分享面板（可选存到文件/笔记，或发给其他设备）
    @JavascriptInterface
    public void shareText(String title, String text) {
        if (text == null || text.isEmpty()) return;
        try {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_SUBJECT, title == null ? "" : title);
            i.putExtra(Intent.EXTRA_TEXT, text);
            Intent c = Intent.createChooser(i, title == null ? "分享" : title);
            c.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(c);
        } catch (Exception ignored) {}
    }

    @JavascriptInterface
    public String versionName() {
        try {
            PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
            return pi.versionName == null ? "" : pi.versionName;
        } catch (Exception e) {
            return "";
        }
    }

    @JavascriptInterface
    public int versionCode() {
        try {
            PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
            if (android.os.Build.VERSION.SDK_INT >= 28) return (int) pi.getLongVersionCode();
            return pi.versionCode;
        } catch (Exception e) {
            return 0;
        }
    }

    @Override
    public void onBackPressed() {
        WebView webView = getBridge() == null ? null : getBridge().getWebView();
        if (webView == null) {
            systemBack();
            return;
        }
        webView.evaluateJavascript(
            "(function(){try{return window.__mozhiBack ? String(window.__mozhiBack()) : 'false'}catch(e){return 'false'}})()",
            value -> {
                if (value != null && value.contains("true")) return;
                systemBack();
            }
        );
    }

    @SuppressWarnings("deprecation")
    private void systemBack() {
        super.onBackPressed();
    }

    @Override
    public void onDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        super.onDestroy();
    }
    // 给发音跟读下载标准发音音频（返回 base64；失败返回空字符串）
    @JavascriptInterface
    public String fetchBase64(String urlStr) {
        HttpURLConnection conn = null;
        InputStream in = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(4000);
            conn.setReadTimeout(6000);
            conn.setRequestProperty("User-Agent", "Mozilla/5.0");
            in = conn.getInputStream();
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n, total = 0;
            while ((n = in.read(buf)) > 0) {
                total += n;
                if (total > 3 * 1024 * 1024) return "";
                bos.write(buf, 0, n);
            }
            return android.util.Base64.encodeToString(bos.toByteArray(), android.util.Base64.NO_WRAP);
        } catch (Exception e) {
            return "";
        } finally {
            try { if (in != null) in.close(); } catch (Exception ignored) {}
            if (conn != null) conn.disconnect();
        }
    }
}
