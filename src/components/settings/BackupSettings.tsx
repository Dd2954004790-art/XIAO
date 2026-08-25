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
    const backup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      plans,
      timeSlots,
      reminderLogs,
      settings,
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
        if (data.plans && data.settings) {
          usePlanStore.setState({
            plans: data.plans,
            timeSlots: data.timeSlots ?? [],
            reminderLogs: data.reminderLogs ?? [],
          });
          useSettingsStore.setState({
            settings: { ...useSettingsStore.getState().settings, ...data.settings },
            backgroundImages: data.backgroundImages ?? [],
          });
          useQuoteStore.setState({ quotes: data.quotes ?? [], lastPickedId: null });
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
      <p className="text-xs text-slate-400">
        {lastBackupAt
          ? `上次备份：${new Date(lastBackupAt).toLocaleString()}`
          : '建议定期导出备份，防止数据丢失'}
      </p>
      <div className="flex gap-2">
        <button
          onClick={exportData}
          className="flex-1 rounded-full bg-warm-500 py-2.5 text-sm font-semibold text-white"
        >
          导出 JSON
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="flex-1 rounded-full bg-white/70 py-2.5 text-sm font-semibold text-slate-700 dark:bg-slate-700/70 dark:text-slate-200"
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
