// UI 导航状态（不持久化）。
import { create } from 'zustand';

export type TabKey = 'today' | 'plans' | 'stats' | 'settings';

interface UIState {
  activeTab: TabKey;
  setTab: (tab: TabKey) => void;

  /** 计划编辑器（全屏覆盖层） */
  planEditorOpen: boolean;
  editingPlanId: string | null;
  openPlanEditor: (planId?: string) => void;
  closePlanEditor: () => void;

  /** AI 生成计划页（全屏覆盖层） */
  aiPageOpen: boolean;
  openAIPage: () => void;
  closeAIPage: () => void;

  /** 今日页首次入场动画是否已播放（避免 tab 切换重播） */
  introPlayed: boolean;
  markIntroPlayed: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeTab: 'today',
  setTab: (tab) => set({ activeTab: tab }),

  planEditorOpen: false,
  editingPlanId: null,
  openPlanEditor: (planId) =>
    set({ planEditorOpen: true, editingPlanId: planId ?? null }),
  closePlanEditor: () => set({ planEditorOpen: false, editingPlanId: null }),

  aiPageOpen: false,
  openAIPage: () => set({ aiPageOpen: true }),
  closeAIPage: () => set({ aiPageOpen: false }),

  introPlayed: false,
  markIntroPlayed: () => set({ introPlayed: true }),
}));
