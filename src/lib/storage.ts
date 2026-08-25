// IndexedDB 存储适配器：实现 zustand persist 所需的 StateStorage 接口。
// 相比 localStorage，容量更大、异步不阻塞 UI，适合 361 天 × 多时间段的较大数据量。

const DB_NAME = 'xiao-app';
const STORE_NAME = 'state';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function withStore<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const store = tx.objectStore(STORE_NAME);
    const req = fn(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

import type { StateStorage } from 'zustand/middleware';

export const indexedDBStorage: StateStorage = {
  getItem: async (name: string) => {
    const value = await withStore<string | undefined>('readonly', (store) =>
      store.get(name),
    );
    return value ?? null;
  },
  setItem: async (name: string, value: string) => {
    await withStore('readwrite', (store) => store.put(value, name));
  },
  removeItem: async (name: string) => {
    await withStore('readwrite', (store) => store.delete(name));
  },
};
