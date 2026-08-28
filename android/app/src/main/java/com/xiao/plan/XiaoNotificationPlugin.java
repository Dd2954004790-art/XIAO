package com.xiao.plan;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 自定义插件：全屏 Intent / 精确闹钟 / 电池优化 / 通知设置授权、
 * 原生重建调度、通知点击冷启动路由、以及两个测试入口。
 */
@CapacitorPlugin(name = "XiaoNotification")
public class XiaoNotificationPlugin extends Plugin {

    /** 待处理的通知点击数据（冷启动 / 热启动路由用，getPendingTap 读取并清空）。 */
    public static volatile NotificationExtra pendingTap = null;

    @PluginMethod
    public void hasFullScreenPermission(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", ScheduleManager.canUseFullScreen(getContext()));
        call.resolve(ret);
    }

    @PluginMethod
    public void hasExactAlarmPermission(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", ScheduleManager.canScheduleExactAlarms(getContext()));
        call.resolve(ret);
    }

    @PluginMethod
    public void openFullScreenPermissionSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,
                    Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("无法打开全屏通知设置", e);
        }
    }

    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                    Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("无法打开精确闹钟设置", e);
        }
    }

    @PluginMethod
    public void openBatteryOptimizationSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                    Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("无法打开电池优化设置", e);
        }
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            intent.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("无法打开通知设置", e);
        }
    }

    @PluginMethod
    public void rebuild(PluginCall call) {
        try {
            ScheduleManager.rebuild(getContext());
            call.resolve();
        } catch (Exception e) {
            call.reject("重建通知失败", e);
        }
    }

    @PluginMethod
    public void cancelAll(PluginCall call) {
        try {
            ScheduleManager.cancelAll(getContext());
            call.resolve();
        } catch (Exception e) {
            call.reject("取消通知失败", e);
        }
    }

    /** 开始持续震动（循环：震 900ms 停 200ms，直到 stopVibration），用于全屏提醒期间。 */
    @PluginMethod
    public void startAlarmVibration(PluginCall call) {
        try {
            Vibrator vibrator = (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator == null || !vibrator.hasVibrator()) {
                call.resolve();
                return;
            }
            long[] pattern = {0, 900, 200};
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0));
            } else {
                vibrator.vibrate(pattern, 0);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("无法震动", e);
        }
    }

    /** 停止震动。 */
    @PluginMethod
    public void stopVibration(PluginCall call) {
        try {
            Vibrator vibrator = (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator != null) {
                vibrator.cancel();
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("无法停止震动", e);
        }
    }

    @PluginMethod
    public void getPendingTap(PluginCall call) {
        NotificationExtra tap = pendingTap;
        pendingTap = null;
        JSObject ret = new JSObject();
        if (tap != null) {
            ret.put("payload", tap.toJSObject());
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void triggerTestNotification(PluginCall call) {
        int seconds = call.getInt("seconds", 5);
        ScheduleManager.scheduleTestNotification(getContext(), seconds);
        call.resolve();
    }

    @PluginMethod
    public void triggerFullScreenTest(PluginCall call) {
        String title = call.getString("title", "测试提醒");
        String body = call.getString("body", "这是测试内容");
        ScheduleManager.showNotification(getContext(), 1000000, title, body, null);
        call.resolve();
    }

    /** 获取并清空待同步的确认记录（ReminderActivity 确认后写入）。 */
    @PluginMethod
    public void getPendingConfirms(PluginCall call) {
        android.content.SharedPreferences prefs =
                getContext().getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        String json = prefs.getString("xiao_pending_confirms", "[]");
        prefs.edit().remove("xiao_pending_confirms").apply();
        JSObject ret = new JSObject();
        ret.put("confirms", json);
        call.resolve(ret);
    }

    /** 测试：直接启动 ReminderActivity 验证全屏提醒效果 */
    @PluginMethod
    public void triggerReminderActivity(PluginCall call) {
        String planName = call.getString("planName", "测试计划");
        String task = call.getString("task", "测试任务内容");
        String startTime = call.getString("startTime", "09:00");
        String endTime = call.getString("endTime", "10:00");
        try {
            Intent intent = new Intent(getContext(), ReminderActivity.class);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            intent.putExtra("planId", "test");
            intent.putExtra("slotId", "test");
            intent.putExtra("dayIndex", 0);
            intent.putExtra("planName", planName);
            intent.putExtra("task", task);
            intent.putExtra("startTime", startTime);
            intent.putExtra("endTime", endTime);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("无法启动 ReminderActivity", e);
        }
    }

    /** MainActivity 在 onCreate / onNewIntent 解析通知点击后调用。 */
    public static void setPendingTap(NotificationExtra tap) {
        pendingTap = tap;
    }

    public static void setPendingTapFromIntent(Intent intent) {
        if (intent == null) return;
        if (!ScheduleManager.TAP_ACTION.equals(intent.getAction())) return;
        if (!intent.hasExtra("slotId")) return;
        NotificationExtra extra = new NotificationExtra();
        extra.planId = intent.getStringExtra("planId");
        extra.slotId = intent.getStringExtra("slotId");
        extra.dayIndex = intent.getIntExtra("dayIndex", 0);
        extra.planName = intent.getStringExtra("planName");
        extra.task = intent.getStringExtra("task");
        setPendingTap(extra);
    }
}
