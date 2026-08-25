package com.xiao.plan;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.concurrent.TimeUnit;

/**
 * 原生通知调度核心：读取 Preferences 中的调度 JSON，
 * 用 AlarmManager 精确唤醒 NotificationReceiver 显示高优先级通知（含全屏 Intent 降级）。
 */
public class ScheduleManager {
    public static final String CHANNEL_ID = "xiao_reminder";
    public static final String PREFS_KEY = "xiao_schedule";
    public static final String IDS_KEY = "xiao_scheduled_ids";
    private static final String PREFS_NAME = "CapacitorPreferences";
    private static final String ALARM_ACTION = "com.xiao.plan.ALARM";
    public static final String TAP_ACTION = "com.xiao.plan.TAP_NOTIFICATION";

    public static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID, "计划提醒", NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("计划时间段到期提醒");
            channel.enableVibration(true);
            channel.enableLights(true);
            channel.setShowBadge(true);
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

    private static void scheduleAlarm(Context context, long atMillis, PendingIntent pi) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        boolean exact = canScheduleExactAlarms(context);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            if (exact) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMillis, pi);
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMillis, pi);
            }
        } else {
            if (exact) {
                am.setExact(AlarmManager.RTC_WAKEUP, atMillis, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, atMillis, pi);
            }
        }
    }

    private static PendingIntent tapIntent(Context context, NotificationExtra extra, int id) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setAction(TAP_ACTION);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (extra != null) {
            intent.putExtra("planId", extra.planId);
            intent.putExtra("slotId", extra.slotId);
            intent.putExtra("dayIndex", extra.dayIndex);
            intent.putExtra("planName", extra.planName);
            intent.putExtra("task", extra.task);
        }
        return PendingIntent.getActivity(context, id, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static void showNotification(Context context, int id, String title, String body, NotificationExtra extra) {
        ensureChannel(context);
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);

        PendingIntent contentPI = tapIntent(context, extra, id);

        Notification.Builder builder;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            builder = new Notification.Builder(context, CHANNEL_ID);
        } else {
            builder = new Notification.Builder(context).setPriority(Notification.PRIORITY_MAX);
        }

        builder.setSmallIcon(R.drawable.ic_stat_xiao)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setAutoCancel(true)
                .setContentIntent(contentPI)
                .setCategory(Notification.CATEGORY_REMINDER)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setDefaults(Notification.DEFAULT_LIGHTS);

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean sound = !"0".equals(prefs.getString("xiao_sound", "1"));
        boolean vibrate = !"0".equals(prefs.getString("xiao_vibrate", "1"));
        if (sound) {
            builder.setSound(android.provider.Settings.System.DEFAULT_NOTIFICATION_URI);
        } else {
            builder.setSound(null);
        }
        builder.setVibrate(vibrate ? new long[]{0, 400, 250, 400} : new long[]{0});

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && extra != null && canUseFullScreen(context)) {
            builder.setFullScreenIntent(contentPI, true);
        }

        try {
            nm.notify(id, builder.build());
        } catch (SecurityException e) {
            // 无通知权限时静默忽略
        }
    }

    /** 读取 Preferences 调度 JSON 并重建未来通知；同时确保 24h 周期重建任务存在。 */
    public static void rebuild(Context context) {
        ensurePeriodicWork(context);
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String json = prefs.getString(PREFS_KEY, null);
        if (json == null || json.isEmpty()) return;
        try {
            JSONArray entries = new JSONArray(json);
            schedule(context, entries);
        } catch (JSONException e) {
            // 解析失败忽略
        }
    }

    private static void schedule(Context context, JSONArray entries) {
        long now = System.currentTimeMillis();
        JSONArray scheduledIds = new JSONArray();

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
                }

                PendingIntent pi = PendingIntent.getBroadcast(context, id, intent,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                scheduleAlarm(context, atMillis, pi);
                scheduledIds.put(id);
            } catch (Exception ex) {
                // 单条失败不阻断
            }
        }

        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit().putString(IDS_KEY, scheduledIds.toString()).apply();
    }

    /** 取消全部已调度的原生通知并清空偏好。 */
    public static void cancelAll(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String idsJson = prefs.getString(IDS_KEY, null);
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
                    }
                }
            } catch (JSONException e) {
                // 忽略
            }
        }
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
