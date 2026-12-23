/**
 * 지문 과제 — 주관식 판정 «제안»의 계약 (보강 계획 단계 4 의 첫 걸음).
 * 계획: docs/planning/english-classcard-parity-plan-20261223.md
 *
 * 채점기가 «판정 대기»로 남긴 답(문장 전환 · 해석 · 서술형)에 AI 가 붙이는 제안이다. 🔴 제안은 채점이 아니다 — 점수에는 교사가
 * 확정한 판정(`englishReadingJudgeSchema`)만 들어간다. 부분 점수(△)는 없고, 가릴 수 없으면 보류다.
 *
 * 까닭은 «범주 + 짧은 한 줄»이다. 범주가 고정 목록이라 문구를 코드로 붙이고 오판을 유형별로 셀 수 있다.
 * 학생 화면은 이 파일을 부르지 않는다(인정 답을 짚는 까닭이 들어 있다 — 영어 울타리 시험이 `english.contract` 를 거쳐 막는다).
 */
import { z } from "zod";

import type { EnglishQuestionType } from "./english.contract";

/** 제안을 붙이는 유형 — 채점기가 판정 대기로 남기는 유형(`readingGradingOf` 의 exactOrJudge · judge)과 같다 */
export const ENGLISH_READING_SUGGESTION_TYPES = [
  "문장 전환",
  "해석",
  "서술형",
] as const satisfies readonly EnglishQuestionType[];
export type EnglishReadingSuggestionType =
  (typeof ENGLISH_READING_SUGGESTION_TYPES)[number];

/** ○ · × · 보류 */
export const ENGLISH_READING_SUGGESTED_VERDICTS = [
  "correct",
  "wrong",
  "hold",
] as const;
export const englishReadingSuggestedVerdictSchema = z.enum(
  ENGLISH_READING_SUGGESTED_VERDICTS,
);
export type EnglishReadingSuggestedVerdict = z.infer<
  typeof englishReadingSuggestedVerdictSchema
>;

export const ENGLISH_READING_SUGGESTION_CATEGORY_KEYS = [
  "matched",
  "sameMeaning",
  "blank",
  "formatBroken",
  "meaningDiffers",
  "conditionMissing",
  "grammar",
  "spelling",
  "instruction",
  "criteriaMissing",
  "lowConfidence",
  "badResponse",
  "callFailed",
] as const;
export const englishReadingSuggestionCategorySchema = z.enum(
  ENGLISH_READING_SUGGESTION_CATEGORY_KEYS,
);
export type EnglishReadingSuggestionCategory = z.infer<
  typeof englishReadingSuggestionCategorySchema
>;

/** 범주의 이름과 그 범주가 가질 수 있는 값 — «맞음 · 문법이 어긋남» 같은 모순을 받지 않는다 */
export const ENGLISH_READING_SUGGESTION_CATEGORIES: Record<
  EnglishReadingSuggestionCategory,
  { label: string; verdicts: readonly EnglishReadingSuggestedVerdict[] }
> = {
  matched: { label: "인정 답과 같음", verdicts: ["correct"] },
  sameMeaning: { label: "표현만 다르고 뜻이 같음", verdicts: ["correct"] },
  blank: { label: "빈 답", verdicts: ["wrong"] },
  formatBroken: { label: "요구한 형식을 안 지킴", verdicts: ["wrong"] },
  meaningDiffers: { label: "뜻이 다름", verdicts: ["wrong"] },
  conditionMissing: { label: "핵심 내용 누락", verdicts: ["wrong"] },
  grammar: { label: "문법 · 품사가 어긋남", verdicts: ["wrong"] },
  spelling: { label: "철자가 틀림", verdicts: ["wrong"] },
  instruction: { label: "답 속 지시문", verdicts: ["hold", "wrong"] },
  criteriaMissing: { label: "기준 부족", verdicts: ["hold"] },
  lowConfidence: { label: "확신 낮음", verdicts: ["hold"] },
  badResponse: { label: "응답 불량", verdicts: ["hold"] },
  callFailed: { label: "판정 실패", verdicts: ["hold"] },
};

/** 까닭 한 줄의 상한(글자) */
export const ENGLISH_READING_SUGGESTION_NOTE_MAX = 80;

export const englishReadingSuggestionSchema = z
  .strictObject({
    verdict: englishReadingSuggestedVerdictSchema,
    category: englishReadingSuggestionCategorySchema,
    note: z.string().min(1).max(ENGLISH_READING_SUGGESTION_NOTE_MAX),
  })
  .superRefine(({ verdict, category }, ctx) => {
    if (
      !ENGLISH_READING_SUGGESTION_CATEGORIES[category].verdicts.includes(
        verdict,
      )
    )
      ctx.addIssue({
        code: "custom",
        path: ["category"],
        message: "판정과 까닭의 범주가 어긋납니다.",
      });
  });
export type EnglishReadingSuggestion = z.infer<
  typeof englishReadingSuggestionSchema
>;

/** «AI 판정 제안»을 켜고 끄기 — 서비스 전체에 하나이고 최고관리자만 바꾼다 */
export const englishReadingSuggestionSwitchSchema = z.strictObject({
  on: z.boolean(),
});
export interface EnglishReadingSuggestionSwitch {
  /** 지금 제안을 받을 수 있나 */
  on: boolean;
  /** 월 상한(달러) — 서버에 AI 설정이 없어 켤 수 없으면 null */
  monthlyUsd: number | null;
  canChange: boolean;
}
