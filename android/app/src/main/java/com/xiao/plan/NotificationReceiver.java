package com.xiao.plan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** AlarmManager 到点唤醒，显示高优先级通知（含全屏 Intent 降级）。 */
public class NotificationReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        int id = intent.getIntExtra("id", 0);
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        if (title == null) title = "计划提醒";
        if (body == null) body = "";

        NotificationExtra extra = null;
        if (intent.hasExtra("slotId")) {
            extra = new NotificationExtra();
            extra.planId = intent.getStringExtra("planId");
            extra.slotId = intent.getStringExtra("slotId");
            extra.dayIndex = intent.getIntExtra("dayIndex", 0);
            extra.planName = intent.getStringExtra("planName");
            extra.task = intent.getStringExtra("task");
        }

        ScheduleManager.showNotification(context, id, title, body, extra);
    }
}
