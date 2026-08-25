// 计划创建 / 编辑全屏表单。
import { useEffect, useMemo, useState } from 'react';
import { useUIStore } from '@/store/useUIStore';
import { usePlanStore, PLAN_COLORS, type TimeSlotInput } from '@/store/usePlanStore';
import { validateSlots, dateKeyForDayIndexByStart, formatShortDate, todayKey } from '@/lib/date';
import { DayScheduleEditor } from './DayScheduleEditor';

/** 跳过周末选项（0=周日 … 6=周六） */
const SKIP_OPTIONS: { label: string; value: number[] }[] = [
  { label: '每天', value: [] },
  { label: '跳过周六', value: [6] },
  { label: '跳过周日', value: [0] },
  { label: '跳过周末', value: [0, 6] },
];

function sameSkip(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort((x, y) => x - y);
  const sb = [...b].sort((x, y) => x - y);
  return sa.every((v, i) => v === sb[i]);
}

export function PlanForm() {
  const editingPlanId = useUIStore((s) => s.editingPlanId);
  const closePlanEditor = useUIStore((s) => s.closePlanEditor);
  const plans = usePlanStore((s) => s.plans);
  const timeSlots = usePlanStore((s) => s.timeSlots);
  const createPlan = usePlanStore((s) => s.createPlan);
  const updatePlan = usePlanStore((s) => s.updatePlan);
  const updateDaySchedule = usePlanStore((s) => s.updateDaySchedule);

  const isEdit = editingPlanId != null;
  const editingPlan = useMemo(
    () => plans.find((p) => p.id === editingPlanId),
    [plans, editingPlanId],
  );

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(todayKey());
  const [durationDays, setDurationDays] = useState(21);
  const [color, setColor] = useState(PLAN_COLORS[0]);
  const [skipDays, setSkipDays] = useState<number[]>([]);
  const [applyToAllDays, setApplyToAllDays] = useState(true);

  // 编辑模式：按天保存时间表草稿
  const [daysSlots, setDaysSlots] = useState<Record<number, TimeSlotInput[]>>({});
  const [currentDayIndex, setCurrentDayIndex] = useState(0);
  // 创建模式：单一模板
  const [templateSlots, setTemplateSlots] = useState<TimeSlotInput[]>([]);

  const [error, setError] = useState<string | null>(null);

  // 初始化表单
  useEffect(() => {
    if (isEdit && editingPlan) {
      setName(editingPlan.name);
      setDescription(editingPlan.description ?? '');
      setStartDate(editingPlan.startDate);
      setDurationDays(editingPlan.durationDays);
      setColor(editingPlan.color);
      setSkipDays(editingPlan.skipDays ?? []);
      setCurrentDayIndex(0);
      const map: Record<number, TimeSlotInput[]> = {};
      for (const slot of timeSlots.filter((s) => s.planId === editingPlan.id)) {
        const arr = map[slot.dayIndex] ?? (map[slot.dayIndex] = []);
        arr.push({ startTime: slot.startTime, endTime: slot.endTime, task: slot.task });
      }
      for (const arr of Object.values(map)) {
        arr.sort((a, b) => a.startTime.localeCompare(b.startTime));
      }
      setDaysSlots(map);
    } else {
      setName('');
      setDescription('');
      setStartDate(todayKey());
      setDurationDays(21);
      setColor(PLAN_COLORS[0]);
      setSkipDays([]);
      setApplyToAllDays(true);
      setTemplateSlots([]);
      setDaysSlots({});
      setCurrentDayIndex(0);
    }
    setError(null);
  }, [isEdit, editingPlan, timeSlots]);

  const currentSlots = useMemo<TimeSlotInput[]>(() => {
    if (!isEdit) return templateSlots;
    return daysSlots[currentDayIndex] ?? [];
  }, [isEdit, templateSlots, daysSlots, currentDayIndex]);

  const setCurrentSlots = (slots: TimeSlotInput[]) => {
    if (!isEdit) {
      setTemplateSlots(slots);
    } else {
      setDaysSlots((prev) => ({ ...prev, [currentDayIndex]: slots }));
    }
  };

  const copyPrevious = () => {
    if (currentDayIndex <= 0) return;
    const prev = daysSlots[currentDayIndex - 1] ?? [];
    if (prev.length === 0) return;
    setDaysSlots((s) => ({
      ...s,
      [currentDayIndex]: prev.map((slot) => ({ ...slot })),
    }));
  };

  const applyFollowing = () => {
    const src = daysSlots[currentDayIndex] ?? [];
    setDaysSlots((s) => {
      const next = { ...s };
      for (let d = currentDayIndex + 1; d < durationDays; d++) {
        next[d] = src.map((slot) => ({ ...slot }));
      }
      return next;
    });
  };

  const handleSave = () => {
    if (!name.trim()) {
      setError('请填写计划名称');
      return;
    }
    if (durationDays < 1 || durationDays > 361) {
      setError('持续天数需在 1 ~ 361 之间');
      return;
    }

    if (isEdit && editingPlan) {
      // 校验每一天
      for (let d = 0; d < durationDays; d++) {
        const err = validateSlots(daysSlots[d] ?? []);
        if (err) {
          setCurrentDayIndex(d);
          setError(`第 ${d + 1} 天：${err}`);
          return;
        }
      }
      updatePlan(editingPlan.id, { name, description, startDate, color, durationDays, skipDays });
      for (let d = 0; d < durationDays; d++) {
        updateDaySchedule(editingPlan.id, d, daysSlots[d] ?? []);
      }
      closePlanEditor();
    } else {
      const err = validateSlots(templateSlots);
      if (err) {
        setError(err);
        return;
      }
      createPlan({
        name,
        description,
        startDate,
        durationDays,
        skipDays,
        color,
        slots: templateSlots,
        applyToAllDays,
      });
      closePlanEditor();
    }
  };

  const dayLabel = isEdit
    ? `第 ${currentDayIndex + 1} 天 · ${formatShortDate(dateKeyForDayIndexByStart(startDate, skipDays, currentDayIndex))}`
    : '每日时间表';

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-warm-50/95 dark:bg-slate-900/95">
      {/* 头部 */}
      <div className="flex shrink-0 items-center justify-between px-4 pb-3 pt-[var(--xiao-safe-top)]">
        <button onClick={closePlanEditor} className="rounded-full px-3 py-2 text-warm-600 dark:text-warm-400">
          取消
        </button>
        <h2 className="text-lg font-bold">{isEdit ? '编辑计划' : '新建计划'}</h2>
        <button onClick={handleSave} className="rounded-full bg-gradient-to-r from-warm-400 to-warm-600 px-5 py-2 font-semibold text-white shadow-soft transition active:scale-95">
          保存
        </button>
      </div>

      {/* 内容 */}
      <div className="flex-1 space-y-5 overflow-y-auto px-4 pb-8">
        {/* 基本信息 */}
        <section className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-500">计划名称</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：晨间学习计划"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-600 dark:bg-slate-800"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-500">计划描述（可选）</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="简单描述这个计划的目标"
              rows={2}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-600 dark:bg-slate-800"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-500">开始日期</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-600 dark:bg-slate-800"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-500">持续天数（1~361）</span>
              <input
                type="number"
                min={1}
                max={361}
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value) || 1)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-600 dark:bg-slate-800"
              />
            </label>
          </div>

          <div>
            <span className="mb-1 block text-sm font-medium text-slate-500">跳过周末</span>
            <div className="flex flex-wrap gap-2">
              {SKIP_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  onClick={() => setSkipDays(opt.value)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                    sameSkip(skipDays, opt.value)
                      ? 'bg-warm-500 text-white shadow-soft'
                      : 'bg-white/70 text-slate-600 dark:bg-slate-700/70 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {skipDays.length > 0 && (
              <p className="mt-1 text-xs text-slate-400">
                已跳过这些天，持续天数按「实际执行的天数」计算
              </p>
            )}
          </div>

          <div>
            <span className="mb-1 block text-sm font-medium text-slate-500">计划颜色</span>
            <div className="flex flex-wrap gap-2">
              {PLAN_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`h-9 w-9 rounded-full transition ${
                    color === c ? 'ring-2 ring-offset-2 ring-warm-500' : ''
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`选择颜色 ${c}`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* 时间表 */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">{dayLabel}</h3>
            {isEdit && (
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentDayIndex((d) => Math.max(0, d - 1))}
                  disabled={currentDayIndex === 0}
                  className="rounded-full bg-white/70 px-3 py-1 text-sm disabled:opacity-40 dark:bg-slate-700/70"
                >
                  ‹
                </button>
                <button
                  onClick={() => setCurrentDayIndex((d) => Math.min(durationDays - 1, d + 1))}
                  disabled={currentDayIndex >= durationDays - 1}
                  className="rounded-full bg-white/70 px-3 py-1 text-sm disabled:opacity-40 dark:bg-slate-700/70"
                >
                  ›
                </button>
              </div>
            )}
          </div>

          {!isEdit && (
            <label className="mb-3 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={applyToAllDays}
                onChange={(e) => setApplyToAllDays(e.target.checked)}
                className="h-4 w-4 accent-warm-500"
              />
              每天使用同一模板（后续可单日调整）
            </label>
          )}

          <DayScheduleEditor
            slots={currentSlots}
            onChange={setCurrentSlots}
            error={error}
            onCopyPrevious={isEdit ? copyPrevious : undefined}
            onApplyToFollowing={isEdit ? applyFollowing : undefined}
            canCopyPrevious={currentDayIndex > 0}
          />
        </section>
      </div>

      {/* 底部固定按钮：取消 + 保存 */}
      <div className="shrink-0 flex gap-3 border-t border-slate-200/60 bg-white/85 px-4 pb-[var(--xiao-safe-bottom)] pt-3 backdrop-blur dark:border-slate-700 dark:bg-slate-900/85">
        <button
          onClick={closePlanEditor}
          className="flex-1 rounded-2xl border border-slate-200 bg-white py-3.5 text-base font-semibold text-slate-600 transition active:scale-[0.98] dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
        >
          取消
        </button>
        <button
          onClick={handleSave}
          className="flex-1 rounded-2xl bg-gradient-to-r from-warm-400 to-warm-600 py-3.5 text-base font-bold text-white shadow-soft transition active:scale-[0.98]"
        >
          保存计划
        </button>
      </div>
    </div>
  );
}
