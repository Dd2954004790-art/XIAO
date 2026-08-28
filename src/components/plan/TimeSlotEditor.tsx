// 单个时间段编辑行：开始时间 / 结束时间 / 要做的事情 + 删除。
import { memo } from 'react';
import type { TimeSlotInput } from '@/store/usePlanStore';
import { Icon } from '@/components/ui/Icon';

interface TimeSlotEditorProps {
  value: TimeSlotInput;
  index: number;
  onChange: (index: number, value: TimeSlotInput) => void;
  onRemove: (index: number) => void;
}

export const TimeSlotEditor = memo(function TimeSlotEditor({ value, index, onChange, onRemove }: TimeSlotEditorProps) {
  return (
    <div className="rounded-2xl bg-white/70 p-3 shadow-card dark:bg-night-800/70">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1">
          <input
            type="time"
            value={value.startTime}
            onChange={(e) => onChange(index, { ...value, startTime: e.target.value })}
            className="w-[6.2rem] rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:border-night-600 dark:bg-night-700"
          />
          <span className="text-slate-500 dark:text-night-400">–</span>
          <input
            type="time"
            value={value.endTime}
            onChange={(e) => onChange(index, { ...value, endTime: e.target.value })}
            className="w-[6.2rem] rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:border-night-600 dark:bg-night-700"
          />
        </div>
        <button
          onClick={() => onRemove(index)}
          className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:text-night-300"
          aria-label="删除时间段"
        >
          <Icon name="x" size={20} />
        </button>
      </div>
      <input
        type="text"
        value={value.task}
        onChange={(e) => onChange(index, { ...value, task: e.target.value })}
        placeholder="这段时间要做什么？"
        className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:border-night-600 dark:bg-night-700"
      />
    </div>
  );
});
