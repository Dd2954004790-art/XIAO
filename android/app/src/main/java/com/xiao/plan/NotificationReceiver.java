package com.xiao.plan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.MediaPlayer;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Log;

/** AlarmManager 到点唤醒，发全屏通知（自动弹出 ReminderActivity）。 */
public class NotificationReceiver extends BroadcastReceiver {
    private static final String TAG = "AlarmFix";

    @Override
    public void onReceive(Context context, Intent intent) {
        // 1. 立刻获取唤醒锁（防止 CPU 休眠）
        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        PowerManager.WakeLock wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "AlarmWakeLock");
        wakeLock.acquire(10 * 60 * 1000L); // 锁定 10 分钟

        // 2. 强制打印日志（验证是否触发）
        Log.e("AlarmFix", "====== 闹钟广播已触发，开始执行 ======");

        // 3. 播放系统默认闹钟声音（物理验证闹钟是否真的触发了）
        try {
            MediaPlayer mediaPlayer = MediaPlayer.create(context, Settings.System.DEFAULT_ALARM_ALERT_URI);
            if (mediaPlayer != null) {
                mediaPlayer.setLooping(true);
                mediaPlayer.start();
                Log.e("AlarmFix", "====== 闹钟铃声已开始播放 ======");
            }
        } catch (Exception e) {
            Log.e("AlarmFix", "====== 闹钟铃声播放失败 ======", e);
        }

        int id = intent.getIntExtra("id", 0);
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        if (title == null) title = "计划提醒";
        if (body == null) body = "";

        Log.e(TAG, "onReceive: id=" + id + " title=" + title + " at " + System.currentTimeMillis());

        NotificationExtra extra = null;
        if (intent.hasExtra("slotId")) {
            extra = new NotificationExtra();
            extra.planId = intent.getStringExtra("planId");
            extra.slotId = intent.getStringExtra("slotId");
            extra.dayIndex = intent.getIntExtra("dayIndex", 0);
            extra.planName = intent.getStringExtra("planName");
            extra.task = intent.getStringExtra("task");
            extra.startTime = intent.getStringExtra("startTime");
            extra.endTime = intent.getStringExtra("endTime");
        }

        ScheduleManager.showNotification(context, id, title, body, extra);
    }
}