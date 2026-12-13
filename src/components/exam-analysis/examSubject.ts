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

/** 에이와 학생 바퀴의 색(원장님 2026-12-13 Hi-fi H1 «난이도 신호등») — 난이도마다 색 하나를 **고정**한다.
 *  쉬움 → 어려움: 민트 · 연두 · 금 · 주황 · 빨강. 시험지가 달라도 같은 단계는 같은 색이다.
 *  칸 위 글자색은 색의 밝기로 정한다(`inkOn`) — 연두 · 금 위에 흰 글자가 오지 않게. */
export const MATH_DIFF_COLORS: Record<Level, string> = {
  1: "#3fd3b8",
  2: "#c9e03f",
  3: "#f59e0b",
  4: "#f97316",
  5: "#f43f5e",
};

/** 능력 · 유형의 고정 색 — 바퀴의 파랑 · 초록 · 보라 · 분홍(난이도 다섯과 겹치지 않는 넷) · 하늘 · 회청.
 *  수학 · 영어가 같이 쓴다(원장님 2026-12-13 «영어도 같은 색 · 강조색만 과목마다»). 자리는 항목 이름에 묶는다 */
export const EXAM_AXIS_COLORS = [
  "#0a84f0",
  "#16a34a",
  "#8b5cf6",
  "#f386ce",
  "#0ea5e9",
  "#64748b",
] as const;
const AXIS = EXAM_AXIS_COLORS;

export const MATH_ABILITIES: readonly ExamAxisItem[] = [
  { key: "calculation", label: "계산력", color: AXIS[0] },
  { key: "understanding", label: "이해력", color: AXIS[1] },
  { key: "problem_solving", label: "문제해결력", color: AXIS[2] },
  { key: "reasoning", label: "추론력", color: AXIS[3] },
];
export const MATH_TYPES: readonly ExamAxisItem[] = [
  { key: "number", label: "수와 연산", color: AXIS[0] },
  { key: "change_relation", label: "변화와 관계", color: AXIS[1] },
  { key: "shape_measure", label: "도형과 측정", color: AXIS[2] },
  { key: "data_possibility", label: "자료와 가능성", color: AXIS[3] },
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
/** 색 칸 위 글자색 — 잉크와 흰색 가운데 대비가 큰 쪽(상대 휘도 0.18 이 갈림점). 주황 · 빨강 위도 잉크가 더 또렷하다 */
export function inkOn(hex: string) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return "var(--learn-ink)";
  const lin = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const y = 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
  return y >= 0.18 ? "var(--learn-ink)" : "#ffffff";
}
function hexToRgb(hex: string) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
