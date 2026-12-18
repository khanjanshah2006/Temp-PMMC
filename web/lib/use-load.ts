import { useEffect, useReducer, useState } from "react";
import { load, save } from "./api";

// The last answer for each path. A page opened again shows it at once, then loads the new one.
const last = new Map<string, unknown>();

/** Reads something for a page. While a new path or again() is loading, the last answer stays. An empty path reads nothing. */
export function useLoad<T>(path: string) {
  const [data, setData] = useState(() => last.get(path) as T | undefined);
  const [failed, setFailed] = useState(false);
  const [count, again] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    if (!path) return;
    let wanted = true; // false once something else is asked for
    if (last.has(path)) setData(last.get(path) as T);
    load<T>(path).then(
      (data) => (last.set(path, data), wanted && (setData(data), setFailed(false))),
      () => wanted && setFailed(true),
    );
    return () => {
      wanted = false;
    };
  }, [path, count]);

  return { data, setData, failed, again };
}

/** Like useLoad, and loads again when someone comes back to the page. The team may have changed it meanwhile. */
export function useLive<T>(path: string) {
  const loaded = useLoad<T>(path);
  const { again } = loaded;

  useEffect(() => {
    const refresh = () => document.visibilityState === "visible" && again();
    addEventListener("focus", refresh); // from another window
    addEventListener("visibilitychange", refresh); // from another tab, or a locked phone
    return () => {
      removeEventListener("focus", refresh);
      removeEventListener("visibilitychange", refresh);
    };
  }, [again]);

  return loaded;
}

/** Saves changes made right on a page, and then loads the page's data again. change() tells whether it was saved. */
export function useChange(again: () => void) {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  async function change(...request: Parameters<typeof save>) {
    setSaving(true);
    setProblem("");
    let saved = true;
    try {
      await save(...request);
    } catch (error) {
      setProblem((error as Error).message);
      saved = false;
    }
    again();
    setSaving(false);
    return saved;
  }

  return { saving, problem, change };
}

export type Change = ReturnType<typeof useChange>["change"];
