import { useEffect, useReducer, useState } from "react";
import { load } from "./api";

/** Reads something for a page. While a new path or again() is loading, the last answer stays. An empty path reads nothing. */
export function useLoad<T>(path: string) {
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);
  const [count, again] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    if (!path) return;
    let wanted = true; // false once something else is asked for
    load<T>(path).then(
      (data) => wanted && (setData(data), setFailed(false)),
      () => wanted && setFailed(true),
    );
    return () => {
      wanted = false;
    };
  }, [path, count]);

  return { data, setData, failed, again };
}
