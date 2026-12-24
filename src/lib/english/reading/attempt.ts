/**
 * 지문 과제 — 푸는 차례와 재응시 판정. 순수 함수다.
 *
 * 걸음(step)은 얼린 묶음의 묶음 차례를 과제 전체로 이은 것이다. 학생은 앞 걸음으로 돌아가 고칠 수 없다 —
 * 뒤 묶음의 지문이 앞 묶음의 답을 보여 주기 때문이다(`freeze.ts` 머리말).
 * 은행 지문은 다르다 — 지문마다 다른 글이라 서로 답을 보여 주지 않는다. 이어진 은행 지문은 한 덩어리로 열려 앞뒤로 오간다(`readingWaveEnd`).
 */
import {
  isBankReadingSet,
  type EnglishReadingGrade,
  type EnglishReadingRules,
  type EnglishReadingSnapshot,
} from "@/contracts/englishReading.contract";

export interface ReadingStep {
  setId: string;
  kind: "변형" | "독해" | "답안";
  /** 원 지문을 같이 보이는가 */
  passage: boolean;
  /** 이 걸음에서 푸는 문항 — 세트 안 차례. `asGiven` 이면 받은 차례 */
  questionIds: string[];
  /** 은행 지문 — 이어진 은행 지문끼리는 잠그지 않는다 */
  bank?: true;
}

/** `at` 번째 걸음과 같이 열리는 마지막 걸음 — 세트의 묶음은 저 하나고, 은행 지문은 이어진 끝까지다 */
export function readingWaveEnd(
  steps: readonly Pick<ReadingStep, "bank">[],
  at: number,
): number {
  let end = at;
  if (steps[at]?.bank) while (steps[end + 1]?.bank) end += 1;
  return end;
}

/**
 * 이번 차수의 걸음 — 낼 문항이 하나도 없는 묶음은 건너뛴다(오답만 다시).
 * 답만 넣는 과제(`single`)는 종이로 풀므로 묶음을 가르지 않고 세트마다 한 걸음이다.
 * `asGiven` 은 묶음 안의 문항을 `questionIds` 의 차례로 세운다(섞은 과제) — 묶음과 세트의 차례는 늘 종이 그대로다.
 */
export function readingSteps(
  snapshot: EnglishReadingSnapshot,
  questionIds: readonly string[],
  options: { single?: boolean; asGiven?: boolean } = {},
): ReadingStep[] {
  const asked = new Set(questionIds);
  const steps: ReadingStep[] = [];
  for (const set of snapshot.sets) {
    if (options.single) {
      const ids = set.questions
        .map((question) => question.id)
        .filter((id) => asked.has(id));
      if (ids.length)
        steps.push({
          setId: set.id,
          kind: "답안",
          passage: false,
          questionIds: ids,
        });
      continue;
    }
    for (const bundle of set.bundles) {
      const ids = options.asGiven
        ? questionIds.filter((id) => bundle.questions.includes(id))
        : bundle.questions.filter((id) => asked.has(id));
      if (ids.length)
        steps.push({
          setId: set.id,
          kind: bundle.kind,
          passage: bundle.passage,
          questionIds: ids,
          ...(isBankReadingSet(set) ? { bank: true as const } : {}),
        });
    }
  }
  return steps;
}

/**
 * 학생 화면의 번호 — 푸는 차례로 1번부터 잇는다. 원 지문이 답을 보여 주는 문항(어법 · 빈칸)을 먼저 내고 묶음 안에서 섞기도 하므로,
 * 세트의 번호를 그대로 쓰면 4번부터 시작하거나 2번 다음에 1번이 온다. 답만 넣는 과제는 종이의 번호다.
 */
export function readingQuestionNumbers(
  snapshot: EnglishReadingSnapshot,
  questionIds: readonly string[],
  rules: Pick<EnglishReadingRules, "answerOnly" | "shuffle">,
): Map<string, number> {
  if (rules.answerOnly)
    return new Map(
      snapshot.sets.flatMap((set) =>
        set.questions.map((question) => [question.id, question.number]),
      ),
    );
  return new Map(
    readingSteps(snapshot, questionIds, { asGiven: rules.shuffle })
      .flatMap((step) => step.questionIds)
      .map((id, index) => [id, index + 1]),
  );
}

/**
 * 낼 문항을 묶음 안에서만 섞어 푸는 차례로 잇는다 — 묶음과 세트의 차례는 그대로다(뒤 묶음의 원 지문이 앞 묶음의 답을 보여 준다).
 * `random` 은 0 이상 1 미만.
 */
export function shuffleReadingQuestions(
  snapshot: EnglishReadingSnapshot,
  questionIds: readonly string[],
  random: () => number,
): string[] {
  return readingSteps(snapshot, questionIds).flatMap((step) => {
    const ids = [...step.questionIds];
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    }
    return ids;
  });
}

/** 지난 차수 하나 — 푸는 중이면 `grade` 가 없다 */
export interface ReadingAttemptRecord {
  grade: EnglishReadingGrade | null;
  /** 제출 뒤 해설을 열어 봤나 */
  reviewed: boolean;
}

export type ReadingBlockReason =
  "open" | "passed" | "exhausted" | "review" | "pending";

export type ReadingNextAttempt =
  | { allowed: true; ordinal: number; questionIds: string[] }
  | { allowed: false; reason: ReadingBlockReason };

/**
 * 다음 차수를 열 수 있나, 연다면 무엇을 내나.
 * 차례: 푸는 중 → 목표 달성(틀린 것도 대기도 없거나, 목표 점수를 넘김) → 횟수 소진 → 판정 대기만 남음 → 해설을 아직 안 봄.
 */
export function planNextReadingAttempt(
  snapshot: EnglishReadingSnapshot,
  rules: EnglishReadingRules,
  history: readonly ReadingAttemptRecord[],
): ReadingNextAttempt {
  const all = snapshot.sets.flatMap((set) =>
    set.questions.map((question) => question.id),
  );
  const last = history.at(-1);
  if (!last) return { allowed: true, ordinal: 1, questionIds: all };
  if (!last.grade) return { allowed: false, reason: "open" };
  const { grade } = last;
  const wrong = all.filter((id) => grade.verdicts[id]?.verdict !== "correct");
  const notJudged = all.filter(
    (id) => grade.verdicts[id]?.verdict === "pending",
  );
  const missed = wrong.filter((id) => !notJudged.includes(id));
  if (
    wrong.length === 0 ||
    (rules.passMark !== null && grade.score >= rules.passMark)
  )
    return { allowed: false, reason: "passed" };
  if (history.length >= rules.maxAttempts)
    return { allowed: false, reason: "exhausted" };
  if (missed.length === 0) return { allowed: false, reason: "pending" };
  if (rules.reviewBeforeRetry && !last.reviewed)
    return { allowed: false, reason: "review" };
  return {
    allowed: true,
    ordinal: history.length + 1,
    questionIds: rules.retryWrongOnly ? missed : all,
  };
}
