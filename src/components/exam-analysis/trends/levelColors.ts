/**
 * 난이도 1~5 의 색 — 시험지 화면(`BasicAnalysis` — ea-core)의 코발트 밝기 계단 하나를 같이 쓴다(한 벌만 둔다).
 * 원장님 2026-12-07 «내부 스타일을 오늘 수학 스타일로» — 난이도만 계단, 분류는 색 없음.
 */
import { DIFF_COLORS, diffInk } from "../BasicAnalysis";

/** 난이도 키(1~5)의 색 — 그 밖의 값은 옅은 면 */
export const levelColor = (k: string | number) => {
  const n = Math.round(Number(k));
  return n >= 1 && n <= 5
    ? DIFF_COLORS[n as keyof typeof DIFF_COLORS]
    : "var(--learn-track)";
};

export const levelInk = (k: string | number) =>
  Number(k) >= 1 && Number(k) <= 5 ? diffInk(Number(k)) : "var(--learn-ink)";
