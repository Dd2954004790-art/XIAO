// 计划页：计划列表 + AI 生成入口 + 新建入口。
import { usePlanStore } from '@/store/usePlanStore';
import { useUIStore } from '@/store/useUIStore';
import { PlanList } from '@/components/plan/PlanList';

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
          className="rounded-full bg-gradient-to-r from-warm-400 to-warm-600 px-5 py-2 text-sm font-semibold text-white shadow-soft transition active:scale-95"
        >
          + 新建计划
        </button>
      </div>

      <button
        onClick={openAIPage}
        className="mb-4 flex w-full items-center gap-3 rounded-3xl bg-gradient-to-r from-warm-400 to-warm-600 p-4 text-left text-white shadow-soft transition active:scale-[0.99]"
      >
        <span className="text-2xl">✨</span>
        <span className="flex-1">
          <span className="block font-bold">AI 生成计划</span>
          <span className="block text-xs text-white/80">让 DeepSeek 为你量身定制计划</span>
        </span>
        <span className="text-white/80">›</span>
      </button>

      <PlanList plans={plans} onEmpty={() => openPlanEditor()} />
    </div>
  );
}
