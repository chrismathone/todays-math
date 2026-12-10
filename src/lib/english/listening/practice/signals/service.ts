/**
 * 듣기평가 연습 신호 서비스(D-166 · listen-signals) — 학생의 꾸러미 받기 · 교사의 지표 읽기.
 *
 * 받기 🔴
 *  - 판 주인만(세션의 studentId — 요청의 학생 id 를 믿지 않는다). 남의 판 · 없는 판은 404.
 *  - 끝난 판도 `PRACTICE_SIGNAL_LATE_MS`(5분) 안에는 받는다(마지막 꾸러미 · 떠날 때 beacon). 그 뒤는 409 `SIGNAL_CLOSED`.
 *    실전은 시각으로 끝났어도(창을 닫아 아직 안 적힘) 메모리에서 닫아 본 끝난 때로 센다.
 *  - 같은 꾸러미 두 번은 한 번(같은 학생 · 같은 꾸러미 id) — 두 번째는 200 `duplicate`. 🔴 중복 확인이 세기 앞이다(검토 S3 —
 *    상한에 닿은 판에 재시도 · beacon 이 와도 409 가 아니다).
 *  - 판 하나에 꾸러미 `PRACTICE_SIGNAL_MAX_PACKETS` 개 · 바이트 합 `PRACTICE_SIGNAL_MAX_TARGET_BYTES` 까지(그 뒤 409
 *    `SIGNAL_FULL` — 검토 F7). 세기 → 넣기는 한 거래가 아니다: 같은 판에 꾸러미가 동시에 오면 상한을 그 동시 수만큼 넘을 수
 *    있다(기록기는 한 화면에서 차례로 보낸다 — 넘쳐도 꾸러미 몇 개). 같은 꾸러미의 경주는 표의 유일 열쇠가 막는다.
 *  - 문항 판에는 실전 걸음(`exam`)을, 실전에는 문항 걸음을 받지 않는다(400).
 * 읽기 🔴
 *  - 교사 관문 · 소유 범위는 연습 서버의 학생 리포트와 같다 — 학생은 `teacher.students([id], false)`(학생 접근 · 읽기),
 *    반은 그 반의 학생 가운데 이 교사가 볼 수 있는 학생만(하나도 없으면 404).
 *  - 🔴 판마다의 계산 결과(`runSignals` · `examSignals`)를 규칙 판 번호와 함께 저장하고(검토 F6 · 리드 2026-12-11), 읽기는
 *    그 결과에서 요약한다(`summary` — 요약은 저장하지 않는다). 결과는 캐시다 — 규칙 판 · 판 상태의 판 번호 · 꾸러미 수 · 바이트
 *    합이 다르면 원 기록(꾸러미)에서 다시 계산해 갈아 끼운다. 세트 판을 못 읽은 판 · 아직 안 끝난 실전은 저장하지 않는다.
 *  - 다시 계산할 때 꾸러미는 묶음(`SIGNAL_READ_CHUNK_BYTES`)마다 펴고 결과만 남긴다. 한 요청이 펴는 합(`SIGNAL_READ_MAX_BYTES`)을
 *    넘으면 남은 판은 이번 응답에서 빼고 `pending` 으로 알린다(늘 하나는 나아간다 — 다음 읽기가 잇는다). 반 읽기는 학생을
 *    하나씩 계산해 요약 · 낱말 값 · 유형만 남긴다.
 *  - 🔴 취약 낱말의 차례 값(`priority`)은 응답에서 걷는다 — 학생 점수로 보이지 않게(23번 문서 · 보고서 §4.4).
 */
import { kstDateOf, kstMidnight } from "@/lib/kstDate";
import type { ScopeViewer } from "@/lib/ownerScope";
import {
  PRACTICE_SIGNAL_LATE_MS,
  PRACTICE_SIGNAL_MAX_PACKETS,
  PRACTICE_SIGNAL_MAX_TARGET_BYTES,
  type PracticeSignalPacket,
  type PracticeSignalReceipt,
} from "@/contracts/listeningPracticeSignals.contract";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import type { StudentSession } from "@/contracts/studentAccount.contract";
import { currentSet, setAtVersion, type PracticeCatalog } from "../catalog";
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
  SIGNAL_READ_CHUNK_BYTES,
  SIGNAL_READ_MAX_BYTES,
  SIGNAL_RULES_VERSION,
  SIGNAL_STUDENT_PERIOD_DAYS,
} from "./constants";
import { examSignals, type ExamSignals } from "./examSignals";
import { rejudgeExam, rejudgeRun, type AnswerFaces } from "./rejudge";
import {
  runSignals,
  type RunSignals,
  type SignalItemContext,
} from "./runSignals";
import {
  classWeakTypes,
  mergeClassWords,
  ownWordLpm,
  studentSignalSummary,
  wordTotals,
  type ClassWeakWord,
  type StudentSignalSummary,
  type WeakWord,
} from "./summary";
import {
  countSignals,
  findSignalTarget,
  insertSignal,
  saveSignalResults,
  signalExamsOf,
  signalResultsOf,
  signalRowsOf,
  signalRunsOf,
  signalStored,
  signalTotalsOf,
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
  /** 계산 규칙의 판 번호(시험이 갈아 낀다 — 운영은 `SIGNAL_RULES_VERSION`) */
  rulesVersion?: number;
  /** 한 요청이 펴는 꾸러미 바이트(시험이 줄여 잰다) */
  readBudget?: { chunkBytes: number; maxBytes: number };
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

/** 이번 응답에서 뺀 판 · 실전(펴는 바이트 상한 — 다음 읽기가 잇는다) */
export interface SignalPending {
  runs: number;
  exams: number;
}

type Owned<T> = T & { studentId: string; setId: string };
interface Head {
  id: string;
  student_id: string;
  set_id: string;
  revision: number;
}
interface Budget {
  spent: number;
  chunkBytes: number;
  maxBytes: number;
}

export function createSignalService(deps: SignalServiceDeps) {
  const { db, access, catalog } = deps;
  const now = () => (deps.now ?? (() => new Date()))();
  const newId = deps.newId ?? (() => crypto.randomUUID());
  const rulesVersion = deps.rulesVersion ?? SIGNAL_RULES_VERSION;
  const newBudget = (): Budget => ({
    spent: 0,
    chunkBytes: deps.readBudget?.chunkBytes ?? SIGNAL_READ_CHUNK_BYTES,
    maxBytes: deps.readBudget?.maxBytes ?? SIGNAL_READ_MAX_BYTES,
  });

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

  /**
   * 요청 하나의 세트 읽기 — 판 · 실전을 연 세트 판과 지금 판을 세트마다 한 번씩 읽는다(리포트의 `firstTryFrom` 과 같은 두 판).
   * `context` = 계산에 쓰는 문항 문맥(유형 · 번호 · 문장) · `faces` = 다시 판정에 쓰는 문항의 겉 둘(`rejudge.ts`).
   */
  function contexts() {
    const versions = new Map<string, Promise<ListeningPracticeSet | null>>();
    const currents = new Map<string, Promise<ListeningPracticeSet | null>>();
    const setAt = (setId: string, version: number) => {
      const key = `${setId}:${version}`;
      let found = versions.get(key);
      if (!found) {
        found = setAtVersion(catalog, setId, version);
        versions.set(key, found);
      }
      return found;
    };
    const current = (setId: string) => {
      let found = currents.get(setId);
      if (!found) {
        found = currentSet(catalog, setId).then((c) => c?.set ?? null);
        currents.set(setId, found);
      }
      return found;
    };
    const itemOf = (set: ListeningPracticeSet | null, itemId: string) =>
      set?.items.find((i) => i.itemId === itemId);
    return {
      async context(
        setId: string,
        version: number,
        itemId: string,
      ): Promise<SignalItemContext | null> {
        const i = itemOf(await setAt(setId, version), itemId);
        return i
          ? {
              itemId: i.itemId,
              number: i.number,
              type: i.type,
              answer: i.answer,
              sentences: i.sentences.map((s) => ({
                index: s.index,
                speaker: s.speaker,
                en: s.en,
              })),
            }
          : null;
      },
      async faces(
        setId: string,
        version: number,
        itemId: string,
      ): Promise<AnswerFaces> {
        return {
          answeredOn: itemOf(await setAt(setId, version), itemId),
          current: itemOf(await current(setId), itemId),
        };
      },
    };
  }
  type Contexts = ReturnType<typeof contexts>;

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

  /**
   * 판 · 실전마다의 결과 — 저장된 결과가 맞으면 그것, 아니면 꾸러미를 묶음마다 펴서 계산하고 저장(읽으며 채움). 펴는 바이트가
   * 요청 상한을 넘으면 남은 판은 결과에서 빼고 `pending` 으로 센다.
   */
  async function resultsOf<H extends Head, R extends object>(
    kind: "run" | "exam",
    heads: readonly H[],
    compute: (
      head: H,
      rows: SignalPacketRow[],
    ) => Promise<{ result: R; cacheable: boolean }>,
    budget: Budget,
  ): Promise<{ results: Owned<R>[]; pending: number }> {
    if (!heads.length) return { results: [], pending: 0 };
    const ids = heads.map((h) => h.id);
    const totals = await signalTotalsOf(db, kind, ids);
    const stored = await signalResultsOf(db, ids, rulesVersion);
    const found = new Map<string, R>();
    const todo: { head: H; packets: number; bytes: number }[] = [];
    for (const head of heads) {
      const t = totals.get(head.id) ?? { packets: 0, bytes: 0 };
      const hit = stored.get(head.id);
      if (
        hit &&
        hit.revision === head.revision &&
        hit.packets === t.packets &&
        hit.bytes === t.bytes
      )
        found.set(head.id, hit.result as R);
      else todo.push({ head, ...t });
    }
    // 묶음 — 바이트 합이 묶음 상한 안 · 요청 합 상한 안(앞에 편 것이 없으면 하나는 편다)
    let pending = 0;
    const chunks: (typeof todo)[] = [];
    let current: typeof todo = [];
    let currentBytes = 0;
    for (const item of todo) {
      if (
        item.bytes > 0 &&
        budget.spent > 0 &&
        budget.spent + item.bytes > budget.maxBytes
      ) {
        pending++;
        continue;
      }
      budget.spent += item.bytes;
      if (current.length && currentBytes + item.bytes > budget.chunkBytes) {
        chunks.push(current);
        current = [];
        currentBytes = 0;
      }
      current.push(item);
      currentBytes += item.bytes;
    }
    if (current.length) chunks.push(current);
    for (const chunk of chunks) {
      const withPackets = chunk
        .filter((c) => c.packets > 0)
        .map((c) => c.head.id);
      const rows = withPackets.length
        ? byTarget(await signalRowsOf(db, kind, withPackets), kind)
        : new Map<string, StoredSignalRow[]>();
      const save: Parameters<typeof saveSignalResults>[2][number][] = [];
      for (const { head, packets, bytes } of chunk) {
        const { result, cacheable } = await compute(
          head,
          toRows(rows.get(head.id) ?? []),
        );
        found.set(head.id, result);
        if (cacheable)
          save.push({
            targetId: head.id,
            studentId: head.student_id,
            setId: head.set_id,
            revision: head.revision,
            packets,
            bytes,
            result,
          });
      }
      await saveSignalResults(
        db,
        kind,
        save,
        rulesVersion,
        now().toISOString(),
      );
    }
    return {
      results: heads.flatMap((h) => {
        const result = found.get(h.id);
        return result
          ? [{ ...result, studentId: h.student_id, setId: h.set_id }]
          : [];
      }),
      pending,
    };
  }

  const runResults = (
    heads: readonly SignalRunRow[],
    context: Contexts,
    budget: Budget,
  ) =>
    resultsOf<SignalRunRow, RunSignals>(
      "run",
      heads,
      async (r, rows) => {
        const item = await context.context(r.set_id, r.set_version, r.item_id);
        return {
          result: runSignals({
            runId: r.id,
            itemId: r.item_id,
            finished: r.finished_at !== null,
            dictationForm: r.dictation_form,
            item,
            state: {
              answers: (r.answers ?? []).map(Number),
              key: Number(r.answer_key),
              carried: r.carried,
            },
            rows,
          }),
          // 🔴 세트 판을 못 읽고 낸 결과는 저장하지 않는다 — 세트가 돌아오면 바로 제 값(검토 S2)
          cacheable: item !== null,
        };
      },
      budget,
    );

  const examResults = (heads: readonly SignalExamRow[], budget: Budget) => {
    const at = now().toISOString();
    return resultsOf<SignalExamRow, ExamSignals>(
      "exam",
      heads,
      async (e, rows) => {
        const state = settleExam(e.state, at);
        return {
          result: examSignals({
            examId: e.id,
            finished: state.finishedAt !== null,
            timeUp: state.finishedAt ? state.timeUp === true : null,
            steps: state.steps.map((step) =>
              step.items.map((i) => ({
                itemId: state.items[i]!.itemId,
                type: state.items[i]!.type,
                answer: state.items[i]!.answer,
                choice: state.entries[i]!.choice,
                timedOut: state.entries[i]!.timedOut,
              })),
            ),
            rows,
          }),
          // 안 끝난 실전은 시각이 걸음을 넘기면(판 번호 없이) 답이 바뀐다 — 끝난 것만 저장
          cacheable: state.finishedAt !== null,
        };
      },
      budget,
    );
  };

  /** 학생 한 명의 판 · 실전 결과(기간 또는 한 세트) */
  async function studentResults(
    studentId: string,
    range: { from: string; to: string } | null,
    setId: string | undefined,
    context: Contexts,
    budget: Budget,
  ) {
    const runHeads = await signalRunsOf(db, [studentId], range, setId);
    const examHeads = await signalExamsOf(db, [studentId], range, setId);
    const runs = await runResults(runHeads, context, budget);
    const exams = await examResults(examHeads, budget);
    // 🔴 맞음은 리포트와 같은 판정으로 — 정답만 고친 판은 지금 정답으로(연습 갈래 B6 · `rejudge.ts`). 저장된 결과 위에 덧씌운다
    const runVersion = new Map(runHeads.map((h) => [h.id, h.set_version]));
    const examVersion = new Map(examHeads.map((h) => [h.id, h.set_version]));
    const rejudgedRuns = await Promise.all(
      runs.results.map(async (r) =>
        rejudgeRun(
          r,
          await context.faces(r.setId, runVersion.get(r.runId)!, r.itemId),
        ),
      ),
    );
    const rejudgedExams = await Promise.all(
      exams.results.map(async (e) => {
        const faces = new Map<string, AnswerFaces>();
        for (const step of e.steps)
          for (const item of step.items)
            faces.set(
              item.itemId,
              await context.faces(
                e.setId,
                examVersion.get(e.examId)!,
                item.itemId,
              ),
            );
        return rejudgeExam(e, (itemId) => faces.get(itemId)!);
      }),
    );
    return {
      heads: runHeads.length + examHeads.length,
      runs: rejudgedRuns,
      exams: rejudgedExams,
      pending: { runs: runs.pending, exams: exams.pending },
    };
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
      // 이미 받은 꾸러미(재시도 · 떠날 때 beacon)는 닫힘 · 상한보다 먼저 — 멱등(검토 S3)
      if (await signalStored(db, target, packet.packetId))
        return { stored: false, duplicate: true };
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
      const count = await countSignals(db, target);
      if (
        count.packets >= PRACTICE_SIGNAL_MAX_PACKETS ||
        count.bytes + bytes > PRACTICE_SIGNAL_MAX_TARGET_BYTES
      )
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
      const mine = await studentResults(
        studentId,
        p.range,
        undefined,
        contexts(),
        newBudget(),
      );
      return {
        student,
        period: { from: p.from, to: p.to },
        pending: mine.pending,
        summary: viewSummary(studentSignalSummary(mine.runs, mine.exams)),
      };
    },

    /**
     * 교사 — 반 전체(31일까지): 학생마다 지표 · 반의 취약 낱말 · 반의 취약 유형. 학생을 하나씩 계산해 요약 · 낱말 값 · 유형만
     * 남긴다(판의 결과를 반 전체로 쌓지 않는다 — 검토 F6). 낱말 · 유형은 학생마다 같은 무게로 모은다(§4.3 · 검토 S5).
     */
    async classSignals(
      userId: string,
      classId: string,
      query: SignalPeriodQuery,
    ) {
      const teacher = await access.teacher(userId);
      const students = await deps.classStudents(teacher.viewer, classId);
      if (!students.length) throw practiceNotFound();
      const p = period(query, SIGNAL_CLASS_PERIOD_DAYS);
      const context = contexts();
      const budget = newBudget();
      const pending: SignalPending = { runs: 0, exams: 0 };
      const rows: {
        student: { id: string; name: string };
        summary: StudentSignalSummaryView;
      }[] = [];
      const words: ReturnType<typeof wordTotals>[] = [];
      const types: StudentSignalSummary["weakTypes"][] = [];
      for (const student of students) {
        const mine = await studentResults(
          student.id,
          p.range,
          undefined,
          context,
          budget,
        );
        pending.runs += mine.pending.runs;
        pending.exams += mine.pending.exams;
        const summary = studentSignalSummary(mine.runs, mine.exams);
        rows.push({ student, summary: viewSummary(summary) });
        const sentences = mine.runs.flatMap((r) => r.dictation);
        words.push(
          wordTotals(
            sentences.flatMap((s) => s.words),
            ownWordLpm(sentences),
          ),
        );
        types.push(summary.weakTypes);
      }
      return {
        period: { from: p.from, to: p.to },
        pending,
        students: rows,
        weakWords: viewWords(
          mergeClassWords(words),
        ) satisfies ClassWeakWordView[],
        weakTypes: classWeakTypes(types),
      };
    },

    /**
     * 교사 — 학생 한 명의 한 회차: 문항 판마다 · 실전마다 자세한 신호. 세트를 목록에서 내렸어도 판이 있으면 읽는다(머리 없이 —
     * 원 기록은 지우지 않는데 읽는 문만 닫히지 않게 · 검토 S6). 판도 세트도 없으면 404.
     */
    async studentRoundSignals(
      userId: string,
      studentId: string,
      setId: string,
    ) {
      const teacher = await access.teacher(userId);
      const [student] = await teacher.students([studentId], false);
      if (!student) throw practiceNotFound();
      const set = await catalog.get(setId);
      const mine = await studentResults(
        studentId,
        null,
        setId,
        contexts(),
        newBudget(),
      );
      if (!set && !mine.heads) throw practiceNotFound();
      return {
        student,
        set: set
          ? {
              setId: set.setId,
              grade: set.grade,
              year: set.year,
              round: set.round,
              kind: set.kind,
            }
          : null,
        pending: mine.pending,
        runs: mine.runs.map((r) => without(r, "studentId", "setId")),
        exams: mine.exams.map((e) => without(e, "studentId", "setId")),
        summary: viewSummary(studentSignalSummary(mine.runs, mine.exams)),
      };
    },
  };
}

export type SignalService = ReturnType<typeof createSignalService>;
