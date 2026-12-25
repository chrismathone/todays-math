/**
 * 지문 과제 — 학생에게 가는 것. 허용한 칸만 하나씩 옮긴다(교사 문서를 펼쳐 넣지 않는다 — `listening/projection.ts` 와 같은 규칙).
 *
 * 정답이 새는 길을 여기서 막는다.
 *  - 문항의 정답 · 인정 답 · 근거 · 채점 방식 · 원본 세트 번호는 어느 때에도 싣지 않는다. 정답과 해설은 정답을 연 뒤의 `review` 뿐이다.
 *  - 문항별 정오(`result`)도 정답을 연 뒤에만 싣는다 — 보기 문항의 «맞음»은 곧 정답이고, 다시 풀 수 있는 과제에서는 «틀림»도 답을 좁혀
 *    준다. 열기 전에는 점수 · 맞은 수 · 잠정 여부 · 차수 기록만 간다.
 *  - 정답을 열기 전에는 **그 차수에서 연 걸음까지만** 싣는다 — 푸는 중에도, 제출한 뒤에도. 뒤 묶음의 지문(특히 원 지문)이 앞 묶음의 답을
 *    보여 주고, 중간 묶음에서 시간이 끝나 제출된 차수는 아직 안 본 묶음이 있는데 다음 차수에 그 문항들을 다시 풀기 때문이다.
 *  - 답만 넣는 과제는 발문 · 보기 글 · 지문을 싣지 않는다(종이로 푼다).
 */
import {
  isBankReadingSet,
  type EnglishReadingAttemptState,
  type EnglishReadingGrade,
  type EnglishReadingQuestion,
  type EnglishReadingRelease,
  type EnglishReadingRules,
  type EnglishReadingSet,
  type EnglishReadingSnapshot,
} from "@/contracts/englishReading.contract";
import {
  englishReadingStudentViewSchema,
  type EnglishReadingStudentQuestion,
  type EnglishReadingStudentView,
} from "@/contracts/englishReadingStudent.contract";

import { negationSpans } from "@/lib/promptNegation";

import { englishNotice } from "../notice";
import { englishOptionLayout } from "../options";
import { isEnglishUnderlineType, splitEnglishUnderline } from "../underline";
import {
  planNextReadingAttempt,
  readingQuestionNumbers,
  readingSteps,
  readingWaveEnd,
} from "./attempt";

/** 정답 · 해설을 이 학생에게 열었나 — 제출하지 않은 학생에게는 어느 방식이든 열지 않는다 */
export function readingReleased(
  release: EnglishReadingRelease,
  at: {
    submitted: boolean;
    /** 학원 날짜(YYYY-MM-DD) */
    today: string;
    dueDate: string | null;
    /** 교사가 연 때 — 열지 않았으면 null */
    manualAt: string | null;
  },
): boolean {
  if (!at.submitted) return false;
  if (release === "afterSubmit") return true;
  if (release === "afterDue")
    return at.dueDate !== null && at.today > at.dueDate;
  return at.manualAt !== null;
}

export interface ReadingAttemptView {
  ordinal: number;
  state: EnglishReadingAttemptState;
  /** 제출 전이면 null */
  grade: EnglishReadingGrade | null;
  /** 저장 판 번호 — 안 주면 1 */
  revision?: number;
  /** 제한 시간이 끝나는 때 — 제한이 없으면 null */
  endsAt?: string | null;
}

/** 해설과 함께 보이는 정답 — 인정 답이 여럿이면 다 적는다 */
export const reviewAnswer = (question: EnglishReadingQuestion) =>
  question.key.kind === "choice"
    ? String(question.key.choice)
    : question.key.accepted.join(" / ");

/**
 * 발문을 그릴 조각으로 — 지면(`EnglishPromptText`)과 같은 규칙:
 *  - 밑줄 유형만 `<u>` 표기를 밑줄 구간으로 가른다. 짝이 깨졌거나 다른 유형이면 글자 그대로다.
 *  - 발문의 부정어(«않는 것» — `promptNegation.ts`)는 굵은 밑줄. 이미 밑줄인 구간에 들면 그 구간을 굵게만 한다.
 */
function promptParts(
  question: EnglishReadingQuestion,
): { text: string; underline: boolean; strong: boolean }[] {
  const parts = (isEnglishUnderlineType(question.type)
    ? splitEnglishUnderline(question.prompt)
    : null) ?? [{ text: question.prompt, underline: false }];
  // 자리는 표기를 걷은 글 위에서 잰다
  const spans = negationSpans(parts.map((part) => part.text).join(""));
  const pieces: { text: string; underline: boolean; strong: boolean }[] = [];
  let offset = 0;
  for (const part of parts) {
    const start = offset;
    const end = start + part.text.length;
    offset = end;
    const inside = spans.filter((span) => span.start < end && span.end > start);
    if (part.underline) {
      pieces.push({ ...part, strong: inside.length > 0 });
      continue;
    }
    let at = 0;
    for (const span of inside) {
      const from = Math.max(span.start - start, at);
      const to = Math.min(span.end - start, part.text.length);
      if (to <= from) continue;
      if (from > at)
        pieces.push({
          text: part.text.slice(at, from),
          underline: false,
          strong: false,
        });
      pieces.push({
        text: part.text.slice(from, to),
        underline: true,
        strong: true,
      });
      at = to;
    }
    if (at < part.text.length)
      pieces.push({
        text: part.text.slice(at),
        underline: false,
        strong: false,
      });
  }
  return pieces;
}

/** 학생이 보는 은행 지문의 제목 — 단위의 제목은 «무엇에 관한 글인가»라 요지 · 주제 문항의 답을 말한다. 교사에게만 보인다 */
export const READING_BANK_STUDENT_TITLE = "지문 문항";

const partsOf = (text: string) =>
  text ? (splitEnglishUnderline(text) ?? [{ text, underline: false }]) : [];
/** 지문이 안내문이면 상자에 그릴 줄 — 화면은 받은 줄만 그린다 */
export function passageNoticeView(passage: string) {
  const notice = englishNotice(passage);
  if (!notice) return {};
  return {
    notice: {
      lines: notice.lines.map(({ name, text, ...line }) => ({
        ...line,
        name: partsOf(name),
        text: partsOf(text),
      })),
      after: partsOf(notice.after),
    },
  };
}

/** 은행 지문을 그릴 꼴로 — 꺾쇠 없는 글, 그것을 밑줄로 가른 조각, 도표 */
export function bankPassageView({
  passage,
  figure,
}: Pick<EnglishReadingSet, "passage" | "figure">) {
  const marked = splitEnglishUnderline(passage) ?? [
    { text: passage, underline: false },
  ];
  return {
    passage: marked.map(({ text }) => text).join(""),
    marked,
    ...passageNoticeView(passage),
    ...(figure ? { figure } : {}),
  };
}

/** 보기에 그릴 글 — 지면(`englishOptionLayout`)과 같은 규칙: 자기 번호는 걷고, 번호뿐이면 빈 글 */
const optionTexts = (question: EnglishReadingQuestion) =>
  englishOptionLayout(question).lines.map((line) => line.text);

export function projectReadingStudentView(input: {
  title: string;
  dueDate: string | null;
  snapshot: EnglishReadingSnapshot;
  rules: EnglishReadingRules;
  /** 차수 차례대로 */
  attempts: readonly ReadingAttemptView[];
  /** 가장 최근 차수의 정답을 열었나(`readingReleased`) */
  released: boolean;
  /** 받는 기간이 지났나(`readingClosedOn`) — 푸는 중이면 저장된 답으로 제출만 되고, 아니면 새 차수를 열 수 없다 */
  closed: boolean;
  /** 응답을 짓는 때(서버 시계) */
  now: Date;
}): EnglishReadingStudentView {
  const { snapshot, rules, attempts } = input;
  const current = attempts.at(-1) ?? null;
  const next = planNextReadingAttempt(
    snapshot,
    rules,
    attempts.map((attempt) => ({
      grade: attempt.grade,
      reviewed: attempt.state.reviewed,
    })),
  );
  let blocked: EnglishReadingStudentView["next"]["reason"] = next.allowed
    ? null
    : next.reason;
  // 기간이 지났으면 «해설을 본 뒤에 다시 풀 수 있습니다»가 거짓말이 된다. 푸는 중 · 목표 달성은 기간과 상관없이 그것이 까닭이다
  if (input.closed && blocked !== "open" && blocked !== "passed")
    blocked = "closed";

  const sets: EnglishReadingStudentView["sets"] = [];
  const submitted = Boolean(current?.grade);
  const released = submitted && input.released;
  let stepCount = 1;
  if (current) {
    const steps = readingSteps(snapshot, current.state.questionIds, {
      single: rules.answerOnly,
      asGiven: rules.shuffle,
    });
    const numbers = readingQuestionNumbers(
      snapshot,
      current.state.questionIds,
      rules,
    );
    stepCount = Math.max(steps.length, 1);
    const at = Math.min(current.state.step, stepCount - 1);
    const end = readingWaveEnd(steps, at);
    // 은행 지문은 한 세트로 모은다 — 지문마다 제목을 달 것이 없다
    const bankId = snapshot.sets.find(isBankReadingSet)?.id;
    const questionOf = new Map(
      snapshot.sets.flatMap((set) =>
        set.questions.map((question) => [question.id, question] as const),
      ),
    );
    steps.forEach((step, index) => {
      if (!released && index > end) return;
      const source = snapshot.sets.find((set) => set.id === step.setId)!;
      const questions = step.questionIds.map(
        (id): EnglishReadingStudentQuestion => {
          const question = questionOf.get(id)!;
          return {
            id,
            number: numbers.get(id)!,
            label: question.type,
            kind: question.key.kind,
            choices: question.options.length,
            prompt: rules.answerOnly ? null : promptParts(question),
            options: rules.answerOnly ? null : optionTexts(question),
            answer: current.state.answers[id] ?? null,
            result: released
              ? (current.grade?.verdicts[id]?.verdict ?? null)
              : null,
            review: released
              ? {
                  answer: reviewAnswer(question),
                  explanation: question.explanation,
                }
              : null,
          };
        },
      );
      const setId = step.bank ? bankId! : source.id;
      let set = sets.find((entry) => entry.id === setId);
      if (!set) {
        set = {
          id: setId,
          title: step.bank ? READING_BANK_STUDENT_TITLE : source.title,
          bundles: [],
        };
        sets.push(set);
      }
      set.bundles.push({
        step: index,
        kind: step.kind,
        state: !submitted && index >= at && index <= end ? "open" : "locked",
        ...(step.bank
          ? bankPassageView(source)
          : step.passage && !rules.answerOnly
            ? { passage: source.passage, ...passageNoticeView(source.passage) }
            : { passage: null }),
        questions,
      });
    });
  }

  const banks = snapshot.sets.filter(isBankReadingSet).length;
  return englishReadingStudentViewSchema.parse({
    serverNow: input.now.toISOString(),
    title: input.title,
    dueDate: input.dueDate,
    ...(banks
      ? { bank: banks === snapshot.sets.length ? "all" : "mixed" }
      : {}),
    rules: {
      passMark: rules.passMark,
      maxAttempts: rules.maxAttempts,
      retryWrongOnly: rules.retryWrongOnly,
      reviewBeforeRetry: rules.reviewBeforeRetry,
      answerOnly: rules.answerOnly,
      timeLimitMinutes: rules.timeLimitMinutes,
    },
    attempt: current
      ? {
          ordinal: current.ordinal,
          status: current.grade ? "submitted" : "open",
          step: Math.min(current.state.step, stepCount - 1),
          steps: stepCount,
          score: current.grade?.score ?? null,
          correct: current.grade?.correct ?? null,
          total: snapshot.sets.reduce(
            (sum, set) => sum + set.questions.length,
            0,
          ),
          provisional: current.grade?.provisional ?? false,
          released,
          revision: current.revision ?? 1,
          endsAt: current.grade ? null : (current.endsAt ?? null),
          closed: !submitted && input.closed,
        }
      : null,
    history: attempts
      .filter((attempt) => attempt.grade)
      .map((attempt) => ({
        ordinal: attempt.ordinal,
        score: attempt.grade!.score,
        provisional: attempt.grade!.provisional,
      })),
    next: { allowed: blocked === null, reason: blocked },
    sets,
  } satisfies EnglishReadingStudentView);
}
