// 统计页：日历视图 + 计划总览 + 历史某天详情。
import { useMemo, useState } from 'react';
import { usePlanStore } from '@/store/usePlanStore';
import { dayIndexForPlan, formatChineseDate } from '@/lib/date';
import { CalendarView } from '@/components/stats/CalendarView';
import { PlanOverview } from '@/components/stats/PlanOverview';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';

export function StatsPage() {
  const plans = usePlanStore((s) => s.plans);
  const timeSlots = usePlanStore((s) => s.timeSlots);
  const [selectedPlanId, setSelectedPlanId] = useState<string | 'all'>('all');
  const [detailDate, setDetailDate] = useState<string | null>(null);

  const activePlans = useMemo(() => plans.filter((p) => p.status === 'active'), [plans]);

  const overviewPlans = useMemo(
    () => (selectedPlanId === 'all' ? activePlans : activePlans.filter((p) => p.id === selectedPlanId)),
    [activePlans, selectedPlanId],
  );

  const detailSlots = useMemo(() => {
    if (!detailDate) return [];
    const scope = selectedPlanId === 'all' ? activePlans : activePlans.filter((p) => p.id === selectedPlanId);
    const result: { planName: string; color: string; startTime: string; endTime: string; task: string; completed: boolean }[] = [];
    for (const plan of scope) {
      const di = dayIndexForPlan(plan, detailDate);
      if (di < 0) continue;
      for (const slot of timeSlots.filter((s) => s.planId === plan.id && s.dayIndex === di)) {
        result.push({
          planName: plan.name,
          color: plan.color,
          startTime: slot.startTime,
          endTime: slot.endTime,
          task: slot.task,
          completed: slot.completed,
        });
      }
    }
    return result.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [detailDate, selectedPlanId, activePlans, timeSlots]);

  if (activePlans.length === 0) {
    return (
      <EmptyState message="还没有计划，完成计划后即可查看统计。" />
    );
  }

  return (
    <div className="space-y-4 px-4 pt-4">
      <h1 className="text-xl font-bold">统计</h1>

      {/* 计划筛选 */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setSelectedPlanId('all')}
          className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium ${
            selectedPlanId === 'all'
              ? 'bg-warm-500 text-white'
              : 'bg-white/70 text-slate-600 dark:bg-slate-700/70 dark:text-slate-300'
          }`}
        >
          全部计划
        </button>
        {activePlans.map((plan) => (
          <button
            key={plan.id}
            onClick={() => setSelectedPlanId(plan.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium ${
              selectedPlanId === plan.id
                ? 'bg-gradient-to-r from-warm-500 to-rose-500 text-white'
                : 'bg-white/70 text-slate-600 dark:bg-slate-700/70 dark:text-slate-300'
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: plan.color }} />
            {plan.name}
          </button>
        ))}
      </div>

      <CalendarView selectedPlanId={selectedPlanId} onSelectDay={setDetailDate} />

      <div className="space-y-4">
        {overviewPlans.map((plan) => (
          <PlanOverview key={plan.id} plan={plan} />
        ))}
      </div>

      {/* 某天详情 */}
      <Modal open={detailDate != null} onClose={() => setDetailDate(null)}>
        {detailDate && (
          <div>
            <h3 className="mb-3 text-lg font-bold">{formatChineseDate(detailDate)}</h3>
            {detailSlots.length === 0 ? (
              <p className="py-6 text-center text-slate-400">这一天没有安排</p>
            ) : (
              <div className="space-y-2">
                {detailSlots.map((slot, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-700/50"
                  >
                    <span className="h-6 w-1.5 rounded-full" style={{ backgroundColor: slot.color }} />
                    <div className="flex-1">
                      <p className="text-sm font-semibold">
                        {slot.startTime}–{slot.endTime}
                      </p>
                      <p className={`text-sm ${slot.completed ? 'text-slate-400 line-through' : ''}`}>
                        {slot.task}
                      </p>
                      <p className="text-xs text-slate-400">{slot.planName}</p>
                    </div>
                    {slot.completed ? (
                      <span className="text-green-500">✓ 已完成</span>
                    ) : (
                      <span className="text-slate-400">未完成</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
