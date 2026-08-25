// 设置与背景图 store。
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { BackgroundImage, Settings } from '@/types';
import { indexedDBStorage } from '@/lib/storage';
import { builtinBackground, DEFAULT_BACKGROUND_ID } from '@/lib/backgrounds';

const DEFAULT_SETTINGS: Settings = {
  notificationsEnabled: true,
  remindBeforeMinutes: 0,
  themeMode: 'warm',
  backgroundImageId: DEFAULT_BACKGROUND_ID,
  modalBackgroundImageId: null,
  soundEnabled: true,
  vibrateEnabled: true,
  snoozeEnabled: false,
  lastBackupAt: null,
  onboarded: false,
  deepseekApiKey: '',
};

interface SettingsState {
  hydrated: boolean;
  settings: Settings;
  /** 相册背景集合（内置背景不在内） */
  backgroundImages: BackgroundImage[];
  setHydrated: (v: boolean) => void;
  updateSettings: (partial: Partial<Settings>) => void;
  addGalleryBackground: (img: BackgroundImage) => void;
  removeGalleryBackground: (id: string) => void;
  /** 解析背景图 id → 背景图对象（内置 + 相册） */
  getBackgroundById: (id: string | null | undefined) => BackgroundImage | null;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      settings: DEFAULT_SETTINGS,
      backgroundImages: [],

      setHydrated: (v) => set({ hydrated: v }),

      updateSettings: (partial) =>
        set((s) => ({ settings: { ...s.settings, ...partial } })),

      addGalleryBackground: (img) =>
        set((s) => ({ backgroundImages: [...s.backgroundImages, img] })),

      removeGalleryBackground: (id) =>
        set((s) => ({
          backgroundImages: s.backgroundImages.filter((b) => b.id !== id),
          settings:
            s.settings.backgroundImageId === id
              ? { ...s.settings, backgroundImageId: DEFAULT_BACKGROUND_ID }
              : s.settings,
        })),

      getBackgroundById: (id) => {
        if (!id) return null;
        if (id.startsWith('builtin')) return builtinBackground(id);
        return get().backgroundImages.find((b) => b.id === id) ?? null;
      },
    }),
    {
      name: 'xiao-settings',
      storage: createJSONStorage(() => indexedDBStorage),
      onRehydrateStorage: (state) => () => {
        // 无论水合成功或失败都置位，避免 IndexedDB 读取异常时启动页永久卡死
        state.setHydrated(true);
      },
    },
  ),
);
