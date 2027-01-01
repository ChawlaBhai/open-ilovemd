/**
 * Where Studio keeps documents: IndexedDB in this browser, one record per document.
 * It used to be one localStorage entry, which is full after about 5 MB and then lost every later change.
 */
export interface StudioDoc { id: string; name: string; content: string; order: number }

const OLD_KEY = "ilovemd_studio_tabs";
const DB = "ilovemd_studio", STORE = "docs";

export const newDocId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export const byOrder = (a: StudioDoc, b: StudioDoc) => a.order - b.order || (a.id < b.id ? -1 : 1);

/** Reads the old localStorage list. Null when it is not a list, so that it is left where it is. */
export function readOldDocs(text: string | null): { id: string; name: string; content: string }[] | null {
  if (!text) return null;
  let list: unknown;
  try { list = JSON.parse(text); } catch { return null; }
  if (!Array.isArray(list)) return null;
  return list.flatMap((t) => {
    if (!t || typeof t !== "object") return [];
    const content = typeof t.content === "string" ? t.content : "";
    if (!content && !t.name) return [];
    return [{ id: t.id == null ? "" : String(t.id), name: typeof t.name === "string" && t.name ? t.name : "untitled.md", content }];
  });
}

/** Which old documents still have to be written. One that is already there is skipped; two that share an id are both kept. */
export function planMove(old: { id: string; name: string; content: string }[], existing: StudioDoc[]): StudioDoc[] {
  const ids = new Map(existing.map((d) => [d.id, d.content]));
  const known = new Set(existing.map((d) => JSON.stringify([d.name, d.content])));
  let order = existing.length ? Math.max(...existing.map((d) => d.order)) + 1 : 0;
  const out: StudioDoc[] = [];
  for (const t of old) {
    const key = JSON.stringify([t.name, t.content]);
    if (known.has(key) || (t.id && ids.get(t.id) === t.content)) continue;
    const id = t.id && !ids.has(t.id) ? t.id : newDocId();
    ids.set(id, t.content);
    known.add(key);
    out.push({ id, name: t.name, content: t.content, order: order++ });
  }
  return out;
}

const done = (tx: IDBTransaction) => new Promise<void>((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onabort = tx.onerror = () => reject(tx.error ?? new Error("The browser stopped the save"));
});

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const wait = setTimeout(() => reject(new Error("The browser's storage didn't open")), 8_000);
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: "id" }); };
    req.onsuccess = () => {
      clearTimeout(wait);
      const forget = () => { opening = null; };
      req.result.onclose = forget;
      req.result.onversionchange = () => { req.result.close(); forget(); };
      resolve(req.result);
    };
    req.onerror = () => { clearTimeout(wait); reject(req.error); };
  });
  opening.catch(() => { opening = null; });
  return opening;
}

export async function readDocs(): Promise<StudioDoc[]> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).getAll();
    req.onsuccess = () => resolve((req.result as StudioDoc[]).sort(byOrder));
    req.onerror = () => reject(req.error);
  });
}

/** Everything in one step: either all of it is on the disk when this resolves, or it throws and nothing changed. */
export async function writeDocs(put: StudioDoc[], remove: string[] = []): Promise<void> {
  const db = await open();
  const tx = db.transaction(STORE, "readwrite", { durability: "strict" });
  const store = tx.objectStore(STORE);
  put.forEach((d) => store.put(d));
  remove.forEach((id) => store.delete(id));
  await done(tx);
}

/** Moves documents out of localStorage. The old copy goes only after every document was read back from the new place. */
export async function moveOldDocs(): Promise<void> {
  const text = localStorage.getItem(OLD_KEY);
  const old = readOldDocs(text);
  if (!old) return;
  const db = await open();
  const tx = db.transaction(STORE, "readwrite", { durability: "strict" });
  const store = tx.objectStore(STORE);
  const req = store.getAll();
  // Read and write inside one transaction, so two Studio windows opening together don't both add the same documents.
  req.onsuccess = () => planMove(old, req.result as StudioDoc[]).forEach((d) => store.put(d));
  await done(tx);
  if (planMove(old, await readDocs()).length === 0 && localStorage.getItem(OLD_KEY) === text) localStorage.removeItem(OLD_KEY);
}

/** For browsers that block IndexedDB: the old place, which is better than nothing. Throws when it is full. */
export const readFallback = (): StudioDoc[] => (readOldDocs(localStorage.getItem(OLD_KEY)) ?? []).map((d, i) => ({ ...d, id: d.id || newDocId(), order: i }));
export const writeFallback = (docs: StudioDoc[]) => localStorage.setItem(OLD_KEY, JSON.stringify(docs.map(({ id, name, content }) => ({ id, name, content }))));
