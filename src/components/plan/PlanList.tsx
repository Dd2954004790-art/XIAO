// 计划列表。
import type { Plan } from '@/types';
import { usePlanStore } from '@/store/usePlanStore';
import { useUIStore } from '@/store/useUIStore';
import { formatShortDate, dateKeyForDayIndex, dayIndexForPlan, todayKey } from '@/lib/date';

interface PlanListProps {
  plans: Plan[];
  onEmpty?: () => void;
}

function completionForToday(planId: string): { done: number; total: number } {
  const { timeSlots, getPlanById } = usePlanStore.getState();
  const plan = getPlanById(planId);
  if (!plan) return { done: 0, total: 0 };
  const di = dayIndexForPlan(plan, todayKey());
  if (di < 0) return { done: 0, total: 0 };
  const slots = timeSlots.filter((s) => s.planId === planId && s.dayIndex === di);
  return { done: slots.filter((s) => s.completed).length, total: slots.length };
}

export function PlanList({ plans, onEmpty }: PlanListProps) {
  const deletePlan = usePlanStore((s) => s.deletePlan);
  const updatePlan = usePlanStore((s) => s.updatePlan);
  const openPlanEditor = useUIStore((s) => s.openPlanEditor);

  if (plans.length === 0) {
    return (
      <div className="py-16 text-center text-slate-500 dark:text-night-300">
        <p>还没有计划</p>
        {onEmpty && (
          <button
            onClick={onEmpty}
            className="mt-4 rounded-full bg-gradient-to-r from-warm-600 to-warm-700 px-6 py-2.5 text-white shadow-soft transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2"
          >
            新建计划
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {plans.map((plan, i) => {
        const { done, total } = completionForToday(plan.id);
        const endDate = dateKeyForDayIndex(plan, plan.durationDays - 1);
        return (
          <div
            key={plan.id}
            className="xiao-card overflow-hidden animate-card-in"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <div className="h-1.5 w-full" style={{ backgroundColor: plan.color }} />
            <div className="p-4">
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <h3 className="truncate text-lg font-bold">{plan.name}</h3>
                  {plan.description && (
                    <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-night-300">
                      {plan.description}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-500 dark:text-night-300">
                    {formatShortDate(plan.startDate)} – {formatShortDate(endDate)} · 共{' '}
                    {plan.durationDays} 天
                  </p>
                  {total > 0 && (
                    <p className="mt-1 text-xs text-warm-600 dark:text-warm-400">
                      今日完成 {done}/{total}
                    </p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                    plan.status === 'active'
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                      : 'bg-slate-200 text-slate-500 dark:bg-night-700 dark:text-night-300'
                  }`}
                >
                  {plan.status === 'active' ? '进行中' : plan.status === 'paused' ? '已暂停' : '已完成'}
                </span>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => openPlanEditor(plan.id)}
                  className="flex-1 rounded-full bg-warm-100 py-2 text-sm font-medium text-warm-700 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:bg-night-700 dark:text-warm-200"
                >
                  编辑
                </button>
                <button
                  onClick={() =>
                    updatePlan(plan.id, {
                      status: plan.status === 'active' ? 'paused' : 'active',
                    })
                  }
                  className="flex-1 rounded-full bg-white/70 py-2 text-sm font-medium text-slate-600 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:bg-night-700/70 dark:text-night-200"
                >
                  {plan.status === 'active' ? '暂停' : '继续'}
                </button>
                <button
                  onClick={() => {
                    if (confirm(`确定删除计划「${plan.name}」？`)) deletePlan(plan.id);
                  }}
                  className="rounded-full bg-white/70 px-4 py-2 text-sm font-medium text-red-500 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:bg-night-700/70 dark:text-red-300"
                >
                  删除
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
