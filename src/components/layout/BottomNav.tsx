// 底部导航：今日 / 计划 / 统计 / 设置（统一 SVG 图标 + 渐变选中态）。
import { Icon, type IconName } from '@/components/ui/Icon';
import { Z } from '@/lib/layers';
import { useUIStore, type TabKey } from '@/store/useUIStore';

const items: { key: TabKey; label: string; icon: IconName }[] = [
  { key: 'today', label: '今日', icon: 'sun' },
  { key: 'plans', label: '计划', icon: 'calendar' },
  { key: 'stats', label: '统计', icon: 'chart' },
  { key: 'settings', label: '设置', icon: 'gear' },
];

export function BottomNav() {
  const activeTab = useUIStore((s) => s.activeTab);
  const setTab = useUIStore((s) => s.setTab);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 pb-[var(--xiao-safe-bottom)] animate-slide-up"
      style={{ zIndex: Z.nav, animationDelay: '50ms', animationFillMode: 'both' }}
    >
      <div className="mx-3 mb-3 flex items-center justify-around rounded-3xl bg-white/90 px-2 py-2 shadow-soft backdrop-blur-md dark:bg-night-800/90">
        {items.map((item) => {
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center gap-1 rounded-2xl py-1.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 ${
                active
                  ? 'bg-gradient-to-r from-warm-600 to-warm-700 text-white shadow-soft'
                  : 'text-slate-500 hover:text-slate-700 dark:text-night-300 dark:hover:text-night-100'
              }`}
            >
              <Icon name={item.icon} size={24} />
              <span className={`text-[11px] ${active ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
