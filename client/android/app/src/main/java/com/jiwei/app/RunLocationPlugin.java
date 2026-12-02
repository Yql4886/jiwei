package com.jiwei.app;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 后台定位插件：让跑步轨迹在锁屏/切后台时继续记录。
 *
 * 权限策略：**不在这里弹权限框**。定位权限由 WebView 的 navigator.geolocation 先触发
 * （Capacitor 会桥接到系统运行时授权，普通用户更熟悉那个弹窗），这里只做校验并给出明确错误。
 *
 * 另外暴露三件真机上必需的能力：
 * - `isLocationEnabled` / `openLocationSettings`：系统定位关着时引导用户去打开（而不是干等）
 * - `isIgnoringBatteryOptimizations` / `requestIgnoreBatteryOptimizations`：国产 ROM 常把后台进程杀掉，
 *   加入电池优化白名单是保住前台服务最有效的一步
 * - `drain`：取回原生侧缓存的轨迹点，补上 WebView 被冻结期间漏掉的点
 */
@CapacitorPlugin(name = "RunLocation")
public class RunLocationPlugin extends Plugin {

    @PluginMethod
    public void start(PluginCall call) {
        if (!hasLocationPermission()) {
            call.reject("缺少定位权限，请先在页面里允许定位");
            return;
        }
        LocationManager manager = (LocationManager) getContext().getSystemService(android.content.Context.LOCATION_SERVICE);
        if (manager != null
                && !manager.isProviderEnabled(LocationManager.GPS_PROVIDER)
                && !manager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
            call.reject("系统定位已关闭");
            return;
        }

        RunLocationService.setListener(new RunLocationService.Listener() {
            @Override
            public void onLocation(double latitude, double longitude, double accuracy, Double altitude, long timestamp) {
                JSObject payload = new JSObject();
                payload.put("latitude", latitude);
                payload.put("longitude", longitude);
                payload.put("accuracy", accuracy);
                if (altitude != null) payload.put("altitude", altitude);
                payload.put("timestamp", timestamp);
                notifyListeners("location", payload);
            }

            @Override
            public void onError(String message) {
                JSObject payload = new JSObject();
                payload.put("message", message);
                notifyListeners("error", payload);
            }
        });

        Intent intent = new Intent(getContext(), RunLocationService.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            getContext().startForegroundService(intent);
        } else {
            getContext().startService(intent);
        }

        JSObject result = new JSObject();
        result.put("tracking", true);
        call.resolve(result);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), RunLocationService.class));
        RunLocationService.setListener(null);
        RunLocationService.clearBuffer();
        RunLocationService.clearPersisted(getContext());
        call.resolve();
    }

    /** 页面重新可见时用来校正 UI 状态（例如服务被系统重启） */
    @PluginMethod
    public void isTracking(PluginCall call) {
        JSObject result = new JSObject();
        result.put("tracking", RunLocationService.isRunning());
        call.resolve(result);
    }

    /**
     * 刷新常驻通知的正文，例如「2.34 公里 · 18:42」。
     * 页面每 5 秒左右推一次；服务没在跑时什么也不做。
     */
    @PluginMethod
    public void updateNotice(PluginCall call) {
        String text = call.getString("text", "");
        if (text != null && !text.isEmpty()) {
            RunLocationService.updateNotification(getContext(), text);
        }
        call.resolve();
    }

    /** 系统定位开关状态：关着时轨迹不可能准，要先引导用户打开 */
    @PluginMethod
    public void isLocationEnabled(PluginCall call) {
        boolean enabled = false;
        try {
            LocationManager manager = (LocationManager) getContext().getSystemService(android.content.Context.LOCATION_SERVICE);
            enabled = manager != null && manager.isLocationEnabled();
        } catch (Exception ignored) {
            /* 极旧系统没有 isLocationEnabled，按不可用处理 */
        }
        JSObject result = new JSObject();
        result.put("enabled", enabled);
        call.resolve(result);
    }

    /** 跳到「定位服务」系统设置页 */
    @PluginMethod
    public void openLocationSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("无法打开系统定位设置");
        }
    }

    @PluginMethod
    public void isIgnoringBatteryOptimizations(PluginCall call) {
        boolean ignoring = true;
        try {
            PowerManager power = (PowerManager) getContext().getSystemService(android.content.Context.POWER_SERVICE);
            ignoring = power != null && power.isIgnoringBatteryOptimizations(getContext().getPackageName());
        } catch (Exception ignored) {
            /* 拿不到时按已放行处理，避免反复打扰 */
        }
        JSObject result = new JSObject();
        result.put("ignoring", ignoring);
        call.resolve(result);
    }

    /** 弹出系统的「允许忽略电池优化」对话框（一次性授权，之后后台更不容易被杀） */
    @PluginMethod
    public void requestIgnoreBatteryOptimizations(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            call.resolve();
            return;
        }
        try {
            Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
            intent.setData(Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            try {
                Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(fallback);
                call.resolve();
            } catch (Exception fatal) {
                call.reject("无法打开电池优化设置");
            }
        }
    }

    /** 取回原生侧缓存的轨迹点（WebView 被冻结期间漏掉的），返回 JSON 字符串 */
    @PluginMethod
    public void drain(PluginCall call) {
        String buffered = RunLocationService.drainBuffered();
        if (buffered.equals("[]")) {
            // 内存里没有时，尝试上次进程被杀前落盘的那一份
            buffered = RunLocationService.readPersisted(getContext());
            RunLocationService.clearPersisted(getContext());
        }
        JSObject result = new JSObject();
        result.put("points", buffered);
        call.resolve(result);
    }

    private boolean hasLocationPermission() {
        boolean fine = ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION)
                == PackageManager.PERMISSION_GRANTED;
        boolean coarse = ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_COARSE_LOCATION)
                == PackageManager.PERMISSION_GRANTED;
        return fine || coarse;
    }
}
