/**
 * `/dev/english-reading-teacher` 의 지어낸 원천 — 반 둘 · 학생 여섯 · 세트 셋 · 낸 과제 셋을 메모리에 둔다. 얼리기 · 채점 ·
 * 다시 세기는 제품의 순수 함수(`freeze.ts` · `grade.ts`)를 그대로 쓴다. 서비스는 노드 전용(`node:crypto`)이라 브라우저에서
 * 못 부른다. 실제 서비스와의 짝은 화면 시험(`englishReadingTeacher*.test.tsx`)이 본다.
 */
import {
  ReadingRequestError,
  type ReadingClassOption,
  type ReadingRecordQuestion,
  type ReadingSetOption,
  type ReadingStudentRecord,
  type ReadingTaskDetail,
  type ReadingTaskSource,
} from "@/components/english/reading-task/source";
import { unsuggested } from "@/components/english/reading-task/suggestionModel";
import { localStudentMenus } from "@/components/english/student-menu/source";
import {
  ENGLISH_READING_DEFAULT_RULES,
  ENGLISH_READING_EXTRA_ATTEMPTS_MAX,
  englishReadingTaskCreateSchema,
  type EnglishReadingGrade,
  type EnglishReadingLeave,
  type EnglishReadingRules,
  type EnglishReadingSnapshot,
} from "@/contracts/englishReading.contract";
import type { EnglishReadingSuggestion } from "@/contracts/englishReadingSuggestion.contract";
import { bankItemNumber } from "@/contracts/englishReadingBank.contract";
import type { EnglishItemRef } from "@/contracts/englishItem.contract";
import { readingQuestionNumbers } from "@/lib/english/reading/attempt";
import {
  freezeReadingTask,
  type ReadingSourceSet,
} from "@/lib/english/reading/freeze";
import {
  gradeReadingAttempt,
  judgeReadingAttempts,
} from "@/lib/english/reading/grade";
import { prefilterReadingAnswer } from "@/lib/english/reading/judge/prefilter";
import {
  weeklyWrongWeeks,
  type WeeklyReadingRecord,
} from "@/lib/english/reading/weekly/weeklyWrong";

import { searchReadingDevItems } from "../english-reading/bankItems";
import { READING_DEV_UNITS } from "../english-reading/bankUnits";
import { READING_DEV_SETS } from "../english-reading/fixture";

const id = (n: number) =>
  `7b000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const CLASSES: ReadingClassOption[] = [
  {
    id: id(10),
    name: "중2 화목반",
    students: [
      { id: id(21), name: "김가온" },
      { id: id(22), name: "박나래" },
      { id: id(23), name: "이다온" },
      { id: id(24), name: "정라희" },
    ],
  },
  {
    id: id(11),
    name: "중3 월수반",
    students: [
      { id: id(25), name: "최마루" },
      { id: id(26), name: "한바다" },
    ],
  },
];
const EXAMS = ["예시중학교 · 중2 · 2학기 기말고사", "예시중학교 · 중3 · 모의"];

/** 셋째 세트는 과제로 낼 수 없다 — 거절이 어떻게 보이는지 눌러 보는 자리 */
const SETS: ReadingSourceSet[] = [
  ...READING_DEV_SETS,
  {
    ...READING_DEV_SETS[0]!,
    id: id(33),
    title: "정답 번호가 빠진 세트(내면 거절됩니다)",
    questions: READING_DEV_SETS[0]!.questions.map((question, index) =>
      index === 1 ? { ...question, answer: "9" } : question,
    ),
  },
];

interface Attempt {
  ordinal: number;
  startedAt: string;
  submittedAt: string | null;
  revision: number;
  questionIds: string[];
  answers: Record<string, string>;
  grade: EnglishReadingGrade | null;
  leaves: EnglishReadingLeave[];
}
interface Target {
  studentId: string;
  classId: string | null;
  extraAttempts: number;
  revokedAt: string | null;
  attempts: Attempt[];
}
interface Task {
  id: string;
  requestId: string;
  title: string;
  startDate: string;
  endDate: string | null;
  createdAt: string;
  cancelledAt: string | null;
  releasedAt: string | null;
  rules: EnglishReadingRules;
  snapshot: EnglishReadingSnapshot;
  targets: Target[];
}

/** 모델에 물을 답에 돌려 가며 붙이는 지어낸 제안 — 시연 화면은 모델을 부르지 않는다 */
const MADE_UP: EnglishReadingSuggestion[] = [
  {
    verdict: "correct",
    category: "sameMeaning",
    note: "(지어낸 제안) 표현만 다르고 인정 답과 뜻이 같습니다.",
  },
  {
    verdict: "wrong",
    category: "meaningDiffers",
    note: "(지어낸 제안) 주어와 목적어가 뒤바뀌어 뜻이 다릅니다.",
  },
  {
    verdict: "hold",
    category: "lowConfidence",
    note: "(지어낸 제안) 까닭의 한쪽만 적어 어떻게 볼지 갈립니다.",
  },
];

function freeze(
  setIds: readonly string[],
  rules: EnglishReadingRules = ENGLISH_READING_DEFAULT_RULES,
  items: readonly EnglishItemRef[] = [],
): EnglishReadingSnapshot {
  const unitIds = [...new Set(items.map(({ setId }) => setId))];
  const frozen = freezeReadingTask(
    setIds.map((setId) => SETS.find((set) => set.id === setId)!),
    rules,
    unitIds.map((unitId) => ({
      ...READING_DEV_UNITS.find((unit) => unit.id === unitId)!,
      picked: items
        .filter(({ setId }) => setId === unitId)
        .map(({ itemId }) => bankItemNumber(itemId)!),
    })),
  );
  if (!frozen.ok)
    throw new ReadingRequestError(
      frozen.message,
      400,
      "SET_INVALID",
      frozen.issues,
    );
  return frozen.snapshot;
}

export function createLocalReadingTaskSource(today: string): ReadingTaskSource {
  let seq = 100;
  const now = () => `${today}T03:00:00.000Z`;
  const day = (offset: number) => {
    const date = new Date(`${today}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  };

  /** 한 차수 — `answers` 만 적으면 제출한 것, `open` 이면 푸는 중 */
  function attempt(
    snapshot: EnglishReadingSnapshot,
    answers: Record<string, string>,
    options: {
      open?: boolean;
      previous?: Attempt;
      leaves?: EnglishReadingLeave[];
    } = {},
  ): Attempt {
    const { previous } = options;
    const all = snapshot.sets.flatMap((set) => set.questions.map((q) => q.id));
    const questionIds = previous?.grade
      ? all.filter((q) => previous.grade!.verdicts[q]?.verdict === "wrong")
      : all;
    const ordinal = (previous?.ordinal ?? 0) + 1;
    return {
      ordinal,
      startedAt: now(),
      // 차수마다 1분 뒤 — 같은 때면 «주간 오답»이 뒤 차수에서 맞힌 것을 모른다
      submittedAt: options.open ? null : `${today}T03:0${ordinal}:00.000Z`,
      revision: 1,
      questionIds,
      answers,
      grade: options.open
        ? null
        : gradeReadingAttempt(
            snapshot,
            { questionIds, answers },
            previous?.grade,
          ),
      leaves: options.leaves ?? [],
    };
  }
  /** 판정을 제출한 차수들에 적는다 — 바뀐 차수의 판 번호가 오른다. 과제에 없는 문항이면 거짓 */
  function judgeAll(
    submitted: Attempt[],
    verdicts: Record<string, "correct" | "wrong">,
  ): boolean {
    const judged = judgeReadingAttempts(
      submitted.map((entry) => ({
        questionIds: entry.questionIds,
        grade: entry.grade!,
      })),
      verdicts,
    );
    if ("unknown" in judged) return false;
    judged.grades.forEach((grade, index) => {
      if (!grade) return;
      submitted[index]!.grade = grade;
      submitted[index]!.revision += 1;
    });
    return true;
  }
  const target = (studentId: string, attempts: Attempt[] = []): Target => ({
    studentId,
    classId:
      CLASSES.find((cls) => cls.students.some((st) => st.id === studentId))
        ?.id ?? null,
    extraAttempts: 0,
    revokedAt: null,
    attempts,
  });

  const both = freeze([SETS[0]!.id, SETS[1]!.id]);
  const library = freeze([SETS[1]!.id]);
  const first = attempt(both, {
    s1q1: "4",
    s1q2: "1",
    s1q3: "3",
    s1q4: "find",
    s1q5: "비가 오지 않아 시냇물이 없어지고 있어서",
    s2q1: "2",
    s2q2: "1",
    s2q3: "그 이후로 방문자의 수가 거의 두 배가 되었다.",
  });
  const short = attempt(both, {
    s1q1: "4",
    s1q2: "1",
    s1q3: "3",
    s2q1: "2",
    s2q2: "1",
  });
  // 응시 세 번을 다 쓴 뒤에 1차의 해석이 오답으로 가려진 학생 — 그 문항은 2차 · 3차에 나오지 않았다
  const late: Attempt[] = [];
  const lateAnswers: Record<string, string>[] = [
    { s1q1: "4", s1q3: "3", s2q1: "2", s2q3: "방문자가 두 명이 되었다." },
    { s1q2: "4", s2q2: "3" },
    { s1q2: "5", s1q4: "find" },
  ];
  for (const answers of lateAnswers)
    late.push(attempt(both, answers, { previous: late.at(-1) }));
  judgeAll(late, { s2q3: "wrong" });
  const tasks: Task[] = [
    {
      id: id(1),
      requestId: id(901),
      title: "3주차 지문 — 개구리 · 도서관",
      startDate: day(-2),
      endDate: day(3),
      createdAt: now(),
      cancelledAt: null,
      releasedAt: null,
      rules: ENGLISH_READING_DEFAULT_RULES,
      snapshot: both,
      targets: [
        // 1차를 내고 틀린 문항을 다시 푸는 중 — 판정 대기 둘은 1차의 답이다
        target(id(21), [
          first,
          attempt(
            both,
            { s1q2: "2" },
            {
              open: true,
              previous: first,
              // 도중에 두 번 나갔고, 둘째는 아직 돌아오지 않았다
              leaves: [
                {
                  at: `${today}T03:02:10.000Z`,
                  back: `${today}T03:05:22.000Z`,
                  via: "exit",
                },
                { at: `${today}T03:09:00.000Z`, back: null, via: "away" },
              ],
            },
          ),
        ]),
        target(id(22), [
          attempt(both, {
            s1q1: "2",
            s1q2: "2",
            s1q3: "3",
            s1q4: "discover",
            s1q5: "Because the streams are drying up",
            s2q1: "3",
            s2q2: "1",
          }),
        ]),
        target(id(23), [attempt(both, { s1q1: "4" }, { open: true })]),
        target(id(24)),
        // 다른 반 — 다시 풀어 목표에 도달한 학생 · 못 미친 채 횟수를 다 쓴 학생(판정 대기는 없다)
        target(id(25), [
          short,
          attempt(both, { s1q2: "2", s1q4: "discovered" }, { previous: short }),
        ]),
        target(id(26), late),
        // 이 교사가 지금 읽을 수 없는 학생(반을 떠남) — 이름이 없다
        { ...target(id(99)), revokedAt: now() },
      ],
    },
    {
      id: id(2),
      requestId: id(902),
      title: "선생님이 정답을 여는 과제 — 도서관",
      startDate: today,
      endDate: null,
      createdAt: now(),
      cancelledAt: null,
      releasedAt: null,
      rules: {
        ...ENGLISH_READING_DEFAULT_RULES,
        passMark: null,
        release: "manual",
        retryWrongOnly: false,
        reviewBeforeRetry: false,
        timeLimitMinutes: 20,
      },
      snapshot: library,
      targets: [
        target(id(25), [attempt(library, { s1q1: "2", s1q2: "1" })]),
        target(id(26)),
      ],
    },
    {
      id: id(3),
      requestId: id(903),
      title: "지난주 과제 — 도서관",
      startDate: day(-9),
      endDate: day(-4),
      createdAt: now(),
      cancelledAt: now(),
      releasedAt: null,
      rules: { ...ENGLISH_READING_DEFAULT_RULES, answerOnly: true },
      snapshot: library,
      targets: [target(id(25)), target(id(26))],
    },
  ];

  const notFound = () =>
    new ReadingRequestError("과제를 찾을 수 없습니다.", 404, "NOT_FOUND");
  const cancelled = () =>
    new ReadingRequestError("취소한 과제입니다.", 409, "CANCELLED");
  const conflict = () =>
    new ReadingRequestError(
      "다른 화면에서 바뀌었습니다. 새로고침 후 다시 시도해 주세요.",
      409,
      "CONFLICT",
    );
  function find(taskId: string): Task {
    const task = tasks.find((entry) => entry.id === taskId);
    if (!task) throw notFound();
    return task;
  }
  function findTarget(taskId: string, studentId: string) {
    const task = find(taskId);
    const found = task.targets.find((entry) => entry.studentId === studentId);
    if (!found) throw notFound();
    return { task, target: found };
  }
  const summary = (entry: Attempt) => ({
    ordinal: entry.ordinal,
    startedAt: entry.startedAt,
    submittedAt: entry.submittedAt,
    score: entry.grade?.score ?? null,
    correct: entry.grade?.correct ?? null,
    pending: entry.grade?.pending ?? null,
    total: entry.grade?.total ?? null,
  });
  const graded = (entry: Target) =>
    entry.attempts.filter((attempt) => attempt.grade).at(-1) ?? null;

  function detail(task: Task): ReadingTaskDetail {
    const { requestId: _requestId, targets, ...rest } = task;
    void _requestId;
    return {
      ...rest,
      revision: 1,
      targets: targets.map((entry) => ({
        ...entry,
        name:
          CLASSES.flatMap((cls) => cls.students).find(
            (student) => student.id === entry.studentId,
          )?.name ?? null,
        className:
          CLASSES.find((cls) => cls.id === entry.classId)?.name ?? null,
        attempts: entry.attempts.map(summary),
      })),
    };
  }
  /** 받은 제안 — 그 답을 낸 차수와 문항에 붙는다 */
  const suggested = new Map<string, EnglishReadingSuggestion>();
  let suggestionOn = true;
  const suggestionSwitch = () => ({
    on: suggestionOn,
    monthlyUsd: 30,
    canChange: true,
  });
  const answerKey = (now: ReadingStudentRecord, row: ReadingRecordQuestion) =>
    [now.taskId, now.studentId, row.askedIn, row.id].join("|");
  function record(taskId: string, studentId: string): ReadingStudentRecord {
    const plain = plainRecord(taskId, studentId);
    return {
      ...plain,
      suggestions: !suggestionOn
        ? undefined
        : Object.fromEntries(
            plain.questions.flatMap((row) => {
              const suggestion = suggested.get(answerKey(plain, row));
              return suggestion && row.verdict === "pending"
                ? [[row.id, { attempt: row.askedIn!, ...suggestion }]]
                : [];
            }),
          ),
    };
  }
  function plainRecord(
    taskId: string,
    studentId: string,
  ): ReadingStudentRecord {
    const { task, target: entry } = findTarget(taskId, studentId);
    const last = graded(entry);
    return {
      taskId,
      studentId,
      extraAttempts: entry.extraAttempts,
      revokedAt: entry.revokedAt,
      attempt: last?.ordinal ?? null,
      revision: last?.revision ?? null,
      attempts: entry.attempts.map((attempt) => ({
        ...summary(attempt),
        leaves: attempt.leaves,
      })),
      questions: task.snapshot.sets.flatMap((set) =>
        set.questions.map((question) => {
          // 서비스(`readRecord`)와 같은 규칙 — 답은 제출한 차수의 것만, 푸는 중인 차수는 번호만 알린다
          const asked = entry.attempts
            .filter(
              (attempt) =>
                attempt.grade && attempt.questionIds.includes(question.id),
            )
            .at(-1);
          const open = entry.attempts.at(-1);
          const verdict = last?.grade?.verdicts[question.id];
          return {
            id: question.id,
            setId: set.id,
            number: question.number,
            shownAs: asked
              ? readingQuestionNumbers(
                  task.snapshot,
                  asked.questionIds,
                  task.rules,
                ).get(question.id)!
              : null,
            type: question.type,
            grading: question.grading,
            askedIn: asked?.ordinal ?? null,
            solvingIn:
              open && !open.grade && open.questionIds.includes(question.id)
                ? open.ordinal
                : null,
            answer: asked?.answers[question.id] ?? null,
            verdict: verdict?.verdict ?? null,
            by: verdict?.by ?? null,
          };
        }),
      ),
    };
  }

  return {
    // 박나래 · 정라희는 영어 메뉴가 닫혀 있다 — 과제 내기의 안내를 눌러 보는 자리
    studentMenus: localStudentMenus(
      CLASSES.flatMap((cls) => cls.students.map((st) => st.id)),
      [id(22), id(24)],
    ),
    today: () => today,
    classes: async () => CLASSES,
    sets: async () =>
      SETS.map((set, index): ReadingSetOption => ({
        id: set.id,
        title: set.title,
        examId: id(index === 1 ? 41 : 40),
        exam: EXAMS[index === 1 ? 1 : 0]!,
        status: index === 2 ? "초안" : "검토 완료",
        questions: set.questions.length,
      })),
    items: async (query) => searchReadingDevItems(query),
    async bankUnit(unitId) {
      const unit = READING_DEV_UNITS.find((entry) => entry.id === unitId);
      if (!unit)
        throw new ReadingRequestError(
          "은행 지문을 찾을 수 없습니다.",
          404,
          "NOT_FOUND",
        );
      return unit;
    },
    tasks: async () =>
      tasks.map((task) => {
        const live = task.targets.filter((entry) => !entry.revokedAt);
        return {
          id: task.id,
          title: task.title,
          startDate: task.startDate,
          endDate: task.endDate,
          createdAt: task.createdAt,
          cancelledAt: task.cancelledAt,
          releasedAt: task.releasedAt,
          total: task.snapshot.sets.reduce(
            (sum, set) => sum + set.questions.length,
            0,
          ),
          targets: live.length,
          submitted: live.filter(graded).length,
          pending: live.reduce(
            (sum, entry) => sum + (graded(entry)?.grade?.pending ?? 0),
            0,
          ),
        };
      }),
    task: async (taskId) => detail(find(taskId)),
    async create(raw) {
      const parsed = englishReadingTaskCreateSchema.safeParse(raw);
      if (!parsed.success)
        throw new ReadingRequestError(
          parsed.error.issues[0]!.message,
          400,
          "VALIDATION_ERROR",
        );
      const input = parsed.data;
      const before = tasks.find((task) => task.requestId === input.requestId);
      if (before) return { task: detail(before), created: false };
      const inClasses = CLASSES.filter((cls) =>
        input.classIds.includes(cls.id),
      );
      const classStudents = new Set(
        inClasses.flatMap((cls) => cls.students.map((st) => st.id)),
      );
      const task: Task = {
        id: id(seq++),
        requestId: input.requestId,
        title: input.title,
        startDate: input.startDate,
        endDate: input.endDate,
        createdAt: now(),
        cancelledAt: null,
        releasedAt: null,
        rules: input.rules,
        snapshot: freeze(input.setIds, input.rules, input.items),
        targets: [
          ...[...classStudents].map((studentId) => target(studentId)),
          // 따로 고른 학생은 건 반이 없다(서비스와 같다)
          ...input.studentIds
            .filter((studentId) => !classStudents.has(studentId))
            .map((studentId) => ({ ...target(studentId), classId: null })),
        ],
      };
      tasks.unshift(task);
      return { task: detail(task), created: true };
    },
    async cancel(taskId) {
      const task = find(taskId);
      task.cancelledAt ??= now();
      return detail(task);
    },
    async release(taskId) {
      const task = find(taskId);
      if (task.cancelledAt) throw cancelled();
      if (task.rules.release !== "manual")
        throw new ReadingRequestError(
          "선생님이 정답을 여는 과제가 아닙니다.",
          409,
          "NOT_MANUAL",
        );
      task.releasedAt ??= now();
      return detail(task);
    },
    record: async (taskId, studentId) => record(taskId, studentId),
    async judge(taskId, studentId, input) {
      const submitted = findTarget(taskId, studentId).target.attempts.filter(
        (entry) => entry.grade,
      );
      const last = submitted.at(-1);
      if (!last) throw notFound();
      if (last.ordinal !== input.attempt || last.revision !== input.revision)
        throw conflict();
      if (!judgeAll(submitted, input.verdicts))
        throw new ReadingRequestError(
          "과제에 없는 문항입니다.",
          400,
          "VALIDATION_ERROR",
        );
      return record(taskId, studentId);
    },
    async suggest(taskId, studentId) {
      const { snapshot } = find(taskId);
      const now = record(taskId, studentId);
      const rows = unsuggested(now);
      rows.forEach((row, index) => {
        const question = snapshot.sets
          .flatMap((set) => set.questions)
          .find((entry) => entry.id === row.id)!;
        const step = prefilterReadingAnswer(question, row.answer ?? "");
        suggested.set(
          answerKey(now, row),
          step.kind === "decided"
            ? step.suggestion
            : MADE_UP[index % MADE_UP.length]!,
        );
      });
      return {
        added: rows.length,
        left: {
          capped: 0,
          busy: 0,
          timeout: 0,
          failed: 0,
          givenUp: 0,
          changed: 0,
        },
      };
    },
    suggestionSwitch: async () => suggestionSwitch(),
    async setSuggestionSwitch(on) {
      suggestionOn = on;
      return suggestionSwitch();
    },
    async grant(taskId, studentId, { from, count }) {
      const { task, target: entry } = findTarget(taskId, studentId);
      if (task.cancelledAt) throw cancelled();
      if (entry.revokedAt)
        throw new ReadingRequestError(
          "과제 대상에서 뺀 학생입니다.",
          409,
          "REVOKED",
        );
      if (entry.extraAttempts !== from) throw conflict();
      if (from + count > ENGLISH_READING_EXTRA_ATTEMPTS_MAX)
        throw new ReadingRequestError(
          "한 학생에게 더 열 수 있는 횟수는 모두 20번까지입니다.",
          400,
          "VALIDATION_ERROR",
        );
      entry.extraAttempts += count;
      return record(taskId, studentId);
    },
    async revoke(taskId, studentId) {
      findTarget(taskId, studentId).target.revokedAt ??= now();
      return record(taskId, studentId);
    },
    async studentWeekly(studentId) {
      const student = CLASSES.flatMap((cls) => cls.students).find(
        (entry) => entry.id === studentId,
      );
      if (!student)
        throw new ReadingRequestError(
          "학생을 찾을 수 없습니다.",
          404,
          "NOT_FOUND",
        );
      const records = tasks.flatMap((task) =>
        task.targets
          .filter((entry) => entry.studentId === studentId)
          .map((entry): WeeklyReadingRecord => ({
            task: {
              id: task.id,
              title: task.title,
              snapshot: task.snapshot,
              rules: task.rules,
              end_date: task.endDate,
              released_at: task.releasedAt,
              cancelled_at: task.cancelledAt,
              extra_attempts: entry.extraAttempts,
            },
            revoked_at: entry.revokedAt,
            attempts: entry.attempts.map((attempt) => ({
              ordinal: attempt.ordinal,
              revision: attempt.revision,
              state: {
                questionIds: attempt.questionIds,
                answers: attempt.answers,
                step: 0,
                reviewed: false,
              },
              grade: attempt.grade,
              started_at: attempt.startedAt,
              submitted_at: attempt.submittedAt,
            })),
          })),
      );
      return {
        studentId,
        name: student.name,
        weeks: weeklyWrongWeeks(records, new Date(now())),
      };
    },
  };
}
