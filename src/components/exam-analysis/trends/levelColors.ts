/**
 * 난이도 1~5 의 색 — 오늘의수학 코발트 밝기 계단(시안 H1 `BasicAnalysis.tsx` 의 DIFF_COLORS · diffInk 와 같은 값).
 * 원장님 2026-12-07 «내부 스타일을 오늘 수학 스타일로» — 난이도만 계단, 분류는 색 없음.
 *
 * 시험지 화면(ea-core)이 같은 표를 제품 코드로 옮기면 B 걸음에서 그것을 부르도록 바꾼다(한 벌만 둔다).
 */
export const DIFF_COLORS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: "#c9d6f8",
  2: "#93abef",
  3: "#6283e6",
  4: "#3159df",
  5: "#1d3891",
};

export const diffInk = (lv: number) =>
  lv < 2.5 ? "var(--learn-ink)" : "#ffffff";

/** 난이도 키(1~5)의 색 — 그 밖의 값은 옅은 면 */
export const levelColor = (k: string | number) => {
  const n = Math.round(Number(k));
  return n >= 1 && n <= 5
    ? DIFF_COLORS[n as 1 | 2 | 3 | 4 | 5]
    : "var(--learn-track)";
};

export const levelInk = (k: string | number) =>
  Number(k) >= 1 && Number(k) <= 5 ? diffInk(Number(k)) : "var(--learn-ink)";
