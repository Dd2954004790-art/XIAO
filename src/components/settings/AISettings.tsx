// AI 计划生成设置：填写 DeepSeek API Key（仅存本机，不进备份导出）。
import { useEffect, useState } from 'react';
import { useSettingsStore } from '@/store/useSettingsStore';
import { Icon } from '@/components/ui/Icon';

export function AISettings() {
  const apiKey = useSettingsStore((s) => s.settings.deepseekApiKey ?? '');
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const [value, setValue] = useState(apiKey);
  const [show, setShow] = useState(false);
  const [saved, setSaved] = useState(false);

  // 外部改动（如导入备份回填 Key）时同步输入框显示
  useEffect(() => {
    setValue(apiKey);
  }, [apiKey]);

  const save = () => {
    updateSettings({ deepseekApiKey: value.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500 dark:text-night-300">
        使用 DeepSeek 生成计划需自备 API Key，Key 仅保存在本机、不会导出到备份。
      </p>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type={show ? 'text' : 'password'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="sk-..."
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 pr-14 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:border-night-600 dark:bg-night-800"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-2 top-1/2 -translate-y-1/2 px-1 text-sm text-slate-500 dark:text-night-300"
          >
            {show ? '隐藏' : '显示'}
          </button>
        </div>
        <button
          onClick={save}
          className="rounded-2xl bg-gradient-to-r from-warm-600 to-warm-700 px-4 py-2.5 text-sm font-semibold text-white shadow-soft transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2"
        >
          {saved ? '已保存' : '保存'}
        </button>
      </div>
      <button
        onClick={() => window.open('https://platform.deepseek.com', '_blank')}
        className="flex items-center gap-0.5 text-sm font-medium text-warm-600 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:text-warm-400"
      >
        前往 platform.deepseek.com 申请 API Key
        <Icon name="chevron-right" size={16} />
      </button>
    </div>
  );
}
