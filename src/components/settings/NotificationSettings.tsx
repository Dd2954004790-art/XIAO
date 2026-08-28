// 通知设置：开关、提前时间、震动/声音、稍后提醒、权限引导。
import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { useSettingsStore } from '@/store/useSettingsStore';
import {
  getPermissionStatus,
  openExactAlarmSettings,
  openFullScreenSettings,
  openBatteryOptimizationSettings,
  openNotificationSettings,
} from '@/lib/permissions';
import { scheduleUpcomingNotifications } from '@/lib/notifications';
import type { PermissionStatus } from '@/lib/permissions';

const isAndroid = Capacitor.getPlatform() === 'android';

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2 ${
        checked ? 'bg-warm-500' : 'bg-slate-300 dark:bg-night-600'
      }`}
      aria-pressed={checked}
    >
      <span
        className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${
          checked ? 'left-[22px]' : 'left-0.5'
        }`}
      />
    </button>
  );
}

export function NotificationSettings() {
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const [perm, setPerm] = useState<PermissionStatus | null>(null);

  useEffect(() => {
    void getPermissionStatus().then(setPerm);
  }, []);

  const setNotifications = (v: boolean) => {
    updateSettings({ notificationsEnabled: v });
    void scheduleUpcomingNotifications(14);
  };

  const guideItems: { label: string; ok: boolean; onClick: () => void }[] = [
    {
      label: '通知权限',
      ok: perm?.notifications ?? false,
      onClick: () => void openNotificationSettings(),
    },
    ...(isAndroid ? [
      {
        label: '全屏提醒（锁屏弹出）',
        ok: perm?.fullScreen ?? false,
        onClick: () => void openFullScreenSettings(),
      },
      {
        label: '精确闹钟',
        ok: perm?.exactAlarm ?? false,
        onClick: () => void openExactAlarmSettings(),
      },
    ] : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-medium">通知提醒</p>
          <p className="text-xs text-slate-500 dark:text-night-300">到达时间时提醒你</p>
        </div>
        <Toggle checked={settings.notificationsEnabled} onChange={setNotifications} />
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-slate-500 dark:text-night-300">提前提醒时间</p>
        <div className="flex gap-2">
          {([0, 5, 10] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                updateSettings({ remindBeforeMinutes: m });
                void scheduleUpcomingNotifications(14);
              }}
              className={`flex-1 rounded-full py-2 text-sm font-medium transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 ${
                settings.remindBeforeMinutes === m
                  ? 'bg-gradient-to-r from-warm-600 to-warm-700 text-white'
                  : 'bg-white/70 text-slate-600 dark:bg-night-700/70 dark:text-night-200'
              }`}
            >
              {m === 0 ? '准时' : `提前 ${m} 分钟`}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <p className="font-medium">震动</p>
        <Toggle checked={settings.vibrateEnabled} onChange={(v) => updateSettings({ vibrateEnabled: v })} />
      </div>

      <div className="flex items-center justify-between">
        <p className="font-medium">声音</p>
        <Toggle checked={settings.soundEnabled} onChange={(v) => updateSettings({ soundEnabled: v })} />
      </div>

      <div className="flex items-center justify-between">
        <div>
          <p className="font-medium">稍后提醒按钮</p>
          <p className="text-xs text-slate-500 dark:text-night-300">关闭后弹窗无「稍后提醒」</p>
        </div>
        <Toggle checked={settings.snoozeEnabled} onChange={(v) => updateSettings({ snoozeEnabled: v })} />
      </div>

      {/* 权限引导 */}
      <div className="rounded-2xl bg-white/60 p-4 dark:bg-night-800/60">
        <p className="mb-3 text-sm font-semibold text-slate-600 dark:text-night-200">
          权限与后台可靠性
        </p>
        <div className="space-y-2">
          {guideItems.map((item) => (
            <div key={item.label} className="flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-night-200">{item.label}</span>
              <button
                onClick={item.onClick}
                className={`rounded-full px-3 py-1 text-xs font-medium transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 ${
                  item.ok
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                    : 'bg-warm-100 text-warm-700 dark:bg-warm-900/30 dark:text-warm-300'
                }`}
              >
                {item.ok ? '已开启' : '去开启'}
              </button>
            </div>
          ))}
        </div>
        {isAndroid && (
        <button
          onClick={() => void openBatteryOptimizationSettings()}
          className="mt-3 w-full rounded-full bg-white/70 py-2 text-sm text-slate-600 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:bg-night-700/70 dark:text-night-200"
        >
          忽略电池优化（防止后台被杀）
        </button>
        )}
      </div>
    </div>
  );
}
