"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { byOrder, moveOldDocs, newDocId, planMove, readDocs, readFallback, writeDocs, writeFallback, type StudioDoc } from "./studioStore";

/** "idle" is the untouched sample: there is nothing to save yet. */
export type SaveState = "idle" | "saving" | "saved" | "failed";

/**
 * Studio's documents and whether they are safely stored.
 * A document counts as unsaved until the browser confirms the write, and every Studio window sees what another one saved.
 */
export function useStudioDocs(sample: { name: string; content: string }) {
  const [docs, setDocs] = useState<StudioDoc[]>([]);
  const [ready, setReady] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");

  const live = useRef<StudioDoc[]>([]);
  const unsaved = useRef(new Set<string>());
  const gone = useRef(new Set<string>());
  const place = useRef<"db" | "local">("db");
  const changes = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const failed = useRef(false);
  const busy = useRef<Promise<void> | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);

  const show = useCallback((next: StudioDoc[]) => {
    live.current = next;
    setDocs(next);
  }, []);

  const save = useCallback(async (): Promise<void> => {
    clearTimeout(timer.current);
    while (busy.current) await busy.current;
    const put = live.current.filter((d) => unsaved.current.has(d.id)), remove = [...gone.current];
    if (!put.length && !remove.length) return;
    busy.current = (async () => {
      try {
        if (place.current === "db") await writeDocs(put, remove);
        else writeFallback(live.current);
        failed.current = false;
        changes.current++;
        // A document changed again while it was being written stays unsaved.
        for (const d of put) if (live.current.includes(d)) unsaved.current.delete(d.id);
        for (const id of remove) if (!live.current.some((d) => d.id === id)) gone.current.delete(id);
        setSaveState(unsaved.current.size || gone.current.size ? "saving" : "saved");
        channel.current?.postMessage("saved");
      } catch (e) {
        console.error("Studio couldn't save", e);
        failed.current = true;
        setSaveState("failed");
        timer.current = setTimeout(() => void save(), 5_000);
      }
    })();
    await busy.current;
    busy.current = null;
  }, []);

  /** Changes the list. `touched` are documents to write, `removed` are documents to delete. */
  const change = useCallback((next: StudioDoc[], touched: string[], removed: string[] = []) => {
    changes.current++;
    touched.forEach((id) => { unsaved.current.add(id); gone.current.delete(id); });
    removed.forEach((id) => { gone.current.add(id); unsaved.current.delete(id); });
    show([...next].sort(byOrder));
    setSaveState((s) => (s === "failed" ? s : "saving"));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), 300);
  }, [save, show]);

  const add = useCallback((name: string, content: string, where: "first" | "last" = "last"): StudioDoc => {
    const same = where === "first" ? live.current.find((d) => d.content === content) : undefined;
    if (same) return same;
    const orders = live.current.map((d) => d.order);
    const doc = { id: newDocId(), name, content, order: orders.length ? (where === "first" ? Math.min(...orders) - 1 : Math.max(...orders) + 1) : 0 };
    // The first change also keeps the sample that was on screen.
    change([...live.current, doc], [doc.id, ...live.current.filter((d) => d.order === 0 && live.current.length === 1).map((d) => d.id)]);
    return doc;
  }, [change]);

  const update = useCallback((id: string, part: Partial<Pick<StudioDoc, "name" | "content">>) => {
    const old = live.current.find((d) => d.id === id);
    if (!old || Object.entries(part).every(([k, v]) => old[k as "name"] === v)) return;
    change(live.current.map((d) => (d.id === id ? { ...d, ...part } : d)), [id]);
  }, [change]);

  const remove = useCallback((id: string): StudioDoc | undefined => {
    const doc = live.current.find((d) => d.id === id);
    if (doc) change(live.current.filter((d) => d.id !== id), [], [id]);
    return doc;
  }, [change]);

  const restore = useCallback((doc: StudioDoc) => {
    if (!live.current.some((d) => d.id === doc.id)) change([...live.current, doc], [doc.id]);
  }, [change]);

  const unsavedDocs = useCallback(() => live.current.filter((d) => unsaved.current.has(d.id)), []);

  useEffect(() => {
    let stopped = false;

    /** Takes over what another window saved. What was typed here and isn't stored yet stays. */
    const takeOver = async () => {
      if (place.current !== "db") return;
      try {
        for (;;) {
          const at = changes.current;
          const stored = await readDocs();
          if (stopped) return;
          if (at !== changes.current) continue;
          const mine = new Map(live.current.filter((d) => unsaved.current.has(d.id)).map((d) => [d.id, d]));
          const next = stored.filter((d) => !gone.current.has(d.id)).map((d) => {
            const own = mine.get(d.id);
            mine.delete(d.id);
            return own ?? d;
          });
          next.push(...mine.values());
          if (!next.length) return;
          show(next.sort(byOrder));
          setSaveState((s) => (s === "idle" ? "saved" : s));
          return;
        }
      } catch {}
    };

    if ("BroadcastChannel" in window) {
      channel.current = new BroadcastChannel("ilovemd_studio");
      channel.current.onmessage = () => void takeOver();
    }

    (async () => {
      let stored: StudioDoc[] = [], problem = false;
      try {
        await moveOldDocs().catch((e) => { console.error("Old documents couldn't be moved", e); problem = true; });
        stored = await readDocs();
        if (problem) {
          // They are still in the old place. Show them, and keep trying to store them.
          const left = planMove(readFallback(), stored);
          left.forEach((d) => unsaved.current.add(d.id));
          stored = [...stored, ...left];
          problem = left.length > 0;
          if (problem) timer.current = setTimeout(() => void save(), 5_000);
        }
      } catch (e) {
        console.error("Studio's storage couldn't be opened", e);
        place.current = "local";
        try { stored = readFallback(); problem = false; } catch { problem = true; }
      }
      if (stopped) return;
      failed.current = problem;
      show(stored.length ? stored : [{ id: newDocId(), ...sample, order: 0 }]);
      setSaveState(problem ? "failed" : stored.length ? "saved" : "idle");
      setReady(true);
    })();

    const leaving = () => { if (unsaved.current.size || gone.current.size) void save(); };
    const hidden = () => { if (document.visibilityState === "hidden") leaving(); };
    const warn = (e: BeforeUnloadEvent) => {
      if (!unsaved.current.size) return;
      leaving();
      e.preventDefault();
    };
    // Links inside the site don't trigger the browser's own warning.
    const link = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a || !failed.current || !unsaved.current.size || a.hasAttribute("download") || a.getAttribute("target") === "_blank") return;
      if (!window.confirm("Your last changes are not saved in this browser. Leave and lose them?")) { e.preventDefault(); e.stopPropagation(); }
    };
    document.addEventListener("click", link, true);
    window.addEventListener("pagehide", leaving);
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      stopped = true;
      const old = channel.current;
      void save().finally(() => old?.close());
      document.removeEventListener("click", link, true);
      window.removeEventListener("pagehide", leaving);
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", hidden);
    };
    // Runs once: the sample is a constant and save/show never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { docs, ready, saveState, add, update, remove, restore, save, unsavedDocs };
}
