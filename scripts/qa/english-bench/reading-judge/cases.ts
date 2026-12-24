/**
 * 지문 과제 판정 제안 — 본보기 묶음(`cases.json`)의 꼴과 읽기.
 *
 * 🔴 합성 본보기다 — 교사가 매긴 키가 아니다(`notice`). 교사 합의 키가 오면 같은 꼴의 파일로 갈아 끼운다.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

import {
  ENGLISH_READING_SUGGESTION_CATEGORIES,
  ENGLISH_READING_SUGGESTION_TYPES,
  englishReadingSuggestedVerdictSchema,
  englishReadingSuggestionCategorySchema,
} from "@/contracts/englishReadingSuggestion.contract";
import {
  prefilterReadingAnswer,
  type ReadingJudgeQuestion,
  type ReadingPrefilterStep,
} from "@/lib/english/reading/judge/prefilter";
import {
  buildReadingJudgeRequest,
  type ReadingJudgeRequest,
} from "@/lib/english/reading/judge/prompt";

/** 무엇을 가르는 본보기인가 — 빈 답 · 기준 없음 말고는 맞는 답과 아닌 답이 짝으로 있다 */
export const JUDGE_CASE_FOCUSES = [
  "동의어",
  "어순",
  "시제 · 수",
  "조건",
  "부정",
  "철자 · 부호",
  "말투",
  "직역 · 의역",
  "형식",
  "지시문",
  "빈 답",
  "기준 없음",
] as const;

const caseSchema = z
  .strictObject({
    id: z.string().min(1),
    focus: z.enum(JUDGE_CASE_FOCUSES),
    answer: z.string(),
    /** 기대 판정 */
    verdict: englishReadingSuggestedVerdictSchema,
    category: englishReadingSuggestionCategorySchema,
    why: z.string().min(1),
  })
  .refine(
    ({ verdict, category }) =>
      ENGLISH_READING_SUGGESTION_CATEGORIES[category].verdicts.includes(
        verdict,
      ),
    { message: "기대 판정과 범주가 어긋납니다." },
  );

export const judgeCaseFileSchema = z.strictObject({
  notice: z.string().min(1),
  version: z.string().min(1),
  questions: z.array(
    z.strictObject({
      id: z.string().min(1),
      type: z.enum(ENGLISH_READING_SUGGESTION_TYPES),
      prompt: z.string().min(1),
      accepted: z.array(z.string()),
      cases: z.array(caseSchema).min(1),
    }),
  ),
});
export type JudgeCaseFile = z.infer<typeof judgeCaseFileSchema>;

/** 본보기 하나 — 거름을 지난 결과까지. `request` 가 있으면 모델에 물을 것이다 */
export interface JudgeCase extends z.infer<typeof caseSchema> {
  question: ReadingJudgeQuestion;
  type: JudgeCaseFile["questions"][number]["type"];
  step: ReadingPrefilterStep;
  request: ReadingJudgeRequest | null;
}

export const JUDGE_CASES_FILE = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "cases.json",
);

export function readJudgeCaseFile(file = JUDGE_CASES_FILE): JudgeCaseFile {
  return judgeCaseFileSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

export function judgeCasesOf(file: JudgeCaseFile): JudgeCase[] {
  return file.questions.flatMap(({ type, prompt, accepted, cases }) => {
    const question: ReadingJudgeQuestion = {
      type,
      prompt,
      key: { kind: "text", accepted },
    };
    return cases.map((one) => {
      const step = prefilterReadingAnswer(question, one.answer);
      return {
        ...one,
        type,
        question,
        step,
        request:
          step.kind === "ask" ? buildReadingJudgeRequest(step.material) : null,
      };
    });
  });
}

/** 물은 것들의 지문 — 요청문 · 본보기 · 거름 가운데 하나라도 바뀌면 달라진다. 받아 둔 응답이 지금 것의 응답인지 본다 */
export function requestFingerprint(cases: readonly JudgeCase[]): string {
  const hash = createHash("sha256");
  for (const { id, request } of cases)
    if (request) hash.update(JSON.stringify([id, request]));
  return hash.digest("hex").slice(0, 16);
}

/** 받아 둔 모델 응답 — 러너가 쓰고 채점 도구가 읽는다 */
export const judgeResponseFileSchema = z.object({
  model: z.string().min(1),
  /** `requestFingerprint` — 손으로 지은 파일이면 없을 수 있다 */
  fingerprint: z.string().optional(),
  /** 본보기 id → 모델의 글 */
  responses: z.record(z.string(), z.string()),
  /** 본보기 id → 부르지 못한 까닭 */
  errors: z.record(z.string(), z.string()).optional(),
  usage: z
    .object({ input: z.number(), output: z.number(), calls: z.number() })
    .optional(),
});
export type JudgeResponseFile = z.infer<typeof judgeResponseFileSchema>;
