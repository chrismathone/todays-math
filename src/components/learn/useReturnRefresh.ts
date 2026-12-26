"use client";

import { useCallback, useEffect, useState } from "react";

/** 권한을 잃거나 요청 자체가 거절된 경우에는 이전 자료도 내린다. */
export function refusedRead(reason: unknown) {
  const error = reason instanceof Error && reason.cause ? reason.cause : reason;
  if (!error || typeof error !== "object" || !("status" in error)) return false;
  const status = error.status;
  return (
    typeof status === "number" &&
    status >= 400 &&
    status < 500 &&
    status !== 408 &&
    status !== 429
  );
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
