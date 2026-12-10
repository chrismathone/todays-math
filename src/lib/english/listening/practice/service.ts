/**
 * 듣기평가 연습 서비스(D-166) — 학생의 한 문항 · 실전 · 오늘 숙제, 교사의 숙제 · 검사표 · 회차 리포트.
 *
 * 차례는 순수 함수(`flow` · `exam` · `homework` · `report`)가 정하고, 이 파일은 읽고 · 맞대고 · 저장한다.
 * 기대는 자리 셋은 주입이다 — 표(`PracticeDatabase` · 초안 SQL) · 권한(`PracticeAccess` · 운영은 Prisma 헬퍼) ·
 * 세트(`PracticeCatalog` · listen-core). 그래서 시험은 PGlite + 가짜 권한 + 메모리 세트로 끝까지 돈다.
 *
 * 🔴 학생은 세션의 studentId 만 쓴다(요청의 학생 id 를 믿지 않는다). 남의 판은 404.
 * 🔴 교사의 숙제는 `withinOwnerScope` · 목록은 `ownedRowsWhere` 와 같은 조건. 학생은 학생 접근으로 거른다.
 * 🔴 숙제의 판은 그날(학원 날짜)의 계획에 있는 문항만 연다 — 오늘 몫, 또는 기한(그날) 뒤 7일 안의 늦은 몫
 *    (원장님 2026-12-11). 8일째부터는 시작도 사건도 409 `LATE_CLOSED`.
 * 🔴 연습 판으로 정답을 미리 얻는 길을 닫는다(검토 1-1) — 판 시작 · 읽기 · 사건 모두에서 본다.
 *    ① 열린 실전이 있으면 그 회차 문항의 판은 409 `EXAM_OPEN`(숙제 판도).
 *    ② 아직 받는 숙제 몫(오늘 · 늦은 7일)에 든 문항은 그 숙제 문항을 끝내기 전까지 혼자 연습 판이 409
 *       `HOMEWORK_FIRST`(임시 기본 — 원장님 2026-12-11 «그대로», 숙제를 끝내면 열린다).
 * 🔴 받아쓰기 형은 판을 열 때 정해진다 — 숙제는 교사의 형, 혼자 연습은 학생이 회차를 시작할 때 고른 형(없으면 400).
 */
import { kstDateOf } from "@/lib/kstDate";
import { withinOwnerScope, type ScopeViewer } from "@/lib/ownerScope";
import type {
  ListeningPracticeHomeworkSettings,
  PracticeRunEvent,
} from "@/contracts/listeningPracticeHttp.contract";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import type { StudentSession } from "@/contracts/studentAccount.contract";
import type { PracticeCatalog } from "./catalog";
import { summarizeSet } from "./catalog";
import { itemNames, scoreDictation, type DictationResult } from "./dictation";
import {
  advanceExam,
  gradeExam,
  settleExam,
  startExam,
  type ExamEvent,
  type ExamState,
} from "./exam";
import {
  advanceItem,
  startItem,
  type ItemFlowEvent,
  type ItemFlowPolicy,
  type ItemFlowRejection,
} from "./flow";
import {
  addDays,
  daysBetween,
  HOMEWORK_LATE_DAYS,
  homeworkSequence,
  monthRange,
  planForDate,
  type PlannedItem,
} from "./homework";
import {
  checkSheet,
  roundReport,
  studentReport,
  type HomeworkItemRecord,
} from "./report";
import {
  cancelHomework,
  findExam,
  findHomework,
  findHomeworkByRequest,
  findRun,
  findRunByKey,
  homeworkRunRecords,
  homeworkTargets,
  insertExam,
  insertHomework,
  insertRun,
  isHomeworkTarget,
  listHomeworks,
  openExam,
  practiceConflict,
  PracticeError,
  practiceInvalid,
  practiceNotFound,
  studentFinishedExams,
  studentHomeworkRuns,
  studentHomeworks,
  studentSetExams,
  studentSetRunRecords,
  updateExam,
  updateRun,
  type ExamRow,
  type HomeworkRow,
  type PracticeDatabase,
  type PracticeSql,
  type RunRecordRow,
  type RunRow,
} from "./store";
import { projectExam, projectRun } from "./view";

export interface PracticeTeacherAccess {
  viewer: ScopeViewer;
  /** 숙제를 걸 수 있는 반이면 그 반의 지금 학생 id, 아니면 null */
  classStudentIds(classId: string): Promise<string[] | null>;
  /** 이 교사가 볼 수 있는(write 면 숙제를 걸 수 있는) 학생만, 이름과 함께 */
  students(
    ids: readonly string[],
    write: boolean,
  ): Promise<{ id: string; name: string }[]>;
}
export interface PracticeStudentAccess {
  studentId: string;
  /** 학생 반의 주인 · 지점(기록 행에 남긴다) */
  ownerId: string;
  branchId: string | null;
}
/** 학생 세션 그대로 — 서비스는 그 안의 studentId 만 믿는다 */
export type PracticeStudentSession = StudentSession;
export interface PracticeAccess {
  teacher(userId: string): Promise<PracticeTeacherAccess>;
  student(session: PracticeStudentSession): Promise<PracticeStudentAccess>;
}

/**
 * 혼자 연습 — 받아쓰기는 모든 문항 · 합격선 70 · 미달이어도 다시 없이 끝(기록에 «미달»). 형은 학생이 회차를 시작할 때
 * 고른 것(`startRun` 의 `dictationForm`)으로 갈아 끼운다(원장님 2026-12-11).
 */
export const SELF_PRACTICE_POLICY: Omit<ItemFlowPolicy, "dictationForm"> = {
  dictationScope: "all",
  passMark: 70,
  retryBelowPass: false,
};
const LATE_CLOSED = () =>
  new PracticeError(
    409,
    "LATE_CLOSED",
    `기한이 지난 숙제입니다. 숙제는 그날부터 ${HOMEWORK_LATE_DAYS}일 뒤까지 받습니다.`,
  );
/** 학원 날짜의 00:00(UTC 시각) */
const kstMidnight = (date: string) =>
  new Date(Date.parse(`${date}T00:00:00+09:00`)).toISOString();
/** 판이 끝난 학원 날짜가 숙제 날(기한)보다 뒤 */
const finishedLate = (r: Pick<RunRecordRow, "finished_at" | "homework_date">) =>
  r.finished_at !== null &&
  r.homework_date !== null &&
  kstDateOf(new Date(r.finished_at)) > r.homework_date;

const policyOf = (s: ListeningPracticeHomeworkSettings): ItemFlowPolicy => ({
  dictationScope: s.dictationScope,
  dictationForm: s.dictationForm,
  passMark: s.passMark,
  retryBelowPass: s.retryBelowPass,
});

const FLOW_STATUS: Record<ItemFlowRejection, number> = {
  OUT_OF_ORDER: 409,
  NOT_ALL_HEARD: 409,
  TRANSLATION_LOCKED: 409,
  TOO_EARLY: 409,
  INVALID: 400,
};

const toHomeworkRecord = (r: RunRecordRow): HomeworkItemRecord => ({
  studentId: r.student_id,
  date: r.homework_date!,
  itemId: r.item_id,
  record: r.record,
  late: finishedLate(r),
});

export function createPracticeService(deps: {
  db: PracticeDatabase;
  access: PracticeAccess;
  catalog: PracticeCatalog;
  now?: () => Date;
  newId?: () => string;
}) {
  const { db, access, catalog } = deps;
  const now = () => (deps.now ?? (() => new Date()))();
  const newId = deps.newId ?? (() => crypto.randomUUID());

  async function setItem(setId: string, itemId: string) {
    const set = await catalog.get(setId);
    const item = set?.items.find((i) => i.itemId === itemId);
    if (!set || !item) throw practiceNotFound();
    return { set, item };
  }
  async function ownRun(tx: PracticeSql, studentId: string, runId: string) {
    const run = await findRun(tx, runId);
    if (!run || run.student_id !== studentId) throw practiceNotFound();
    return run;
  }
  async function scopedHomework(
    tx: PracticeSql,
    viewer: ScopeViewer,
    id: string,
    lock = false,
  ): Promise<HomeworkRow> {
    const row = await findHomework(tx, id, lock);
    if (!row || !withinOwnerScope(viewer, row.owner_id, row.branch_id))
      throw practiceNotFound();
    return row;
  }
  async function catalogIndex() {
    const summaries = await catalog.summaries();
    const items = new Map<
      string,
      { number: number; type: string; setId: string }
    >();
    const sets = new Map(summaries.map((s) => [s.setId, s]));
    for (const s of summaries)
      for (const i of s.items)
        items.set(i.itemId, { number: i.number, type: i.type, setId: s.setId });
    return { summaries, items, sets };
  }
  const describe = (
    planned: PlannedItem[],
    index: Awaited<ReturnType<typeof catalogIndex>>,
  ) =>
    planned.map((p) => {
      const set = index.sets.get(p.setId);
      const item = index.items.get(p.itemId);
      return {
        setId: p.setId,
        itemId: p.itemId,
        grade: set?.grade ?? null,
        year: set?.year ?? null,
        round: set?.round ?? null,
        kind: set?.kind ?? null,
        number: item?.number ?? null,
        type: item?.type ?? null,
      };
    });

  /**
   * 연습 판의 잠금 둘(검토 1-1). 실전은 시각으로 닫아 본다(저장은 실전 쪽 요청이 한다) — 이미 끝났어야 할 실전은
   * 잠그지 않는다. 숙제 판(`homeworkRun`)은 ①만 본다.
   */
  async function assertPracticeOpen(
    tx: PracticeSql,
    studentId: string,
    itemId: string,
    homeworkRun: boolean,
    at: Date,
  ) {
    const exam = await openExam(tx, studentId);
    if (exam) {
      const settled = settleExam(exam.state, at.toISOString());
      if (!settled.finishedAt && settled.items.some((i) => i.itemId === itemId))
        throw new PracticeError(
          409,
          "EXAM_OPEN",
          "실전 중인 회차의 문항은 실전이 끝난 뒤에 연습할 수 있습니다.",
        );
    }
    if (homeworkRun) return;
    const today = kstDateOf(at);
    const from = addDays(today, -HOMEWORK_LATE_DAYS);
    for (const hw of await studentHomeworks(tx, studentId, from, today))
      for (let date = from; date <= today; date = addDays(date, 1)) {
        if (
          !planForDate(hw.settings, hw.sequence, date).some(
            (p) => p.itemId === itemId,
          )
        )
          continue;
        const run = await findRunByKey(tx, {
          studentId,
          itemId,
          homeworkId: hw.id,
          homeworkDate: date,
        });
        if (run?.state.phase !== "done")
          throw new PracticeError(
            409,
            "HOMEWORK_FIRST",
            "아직 받는 숙제에 든 문항입니다. 숙제에서 먼저 풀어 주세요.",
          );
      }
  }

  // ── 실전: 지난 문항을 시각으로 닫고, 끝났으면 채점까지 적는다 ──
  async function persistExam(
    tx: PracticeSql,
    row: ExamRow,
    state: ExamState,
  ): Promise<ExamRow> {
    if (state === row.state) return row;
    const grade = state.finishedAt ? gradeExam(state) : null;
    const saved = await updateExam(tx, row.id, row.revision, state, grade);
    if (!saved) throw practiceConflict();
    return saved;
  }
  async function examSet(setId: string): Promise<ListeningPracticeSet> {
    const set = await catalog.get(setId);
    if (!set) throw practiceNotFound();
    return set;
  }

  return {
    // ═══ 학생 ═══
    async sets(session: PracticeStudentSession) {
      await access.student(session);
      return (await catalog.summaries()).map((s) => ({
        setId: s.setId,
        grade: s.grade,
        year: s.year,
        round: s.round,
        kind: s.kind,
        items: s.items.length,
      }));
    },

    /**
     * 오늘 몫과 늦은 몫(기한 뒤 7일 안 · 아직 다 안 한 날) — 숙제마다.
     * 늦은 몫은 날마다 그날의 문항 전부와 상태를 준다(다 한 날은 빠진다).
     */
    async today(session: PracticeStudentSession) {
      const me = await access.student(session);
      const date = kstDateOf(now());
      const from = addDays(date, -HOMEWORK_LATE_DAYS);
      const homeworks = await studentHomeworks(db, me.studentId, from, date);
      if (!homeworks.length) return { date, homeworks: [] };
      const index = await catalogIndex();
      const out = [];
      for (const hw of homeworks) {
        const runs = await studentHomeworkRuns(
          db,
          hw.id,
          me.studentId,
          from,
          date,
        );
        const byKey = new Map(
          runs.map((r) => [`${r.homework_date}|${r.item_id}`, r]),
        );
        const itemsOf = (day: string) =>
          describe(planForDate(hw.settings, hw.sequence, day), index).map(
            (item) => {
              const run = byKey.get(`${day}|${item.itemId}`);
              return {
                ...item,
                runId: run?.id ?? null,
                status: !run
                  ? ("todo" as const)
                  : run.phase === "done"
                    ? ("done" as const)
                    : ("doing" as const),
              };
            },
          );
        const items = itemsOf(date);
        const late = [];
        for (let day = from; day < date; day = addDays(day, 1)) {
          const dayItems = itemsOf(day);
          if (dayItems.some((i) => i.status !== "done"))
            late.push({ date: day, items: dayItems });
        }
        if (!items.length && !late.length) continue;
        out.push({
          homeworkId: hw.id,
          policy: policyOf(hw.settings),
          items,
          late,
        });
      }
      return { date, homeworks: out };
    },

    async startRun(
      session: PracticeStudentSession,
      input: {
        setId: string;
        itemId: string;
        homeworkId?: string;
        homeworkDate?: string;
        dictationForm?: "basic" | "advanced";
        /** «틀린 문항 연습하기» — 실전의 틀림을 이어받는다 */
        fromExamId?: string;
      },
    ) {
      const me = await access.student(session);
      if (!input.homeworkId && !input.dictationForm)
        throw practiceInvalid("혼자 연습은 받아쓰기 형을 골라 주세요.");
      if (input.homeworkId && input.fromExamId)
        throw practiceInvalid("실전에서 잇는 판은 혼자 연습입니다.");
      const { item } = await setItem(input.setId, input.itemId);
      const clock = now();
      const today = kstDateOf(clock);
      const at = clock.toISOString();
      const row = await db.transaction(async (tx): Promise<RunRow> => {
        let policy: ItemFlowPolicy = {
          ...SELF_PRACTICE_POLICY,
          dictationForm: input.dictationForm ?? "basic",
        };
        const homeworkId = input.homeworkId ?? null;
        const homeworkDate = homeworkId ? (input.homeworkDate ?? today) : null;
        await assertPracticeOpen(
          tx,
          me.studentId,
          input.itemId,
          homeworkId !== null,
          clock,
        );
        if (homeworkId) {
          const hw = await findHomework(tx, homeworkId);
          if (
            !hw ||
            hw.cancelled_at ||
            !(await isHomeworkTarget(tx, homeworkId, me.studentId))
          )
            throw practiceNotFound();
          const late = daysBetween(homeworkDate!, today);
          if (late > HOMEWORK_LATE_DAYS) throw LATE_CLOSED();
          const plan =
            late < 0
              ? []
              : planForDate(hw.settings, hw.sequence, homeworkDate!);
          if (
            !plan.some(
              (p) => p.setId === input.setId && p.itemId === input.itemId,
            )
          )
            throw new PracticeError(
              409,
              "NOT_TODAY",
              "그날 숙제에 없는 문항입니다.",
            );
          policy = policyOf(hw.settings);
        }
        let carried: { examId: string } | undefined;
        if (input.fromExamId) {
          const exam = await findExam(tx, input.fromExamId);
          if (!exam || exam.student_id !== me.studentId)
            throw practiceNotFound();
          const graded = exam.grade?.items.find(
            (i) => i.itemId === input.itemId,
          );
          if (exam.set_id !== input.setId || !exam.grade || !graded)
            throw practiceNotFound();
          if (graded.correct)
            throw new PracticeError(
              409,
              "NOT_WRONG",
              "실전에서 맞힌 문항입니다.",
            );
          carried = { examId: exam.id };
        }
        const key = {
          studentId: me.studentId,
          itemId: input.itemId,
          homeworkId,
          homeworkDate,
        };
        const existing = await findRunByKey(tx, key);
        if (existing) return existing;
        const inserted = await insertRun(tx, {
          id: newId(),
          studentId: me.studentId,
          ownerId: me.ownerId,
          branchId: me.branchId,
          homeworkId,
          homeworkDate,
          setId: input.setId,
          itemId: input.itemId,
          state: startItem(
            {
              sentenceCount: item.sentences.length,
              choiceCount: item.choices.length,
              answer: item.answer,
              audioMs: item.audio.endMs - item.audio.startMs,
              sentenceMs: item.sentences.map((x) => x.endMs - x.startMs),
            },
            policy,
            at,
            carried,
          ),
        });
        const row = inserted ?? (await findRunByKey(tx, key));
        if (!row) throw practiceConflict();
        return row;
      });
      return projectRun(row, item);
    },

    async getRun(session: PracticeStudentSession, runId: string) {
      const me = await access.student(session);
      const run = await ownRun(db, me.studentId, runId);
      // 끝난 판의 결과에는 정답이 있다 — 잠긴 동안은 읽기도 닫는다
      await assertPracticeOpen(
        db,
        me.studentId,
        run.item_id,
        run.homework_id !== null,
        now(),
      );
      const { item } = await setItem(run.set_id, run.item_id);
      return projectRun(run, item);
    },

    async runCommand(
      session: PracticeStudentSession,
      runId: string,
      command: { revision: number; event: PracticeRunEvent },
    ) {
      const me = await access.student(session);
      const first = await ownRun(db, me.studentId, runId);
      const { item } = await setItem(first.set_id, first.item_id);
      const clock = now();
      const at = clock.toISOString();
      const row = await db.transaction(async (tx) => {
        const run = await ownRun(tx, me.studentId, runId);
        await assertPracticeOpen(
          tx,
          me.studentId,
          run.item_id,
          run.homework_id !== null,
          clock,
        );
        if (
          run.homework_date &&
          daysBetween(run.homework_date, kstDateOf(clock)) > HOMEWORK_LATE_DAYS
        )
          throw LATE_CLOSED();
        if (run.revision !== command.revision) throw practiceConflict();
        const event = command.event;
        let flowEvent: ItemFlowEvent;
        let dictation: DictationResult | null = run.dictation_result;
        if (event.type === "dictation") {
          if (run.state.phase !== "dictation")
            throw new PracticeError(
              409,
              "OUT_OF_ORDER",
              "지금 단계에서 할 수 없는 요청입니다.",
            );
          dictation = scoreDictation(
            item.sentences.map((s) => s.en),
            event.form,
            itemNames(item.sentences),
            event.sentences,
            run.state.policy.passMark,
          );
          flowEvent = {
            type: "dictated",
            form: event.form,
            score: dictation.score,
          };
        } else flowEvent = event;
        const result = advanceItem(run.state, flowEvent, at);
        if (!result.ok)
          throw new PracticeError(
            FLOW_STATUS[result.code],
            result.code,
            result.message,
          );
        const saved = await updateRun(
          tx,
          run.id,
          run.revision,
          result.state,
          dictation,
        );
        if (!saved) throw practiceConflict();
        return saved;
      });
      return projectRun(row, item);
    },

    async startExam(session: PracticeStudentSession, setId: string) {
      const me = await access.student(session);
      const set = await examSet(setId);
      const at = now();
      const row = await db.transaction(async (tx) => {
        const open = await openExam(tx, me.studentId);
        if (open) {
          const settled = await persistExam(
            tx,
            open,
            settleExam(open.state, at.toISOString()),
          );
          // 🔴 시작한 실전은 취소가 없다 — 끝나지 않은 판이 있으면 그 판을 돌려준다
          if (!settled.finished_at) return settled;
        }
        const inserted = await insertExam(tx, {
          id: newId(),
          studentId: me.studentId,
          ownerId: me.ownerId,
          branchId: me.branchId,
          setId,
          state: startExam(
            set.items.map((i) => ({
              itemId: i.itemId,
              type: i.type,
              answer: i.answer,
              choiceCount: i.choices.length,
              durationMs: i.audio.endMs - i.audio.startMs,
            })),
            at.toISOString(),
          ),
        });
        if (inserted) return inserted;
        // 같은 학생의 시작 둘이 함께 오면 둘째는 열린 판 유일 색인에 걸린다 — 먼저 선 판을 돌려준다(검토 §2-6 ②)
        const raced = await openExam(tx, me.studentId);
        if (!raced) throw practiceConflict();
        return persistExam(
          tx,
          raced,
          settleExam(raced.state, at.toISOString()),
        );
      });
      return projectExam(
        row,
        row.set_id === setId ? set : await examSet(row.set_id),
      );
    },

    async getExam(session: PracticeStudentSession, examId: string) {
      const me = await access.student(session);
      const row = await db.transaction(async (tx) => {
        const exam = await findExam(tx, examId);
        if (!exam || exam.student_id !== me.studentId) throw practiceNotFound();
        return persistExam(
          tx,
          exam,
          settleExam(exam.state, now().toISOString()),
        );
      });
      return projectExam(row, await examSet(row.set_id));
    },

    async examCommand(
      session: PracticeStudentSession,
      examId: string,
      command: { revision: number; event: ExamEvent },
    ) {
      const me = await access.student(session);
      const at = now().toISOString();
      const outcome = await db.transaction(async (tx) => {
        const exam = await findExam(tx, examId);
        if (!exam || exam.student_id !== me.studentId) throw practiceNotFound();
        if (exam.revision !== command.revision) throw practiceConflict();
        const settled = settleExam(exam.state, at);
        const result = advanceExam(settled, command.event, at);
        // 거절이어도 시각으로 닫힌 문항은 적는다(그래서 거절을 트랜잭션 밖에서 던진다)
        const row = await persistExam(
          tx,
          exam,
          result.ok
            ? result.state
            : settled === exam.state
              ? exam.state
              : settled,
        );
        return { row, rejection: result.ok ? null : result };
      });
      const view = projectExam(outcome.row, await examSet(outcome.row.set_id));
      if (outcome.rejection) {
        const { code, message } = outcome.rejection;
        // 서버가 시각으로 넘겼거나 끝냈으면 화면이 새 상태로 갈아 끼우게 같이 준다
        const moved = code === "MOVED_ON" || code === "FINISHED";
        throw new PracticeError(
          code === "INVALID" ? 400 : 409,
          code,
          message,
          moved ? { exam: view } : undefined,
        );
      }
      return view;
    },

    // ═══ 교사 ═══
    async createHomework(
      userId: string,
      input: {
        /** 멱등 열쇠 — 같은 교사가 같은 열쇠로 다시 보내면 처음 것을 돌려준다 */
        requestId: string;
        classIds: string[];
        studentIds: string[];
        settings: ListeningPracticeHomeworkSettings;
      },
    ) {
      const teacher = await access.teacher(userId);
      const targets = new Map<string, string | null>();
      for (const classId of new Set(input.classIds)) {
        const ids = await teacher.classStudentIds(classId);
        if (ids === null)
          throw new PracticeError(404, "NOT_FOUND", "반을 찾을 수 없습니다.");
        for (const id of ids) if (!targets.has(id)) targets.set(id, classId);
      }
      const wanted = [...new Set(input.studentIds)];
      if (wanted.length) {
        const allowed = await teacher.students(wanted, true);
        if (allowed.length !== wanted.length)
          throw new PracticeError(404, "NOT_FOUND", "학생을 찾을 수 없습니다.");
        for (const s of allowed)
          if (!targets.has(s.id)) targets.set(s.id, null);
      }
      if (!targets.size) throw practiceInvalid("숙제를 받을 학생이 없습니다.");
      const sequence = homeworkSequence(
        input.settings,
        await catalog.summaries(),
      );
      if (!sequence.length)
        throw practiceInvalid("고른 조건에 맞는 문항이 없습니다.");
      const id = newId();
      const at = now().toISOString();
      return db.transaction(async (tx) => {
        const created = await insertHomework(tx, {
          id,
          ownerId: teacher.viewer.id,
          branchId: teacher.viewer.branchId ?? null,
          requestId: input.requestId,
          settings: input.settings,
          sequence,
          now: at,
          targets: [...targets].map(([studentId, classId]) => ({
            studentId,
            classId,
          })),
        });
        if (created)
          return {
            homeworkId: id,
            revision: 1,
            students: targets.size,
            sequenceLength: sequence.length,
          };
        const first = await findHomeworkByRequest(
          tx,
          teacher.viewer.id,
          input.requestId,
        );
        if (!first) throw practiceConflict();
        return {
          homeworkId: first.id,
          revision: first.revision,
          students: first.students,
          sequenceLength: first.sequence.length,
        };
      });
    },

    async listHomeworks(userId: string) {
      const teacher = await access.teacher(userId);
      return (await listHomeworks(db, teacher.viewer)).map((h) => ({
        homeworkId: h.id,
        revision: h.revision,
        settings: h.settings,
        sequenceLength: h.sequence.length,
        createdAt: h.created_at,
        cancelledAt: h.cancelled_at,
      }));
    },

    async getHomework(userId: string, id: string) {
      const teacher = await access.teacher(userId);
      const hw = await scopedHomework(db, teacher.viewer, id);
      const targets = await homeworkTargets(db, id);
      const visible = await teacher.students(
        targets.map((t) => t.student_id),
        false,
      );
      const names = new Map(visible.map((s) => [s.id, s.name]));
      return {
        homeworkId: hw.id,
        revision: hw.revision,
        settings: hw.settings,
        sequenceLength: hw.sequence.length,
        createdAt: hw.created_at,
        cancelledAt: hw.cancelled_at,
        students: targets
          .filter((t) => names.has(t.student_id))
          .map((t) => ({
            studentId: t.student_id,
            name: names.get(t.student_id)!,
            classId: t.class_id,
          })),
      };
    },

    async cancelHomework(userId: string, id: string, revision: number) {
      const teacher = await access.teacher(userId);
      await db.transaction(async (tx) => {
        await scopedHomework(tx, teacher.viewer, id, true);
        if (!(await cancelHomework(tx, id, revision, now().toISOString())))
          throw practiceConflict();
      });
      return { homeworkId: id, revision: revision + 1 };
    },

    async homeworkPlan(userId: string, id: string, date: string) {
      const teacher = await access.teacher(userId);
      const hw = await scopedHomework(db, teacher.viewer, id);
      return {
        homeworkId: id,
        date,
        items: describe(
          planForDate(hw.settings, hw.sequence, date),
          await catalogIndex(),
        ),
      };
    },

    /** 검사표 — 기본 기간은 이번 달(학원 날짜 · 원장님 2026-12-11) */
    async homeworkCheck(userId: string, id: string, month?: string) {
      const teacher = await access.teacher(userId);
      const hw = await scopedHomework(db, teacher.viewer, id);
      const targets = await homeworkTargets(db, id);
      const visible = await teacher.students(
        targets.map((t) => t.student_id),
        false,
      );
      const today = kstDateOf(now());
      const shown = month ?? today.slice(0, 7);
      const { from, to } = monthRange(shown);
      const records = await homeworkRunRecords(db, id, from, to);
      const sheet = checkSheet({
        settings: hw.settings,
        sequence: hw.sequence,
        studentIds: visible.map((s) => s.id),
        records: records.map(toHomeworkRecord),
        month: shown,
        today,
        cancelledDate: hw.cancelled_at
          ? kstDateOf(new Date(hw.cancelled_at))
          : null,
      });
      const names = new Map(visible.map((s) => [s.id, s.name]));
      return {
        homeworkId: id,
        dictationScope: hw.settings.dictationScope,
        passMark: hw.settings.passMark,
        ...sheet,
        rows: sheet.rows.map((r) => ({ ...r, name: names.get(r.studentId)! })),
      };
    },

    /**
     * 학생 리포트(A4 — 교사 Wire D 의 한 장) 자료. 화면과 인쇄가 이 응답 하나를 쓴다(인쇄 지면은 Hi-fi 뒤).
     * 숙제 칸은 검사표와 같은 셈(`report.ts` summarizeDays) · 숙제는 이 교사의 범위(`withinOwnerScope`) 안의 것만 ·
     * 실전은 기간 안에 끝난 것. 혼자 연습은 넣지 않는다(회차 리포트 `studentRoundReport` 에 있다).
     */
    async studentReport(
      userId: string,
      studentId: string,
      query: { from?: string; to?: string; homeworkId?: string },
    ) {
      const teacher = await access.teacher(userId);
      const [student] = await teacher.students([studentId], false);
      if (!student) throw practiceNotFound();
      const today = kstDateOf(now());
      const month = monthRange(today.slice(0, 7));
      const from = query.from ?? month.from;
      const to = query.to ?? month.to;
      if (from > to || daysBetween(from, to) > 366)
        throw practiceInvalid("기간을 확인해 주세요.");
      let homeworks = (
        await studentHomeworks(db, studentId, from, to, true)
      ).filter((h) =>
        withinOwnerScope(teacher.viewer, h.owner_id, h.branch_id),
      );
      if (query.homeworkId) {
        homeworks = homeworks.filter((h) => h.id === query.homeworkId);
        if (!homeworks.length) throw practiceNotFound();
      }
      const index = await catalogIndex();
      const report = studentReport({
        studentId,
        from,
        to,
        today,
        items: index.items,
        homeworks: await Promise.all(
          homeworks.map(async (hw) => ({
            homeworkId: hw.id,
            settings: hw.settings,
            sequence: hw.sequence,
            cancelledDate: hw.cancelled_at
              ? kstDateOf(new Date(hw.cancelled_at))
              : null,
            records: (await homeworkRunRecords(db, hw.id, from, to))
              .filter((r) => r.student_id === studentId)
              .map(toHomeworkRecord),
          })),
        ),
      });
      const label = (setId: string) => {
        const set = index.sets.get(setId);
        return {
          setId,
          grade: set?.grade ?? null,
          year: set?.year ?? null,
          round: set?.round ?? null,
          kind: set?.kind ?? null,
        };
      };
      const sets = new Map<string, ListeningPracticeSet | null>();
      const sentenceOf = async (itemId: string, sentence: number) => {
        const setId = index.items.get(itemId)?.setId;
        if (!setId) return null;
        if (!sets.has(setId)) sets.set(setId, await catalog.get(setId));
        return (
          sets
            .get(setId)
            ?.items.find((i) => i.itemId === itemId)
            ?.sentences.find((x) => x.index === sentence) ?? null
        );
      };
      const exams = await studentFinishedExams(
        db,
        studentId,
        kstMidnight(from),
        kstMidnight(addDays(to, 1)),
      );
      return {
        student,
        period: { from, to },
        today,
        homeworks: homeworks.map((h) => ({
          homeworkId: h.id,
          startDate: h.settings.startDate,
          endDate: h.settings.endDate,
          dictationScope: h.settings.dictationScope,
          passMark: h.settings.passMark,
          cancelledAt: h.cancelled_at,
        })),
        homework: report.homework,
        days: report.days,
        rounds: report.rounds.map(({ setId, ...r }) => ({
          ...label(setId),
          ...r,
        })),
        byType: report.byType,
        replayed: await Promise.all(
          report.replayed.map(async (r) => {
            const item = index.items.get(r.itemId);
            const sentence = await sentenceOf(r.itemId, r.sentence);
            return {
              ...r,
              setId: item?.setId ?? null,
              number: item?.number ?? null,
              type: item?.type ?? null,
              speaker: sentence?.speaker ?? null,
              en: sentence?.en ?? null,
            };
          }),
        ),
        exams: exams
          .filter((e) => e.finished_at && e.grade)
          .map((e) => ({
            examId: e.id,
            ...label(e.set_id),
            finishedAt: e.finished_at,
            score: e.grade!.score,
            correct: e.grade!.correct,
            total: e.grade!.total,
          })),
      };
    },

    async studentRoundReport(userId: string, studentId: string, setId: string) {
      const teacher = await access.teacher(userId);
      const [student] = await teacher.students([studentId], false);
      if (!student) throw practiceNotFound();
      const set = await catalog.get(setId);
      if (!set) throw practiceNotFound();
      const runs = await studentSetRunRecords(db, studentId, setId);
      const exams = await studentSetExams(db, studentId, setId);
      return {
        student,
        set: {
          setId: set.setId,
          grade: set.grade,
          year: set.year,
          round: set.round,
          kind: set.kind,
        },
        report: roundReport(
          summarizeSet(set),
          runs.map((r) => ({
            itemId: r.item_id,
            record: r.record,
            startedAt: r.started_at,
          })),
        ),
        exams: exams
          .filter((e) => e.finished_at && e.grade)
          .map((e) => ({
            examId: e.id,
            startedAt: e.started_at,
            finishedAt: e.finished_at,
            score: e.grade!.score,
            correct: e.grade!.correct,
            total: e.grade!.total,
            byType: e.grade!.byType,
            byGroup: e.grade!.byGroup,
          })),
      };
    },
  };
}

export type PracticeService = ReturnType<typeof createPracticeService>;
