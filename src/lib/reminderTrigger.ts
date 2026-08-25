// 触发全屏提醒的统一入口（通知点击 / 冷启动路由 / 前台轮询共用）。
import { useReminderStore } from '@/store/useReminderStore';
import { usePlanStore } from '@/store/usePlanStore';
import type { NotificationExtra } from './notifications';

export function triggerReminder(extra: NotificationExtra): void {
  const slot = usePlanStore
    .getState()
    .timeSlots.find((s) => s.id === extra.slotId);
  if (!slot) return;

  useReminderStore.getState().setActiveReminder({
    planId: extra.planId,
    slotId: extra.slotId,
    dayIndex: extra.dayIndex,
    planName: extra.planName,
    task: extra.task,
    startTime: slot.startTime,
    endTime: slot.endTime,
  });

  usePlanStore.getState().recordReminder(extra.planId, extra.slotId, Date.now(), 'triggered');
}
