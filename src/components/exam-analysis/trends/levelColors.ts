/**
 * 난이도 1~5 의 색 — 시험지 화면(`BasicAnalysis` — ea-core)의 코발트 밝기 계단 하나를 같이 쓴다(한 벌만 둔다).
 * 원장님 2026-12-07 «내부 스타일을 오늘 수학 스타일로» — 난이도만 계단, 분류는 색 없음.
 * 오늘 영어 «기출분석»(2026-12-08)은 과목 판(`ExamSubjectContext`)— 2026-12-13 부터 수학과 같은 H1 신호등이다. 화면은 `useLevelColors` 로 읽는다.
 */
import type { Level } from "../analysisView";
import { DIFF_COLORS, diffInk } from "../BasicAnalysis";
import { useExamSubject } from "../examSubject";

/** 난이도 키(1~5)의 색 — 그 밖의 값은 옅은 면 */
export const levelColor = (
  k: string | number,
  colors: Record<Level, string> = DIFF_COLORS,
) => {
  const n = Math.round(Number(k));
  return n >= 1 && n <= 5 ? colors[n as Level] : "var(--learn-track)";
};

export const levelInk = (
  k: string | number,
  colors: Record<Level, string> = DIFF_COLORS,
) =>
  Number(k) >= 1 && Number(k) <= 5
    ? diffInk(Number(k), colors)
    : "var(--learn-ink)";

/** 이 화면 과목의 난이도 색(수학 · 영어 같은 H1 신호등) — 글자색도 그 계단의 밝기로 */
export function useLevelColors() {
  const { diffColors } = useExamSubject();
  return {
    levelColor: (k: string | number) => levelColor(k, diffColors),
    levelInk: (k: string | number) => levelInk(k, diffColors),
  };
}
