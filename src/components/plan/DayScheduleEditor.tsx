// 单日时间表编辑器：时间段列表 + 添加/删除 + 复制前一天 + 应用到后续天。
import type { TimeSlotInput } from '@/store/usePlanStore';
import { TimeSlotEditor } from './TimeSlotEditor';
import { Button } from '@/components/ui/Button';

interface DayScheduleEditorProps {
  slots: TimeSlotInput[];
  onChange: (slots: TimeSlotInput[]) => void;
  error?: string | null;
  onCopyPrevious?: () => void;
  onApplyToFollowing?: () => void;
  canCopyPrevious: boolean;
}

export function DayScheduleEditor({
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
        <p className="rounded-2xl bg-white/50 p-4 text-center text-sm text-slate-400 dark:bg-slate-800/50">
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
        className="w-full rounded-2xl border-2 border-dashed border-warm-300 py-3 text-sm font-medium text-warm-500 transition active:scale-[0.99] dark:border-warm-700"
      >
        + 添加时间段
      </button>

      {(onCopyPrevious || onApplyToFollowing) && (
        <div className="flex gap-2">
          {onCopyPrevious && (
            <Button variant="ghost" className="flex-1 !px-3 !py-2.5 text-sm" onClick={onCopyPrevious} disabled={!canCopyPrevious}>
              复制前一天
            </Button>
          )}
          {onApplyToFollowing && (
            <Button variant="ghost" className="flex-1 !px-3 !py-2.5 text-sm" onClick={onApplyToFollowing}>
              应用到后续所有天
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
