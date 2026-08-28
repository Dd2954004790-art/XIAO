// 数据备份：导出 JSON / 导入 JSON。
import { useRef } from 'react';
import { usePlanStore } from '@/store/usePlanStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useQuoteStore } from '@/store/useQuoteStore';
import { scheduleUpcomingNotifications } from '@/lib/notifications';

function downloadJson(filename: string, data: string) {
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function BackupSettings() {
  const fileRef = useRef<HTMLInputElement>(null);
  const lastBackupAt = useSettingsStore((s) => s.settings.lastBackupAt);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  const exportData = () => {
    const { plans, timeSlots, reminderLogs } = usePlanStore.getState();
    const { settings, backgroundImages } = useSettingsStore.getState();
    const { quotes } = useQuoteStore.getState();
    // 剔除 DeepSeek API Key，避免泄露到备份
    const safeSettings = { ...settings };
    delete safeSettings.deepseekApiKey;
    const backup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      plans,
      timeSlots,
      reminderLogs,
      settings: safeSettings,
      backgroundImages,
      quotes,
    };
    downloadJson(`xiao-backup-${Date.now()}.json`, JSON.stringify(backup, null, 2));
    updateSettings({ lastBackupAt: Date.now() });
  };

  const importData = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const plansOk = Array.isArray(data.plans);
        const settingsOk =
          data.settings && typeof data.settings === 'object' && !Array.isArray(data.settings);
        if (plansOk && settingsOk) {
          usePlanStore.setState({
            plans: data.plans,
            timeSlots: Array.isArray(data.timeSlots) ? data.timeSlots : [],
            reminderLogs: Array.isArray(data.reminderLogs) ? data.reminderLogs : [],
          });
          // 保留本机已有的 DeepSeek API Key，不被备份覆盖
          const currentKey = useSettingsStore.getState().settings.deepseekApiKey;
          useSettingsStore.setState({
            settings: { ...useSettingsStore.getState().settings, ...data.settings, deepseekApiKey: currentKey },
            backgroundImages: Array.isArray(data.backgroundImages) ? data.backgroundImages : [],
          });
          useQuoteStore.setState({
            quotes: Array.isArray(data.quotes) ? data.quotes : [],
            lastPickedId: null,
          });
          void scheduleUpcomingNotifications(14);
          alert('导入成功');
        } else {
          alert('文件格式不正确');
        }
      } catch {
        alert('文件解析失败');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500 dark:text-night-300">
        {lastBackupAt
          ? `上次备份：${new Date(lastBackupAt).toLocaleString()}`
          : '建议定期导出备份，防止数据丢失'}
      </p>
      <div className="flex gap-2">
        <button
          onClick={exportData}
          className="flex-1 rounded-full bg-gradient-to-r from-warm-600 to-warm-700 py-2.5 text-sm font-semibold text-white shadow-soft transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2"
        >
          导出 JSON
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="flex-1 rounded-full bg-white/70 py-2.5 text-sm font-semibold text-slate-700 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:bg-night-700/70 dark:text-night-200"
        >
          导入 JSON
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) importData(f);
          e.target.value = '';
        }}
      />
    </div>
  );
}
