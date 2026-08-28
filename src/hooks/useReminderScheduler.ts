// 提醒调度器：滚动创建通知 + 前台轮询触发全屏弹窗。
import { useEffect, useRef } from 'react';
import { scheduleUpcomingNotifications } from '@/lib/notifications';
import { triggerReminder } from '@/lib/reminderTrigger';
import { todayKey, dayIndexForPlan, timeToMinutes } from '@/lib/date';
import { usePlanStore } from '@/store/usePlanStore';
import { xiaoNotification } from '@/lib/nativeNotifications';
import { isNative } from '@/lib/notifications';

/** 同步原生 ReminderActivity 确认记录 */
async function syncPendingConfirms(): Promise<void> {
  if (!isNative) return;
  try {
    const json = await xiaoNotification.getPendingConfirms();
    const arr = JSON.parse(json) as Array<{
      planId: string;
      slotId: string;
      dayIndex: number;
      confirmedAt: number;
    }>;
    if (!Array.isArray(arr) || arr.length === 0) return;
    for (const item of arr) {
      if (item.planId && item.slotId) {
        usePlanStore.getState().recordReminder(
          item.planId,
          item.slotId,
          item.confirmedAt || Date.now(),
          'confirmed',
        );
      }
    }
  } catch {
    // 忽略解析错误
  }
}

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
            startTime: slot.startTime,
            endTime: slot.endTime,
          });
        }
      }
    }
  }
}

export function useReminderScheduler(): void {
  const lastDayRef = useRef(todayKey());
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    // 启动时滚动调度一次 + 同步原生确认记录
    void scheduleUpcomingNotifications(14);
    void syncPendingConfirms();

    // 监视计划/时间段变化，立刻重建闹钟（去抖 2s 避免连续操作触发多次）
    const unsub = usePlanStore.subscribe(() => {
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        void scheduleUpcomingNotifications(14);
      }, 2000);
    });

    // 前台轮询 + 每 20s 补位重建闹钟（确保闹钟始终最新）
    const interval = setInterval(() => {
      checkForegroundReminders();
      void scheduleUpcomingNotifications(14);
      const today = todayKey();
      if (today !== lastDayRef.current) {
        lastDayRef.current = today;
      }
    }, 20 * 1000);

    return () => {
      clearInterval(interval);
      unsub();
      window.clearTimeout(timerRef.current);
    };
  }, []);
}
