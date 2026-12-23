/**
 * 지문 과제 — 채점. 순수 함수다(서버 · 시험 같이).
 *
 * 유형이 채점 방식을 정한다. 번호 · 글자 대조는 여기서 끝나고, 문장 전환(글자가 다를 때) · 해석 · 서술형은
 * «판정 대기»로 남는다 — 단계 1 에서는 교사가, 단계 4 에서는 AI 판정 뒤 교사가 확정한다.
 * 🔴 판정 대기는 점수에 맞은 것으로 세지 않는다. 헛정답을 먼저 주고 나중에 깎지 않으려는 것이다.
 */
import {
  ENGLISH_FOUR_CHOICE_TYPES,
  ENGLISH_OPEN_TYPES,
  type EnglishQuestionType,
} from "@/contracts/english.contract";
import type {
  EnglishReadingAttemptState,
  EnglishReadingGrade,
  EnglishReadingGrading,
  EnglishReadingQuestion,
  EnglishReadingSnapshot,
  EnglishReadingVerdict,
} from "@/contracts/englishReading.contract";

/** 글자 대조로 끝나는 주관식 — 답이 낱말이거나 주어진 말로 만든 한 문장이다 */
const EXACT_TYPES: readonly EnglishQuestionType[] = [
  "원문 복원",
  "공통 빈칸",
  "영영풀이",
  "단어 배열",
];

export function readingGradingOf(
  type: EnglishQuestionType,
): EnglishReadingGrading {
  if (!ENGLISH_OPEN_TYPES.includes(type)) return "choice";
  if (EXACT_TYPES.includes(type)) return "exact";
  return type === "문장 전환" ? "exactOrJudge" : "judge";
}

/** 보기를 넷도 받는 유형인가 — 얼릴 때 정답 번호의 범위를 본다 */
export const readingFourChoice = (type: EnglishQuestionType) =>
  ENGLISH_FOUR_CHOICE_TYPES.includes(type);

/**
 * 답을 견주기 전에 다듬는다 — 대소문자 · 띄어쓰기 · 문장부호 · 따옴표 모양은 답이 아니다.
 * 낱말 안의 아포스트로피와 붙임표는 남긴다(don't · well-known).
 */
export function normalizeReadingAnswer(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[’‘ʼ`´]/g, "'")
    .replace(/[‐‑‒–—]/g, "-")
    .replace(/[“”"«»]/g, " ")
    .replace(/[.,!?;:()[\]{}…]/g, " ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** 세트의 `answer` 를 인정 답으로 나눈다 — 띄어 쓴 빗금 « / » 만 구분자다(and/or 는 한 답) */
export function splitAcceptedAnswers(answer: string): string[] {
  const out: string[] = [];
  for (const part of answer.split(/(?:^|\s)\/(?=\s|$)/)) {
    const text = part.trim();
    if (text && !out.includes(text)) out.push(text);
  }
  return out;
}

/** 한 문항의 판정 — 빈 답은 어느 유형이든 오답이다 */
export function judgeReadingAnswer(
  question: Pick<EnglishReadingQuestion, "grading" | "key">,
  answer: string | undefined,
): EnglishReadingVerdict {
  const typed = normalizeReadingAnswer(answer ?? "");
  if (!typed) return "wrong";
  if (question.key.kind === "choice")
    return typed === String(question.key.choice) ? "correct" : "wrong";
  if (question.grading === "judge") return "pending";
  const matched = question.key.accepted.some(
    (accepted) => normalizeReadingAnswer(accepted) === typed,
  );
  if (matched) return "correct";
  return question.grading === "exactOrJudge" ? "pending" : "wrong";
}

/** 판정에서 맞은 수 · 대기 수 · 점수를 다시 센다 — 교사가 판정을 고친 뒤에도 이 함수로 센다 */
export function tallyReadingGrade(
  verdicts: EnglishReadingGrade["verdicts"],
): EnglishReadingGrade {
  const all = Object.values(verdicts);
  const total = all.length;
  const correct = all.filter((entry) => entry.verdict === "correct").length;
  const pending = all.filter((entry) => entry.verdict === "pending").length;
  return {
    verdicts,
    correct,
    pending,
    total,
    score: total ? Math.round((correct / total) * 100) : 0,
    provisional: pending > 0,
  };
}

/**
 * 한 차수를 채점한다. 점수의 분모는 **과제의 모든 문항**이다 — 오답만 다시 푼 차수는 안 낸 문항의 앞 판정을 잇는다
 * (`previous`). 그래야 차수마다의 점수를 목표 점수와 견줄 수 있다.
 */
export function gradeReadingAttempt(
  snapshot: EnglishReadingSnapshot,
  state: Pick<EnglishReadingAttemptState, "questionIds" | "answers">,
  previous?: EnglishReadingGrade | null,
): EnglishReadingGrade {
  const asked = new Set(state.questionIds);
  const verdicts: EnglishReadingGrade["verdicts"] = {};
  for (const set of snapshot.sets)
    for (const question of set.questions) {
      const carried = previous?.verdicts[question.id];
      verdicts[question.id] =
        !asked.has(question.id) && carried
          ? { ...carried }
          : {
              verdict: asked.has(question.id)
                ? judgeReadingAnswer(question, state.answers[question.id])
                : "wrong",
              by: "machine",
            };
    }
  return tallyReadingGrade(verdicts);
}
