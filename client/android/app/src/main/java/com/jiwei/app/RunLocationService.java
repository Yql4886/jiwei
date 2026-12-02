package com.jiwei.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Looper;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * 跑步轨迹的前台服务。
 *
 * 为什么需要它：WebView 里的 navigator.geolocation 在页面进入后台/锁屏后会被系统冻结，
 * 跑步轨迹就断了。Android 允许「location 类型的前台服务 + while-in-use 定位权限」在后台继续收点，
 * 因此不需要申请 ACCESS_BACKGROUND_LOCATION（那个要用户去系统设置里选「始终允许」）。
 *
 * 三条针对性设计（对应真机上反馈的三个问题）：
 * 1. **精度**：只转发精度 ≤ GOOD_ACCURACY 的点；精度差时降频转发，避免抖动画出一团毛刺。
 * 2. **首点**：启动时立刻发一次 lastKnownLocation，页面不用干等第一次 GPS 定位。
 * 3. **防丢点**：原生侧自己缓存轨迹并定期落盘；WebView 被冻结期间的点可以在回到前台时补发（drain）。
 */
public class RunLocationService extends Service implements LocationListener {

    /** 定位回调（由 RunLocationPlugin 注入，转发给 JS） */
    public interface Listener {
        void onLocation(double latitude, double longitude, double accuracy, Double altitude, long timestamp);

        void onError(String message);
    }

    private static final String TAG = "JiweiRunLocation";
    private static final String CHANNEL_ID = "jiwei_run_tracking";
    private static final int NOTIFICATION_ID = 7311;
    /** 精度好于这个值（米）才认为可用于轨迹 */
    private static final float GOOD_ACCURACY = 50f;
    /** 精度差时两次转发的间隔（毫秒），避免高频抖动 */
    private static final long BAD_ACCURACY_INTERVAL_MS = 8000L;
    /** 落盘间隔（毫秒） */
    private static final long PERSIST_INTERVAL_MS = 10000L;
    private static final String PREFS = "jiwei_run_location";
    private static final String PREFS_KEY = "buffered_points";

    private static volatile Listener listener;
    private static volatile boolean running;

    /** 原生侧轨迹缓冲：WebView 冻结/进程被临时挂起时用来补点 */
    private static final List<double[]> BUFFER = new ArrayList<>();
    private static final Object BUFFER_LOCK = new Object();

    private LocationManager locationManager;
    private long lastEmitAt;
    private long lastPersistAt;

    public static void setListener(Listener next) {
        listener = next;
    }

    public static boolean isRunning() {
        return running;
    }

    /** 取出并清空缓冲（JSON 数组：[{lat,lon,acc,alt,t}]），供 JS 回到前台时补点 */
    public static String drainBuffered() {
        JSONArray array = new JSONArray();
        synchronized (BUFFER_LOCK) {
            for (double[] point : BUFFER) {
                try {
                    JSONObject item = new JSONObject();
                    item.put("latitude", point[0]);
                    item.put("longitude", point[1]);
                    item.put("accuracy", point[2]);
                    item.put("altitude", point[3]);
                    item.put("timestamp", (long) point[4]);
                    array.put(item);
                } catch (JSONException ignored) {
                    /* 单条失败不影响整体 */
                }
            }
            BUFFER.clear();
        }
        return array.toString();
    }

    public static void clearBuffer() {
        synchronized (BUFFER_LOCK) {
            BUFFER.clear();
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        locationManager = (LocationManager) getSystemService(LOCATION_SERVICE);
        createChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        startInForeground();
        requestUpdates();
        emitLastKnown();
        running = true;
        // 被系统回收后尽量重启（长距离跑步时避免轨迹中断）
        return START_STICKY;
    }

    private void startInForeground() {
        Notification notification = buildNotification();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    /**
     * 用运行时数据刷新常驻通知（「跑步记录中 · 2.34 公里 · 18:42」）。
     *
     * 为什么要有它：常驻通知如果永远写着同一句「正在记录跑步」，用户看到的就是一条噪音；
     * 把它变成实时数据面板，这条通知才有存在价值 —— Android 也把「用户能看见」当作
     * 前台服务能被允许在后台跑的前提。
     */
    public static void updateNotification(android.content.Context context, String text) {
        if (context == null || !running) return;
        try {
            NotificationManager manager =
                    (NotificationManager) context.getSystemService(NOTIFICATION_SERVICE);
            if (manager == null) return;
            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                    .setContentTitle("积微 · 正在记录跑步")
                    .setContentText(text)
                    .setSmallIcon(R.drawable.ic_stat_jiwei)
                    .setOngoing(true)
                    .setOnlyAlertOnce(true)
                    .setSilent(true)
                    .setPriority(NotificationCompat.PRIORITY_LOW)
                    .setContentIntent(openAppIntent(context));
            manager.notify(NOTIFICATION_ID, builder.build());
        } catch (Exception e) {
            Log.w(TAG, "update notification failed", e);
        }
    }

    /** 点通知回到 App（没有这个，常驻通知就是一条"点了没反应"的死链） */
    private static android.app.PendingIntent openAppIntent(android.content.Context context) {
        Intent launch = context.getPackageManager()
                .getLaunchIntentForPackage(context.getPackageName());
        if (launch == null) launch = new Intent(context, MainActivity.class);
        launch.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                ? android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE
                : android.app.PendingIntent.FLAG_UPDATE_CURRENT;
        return android.app.PendingIntent.getActivity(
                context, 0, launch, flags);
    }

    private void requestUpdates() {
        if (locationManager == null) {
            emitError("系统定位服务不可用");
            return;
        }
        try {
            if (locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                // minDistance 0：只要系统给出新定位就收，精度过滤在 onLocationChanged 里做
                locationManager.requestLocationUpdates(
                        LocationManager.GPS_PROVIDER, 1000L, 0f, this, Looper.getMainLooper());
            }
            if (locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                locationManager.requestLocationUpdates(
                        LocationManager.NETWORK_PROVIDER, 3000L, 5f, this, Looper.getMainLooper());
            }
            if (!locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)
                    && !locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                emitError("系统定位已关闭，轨迹会中断");
            }
        } catch (SecurityException e) {
            emitError("缺少定位权限");
        } catch (Exception e) {
            Log.w(TAG, "requestLocationUpdates failed", e);
            emitError("定位启动失败：" + e.getClass().getSimpleName());
        }
    }

    /** 立刻发一次上一次已知位置：页面不用干等首次 GPS 定位才有第一个点 */
    private void emitLastKnown() {
        if (locationManager == null) return;
        try {
            Location last = locationManager.getLastKnownLocation(LocationManager.GPS_PROVIDER);
            if (last == null) {
                last = locationManager.getLastKnownLocation(LocationManager.NETWORK_PROVIDER);
            }
            if (last != null) forward(last, true);
        } catch (SecurityException ignored) {
            /* 没权限时由 requestUpdates 报错 */
        } catch (Exception ignored) {
            /* 某些机型会抛非法参数，忽略 */
        }
    }

    @Override
    public void onLocationChanged(Location location) {
        forward(location, false);
    }

    private void forward(Location location, boolean isLastKnown) {
        if (location == null) return;
        Listener target = listener;
        if (target == null) return;

        float accuracy = location.hasAccuracy() ? location.getAccuracy() : -1f;
        long now = System.currentTimeMillis();

        // 精度过滤：好点全收；差点降速收（否则轨迹是毛刺）
        if (!isLastKnown && accuracy > GOOD_ACCURACY && now - lastEmitAt < BAD_ACCURACY_INTERVAL_MS) {
            return;
        }
        lastEmitAt = now;

        Double altitude = location.hasAltitude() ? location.getAltitude() : null;
        long timestamp = location.getTime() > 0 ? location.getTime() : now;

        bufferPoint(location.getLatitude(), location.getLongitude(), accuracy, altitude, timestamp);
        persistIfDue();

        try {
            target.onLocation(location.getLatitude(), location.getLongitude(), accuracy, altitude, timestamp);
        } catch (Exception e) {
            Log.w(TAG, "forward location failed", e);
        }
    }

    private void bufferPoint(double lat, double lon, float accuracy, Double altitude, long timestamp) {
        synchronized (BUFFER_LOCK) {
            BUFFER.add(new double[] { lat, lon, accuracy, altitude == null ? Double.NaN : altitude, timestamp });
            // 上限 20000 点，和 JS 侧 MAX_POINTS 对齐，避免长距离跑步吃满内存
            if (BUFFER.size() > 20000) {
                BUFFER.subList(0, BUFFER.size() - 20000).clear();
            }
        }
    }

    private void persistIfDue() {
        long now = System.currentTimeMillis();
        if (now - lastPersistAt < PERSIST_INTERVAL_MS) return;
        lastPersistAt = now;
        try {
            String payload = drainBuffered();
            SharedPreferences prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
            prefs.edit().putString(PREFS_KEY, payload).apply();
        } catch (Exception e) {
            Log.w(TAG, "persist buffer failed", e);
        }
    }

    /** App 被系统杀掉后重启时把上次未补发的点捞回来 */
    public static String readPersisted(android.content.Context context) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS, android.content.Context.MODE_PRIVATE);
            String value = prefs.getString(PREFS_KEY, "[]");
            return value == null ? "[]" : value;
        } catch (Exception e) {
            return "[]";
        }
    }

    public static void clearPersisted(android.content.Context context) {
        try {
            context.getSharedPreferences(PREFS, android.content.Context.MODE_PRIVATE)
                    .edit().remove(PREFS_KEY).apply();
        } catch (Exception ignored) {
            /* 忽略 */
        }
    }

    @Override
    public void onProviderDisabled(String provider) {
        if (LocationManager.GPS_PROVIDER.equals(provider)) {
            emitError("GPS 被关闭，轨迹会中断");
        }
    }

    @Override
    public void onProviderEnabled(String provider) {
        /* 恢复后无需特别处理：requestLocationUpdates 仍然有效 */
    }

    @Override
    public void onStatusChanged(String provider, int status, Bundle extras) {
        /* 已废弃，保留以兼容旧 API */
    }

    private void emitError(String message) {
        Listener target = listener;
        if (target != null) {
            try {
                target.onError(message);
            } catch (Exception ignored) {
                /* 回调异常不能影响服务 */
            }
        }
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (manager == null) return;
        NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID, "跑步记录", NotificationManager.IMPORTANCE_LOW);
        channel.setDescription("跑步时在后台持续记录轨迹");
        channel.setShowBadge(false);
        manager.createNotificationChannel(channel);
    }

    private Notification buildNotification() {
        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("积微 · 正在记录跑步")
                .setContentText("即使关掉屏幕，也会继续记录轨迹")
                .setSmallIcon(R.drawable.ic_stat_jiwei)
                .setOngoing(true)
                .setSilent(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setContentIntent(openAppIntent(this))
                .build();
    }

    @Override
    public void onDestroy() {
        running = false;
        persistIfDue();
        if (locationManager != null) {
            try {
                locationManager.removeUpdates(this);
            } catch (Exception ignored) {
                /* 忽略 */
            }
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
