/**
 * 듣기평가 연습 신호 서비스(D-166 · listen-signals) — 학생의 꾸러미 받기 · 교사의 지표 읽기.
 *
 * 받기 🔴
 *  - 판 주인만(세션의 studentId — 요청의 학생 id 를 믿지 않는다). 남의 판 · 없는 판은 404.
 *  - 끝난 판도 `PRACTICE_SIGNAL_LATE_MS`(5분) 안에는 받는다(마지막 꾸러미 · 떠날 때 beacon). 그 뒤는 409 `SIGNAL_CLOSED`.
 *    실전은 시각으로 끝났어도(창을 닫아 아직 안 적힘) 메모리에서 닫아 본 끝난 때로 센다.
 *  - 같은 꾸러미 두 번은 한 번(같은 학생 · 같은 꾸러미 id) — 두 번째는 200 `duplicate`.
 *  - 판 하나에 꾸러미 `PRACTICE_SIGNAL_MAX_PACKETS` 개까지(그 뒤 409 `SIGNAL_FULL`).
 *  - 문항 판에는 실전 걸음(`exam`)을, 실전에는 문항 걸음을 받지 않는다(400).
 * 읽기 🔴
 *  - 교사 관문 · 소유 범위는 연습 서버의 학생 리포트와 같다 — 학생은 `teacher.students([id], false)`(학생 접근 · 읽기),
 *    반은 그 반의 학생 가운데 이 교사가 볼 수 있는 학생만(하나도 없으면 404).
 *  - 지표는 저장하지 않고 꾸러미에서 매번 다시 계산한다(`runSignals` · `examSignals` · `summary`).
 *  - 🔴 취약 낱말의 차례 값(`priority`)은 응답에서 걷는다 — 학생 점수로 보이지 않게(23번 문서 · 보고서 §4.4).
 */
import { kstDateOf, kstMidnight } from "@/lib/kstDate";
import type { ScopeViewer } from "@/lib/ownerScope";
import {
  PRACTICE_SIGNAL_LATE_MS,
  PRACTICE_SIGNAL_MAX_PACKETS,
  type PracticeSignalPacket,
  type PracticeSignalReceipt,
} from "@/contracts/listeningPracticeSignals.contract";
import type { StudentSession } from "@/contracts/studentAccount.contract";
import { setAtVersion, type PracticeCatalog } from "../catalog";
import { settleExam } from "../exam";
import { addDays, daysBetween } from "../homework";
import type { PracticeAccess } from "../service";
import {
  PracticeError,
  practiceInvalid,
  practiceNotFound,
  type PracticeDatabase,
} from "../store";
import {
  SIGNAL_CLASS_PERIOD_DAYS,
  SIGNAL_DEFAULT_PERIOD_DAYS,
  SIGNAL_STUDENT_PERIOD_DAYS,
} from "./constants";
import { examSignals, type ExamSignals } from "./examSignals";
import {
  runSignals,
  type RunSignals,
  type SignalItemContext,
} from "./runSignals";
import {
  classWeakWordRanking,
  ownNetLpm,
  studentSignalSummary,
  weakTypes,
  type ClassWeakWord,
  type StudentSignalSummary,
  type WeakWord,
} from "./summary";
import {
  countSignals,
  findSignalTarget,
  insertSignal,
  signalExamsOf,
  signalRowsOf,
  signalRunsOf,
  type SignalExamRow,
  type SignalRunRow,
  type StoredSignalRow,
} from "./store";
import type { SignalPacketRow } from "./timeline";

export interface SignalServiceDeps {
  db: PracticeDatabase;
  access: PracticeAccess;
  /** 반의 학생 가운데 이 교사가 볼 수 있는 학생(이름과 함께) — 운영은 `runtime.server.ts` */
  classStudents(
    viewer: ScopeViewer,
    classId: string,
  ): Promise<{ id: string; name: string }[]>;
  catalog: PracticeCatalog;
  now?: () => Date;
  newId?: () => string;
}

/** 응답의 취약 낱말 — 차례 값을 걷었다 */
export type WeakWordView = Omit<WeakWord, "priority">;
export type ClassWeakWordView = Omit<ClassWeakWord, "priority">;
/** 칸을 뺀 얕은 사본 — 응답에서 걷을 칸(차례 값 · 학생 · 세트 id) */
function without<T extends object, K extends keyof T>(
  value: T,
  ...keys: K[]
): Omit<T, K> {
  const copy = { ...value };
  for (const key of keys) delete copy[key];
  return copy;
}
const viewWords = <T extends { priority: number }>(list: T[]) =>
  list.map((w) => without(w, "priority"));
export type StudentSignalSummaryView = Omit<
  StudentSignalSummary,
  "weakWords"
> & { weakWords: WeakWordView[] };
const viewSummary = (s: StudentSignalSummary): StudentSignalSummaryView => ({
  ...s,
  weakWords: viewWords(s.weakWords),
});

export interface SignalPeriodQuery {
  from?: string;
  to?: string;
}

export function createSignalService(deps: SignalServiceDeps) {
  const { db, access, catalog } = deps;
  const now = () => (deps.now ?? (() => new Date()))();
  const newId = deps.newId ?? (() => crypto.randomUUID());

  function period(query: SignalPeriodQuery, maxDays: number) {
    if ((query.from === undefined) !== (query.to === undefined))
      throw practiceInvalid("기간은 시작날과 끝날을 함께 주세요.");
    const today = kstDateOf(now());
    const to = query.to ?? today;
    const from =
      query.from ?? addDays(today, -(SIGNAL_DEFAULT_PERIOD_DAYS - 1));
    if (from > to || daysBetween(from, to) + 1 > maxDays)
      throw practiceInvalid(`기간은 ${maxDays}일까지입니다.`);
    return {
      from,
      to,
      range: { from: kstMidnight(from), to: kstMidnight(addDays(to, 1)) },
    };
  }

  /** 세트 판 → 문항 문맥(정답 · 유형 · 문장). 판마다 한 번 읽는다 */
  function contexts() {
    const cache = new Map<string, Promise<Map<string, SignalItemContext>>>();
    return (setId: string, version: number) => {
      const key = `${setId}:${version}`;
      let found = cache.get(key);
      if (!found) {
        found = setAtVersion(catalog, setId, version).then(
          (set) =>
            new Map(
              (set?.items ?? []).map((i) => [
                i.itemId,
                {
                  itemId: i.itemId,
                  number: i.number,
                  type: i.type,
                  answer: i.answer,
                  sentences: i.sentences.map((s) => ({
                    index: s.index,
                    speaker: s.speaker,
                    en: s.en,
                  })),
                },
              ]),
            ),
        );
        cache.set(key, found);
      }
      return found;
    };
  }

  const toRows = (rows: readonly StoredSignalRow[]): SignalPacketRow[] =>
    rows.map((r) => ({ packet: r.packet, receivedAt: r.received_at }));
  const byTarget = (rows: StoredSignalRow[], kind: "run" | "exam") => {
    const map = new Map<string, StoredSignalRow[]>();
    for (const r of rows) {
      const id = kind === "run" ? r.run_id : r.exam_id;
      if (!id) continue;
      map.set(id, [...(map.get(id) ?? []), r]);
    }
    return map;
  };

  async function computeRuns(
    runs: readonly SignalRunRow[],
    context: ReturnType<typeof contexts>,
  ): Promise<(RunSignals & { studentId: string; setId: string })[]> {
    const rows = byTarget(
      await signalRowsOf(
        db,
        "run",
        runs.map((r) => r.id),
      ),
      "run",
    );
    return Promise.all(
      runs.map(async (r) => ({
        ...runSignals({
          runId: r.id,
          itemId: r.item_id,
          finished: r.finished_at !== null,
          dictationForm: r.dictation_form,
          item: (await context(r.set_id, r.set_version)).get(r.item_id) ?? null,
          rows: toRows(rows.get(r.id) ?? []),
        }),
        studentId: r.student_id,
        setId: r.set_id,
      })),
    );
  }

  async function computeExams(
    exams: readonly SignalExamRow[],
    context: ReturnType<typeof contexts>,
  ): Promise<(ExamSignals & { studentId: string; setId: string })[]> {
    const rows = byTarget(
      await signalRowsOf(
        db,
        "exam",
        exams.map((e) => e.id),
      ),
      "exam",
    );
    const at = now().toISOString();
    return Promise.all(
      exams.map(async (e) => {
        const state = settleExam(e.state, at);
        return {
          ...examSignals({
            examId: e.id,
            finished: state.finishedAt !== null,
            timeUp: state.finishedAt ? state.timeUp === true : null,
            steps: state.steps.map((step) =>
              step.items.map((i) => state.items[i]!.itemId),
            ),
            items: await context(e.set_id, e.set_version),
            rows: toRows(rows.get(e.id) ?? []),
          }),
          studentId: e.student_id,
          setId: e.set_id,
        };
      }),
    );
  }

  return {
    /** 학생 — 꾸러미 하나 받기 */
    async receive(
      session: StudentSession,
      kind: "run" | "exam",
      targetId: string,
      packet: PracticeSignalPacket,
      bytes: number,
    ): Promise<PracticeSignalReceipt> {
      const me = await access.student(session);
      if (kind === "exam" && packet.step !== "exam" && packet.step !== "page")
        throw practiceInvalid("실전에는 실전 걸음의 꾸러미만 받습니다.");
      if (kind === "run" && packet.step === "exam")
        throw practiceInvalid(
          "문항 판에는 실전 걸음의 꾸러미를 받지 않습니다.",
        );
      const clock = now();
      const target = await findSignalTarget(db, kind, targetId);
      if (!target || target.student_id !== me.studentId)
        throw practiceNotFound();
      const finishedAt =
        target.finished_at ??
        (target.state
          ? settleExam(target.state, clock.toISOString()).finishedAt
          : null);
      if (
        finishedAt &&
        clock.getTime() - Date.parse(finishedAt) > PRACTICE_SIGNAL_LATE_MS
      )
        throw new PracticeError(
          409,
          "SIGNAL_CLOSED",
          "끝난 지 오래된 판입니다. 기록을 더 받지 않습니다.",
        );
      if ((await countSignals(db, target)) >= PRACTICE_SIGNAL_MAX_PACKETS)
        throw new PracticeError(
          409,
          "SIGNAL_FULL",
          "이 판의 기록이 상한에 닿았습니다.",
        );
      const stored = await insertSignal(db, {
        id: newId(),
        target,
        packet,
        bytes,
        receivedAt: clock.toISOString(),
      });
      return { stored, duplicate: !stored };
    },

    /** 교사 — 학생 한 명의 기간 지표(기본 오늘까지 30일 · 92일까지) */
    async studentSignals(
      userId: string,
      studentId: string,
      query: SignalPeriodQuery,
    ) {
      const teacher = await access.teacher(userId);
      const [student] = await teacher.students([studentId], false);
      if (!student) throw practiceNotFound();
      const p = period(query, SIGNAL_STUDENT_PERIOD_DAYS);
      const context = contexts();
      const runs = await computeRuns(
        await signalRunsOf(db, [studentId], p.range),
        context,
      );
      const exams = await computeExams(
        await signalExamsOf(db, [studentId], p.range),
        context,
      );
      return {
        student,
        period: { from: p.from, to: p.to },
        summary: viewSummary(studentSignalSummary(runs, exams)),
      };
    },

    /** 교사 — 반 전체(31일까지): 학생마다 지표 · 반의 취약 낱말 · 반의 취약 유형 */
    async classSignals(
      userId: string,
      classId: string,
      query: SignalPeriodQuery,
    ) {
      const teacher = await access.teacher(userId);
      const students = await deps.classStudents(teacher.viewer, classId);
      if (!students.length) throw practiceNotFound();
      const p = period(query, SIGNAL_CLASS_PERIOD_DAYS);
      const ids = students.map((s) => s.id);
      const context = contexts();
      const runs = await computeRuns(
        await signalRunsOf(db, ids, p.range),
        context,
      );
      const exams = await computeExams(
        await signalExamsOf(db, ids, p.range),
        context,
      );
      const perStudent = students.map((student) => {
        const mine = runs.filter((r) => r.studentId === student.id);
        const myExams = exams.filter((e) => e.studentId === student.id);
        return {
          student,
          runs: mine,
          summary: studentSignalSummary(mine, myExams),
        };
      });
      return {
        period: { from: p.from, to: p.to },
        students: perStudent.map(({ student, summary }) => ({
          student,
          summary: viewSummary(summary),
        })),
        weakWords: viewWords(
          classWeakWordRanking(
            perStudent.map(({ student, runs: mine }) => {
              const sentences = mine.flatMap((r) => r.dictation);
              return {
                studentId: student.id,
                words: sentences.flatMap((s) => s.words),
                ownLpm: ownNetLpm(sentences),
              };
            }),
          ),
        ) satisfies ClassWeakWordView[],
        weakTypes: weakTypes(runs, exams),
      };
    },

    /** 교사 — 학생 한 명의 한 회차: 문항 판마다 · 실전마다 자세한 신호 */
    async studentRoundSignals(
      userId: string,
      studentId: string,
      setId: string,
    ) {
      const teacher = await access.teacher(userId);
      const [student] = await teacher.students([studentId], false);
      if (!student) throw practiceNotFound();
      const set = await catalog.get(setId);
      if (!set) throw practiceNotFound();
      const context = contexts();
      const runs = await computeRuns(
        await signalRunsOf(db, [studentId], null, setId),
        context,
      );
      const exams = await computeExams(
        await signalExamsOf(db, [studentId], null, setId),
        context,
      );
      return {
        student,
        set: {
          setId: set.setId,
          grade: set.grade,
          year: set.year,
          round: set.round,
          kind: set.kind,
        },
        runs: runs.map((r) => without(r, "studentId", "setId")),
        exams: exams.map((e) => without(e, "studentId", "setId")),
        summary: viewSummary(studentSignalSummary(runs, exams)),
      };
    },
  };
}

export type SignalService = ReturnType<typeof createSignalService>;
