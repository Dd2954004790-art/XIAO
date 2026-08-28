// 计划创建 / 编辑全屏表单。
// 子组件使用 React.memo 隔离，确保"计划名称"与"时间段"两个区域的状态互不干扰。
import { useCallback, useEffect, useMemo, useState, memo } from 'react';
import { useUIStore } from '@/store/useUIStore';
import { usePlanStore, PLAN_COLORS, type TimeSlotInput } from '@/store/usePlanStore';
import { validateSlots, dateKeyForDayIndexByStart, formatShortDate, todayKey } from '@/lib/date';
import { DayScheduleEditor } from './DayScheduleEditor';
import { Icon } from '@/components/ui/Icon';
import { Z } from '@/lib/layers';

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

// ==================== 子组件：基本信息 ====================

interface BasicFieldsProps {
  name: string;
  onNameChange: (v: string) => void;
  description: string;
  onDescriptionChange: (v: string) => void;
  startDate: string;
  onStartDateChange: (v: string) => void;
  durationDays: number;
  onDurationDaysChange: (v: number) => void;
  skipDays: number[];
  onSkipDaysChange: (v: number[]) => void;
  color: string;
  onColorChange: (v: string) => void;
}

const PlanBasicFields = memo(function PlanBasicFields({
  name,
  onNameChange,
  description,
  onDescriptionChange,
  startDate,
  onStartDateChange,
  durationDays,
  onDurationDaysChange,
  skipDays,
  onSkipDaysChange,
  color,
  onColorChange,
}: BasicFieldsProps) {
  return (
    <section className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-500 dark:text-night-300">计划名称</span>
        <input
          type="text"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="例如：晨间学习计划"
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:border-night-600 dark:bg-night-800"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-500 dark:text-night-300">计划描述（可选）</span>
        <textarea
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="简单描述这个计划的目标"
          rows={2}
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:border-night-600 dark:bg-night-800"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-500 dark:text-night-300">开始日期</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:border-night-600 dark:bg-night-800"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-500 dark:text-night-300">持续天数（1~361）</span>
          <input
            type="number"
            min={1}
            max={361}
            value={durationDays}
            onChange={(e) => onDurationDaysChange(Number(e.target.value) || 1)}
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:border-night-600 dark:bg-night-800"
          />
        </label>
      </div>

      <div>
        <span className="mb-1 block text-sm font-medium text-slate-500 dark:text-night-300">跳过周末</span>
        <div className="flex flex-wrap gap-2">
          {SKIP_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              onClick={() => onSkipDaysChange(opt.value)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 ${
                sameSkip(skipDays, opt.value)
                  ? 'bg-gradient-to-r from-warm-600 to-warm-700 text-white shadow-soft'
                  : 'bg-white/70 text-slate-600 dark:bg-night-700/70 dark:text-night-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {skipDays.length > 0 && (
          <p className="mt-1 text-xs text-slate-500 dark:text-night-300">
            已跳过这些天，持续天数按「实际执行的天数」计算
          </p>
        )}
      </div>

      <div>
        <span className="mb-1 block text-sm font-medium text-slate-500 dark:text-night-300">计划颜色</span>
        <div className="flex flex-wrap gap-2">
          {PLAN_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => onColorChange(c)}
              className={`h-11 w-11 rounded-full transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2 ${
                color === c ? 'ring-2 ring-offset-2 ring-warm-500' : ''
              }`}
              style={{ backgroundColor: c }}
              aria-label={`选择颜色 ${c}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
});

// ==================== 子组件：时间表区域 ====================

interface ScheduleSectionProps {
  isEdit: boolean;
  currentSlots: TimeSlotInput[];
  onSlotsChange: (slots: TimeSlotInput[]) => void;
  error: string | null;
  currentDayIndex: number;
  onDayIndexChange: (d: number) => void;
  durationDays: number;
  startDate: string;
  skipDays: number[];
  applyToAllDays: boolean;
  onApplyToAllDaysChange: (v: boolean) => void;
  onCopyPrevious: (() => void) | undefined;
  onApplyFollowing: (() => void) | undefined;
  canCopyPrevious: boolean;
}

const PlanScheduleSection = memo(function PlanScheduleSection({
  isEdit,
  currentSlots,
  onSlotsChange,
  error,
  currentDayIndex,
  onDayIndexChange,
  durationDays,
  startDate,
  skipDays,
  applyToAllDays,
  onApplyToAllDaysChange,
  onCopyPrevious,
  onApplyFollowing,
  canCopyPrevious,
}: ScheduleSectionProps) {
  const dayLabel = isEdit
    ? `第 ${currentDayIndex + 1} 天 · ${formatShortDate(dateKeyForDayIndexByStart(startDate, skipDays, currentDayIndex))}`
    : '每日时间表';

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-semibold">{dayLabel}</h3>
        {isEdit && (
          <div className="flex gap-2">
            <button
              onClick={() => onDayIndexChange(Math.max(0, currentDayIndex - 1))}
              disabled={currentDayIndex === 0}
              aria-label="前一天"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 disabled:opacity-40 dark:bg-night-700/70"
            >
              <Icon name="chevron-left" size={18} />
            </button>
            <button
              onClick={() => onDayIndexChange(Math.min(durationDays - 1, currentDayIndex + 1))}
              disabled={currentDayIndex >= durationDays - 1}
              aria-label="后一天"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 disabled:opacity-40 dark:bg-night-700/70"
            >
              <Icon name="chevron-right" size={18} />
            </button>
          </div>
        )}
      </div>

      {!isEdit && (
        <label className="mb-3 flex items-center gap-2 text-sm text-slate-600 dark:text-night-200">
          <input
            type="checkbox"
            checked={applyToAllDays}
            onChange={(e) => onApplyToAllDaysChange(e.target.checked)}
            className="h-4 w-4 accent-warm-500"
          />
          每天使用同一模板（后续可单日调整）
        </label>
      )}

      <DayScheduleEditor
        slots={currentSlots}
        onChange={onSlotsChange}
        error={error}
        onCopyPrevious={onCopyPrevious}
        onApplyToFollowing={onApplyFollowing}
        canCopyPrevious={canCopyPrevious}
      />
    </section>
  );
});

// ==================== 父组件：状态持有 + 编排 ====================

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

  // 编辑模式：从 store 回填表单数据。新建模式依赖 key 强制全新挂载，无需手动重置。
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
    }
    setError(null);
  }, [isEdit, editingPlan, timeSlots]);

  const currentSlots = useMemo<TimeSlotInput[]>(() => {
    if (!isEdit) return templateSlots;
    return daysSlots[currentDayIndex] ?? [];
  }, [isEdit, templateSlots, daysSlots, currentDayIndex]);

  const setCurrentSlots = useCallback(
    (slots: TimeSlotInput[]) => {
      if (!isEdit) {
        setTemplateSlots(slots);
      } else {
        setDaysSlots((prev) => ({ ...prev, [currentDayIndex]: slots }));
      }
    },
    [isEdit, currentDayIndex],
  );

  const copyPrevious = useCallback(() => {
    if (currentDayIndex <= 0) return;
    const prev = daysSlots[currentDayIndex - 1] ?? [];
    if (prev.length === 0) return;
    setDaysSlots((s) => ({
      ...s,
      [currentDayIndex]: prev.map((slot) => ({ ...slot })),
    }));
  }, [currentDayIndex, daysSlots]);

  const applyFollowing = useCallback(() => {
    const src = daysSlots[currentDayIndex] ?? [];
    setDaysSlots((s) => {
      const next = { ...s };
      for (let d = currentDayIndex + 1; d < durationDays; d++) {
        next[d] = src.map((slot) => ({ ...slot }));
      }
      return next;
    });
  }, [currentDayIndex, daysSlots, durationDays]);

  const handleDayIndexChange = useCallback(
    (d: number) => setCurrentDayIndex(d),
    [],
  );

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

  return (
    <div className="fixed inset-0 flex flex-col bg-warm-50/95 dark:bg-night-900/95" style={{ zIndex: Z.planForm }}>
      {/* 头部 */}
      <div className="flex shrink-0 items-center justify-between px-4 pb-3 pt-[var(--xiao-safe-top)]">
        <button onClick={closePlanEditor} className="rounded-full px-3 py-2 text-warm-600 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:text-warm-400">
          取消
        </button>
        <h2 className="text-lg font-bold">{isEdit ? '编辑计划' : '新建计划'}</h2>
        <button onClick={handleSave} className="rounded-full bg-gradient-to-r from-warm-600 to-warm-700 px-5 py-2 font-semibold text-white shadow-soft transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2">
          保存
        </button>
      </div>

      {/* 内容 */}
      <div className="flex-1 space-y-5 overflow-y-auto px-4 pb-8">
        <PlanBasicFields
          name={name}
          onNameChange={setName}
          description={description}
          onDescriptionChange={setDescription}
          startDate={startDate}
          onStartDateChange={setStartDate}
          durationDays={durationDays}
          onDurationDaysChange={setDurationDays}
          skipDays={skipDays}
          onSkipDaysChange={setSkipDays}
          color={color}
          onColorChange={setColor}
        />

        <PlanScheduleSection
          isEdit={isEdit}
          currentSlots={currentSlots}
          onSlotsChange={setCurrentSlots}
          error={error}
          currentDayIndex={currentDayIndex}
          onDayIndexChange={handleDayIndexChange}
          durationDays={durationDays}
          startDate={startDate}
          skipDays={skipDays}
          applyToAllDays={applyToAllDays}
          onApplyToAllDaysChange={setApplyToAllDays}
          onCopyPrevious={isEdit ? copyPrevious : undefined}
          onApplyFollowing={isEdit ? applyFollowing : undefined}
          canCopyPrevious={currentDayIndex > 0}
        />
      </div>

      {/* 底部固定按钮 */}
      <div className="shrink-0 flex gap-3 border-t border-slate-200/60 bg-white/85 px-4 pb-[var(--xiao-safe-bottom)] pt-3 backdrop-blur dark:border-night-700 dark:bg-night-900/85">
        <button
          onClick={closePlanEditor}
          className="flex-1 rounded-2xl border border-slate-200 bg-white py-3.5 text-base font-semibold text-slate-600 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:border-night-600 dark:bg-night-800 dark:text-night-200"
        >
          取消
        </button>
        <button
          onClick={handleSave}
          className="flex-1 rounded-2xl bg-gradient-to-r from-warm-600 to-warm-700 py-3.5 text-base font-bold text-white shadow-soft transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2"
        >
          保存计划
        </button>
      </div>
    </div>
  );
}