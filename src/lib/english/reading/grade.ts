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

/** 유형의 채점 방식. 답이 여러 칸인 주관식은 얼릴 때 판정(`judge`)으로 바뀐다 — 얼린 문항은 그 문항의 `grading` 을 읽는다 */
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

/** 칸 이름 — «(A) because» · «① went» · «1) …» */
const PART_LABEL = /^(\([A-Za-z0-9가-힣]\)|[①-⑳ⓐ-ⓩ]|\d+[.)])/;

/**
 * 답이 여러 칸인가 — 빗금으로 나뉜 조각의 칸 이름이 서로 다르면 «같은 답의 다른 표현»이 아니라 «다른 칸의 답»이다
 * («(A) because / (B) went»). 조각 하나와 견주면 한 칸만 맞아도 정답이 되므로, 얼릴 때 나누지 않고 판정으로 남긴다(`freeze.ts`).
 * 칸 이름이 없거나 하나뿐이면 다른 표현으로 본다. 나눈 답이든 한 덩어리 답이든 받는다.
 */
export function hasAnswerParts(answers: readonly string[]): boolean {
  const labels = answers
    .flatMap(splitAcceptedAnswers)
    .flatMap((text) => PART_LABEL.exec(text)?.[1] ?? []);
  return new Set(labels).size > 1;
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
 * 교사의 판정을 적는다 — 문항마다 **그 답이 사는 모든 차수**에. 오답만 다시 푼 차수는 안 낸 문항의 앞 판정을 이어 들고 있으므로,
 * 마지막 차수에만 적으면 그 답을 낸 앞 차수에는 판정 대기가 영영 남는다. 그래서 그 문항을 낸 가장 최근 차수부터 마지막 차수까지
 * 적고 저마다 합계를 다시 센다. 그보다 앞 차수는 다른 답을 낸 것이라 건드리지 않는다.
 *
 * `attempts` 는 **제출한** 차수를 차례대로. 돌려주는 것은 바뀐 차수의 새 채점(차례는 `attempts` 와 같고, 안 바뀐 차수는 null)이다.
 * 채점에 없는 문항이면 그 문항 id 를 `unknown` 으로 돌려준다.
 *
 * 남는 한계: 판정 대기를 나중에 «오답»으로 가려도, 이미 시작한 오답 재응시에는 그 문항이 없다(문항은 시작할 때 정한다). 그 차수의
 * 채점은 이 판정을 잇고 문항은 다음 차수에 다시 나온다. 횟수를 다 썼으면 교사가 «응시 횟수 더 열기»로 연다.
 */
export function judgeReadingAttempts(
  attempts: readonly {
    questionIds: readonly string[];
    grade: EnglishReadingGrade;
  }[],
  picked: Readonly<Record<string, "correct" | "wrong">>,
): { grades: (EnglishReadingGrade | null)[] } | { unknown: string } {
  const patches = attempts.map(
    (): EnglishReadingGrade["verdicts"] | null => null,
  );
  for (const [id, verdict] of Object.entries(picked)) {
    if (!attempts.at(-1)?.grade.verdicts[id]) return { unknown: id };
    const asked = attempts.findLastIndex((attempt) =>
      attempt.questionIds.includes(id),
    );
    for (let at = Math.max(asked, 0); at < attempts.length; at += 1)
      patches[at] = {
        ...(patches[at] ?? attempts[at]!.grade.verdicts),
        [id]: { verdict, by: "teacher" },
      };
  }
  return { grades: patches.map((patch) => patch && tallyReadingGrade(patch)) };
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
