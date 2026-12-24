/**
 * 지문 과제 — 문항 얼리기. 과제를 내는 순간의 세트를 떠서 «얼린 문항 묶음»으로 만든다. 순수 함수다.
 *
 * 세트(`english_question_set`)는 고치면 덮어쓰고 지우면 사라진다. 그래서 과제는 세트를 가리키지 않고 이 묶음을 든다 —
 * 세트를 고쳐도 낸 과제의 문항 · 정답 · 채점은 그대로다. 세트에는 문항 id 가 없어 여기서 붙인다(`s1q3`).
 *
 * 묶음 차례는 학생용 종이와 같다(`bundle.ts` — 변형 묶음이 앞, 원 지문이 든 독해 묶음이 맨 뒤). 원 지문이 변형 문항의
 * 답을 보여 주기 때문에 화면도 이 차례로 낸다.
 *
 * 지문 은행의 문항은 세트 뒤에 선다. 지문 하나가 묶음 하나이고, 지문은 고른 문항의 표시만 드러난 글이다(`reading-bank/unit.ts`) —
 * 묶음 규칙으로 다시 가르지 않는다. 은행 지문을 담은 과제만 판 2다.
 */
import type { EnglishQuestion } from "@/contracts/english.contract";
import {
  ENGLISH_READING_BANK_SNAPSHOT_VERSION,
  ENGLISH_READING_SETS_MAX,
  ENGLISH_READING_SNAPSHOT_VERSION,
  englishReadingSnapshotSchema,
  type EnglishReadingGrading,
  type EnglishReadingKey,
  type EnglishReadingSnapshot,
} from "@/contracts/englishReading.contract";
import { bankItemId } from "@/contracts/englishReadingBank.contract";

import { planEnglishBundles } from "../bundle";
import {
  bankPassageKey,
  bankPickProblem,
  bankUnitView,
  type ReadingBankUnit,
} from "../reading-bank/unit";
import {
  asksSeveralAnswers,
  hasAnswerParts,
  readingGradingOf,
  splitAcceptedAnswers,
} from "./grade";

/** 얼릴 세트 — 저장된 세트에서 읽은 것(저장할 때 검증기를 지났다) */
export interface ReadingSourceSet {
  id: string;
  revision: number;
  title: string;
  passage: string;
  /** 지문은행의 어느 원문에서 만든 세트인가(`english_passage_use`) — 연결이 없으면 null. 견주기만 하고 얼린 묶음에는 남기지 않는다 */
  passageId: string | null;
  questions: EnglishQuestion[];
}

/** 얼릴 은행 지문 — 실은 판과, 그 지문에서 고른 문항의 번호 */
export interface ReadingSourceUnit {
  id: string;
  version: number;
  unit: ReadingBankUnit;
  picked: readonly number[];
}

/** 얼리지 못한 까닭 — 어느 세트(0부터 · 은행 지문은 세트 뒤로 잇는다)의 어느 문항(0부터, 세트 전체면 null) */
export interface ReadingFreezeIssue {
  set: number | null;
  question: number | null;
  message: string;
}

export type ReadingFreezeResult =
  | { ok: true; snapshot: EnglishReadingSnapshot }
  | { ok: false; issues: ReadingFreezeIssue[] };

/** 채점 방식과 정답 — 얼릴 수 없으면 까닭. `passage` 는 문항이 묻는 빈칸이 지문에 있을 때를 위해서다 */
function keyOf(
  question: EnglishQuestion,
  passage: string,
): { grading: EnglishReadingGrading; key: EnglishReadingKey } | string {
  const grading = readingGradingOf(question.type);
  if (grading === "choice") {
    const choice = Number(question.answer.trim());
    if (
      !Number.isInteger(choice) ||
      choice < 1 ||
      choice > question.options.length
    )
      return "정답 번호가 보기 밖입니다.";
    return { grading, key: { kind: "choice", choice } };
  }
  const accepted = splitAcceptedAnswers(question.answer);
  if (!accepted.length) return "인정 답이 비어 있습니다.";
  // 답이 여러 칸이면 나누지 않고 교사가 가린다 — 한 칸만 맞은 답을 기계가 정답으로 보지 않게.
  // 나눈 수가 아니라 빗금을 본다 — 두 칸의 답이 같은 말이면(«to / to») 나눈 답은 하나다
  if (
    hasAnswerParts(accepted) ||
    (/\s\/\s/.test(question.answer.trim()) &&
      asksSeveralAnswers(question, passage))
  )
    return {
      grading: "judge",
      key: { kind: "text", accepted: [question.answer.trim()] },
    };
  return { grading, key: { kind: "text", accepted } };
}

/** 은행 지문 하나 → 얼린 세트 하나. 문항은 고른 차례가 아니라 지문의 차례다 */
function freezeUnit(
  { id, version, unit, picked }: ReadingSourceUnit,
  setId: string,
) {
  const view = bankUnitView(unit, picked);
  const questions = view.questions.map((question, index) => ({
    id: `${setId}q${index + 1}`,
    number: index + 1,
    type: question.type,
    prompt: question.prompt,
    options: question.options,
    grading: question.grading,
    key: question.key,
    explanation: question.explanation,
    evidence: question.evidence,
  }));
  return {
    id: setId,
    source: {
      unitId: id,
      version,
      items: view.questions.map(({ q }) => bankItemId(q)),
    },
    title: unit.title,
    passage: view.passage,
    ...(view.figure ? { figure: view.figure } : {}),
    questions,
    bundles: [
      {
        no: 1,
        kind: "독해",
        questions: questions.map((question) => question.id),
        passage: true,
      },
    ],
  };
}

export function freezeReadingSnapshot(
  sets: readonly ReadingSourceSet[],
  units: readonly ReadingSourceUnit[] = [],
): ReadingFreezeResult {
  if (!sets.length && !units.length)
    return {
      ok: false,
      issues: [{ set: null, question: null, message: "담은 세트가 없습니다." }],
    };
  if (sets.length > ENGLISH_READING_SETS_MAX)
    return {
      ok: false,
      issues: [
        {
          set: null,
          question: null,
          message: `한 과제에는 세트를 ${ENGLISH_READING_SETS_MAX}개까지 담습니다.`,
        },
      ],
    };
  const issues: ReadingFreezeIssue[] = [];
  const frozen = sets.map((source, setIndex) => {
    const setId = `s${setIndex + 1}`;
    const idOf = (index: number) => `${setId}q${index + 1}`;
    const questions = source.questions.map((question, index) => {
      const keyed = keyOf(question, source.passage);
      if (typeof keyed === "string")
        issues.push({ set: setIndex, question: index, message: keyed });
      return {
        id: idOf(index),
        number: index + 1,
        type: question.type,
        prompt: question.prompt,
        options: [...question.options],
        ...(typeof keyed === "string" ? { grading: null, key: null } : keyed),
        explanation: question.explanation,
        evidence: question.evidence,
      };
    });
    // 한 세트 안의 순환 누출(`plan.open` — 서로의 답을 보여 주는 변형 문항)은 종이와 같은 한계라 그대로 둔다
    const plan = planEnglishBundles({
      passage: source.passage,
      questions: source.questions,
    });
    return {
      id: setId,
      source: { setId: source.id, revision: source.revision },
      title: source.title,
      passage: source.passage,
      questions,
      bundles: plan.bundles.map((bundle) => ({
        no: bundle.no,
        kind: bundle.kind,
        questions: bundle.questions.map(idOf),
        passage: bundle.passage,
      })),
    };
  });
  units.forEach(({ unit, picked }, index) => {
    const message = bankPickProblem(unit, picked);
    if (message)
      issues.push({ set: sets.length + index, question: null, message });
  });
  if (issues.length) return { ok: false, issues };
  const parsed = englishReadingSnapshotSchema.safeParse({
    version: units.length
      ? ENGLISH_READING_BANK_SNAPSHOT_VERSION
      : ENGLISH_READING_SNAPSHOT_VERSION,
    sets: [
      ...frozen,
      ...units.map((source, index) =>
        freezeUnit(source, `s${sets.length + index + 1}`),
      ),
    ],
  });
  if (!parsed.success)
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => {
        const [head, setIndex, field, questionIndex] = issue.path;
        return {
          set:
            head === "sets" && typeof setIndex === "number" ? setIndex : null,
          question:
            field === "questions" && typeof questionIndex === "number"
              ? questionIndex
              : null,
          message: issue.message,
        };
      }),
    };
  return { ok: true, snapshot: parsed.data };
}

const samePassage = (a: string, b: string) => {
  const flat = (text: string) => text.replace(/\s+/g, " ").trim();
  return flat(a) === flat(b);
};

/**
 * 세트를 넘는 누출 — 앞 세트가 원 지문을 보이는데(독해 묶음) 뒤 세트에 같은 지문의 변형 묶음이 있으면, 학생은 뒤 세트의 어법 · 빈칸 답을
 * 이미 읽은 지문에서 본다. 세트 안에서는 묶음 차례가 막아 주지만(`bundle.ts`) 세트의 차례는 교사가 정한다.
 *
 * 같은 지문 = 글이 같거나(공백만 다른 것 포함), 지문은행의 같은 원문에서 만들었거나 — 교사가 한 문장만 고친 글도 나머지가 답을 보여 준다.
 * 원문 연결이 없는 세트는 글로만 본다. `sources` 는 얼린 세트와 같은 차례다.
 */
export function readingPassageLeaks(
  snapshot: EnglishReadingSnapshot,
  sources: readonly Pick<ReadingSourceSet, "passageId">[],
): ReadingFreezeIssue[] {
  return snapshot.sets.flatMap((set, index) => {
    if (!set.bundles.some((bundle) => !bundle.passage)) return [];
    const origin = sources[index]?.passageId ?? null;
    const shown = snapshot.sets.findIndex(
      (before, at) =>
        at < index &&
        before.bundles.some((bundle) => bundle.passage) &&
        (samePassage(before.passage, set.passage) ||
          (origin !== null && sources[at]?.passageId === origin)),
    );
    if (shown < 0) return [];
    const before = snapshot.sets[shown]!;
    return [
      {
        set: index,
        question: null,
        message: `${shown + 1}번째 세트 «${before.title}»과 ${samePassage(before.passage, set.passage) ? "지문이" : "원문이"} 같습니다.`,
      },
    ];
  });
}

/** 같은 글에서 만든 은행 지문 — 한쪽이 원문 그대로 보이는 자리가 다른 쪽의 답이다. 푸는 차례로도 못 막는다(은행 지문끼리는 오간다) */
function sameTextUnits(
  sets: readonly ReadingSourceSet[],
  units: readonly ReadingSourceUnit[],
): ReadingFreezeIssue[] {
  const flat = (text: string) => text.replace(/\s+/g, " ").trim();
  const seen = new Map(
    sets.map(({ passage }, index) => [flat(passage), index]),
  );
  return units.flatMap(({ unit }, index) => {
    const set = sets.length + index;
    const key = bankPassageKey(unit);
    const before = seen.get(key);
    if (before === undefined) {
      seen.set(key, set);
      return [];
    }
    return [
      {
        set,
        question: null,
        message: `${before + 1}번째 지문과 같은 글입니다.`,
      },
    ];
  });
}

/**
 * 과제로 낼 묶음을 얼린다 — 얼리기(`freezeReadingSnapshot`)에 과제의 규칙까지 본 것. 서비스와 교사 시연 원천이 같이 부른다.
 * 답만 넣는 과제는 화면에 지문이 없으므로 세트를 넘는 누출을 보지 않는다.
 */
export function freezeReadingTask(
  sets: readonly ReadingSourceSet[],
  rules: { answerOnly: boolean },
  units: readonly ReadingSourceUnit[] = [],
):
  | { ok: true; snapshot: EnglishReadingSnapshot }
  | { ok: false; message: string; issues: ReadingFreezeIssue[] } {
  const same = sameTextUnits(sets, units);
  if (same.length)
    return {
      ok: false,
      issues: same,
      message:
        "같은 글로 만든 문항을 한 과제에 담으면 한쪽 지문이 다른 쪽의 답을 보여 줍니다. 하나만 담아 주세요.",
    };
  const frozen = freezeReadingSnapshot(sets, units);
  if (!frozen.ok)
    return {
      ...frozen,
      message:
        "과제로 낼 수 없는 문항이 있습니다. 세트를 고친 뒤 다시 내 주세요.",
    };
  const issues = rules.answerOnly
    ? []
    : readingPassageLeaks(frozen.snapshot, sets);
  if (issues.length)
    return {
      ok: false,
      issues,
      message:
        "같은 지문의 세트를 한 과제에 담으면 앞 세트의 지문이 뒤 세트의 답을 보여 줍니다. 과제를 따로 내 주세요.",
    };
  return frozen;
}
