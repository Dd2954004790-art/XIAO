// 励志语句库 store：内置 + 用户自定义，随机取句且不连续重复。
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Quote, QuoteCategory } from '@/types';
import { indexedDBStorage } from '@/lib/storage';
import { builtinQuotes } from '@/lib/quotes';

interface QuoteState {
  hydrated: boolean;
  quotes: Quote[];
  lastPickedId: string | null;
  setHydrated: (v: boolean) => void;
  addQuote: (text: string, category: QuoteCategory) => void;
  updateQuote: (id: string, text: string, category: QuoteCategory) => void;
  removeQuote: (id: string) => void;
  /** 随机取一句（优先自定义库），避免与上一次重复 */
  pickRandom: () => Quote;
}

const FALLBACK: Quote = {
  id: 'builtin-fallback',
  text: '今天，也要成为更好的自己。',
  category: '通用',
  isCustom: false,
};

function genId() {
  return `quote-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useQuoteStore = create<QuoteState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      quotes: builtinQuotes(),
      lastPickedId: null,

      setHydrated: (v) => set({ hydrated: v }),

      addQuote: (text, category) =>
        set((s) => ({
          quotes: [...s.quotes, { id: genId(), text, category, isCustom: true }],
        })),

      updateQuote: (id, text, category) =>
        set((s) => ({
          quotes: s.quotes.map((q) => (q.id === id ? { ...q, text, category } : q)),
        })),

      removeQuote: (id) =>
        set((s) => ({
          quotes: s.quotes.filter((q) => q.id !== id || !q.isCustom),
          lastPickedId: s.lastPickedId === id ? null : s.lastPickedId,
        })),

      pickRandom: () => {
        const { quotes, lastPickedId } = get();
        const custom = quotes.filter((q) => q.isCustom);
        const pool = custom.length > 0 ? custom : quotes;
        if (pool.length === 0) return FALLBACK;
        if (pool.length === 1) return pool[0];
        let candidates = pool.filter((q) => q.id !== lastPickedId);
        if (candidates.length === 0) candidates = pool;
        const idx = Math.floor(Math.random() * candidates.length);
        const picked = candidates[idx];
        set({ lastPickedId: picked.id });
        return picked;
      },
    }),
    {
      name: 'xiao-quotes',
      storage: createJSONStorage(() => indexedDBStorage),
      onRehydrateStorage: (state) => () => {
        // 无论水合成功或失败都置位，避免 IndexedDB 读取异常时启动页永久卡死
        state.setHydrated(true);
      },
    },
  ),
);
