// 设置页。
import type { ReactNode } from 'react';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { ThemeMode } from '@/types';
import { BackgroundPicker } from '@/components/settings/BackgroundPicker';
import { NotificationSettings } from '@/components/settings/NotificationSettings';
import { QuoteManager } from '@/components/settings/QuoteManager';
import { BackupSettings } from '@/components/settings/BackupSettings';
import { DeveloperOptions } from '@/components/settings/DeveloperOptions';
import { AISettings } from '@/components/settings/AISettings';
import { Icon, type IconName } from '@/components/ui/Icon';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="xiao-card p-4">
      <h3 className="mb-3 font-semibold">{title}</h3>
      {children}
    </section>
  );
}

const THEMES: { key: ThemeMode; label: string; icon: IconName }[] = [
  { key: 'warm', label: '温暖', icon: 'sunrise' },
  { key: 'light', label: '浅色', icon: 'sun' },
  { key: 'dark', label: '深色', icon: 'moon' },
];

export function SettingsPage() {
  const themeMode = useSettingsStore((s) => s.settings.themeMode);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  return (
    <div className="space-y-4 px-4 pt-4">
      <h1 className="text-xl font-bold">设置</h1>

      <Section title="主题模式">
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map((t) => (
            <button
              key={t.key}
              onClick={() => updateSettings({ themeMode: t.key })}
              className={`flex flex-col items-center gap-1 rounded-2xl py-3 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 ${
                themeMode === t.key
                  ? 'bg-gradient-to-r from-warm-600 to-warm-700 text-white'
                  : 'bg-white/60 text-slate-600 dark:bg-night-700/60 dark:text-night-200'
              }`}
            >
              <Icon name={t.icon} size={24} />
              <span className="text-sm font-medium">{t.label}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="主界面背景">
        <BackgroundPicker target="main" />
      </Section>

      <Section title="弹窗背景">
        <BackgroundPicker target="modal" />
      </Section>

      <Section title="通知">
        <NotificationSettings />
      </Section>

      <Section title="AI 计划生成">
        <AISettings />
      </Section>

      <Section title="励志语句">
        <QuoteManager />
      </Section>

      <Section title="数据备份">
        <BackupSettings />
      </Section>

      <Section title="开发者选项">
        <DeveloperOptions />
      </Section>

      <p className="pb-2 text-center text-xs text-slate-500 dark:text-night-300">《晓》 v1.0.0 · 让每个计划都被认真对待</p>
    </div>
  );
}
