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

import type { EnglishSetStatus } from "@/contracts/english.contract";
import {
  ENGLISH_READING_EXTRA_ATTEMPTS_MAX,
  englishReadingGrantSchema,
  englishReadingJudgeSchema,
  englishReadingTaskCreateSchema,
  type EnglishReadingLeave,
  type EnglishReadingQuestion,
  type EnglishReadingRules,
  type EnglishReadingSnapshot,
  type EnglishReadingVerdict,
} from "@/contracts/englishReading.contract";
import {
  englishReadingStudentPresenceSchema,
  englishReadingStudentReviewSchema,
  englishReadingStudentSaveSchema,
  englishReadingStudentStartSchema,
  englishReadingStudentSubmitSchema,
  type EnglishReadingStudentTask,
  type EnglishReadingStudentView,
} from "@/contracts/englishReadingStudent.contract";
import {
  englishReadingSuggestionSwitchSchema,
  type EnglishReadingSuggestionSwitch,
} from "@/contracts/englishReadingSuggestion.contract";
import type { EnglishReadingAnalysis } from "@/contracts/englishReadingAnalysis.contract";
import type { EnglishItemRef } from "@/contracts/englishItem.contract";
import { bankItemNumber } from "@/contracts/englishReadingBank.contract";
import { kstDateOf } from "@/lib/kstDate";

import { readingQuestionNumbers } from "./attempt";
import type { StoredReadingUnit } from "../reading-bank/store";
import {
  freezeReadingTask,
  type ReadingFreezeIssue,
  type ReadingSourceSet,
  type ReadingSourceUnit,
} from "./freeze";
import { judgeReadingAttempts } from "./grade";
import {
  readingFlowPresence,
  readingFlowReview,
  readingFlowSave,
  readingFlowStart,
  readingFlowSubmit,
  readingFlowSummary,
  readingFlowView,
} from "./studentFlow";
import {
  findStudentTask,
  findTask,
  findTaskByRequest,
  insertAttempt,
  insertTargets,
  insertTask,
  listTasks,
  lockTargetBranch,
  readingCancelled,
  readingRevoked,
  ReadingError,
  readingConflict,
  readingInvalid,
  readingNotFound,
  studentAnalysisTasks,
  studentTaskSummaries,
  taskAttempts,
  taskTargets,
  updateAttempt,
  updateAttemptLeaves,
  updateTarget,
  updateTask,
  type AttemptRow,
  type ReadingDatabase,
  type ReadingSql,
  type ReadingViewer,
  type TaskRow,
} from "./store";
import {
  recordSuggestions,
  runSuggestionRound,
  suggestionItems,
  type ReadingRecordSuggestion,
  type SuggestionRoundResult,
} from "./suggestions/round";
import type { SuggestionSettings } from "./suggestions/settings";
import { decideSuggestions } from "./suggestions/store";
import { setSuggestionSwitch, suggestionSwitchOn } from "./suggestions/switch";
import type { SuggestionSend } from "./suggestions/transport.server";

import { buildReadingAnalysis } from "./studentAnalysis";
import { createReadingWeeklyService } from "./weekly/service";

export { READING_TIME_GRACE_MS } from "./studentFlow";
export type { ReadingWeeklyRecord } from "./weekly/service";

export interface ReadingTeacherAccess {
  viewer: ReadingViewer;
  /** 이 교사가 쓸 수 있는 세트 — 범위 밖이거나 없는 것은 빠진다 */
  sets(ids: readonly string[]): Promise<ReadingSourceSet[]>;
  /** 은행 지문의 지금 판 — 거둔 것 · 없는 것 · 읽히지 않는 것은 빠진다. 은행은 지점을 가리지 않고 모든 교사가 쓴다 */
  units(ids: readonly string[]): Promise<StoredReadingUnit[]>;
  /** 같은 범위의 세트 전부 — 과제 내기 창의 고르기 목록. 문항 · 정답 · 지문은 없다 */
  setOptions(): Promise<ReadingSetOption[]>;
  /**
   * 과제를 걸 수 있는 반이면 그 반의 지금 학생 id, 아니면 null.
   * `tx` 를 주면 **그 트랜잭션의 연결로만** 지금 권한 · 지금 명단을 다시 읽는다 — 줄을 잠근 뒤의 재확인이다(아래 `students` 도 같다).
   * 🔴 트랜잭션을 쥔 채 다른 연결을 빌리면 풀이 작은 운영에서 서로 기다린다.
   */
  classStudentIds(classId: string, tx?: ReadingSql): Promise<string[] | null>;
  /** 이 교사가 과제를 걸 수 있는 학생만 */
  students(
    ids: readonly string[],
    tx?: ReadingSql,
  ): Promise<{ id: string; name: string }[]>;
  /** 이 반들과 학생들이 속한 지점(지점이 없으면 null) — 과제의 지점을 정한다. 겹쳐도 되고 차례는 뜻이 없다 */
  branches(of: {
    classIds: readonly string[];
    studentIds: readonly string[];
  }): Promise<(string | null)[]>;
  /** 이 교사가 과제를 걸 수 있는 반과 그 반의 지금 학생 — 과제 내기 창의 고르기 목록 */
  classes(): Promise<ReadingClassOption[]>;
}
/** 과제에 담을 수 있는 세트 한 줄 — 문제 보관함의 세트와 그 시험 */
export interface ReadingSetOption {
  id: string;
  title: string;
  examId: string;
  /** «침산중학교 · 중2 · 2학기 기말고사» */
  exam: string;
  status: EnglishSetStatus;
  questions: number;
}
export interface ReadingClassOption {
  id: string;
  name: string;
  students: { id: string; name: string }[];
}
export interface ReadingStudentSession {
  studentId: string;
}
export interface ReadingServiceDeps {
  db: ReadingDatabase;
  now(): Date;
  newId(): string;
  /** 문항 순서를 섞는 난수(0 이상 1 미만) — 안 주면 `Math.random` */
  random?(): number;
  /**
   * AI 판정 제안 — 없거나 `settings` 가 null 이면 이 서버에서는 켤 수 없다(스위치도 제안 표도 읽지 않는다).
   * 켤 수 있어도 화면의 스위치(`suggestions/switch.ts`)가 켜져 있을 때만 돈다.
   */
  suggestion?: { settings(): SuggestionSettings | null; send: SuggestionSend };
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
    /** 지금 이 교사가 읽을 수 있는 학생의 이름 — 범위에서 빠진 학생(반을 떠남 등)은 null 이고 기록은 남는다 */
    name: string | null;
    classId: string | null;
    /** 건 반의 이름 — 따로 고른 학생이거나 지금 읽을 수 없는 반이면 null */
    className: string | null;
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
  /** 가장 최근 제출 차수의 번호와 판 번호 — 판정을 적을 때 둘 다 보낸다. 제출한 차수가 없으면 둘 다 null */
  attempt: number | null;
  revision: number | null;
  /** `leaves` 는 푸는 도중에 나간 기록 — 차례대로 */
  attempts: (AttemptSummary & { leaves: EnglishReadingLeave[] })[];
  questions: {
    id: string;
    setId: string;
    /** 세트 안 번호 */
    number: number;
    /** 학생 화면의 번호 — `askedIn` 차수에서 본 것(푸는 차례로 매긴다). 낸 적이 없으면 null */
    shownAs: number | null;
    type: EnglishReadingQuestion["type"];
    grading: EnglishReadingQuestion["grading"];
    /** 이 문항을 낸 가장 최근 **제출한** 차수 — 제출한 차수에서 낸 적이 없으면 null */
    askedIn: number | null;
    /** 학생이 지금 이 문항을 다시(또는 처음) 푸는 중이면 그 차수 — 그 차수의 답은 제출 전이라 싣지 않는다 */
    solvingIn: number | null;
    /** `askedIn` 차수에 낸 답 — 판정(`verdict`)이 가리키는 답이다 */
    answer: string | null;
    verdict: EnglishReadingVerdict | null;
    by: "machine" | "ai" | "teacher" | null;
  }[];
  /** 문항마다 살아 있는 AI 판정 제안 — **칸이 있으면 켜진 것**이다(제안이 없어도 빈 객체). 교사에게만 */
  suggestions?: Record<string, ReadingRecordSuggestion>;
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
 * 과제 만들기 요청의 내용 지문 — 멱등 열쇠와 같이 둔다. 반 · 학생은 차례 · 겹침 없이, 세트와 은행 문항은 차례대로(푸는 차례다),
 * 규칙은 서버가 기본값을 채운 뒤의 값이다. 열쇠 자체는 넣지 않는다. 은행 문항이 없으면 그 칸을 빼고 센다 — 은행 문항이 생기기 전의
 * 배포판이 센 값과 같다.
 */
export function readingRequestDigest(input: {
  title: string;
  setIds: readonly string[];
  items: readonly EnglishItemRef[];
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
        ...(input.items.length
          ? {
              items: input.items.map(
                ({ setId, version, itemId }) =>
                  `${setId.toLowerCase()}/${version}/${itemId}`,
              ),
            }
          : {}),
        classIds: ids(input.classIds),
        studentIds: ids(input.studentIds),
        startDate: input.startDate,
        endDate: input.endDate,
        rules: input.rules,
      }),
    )
    .digest("hex");
}

/**
 * 고른 은행 문항을 지문마다 모은다 — 지문은 처음 고른 차례다. 고른 뒤에 새 판이 실렸거나 거둔 지문이면 409: 그 판의 문항이 교사가 본
 * 문항과 다를 수 있다. `offset` 은 앞에 선 세트의 수다(자리를 알릴 때 세트 뒤로 잇는다).
 */
async function pickedUnits(
  access: ReadingTeacherAccess,
  items: readonly EnglishItemRef[],
  offset: number,
): Promise<ReadingSourceUnit[]> {
  const byUnit = new Map<string, EnglishItemRef[]>();
  for (const item of items)
    byUnit.set(item.setId, [...(byUnit.get(item.setId) ?? []), item]);
  if (!byUnit.size) return [];
  const found = new Map(
    (await access.units([...byUnit.keys()])).map((unit) => [unit.id, unit]),
  );
  const issues: ReadingFreezeIssue[] = [];
  const units = [...byUnit].flatMap(([id, refs], index) => {
    const now = found.get(id);
    if (!now || refs.some(({ version }) => version !== now.version)) {
      issues.push({
        set: offset + index,
        question: null,
        message: now
          ? "고른 뒤에 지문이 고쳐졌습니다."
          : "더는 쓰지 않는 지문입니다.",
      });
      return [];
    }
    return [
      {
        id,
        version: now.version,
        unit: now.unit,
        // 문항의 이름이 아니면 0 — 얼릴 때 «이 지문에 없는 문항»이 된다
        picked: refs.map(({ itemId }) => bankItemNumber(itemId) ?? 0),
      },
    ];
  });
  if (issues.length)
    throw new ReadingError(
      409,
      "ITEM_CHANGED",
      "고른 뒤에 바뀐 지문이 있습니다. 문항을 다시 골라 주세요.",
      { issues },
    );
  return units;
}

/**
 * 받는 학생 → 그 학생을 고른 반(따로 고른 학생은 null). 낼 수 없는 반 · 학생이 있으면 403, 아무도 없으면 400.
 * `tx` 를 주면 그 트랜잭션에서 본 지금 권한 · 지금 명단이다.
 */
async function resolveTargets(
  access: ReadingTeacherAccess,
  input: { classIds: readonly string[]; studentIds: readonly string[] },
  tx?: ReadingSql,
): Promise<Map<string, string | null>> {
  const targets = new Map<string, string | null>();
  for (const classId of new Set(input.classIds)) {
    const students = await access.classStudentIds(classId, tx);
    if (!students)
      throw new ReadingError(403, "FORBIDDEN", "과제를 낼 수 없는 반입니다.");
    for (const studentId of students)
      if (!targets.has(studentId)) targets.set(studentId, classId);
  }
  const picked = [...new Set(input.studentIds)];
  if (picked.length) {
    const allowed = await access.students(picked, tx);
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
  return targets;
}

export function createReadingService(deps: ReadingServiceDeps) {
  const { db } = deps;

  /** 지금 제안을 쓰나 — 서버 변수가 갖춰졌고 화면의 스위치도 켜져 있을 때만 */
  const suggesting = async (sql: ReadingSql) =>
    Boolean(deps.suggestion?.settings()) && (await suggestionSwitchOn(sql));

  async function suggestionSwitch(
    access: ReadingTeacherAccess,
  ): Promise<EnglishReadingSuggestionSwitch> {
    const settings = deps.suggestion?.settings();
    return {
      on: await suggesting(db),
      monthlyUsd: settings ? settings.capNanoUsd / 1_000_000_000 : null,
      canChange: access.viewer.isSuperAdmin === true,
    };
  }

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
        name: null,
        classId: target.class_id,
        className: null,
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

  /**
   * 받는 학생의 이름 · 반 이름을 붙인다 — **지금** 이 교사의 범위에서 읽는다(과제에 얼려 두지 않는다 — 이름이 바뀌면 따라간다).
   * 범위에서 빠진 학생 · 반은 이름이 null 이고 기록은 그대로 보인다.
   */
  async function named(
    access: ReadingTeacherAccess,
    detail: ReadingTaskDetail,
  ): Promise<ReadingTaskDetail> {
    const [students, classes] = await Promise.all([
      access.students(detail.targets.map((target) => target.studentId)),
      access.classes(),
    ]);
    const studentName = new Map(students.map((row) => [row.id, row.name]));
    const className = new Map(classes.map((row) => [row.id, row.name]));
    return {
      ...detail,
      targets: detail.targets.map((target) => ({
        ...target,
        name: studentName.get(target.studentId) ?? null,
        className:
          target.classId === null
            ? null
            : (className.get(target.classId) ?? null),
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
    /** 푸는 중인 차수 — 가장 최근 차수가 아직 제출 전일 때 */
    const last = attempts.at(-1) ?? null;
    const open = last && !last.grade ? last : null;
    const suggestions = (await suggesting(tx))
      ? await recordSuggestions(tx, task.id, studentId)
      : null;
    return {
      ...(suggestions ? { suggestions } : {}),
      taskId: task.id,
      studentId,
      extraAttempts: target.extra_attempts,
      revokedAt: target.revoked_at,
      attempt: graded?.ordinal ?? null,
      revision: graded?.revision ?? null,
      attempts: attempts.map((attempt) => ({
        ordinal: attempt.ordinal,
        startedAt: attempt.started_at,
        submittedAt: attempt.submitted_at,
        score: attempt.grade?.score ?? null,
        correct: attempt.grade?.correct ?? null,
        pending: attempt.grade?.pending ?? null,
        total: attempt.grade?.total ?? null,
        leaves: attempt.state.leaves ?? [],
      })),
      questions: task.snapshot.sets.flatMap((set) =>
        set.questions.map((question) => {
          // 답은 판정이 가리키는 것 — 이 문항을 낸 **제출한** 차수 가운데 가장 최근의 답이다.
          // 푸는 중인 차수의 답(저장만 한 것)을 섞으면 교사가 제출하지 않은 답을 보고 앞 차수를 판정하게 된다.
          const asked = attempts
            .filter(
              (attempt) =>
                attempt.grade &&
                attempt.state.questionIds.includes(question.id),
            )
            .at(-1);
          const verdict = graded?.grade?.verdicts[question.id] ?? null;
          return {
            id: question.id,
            setId: set.id,
            number: question.number,
            shownAs: asked
              ? readingQuestionNumbers(
                  task.snapshot,
                  asked.state.questionIds,
                  task.rules,
                ).get(question.id)!
              : null,
            type: question.type,
            grading: question.grading,
            askedIn: asked?.ordinal ?? null,
            solvingIn:
              open && open.state.questionIds.includes(question.id)
                ? open.ordinal
                : null,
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

  return {
    // ── 주간 오답(학생 · 교사) ──────────────────────────────────────────
    ...createReadingWeeklyService(deps),

    // ── 교사 ────────────────────────────────────────────────────────────

    /**
     * 과제를 낸다. 같은 열쇠 · 같은 내용의 두 번째 요청은 처음 과제를 돌려준다(`created: false`).
     * 차례: 요청 꼴 → 세트(교사의 범위) · 은행 문항(지금 판) → 받는 학생(반은 걸 수 있는 반만) → 지점(하나여야 한다) → 얼리기 → 넣기.
     * 넣는 트랜잭션의 차례: 과제 → 반 · 학생 잠금(지점 대조) → 지금 권한 · 명단 → 대상.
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
      const units = await pickedUnits(access, input.items, sets.length);

      const targets = await resolveTargets(access, input);
      const classIds = [...new Set(input.classIds)];

      // 과제의 지점은 만든 사람이 아니라 받는 쪽이 정한다 — 지점 관리자의 범위와 에이와로 나가는 결과가 이 값을 따른다.
      // 서비스 관리자가 다른 지점의 반에 내도 그 반의 지점이 된다. 지점이 있는 학생과 없는 학생이 섞인 것도 섞인 것이다.
      const branches = new Set(
        await access.branches({ classIds, studentIds: [...targets.keys()] }),
      );
      if (branches.size > 1)
        throw readingInvalid(
          "한 과제는 한 지점의 반 · 학생에게만 낼 수 있습니다.",
        );
      const [branchId = null] = branches;

      const frozen = freezeReadingTask(
        sets as ReadingSourceSet[],
        input.rules,
        units,
      );
      if (!frozen.ok)
        throw new ReadingError(400, "SET_INVALID", frozen.message, {
          issues: frozen.issues,
        });

      const requestDigest = readingRequestDigest(input);
      const id = deps.newId();
      const result = await db.transaction(async (tx) => {
        // 같은 요청이 이미 들어가 있으면 아무것도 넣지 않는다 — 그때는 받는 쪽의 지점을 다시 따지지 않는다(낸 과제의 지점은 얼린 것이다)
        const created = await insertTask(tx, {
          id,
          ownerId: access.viewer.id,
          branchId,
          requestId: input.requestId,
          requestDigest,
          title: input.title,
          snapshot: frozen.snapshot,
          rules: input.rules,
          startDate: input.startDate,
          endDate: input.endDate,
          now: deps.now().toISOString(),
        });
        if (created) {
          const hold = async (of: {
            classIds: string[];
            studentIds: string[];
          }) => {
            if (!(await lockTargetBranch(tx, { branchId, ...of })))
              throw new ReadingError(
                409,
                "BRANCH_CHANGED",
                "반 · 학생의 소속이 바뀌었습니다. 다시 시도해 주세요.",
              );
          };
          // 위에서 읽은 권한 · 지점은 이미 낡았을 수 있다 — 줄을 잡은 뒤에 지금 권한 · 지금 명단을 다시 보고 그 값으로 넣는다.
          // 🔴 대상은 맨 끝에 넣는다 — 외래 열쇠 검사가 학생 줄을 먼저 잡으면 명단 이동(반 → 학생)과 서로 물고 기다린다
          await hold({ classIds, studentIds: [...targets.keys()] });
          const current = await resolveTargets(access, input, tx);
          const joined = [...current.keys()].filter((id) => !targets.has(id));
          if (joined.length) await hold({ classIds: [], studentIds: joined });
          await insertTargets(tx, id, current);
        }
        const task = await findTaskByRequest(
          tx,
          access.viewer.id,
          input.requestId,
        );
        if (!task) throw readingNotFound();
        // 앞 요청의 과제는 과제 번호로 묻는 것과 같은 범위에서만 돌려준다 — 그사이 지점을 옮긴 교사에게는 없는 것이다
        if (!created) await ownTask(tx, access, task.id);
        if (!created && task.request_digest !== requestDigest)
          throw new ReadingError(
            409,
            "IDEMPOTENCY_CONFLICT",
            "같은 요청으로 다른 내용의 과제가 이미 만들어졌습니다. 과제 목록을 다시 확인해 주세요.",
          );
        return { task: await readDetail(tx, task), created };
      });
      return { ...result, task: await named(access, result.task) };
    },

    /** 과제 한 벌 — 얼린 묶음 · 받는 학생(이름 · 반 이름) · 차수마다의 점수 */
    async task(
      access: ReadingTeacherAccess,
      taskId: string,
    ): Promise<ReadingTaskDetail> {
      return named(
        access,
        await readDetail(db, await ownTask(db, access, taskId)),
      );
    },

    /** 은행 지문 한 벌 — 고르기 창의 미리보기. 고른 문항만 드러낸 꼴은 화면이 같은 함수(`bankUnitView`)로 만든다 */
    async bankUnit(
      access: ReadingTeacherAccess,
      id: string,
    ): Promise<StoredReadingUnit> {
      const [unit] = await access.units([id]);
      if (!unit)
        throw new ReadingError(
          404,
          "NOT_FOUND",
          "은행 지문을 찾을 수 없습니다.",
        );
      return unit;
    },

    /** 과제를 걸 수 있는 반과 그 학생 — 과제 내기 창의 고르기 목록 */
    async classes(access: ReadingTeacherAccess): Promise<ReadingClassOption[]> {
      return access.classes();
    },

    /** 정답 · 해설을 연다 — 공개 시점이 «교사가 열 때»이고 취소하지 않은 과제만(아니면 409). 이미 열었으면 그대로 */
    async releaseAnswers(
      access: ReadingTeacherAccess,
      taskId: string,
    ): Promise<void> {
      await db.transaction(async (tx) => {
        const task = await ownTask(tx, access, taskId, true);
        if (task.cancelled_at) throw readingCancelled();
        if (task.rules.release !== "manual")
          throw new ReadingError(
            409,
            "NOT_MANUAL",
            "선생님이 정답을 여는 과제가 아닙니다.",
          );
        await updateTask(tx, task.id, {
          releasedAt: deps.now().toISOString(),
        });
      });
    },

    /** 과제를 취소한다 — 돌려주는 것은 과제의 지점(없으면 null)이다. 결과를 가져가는 에이와에 그 지점으로 알린다 */
    async cancelTask(
      access: ReadingTeacherAccess,
      taskId: string,
    ): Promise<{ branchId: string | null }> {
      return db.transaction(async (tx) => {
        const task = await ownTask(tx, access, taskId, true);
        await updateTask(tx, task.id, {
          cancelledAt: deps.now().toISOString(),
        });
        return { branchId: task.branch_id };
      });
    },

    /**
     * 한 학생에게 응시 횟수를 더 연다 — 교사가 보고 있던 횟수(`from`)가 지금 값일 때만. 취소한 과제 · 대상에서 뺀 학생이면 409,
     * 상한을 넘으면 400.
     * 대상 줄을 읽고 고치는 사이에 다른 교사가 끼어들지 못한다 — 교사의 쓰기는 모두 과제 줄을 먼저 잠근다.
     */
    async grantAttempts(
      access: ReadingTeacherAccess,
      taskId: string,
      studentId: string,
      raw: unknown,
    ): Promise<void> {
      const parsed = englishReadingGrantSchema.safeParse(raw);
      if (!parsed.success)
        throw readingInvalid(
          parsed.error.issues[0]?.path[0] === "count"
            ? "더 열 횟수는 1 ~ 5 입니다."
            : "요청이 올바르지 않습니다.",
        );
      const { from, count } = parsed.data;
      await db.transaction(async (tx) => {
        const task = await ownTask(tx, access, taskId, true);
        if (task.cancelled_at) throw readingCancelled();
        const target = (await taskTargets(tx, task.id)).find(
          (entry) => entry.student_id === studentId,
        );
        if (!target) throw readingNotFound();
        if (target.revoked_at) throw readingRevoked();
        if (target.extra_attempts !== from) throw readingConflict();
        // 깎아서 열지 않는다 — 화면은 청한 횟수를 그대로 «더 열었습니다»라고 알린다
        if (from + count > ENGLISH_READING_EXTRA_ATTEMPTS_MAX)
          throw readingInvalid(
            `한 학생에게 더 열 수 있는 횟수는 모두 ${ENGLISH_READING_EXTRA_ATTEMPTS_MAX}번까지입니다.`,
          );
        await updateTarget(tx, task.id, studentId, { extra: count });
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

    suggestionSwitch,

    /** AI 판정 제안을 켜고 끈다 — 최고관리자만. 켤 수 없는 서버에서는 켜기만 거절하고 끄기는 받는다 */
    async setSuggestionSwitch(
      access: ReadingTeacherAccess,
      raw: unknown,
    ): Promise<EnglishReadingSuggestionSwitch> {
      if (access.viewer.isSuperAdmin !== true)
        throw new ReadingError(
          403,
          "FORBIDDEN",
          "AI 판정 제안은 최고관리자만 켜고 끌 수 있습니다.",
        );
      const parsed = englishReadingSuggestionSwitchSchema.safeParse(raw);
      if (!parsed.success) throw readingInvalid("요청이 올바르지 않습니다.");
      const { on } = parsed.data;
      if (on && !deps.suggestion?.settings())
        throw new ReadingError(
          409,
          "SUGGESTION_UNAVAILABLE",
          "서버에 AI 설정이 없어 켤 수 없습니다.",
        );
      await setSuggestionSwitch(db, {
        on,
        by: access.viewer.id,
        now: deps.now(),
      });
      return suggestionSwitch(access);
    },

    /**
     * 한 학생의 판정 대기 답에 AI 제안을 받는다 — 켤 수 없는 서버이거나 범위 밖이면 404, 스위치가 꺼져 있으면 409, 제안 표가 없으면
     * 503. 점수는 바뀌지 않는다.
     * 취소한 과제 · 뺀 학생이면 409 — 아무 데도 안 쓰이는 점수라, 값을 쓰고 학생의 답을 내보낼 까닭이 없다.
     * 🔴 모델을 부르므로 길게는 280초가 걸린다 — 트랜잭션을 열지 않은 채 돈다. 그사이 교사가 판정을 저장할 수 있으므로 기록은 싣지
     *    않는다: 늦게 온 응답의 기록이 화면의 더 새로운 기록을 덮지 않게, 받은 쪽이 다시 읽는다.
     */
    async suggest(
      access: ReadingTeacherAccess,
      taskId: string,
      studentId: string,
    ): Promise<SuggestionRoundResult> {
      const settings = deps.suggestion?.settings();
      if (!deps.suggestion || !settings) throw readingNotFound();
      if (!(await suggesting(db)))
        throw new ReadingError(
          409,
          "SUGGESTION_OFF",
          "AI 판정 제안이 꺼져 있습니다.",
        );
      const task = await ownTask(db, access, taskId);
      if (task.cancelled_at) throw readingCancelled();
      const before = await readRecord(db, task, studentId);
      if (before.revokedAt) throw readingRevoked();
      return runSuggestionRound(
        { ...deps, settings, send: deps.suggestion.send },
        suggestionItems(
          before,
          task.snapshot,
          await taskAttempts(db, task.id, studentId),
        ),
      );
    },

    /**
     * 판정을 적는다 — 판정 대기를 가리거나 기계의 판정을 고친다. 교사가 본 것이 가장 최근 제출 차수의 지금 판일 때만 받고,
     * 문항마다 그 답이 사는 모든 제출 차수에 적는다(`judgeReadingAttempts` — 이어받은 차수가 있으면 답을 낸 차수까지).
     * 푸는 중인 다음 차수가 있어도 된다 — 그 차수는 제출할 때 이 판정을 잇는다.
     * AI 제안을 보고 가린 문항은 그 처분을 같은 트랜잭션에 적는다 — 제안이 꺼져 있으면 처분은 버리고 판정만 적는다.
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
        const submitted = (await taskAttempts(tx, taskId, studentId)).flatMap(
          (entry) => (entry.grade ? [{ ...entry, grade: entry.grade }] : []),
        );
        const last = submitted.at(-1);
        if (!last) throw readingNotFound();
        if (last.ordinal !== input.attempt || last.revision !== input.revision)
          throw readingConflict();
        const judged = judgeReadingAttempts(
          submitted.map((entry) => ({
            questionIds: entry.state.questionIds,
            grade: entry.grade,
          })),
          input.verdicts,
        );
        if ("unknown" in judged)
          throw readingInvalid("과제에 없는 문항입니다.", {
            question: judged.unknown,
          });
        // 🔴 채점을 적기 **전에** 처분한다 — 뒤면 그 답이 더는 판정 대기가 아니라 409 가 난다. 처분이 돌려주는 판정은
        //    `verdicts` 에서 온 것 그대로라(계약이 짝을 본다) 다시 합치지 않는다
        if (input.suggestions && (await suggesting(tx)))
          await decideSuggestions(tx, {
            taskId: task.id,
            studentId,
            decidedBy: access.viewer.id,
            decisions: Object.entries(input.suggestions).map(
              ([questionId, seen]) => ({
                ...seen,
                questionId,
                verdict: input.verdicts[questionId]!,
              }),
            ),
            now: deps.now(),
          });
        for (const [index, grade] of judged.grades.entries()) {
          if (!grade) continue;
          const { id, revision, state } = submitted[index]!;
          if (
            !(await updateAttempt(tx, {
              id,
              revision,
              state,
              grade,
              now: deps.now().toISOString(),
            }))
          )
            throw readingConflict();
        }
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
      return rows.map((row) =>
        readingFlowSummary(
          row,
          {
            total: Number(row.total),
            attempts: Number(row.attempts),
            open: row.open,
            lastScore: row.last_score === null ? null : Number(row.last_score),
            bestScore: row.best_score === null ? null : Number(row.best_score),
            submittedOn: row.submitted_on,
          },
          today,
        ),
      );
    },

    /** «내 학습» — 유형마다 처음에 맞힌 비율. 정답이 열린 과제에서만 센다 */
    async studentAnalysis(
      session: ReadingStudentSession,
    ): Promise<EnglishReadingAnalysis> {
      return buildReadingAnalysis(
        await studentAnalysisTasks(db, session.studentId),
        kstDateOf(deps.now()),
      );
    },

    async studentView(
      session: ReadingStudentSession,
      taskId: string,
    ): Promise<EnglishReadingStudentView> {
      const now = deps.now();
      const { task, attempts } = await studentTask(
        db,
        session,
        taskId,
        kstDateOf(now),
      );
      return readingFlowView(task, attempts, now);
    },

    /** 새 차수를 연다 — 그 번호의 차수를 푸는 중이면 그것을 돌려준다(두 번 눌러도 하나) */
    async start(
      session: ReadingStudentSession,
      taskId: string,
      raw: unknown,
    ): Promise<EnglishReadingStudentView> {
      const parsed = englishReadingStudentStartSchema.safeParse(raw);
      if (!parsed.success) throw readingInvalid("요청이 올바르지 않습니다.");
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
        const next = readingFlowStart(
          task,
          attempts,
          parsed.data,
          now,
          deps.random ?? Math.random,
        );
        if (next.open) return readingFlowView(task, attempts, now);
        await insertAttempt(tx, {
          id: deps.newId(),
          taskId,
          studentId: session.studentId,
          ordinal: next.ordinal,
          state: next.state,
          now: now.toISOString(),
        });
        return readingFlowView(
          task,
          await taskAttempts(tx, taskId, session.studentId),
          now,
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
        const { attempt, state } = readingFlowSave(task, attempts, input, now);
        if (
          !(await updateAttempt(tx, {
            id: attempt.id,
            revision: attempt.revision,
            state,
            now: now.toISOString(),
          }))
        )
          throw readingConflict();
        return readingFlowView(
          task,
          await taskAttempts(tx, taskId, session.studentId),
          now,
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
        const { attempt, state, grade } = readingFlowSubmit(
          task,
          attempts,
          input,
          now,
        );
        if (
          !(await updateAttempt(tx, {
            id: attempt.id,
            revision: attempt.revision,
            state,
            grade,
            now: now.toISOString(),
          }))
        )
          throw readingConflict();
        return readingFlowView(
          task,
          await taskAttempts(tx, taskId, session.studentId),
          now,
        );
      });
    },

    /** 푸는 도중에 화면을 나가고 돌아온 신호 — 적을 것이 없으면(늦게 온 신호) 말없이 버린다 */
    async presence(
      session: ReadingStudentSession,
      taskId: string,
      raw: unknown,
    ): Promise<void> {
      const parsed = englishReadingStudentPresenceSchema.safeParse(raw);
      if (!parsed.success) throw readingInvalid("요청이 올바르지 않습니다.");
      const now = deps.now();
      await db.transaction(async (tx) => {
        const { attempts } = await studentTask(
          tx,
          session,
          taskId,
          kstDateOf(now),
          true,
        );
        const next = readingFlowPresence(attempts, parsed.data, now);
        if (next)
          await updateAttemptLeaves(tx, {
            id: next.attempt.id,
            leaves: next.state.leaves!,
          });
      });
    },

    /** 제출한 차수의 해설을 열어 봤다 — 재응시 조건. 보던 차수가 가장 최근 차수가 아니거나 정답을 아직 열지 않은 과제면 409 */
    async review(
      session: ReadingStudentSession,
      taskId: string,
      raw: unknown,
    ): Promise<EnglishReadingStudentView> {
      const parsed = englishReadingStudentReviewSchema.safeParse(raw);
      if (!parsed.success) throw readingInvalid("요청이 올바르지 않습니다.");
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
        const { attempt, state } = readingFlowReview(
          task,
          attempts,
          parsed.data,
          now,
        );
        if (!state) return readingFlowView(task, attempts, now);
        if (
          !(await updateAttempt(tx, {
            id: attempt.id,
            revision: attempt.revision,
            state,
            now: now.toISOString(),
          }))
        )
          throw readingConflict();
        return readingFlowView(
          task,
          await taskAttempts(tx, taskId, session.studentId),
          now,
        );
      });
    },
  };
}

export type ReadingService = ReturnType<typeof createReadingService>;
