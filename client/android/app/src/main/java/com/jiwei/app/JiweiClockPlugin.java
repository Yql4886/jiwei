package com.jiwei.app;

import android.os.SystemClock;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 计时用的单调时钟。
 *
 * 为什么必须走原生：WebView 里只有 `Date.now()` 是「绝对时间」，用户手动改系统时间、
 * 跨时区、NTP 校时都会让它跳变，番茄钟的倒计时就会突然少几分钟或者多出半小时。
 *
 * `SystemClock.elapsedRealtime()` 是**自设备开机起的毫秒数**：
 * - 不受改系统时间 / 时区 / 校时影响；
 * - 跨页面刷新有效（同一个进程或不同进程都基于同一个开机时刻）；
 * - 设备重启会归零 —— 所以 Web 层同时保存了墙钟截止时刻，重启后按墙钟恢复。
 *
 * 这个插件只有 40 行，刻意不引入额外依赖，也不做任何权限申请。
 */
@CapacitorPlugin(name = "JiweiClock")
public class JiweiClockPlugin extends Plugin {

    @PluginMethod
    public void elapsedRealtime(PluginCall call) {
        JSObject result = new JSObject();
        result.put("ms", SystemClock.elapsedRealtime());
        call.resolve(result);
    }

    /** 开机以来的毫秒数（有的机型 elapsedRealtime 不含深睡，这里给出两个值供排查） */
    @PluginMethod
    public void uptime(PluginCall call) {
        JSObject result = new JSObject();
        result.put("elapsed", SystemClock.elapsedRealtime());
        result.put("uptime", SystemClock.uptimeMillis());
        result.put("deepSleep", SystemClock.elapsedRealtime() - SystemClock.uptimeMillis());
        call.resolve(result);
    }
}
