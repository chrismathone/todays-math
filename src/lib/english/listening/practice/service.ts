/**
 * 듣기평가 연습 서비스(D-166) — 학생의 한 문항 · 실전 · 오늘 숙제, 교사의 숙제 · 검사표 · 회차 리포트.
 *
 * 차례는 순수 함수(`flow` · `exam` · `homework` · `report`)가 정하고, 이 파일은 읽고 · 맞대고 · 저장한다.
 * 기대는 자리 셋은 주입이다 — 표(`PracticeDatabase` · 초안 SQL) · 권한(`PracticeAccess` · 운영은 Prisma 헬퍼) ·
 * 세트(`PracticeCatalog` · listen-core). 그래서 시험은 PGlite + 가짜 권한 + 메모리 세트로 끝까지 돈다.
 *
 * 🔴 학생은 세션의 studentId 만 쓴다(요청의 학생 id 를 믿지 않는다). 남의 판은 404.
 * 🔴 교사의 숙제는 `withinOwnerScope` · 목록은 `ownedRowsWhere` 와 같은 조건. 학생은 학생 접근으로 거른다.
 * 🔴 숙제의 판은 «오늘(학원 날짜)»의 계획에 있는 문항만 연다.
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
  homeworkSequence,
  monthRange,
  planForDate,
  type PlannedItem,
} from "./homework";
import { checkSheet, roundReport } from "./report";
import {
  cancelHomework,
  findExam,
  findHomework,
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
  studentHomeworks,
  studentSetExams,
  studentSetRunRecords,
  updateExam,
  updateRun,
  type ExamRow,
  type HomeworkRow,
  type PracticeDatabase,
  type PracticeSql,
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

/** 혼자 연습 — 받아쓰기는 전부 · 형은 학생이 고름 · 합격선 70 · 미달이어도 끝 */
export const SELF_PRACTICE_POLICY: ItemFlowPolicy = {
  dictationScope: "all",
  dictationForm: null,
  passMark: 70,
  retryBelowPass: false,
};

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
  INVALID: 400,
};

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

    async today(session: PracticeStudentSession) {
      const me = await access.student(session);
      const date = kstDateOf(now());
      const homeworks = await studentHomeworks(db, me.studentId, date);
      if (!homeworks.length) return { date, homeworks: [] };
      const index = await catalogIndex();
      const out = [];
      for (const hw of homeworks) {
        const plan = planForDate(hw.settings, hw.sequence, date);
        if (!plan.length) continue;
        const runs = await db.query<{
          id: string;
          item_id: string;
          phase: string;
        }>(
          `SELECT id::text AS id, item_id::text AS item_id, phase FROM english_listening_practice_run
           WHERE homework_id = $1::uuid AND homework_date = $2::date AND student_id = $3::uuid`,
          [hw.id, date, me.studentId],
        );
        const byItem = new Map(runs.map((r) => [r.item_id, r]));
        out.push({
          homeworkId: hw.id,
          policy: policyOf(hw.settings),
          items: describe(plan, index).map((item) => {
            const run = byItem.get(item.itemId);
            return {
              ...item,
              runId: run?.id ?? null,
              status: !run ? "todo" : run.phase === "done" ? "done" : "doing",
            };
          }),
        });
      }
      return { date, homeworks: out };
    },

    async startRun(
      session: PracticeStudentSession,
      input: { setId: string; itemId: string; homeworkId?: string },
    ) {
      const me = await access.student(session);
      const { item } = await setItem(input.setId, input.itemId);
      const date = kstDateOf(now());
      const at = now().toISOString();
      const row = await db.transaction(async (tx): Promise<RunRow> => {
        let policy = SELF_PRACTICE_POLICY;
        const homeworkId = input.homeworkId ?? null;
        const homeworkDate = homeworkId ? date : null;
        if (homeworkId) {
          const hw = await findHomework(tx, homeworkId);
          if (
            !hw ||
            hw.cancelled_at ||
            !(await isHomeworkTarget(tx, homeworkId, me.studentId))
          )
            throw practiceNotFound();
          const plan = planForDate(hw.settings, hw.sequence, date);
          if (
            !plan.some(
              (p) => p.setId === input.setId && p.itemId === input.itemId,
            )
          )
            throw new PracticeError(
              409,
              "NOT_TODAY",
              "오늘 숙제에 없는 문항입니다.",
            );
          policy = policyOf(hw.settings);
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
            },
            policy,
            at,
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
      const at = now().toISOString();
      const row = await db.transaction(async (tx) => {
        const run = await ownRun(tx, me.studentId, runId);
        if (run.revision !== command.revision) throw practiceConflict();
        const event = command.event;
        let flowEvent: ItemFlowEvent;
        let dictation: DictationResult | null = run.dictation_result;
        if (event.type === "dictation") {
          if (
            run.state.phase !== "dictation" ||
            run.state.dictation.form === null
          )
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
        if (!inserted) throw practiceConflict();
        return inserted;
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
      if (outcome.rejection)
        throw new PracticeError(
          outcome.rejection.code === "INVALID" ? 400 : 409,
          outcome.rejection.code,
          outcome.rejection.message,
        );
      return projectExam(outcome.row, await examSet(outcome.row.set_id));
    },

    // ═══ 교사 ═══
    async createHomework(
      userId: string,
      input: {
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
      await db.transaction((tx) =>
        insertHomework(tx, {
          id,
          ownerId: teacher.viewer.id,
          branchId: teacher.viewer.branchId ?? null,
          settings: input.settings,
          sequence,
          now: at,
          targets: [...targets].map(([studentId, classId]) => ({
            studentId,
            classId,
          })),
        }),
      );
      return {
        homeworkId: id,
        revision: 1,
        students: targets.size,
        sequenceLength: sequence.length,
      };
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

    async homeworkCheck(userId: string, id: string, month: string) {
      const teacher = await access.teacher(userId);
      const hw = await scopedHomework(db, teacher.viewer, id);
      const targets = await homeworkTargets(db, id);
      const visible = await teacher.students(
        targets.map((t) => t.student_id),
        false,
      );
      const { from, to } = monthRange(month);
      const records = await homeworkRunRecords(db, id, from, to);
      const sheet = checkSheet({
        settings: hw.settings,
        sequence: hw.sequence,
        studentIds: visible.map((s) => s.id),
        records: records.map((r) => ({
          studentId: r.student_id,
          date: r.homework_date!,
          itemId: r.item_id,
          record: r.record,
        })),
        month,
        today: kstDateOf(now()),
      });
      const names = new Map(visible.map((s) => [s.id, s.name]));
      return {
        homeworkId: id,
        ...sheet,
        rows: sheet.rows.map((r) => ({ ...r, name: names.get(r.studentId)! })),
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
            band: e.grade!.band,
            byType: e.grade!.byType,
            byGroup: e.grade!.byGroup,
          })),
      };
    },
  };
}

export type PracticeService = ReturnType<typeof createPracticeService>;
