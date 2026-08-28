package com.xiao.plan;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.Log;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * 全屏提醒 Activity：由 AlarmManager → 全屏通知 → PendingIntent 启动。
 * 锁屏亮屏、无限循环震动、拦截返回键、必须点确认按钮才能关闭。
 */
public class ReminderActivity extends Activity {
    private static final String TAG = "AlarmFix";

    private Vibrator vibrator;
    private Ringtone ringtone;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Log.d(TAG, "ReminderActivity: onCreate");

        // 锁屏上显示 + 亮屏 + 无视免打扰
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
        getWindow().addFlags(
                WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
                        | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                        | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                        | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        // 全屏 + 状态栏保留但隐藏导航
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            getWindow().getAttributes().layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }

        Bundle extras = getIntent().getExtras();
        String planName = safeStr(extras, "planName", "计划提醒");
        String task = safeStr(extras, "task", "");
        String startTime = safeStr(extras, "startTime", "");
        String endTime = safeStr(extras, "endTime", "");
        String planId = safeStr(extras, "planId", "");
        String slotId = safeStr(extras, "slotId", "");
        int dayIndex = extras != null ? extras.getInt("dayIndex", 0) : 0;

        Log.d(TAG, "ReminderActivity: planName=" + planName + " startTime=" + startTime + " endTime=" + endTime);

        // 暖橙背景
        getWindow().getDecorView().setBackgroundColor(Color.rgb(255, 247, 237));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setPadding(48, 48, 48, 48);
        root.setLayoutParams(new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT));

        // 顶部弹簧
        View topSpacer = new View(this);
        topSpacer.setLayoutParams(new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f));
        root.addView(topSpacer);

        // 闹钟图标（文字模拟）
        TextView iconView = new TextView(this);
        iconView.setText("⏰");
        iconView.setTextSize(64);
        iconView.setGravity(Gravity.CENTER);
        iconView.setLayoutParams(new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT));
        root.addView(iconView);

        // 计划名称
        TextView nameView = new TextView(this);
        nameView.setText(planName);
        nameView.setTextSize(24);
        nameView.setTextColor(Color.rgb(194, 75, 28)); // warm-700
        nameView.setGravity(Gravity.CENTER);
        nameView.setTypeface(null, android.graphics.Typeface.BOLD);
        LinearLayout.LayoutParams nameParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT);
        nameParams.topMargin = dp(24);
        root.addView(nameView, nameParams);

        // 时间段
        TextView timeView = new TextView(this);
        timeView.setText(startTime + " – " + endTime);
        timeView.setTextSize(18);
        timeView.setTextColor(Color.rgb(120, 53, 15)); // warm-900
        timeView.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams timeParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT);
        timeParams.topMargin = dp(12);
        root.addView(timeView, timeParams);

        // 任务
        if (!task.isEmpty()) {
            TextView taskView = new TextView(this);
            taskView.setText(task);
            taskView.setTextSize(16);
            taskView.setTextColor(Color.rgb(154, 98, 61)); // warm-600
            taskView.setGravity(Gravity.CENTER);
            LinearLayout.LayoutParams taskParams = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT);
            taskParams.topMargin = dp(8);
            root.addView(taskView, taskParams);
        }

        // 中间弹簧
        View midSpacer = new View(this);
        midSpacer.setLayoutParams(new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f));
        root.addView(midSpacer);

        // 确认按钮
        Button confirmBtn = new Button(this);
        confirmBtn.setText("我已完成，关闭提醒");
        confirmBtn.setTextColor(Color.WHITE);
        confirmBtn.setTextSize(18);
        confirmBtn.setTypeface(null, android.graphics.Typeface.BOLD);
        GradientDrawable btnBg = new GradientDrawable();
        btnBg.setOrientation(GradientDrawable.Orientation.LEFT_RIGHT);
        btnBg.setColors(new int[]{Color.rgb(234, 88, 12), Color.rgb(194, 65, 12)}); // warm-600 → warm-700
        btnBg.setCornerRadius(999f);
        confirmBtn.setBackground(btnBg);
        confirmBtn.setPadding(0, dp(18), 0, dp(18));
        confirmBtn.setElevation(dp(8));
        LinearLayout.LayoutParams btnParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT);
        btnParams.bottomMargin = dp(32);
        root.addView(confirmBtn, btnParams);

        // 点击确认
        confirmBtn.setOnClickListener(v -> confirm(planId, slotId, dayIndex));

        setContentView(root);

        // 启动无限循环震动：震 1000ms 停 500ms，repeat=0 表示无限循环
        vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        if (vibrator != null && vibrator.hasVibrator()) {
            long[] pattern = {0, 1000, 500, 1000};
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0));
                Log.d(TAG, "ReminderActivity: vibration started (infinite loop)");
            } else {
                vibrator.vibrate(pattern, 0);
            }
        }

        // 播放默认闹钟铃声
        try {
            Uri alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            ringtone = RingtoneManager.getRingtone(this, alarmUri);
            if (ringtone != null) {
                ringtone.play();
                Log.d(TAG, "ReminderActivity: alarm ringtone started");
            }
        } catch (Exception e) {
            Log.e(TAG, "ReminderActivity: ringtone failed", e);
        }
    }

    /** 拦截返回键：用户必须点确认按钮才能关闭 */
    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    public void onBackPressed() {
        // 不调用 super，阻止返回
    }

    private void confirm(String planId, String slotId, int dayIndex) {
        Log.d(TAG, "ReminderActivity: confirm clicked");
        // 停止震动和铃声
        if (vibrator != null) vibrator.cancel();
        if (ringtone != null && ringtone.isPlaying()) ringtone.stop();

        // 写入确认记录到 SharedPreferences
        SharedPreferences prefs = getSharedPreferences("CapacitorStorage", MODE_PRIVATE);
        String pending = prefs.getString("xiao_pending_confirms", "[]");
        try {
            org.json.JSONArray arr = new org.json.JSONArray(pending);
            org.json.JSONObject obj = new org.json.JSONObject();
            obj.put("planId", planId);
            obj.put("slotId", slotId);
            obj.put("dayIndex", dayIndex);
            obj.put("confirmedAt", System.currentTimeMillis());
            arr.put(obj);
            // 只保留最近 50 条，避免无限增长
            while (arr.length() > 50) arr.remove(0);
            prefs.edit().putString("xiao_pending_confirms", arr.toString()).apply();
        } catch (Exception e) {
            Log.e(TAG, "ReminderActivity: confirm write failed", e);
        }

        finish();
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (vibrator != null) vibrator.cancel();
        if (ringtone != null && ringtone.isPlaying()) ringtone.stop();
        Log.d(TAG, "ReminderActivity: onDestroy, vibration/ringtone stopped");
    }

    private static String safeStr(Bundle b, String key, String fallback) {
        if (b == null) return fallback;
        String v = b.getString(key);
        return v != null ? v : fallback;
    }

    private static int dp(int px) {
        return (int) (px * 2.625f);
    }
}