"use client";

import { useCallback, useEffect, useState } from "react";
import { readFailure } from "../readFailure";

/** 처음부터 자료가 없어도 같은 거절이 확실할 때만 복귀 조회를 멈춘다. 직접 다시 읽기는 항상 허용한다. */
export function useListRefresh(enabled = true) {
  const [failure, setFailure] = useState<{
    message: string;
    reason: unknown;
  } | null>(null);
  const refresh = useReturnRefresh(
    enabled && readFailure(failure?.reason) !== "refused",
  );
  return { ...refresh, error: failure?.message ?? "", setFailure };
}

/** 한 번 돌아올 때 연달아 오는 visibilitychange와 focus를 한 번으로 센다. */
export function useReturnRefresh(enabled = true) {
  const [turn, setTurn] = useState({ manual: false });
  const again = useCallback(() => setTurn({ manual: true }), []);
  useEffect(() => {
    if (!enabled) return;
    let last = -Infinity;
    const seen = () => {
      if (document.visibilityState === "hidden") return;
      const now = performance.now();
      if (now - last < 1000) return;
      last = now;
      setTurn({ manual: false });
    };
    window.addEventListener("focus", seen);
    document.addEventListener("visibilitychange", seen);
    return () => {
      window.removeEventListener("focus", seen);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [enabled]);
  return { turn, again };
}
