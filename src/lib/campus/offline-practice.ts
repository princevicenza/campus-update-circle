// Browser-only IndexedDB store for offline exam packs and queued results. Call only from effects/handlers.
import type { PracticeQuestion, TopicStats } from './practice';

export type OfflinePack = { id: string; code: string; department: string; level: string; phase: number; units: number; questions: PracticeQuestion[]; savedAt: string };
export type QueuedAttempt = { id: string; department: string; level: string; course_code: string; phase: number; score: number; total: number; percent: number; grade: string; grade_point: number; credit_units: number; topic_stats: TopicStats; created_at: string };

const DB = 'campulse-offline', PACKS = 'packs', QUEUE = 'queue';

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains(PACKS)) d.createObjectStore(PACKS, { keyPath: 'id' }); if (!d.objectStoreNames.contains(QUEUE)) d.createObjectStore(QUEUE, { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await open();
  return new Promise((res, rej) => { const q = fn(d.transaction(store, mode).objectStore(store)); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
}

export const listPacks = () => tx<OfflinePack[]>(PACKS, 'readonly', s => s.getAll() as IDBRequest<OfflinePack[]>);
export const savePack = (p: OfflinePack) => tx(PACKS, 'readwrite', s => s.put(p));
export const deletePack = (id: string) => tx(PACKS, 'readwrite', s => s.delete(id));
export const listQueue = () => tx<QueuedAttempt[]>(QUEUE, 'readonly', s => s.getAll() as IDBRequest<QueuedAttempt[]>);
export const queueAttempt = (a: QueuedAttempt) => tx(QUEUE, 'readwrite', s => s.put(a));
export const unqueue = (id: string) => tx(QUEUE, 'readwrite', s => s.delete(id));

/** Sends queued results one by one; returns how many synced. Stops at the first failure so nothing is lost. */
export async function syncQueue(send: (a: QueuedAttempt) => Promise<boolean>): Promise<number> {
  let n = 0;
  for (const a of await listQueue()) { if (!(await send(a))) break; await unqueue(a.id); n++; }
  return n;
}
