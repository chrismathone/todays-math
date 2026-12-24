/** 지문의 분야 열셋 — 배정표(`plan.ts`)와 은행 문항의 메타데이터(`reading-bank/itemDrafts.ts`)가 같이 읽는다. */
import type { ENGLISH_ITEM_THEMES } from "@/contracts/englishItem.contract";

type Theme = keyof typeof ENGLISH_ITEM_THEMES;

/**
 * [이름, 고1 · 고2 · 고3 논설 지문에서 차지한 % · 중학교의 몫, 듣기와 같이 쓰는 소재 16 가운데 하나]. 중학교의 몫은 잰 것이 아니라
 * 교과서의 소재(생활 · 문화 · 동식물 · 환경 · 발명이 많고 철학 · 경제가 적다)에서 정했다.
 */
export const PASSAGE_FIELDS = {
  psychology: ["심리 · 행동 · 뇌", [30, 28, 16, 8], "humanities"],
  living: ["동식물 · 진화", [9, 9, 14, 14], "nature"],
  economy: ["경제 · 경영 · 직장", [6, 15, 11, 4], "society"],
  digital: ["디지털 · 미디어 · 기술", [7, 13, 8, 9], "science"],
  history: ["역사 · 문화 · 인류", [6, 7, 9, 14], "history"],
  arts: ["예술 · 문학 · 건축", [4, 6, 11, 8], "arts"],
  society: ["사회 · 정치 · 법 · 도시", [4, 6, 7, 6], "society"],
  thought: ["철학 · 언어 · 논리", [11, 4, 3, 2], "humanities"],
  education: ["교육 · 양육", [6, 2, 7, 5], "school"],
  life: ["삶의 태도 · 소통", [7, 4, 3, 10], "social"],
  physical: ["수학 · 물리 · 천문 · 공학", [6, 2, 6, 6], "science"],
  environment: ["환경 · 에너지", [4, 4, 3, 8], "environment"],
  health: ["건강 · 의학", [2, 2, 2, 6], "health"],
} as const satisfies Record<
  string,
  readonly [string, readonly [number, number, number, number], Theme]
>;
export type PassageField = keyof typeof PASSAGE_FIELDS;
