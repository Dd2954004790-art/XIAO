// 标签页切换：根据方向做 iOS 横向滑动转场（旧页反向滑出 + 新页滑入）。
import { useEffect, useRef, useState } from 'react';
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

const TAB_DURATION_MS = 300;

export function TabSwitcher() {
  const activeTab = useUIStore((s) => s.activeTab);
  const [current, setCurrent] = useState<TabKey>(activeTab);
  const [leaving, setLeaving] = useState<{ tab: TabKey; dir: 'fwd' | 'back' } | null>(null);
  const idxRef = useRef(ORDER.indexOf(activeTab));
  const currentRef = useRef<TabKey>(activeTab);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const idx = ORDER.indexOf(activeTab);
    if (idx === idxRef.current) return;
    const dir: 'fwd' | 'back' = idx > idxRef.current ? 'fwd' : 'back';
    setLeaving({ tab: currentRef.current, dir });
    setCurrent(activeTab);
    currentRef.current = activeTab;
    idxRef.current = idx;
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setLeaving(null), TAB_DURATION_MS);
  }, [activeTab]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  return (
    <div className="relative">
      {leaving && (
        <div
          key={leaving.tab}
          className={`pointer-events-none absolute inset-0 ${
            leaving.dir === 'fwd' ? 'animate-tab-exit-fwd' : 'animate-tab-exit-back'
          }`}
          aria-hidden="true"
        >
          {PAGES[leaving.tab]}
        </div>
      )}
      <div
        key={current}
        className={leaving ? (leaving.dir === 'fwd' ? 'animate-tab-fwd' : 'animate-tab-back') : ''}
      >
        {PAGES[current]}
      </div>
    </div>
  );
}
