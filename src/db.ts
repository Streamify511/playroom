export type Game = {
  id: string; name: string; size: number; addedAt: number; lastPlayed?: number;
  favorite: boolean; category: string; notes: string; cover?: string; blob: Blob;
  type: "html";
};
const DB_NAME = "playroom-local";
const STORE = "games";
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function allGames(): Promise<Game[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).getAll();
    req.onsuccess = () => resolve((req.result as Game[]).sort((a,b) => b.addedAt-a.addedAt));
    req.onerror = () => reject(req.error);
  });
}
export async function saveGame(game: Game): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readwrite").objectStore(STORE).put(game);
    req.onsuccess = () => resolve(); req.onerror = () => reject(req.error);
  });
}
export async function removeGame(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readwrite").objectStore(STORE).delete(id);
    req.onsuccess = () => resolve(); req.onerror = () => reject(req.error);
  });
}
export async function storageEstimate() {
  if (!navigator.storage?.estimate) return null;
  return navigator.storage.estimate();
}
