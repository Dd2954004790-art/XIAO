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

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="xiao-card p-4">
      <h3 className="mb-3 font-semibold">{title}</h3>
      {children}
    </section>
  );
}

const THEMES: { key: ThemeMode; label: string; icon: string }[] = [
  { key: 'warm', label: '温暖', icon: '🌇' },
  { key: 'light', label: '浅色', icon: '☀️' },
  { key: 'dark', label: '深色', icon: '🌙' },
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
              className={`flex flex-col items-center gap-1 rounded-2xl py-3 transition ${
                themeMode === t.key
                  ? 'bg-gradient-to-r from-warm-400 to-warm-600 text-white'
                  : 'bg-white/60 text-slate-600 dark:bg-slate-700/60 dark:text-slate-300'
              }`}
            >
              <span className="text-xl">{t.icon}</span>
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

      <p className="pb-2 text-center text-xs text-slate-400">《晓》 v1.0.0 · 让每个计划都被认真对待</p>
    </div>
  );
}
