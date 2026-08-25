// 计划 / 时间段 / 提醒日志 store（核心数据）。
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Plan, ReminderLog, ReminderStatus, TimeSlot } from '@/types';
import { indexedDBStorage } from '@/lib/storage';

/** 计划专属配色（今日视图多计划区分用） */
export const PLAN_COLORS = [
  '#f97316', // 橙
  '#0ea5e9', // 蓝
  '#22c55e', // 绿
  '#a855f7', // 紫
  '#ef4444', // 红
  '#f59e0b', // 琥珀
  '#14b8a6', // 青
  '#ec4899', // 粉
];

export interface TimeSlotInput {
  startTime: string;
  endTime: string;
  task: string;
}

export interface CreatePlanInput {
  name: string;
  description?: string;
  startDate: string;
  durationDays: number;
  skipDays: number[];
  color: string;
  slots: TimeSlotInput[];
  /** 是否将第一天时间表应用到所有天 */
  applyToAllDays: boolean;
}

interface PlanState {
  hydrated: boolean;
  plans: Plan[];
  timeSlots: TimeSlot[];
  reminderLogs: ReminderLog[];
  setHydrated: (v: boolean) => void;

  createPlan: (input: CreatePlanInput) => Plan;
  updatePlan: (id: string, partial: Partial<Pick<Plan, 'name' | 'description' | 'color' | 'status' | 'durationDays' | 'startDate' | 'skipDays'>>) => void;
  deletePlan: (id: string) => void;

  setSlotsForDay: (planId: string, dayIndex: number, slots: TimeSlotInput[]) => void;
  /** 更新某天时间表，但保留未变化时间段（相同时间+事项）的完成状态与 id */
  updateDaySchedule: (planId: string, dayIndex: number, slots: TimeSlotInput[]) => void;
  copyPreviousDay: (planId: string, dayIndex: number) => void;
  applyToFollowingDays: (planId: string, dayIndex: number) => void;

  toggleSlotCompleted: (slotId: string) => void;
  recordReminder: (planId: string, slotId: string, scheduledAt: number, status: ReminderStatus) => void;

  getSlotsForDay: (planId: string, dayIndex: number) => TimeSlot[];
  getActivePlans: () => Plan[];
  getPlanById: (id: string) => Plan | undefined;
}

function genId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildSlotsForDay(
  planId: string,
  dayIndex: number,
  slots: TimeSlotInput[],
): TimeSlot[] {
  return slots.map((s) => ({
    id: genId('slot'),
    planId,
    dayIndex,
    startTime: s.startTime,
    endTime: s.endTime,
    task: s.task,
    completed: false,
  }));
}

export const usePlanStore = create<PlanState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      plans: [],
      timeSlots: [],
      reminderLogs: [],

      setHydrated: (v) => set({ hydrated: v }),

      createPlan: (input) => {
        const now = Date.now();
        const plan: Plan = {
          id: genId('plan'),
          name: input.name,
          description: input.description,
          startDate: input.startDate,
          durationDays: input.durationDays,
          skipDays: input.skipDays ?? [],
          status: 'active',
          color: input.color,
          createdAt: now,
          updatedAt: now,
        };
        const days = input.applyToAllDays ? input.durationDays : 1;
        const newSlots: TimeSlot[] = [];
        for (let d = 0; d < days; d++) {
          newSlots.push(...buildSlotsForDay(plan.id, d, input.slots));
        }
        set((s) => ({
          plans: [...s.plans, plan],
          timeSlots: [...s.timeSlots, ...newSlots],
        }));
        return plan;
      },

      updatePlan: (id, partial) => {
        set((s) => {
          let timeSlots = s.timeSlots;
          // 缩短持续天数时，裁掉超出的时间段（保留提醒日志）
          if (partial.durationDays !== undefined) {
            const plan = s.plans.find((p) => p.id === id);
            const newDays = partial.durationDays;
            if (plan && newDays < plan.durationDays) {
              timeSlots = s.timeSlots.filter(
                (slot) => slot.planId !== id || slot.dayIndex < newDays,
              );
            }
          }
          return {
            plans: s.plans.map((p) =>
              p.id === id ? { ...p, ...partial, updatedAt: Date.now() } : p,
            ),
            timeSlots,
          };
        });
      },

      deletePlan: (id) => {
        set((s) => ({
          plans: s.plans.filter((p) => p.id !== id),
          timeSlots: s.timeSlots.filter((slot) => slot.planId !== id),
          reminderLogs: s.reminderLogs.filter((log) => log.planId !== id),
        }));
      },

      setSlotsForDay: (planId, dayIndex, slots) => {
        set((s) => {
          const kept = s.timeSlots.filter(
            (slot) => !(slot.planId === planId && slot.dayIndex === dayIndex),
          );
          return {
            timeSlots: [...kept, ...buildSlotsForDay(planId, dayIndex, slots)],
          };
        });
      },

      updateDaySchedule: (planId, dayIndex, slots) => {
        set((s) => {
          const existing = s.timeSlots.filter(
            (slot) => slot.planId === planId && slot.dayIndex === dayIndex,
          );
          const used = new Set<string>();
          const next: TimeSlot[] = [];
          for (const input of slots) {
            const match = existing.find(
              (e) =>
                !used.has(e.id) &&
                e.startTime === input.startTime &&
                e.endTime === input.endTime &&
                e.task === input.task,
            );
            if (match) {
              used.add(match.id);
              next.push(match); // 保留完成状态与 id
            } else {
              next.push({
                id: genId('slot'),
                planId,
                dayIndex,
                startTime: input.startTime,
                endTime: input.endTime,
                task: input.task,
                completed: false,
              });
            }
          }
          const kept = s.timeSlots.filter(
            (slot) => !(slot.planId === planId && slot.dayIndex === dayIndex),
          );
          return { timeSlots: [...kept, ...next] };
        });
      },

      copyPreviousDay: (planId, dayIndex) => {
        if (dayIndex <= 0) return;
        const prev = get()
          .timeSlots.filter((slot) => slot.planId === planId && slot.dayIndex === dayIndex - 1)
          .sort((a, b) => a.startTime.localeCompare(b.startTime));
        if (prev.length === 0) return;
        set((s) => {
          const kept = s.timeSlots.filter(
            (slot) => !(slot.planId === planId && slot.dayIndex === dayIndex),
          );
          const cloned = prev.map((slot) => ({
            ...slot,
            id: genId('slot'),
            dayIndex,
            completed: false,
          }));
          return { timeSlots: [...kept, ...cloned] };
        });
      },

      applyToFollowingDays: (planId, dayIndex) => {
        const plan = get().plans.find((p) => p.id === planId);
        if (!plan) return;
        const source = get()
          .timeSlots.filter((slot) => slot.planId === planId && slot.dayIndex === dayIndex)
          .sort((a, b) => a.startTime.localeCompare(b.startTime));
        set((s) => {
          const kept = s.timeSlots.filter(
            (slot) => !(slot.planId === planId && slot.dayIndex > dayIndex),
          );
          const cloned: TimeSlot[] = [];
          for (let d = dayIndex + 1; d < plan.durationDays; d++) {
            for (const slot of source) {
              cloned.push({ ...slot, id: genId('slot'), dayIndex: d, completed: false });
            }
          }
          return { timeSlots: [...kept, ...cloned] };
        });
      },

      toggleSlotCompleted: (slotId) => {
        set((s) => ({
          timeSlots: s.timeSlots.map((slot) =>
            slot.id === slotId ? { ...slot, completed: !slot.completed } : slot,
          ),
        }));
      },

      recordReminder: (planId, slotId, scheduledAt, status) => {
        const now = Date.now();
        set((s) => {
          const existing = s.reminderLogs.find((log) => log.slotId === slotId);
          if (existing) {
            return {
              reminderLogs: s.reminderLogs.map((log) =>
                log.slotId === slotId
                  ? {
                      ...log,
                      status,
                      triggeredAt: status !== 'scheduled' && !log.triggeredAt ? now : log.triggeredAt,
                      confirmedAt: status === 'confirmed' ? now : log.confirmedAt,
                    }
                  : log,
              ),
            };
          }
          const log: ReminderLog = {
            id: genId('log'),
            planId,
            slotId,
            scheduledAt,
            triggeredAt: status !== 'scheduled' ? now : undefined,
            confirmedAt: status === 'confirmed' ? now : undefined,
            status,
          };
          return { reminderLogs: [...s.reminderLogs, log] };
        });
      },

      getSlotsForDay: (planId, dayIndex) =>
        get()
          .timeSlots.filter((slot) => slot.planId === planId && slot.dayIndex === dayIndex)
          .sort((a, b) => a.startTime.localeCompare(b.startTime)),

      getActivePlans: () => get().plans.filter((p) => p.status === 'active'),

      getPlanById: (id) => get().plans.find((p) => p.id === id),
    }),
    {
      name: 'xiao-plans',
      storage: createJSONStorage(() => indexedDBStorage),
      onRehydrateStorage: (state) => () => {
        // 无论水合成功或失败都置位，避免 IndexedDB 读取异常时启动页永久卡死
        state.setHydrated(true);
      },
    },
  ),
);
