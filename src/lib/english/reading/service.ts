/**
 * 지문 과제 — 서비스. 교사는 세트를 얼려 과제를 내고, 학생은 묶음 차례대로 풀어 제출한다.
 * 계획: docs/planning/english-classcard-parity-plan-20261223.md (단계 0 · 1 · 2 의 뒷단)
 *
 * 규칙은 순수 함수가 정한다 — 얼리기(`freeze.ts`) · 채점(`grade.ts`) · 걸음과 재응시(`attempt.ts`) · 학생용 투영(`projection.ts`).
 * 여기는 그것들을 표에 잇는다: 권한 범위 · 멱등 · 판 번호 대조 · 날짜.
 *
 * 🔴 학생에게 돌려주는 것은 전부 `projectReadingStudentView` 를 지난다. 과제 행(`TaskRow`)이나 얼린 묶음을 학생 응답에 싣지 않는다.
 * 🔴 권한은 받는 쪽이 정한다 — 교사는 `ReadingTeacherAccess`(세트 · 반 · 학생을 그 교사의 범위로 걸러 준다), 학생은 세션의
 *    `studentId` 뿐이다. 과제 번호를 안다고 열리지 않는다(대상 표에 있어야 한다).
 */
import { createHash } from "node:crypto";

import {
  englishReadingJudgeSchema,
  englishReadingTaskCreateSchema,
  type EnglishReadingAttemptState,
  type EnglishReadingQuestion,
  type EnglishReadingRules,
  type EnglishReadingSnapshot,
  type EnglishReadingVerdict,
} from "@/contracts/englishReading.contract";
import {
  englishReadingStudentSaveSchema,
  englishReadingStudentSubmitSchema,
  type EnglishReadingStudentTask,
  type EnglishReadingStudentView,
} from "@/contracts/englishReadingStudent.contract";
import { kstDateOf } from "@/lib/kstDate";

import { addDays, HOMEWORK_LATE_DAYS } from "../listening/practice/homework";
import { planNextReadingAttempt, readingSteps } from "./attempt";
import { freezeReadingSnapshot, type ReadingSourceSet } from "./freeze";
import { gradeReadingAttempt, tallyReadingGrade } from "./grade";
import { projectReadingStudentView, readingReleased } from "./projection";
import {
  findStudentTask,
  findTask,
  findTaskByRequest,
  insertAttempt,
  insertTask,
  listTasks,
  ReadingError,
  readingConflict,
  readingInvalid,
  readingNotFound,
  studentTaskSummaries,
  taskAttempts,
  taskTargets,
  updateAttempt,
  updateTarget,
  updateTask,
  type AttemptRow,
  type ReadingDatabase,
  type ReadingSql,
  type ReadingViewer,
  type StudentTaskRow,
  type TaskRow,
} from "./store";

/** 제한 시간이 끝난 뒤에도 이만큼은 저장을 받는다 — 화면 시계와 서버 시계의 어긋남 */
export const READING_TIME_GRACE_MS = 30_000;

export interface ReadingTeacherAccess {
  viewer: ReadingViewer;
  /** 이 교사가 쓸 수 있는 세트 — 범위 밖이거나 없는 것은 빠진다 */
  sets(ids: readonly string[]): Promise<ReadingSourceSet[]>;
  /** 과제를 걸 수 있는 반이면 그 반의 지금 학생 id, 아니면 null */
  classStudentIds(classId: string): Promise<string[] | null>;
  /** 이 교사가 과제를 걸 수 있는 학생만 */
  students(ids: readonly string[]): Promise<{ id: string; name: string }[]>;
}
export interface ReadingStudentSession {
  studentId: string;
}
export interface ReadingServiceDeps {
  db: ReadingDatabase;
  now(): Date;
  newId(): string;
}

export interface ReadingTaskDetail {
  id: string;
  revision: number;
  title: string;
  startDate: string;
  endDate: string | null;
  createdAt: string;
  cancelledAt: string | null;
  releasedAt: string | null;
  rules: EnglishReadingRules;
  /** 얼린 문항 묶음 — 정답 · 해설이 들어 있다. 교사에게만 */
  snapshot: EnglishReadingSnapshot;
  targets: {
    studentId: string;
    classId: string | null;
    extraAttempts: number;
    revokedAt: string | null;
    attempts: {
      ordinal: number;
      startedAt: string;
      submittedAt: string | null;
      score: number | null;
      correct: number | null;
      pending: number | null;
      total: number | null;
    }[];
  }[];
}

export interface ReadingTaskSummary {
  id: string;
  title: string;
  startDate: string;
  endDate: string | null;
  createdAt: string;
  cancelledAt: string | null;
  releasedAt: string | null;
  /** 문항 수 */
  total: number;
  /** 받는 학생(뺀 학생 제외) · 그 가운데 한 번이라도 제출한 학생 */
  targets: number;
  submitted: number;
  /** 판정 대기 문항 수 — 학생마다 가장 최근 제출 차수의 것 */
  pending: number;
}

type AttemptSummary = ReadingTaskDetail["targets"][number]["attempts"][number];

export interface ReadingStudentRecord {
  taskId: string;
  studentId: string;
  extraAttempts: number;
  revokedAt: string | null;
  /** 가장 최근 제출 차수의 판 번호 — 판정을 적을 때 같이 보낸다. 제출한 차수가 없으면 null */
  revision: number | null;
  attempts: AttemptSummary[];
  questions: {
    id: string;
    setId: string;
    number: number;
    type: EnglishReadingQuestion["type"];
    grading: EnglishReadingQuestion["grading"];
    /** 이 문항을 낸 가장 최근 차수 — 낸 적이 없으면 null */
    askedIn: number | null;
    answer: string | null;
    verdict: EnglishReadingVerdict | null;
    by: "machine" | "ai" | "teacher" | null;
  }[];
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value !== null && typeof value === "object")
    return `{${Object.entries(value)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, entry]) => `${JSON.stringify(key)}:${canonical(entry)}`)
      .join(",")}}`;
  return JSON.stringify(value);
}

/**
 * 과제 만들기 요청의 내용 지문 — 멱등 열쇠와 같이 둔다. 반 · 학생은 차례 · 겹침 없이, 세트는 차례대로(푸는 차례다),
 * 규칙은 서버가 기본값을 채운 뒤의 값이다. 열쇠 자체는 넣지 않는다.
 */
export function readingRequestDigest(input: {
  title: string;
  setIds: readonly string[];
  classIds: readonly string[];
  studentIds: readonly string[];
  startDate: string;
  endDate: string | null;
  rules: EnglishReadingRules;
}): string {
  const ids = (xs: readonly string[]) =>
    [...new Set(xs.map((x) => x.toLowerCase()))].sort();
  return createHash("sha256")
    .update(
      canonical({
        title: input.title,
        setIds: input.setIds.map((id) => id.toLowerCase()),
        classIds: ids(input.classIds),
        studentIds: ids(input.studentIds),
        startDate: input.startDate,
        endDate: input.endDate,
        rules: input.rules,
      }),
    )
    .digest("hex");
}

/** 마감 뒤 받는 기간까지 지났나 — 지나면 새로 풀거나 저장할 수 없다(제출 · 읽기는 된다) */
function closedOn(task: Pick<TaskRow, "end_date">, today: string): boolean {
  return (
    task.end_date !== null && today > addDays(task.end_date, HOMEWORK_LATE_DAYS)
  );
}

/** 교사가 더 연 횟수를 규칙에 더한다 */
const rulesFor = (task: StudentTaskRow): EnglishReadingRules => ({
  ...task.rules,
  maxAttempts: task.rules.maxAttempts + task.extra_attempts,
});

const endsAtOf = (task: TaskRow, attempt: AttemptRow): string | null =>
  task.rules.timeLimitMinutes === null
    ? null
    : new Date(
        Date.parse(attempt.started_at) + task.rules.timeLimitMinutes * 60_000,
      ).toISOString();

export function createReadingService(deps: ReadingServiceDeps) {
  const { db } = deps;

  function detailOf(
    task: TaskRow,
    targets: Awaited<ReturnType<typeof taskTargets>>,
    attempts: AttemptRow[],
  ): ReadingTaskDetail {
    return {
      id: task.id,
      revision: task.revision,
      title: task.title,
      startDate: task.start_date,
      endDate: task.end_date,
      createdAt: task.created_at,
      cancelledAt: task.cancelled_at,
      releasedAt: task.released_at,
      rules: task.rules,
      snapshot: task.snapshot,
      targets: targets.map((target) => ({
        studentId: target.student_id,
        classId: target.class_id,
        extraAttempts: target.extra_attempts,
        revokedAt: target.revoked_at,
        attempts: attempts
          .filter((attempt) => attempt.student_id === target.student_id)
          .map((attempt) => ({
            ordinal: attempt.ordinal,
            startedAt: attempt.started_at,
            submittedAt: attempt.submitted_at,
            score: attempt.grade?.score ?? null,
            correct: attempt.grade?.correct ?? null,
            pending: attempt.grade?.pending ?? null,
            total: attempt.grade?.total ?? null,
          })),
      })),
    };
  }

  async function readDetail(tx: ReadingSql, task: TaskRow) {
    return detailOf(
      task,
      await taskTargets(tx, task.id),
      await taskAttempts(tx, task.id),
    );
  }

  /** 한 학생의 답과 판정 — 답은 그 문항을 낸 가장 최근 차수의 것, 판정은 가장 최근 제출 차수의 것 */
  async function readRecord(
    tx: ReadingSql,
    task: TaskRow,
    studentId: string,
  ): Promise<ReadingStudentRecord> {
    const target = (await taskTargets(tx, task.id)).find(
      (entry) => entry.student_id === studentId,
    );
    if (!target) throw readingNotFound();
    const attempts = await taskAttempts(tx, task.id, studentId);
    const graded = attempts.filter((attempt) => attempt.grade).at(-1) ?? null;
    return {
      taskId: task.id,
      studentId,
      extraAttempts: target.extra_attempts,
      revokedAt: target.revoked_at,
      revision: graded?.revision ?? null,
      attempts: attempts.map((attempt) => ({
        ordinal: attempt.ordinal,
        startedAt: attempt.started_at,
        submittedAt: attempt.submitted_at,
        score: attempt.grade?.score ?? null,
        correct: attempt.grade?.correct ?? null,
        pending: attempt.grade?.pending ?? null,
        total: attempt.grade?.total ?? null,
      })),
      questions: task.snapshot.sets.flatMap((set) =>
        set.questions.map((question) => {
          const asked = attempts
            .filter((attempt) =>
              attempt.state.questionIds.includes(question.id),
            )
            .at(-1);
          const verdict = graded?.grade?.verdicts[question.id] ?? null;
          return {
            id: question.id,
            setId: set.id,
            number: question.number,
            type: question.type,
            grading: question.grading,
            askedIn: asked?.ordinal ?? null,
            answer: asked?.state.answers[question.id] ?? null,
            verdict: verdict?.verdict ?? null,
            by: verdict?.by ?? null,
          };
        }),
      ),
    };
  }

  /** 교사의 과제 — 범위 밖이면 404 */
  async function ownTask(
    tx: ReadingSql,
    access: ReadingTeacherAccess,
    taskId: string,
    lock = false,
  ): Promise<TaskRow> {
    const task = await findTask(tx, access.viewer, taskId, { lock });
    if (!task) throw readingNotFound();
    return task;
  }

  /** 학생에게 가는 화면 — 과제 행과 그 학생의 차수에서 */
  function viewOf(
    task: StudentTaskRow,
    attempts: AttemptRow[],
    today: string,
  ): EnglishReadingStudentView {
    const last = attempts.at(-1);
    return projectReadingStudentView({
      title: task.title,
      dueDate: task.end_date,
      snapshot: task.snapshot,
      rules: rulesFor(task),
      attempts: attempts.map((attempt) => ({
        ordinal: attempt.ordinal,
        state: attempt.state,
        grade: attempt.grade,
        revision: attempt.revision,
        endsAt: endsAtOf(task, attempt),
      })),
      released: readingReleased(task.rules.release, {
        submitted: Boolean(last?.grade),
        today,
        dueDate: task.end_date,
        manualAt: task.released_at,
      }),
    });
  }

  /** 학생이 받은 과제와 그 학생의 차수 — 못 받았으면 404 */
  async function studentTask(
    tx: ReadingSql,
    session: ReadingStudentSession,
    taskId: string,
    today: string,
    lock = false,
  ) {
    const task = await findStudentTask(tx, session.studentId, taskId, today, {
      lock,
    });
    if (!task) throw readingNotFound();
    const attempts = await taskAttempts(tx, taskId, session.studentId);
    return { task, attempts };
  }

  /** 푸는 중인 차수 — 없으면 409. 판 번호가 다르면 409 */
  function openAttempt(attempts: AttemptRow[], revision: number): AttemptRow {
    const attempt = attempts.at(-1);
    if (!attempt || attempt.grade)
      throw new ReadingError(409, "NOT_OPEN", "푸는 중인 과제가 아닙니다.");
    if (attempt.revision !== revision) throw readingConflict();
    return attempt;
  }

  /**
   * 보낸 답을 지금 걸음에 얹는다 — 지금 걸음의 문항이 아니거나 번호 문항에 번호가 아닌 답이면 거절한다.
   * 빈 답은 지운다.
   */
  function mergeAnswers(
    task: TaskRow,
    attempt: AttemptRow,
    answers: Record<string, string>,
  ): { state: EnglishReadingAttemptState; steps: number; step: number } {
    const steps = readingSteps(task.snapshot, attempt.state.questionIds, {
      single: task.rules.answerOnly,
    });
    const step = Math.min(attempt.state.step, steps.length - 1);
    const here = new Set(steps[step]!.questionIds);
    const questionOf = new Map(
      task.snapshot.sets.flatMap((set) =>
        set.questions.map((question) => [question.id, question] as const),
      ),
    );
    const merged = { ...attempt.state.answers };
    for (const [id, raw] of Object.entries(answers)) {
      if (!here.has(id))
        throw readingInvalid("지금 묶음의 문항이 아닙니다.", { question: id });
      const question = questionOf.get(id)!;
      const value = raw.trim();
      if (!value) {
        delete merged[id];
        continue;
      }
      if (
        question.key.kind === "choice" &&
        !(/^[1-5]$/.test(value) && Number(value) <= question.options.length)
      )
        throw readingInvalid("보기 번호를 고르세요.", { question: id });
      merged[id] = question.key.kind === "choice" ? value : raw;
    }
    return {
      state: { ...attempt.state, answers: merged, step },
      steps: steps.length,
      step,
    };
  }

  const timeOver = (task: TaskRow, attempt: AttemptRow, now: Date) => {
    const endsAt = endsAtOf(task, attempt);
    return (
      endsAt !== null &&
      now.getTime() > Date.parse(endsAt) + READING_TIME_GRACE_MS
    );
  };

  return {
    // ── 교사 ────────────────────────────────────────────────────────────

    /**
     * 과제를 낸다. 같은 열쇠 · 같은 내용의 두 번째 요청은 처음 과제를 돌려준다(`created: false`).
     * 차례: 요청 꼴 → 세트(교사의 범위) → 받는 학생(반은 걸 수 있는 반만) → 얼리기 → 넣기.
     */
    async createTask(
      access: ReadingTeacherAccess,
      raw: unknown,
    ): Promise<{ task: ReadingTaskDetail; created: boolean }> {
      const parsed = englishReadingTaskCreateSchema.safeParse(raw);
      if (!parsed.success)
        throw readingInvalid(
          parsed.error.issues[0]?.message ?? "요청이 올바르지 않습니다.",
          {
            fields: parsed.error.issues.map((issue) => ({
              path: issue.path.join("."),
              message: issue.message,
            })),
          },
        );
      const input = parsed.data;

      const found = await access.sets(input.setIds);
      const sets = input.setIds.map((id) => found.find((set) => set.id === id));
      if (sets.some((set) => !set))
        throw new ReadingError(
          404,
          "SET_NOT_FOUND",
          "담은 세트를 찾을 수 없습니다.",
        );

      const targets = new Map<string, string | null>();
      for (const classId of new Set(input.classIds)) {
        const students = await access.classStudentIds(classId);
        if (!students)
          throw new ReadingError(
            403,
            "FORBIDDEN",
            "과제를 낼 수 없는 반입니다.",
          );
        for (const studentId of students)
          if (!targets.has(studentId)) targets.set(studentId, classId);
      }
      const picked = [...new Set(input.studentIds)];
      if (picked.length) {
        const allowed = await access.students(picked);
        if (allowed.length !== picked.length)
          throw new ReadingError(
            403,
            "FORBIDDEN",
            "과제를 낼 수 없는 학생이 있습니다.",
          );
        for (const studentId of picked)
          if (!targets.has(studentId)) targets.set(studentId, null);
      }
      if (!targets.size) throw readingInvalid("받을 학생이 없습니다.");

      const frozen = freezeReadingSnapshot(sets as ReadingSourceSet[]);
      if (!frozen.ok)
        throw new ReadingError(
          400,
          "SET_INVALID",
          "과제로 낼 수 없는 문항이 있습니다. 세트를 고친 뒤 다시 내 주세요.",
          { issues: frozen.issues },
        );

      const requestDigest = readingRequestDigest(input);
      const id = deps.newId();
      return db.transaction(async (tx) => {
        const created = await insertTask(tx, {
          id,
          ownerId: access.viewer.id,
          branchId: access.viewer.branchId ?? null,
          requestId: input.requestId,
          requestDigest,
          title: input.title,
          snapshot: frozen.snapshot,
          rules: input.rules,
          startDate: input.startDate,
          endDate: input.endDate,
          now: deps.now().toISOString(),
          targets: [...targets].map(([studentId, classId]) => ({
            studentId,
            classId,
          })),
        });
        const task = await findTaskByRequest(
          tx,
          access.viewer.id,
          input.requestId,
        );
        if (!task) throw readingNotFound();
        if (!created && task.request_digest !== requestDigest)
          throw new ReadingError(
            409,
            "IDEMPOTENCY_CONFLICT",
            "같은 요청으로 다른 내용의 과제가 이미 만들어졌습니다. 과제 목록을 다시 확인해 주세요.",
          );
        return { task: await readDetail(tx, task), created };
      });
    },

    /** 과제 한 벌 — 얼린 묶음 · 받는 학생 · 차수마다의 점수 */
    async task(
      access: ReadingTeacherAccess,
      taskId: string,
    ): Promise<ReadingTaskDetail> {
      return readDetail(db, await ownTask(db, access, taskId));
    },

    /** 정답 · 해설을 연다(공개 시점이 «교사가 열 때»인 과제) — 이미 열었으면 그대로 */
    async releaseAnswers(
      access: ReadingTeacherAccess,
      taskId: string,
    ): Promise<void> {
      await db.transaction(async (tx) => {
        const task = await ownTask(tx, access, taskId, true);
        await updateTask(tx, task.id, {
          releasedAt: deps.now().toISOString(),
        });
      });
    },

    async cancelTask(
      access: ReadingTeacherAccess,
      taskId: string,
    ): Promise<void> {
      await db.transaction(async (tx) => {
        const task = await ownTask(tx, access, taskId, true);
        await updateTask(tx, task.id, {
          cancelledAt: deps.now().toISOString(),
        });
      });
    },

    /** 한 학생에게 응시 횟수를 더 연다 */
    async grantAttempts(
      access: ReadingTeacherAccess,
      taskId: string,
      studentId: string,
      count: number,
    ): Promise<void> {
      if (!Number.isInteger(count) || count < 1 || count > 5)
        throw readingInvalid("더 열 횟수는 1 ~ 5 입니다.");
      await db.transaction(async (tx) => {
        const task = await ownTask(tx, access, taskId, true);
        if (!(await updateTarget(tx, task.id, studentId, { extra: count })))
          throw readingNotFound();
      });
    },

    /** 한 학생을 대상에서 뺀다 — 기록은 남는다 */
    async revokeTarget(
      access: ReadingTeacherAccess,
      taskId: string,
      studentId: string,
    ): Promise<void> {
      await db.transaction(async (tx) => {
        const task = await ownTask(tx, access, taskId, true);
        if (
          !(await updateTarget(tx, task.id, studentId, {
            revokedAt: deps.now().toISOString(),
          }))
        )
          throw readingNotFound();
      });
    },

    /** 낸 과제 목록 — 문항은 없다 */
    async listTasks(
      access: ReadingTeacherAccess,
    ): Promise<ReadingTaskSummary[]> {
      const rows = await listTasks(db, access.viewer);
      return rows.map((row) => ({
        id: row.id,
        title: row.title,
        startDate: row.start_date,
        endDate: row.end_date,
        createdAt: row.created_at,
        cancelledAt: row.cancelled_at,
        releasedAt: row.released_at,
        total: Number(row.total),
        targets: Number(row.targets),
        submitted: Number(row.submitted),
        pending: Number(row.pending),
      }));
    },

    /** 한 학생의 답과 판정 — 대상이 아니면 404(뺀 학생의 기록은 읽을 수 있다) */
    async studentRecord(
      access: ReadingTeacherAccess,
      taskId: string,
      studentId: string,
    ): Promise<ReadingStudentRecord> {
      return readRecord(db, await ownTask(db, access, taskId), studentId);
    },

    /**
     * 판정을 적는다 — 판정 대기를 가리거나 기계의 판정을 고친다. 그 학생이 가장 최근에 제출한 차수의 채점에 적고 합계를 다시 센다.
     * 푸는 중인 다음 차수가 있어도 된다 — 그 차수는 제출할 때 이 판정을 잇는다.
     */
    async judge(
      access: ReadingTeacherAccess,
      taskId: string,
      studentId: string,
      raw: unknown,
    ): Promise<ReadingStudentRecord> {
      const parsed = englishReadingJudgeSchema.safeParse(raw);
      if (!parsed.success)
        throw readingInvalid(
          parsed.error.issues[0]?.message ?? "요청이 올바르지 않습니다.",
        );
      const input = parsed.data;
      return db.transaction(async (tx) => {
        const task = await ownTask(tx, access, taskId, true);
        const attempt = (await taskAttempts(tx, taskId, studentId))
          .filter((entry) => entry.grade)
          .at(-1);
        if (!attempt?.grade) throw readingNotFound();
        if (attempt.revision !== input.revision) throw readingConflict();
        const verdicts = { ...attempt.grade.verdicts };
        for (const [id, verdict] of Object.entries(input.verdicts)) {
          if (!verdicts[id])
            throw readingInvalid("과제에 없는 문항입니다.", { question: id });
          verdicts[id] = { verdict, by: "teacher" };
        }
        if (
          !(await updateAttempt(tx, {
            id: attempt.id,
            revision: attempt.revision,
            state: attempt.state,
            grade: tallyReadingGrade(verdicts),
            now: deps.now().toISOString(),
          }))
        )
          throw readingConflict();
        return readRecord(tx, task, studentId);
      });
    },

    // ── 학생 ────────────────────────────────────────────────────────────

    /** 받은 과제 목록 — 문항은 없다 */
    async studentTasks(
      session: ReadingStudentSession,
    ): Promise<EnglishReadingStudentTask[]> {
      const today = kstDateOf(deps.now());
      const rows = await studentTaskSummaries(db, session.studentId, today);
      return rows.map((row) => ({
        taskId: row.id,
        title: row.title,
        startDate: row.start_date,
        dueDate: row.end_date,
        total: Number(row.total),
        status: row.open
          ? "open"
          : Number(row.attempts) > 0
            ? "submitted"
            : "new",
        attempts: Number(row.attempts),
        score: row.last_score === null ? null : Number(row.last_score),
        best: row.best_score === null ? null : Number(row.best_score),
        closed: closedOn(row, today),
      }));
    },

    async studentView(
      session: ReadingStudentSession,
      taskId: string,
    ): Promise<EnglishReadingStudentView> {
      const today = kstDateOf(deps.now());
      const { task, attempts } = await studentTask(db, session, taskId, today);
      return viewOf(task, attempts, today);
    },

    /** 새 차수를 연다 — 푸는 중인 차수가 있으면 그것을 돌려준다(두 번 눌러도 하나) */
    async start(
      session: ReadingStudentSession,
      taskId: string,
    ): Promise<EnglishReadingStudentView> {
      const now = deps.now();
      const today = kstDateOf(now);
      return db.transaction(async (tx) => {
        const { task, attempts } = await studentTask(
          tx,
          session,
          taskId,
          today,
          true,
        );
        const last = attempts.at(-1);
        if (last && !last.grade) return viewOf(task, attempts, today);
        if (closedOn(task, today))
          throw new ReadingError(409, "CLOSED", "받는 기간이 지났습니다.");
        const next = planNextReadingAttempt(
          task.snapshot,
          rulesFor(task),
          attempts.map((attempt) => ({
            grade: attempt.grade,
            reviewed: attempt.state.reviewed,
          })),
        );
        if (!next.allowed)
          throw new ReadingError(
            409,
            "BLOCKED",
            "지금은 다시 풀 수 없습니다.",
            { reason: next.reason },
          );
        await insertAttempt(tx, {
          id: deps.newId(),
          taskId,
          studentId: session.studentId,
          ordinal: next.ordinal,
          state: {
            questionIds: next.questionIds,
            answers: {},
            step: 0,
            reviewed: false,
          },
          now: now.toISOString(),
        });
        return viewOf(
          task,
          await taskAttempts(tx, taskId, session.studentId),
          today,
        );
      });
    },

    /** 지금 묶음의 답을 저장한다 — `advance` 면 다음 묶음으로 넘어가고 지금 묶음은 잠긴다 */
    async save(
      session: ReadingStudentSession,
      taskId: string,
      raw: unknown,
    ): Promise<EnglishReadingStudentView> {
      const parsed = englishReadingStudentSaveSchema.safeParse(raw);
      if (!parsed.success) throw readingInvalid("요청이 올바르지 않습니다.");
      const input = parsed.data;
      const now = deps.now();
      const today = kstDateOf(now);
      return db.transaction(async (tx) => {
        const { task, attempts } = await studentTask(
          tx,
          session,
          taskId,
          today,
          true,
        );
        const attempt = openAttempt(attempts, input.revision);
        if (closedOn(task, today))
          throw new ReadingError(409, "CLOSED", "받는 기간이 지났습니다.");
        if (timeOver(task, attempt, now))
          throw new ReadingError(
            409,
            "TIME_OVER",
            "제한 시간이 끝났습니다. 제출해 주세요.",
          );
        const merged = mergeAnswers(task, attempt, input.answers);
        if (input.advance && merged.step >= merged.steps - 1)
          throw readingInvalid("마지막 묶음입니다. 제출해 주세요.");
        const state = {
          ...merged.state,
          step: merged.step + (input.advance ? 1 : 0),
        };
        if (
          !(await updateAttempt(tx, {
            id: attempt.id,
            revision: attempt.revision,
            state,
            now: now.toISOString(),
          }))
        )
          throw readingConflict();
        return viewOf(
          task,
          await taskAttempts(tx, taskId, session.studentId),
          today,
        );
      });
    },

    /**
     * 제출한다 — 마지막 묶음에서만. 제한 시간이 끝났으면 어느 묶음에서든 받되, 그 뒤에 보낸 답은 받지 않고 저장돼 있던 답으로 채점한다.
     * 점수의 분모는 과제의 모든 문항이다 — 오답만 다시 푼 차수는 안 낸 문항의 앞 판정을 잇는다.
     */
    async submit(
      session: ReadingStudentSession,
      taskId: string,
      raw: unknown,
    ): Promise<EnglishReadingStudentView> {
      const parsed = englishReadingStudentSubmitSchema.safeParse(raw);
      if (!parsed.success) throw readingInvalid("요청이 올바르지 않습니다.");
      const input = parsed.data;
      const now = deps.now();
      const today = kstDateOf(now);
      return db.transaction(async (tx) => {
        const { task, attempts } = await studentTask(
          tx,
          session,
          taskId,
          today,
          true,
        );
        const attempt = openAttempt(attempts, input.revision);
        const late = timeOver(task, attempt, now) || closedOn(task, today);
        const merged = late
          ? mergeAnswers(task, attempt, {})
          : mergeAnswers(task, attempt, input.answers);
        if (!late && merged.step < merged.steps - 1)
          throw new ReadingError(
            409,
            "NOT_LAST",
            "아직 풀지 않은 묶음이 있습니다.",
          );
        const previous =
          attempts.filter((entry) => entry.grade).at(-1)?.grade ?? null;
        const grade = gradeReadingAttempt(
          task.snapshot,
          merged.state,
          previous,
        );
        if (
          !(await updateAttempt(tx, {
            id: attempt.id,
            revision: attempt.revision,
            state: merged.state,
            grade,
            now: now.toISOString(),
          }))
        )
          throw readingConflict();
        return viewOf(
          task,
          await taskAttempts(tx, taskId, session.studentId),
          today,
        );
      });
    },

    /** 제출한 차수의 해설을 열어 봤다 — 재응시 조건. 정답을 아직 열지 않은 과제면 409 */
    async review(
      session: ReadingStudentSession,
      taskId: string,
    ): Promise<EnglishReadingStudentView> {
      const now = deps.now();
      const today = kstDateOf(now);
      return db.transaction(async (tx) => {
        const { task, attempts } = await studentTask(
          tx,
          session,
          taskId,
          today,
          true,
        );
        const attempt = attempts.at(-1);
        if (!attempt?.grade)
          throw new ReadingError(
            409,
            "NOT_SUBMITTED",
            "제출한 뒤에 볼 수 있습니다.",
          );
        const released = readingReleased(task.rules.release, {
          submitted: true,
          today,
          dueDate: task.end_date,
          manualAt: task.released_at,
        });
        if (!released)
          throw new ReadingError(
            409,
            "NOT_RELEASED",
            "정답과 해설이 아직 열리지 않았습니다.",
          );
        if (attempt.state.reviewed) return viewOf(task, attempts, today);
        if (
          !(await updateAttempt(tx, {
            id: attempt.id,
            revision: attempt.revision,
            state: { ...attempt.state, reviewed: true },
            now: now.toISOString(),
          }))
        )
          throw readingConflict();
        return viewOf(
          task,
          await taskAttempts(tx, taskId, session.studentId),
          today,
        );
      });
    },
  };
}

export type ReadingService = ReturnType<typeof createReadingService>;
