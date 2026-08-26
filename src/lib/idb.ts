import type { MapAsset } from '../types';

const DB_NAME = 'wargame-strategist';
const DB_VERSION = 1;
const MAP_STORE = 'maps';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MAP_STORE)) {
          db.createObjectStore(MAP_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(MAP_STORE, mode);
        const req = fn(transaction.objectStore(MAP_STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

export async function listStoredMaps(): Promise<MapAsset[]> {
  try {
    const all = await tx<MapAsset[]>('readonly', (s) => s.getAll() as IDBRequest<MapAsset[]>);
    return all.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export async function putStoredMap(map: MapAsset): Promise<void> {
  await tx('readwrite', (s) => s.put(map) as IDBRequest<IDBValidKey>);
}

export async function deleteStoredMap(id: string): Promise<void> {
  await tx('readwrite', (s) => s.delete(id) as IDBRequest<undefined>);
}
