// 日历视图：按天显示完成率（绿=完成，黄=部分，灰=无）。
import { useMemo, useState } from 'react';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  addDays,
  isSameMonth,
  format,
} from 'date-fns';
import { usePlanStore } from '@/store/usePlanStore';
import { toDateKey, dayIndexForPlan, todayKey } from '@/lib/date';

interface CalendarViewProps {
  selectedPlanId: string | 'all';
  onSelectDay: (dateKey: string) => void;
}

function dayStats(planIds: string[], dateKey: string): { done: number; total: number } {
  const { plans, timeSlots } = usePlanStore.getState();
  let done = 0;
  let total = 0;
  for (const plan of plans) {
    if (planIds.length > 0 && !planIds.includes(plan.id)) continue;
    const di = dayIndexForPlan(plan, dateKey);
    if (di < 0) continue;
    for (const slot of timeSlots.filter((s) => s.planId === plan.id && s.dayIndex === di)) {
      total++;
      if (slot.completed) done++;
    }
  }
  return { done, total };
}

export function CalendarView({ selectedPlanId, onSelectDay }: CalendarViewProps) {
  const plans = usePlanStore((s) => s.plans);
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));
  const today = todayKey();

  const planIds = useMemo(
    () =>
      selectedPlanId === 'all'
        ? plans.filter((p) => p.status === 'active').map((p) => p.id)
        : [selectedPlanId],
    [selectedPlanId, plans],
  );

  const cells = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    const end = endOfMonth(cursor);
    const list: Date[] = [];
    let d = start;
    while (d <= end) {
      list.push(d);
      d = addDays(d, 1);
    }
    return list;
  }, [cursor]);

  const weekdays = ['一', '二', '三', '四', '五', '六', '日'];

  return (
    <div className="xiao-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <button
          onClick={() => setCursor((c) => addDays(c, -30))}
          className="rounded-full bg-white/70 px-3 py-1 text-sm dark:bg-slate-700/70"
        >
          ‹
        </button>
        <span className="font-semibold">{format(cursor, 'yyyy年 M月')}</span>
        <button
          onClick={() => setCursor((c) => addDays(c, 30))}
          className="rounded-full bg-white/70 px-3 py-1 text-sm dark:bg-slate-700/70"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-400">
        {weekdays.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {cells.map((date) => {
          const key = toDateKey(date);
          const inMonth = isSameMonth(date, cursor);
          const { done, total } = dayStats(planIds, key);
          const isToday = key === today;
          let bg = 'bg-transparent text-slate-300';
          if (total > 0) {
            if (done === total) bg = 'bg-green-500 text-white';
            else if (done > 0) bg = 'bg-amber-400 text-white';
            else bg = 'bg-slate-300 text-slate-600 dark:bg-slate-600 dark:text-slate-200';
          }
          return (
            <button
              key={key}
              onClick={() => onSelectDay(key)}
              className={`flex aspect-square flex-col items-center justify-center rounded-xl text-sm font-medium transition active:scale-90 ${
                inMonth ? bg : 'opacity-30'
              } ${isToday ? 'ring-2 ring-warm-400' : ''}`}
            >
              {format(date, 'd')}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-center gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-green-500" /> 已完成
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> 部分完成
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" /> 未完成
        </span>
      </div>
    </div>
  );
}
