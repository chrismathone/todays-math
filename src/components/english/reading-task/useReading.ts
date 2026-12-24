"use client";

/**
 * 원천에서 읽은 값 하나. 듣기 화면의 `useLoaded` 와 다른 점 셋: 서버가 돌려준 새 값을 그 자리에 바로 놓을 수 있고(`put` —
 * 취소 · 판정 뒤에 다시 읽지 않는다), 다시 읽기가 실패해도 지금 값을 지우지 않으며, 창에 돌아오면 새로 읽는다(`live`).
 */
import { useCallback, useEffect, useRef, useState } from "react";

import { readingErrorText } from "./source";

export function useReading<T>(
  /** 읽을 것을 다 담은 열쇠 — 바뀌면 옛 값은 바로 «읽는 중»이 된다 */
  key: string,
  load: (signal: AbortSignal) => Promise<T>,
  {
    active = true,
    live = false,
  }: {
    /** 보이는 동안만 읽는다 — 다시 보이면 새로 읽는다 */
    active?: boolean;
    /** 창에 돌아오면 새로 읽는다 */
    live?: boolean;
  } = {},
) {
  const [state, setState] = useState<{
    key: string;
    value: T | null;
    error: string;
  } | null>(null);
  const [turn, setTurn] = useState(0);
  /** 늦게 온 옛 응답이 `put` 한 값을 덮지 않게 */
  const version = useRef(0);

  useEffect(() => {
    if (!active) return;
    const abort = new AbortController();
    const mine = ++version.current;
    const stale = () => abort.signal.aborted || version.current !== mine;
    load(abort.signal).then(
      (value) => {
        if (!stale()) setState({ key, value, error: "" });
      },
      (error: unknown) => {
        if (!stale())
          setState((now) => ({
            key,
            value: now?.key === key ? now.value : null,
            error: readingErrorText(error),
          }));
      },
    );
    return () => abort.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 열쇠가 읽을 것을 다 담는다
  }, [key, turn, active]);

  useEffect(() => {
    if (!active || !live) return;
    const again = () => {
      if (document.visibilityState !== "hidden") setTurn((n) => n + 1);
    };
    window.addEventListener("focus", again);
    document.addEventListener("visibilitychange", again);
    return () => {
      window.removeEventListener("focus", again);
      document.removeEventListener("visibilitychange", again);
    };
  }, [active, live]);

  const put = useCallback(
    (value: T) => {
      version.current += 1;
      setState({ key, value, error: "" });
    },
    [key],
  );
  const reload = useCallback(() => setTurn((n) => n + 1), []);
  const mine = state?.key === key ? state : null;
  return {
    value: mine?.value ?? null,
    error: mine?.error ?? "",
    put,
    reload,
  };
}
export type Reading<T> = ReturnType<typeof useReading<T>>;
