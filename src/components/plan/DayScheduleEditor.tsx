// 单日时间表编辑器：时间段列表 + 添加/删除 + 复制前一天 + 应用到后续天。
import { memo } from 'react';
import type { TimeSlotInput } from '@/store/usePlanStore';
import { TimeSlotEditor } from './TimeSlotEditor';
import { Icon } from '@/components/ui/Icon';

interface DayScheduleEditorProps {
  slots: TimeSlotInput[];
  onChange: (slots: TimeSlotInput[]) => void;
  error?: string | null;
  onCopyPrevious?: () => void;
  onApplyToFollowing?: () => void;
  canCopyPrevious: boolean;
}

export const DayScheduleEditor = memo(function DayScheduleEditor({
  slots,
  onChange,
  error,
  onCopyPrevious,
  onApplyToFollowing,
  canCopyPrevious,
}: DayScheduleEditorProps) {
  const addSlot = () => {
    onChange([...slots, { startTime: '09:00', endTime: '10:00', task: '' }]);
  };

  const updateSlot = (index: number, value: TimeSlotInput) => {
    onChange(slots.map((s, i) => (i === index ? value : s)));
  };

  const removeSlot = (index: number) => {
    onChange(slots.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {slots.length === 0 && (
        <p className="rounded-2xl bg-white/50 p-4 text-center text-sm text-slate-500 dark:bg-night-800/50 dark:text-night-300">
          这一天还没有安排，点击下方按钮添加
        </p>
      )}
      {slots.map((slot, i) => (
        <TimeSlotEditor
          key={i}
          index={i}
          value={slot}
          onChange={updateSlot}
          onRemove={removeSlot}
        />
      ))}

      {error && <p className="px-1 text-sm text-red-500">{error}</p>}

      <button
        onClick={addSlot}
        className="flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-warm-300 py-3 text-sm font-medium text-warm-500 transition active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:border-warm-700"
      >
        <Icon name="plus" size={18} />
        添加时间段
      </button>

      {(onCopyPrevious || onApplyToFollowing) && (
        <div className="flex gap-2">
          {onCopyPrevious && (
            <button
              onClick={onCopyPrevious}
              disabled={!canCopyPrevious}
              className="flex-1 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 disabled:opacity-40 dark:border-night-600 dark:bg-night-800 dark:text-night-200"
            >
              复制前一天
            </button>
          )}
          {onApplyToFollowing && (
            <button
              onClick={onApplyToFollowing}
              className="flex-1 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:border-night-600 dark:bg-night-800 dark:text-night-200"
            >
              应用到后续所有天
            </button>
          )}
        </div>
      )}
    </div>
  );
});
