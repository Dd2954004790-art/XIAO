// App 根组件：hydration 门控 + 主题 + 背景 + 导航 + 全屏提醒 + 计划编辑器。
import { useEffect } from 'react';
import { StatusBar, Style } from '@capacitor/status-bar';
import { usePlanStore } from '@/store/usePlanStore';
import { useQuoteStore } from '@/store/useQuoteStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useUIStore } from '@/store/useUIStore';
import { isNative } from '@/lib/notifications';
import { useAppState } from '@/hooks/useAppState';
import { useNotificationTap } from '@/hooks/useNotificationTap';
import { useReminderScheduler } from '@/hooks/useReminderScheduler';
import { AppBackground } from '@/components/layout/AppBackground';
import { StatusBarSpacer } from '@/components/layout/StatusBarSpacer';
import { BottomNav } from '@/components/layout/BottomNav';
import { FullScreenReminder } from '@/components/reminder/FullScreenReminder';
import { PlanForm } from '@/components/plan/PlanForm';
import { PermissionOnboarding } from '@/components/settings/PermissionOnboarding';
import { TodayPage } from '@/pages/TodayPage';
import { PlansPage } from '@/pages/PlansPage';
import { StatsPage } from '@/pages/StatsPage';
import { SettingsPage } from '@/pages/SettingsPage';

function Splash() {
  return (
    <div className="flex h-full flex-col items-center justify-center bg-warm-50">
      <div className="text-6xl">🌅</div>
      <div className="mt-4 text-2xl font-bold text-warm-600">晓</div>
    </div>
  );
}

export default function App() {
  const plansHydrated = usePlanStore((s) => s.hydrated);
  const quotesHydrated = useQuoteStore((s) => s.hydrated);
  const settingsHydrated = useSettingsStore((s) => s.hydrated);
  const themeMode = useSettingsStore((s) => s.settings.themeMode);
  const onboarded = useSettingsStore((s) => s.settings.onboarded);
  const activeTab = useUIStore((s) => s.activeTab);
  const planEditorOpen = useUIStore((s) => s.planEditorOpen);

  // 提醒调度与通知点击监听
  useReminderScheduler();
  useNotificationTap();
  useAppState();

  // 主题应用
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', themeMode === 'dark');
    root.setAttribute('data-theme', themeMode);
  }, [themeMode]);

  // 状态栏样式
  useEffect(() => {
    if (!isNative) return;
    void StatusBar.setStyle({ style: Style.Light }).catch(() => undefined);
    void StatusBar.setOverlaysWebView({ overlay: true }).catch(() => undefined);
  }, []);

  if (!plansHydrated || !quotesHydrated || !settingsHydrated) {
    return <Splash />;
  }

  return (
    <div className="relative min-h-full overflow-x-hidden text-slate-800 dark:text-slate-100">
      <AppBackground />
      <div className="pb-28">
        <StatusBarSpacer />
        {activeTab === 'today' && <TodayPage />}
        {activeTab === 'plans' && <PlansPage />}
        {activeTab === 'stats' && <StatsPage />}
        {activeTab === 'settings' && <SettingsPage />}
      </div>
      <BottomNav />
      {planEditorOpen && <PlanForm />}
      <FullScreenReminder />
      {!onboarded && <PermissionOnboarding />}
    </div>
  );
}
