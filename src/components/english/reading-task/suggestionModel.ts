/**
 * 지문 과제 교사 화면 — AI 판정 제안의 말과 셈. 순수 함수다.
 *
 * 제안이 꺼져 있으면 기록에 `suggestions` 칸이 없고, 그러면 여기 함수는 모두 «없음»을 준다 — 화면이 켜지기 전과 같다.
 */
import type { EnglishReadingJudge } from "@/contracts/englishReading.contract";
import { ENGLISH_READING_SUGGESTION_TYPES } from "@/contracts/englishReadingSuggestion.contract";

import type {
  ReadingRecordQuestion,
  ReadingRecordSuggestion,
  ReadingStudentRecord,
  SuggestionRoundResult,
} from "./source";

const VERDICT_TEXT: Record<ReadingRecordSuggestion["verdict"], string> = {
  correct: "정답",
  wrong: "오답",
  hold: "보류",
};
export const suggestionTitle = ({ verdict }: ReadingRecordSuggestion) =>
  `AI 제안 ${VERDICT_TEXT[verdict]}`;
/** 까닭 한 줄 — 확신이 낮아 보류한 것은 모델의 까닭만으로는 왜 보류인지 알 수 없다 */
export const suggestionReason = ({
  category,
  note,
}: ReadingRecordSuggestion) =>
  category === "lowConfidence" ? `확신 낮음 · ${note}` : note;

/** 제안을 더 받을 수 있는 문항 — 판정 대기이고, 제안하는 유형이고, 아직 제안이 없다 */
export const unsuggested = (
  record: ReadingStudentRecord,
): ReadingRecordQuestion[] =>
  record.questions.filter(
    ({ id, type, verdict, askedIn }) =>
      record.suggestions &&
      !record.suggestions[id] &&
      verdict === "pending" &&
      askedIn !== null &&
      (ENGLISH_READING_SUGGESTION_TYPES as readonly string[]).includes(type),
  );

type SuggestedPick = [ReadingRecordQuestion, "correct" | "wrong"];
/** «제안대로 고르기»가 고를 것 — 정답 · 오답 제안 가운데 교사가 아직 고르지 않은 문항 */
export const suggestedPicks = (
  record: ReadingStudentRecord,
  picked: EnglishReadingJudge["verdicts"],
): SuggestedPick[] =>
  record.questions.flatMap((question): SuggestedPick[] => {
    const verdict = record.suggestions?.[question.id]?.verdict;
    return verdict && verdict !== "hold" && !picked[question.id]
      ? [[question, verdict]]
      : [];
  });

/** 저장에 같이 보낼 처분 — 제안이 보이는 채로 고른 문항마다 그 제안의 차수. 하나도 없으면 칸을 두지 않는다 */
export function seenSuggestions(
  record: ReadingStudentRecord,
  picked: EnglishReadingJudge["verdicts"],
): Pick<EnglishReadingJudge, "suggestions"> {
  const seen = Object.keys(picked).flatMap((id) => {
    const suggestion = record.suggestions?.[id];
    return suggestion ? [[id, { attempt: suggestion.attempt }] as const] : [];
  });
  return seen.length ? { suggestions: Object.fromEntries(seen) } : {};
}

const LEFT_TEXT: Record<keyof SuggestionRoundResult["left"], string> = {
  capped: "이번 달 한도에 닿음",
  busy: "다른 요청을 처리하는 중",
  timeout: "시간이 모자람",
  failed: "응답을 받지 못함",
  givenUp: "여러 번 받지 못해 더 묻지 않음",
  changed: "그사이 답이나 판정이 바뀜",
};
/** 한 바퀴가 끝난 뒤의 한 줄 — 못 받은 것은 수와 까닭을 알린다 */
export function roundText({ added, left }: SuggestionRoundResult): string {
  const reasons = (Object.keys(LEFT_TEXT) as (keyof typeof LEFT_TEXT)[]).filter(
    (key) => left[key],
  );
  const total = reasons.reduce((sum, key) => sum + left[key], 0);
  return [
    added
      ? `AI 제안 ${added}개를 받았습니다.`
      : "새로 받은 AI 제안이 없습니다.",
    ...(total
      ? [
          `받지 못한 문항 ${total}개: ${reasons
            .map((key) => `${LEFT_TEXT[key]} ${left[key]}개`)
            .join(" · ")}.`,
        ]
      : []),
  ].join(" ");
}
