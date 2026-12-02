package com.jiwei.app;

import android.speech.tts.TextToSpeech;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Locale;

/**
 * 朗读单词/句子。
 *
 * 为什么必须走原生：Android WebView **不实现** Web Speech API —— 页面里调用
 * `speechSynthesis.speak()` 不会报错，但一点声音都没有。这是「词典点喇叭没声音」的根因。
 */
@CapacitorPlugin(name = "Speak")
public class SpeakPlugin extends Plugin {

    private TextToSpeech tts;
    private boolean ready;
    private boolean initFailed;
    private String pendingText;

    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), status -> {
            ready = status == TextToSpeech.SUCCESS;
            /* 初始化失败要记下来：以前这里默默 return，页面拿到 resolve 以为念了，
               实际一点声音都没有（P1-01 的「静默失败」）。 */
            initFailed = !ready;
            if (!ready) return;
            tts.setLanguage(Locale.US);
            tts.setSpeechRate(0.95f);
            if (pendingText != null) {
                speakNow(pendingText);
                pendingText = null;
            }
        });
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        text = text == null ? "" : text.trim();
        if (text.isEmpty()) {
            call.reject("text 不能为空");
            return;
        }
        String lang = call.getString("lang", "en-US");

        if (initFailed || tts == null) {
            call.reject("系统没有可用的语音引擎");
            return;
        }

        if (!ready) {
            // TTS 引擎还在初始化（首次调用常见）：记下来，就绪后自动朗读
            pendingText = text;
            call.resolve();
            return;
        }
        try {
            int result = tts.setLanguage(lang.startsWith("zh") ? Locale.SIMPLIFIED_CHINESE : Locale.US);
            if (result == TextToSpeech.LANG_MISSING_DATA || result == TextToSpeech.LANG_NOT_SUPPORTED) {
                call.reject("系统缺少对应语音包");
                return;
            }
        } catch (Exception ignored) {
            /* 语言包缺失时保持默认 */
        }
        if (!speakNow(text)) {
            call.reject("语音引擎播放失败");
            return;
        }
        call.resolve();
    }

    /** 返回是否真的交给引擎播了 */
    private boolean speakNow(String text) {
        try {
            return tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "jiwei-speak")
                == TextToSpeech.SUCCESS;
        } catch (Exception ignored) {
            return false;
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        pendingText = null;
        if (tts != null) tts.stop();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }
    }
}
