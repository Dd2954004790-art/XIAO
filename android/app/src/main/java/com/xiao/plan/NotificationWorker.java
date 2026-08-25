package com.xiao.plan;

import android.content.Context;

import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

/** WorkManager 后台重建：读取偏好并重新调度未来通知（无人值守补位）。 */
public class NotificationWorker extends Worker {
    public NotificationWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        ScheduleManager.rebuild(getApplicationContext());
        return Result.success();
    }
}
