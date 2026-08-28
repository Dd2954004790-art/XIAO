// 计划页：计划列表 + AI 生成入口 + 新建入口。
import { usePlanStore } from '@/store/usePlanStore';
import { useUIStore } from '@/store/useUIStore';
import { PlanList } from '@/components/plan/PlanList';
import { Icon } from '@/components/ui/Icon';

export function PlansPage() {
  const plans = usePlanStore((s) => s.plans);
  const openPlanEditor = useUIStore((s) => s.openPlanEditor);
  const openAIPage = useUIStore((s) => s.openAIPage);

  return (
    <div className="px-4 pt-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">我的计划</h1>
        <button
          onClick={() => openPlanEditor()}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-warm-600 to-warm-700 px-5 py-2 text-sm font-semibold text-white shadow-soft transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2"
        >
          <Icon name="plus" size={18} />
          新建计划
        </button>
      </div>

      <button
        onClick={openAIPage}
        className="mb-4 flex w-full items-center gap-3 rounded-3xl bg-gradient-to-r from-warm-600 to-warm-700 p-4 text-left text-white shadow-soft transition active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
          <Icon name="sparkles" size={24} />
        </span>
        <span className="flex-1">
          <span className="block font-bold">AI 生成计划</span>
          <span className="block text-xs text-white/80">让 DeepSeek 为你量身定制计划</span>
        </span>
        <Icon name="chevron-right" size={20} className="text-white/80" />
      </button>

      <PlanList plans={plans} onEmpty={() => openPlanEditor()} />
    </div>
  );
}
