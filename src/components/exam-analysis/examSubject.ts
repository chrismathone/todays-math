import { createContext, useContext } from "react";
import {
  QUESTION_TYPE_LABELS,
  TYPE_TO_STANDARD,
} from "@/lib/exam-analysis/math/constants";
import type { Level } from "./analysisView";

/**
 * 시험지 한 장 화면(`BasicAnalysis.tsx`)의 과목 판 — 수학이 기본이고, 오늘 영어 «기출분석»(2026-12-08)은
 * 영어 화면이 `ExamSubjectContext.Provider` 로 영어 판을 넘긴다(영어 값은 `components/english/exam-analysis/`).
 * 🔴 이 파일은 영어 모듈을 import 하지 않는다 — 수학 화면 묶음에 영어 표가 실리지 않게.
 *
 * 과목마다 다른 것만 여기 있다: 머리 꼬리표 · 난이도 칸 이름 · 난이도 색 계단 · 유형 · 능력 축 ·
 * 변별 문항 절의 유무 · 서술형 절과 «난도 추정» 알림의 문구. 계산식 · 차례 · 틀은 같다.
 */

export type ExamAxisItem = { key: string; label: string; color: string };

export type ExamSubjectView = {
  subject: "MATH" | "ENGLISH";
  /** 머리 꼬리표 */
  label: string;
  /** 머리 난이도 칸의 이름 */
  headDiffLabel: string;
  /** 난이도 1 ~ 5 색 계단(밝음 → 짙음). 3 ~ 5 칸 위 글자는 흰색(`diffInk`) */
  diffColors: Record<Level, string>;
  /** 유형 축 — 표의 고르기와 방사형 */
  types: readonly ExamAxisItem[];
  /** 문항에 있을 때만 축 · 고르기에 드는 유형(영어 «듣기») */
  extraTypes: readonly ExamAxisItem[];
  abilities: readonly ExamAxisItem[];
  /** 저장된 유형 키 → 축의 키(옛 키 · 다른 표기) */
  typeKeyOf: (raw: string) => string;
  /** 축에 없는 키의 이름(옛 분석) */
  typeLabelOf: (raw: string) => string | undefined;
  /** 변별 문항 절 — mathlab 영어 화면에는 없다 */
  discrimination: boolean;
  /** 서술형 절 «평균 난이도» 아래 줄 */
  essayAverageNote: string;
  /** 서술형 절 끝 알림 */
  essayNote: (pointsPct: number) => string;
  /** 문항별 분석 표 위 알림(난도가 무엇인지) — 없으면 그리지 않는다 */
  estimateNote: string | null;
  /** 머리 한 줄 «객관식 N문항 · N점 / 서술형 N문항 · N점»(영어 — 계획 §6.4) */
  formatLine: boolean;
};

/** 오늘의수학 결(DESIGN.md · 05 §2.2) — 난이도는 순서가 있는 값이라 코발트 한 색의 밝기 계단으로.
 *  흑백으로 복사해도 순서가 남는다. 1 · 2단계 면 위 글자는 잉크, 3 ~ 5단계는 흰 글자. */
export const MATH_DIFF_COLORS: Record<Level, string> = {
  1: "#c9d6f8",
  2: "#93abef",
  3: "#6283e6",
  4: "#3159df",
  5: "#1d3891",
};

export const MATH_ABILITIES: readonly ExamAxisItem[] = [
  { key: "calculation", label: "계산력", color: "var(--learn-accent)" },
  { key: "understanding", label: "이해력", color: "var(--learn-accent)" },
  { key: "problem_solving", label: "문제해결력", color: "var(--learn-accent)" },
  { key: "reasoning", label: "추론력", color: "var(--learn-accent)" },
];
export const MATH_TYPES: readonly ExamAxisItem[] = [
  { key: "number", label: "수와 연산", color: "var(--learn-accent)" },
  {
    key: "change_relation",
    label: "변화와 관계",
    color: "var(--learn-accent)",
  },
  { key: "shape_measure", label: "도형과 측정", color: "var(--learn-accent)" },
  {
    key: "data_possibility",
    label: "자료와 가능성",
    color: "var(--learn-accent)",
  },
];

export const MATH_SUBJECT_VIEW: ExamSubjectView = {
  subject: "MATH",
  label: "수학",
  headDiffLabel: "시험 난이도",
  diffColors: MATH_DIFF_COLORS,
  types: MATH_TYPES,
  extraTypes: [],
  abilities: MATH_ABILITIES,
  typeKeyOf: (raw) => TYPE_TO_STANDARD[raw] ?? raw,
  typeLabelOf: (raw) => QUESTION_TYPE_LABELS[raw],
  discrimination: true,
  essayAverageNote: "5단계 기준",
  essayNote: (pct) =>
    `서술형 문항은 배점이 높고 변별력이 큰 문항입니다. 전체 배점의 ${pct}%로 ${pct >= 30 ? "높은" : pct >= 15 ? "적절한" : "낮은"} 비중을 차지하고 있습니다.`,
  estimateNote: null,
  formatLine: false,
};

export const ExamSubjectContext =
  createContext<ExamSubjectView>(MATH_SUBJECT_VIEW);
export const useExamSubject = () => useContext(ExamSubjectContext);

/** 1.0 ~ 5.0 사이 인접 두 색을 섞는다(helpers::interpolateDifficultyColor) */
export function diffColorIn(colors: Record<Level, string>, level: number) {
  const c = Math.max(1, Math.min(5, level));
  const i = Math.floor(c - 1);
  const f = c - 1 - i;
  if (f === 0 || i >= 4) return colors[(Math.min(i, 4) + 1) as Level];
  const a = hexToRgb(colors[(i + 1) as Level]);
  const z = hexToRgb(colors[(i + 2) as Level]);
  return `#${a
    .map((v, k) =>
      Math.round(v + (z[k] - v) * f)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}
function hexToRgb(hex: string) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
