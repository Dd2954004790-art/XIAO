// 标签页切换：根据方向做 iOS 横向滑动转场。
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { useUIStore, type TabKey } from '@/store/useUIStore';
import { TodayPage } from '@/pages/TodayPage';
import { PlansPage } from '@/pages/PlansPage';
import { StatsPage } from '@/pages/StatsPage';
import { SettingsPage } from '@/pages/SettingsPage';

const ORDER: TabKey[] = ['today', 'plans', 'stats', 'settings'];

const PAGES: Record<TabKey, ReactNode> = {
  today: <TodayPage />,
  plans: <PlansPage />,
  stats: <StatsPage />,
  settings: <SettingsPage />,
};

export function TabSwitcher() {
  const activeTab = useUIStore((s) => s.activeTab);
  const prevRef = useRef<number | null>(null);
  const idx = ORDER.indexOf(activeTab);
  const dir = prevRef.current !== null && idx < prevRef.current ? 'back' : 'fwd';
  const hasPrev = prevRef.current !== null;

  useEffect(() => {
    prevRef.current = idx;
  }, [idx]);

  return (
    <div
      key={activeTab}
      className={!hasPrev ? '' : dir === 'fwd' ? 'animate-tab-fwd' : 'animate-tab-back'}
    >
      {PAGES[activeTab]}
    </div>
  );
}
