// 提醒调度器：滚动创建通知 + 前台轮询触发全屏弹窗。
import { useEffect, useRef } from 'react';
import { scheduleUpcomingNotifications } from '@/lib/notifications';
import { triggerReminder } from '@/lib/reminderTrigger';
import { todayKey, dayIndexForPlan, timeToMinutes } from '@/lib/date';
import { usePlanStore } from '@/store/usePlanStore';

/** 前台轮询：检测是否有时间段刚刚开始，触发全屏提醒 */
function checkForegroundReminders(): void {
  const { plans, timeSlots, reminderLogs } = usePlanStore.getState();
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const today = todayKey();

  for (const plan of plans) {
    if (plan.status !== 'active') continue;
    const di = dayIndexForPlan(plan, today);
    if (di < 0) continue;
    const slots = timeSlots.filter((s) => s.planId === plan.id && s.dayIndex === di);
    for (const slot of slots) {
      if (slot.completed) continue;
      const start = timeToMinutes(slot.startTime);
      // 只触发「刚刚开始」的时间段（开始后 5 分钟内），避免中途打开也弹
      if (nowMinutes >= start && nowMinutes < start + 5) {
        const already = reminderLogs.some((l) => l.slotId === slot.id && l.status !== 'scheduled');
        if (!already) {
          triggerReminder({
            planId: plan.id,
            slotId: slot.id,
            dayIndex: slot.dayIndex,
            planName: plan.name,
            task: slot.task,
          });
        }
      }
    }
  }
}

export function useReminderScheduler(): void {
  const lastDayRef = useRef(todayKey());

  useEffect(() => {
    // 启动时滚动调度一次
    void scheduleUpcomingNotifications(14);

    // 前台轮询 + 跨天时重新调度
    const interval = setInterval(() => {
      checkForegroundReminders();
      const today = todayKey();
      if (today !== lastDayRef.current) {
        lastDayRef.current = today;
        void scheduleUpcomingNotifications(14);
      }
    }, 20 * 1000);

    return () => clearInterval(interval);
  }, []);
}
