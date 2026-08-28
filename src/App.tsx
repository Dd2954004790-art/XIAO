// App 根组件：启动动画 + 主题 + 背景 + 标签切换 + 全屏提醒 + 计划编辑器 + AI 页。
import { useCallback, useEffect, useState } from 'react';
import { StatusBar, Style } from '@capacitor/status-bar';
import { usePlanStore } from '@/store/usePlanStore';
import { useQuoteStore } from '@/store/useQuoteStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useUIStore } from '@/store/useUIStore';
import { isNative } from '@/lib/notifications';
import { SURFACE_DARK, SURFACE_LIGHT } from '@/lib/theme';
import { useAppState } from '@/hooks/useAppState';
import { useNotificationTap } from '@/hooks/useNotificationTap';
import { useReminderScheduler } from '@/hooks/useReminderScheduler';
import { AppBackground } from '@/components/layout/AppBackground';
import { StatusBarSpacer } from '@/components/layout/StatusBarSpacer';
import { BottomNav } from '@/components/layout/BottomNav';
import { TabSwitcher } from '@/components/layout/TabSwitcher';
import { LaunchSplash } from '@/components/layout/LaunchSplash';
import { FullScreenReminder } from '@/components/reminder/FullScreenReminder';
import { PlanForm } from '@/components/plan/PlanForm';
import { AIPlanPage } from '@/components/ai/AIPlanPage';
import { PermissionOnboarding } from '@/components/settings/PermissionOnboarding';

export default function App() {
  const plansHydrated = usePlanStore((s) => s.hydrated);
  const quotesHydrated = useQuoteStore((s) => s.hydrated);
  const settingsHydrated = useSettingsStore((s) => s.hydrated);
  const themeMode = useSettingsStore((s) => s.settings.themeMode);
  const onboarded = useSettingsStore((s) => s.settings.onboarded);
  const planEditorOpen = useUIStore((s) => s.planEditorOpen);
  const aiPageOpen = useUIStore((s) => s.aiPageOpen);
  const introPlayed = useUIStore((s) => s.introPlayed);
  const markIntroPlayed = useUIStore((s) => s.markIntroPlayed);

  const [launchDone, setLaunchDone] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const handleLaunchFinish = useCallback(() => setLaunchDone(true), []);

  // 提醒调度与通知点击监听
  useReminderScheduler();
  useNotificationTap();
  useAppState();

  // 主题应用
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', themeMode === 'dark');
    root.setAttribute('data-theme', themeMode);
    // 状态栏背景/文字随主题（overlay=false 时状态栏是独立背景）
    if (isNative) {
      if (themeMode === 'dark') {
        void StatusBar.setStyle({ style: Style.Light }).catch(() => undefined);
        void StatusBar.setBackgroundColor({ color: SURFACE_DARK }).catch(() => undefined);
      } else {
        void StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
        void StatusBar.setBackgroundColor({ color: SURFACE_LIGHT }).catch(() => undefined);
      }
    }
  }, [themeMode]);

  // 每次打开计划编辑器时强制全新挂载，避免 useEffect 表单重置竞态
  useEffect(() => {
    if (planEditorOpen) setFormKey((k) => k + 1);
  }, [planEditorOpen]);

  // 状态栏：不覆盖 WebView（overlay=false），避免全屏页 header 被状态栏/挖孔遮挡。
  useEffect(() => {
    if (!isNative) return;
    void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => undefined);
  }, []);

  // 首次入场动画：播放一次后置位，避免 tab 切换重播
  useEffect(() => {
    if (!launchDone || introPlayed) return;
    const t = setTimeout(markIntroPlayed, 1200);
    return () => clearTimeout(t);
  }, [launchDone, introPlayed, markIntroPlayed]);

  const hydrated = plansHydrated && quotesHydrated && settingsHydrated;
  if (!hydrated || !launchDone) {
    return <LaunchSplash onFinish={handleLaunchFinish} />;
  }

  return (
    <div className="relative min-h-full overflow-x-hidden text-slate-800 dark:text-night-100">
      <AppBackground />
      <div className="pb-28">
        <StatusBarSpacer />
        <TabSwitcher />
      </div>
      <BottomNav />
      {planEditorOpen && <PlanForm key={formKey} />}
      {aiPageOpen && <AIPlanPage />}
      <FullScreenReminder />
      {!onboarded && <PermissionOnboarding />}
    </div>
  );
}
