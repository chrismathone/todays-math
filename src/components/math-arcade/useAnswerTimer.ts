"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * 문항이 보인 때부터 걸린 시간 — 연속 정답의 «제때»를 가른다(§8.15 ②ㄴ).
 * `key` 가 바뀌면(다음 문항 · 다시 묻기) 다시 잰다. 시간은 화면이 재고 계산(`src/lib/math-arcade/`)에는 수로만 넘긴다.
 */
export function useAnswerTimer(key: string | number) {
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
  }, [key]);
  return useCallback(
    () => Math.max(0, Math.round(performance.now() - shownAt.current)),
    [],
  );
}
