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

/** 어디에 있든 칸 이름인 것 — «(A)» · «[a]» · «①» · «㉠». 낱말에 붙은 괄호(«frog(s)»)는 아니다 */
const BOXED_LABEL =
  /(?<![A-Za-z])[([（［]\s*(?:[A-Za-z가-힣ㄱ-ㅎ]|\d{1,2})\s*[)\]）］]|[\u2460-\u24FF\u3200-\u321E\u3260-\u327B]/gu;
/** 줄 첫머리에서만 칸 이름인 것 — «A)» · «A.» · «A:». 마침표 · 쌍점은 띄어 쓴 것만 본다(1.5 · 7:30 · A.M.) */
const LEADING_LABEL =
  /^\s*(?:[A-Za-z가-힣ㄱ-ㅎ]|\d{1,2})(?:[)）]|[.:．：](?=\s))/gmu;

/** 서로 다른 칸 이름이 둘 이상인가 — «(A)» 와 «A)» 는 같은 이름이다 */
function hasLabels(texts: readonly string[], patterns: readonly RegExp[]) {
  const names = texts.flatMap((text) =>
    patterns.flatMap((pattern) => text.match(pattern) ?? []),
  );
  return (
    new Set(
      names.map((name) =>
        name
          .normalize("NFKC")
          .replace(/[^\p{L}\p{N}]/gu, "")
          .toLowerCase(),
      ),
    ).size > 1
  );
}

/**
 * 답이 여러 칸인가 — 칸 이름이 서로 다르면 «같은 답의 다른 표현»이 아니라 «다른 칸의 답»이다(«(A) because / (B) went»).
 * 조각 하나와 견주면 한 칸만 맞아도 정답이 되므로, 얼릴 때 나누지 않고 판정으로 남긴다(`freeze.ts`). 이름이 없거나 하나뿐이면 다른
 * 표현으로 본다. 받는 것은 **나눈** 인정 답이다 — 그 안에 빗금이 남아 있으면 얼릴 때 여러 칸으로 보아 나누지 않은 것이다.
 */
export function hasAnswerParts(accepted: readonly string[]): boolean {
  return (
    accepted.some((text) => splitAcceptedAnswers(text).length > 1) ||
    hasLabels(accepted, [BOXED_LABEL, LEADING_LABEL])
  );
}

/** 발문이 답을 여럿 달라고 하는 말 */
const PLURAL =
  /각각|모두 ?(?:찾|쓰|고르|고쳐)|(?:[두세네]|[2-5]) ?(?:가지|개|곳|군데|칸|빈칸)/;
const blanksIn = (text: string) =>
  text.match(/_{3,}|[([（［]\s*[)\]）］]/g)?.length ?? 0;

/**
 * 문항이 여러 칸을 묻는가 — 칸 이름 없이 적은 답(«because / went»)의 빗금이 칸을 가른 것인지 다른 표현인지는 답만 보아서는 모른다.
 * 발문의 빈칸이나 이름 붙은 자리가 둘 이상이거나, 발문이 여럿을 달라고 하거나, 발문이 가리키는 지문의 빈칸이 둘 이상이면 여러 칸으로 본다 —
 * 애매하면 교사가 가린다.
 * 🔴 «공통 빈칸»은 빈칸이 여럿이고 답은 하나다. 그 유형과 «공통으로»를 묻는 발문은 «각각»이 있을 때만 여러 칸이다.
 */
export function asksSeveralAnswers(
  question: { type: EnglishQuestionType; prompt: string },
  passage: string,
): boolean {
  const { type, prompt } = question;
  if (type === "공통 빈칸" || /공통으로/.test(prompt))
    return prompt.includes("각각");
  return (
    PLURAL.test(prompt) ||
    blanksIn(prompt) > 1 ||
    hasLabels([prompt], [BOXED_LABEL]) ||
    (prompt.includes("빈칸") && blanksIn(passage) > 1)
  );
}

const labelsIn = (text: string) =>
  (text.match(BOXED_LABEL) ?? [])
    .map((name) =>
      name
        .normalize("NFKC")
        .replace(/[^\p{L}\p{N}]/gu, "")
        .toLowerCase(),
    )
    .join();
const withoutLabels = (text: string) =>
  normalizeReadingAnswer(text.replace(BOXED_LABEL, " ").replace(/\//g, " "));
/**
 * 여러 칸의 답(«(A) finished / (B) working»)을 칸의 차례대로 다 쓴 것인가 — 칸 이름 · 빗금 · 쉼표는 답이 아니다. 이름을 적었으면 그 이름도
 * 차례대로여야 한다. 은행 문항만 이 꼴의 답을 글자로 견준다(세트의 여러 칸 답은 얼릴 때 `judge` 가 된다).
 */
const samePartsInOrder = (accepted: string, answer: string) =>
  labelsIn(accepted) !== "" &&
  ["", labelsIn(accepted)].includes(labelsIn(answer)) &&
  withoutLabels(accepted) === withoutLabels(answer);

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
    (accepted) =>
      normalizeReadingAnswer(accepted) === typed ||
      samePartsInOrder(accepted, answer ?? ""),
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
