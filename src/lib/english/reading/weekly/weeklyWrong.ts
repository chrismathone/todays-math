/**
 * 지문 과제 — 누적 오답 복습(보강 계획 단계 6). 한 학생의 기록에서 주 단위 오답 묶음을 짓는다. 순수 함수다.
 *
 *  - 주는 학원 시각의 월요일 0시 ~ 일요일이고, 문항은 **틀린 답을 제출한 날**의 주에 든다. 이번 주를 넣어 네 주를 돌려준다.
 *    다음에 풀 날짜는 계산하지 않는다(간격 반복이 아니다).
 *  - 같은 문항은 한 번만 든다. 여러 주에 걸쳐 틀렸으면 **가장 최근에 틀린 주**다 — «이번 주 오답»에 이번 주에 틀린 문항이 빠지지 않고,
 *    아직 틀리고 있는 문항이 처음 틀린 날로부터 네 주 만에 사라지지 않는다. 다른 과제로 또 낸 같은 문항(정답까지 같은 것)도 같은 문항이다.
 *  - 그 뒤에 맞혔으면 — 뒤 차수에서든, 이 묶음을 다시 풀어서든(`reviews`) — 그 주에 남기고 `solvedLater` 로 표시한다. 이 묶음을 다시
 *    풀다 또 틀려도 주는 옮기지 않는다: 주는 과제를 제출한 날이 정한다. 옮기면 네 주가 끝없이 늘어난다.
 *
 * 🔴 묶음에 있다는 것이 곧 «틀렸다»는 뜻이다 — 정답을 그 학생에게 열지 않은 과제는 통째로 뺀다(`readingReleased`).
 * 🔴 한 주의 변형 걸음이 모두 앞서고 원 지문이 든 독해 걸음은 뒤에 선다. 같은 지문을 쓴 과제가 여럿이면 문항을 한 지문으로 모아 종이와 같은
 *    규칙(`planEnglishBundles`)으로 다시 묶는다 — 과제마다 따로 묶으면 앞 과제의 원 지문이 뒤 과제의 어법 · 빈칸 답을 보여 준다.
 *    은행 지문은 문항의 표시가 글에 들어 있어 다시 가르지 않는다 — 지문 하나가 독해 걸음 하나다.
 *
 * 답만 넣는 과제(종이로 푼 것)의 문항도 지문 · 발문 · 보기와 함께 든다 — 몇 주 뒤에는 그 종이가 없을 수 있고, 정답을 연 뒤라 가릴 것이 없다.
 */
import type { EnglishQuestion } from "@/contracts/english.contract";
import {
  isBankReadingSet,
  type EnglishReadingGrade,
  type EnglishReadingQuestion,
  type EnglishReadingSet,
  type EnglishReadingVerdict,
} from "@/contracts/englishReading.contract";
import type { EnglishReadingStudentQuestion } from "@/contracts/englishReadingStudent.contract";
import {
  ENGLISH_READING_WEEKLY_WEEKS,
  englishReadingWeeklyViewSchema,
  type EnglishReadingWeeklyView,
} from "@/contracts/englishReadingWeekly.contract";
import { addDays, kstWeekOf } from "@/lib/achievement/period";
import { kstDateOf } from "@/lib/kstDate";

import { planEnglishBundles, type EnglishBundleKind } from "../../bundle";
import { readingQuestionNumbers } from "../attempt";
import { judgeReadingAnswer, tallyReadingGrade } from "../grade";
import {
  bankPassageView,
  passageNoticeView,
  READING_BANK_STUDENT_TITLE,
  readingReleased,
} from "../projection";
import {
  readingClosedOn,
  readingFlowView,
  type ReadingFlowAttempt,
  type ReadingFlowTask,
} from "../studentFlow";

/** 한 학생이 받은 과제 하나와 그 차수(차례대로) — 저장 계층의 행(`StudentTaskRow` · `AttemptRow`)이 그대로 맞는다 */
export interface WeeklyReadingRecord {
  task: ReadingFlowTask & { id: string; cancelled_at: string | null };
  /** 이 학생을 대상에서 뺀 때 */
  revoked_at: string | null;
  attempts: readonly (ReadingFlowAttempt & { submitted_at: string | null })[];
  /** 이 과제의 문항을 «주간 오답»에서 다시 푼 답 — 없으면 다시 푼 적이 없는 것이다 */
  reviews?: readonly WeeklyReview[];
}

/** 다시 푼 답 하나 — 저장 계층의 행(`ReviewAnswerRow`)이 그대로 맞는다 */
export interface WeeklyReview {
  question_id: string;
  verdict: EnglishReadingVerdict;
  answered_at: string;
}

/** 오답 문항 하나 — 정답 · 해설이 들어 있다. 교사에게만 */
export interface WeeklyWrongItem {
  /** `과제 번호:문항 id` */
  id: string;
  taskId: string;
  taskTitle: string;
  setTitle: string;
  /** 얼린 문항 — 정답 · 해설 · 근거 · 채점 방식 */
  question: EnglishReadingQuestion;
  /** 과제 화면과 같은 «그릴 꼴» */
  shown: Pick<
    EnglishReadingStudentQuestion,
    "number" | "label" | "kind" | "choices" | "prompt" | "options"
  >;
  /** 틀린 차수 · 그때 낸 답 */
  attempt: number;
  submittedAt: string;
  answer: string | null;
  solvedLater: boolean;
}

export interface WeeklyWrongStep {
  step: number;
  kind: EnglishBundleKind;
  /** 원 지문 — 독해 걸음에만. `bank` 면 표시(`<u>` · 번호 · 빈칸)가 든 글이다 */
  passage: string | null;
  /** 은행 지문 · 그 도표(SVG) */
  bank?: true;
  figure?: string;
  items: WeeklyWrongItem[];
}

export interface WeeklyWrongWeek {
  /** 월요일 · 일요일(학원 날짜) */
  from: string;
  to: string;
  count: number;
  solvedLater: number;
  steps: WeeklyWrongStep[];
}

/**
 * 이 학생에게 그 과제의 정답을 열었나 — 학생 화면(`readingFlowView`)과 같은 판정이라 다음 차수를 푸는 중이면 닫힌다(묶음이 푸는 중인
 * 문항의 답을 보여 준다). 다른 것은 하나다: 푸는 중인 채로 받는 기간이 끝난 과제는 연 것으로 본다. 더 받을 답이 없는데 닫아 두면,
 * 다시 풀기를 눌러 놓고 그만둔 학생의 오답이 묶음에 영영 안 나온다.
 */
export function openedToStudent(
  { task, attempts }: WeeklyReadingRecord,
  today: string,
): boolean {
  return readingReleased(task.rules.release, {
    submitted: Boolean(attempts.at(-1)?.grade) || readingClosedOn(task, today),
    today,
    dueDate: task.end_date,
    manualAt: task.released_at,
  });
}

/**
 * 같은 지문인가를 가르는 열쇠 — 뜻을 안 바꾸는 차이(줄바꿈 · 겹친 공백 · 따옴표 모양 · 유니코드 꼴)만 지운다. 문장부호나 대소문자가
 * 다르면 다른 글이다: 하나로 모으면 뒤쪽 문항이 제 지문이 아닌 첫 지문을 받는다.
 */
const passageKey = (passage: string) =>
  passage
    .normalize("NFC")
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();

/** 제출한 차수에서 그 문항에 낸 답 하나 */
interface Answered {
  record: WeeklyReadingRecord;
  set: EnglishReadingSet;
  question: EnglishReadingQuestion;
  attempt: WeeklyReadingRecord["attempts"][number];
  at: number;
  verdict: EnglishReadingVerdict;
}

/** 같은 문항의 기록 — 과제에서 낸 답 전부와, 이 묶음에서 다시 풀어 맞힌 때 */
interface QuestionHistory {
  answers: Answered[];
  solvedAt: number[];
}

/**
 * 문항마다의 기록 — 이번 차수에 **낸** 문항만이다(이어받은 앞 판정은 그 차수의 답이 아니다). 학생이 보는 글과 채점 방식 · 정답이
 * 모두 같아야 같은 문항이다: 정답을 고쳐 다시 낸 문항을 합치면 옛 정답의 오답이 새 정답의 맞음으로 지워진다.
 */
function historyByQuestion(
  records: readonly WeeklyReadingRecord[],
  today: string,
): QuestionHistory[] {
  const byQuestion = new Map<string, QuestionHistory>();
  for (const record of records) {
    const { task, attempts, reviews = [] } = record;
    if (task.cancelled_at || record.revoked_at) continue;
    const opened = openedToStudent(record, today);
    for (const set of task.snapshot.sets) {
      const passage = passageKey(set.passage);
      for (const question of set.questions) {
        const key = JSON.stringify([
          passage,
          question.type,
          question.prompt,
          question.options,
          question.grading,
          question.key.kind === "choice"
            ? question.key.choice
            : [...question.key.accepted].sort(),
        ]);
        const history = byQuestion.get(key) ?? { answers: [], solvedAt: [] };
        byQuestion.set(key, history);
        // 다시 푼 답은 과제가 지금 닫혀 있어도(다음 차수를 푸는 중) 센다 — 같은 문항을 낸 다른 과제의 오답이 «안 푼 것»으로 되돌아간다
        for (const review of reviews)
          if (
            review.question_id === question.id &&
            review.verdict === "correct"
          )
            history.solvedAt.push(Date.parse(review.answered_at));
        if (!opened) continue;
        for (const attempt of attempts) {
          const verdict = attempt.grade?.verdicts[question.id]?.verdict;
          if (!verdict || !attempt.submitted_at) continue;
          if (!attempt.state.questionIds.includes(question.id)) continue;
          history.answers.push({
            record,
            set,
            question,
            attempt,
            at: Date.parse(attempt.submitted_at),
            verdict,
          });
        }
      }
    }
  }
  return [...byQuestion.values()];
}

/** 그 과제의 문항들을 과제 화면과 같은 «그릴 꼴»로(번호는 빼고) — 정답을 열지 않은 채 답을 비운 차수를 투영해 문항만 꺼낸다 */
function shownQuestions(
  { task }: WeeklyReadingRecord,
  now: Date,
): Map<string, Omit<WeeklyWrongItem["shown"], "number">> {
  const questionIds = task.snapshot.sets.flatMap((set) =>
    set.questions.map((question) => question.id),
  );
  const view = readingFlowView(
    { ...task, rules: { ...task.rules, answerOnly: false, shuffle: false } },
    [
      {
        ordinal: 1,
        revision: 1,
        // 마지막 걸음까지 와 있다 — 문항이 전부 실린다
        state: {
          questionIds,
          answers: {},
          step: questionIds.length,
          reviewed: false,
        },
        grade: null,
        started_at: now.toISOString(),
      },
    ],
    now,
  );
  return new Map(
    view.sets
      .flatMap((set) => set.bundles.flatMap((bundle) => bundle.questions))
      .map(({ id, label, kind, choices, prompt, options }) => [
        id,
        { label, kind, choices, prompt, options },
      ]),
  );
}

/** 묶음 규칙이 읽는 세트의 꼴로 되돌린다 — 얼릴 때 바꾼 것은 정답뿐이다 */
const sourceQuestion = (question: EnglishReadingQuestion): EnglishQuestion => ({
  // 은행 지문은 이 길을 지나지 않는다 — 세트의 유형뿐이다(얼린 묶음의 판 1)
  type: question.type as EnglishQuestion["type"],
  prompt: question.prompt,
  options: question.options,
  answer:
    question.key.kind === "choice"
      ? String(question.key.choice)
      : question.key.accepted.join(" / "),
  explanation: question.explanation,
  evidence: question.evidence,
});

type Found = { item: WeeklyWrongItem; set: EnglishReadingSet };

function planSteps(found: readonly Found[]): WeeklyWrongStep[] {
  const byPassage = new Map<string, Found[]>();
  for (const entry of found) {
    const key = passageKey(entry.set.passage);
    byPassage.set(key, [...(byPassage.get(key) ?? []), entry]);
  }
  const bundles = [...byPassage.values()].flatMap(
    (group): Omit<WeeklyWrongStep, "step">[] => {
      const { set } = group[0]!;
      const { passage, figure } = set;
      if (isBankReadingSet(set))
        return [
          {
            kind: "독해",
            passage,
            bank: true,
            ...(figure ? { figure } : {}),
            items: group.map(({ item }) => item),
          },
        ];
      return planEnglishBundles({
        passage,
        questions: group.map(({ item }) => sourceQuestion(item.question)),
      }).bundles.map((bundle) => ({
        kind: bundle.kind,
        passage: bundle.passage ? passage : null,
        items: bundle.questions.map((index) => group[index]!.item),
      }));
    },
  );
  // 지문이 달라도 변형이 모두 앞이다 — 한두 낱말만 고친 같은 글은 위에서 한 지문으로 모이지 않는다
  return (["변형", "독해"] as const)
    .flatMap((kind) => bundles.filter((bundle) => bundle.kind === kind))
    .map((bundle, step) => ({ step, ...bundle }));
}

/** 되돌리는 주 가운데 가장 오래된 주의 월요일 — 이날 0시(학원 시각)부터 낸 답만 묶음을 바꾼다 */
export const weeklyWrongFrom = (now: Date) =>
  addDays(kstWeekOf(now), -7 * (ENGLISH_READING_WEEKLY_WEEKS - 1));

/** 이번 주부터 거꾸로 네 주의 오답 묶음 — 정답이 들어 있다. 교사에게만 준다. 오답이 없는 주도 빈 채로 있다 */
export function weeklyWrongWeeks(
  records: readonly WeeklyReadingRecord[],
  now: Date,
): WeeklyWrongWeek[] {
  const shown = new Map<
    WeeklyReadingRecord,
    ReturnType<typeof shownQuestions>
  >();
  const byWeek = new Map<string, Found[]>();
  const wrongs = historyByQuestion(records, kstDateOf(now)).flatMap(
    ({ answers, solvedAt }) => {
      const wrong = answers
        .filter((entry) => entry.verdict === "wrong")
        .reduce<Answered | null>(
          (last, entry) => (last && last.at > entry.at ? last : entry),
          null,
        );
      if (!wrong) return [];
      const solvedLater =
        solvedAt.some((at) => at > wrong.at) ||
        answers.some(
          (entry) => entry.verdict === "correct" && entry.at > wrong.at,
        );
      return [{ wrong, solvedLater }];
    },
  );
  wrongs.sort((a, b) => a.wrong.at - b.wrong.at);
  for (const { wrong, solvedLater } of wrongs) {
    const { record, set, question, attempt } = wrong;
    if (!shown.has(record)) shown.set(record, shownQuestions(record, now));
    const week = kstWeekOf(new Date(wrong.at));
    byWeek.set(week, [
      ...(byWeek.get(week) ?? []),
      {
        set,
        item: {
          id: `${record.task.id}:${question.id}`,
          taskId: record.task.id,
          taskTitle: record.task.title,
          setTitle: set.title,
          question,
          shown: {
            ...shown.get(record)!.get(question.id)!,
            // 틀린 그 차수에서 학생이 본 번호
            number: readingQuestionNumbers(
              record.task.snapshot,
              attempt.state.questionIds,
              record.task.rules,
            ).get(question.id)!,
          },
          attempt: attempt.ordinal,
          submittedAt: attempt.submitted_at!,
          answer: attempt.state.answers[question.id] ?? null,
          solvedLater,
        },
      },
    ]);
  }
  const thisWeek = kstWeekOf(now);
  return Array.from({ length: ENGLISH_READING_WEEKLY_WEEKS }, (_, back) => {
    const from = addDays(thisWeek, -7 * back);
    const found = byWeek.get(from) ?? [];
    return {
      from,
      to: addDays(from, 6),
      count: found.length,
      solvedLater: found.filter(({ item }) => item.solvedLater).length,
      steps: planSteps(found),
    };
  });
}

/** 학생에게 가는 꼴 — 허용한 칸만 하나씩 옮긴다 */
export function weeklyWrongStudentView(
  weeks: readonly WeeklyWrongWeek[],
): EnglishReadingWeeklyView {
  return englishReadingWeeklyViewSchema.parse({
    weeks: weeks.map((week) => ({
      from: week.from,
      to: week.to,
      count: week.count,
      solvedLater: week.solvedLater,
      steps: week.steps.map((step) => ({
        step: step.step,
        kind: step.kind,
        ...(step.bank
          ? bankPassageView({ passage: step.passage!, figure: step.figure })
          : {
              passage: step.passage,
              ...(step.passage === null ? {} : passageNoticeView(step.passage)),
            }),
        questions: step.items.map((item) => ({
          id: item.id,
          taskTitle: item.taskTitle,
          setTitle: step.bank ? READING_BANK_STUDENT_TITLE : item.setTitle,
          number: item.shown.number,
          label: item.shown.label,
          kind: item.shown.kind,
          choices: item.shown.choices,
          prompt: item.shown.prompt,
          options: item.shown.options,
          solvedLater: item.solvedLater,
        })),
      })),
    })),
  });
}

/**
 * 다시 푼 답을 과제와 같은 규칙으로 채점한다 — 한 주를 통째로, 또는 한 걸음만. 답이 없는 문항은 오답이다. `answers` 의 열쇠는 문항의 `id`.
 * 다시 풀 문항이 없으면 null — 푸는 사이 교사가 판정을 고치거나 과제를 취소하면 빌 수 있고, 채점 계약은 문항이 하나는 있어야 한다.
 */
export function gradeWeeklyWrong(
  items: readonly Pick<WeeklyWrongItem, "id" | "question">[],
  answers: Readonly<Record<string, string>>,
): EnglishReadingGrade | null {
  if (!items.length) return null;
  return tallyReadingGrade(
    Object.fromEntries(
      items.map(({ id, question }) => [
        id,
        {
          verdict: judgeReadingAnswer(question, answers[id]),
          by: "machine" as const,
        },
      ]),
    ),
  );
}
