// 计划总览：坚持天数、总完成率、每个时间段完成次数。
import { useMemo } from 'react';
import type { Plan } from '@/types';
import { usePlanStore } from '@/store/usePlanStore';
import { todayKey, dayIndexForPlan } from '@/lib/date';

interface PlanOverviewProps {
  plan: Plan;
}

export function PlanOverview({ plan }: PlanOverviewProps) {
  const timeSlots = usePlanStore((s) => s.timeSlots);

  const stats = useMemo(() => {
    const today = todayKey();
    const di = dayIndexForPlan(plan, today);
    const elapsedDays =
      di < 0
        ? 0
        : Math.min(di + 1, plan.durationDays);

    const planSlots = timeSlots.filter((s) => s.planId === plan.id);
    const elapsedSlots = planSlots.filter((s) => s.dayIndex < elapsedDays);
    const done = elapsedSlots.filter((s) => s.completed).length;
    const rate = elapsedSlots.length > 0 ? done / elapsedSlots.length : 0;

    // 每个时间段（按 开始-结束 + 事项）完成次数
    const perSlotMap = new Map<string, { done: number; total: number }>();
    for (const slot of elapsedSlots) {
      const key = `${slot.startTime}-${slot.endTime} ${slot.task}`;
      const cur = perSlotMap.get(key) ?? { done: 0, total: 0 };
      cur.total++;
      if (slot.completed) cur.done++;
      perSlotMap.set(key, cur);
    }

    return {
      elapsedDays,
      rate,
      done,
      total: elapsedSlots.length,
      perSlot: Array.from(perSlotMap.entries()),
    };
  }, [plan, timeSlots]);

  return (
    <div className="xiao-card overflow-hidden">
      <div className="h-1.5 w-full" style={{ backgroundColor: plan.color }} />
      <div className="p-4">
        <h3 className="text-lg font-bold">{plan.name}</h3>

        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl bg-warm-50 p-3 dark:bg-night-700/50">
            <p className="text-2xl font-bold text-warm-600 dark:text-warm-400">
              {stats.elapsedDays}
            </p>
            <p className="text-xs text-slate-500 dark:text-night-300">坚持天数</p>
          </div>
          <div className="rounded-2xl bg-warm-50 p-3 dark:bg-night-700/50">
            <p className="text-2xl font-bold text-warm-600 dark:text-warm-400">
              {Math.round(stats.rate * 100)}%
            </p>
            <p className="text-xs text-slate-500 dark:text-night-300">总完成率</p>
          </div>
          <div className="rounded-2xl bg-warm-50 p-3 dark:bg-night-700/50">
            <p className="text-2xl font-bold text-warm-600 dark:text-warm-400">
              {stats.done}/{stats.total}
            </p>
            <p className="text-xs text-slate-500 dark:text-night-300">完成次数</p>
          </div>
        </div>

        {stats.perSlot.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-semibold text-slate-500 dark:text-night-300">每个时间段完成情况</p>
            {stats.perSlot.map(([key, { done, total }]) => (
              <div key={key} className="flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-night-200">{key}</span>
                <span
                  className={`font-semibold ${
                    done === total ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {done}/{total}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
