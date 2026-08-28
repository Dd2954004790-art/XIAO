// 今日时间轴上的单个时间段卡片。
import type { Plan, TimeSlot } from '@/types';
import { Icon } from '@/components/ui/Icon';

interface TimeSlotCardProps {
  plan: Plan;
  slot: TimeSlot;
  isCurrent: boolean;
  onToggle: () => void;
  /** 启动入场错峰延迟（ms）；undefined 表示不播放入场动画 */
  introDelay?: number;
}

export function TimeSlotCard({ plan, slot, isCurrent, onToggle, introDelay }: TimeSlotCardProps) {
  return (
    <div
      className={`relative flex items-center gap-3 rounded-2xl p-4 shadow-card transition ${
        isCurrent
          ? 'bg-gradient-to-r from-warm-100 to-warm-200 ring-2 ring-warm-500 shadow-soft dark:from-warm-900/30 dark:to-warm-800/20'
          : 'bg-white/85 backdrop-blur-md dark:bg-night-800/85'
      } ${introDelay !== undefined ? 'animate-card-in' : ''}`}
      style={introDelay !== undefined ? { animationDelay: `${introDelay}ms` } : undefined}
    >
      {/* 左侧计划色条 */}
      <span
        className="absolute left-0 top-3 bottom-3 w-1.5 rounded-full"
        style={{ backgroundColor: plan.color }}
      />
      <div className="ml-2 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-700 dark:text-night-200">
            {slot.startTime} – {slot.endTime}
          </span>
          {isCurrent && (
            <span className="rounded-full bg-warm-500 px-2 py-0.5 text-[10px] font-bold text-white">
              进行中
            </span>
          )}
        </div>
        <p
          className={`mt-1 text-base font-semibold ${
            slot.completed
              ? 'text-slate-400 line-through dark:text-night-400'
              : 'text-slate-800 dark:text-night-100'
          }`}
        >
          {slot.task}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-night-400">{plan.name}</p>
      </div>
      <button
        onClick={onToggle}
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2 ${
          slot.completed
            ? 'border-transparent bg-gradient-to-br from-emerald-400 to-green-500 text-white'
            : 'border-slate-300 text-transparent dark:border-night-500'
        }`}
        aria-label={slot.completed ? '标记未完成' : '标记完成'}
      >
        <Icon name="check" size={20} />
      </button>
    </div>
  );
}
