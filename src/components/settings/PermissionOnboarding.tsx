// 首次启动权限引导：解释通知权限用途并请求授权。
import { useState } from 'react';
import { useSettingsStore } from '@/store/useSettingsStore';
import { ensureNotificationPermission } from '@/lib/permissions';
import { isNative } from '@/lib/notifications';

export function PermissionOnboarding() {
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const [loading, setLoading] = useState(false);

  const finish = async () => {
    setLoading(true);
    if (isNative) {
      await ensureNotificationPermission();
    }
    updateSettings({ onboarded: true });
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-6">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl animate-scale-in dark:bg-slate-800">
        <div className="text-5xl">🌅</div>
        <h2 className="mt-4 text-2xl font-bold">欢迎使用「晓」</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-300">
          当你的计划时间段开始时，「晓」会通过通知和全屏弹窗提醒你执行计划。
          为了不错过每一个计划，请允许通知权限。
        </p>
        <button
          onClick={finish}
          disabled={loading}
          className="mt-6 w-full rounded-full bg-warm-500 py-3.5 text-base font-bold text-white shadow-soft transition active:scale-95 disabled:opacity-50"
        >
          开始使用
        </button>
        <p className="mt-3 text-xs text-slate-400">
          授权后可随时在「设置 → 通知」中调整
        </p>
      </div>
    </div>
  );
}
