// 计划页：计划列表 + 新建入口。
import { usePlanStore } from '@/store/usePlanStore';
import { useUIStore } from '@/store/useUIStore';
import { PlanList } from '@/components/plan/PlanList';

export function PlansPage() {
  const plans = usePlanStore((s) => s.plans);
  const openPlanEditor = useUIStore((s) => s.openPlanEditor);

  return (
    <div className="px-4 pt-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">我的计划</h1>
        <button
          onClick={() => openPlanEditor()}
          className="rounded-full bg-gradient-to-r from-warm-500 to-rose-500 px-5 py-2 text-sm font-semibold text-white shadow-soft transition active:scale-95"
        >
          + 新建计划
        </button>
      </div>
      <PlanList plans={plans} onEmpty={() => openPlanEditor()} />
    </div>
  );
}
