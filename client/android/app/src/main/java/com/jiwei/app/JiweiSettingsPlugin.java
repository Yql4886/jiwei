package com.jiwei.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 跳到系统里「这个 App 自己」的设置页。
 *
 * 为什么需要它：Capacitor 的 LocalNotifications 只提供「精确闹钟」设置页
 * （`changeExactNotificationSetting`），**没有**「应用通知设置」。于是通知被关掉时，
 * 页面拿它当「去开启」用 —— Android 11 上没有这个页面，点了什么都不发生，
 * 用户永远开不了通知（真机测试 P0-01）。
 *
 * 这里的两个入口都是**明确的系统 Intent**，不依赖插件：
 * - 通知：ACTION_APP_NOTIFICATION_SETTINGS（API 26+）。API 24/25 用旧的
 *   `android.settings.APP_NOTIFICATION_SETTINGS` + app_package/app_uid 兼容。
 * - 兜底：ACTION_APPLICATION_DETAILS_SETTINGS，任何版本都能落到应用详情页。
 */
@CapacitorPlugin(name = "JiweiSettings")
public class JiweiSettingsPlugin extends Plugin {

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            boolean opened = tryOpenNotificationSettings();
            if (!opened) opened = tryOpenAppDetails();
            JSObject result = new JSObject();
            result.put("opened", opened);
            call.resolve(result);
        });
    }

    @PluginMethod
    public void openAppDetailsSettings(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            boolean opened = tryOpenAppDetails();
            JSObject result = new JSObject();
            result.put("opened", opened);
            call.resolve(result);
        });
    }

    /** 系统定位总开关（「位置信息」页），不是本 App 的权限页 */
    @PluginMethod
    public void openLocationSettings(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            boolean opened = false;
            try {
                Intent intent = new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                opened = true;
            } catch (Exception ignored) {
                opened = tryOpenAppDetails();
            }
            JSObject result = new JSObject();
            result.put("opened", opened);
            call.resolve(result);
        });
    }

    private boolean tryOpenNotificationSettings() {
        String pkg = getContext().getPackageName();
        try {
            Intent intent;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                intent.putExtra(Settings.EXTRA_APP_PACKAGE, pkg);
            } else {
                // Android 7.x 没有 ACTION_APP_NOTIFICATION_SETTINGS 常量语义，用字符串
                intent = new Intent("android.settings.APP_NOTIFICATION_SETTINGS");
                intent.putExtra("app_package", pkg);
                intent.putExtra("app_uid", getContext().getApplicationInfo().uid);
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    private boolean tryOpenAppDetails() {
        try {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intent.setData(Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }
}
