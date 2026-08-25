// 全屏提醒弹窗的瞬态状态（不持久化）。
import { create } from 'zustand';

export interface ActiveReminder {
  planId: string;
  slotId: string;
  dayIndex: number;
  planName: string;
  task: string;
  startTime: string;
  endTime: string;
}

interface ReminderState {
  activeReminder: ActiveReminder | null;
  setActiveReminder: (r: ActiveReminder | null) => void;
}

export const useReminderStore = create<ReminderState>((set) => ({
  activeReminder: null,
  setActiveReminder: (r) => set({ activeReminder: r }),
}));
