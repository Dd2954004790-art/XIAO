// AI 生成的计划预览卡片：复用首页计划卡视觉。
import { PLAN_COLORS } from '@/store/usePlanStore';
import type { AIGeneratedPlan } from '@/lib/deepseek';

const SKIP_LABELS: Record<number, string> = {
  0: '周日',
  1: '周一',
  2: '周二',
  3: '周三',
  4: '周四',
  5: '周五',
  6: '周六',
};

export function PlanPreviewCard({ plan }: { plan: AIGeneratedPlan }) {
  const color = PLAN_COLORS[plan.colorIndex] ?? PLAN_COLORS[0];
  return (
    <div className="xiao-card relative overflow-hidden p-5">
      <span className="absolute left-0 top-0 h-full w-1.5" style={{ backgroundColor: color }} />
      <div className="ml-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-bold">{plan.name}</h3>
          <span className="shrink-0 rounded-full bg-warm-100 px-2.5 py-1 text-xs font-medium text-warm-700 dark:bg-warm-900/30 dark:text-warm-300">
            {plan.durationDays} 天
          </span>
        </div>
        {plan.description && (
          <p className="mt-1 text-sm text-slate-500 dark:text-night-300">{plan.description}</p>
        )}
        {plan.skipDays.length > 0 && (
          <p className="mt-2 text-xs text-slate-500 dark:text-night-300">
            跳过 {plan.skipDays.map((d) => SKIP_LABELS[d]).join('、')}
          </p>
        )}
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-night-700">
          {plan.slots.map((s, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="w-[86px] shrink-0 text-xs font-semibold text-slate-500 dark:text-night-300">
                {s.startTime} – {s.endTime}
              </span>
              <span className="text-sm text-slate-700 dark:text-night-200">{s.task}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
