package com.xiao.plan;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.concurrent.TimeUnit;

/**
 * 原生通知调度核心：读取 Preferences 中的调度 JSON，
 * 用 AlarmManager.setAlarmClock() 精确唤醒，通过全屏通知弹出 ReminderActivity。
 */
public class ScheduleManager {
    private static final String TAG = "AlarmFix";
    public static final String CHANNEL_ID = "alarm_full_screen";
    public static final String PREFS_KEY = "xiao_schedule";
    public static final String IDS_KEY = "xiao_scheduled_ids";
    private static final String PREFS_NAME = "CapacitorStorage";
    private static final String ALARM_ACTION = "com.xiao.plan.ALARM";
    public static final String TAP_ACTION = "com.xiao.plan.TAP_NOTIFICATION";

    public static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID, "全屏闹钟提醒", NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("计划时间段到期全屏闹钟提醒");
            channel.enableVibration(true);
            channel.enableLights(true);
            channel.setShowBadge(true);
            channel.setBypassDnd(true);
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(channel);
        }
    }

    public static boolean canUseFullScreen(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            return nm != null && nm.canUseFullScreenIntent();
        }
        return true;
    }

    public static boolean canScheduleExactAlarms(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            return am != null && am.canScheduleExactAlarms();
        }
        return true;
    }

    /** 检查并引导用户开启精确闹钟权限（Android 14+ 硬性要求，不开启则闹钟必死）。 */
    public static boolean ensureExactAlarmPermission(Context context) {
        if (!canScheduleExactAlarms(context)) {
            Log.e(TAG, "ensureExactAlarmPermission: 精确闹钟权限未授予，跳转系统设置");
            try {
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                        Uri.parse("package:" + context.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(intent);
            } catch (Exception e) {
                Log.e(TAG, "ensureExactAlarmPermission: 无法打开精确闹钟设置", e);
            }
            return false;
        }
        return true;
    }

    private static void scheduleAlarm(Context context, long atMillis, PendingIntent pi) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        boolean exact = canScheduleExactAlarms(context);
        Log.d(TAG, "scheduleAlarm: atMillis=" + atMillis + " exact=" + exact + " now=" + System.currentTimeMillis());

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(atMillis, pi);
            if (exact) {
                am.setAlarmClock(info, pi);
                Log.d(TAG, "scheduleAlarm: setAlarmClock done, will fire in " + ((atMillis - System.currentTimeMillis()) / 1000) + "s");
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMillis, pi);
                Log.d(TAG, "scheduleAlarm: setAndAllowWhileIdle (no exact permission)");
            }
        } else if (exact) {
            am.setExact(AlarmManager.RTC_WAKEUP, atMillis, pi);
        } else {
            am.set(AlarmManager.RTC_WAKEUP, atMillis, pi);
        }
    }

    private static PendingIntent tapIntent(Context context, NotificationExtra extra, int id) {
        Intent intent = new Intent(context, ReminderActivity.class);
        intent.setAction(TAP_ACTION);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (extra != null) {
            intent.putExtra("planId", extra.planId);
            intent.putExtra("slotId", extra.slotId);
            intent.putExtra("dayIndex", extra.dayIndex);
            intent.putExtra("planName", extra.planName);
            intent.putExtra("task", extra.task);
            if (extra.startTime != null) intent.putExtra("startTime", extra.startTime);
            if (extra.endTime != null) intent.putExtra("endTime", extra.endTime);
        }
        return PendingIntent.getActivity(context, id, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static void showNotification(Context context, int id, String title, String body, NotificationExtra extra) {
        ensureChannel(context);
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);

        PendingIntent contentPI = tapIntent(context, extra, id);

        NotificationCompat.Builder builder;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            builder = new NotificationCompat.Builder(context, CHANNEL_ID);
        } else {
            builder = new NotificationCompat.Builder(context);
            builder.setPriority(Notification.PRIORITY_MAX);
        }

        builder.setSmallIcon(R.drawable.ic_stat_xiao)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setAutoCancel(true)
                .setContentIntent(contentPI)
                .setCategory(Notification.CATEGORY_ALARM)
                .setPriority(Notification.PRIORITY_MAX)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setDefaults(Notification.DEFAULT_LIGHTS);

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean sound = !"0".equals(prefs.getString("xiao_sound", "1"));
        boolean vibrate = !"0".equals(prefs.getString("xiao_vibrate", "1"));
        if (sound) {
            builder.setSound(android.provider.Settings.System.DEFAULT_ALARM_ALERT_URI);
        } else {
            builder.setSound(null);
        }
        builder.setVibrate(vibrate ? new long[]{0, 1000, 500, 1000} : new long[]{0});

        // 全屏 Intent：Android 10+ 自动弹出 ReminderActivity，Android 14+ 需用户授权 USE_FULL_SCREEN_INTENT
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && extra != null) {
            builder.setFullScreenIntent(contentPI, true);
        }

        Log.d(TAG, "showNotification: id=" + id + " title=" + title + " extra=" + (extra != null));
        try {
            nm.notify(id, builder.build());
            Log.d(TAG, "showNotification: notify() called successfully");
        } catch (SecurityException e) {
            Log.e(TAG, "showNotification: no notification permission", e);
        }
    }

    /** 读取 Preferences 调度 JSON 并重建未来通知；同时确保 24h 周期重建任务存在。 */
    public static void rebuild(Context context) {
        ensurePeriodicWork(context);
        // Android 14+ 硬性要求：无精确闹钟权限则引导用户开启
        if (!ensureExactAlarmPermission(context)) {
            Log.e(TAG, "rebuild: 精确闹钟权限未授予，跳过调度");
            return;
        }
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String json = prefs.getString(PREFS_KEY, null);
        if (json == null || json.isEmpty()) {
            Log.d(TAG, "rebuild: no schedule JSON found");
            return;
        }
        Log.d(TAG, "rebuild: schedule JSON length=" + json.length());
        try {
            JSONArray entries = new JSONArray(json);
            schedule(context, entries);
        } catch (JSONException e) {
            Log.e(TAG, "rebuild: JSON parse failed", e);
        }
    }

    private static void schedule(Context context, JSONArray entries) {
        long now = System.currentTimeMillis();
        JSONArray scheduledIds = new JSONArray();
        int count = 0;

        for (int i = 0; i < entries.length(); i++) {
            try {
                JSONObject e = entries.getJSONObject(i);
                int id = e.getInt("id");
                String title = e.getString("title");
                String body = e.getString("body");
                long atMillis = e.getLong("atMillis");
                JSONObject extraJson = e.optJSONObject("extra");

                if (atMillis <= now) continue;

                NotificationExtra extra = null;
                if (extraJson != null) {
                    extra = new NotificationExtra();
                    extra.planId = extraJson.optString("planId");
                    extra.slotId = extraJson.optString("slotId");
                    extra.dayIndex = extraJson.optInt("dayIndex");
                    extra.planName = extraJson.optString("planName");
                    extra.task = extraJson.optString("task");
                    extra.startTime = extraJson.optString("startTime");
                    extra.endTime = extraJson.optString("endTime");
                }

                Intent intent = new Intent(context, NotificationReceiver.class);
                intent.setAction(ALARM_ACTION);
                intent.putExtra("id", id);
                intent.putExtra("title", title);
                intent.putExtra("body", body);
                if (extra != null) {
                    intent.putExtra("planId", extra.planId);
                    intent.putExtra("slotId", extra.slotId);
                    intent.putExtra("dayIndex", extra.dayIndex);
                    intent.putExtra("planName", extra.planName);
                    intent.putExtra("task", extra.task);
                    if (extra.startTime != null) intent.putExtra("startTime", extra.startTime);
                    if (extra.endTime != null) intent.putExtra("endTime", extra.endTime);
                }

                PendingIntent pi = PendingIntent.getBroadcast(context, id, intent,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                scheduleAlarm(context, atMillis, pi);
                scheduledIds.put(id);
                count++;
            } catch (Exception ex) {
                Log.e(TAG, "schedule: entry failed", ex);
            }
        }

        Log.d(TAG, "schedule: " + count + " alarms set, " + (entries.length() - count) + " skipped (past)");
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit().putString(IDS_KEY, scheduledIds.toString()).apply();
    }

    /** 取消全部已调度的原生通知并清空偏好。 */
    public static void cancelAll(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String idsJson = prefs.getString(IDS_KEY, null);
        int cancelled = 0;
        if (idsJson != null) {
            try {
                JSONArray arr = new JSONArray(idsJson);
                for (int i = 0; i < arr.length(); i++) {
                    int id = arr.optInt(i);
                    Intent intent = new Intent(context, NotificationReceiver.class);
                    intent.setAction(ALARM_ACTION);
                    PendingIntent pi = PendingIntent.getBroadcast(context, id, intent,
                            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
                    if (pi != null) {
                        am.cancel(pi);
                        pi.cancel();
                        cancelled++;
                    }
                }
            } catch (JSONException e) {
                Log.e(TAG, "cancelAll: JSON parse failed", e);
            }
        }
        Log.d(TAG, "cancelAll: " + cancelled + " alarms cancelled");
        prefs.edit().remove(IDS_KEY).remove(PREFS_KEY).apply();
    }

    public static void scheduleTestNotification(Context context, int seconds) {
        ensureChannel(context);
        Intent intent = new Intent(context, NotificationReceiver.class);
        intent.setAction(ALARM_ACTION);
        intent.putExtra("id", 987654321);
        intent.putExtra("title", "测试通知");
        intent.putExtra("body", "《晓》提醒链路正常");
        PendingIntent pi = PendingIntent.getBroadcast(context, 987654321, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        long at = System.currentTimeMillis() + seconds * 1000L;
        Log.d(TAG, "scheduleTestNotification: scheduling in " + seconds + "s");
        scheduleAlarm(context, at, pi);
    }

    private static void ensurePeriodicWork(Context context) {
        PeriodicWorkRequest request = new PeriodicWorkRequest.Builder(
                NotificationWorker.class, 24, TimeUnit.HOURS).build();
        WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                "xiao_reminder_rebuild",
                ExistingPeriodicWorkPolicy.KEEP,
                request);
    }
}