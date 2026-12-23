/**
 * 지문 과제 — 판정 제안의 응답 읽기와 한 걸음. 모델을 부르는 함수는 받아 쓴다(여기서 공급자 · 키 · 상한을 모른다).
 *
 * 🔴 무엇이 잘못돼도 보류다 — 꼴이 어긋난 응답 · 목록 밖의 값 · 낮은 확신 · 던진 호출이 ○ 나 × 로 새지 않는다.
 * 서비스는 `readReadingSuggestion` 만 쓴다 — 값의 예약 · 정산과 저장까지 도는 것은 `suggestions/round.ts` 다. 아래 한 걸음
 * (`suggestReadingVerdict`)에는 월 상한이 없으므로 유료 모델에 바로 잇지 않는다.
 */
import { z } from "zod";

import {
  ENGLISH_READING_SUGGESTION_CATEGORIES,
  ENGLISH_READING_SUGGESTION_NOTE_MAX,
  englishReadingSuggestedVerdictSchema,
  type EnglishReadingSuggestion,
  type EnglishReadingSuggestionType,
} from "@/contracts/englishReadingSuggestion.contract";
import { parseAiJsonObject } from "@/lib/ai/jsonRepair";

import type { EnglishGenerationTransport } from "../../generate";
import { prefilterReadingAnswer, type ReadingJudgeQuestion } from "./prefilter";
import { JUDGE_MODEL_CATEGORIES, buildReadingJudgeRequest } from "./prompt";

const replySchema = z.object({
  verdict: englishReadingSuggestedVerdictSchema,
  category: z.string(),
  note: z.string().trim().min(1),
  confidence: z.enum(["high", "low"]),
});

const hold = (
  category: EnglishReadingSuggestion["category"],
  note: string,
): EnglishReadingSuggestion => ({ verdict: "hold", category, note });

/** 모델의 글 → 제안. 영어 쪽 객체 파서(LaTeX 규칙을 끈 복구)로 읽는다 */
export function readReadingSuggestion(
  type: EnglishReadingSuggestionType,
  raw: string,
): EnglishReadingSuggestion {
  let reply: z.infer<typeof replySchema>;
  try {
    reply = parseAiJsonObject(raw, replySchema);
  } catch {
    return hold("badResponse", "판정 응답을 읽지 못했습니다.");
  }
  const category = JUDGE_MODEL_CATEGORIES[type].find(
    (known) => known === reply.category,
  );
  if (
    !category ||
    !ENGLISH_READING_SUGGESTION_CATEGORIES[category].verdicts.includes(
      reply.verdict,
    )
  )
    return hold("badResponse", "판정 응답의 값이 서로 맞지 않습니다.");
  const note = reply.note
    .replace(/\s+/g, " ")
    .slice(0, ENGLISH_READING_SUGGESTION_NOTE_MAX);
  return reply.confidence === "low"
    ? hold("lowConfidence", note)
    : { verdict: reply.verdict, category, note };
}

/** 문항과 답 하나 → 제안. 거름에서 정해지면 부르지 않고, 물을 것만 한 번 부른다 */
export async function suggestReadingVerdict(
  question: ReadingJudgeQuestion,
  answer: string | undefined,
  call: EnglishGenerationTransport,
): Promise<EnglishReadingSuggestion> {
  const step = prefilterReadingAnswer(question, answer);
  if (step.kind === "decided") return step.suggestion;
  const { system, prompt } = buildReadingJudgeRequest(step.material);
  let raw: string;
  try {
    raw = await call({ system, prompt });
  } catch {
    return hold("callFailed", "판정을 받지 못했습니다.");
  }
  return readReadingSuggestion(step.material.type, raw);
}
