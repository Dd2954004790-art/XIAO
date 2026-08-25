// 日期与时间处理工具，统一基于 date-fns，避免时区错误。
import { format, parseISO, addDays } from 'date-fns';
import type { Plan, TimeSlot } from '@/types';

export const DATE_KEY = 'yyyy-MM-dd';

/** Date → 'YYYY-MM-DD'（本地时区） */
export function toDateKey(date: Date): string {
  return format(date, DATE_KEY);
}

/** 'YYYY-MM-DD' → Date（本地时区当日 00:00） */
export function parseDateKey(key: string): Date {
  return parseISO(key);
}

/** 今天的 'YYYY-MM-DD' */
export function todayKey(): string {
  return toDateKey(new Date());
}

/** 某天是否被跳过（0=周日 … 6=周六） */
function isSkippedDate(skipDays: number[], date: Date): boolean {
  return skipDays.includes(date.getDay());
}

/** 从 startDate 起，推进 dayIndex 个「未跳过」的天，返回对应日期 */
function advanceToActive(startDate: string, skipDays: number[], dayIndex: number): Date {
  let date = parseISO(startDate);
  while (isSkippedDate(skipDays, date)) date = addDays(date, 1);
  for (let i = 0; i < dayIndex; i++) {
    date = addDays(date, 1);
    while (isSkippedDate(skipDays, date)) date = addDays(date, 1);
  }
  return date;
}

/** 第 dayIndex 天（从 0 开始）对应的实际日期；自动跳过 plan.skipDays 中的星期几 */
export function dateForDayIndex(plan: Plan, dayIndex: number): Date {
  return advanceToActive(plan.startDate, plan.skipDays ?? [], dayIndex);
}

/** 第 dayIndex 天对应的日期 key（'YYYY-MM-DD'） */
export function dateKeyForDayIndex(plan: Plan, dayIndex: number): string {
  return toDateKey(dateForDayIndex(plan, dayIndex));
}

/** 表单场景：按起始日期 + 跳过规则，求第 dayIndex 天的日期 key */
export function dateKeyForDayIndexByStart(startDate: string, skipDays: number[], dayIndex: number): string {
  return toDateKey(advanceToActive(startDate, skipDays, dayIndex));
}

/** 计划从开始日期到某日期是第几天（从 0 开始，只算未跳过的天）；越界返回 -1 */
export function dayIndexForPlan(plan: Plan, dateKey: string): number {
  const skipDays = plan.skipDays ?? [];
  let date = parseISO(plan.startDate);
  while (isSkippedDate(skipDays, date)) date = addDays(date, 1);
  for (let i = 0; i < plan.durationDays; i++) {
    if (toDateKey(date) === dateKey) return i;
    date = addDays(date, 1);
    while (isSkippedDate(skipDays, date)) date = addDays(date, 1);
  }
  return -1;
}

/** 日期 key 加 n 天 */
export function addDaysToKey(key: string, n: number): string {
  return toDateKey(addDays(parseISO(key), n));
}

/** 'HH:mm' → 从 0 点起的分钟数 */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** 分钟数 → 'HH:mm' */
export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 当前时间（HH:mm）是否落在 [start, end) 区间内（end 为 24:00 时特殊处理） */
export function isTimeInRange(current: string, start: string, end: string): boolean {
  const c = timeToMinutes(current);
  const s = timeToMinutes(start);
  let e = timeToMinutes(end);
  if (e === 0 && end === '24:00') e = 24 * 60;
  // 跨午夜的情况：结束时间 <= 开始时间（非 24:00）视为跨天
  if (e <= s && end !== '24:00') {
    return c >= s || c < e;
  }
  return c >= s && c < e;
}

/** 判断两个时间段是否重叠 */
export function slotsOverlap(a: TimeSlot, b: TimeSlot): boolean {
  const as = timeToMinutes(a.startTime);
  let ae = timeToMinutes(a.endTime);
  if (a.endTime === '24:00') ae = 24 * 60;
  const bs = timeToMinutes(b.startTime);
  let be = timeToMinutes(b.endTime);
  if (b.endTime === '24:00') be = 24 * 60;
  return as < be && bs < ae;
}

/** 校验一组时间段：返回错误信息，无错返回 null */
export function validateSlots(slots: { startTime: string; endTime: string; task: string }[]): string | null {
  for (const s of slots) {
    if (!s.task.trim()) return '每个时间段都需要填写要做的事情';
    if (timeToMinutes(s.endTime) <= timeToMinutes(s.startTime)) {
      return '结束时间必须晚于开始时间';
    }
  }
  // 冲突检测：排序后相邻比较
  const sorted = [...slots].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  for (let i = 0; i < sorted.length - 1; i++) {
    const cur = sorted[i];
    const next = sorted[i + 1];
    const curEnd = cur.endTime === '24:00' ? 24 * 60 : timeToMinutes(cur.endTime);
    if (timeToMinutes(next.startTime) < curEnd) {
      return `时间段「${cur.startTime}–${cur.endTime}」与「${next.startTime}–${next.endTime}」重叠`;
    }
  }
  return null;
}

/** 中文日期，如 2026年8月24日 周一 */
export function formatChineseDate(dateKey: string): string {
  return `${format(parseISO(dateKey), 'yyyy年M月d日')} ${weekday(dateKey)}`;
}

/** 短中文日期，如 8月24日 */
export function formatShortDate(dateKey: string): string {
  return format(parseISO(dateKey), 'M月d日');
}

/** 星期几，如 周一 */
export function weekday(dateKey: string): string {
  const map = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return map[parseISO(dateKey).getDay()];
}
