// 本地通知滚动调度：只提前创建未来 7~14 天通知，避免 361 天全部通知超限。
// 实际通知由原生 AlarmManager（XiaoNotification 插件）精确投递，LocalNotifications 仅用于权限申请与点击兜底。
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { addDays, setHours, setMinutes, startOfDay } from 'date-fns';
import { dateForDayIndex } from './date';
import type { Plan, TimeSlot } from '@/types';
import { usePlanStore } from '@/store/usePlanStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { xiaoNotification } from './nativeNotifications';

export const isNative = Capacitor.isNativePlatform();

/** 通知 extra 数据（点击通知后路由用） */
export interface NotificationExtra {
  planId: string;
  slotId: string;
  dayIndex: number;
  planName: string;
  task: string;
  startTime: string;
  endTime: string;
}

export interface ScheduleEntry {
  id: number;
  title: string;
  body: string;
  atMillis: number;
  extra: NotificationExtra;
}

/** 稳定字符串 → 31 位正整数（通知 id 必须为数字） */
export function hashStringToId(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return (h >>> 0) & 0x7fffffff;
}

/** 某个时间段对应的绝对时间（本地时区） */
export function slotDateTime(plan: Plan, dayIndex: number, startTime: string): Date {
  const [h, m] = startTime.split(':').map(Number);
  const day = dateForDayIndex(plan, dayIndex);
  return setMinutes(setHours(day, h), m);
}

/** 计算未来 windowDays 天内所有活跃计划的时间段调度 */
export function computeSchedule(windowDays: number): ScheduleEntry[] {
  const { plans, timeSlots } = usePlanStore.getState();
  const active = plans.filter((p) => p.status === 'active');
  const now = new Date();
  const todayStart = startOfDay(now);
  const end = addDays(todayStart, windowDays);

  const entries: ScheduleEntry[] = [];
  for (const plan of active) {
    const planSlots = timeSlots.filter((s) => s.planId === plan.id);
    for (const slot of planSlots) {
      const at = slotDateTime(plan, slot.dayIndex, slot.startTime);
      if (at >= now && at < end) {
        entries.push({
          id: hashStringToId(`${plan.id}|${slot.dayIndex}|${slot.id}`),
          title: `「${plan.name}」时间到`,
          body: `${slot.startTime}–${slot.endTime} ${slot.task}`,
          atMillis: at.getTime(),
          extra: {
            planId: plan.id,
            slotId: slot.id,
            dayIndex: slot.dayIndex,
            planName: plan.name,
            task: slot.task,
            startTime: slot.startTime,
            endTime: slot.endTime,
          },
        });
      }
    }
  }
  return entries.sort((a, b) => a.atMillis - b.atMillis);
}

/**
 * 滚动调度：把未来 windowDays 天调度 JSON 写入偏好，并立即交给原生 AlarmManager 精确调度。
 * 原生侧 WorkManager / 开机恢复也会读取同一份偏好重建，保证 App 被杀后仍能提醒。
 */
export async function scheduleUpcomingNotifications(windowDays = 14): Promise<void> {
  if (!isNative) return;

  const settings = useSettingsStore.getState().settings;
  if (!settings.notificationsEnabled) {
    await cancelAllScheduledNotifications();
    return;
  }

  const entries = computeSchedule(windowDays);
  const remindMs = settings.remindBeforeMinutes * 60 * 1000;

  // atMillis 已减去提前提醒时间
  const nativeEntries = entries.map((e) => ({
    ...e,
    atMillis: e.atMillis - remindMs,
  }));

  try {
    await Preferences.set({
      key: 'xiao_schedule',
      value: JSON.stringify(nativeEntries),
    });
    await Preferences.set({ key: 'xiao_sound', value: settings.soundEnabled ? '1' : '0' });
    await Preferences.set({ key: 'xiao_vibrate', value: settings.vibrateEnabled ? '1' : '0' });
  } catch (e) {
    console.warn('写入通知调度失败', e);
    return;
  }

  await xiaoNotification.rebuild();
}

export async function cancelAllScheduledNotifications(): Promise<void> {
  if (!isNative) return;
  try {
    await xiaoNotification.cancelAll();
  } catch (e) {
    console.warn('取消通知失败', e);
  }
}

/** 将时间字符串转为当天 Date（今日视图高亮用） */
export function timeToTodayDate(time: string): Date {
  const [h, m] = time.split(':').map(Number);
  return setMinutes(setHours(new Date(), h), m);
}

export type { TimeSlot };
