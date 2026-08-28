// 今日视图：合并所有进行中计划的今日时间轴 + 计划筛选。
import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { usePlanStore } from '@/store/usePlanStore';
import { useUIStore } from '@/store/useUIStore';
import { todayKey, dayIndexForPlan, isTimeInRange, formatChineseDate } from '@/lib/date';
import { TimeSlotCard } from '@/components/today/TimeSlotCard';
import { EmptyState } from '@/components/ui/EmptyState';

export function TodayPage() {
  const plans = usePlanStore((s) => s.plans);
  const timeSlots = usePlanStore((s) => s.timeSlots);
  const toggleSlotCompleted = usePlanStore((s) => s.toggleSlotCompleted);
  const setTab = useUIStore((s) => s.setTab);
  const openPlanEditor = useUIStore((s) => s.openPlanEditor);
  const introPlayed = useUIStore((s) => s.introPlayed);

  const [filter, setFilter] = useState<string>('all');

  const activePlans = useMemo(() => plans.filter((p) => p.status === 'active'), [plans]);
  const today = todayKey();
  const nowTime = format(new Date(), 'HH:mm');

  // 今日有效的计划（开始日期 <= 今天 <= 结束日期）
  const todayPlans = useMemo(
    () => activePlans.filter((p) => dayIndexForPlan(p, today) >= 0),
    [activePlans, today],
  );

  // 合并今日所有时间段
  const todaySlots = useMemo(() => {
    const result: { plan: (typeof todayPlans)[number]; slot: (typeof timeSlots)[number] }[] = [];
    for (const plan of todayPlans) {
      const di = dayIndexForPlan(plan, today);
      for (const slot of timeSlots.filter((s) => s.planId === plan.id && s.dayIndex === di)) {
        result.push({ plan, slot });
      }
    }
    result.sort((a, b) => a.slot.startTime.localeCompare(b.slot.startTime));
    return result;
  }, [todayPlans, timeSlots, today]);

  const visibleSlots = useMemo(
    () => (filter === 'all' ? todaySlots : todaySlots.filter((s) => s.plan.id === filter)),
    [todaySlots, filter],
  );

  if (activePlans.length === 0) {
    return (
      <EmptyState
        message="还没有计划，从今天开始，迈出第一步吧。"
        actionLabel="制定我的第一个计划"
        onAction={() => {
          setTab('plans');
          openPlanEditor();
        }}
      />
    );
  }

  return (
    <div className="px-4 pt-4">
      <header
        className={`mb-5 ${introPlayed ? '' : 'animate-slide-up'}`}
        style={introPlayed ? undefined : { animationDelay: '50ms', animationFillMode: 'both' }}
      >
        <p className="text-sm font-medium text-warm-600/80 dark:text-warm-400/80">{formatChineseDate(today)}</p>
        <h1 className="mt-1 flex flex-wrap items-baseline gap-x-2 text-xl font-bold">
          <span className="text-gradient">今日</span>
          <span className="text-sm font-normal text-slate-500 dark:text-night-300">· 共 {todayPlans.length} 个计划</span>
        </h1>
      </header>

      {/* 筛选 */}
      {todayPlans.length > 0 && (
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setFilter('all')}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 ${
              filter === 'all'
                ? 'bg-gradient-to-r from-warm-600 to-warm-700 text-white'
                : 'bg-white/70 text-slate-600 dark:bg-night-700/70 dark:text-night-200'
            }`}
          >
            全部
          </button>
          {todayPlans.map((plan) => (
            <button
              key={plan.id}
              onClick={() => setFilter(plan.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 ${
                filter === plan.id
                  ? 'bg-gradient-to-r from-warm-600 to-warm-700 text-white'
                  : 'bg-white/70 text-slate-600 dark:bg-night-700/70 dark:text-night-200'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: plan.color }} />
              {plan.name}
            </button>
          ))}
        </div>
      )}

      {/* 时间轴 */}
      {visibleSlots.length === 0 ? (
        <p className="py-16 text-center text-slate-500 dark:text-night-300">今天没有安排</p>
      ) : (
        <div className="space-y-3">
          {visibleSlots.map(({ plan, slot }, i) => (
            <TimeSlotCard
              key={slot.id}
              plan={plan}
              slot={slot}
              isCurrent={isTimeInRange(nowTime, slot.startTime, slot.endTime)}
              onToggle={() => toggleSlotCompleted(slot.id)}
              introDelay={introPlayed ? undefined : 80 + i * 30}
            />
          ))}
        </div>
      )}
    </div>
  );
}
