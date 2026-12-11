// @vitest-environment node
/**
 * 듣기평가 연습 신호 — 교사 읽기의 결과 캐시 · 펴는 바이트 상한 · 반 읽기의 질의 수(2차 검토 2S2 · 2S3 · 2S4 · 2S6 K11).
 * 연습 표 초안과 신호 표 초안을 PGlite 에 그대로 적용한다. 학생 이름은 지어낸 것이다.
 *
 * 장면: 학생 셋(가온 · 나래 · 다솜)이 문항 셋을 하나씩 연다(판 아홉 — 연 차례가 학생 · 문항 차례) · 다솜은 실전도 하나 본다.
 * 판 · 실전마다 꾸러미 하나 · 바이트 1,000(받는 길이 잰 값을 시험이 정한다 — 판마다 같다).
 *  - 2S2: 규칙 판이 다른 두 코드가 번갈아 읽어도 서로의 결과를 갈아 끼우지 않는다 — 결과 표의 열쇠는 (판, 규칙 판).
 *  - 2S3: 묶음 = 판 둘 · 요청 = 판 다섯(바이트로) — 묶음마다 판 둘 · 요청마다 다섯 · 반 읽기도 다섯(학생을 가로질러) · 경계
 *    바로 위(합 = 상한)는 편다(K11) · 상한은 바이트다(꾸러미 수가 아니다 — K17).
 *  - 2S4: 결과가 다 찬 반 읽기의 질의 수는 학생 수와 무관하다(머리 · 합 · 결과를 반 전체로 한 번씩).
 */
import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  practiceSignalPacketSchema,
  type PracticeSignalPacketInput,
} from "@/contracts/listeningPracticeSignals.contract";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import {
  createPracticeService,
  type PracticeAccess,
} from "@/lib/english/listening/practice/service";
import {
  createSignalService,
  type SignalServiceDeps,
} from "@/lib/english/listening/practice/signals/service";
import {
  PracticeError,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";
import {
  practicePglite,
  SET,
  SET_ITEMS,
  studentSession as session,
  uuid,
  type QueryHook,
} from "../helpers/listeningPracticeFixture";

const TEACHER = uuid(1);
const BRANCH = uuid(3);
const CLASS = uuid(4);
const STUDENTS = [
  { id: uuid(11), name: "가온" },
  { id: uuid(12), name: "나래" },
  { id: uuid(13), name: "다솜" },
];
const BYTES = 1_000;

let pg: PGlite;
let db: PracticeDatabase;
let setHook: (hook: QueryHook | null) => void;
let clock = Date.parse("2026-12-14T01:00:00.000Z");
let ids = 5_000;
const tick = (seconds: number) => {
  clock += seconds * 1000;
};
const access: PracticeAccess = {
  teacher: async (userId) => {
    if (userId !== TEACHER) throw new PracticeError(404, "NOT_FOUND", "없음");
    return {
      viewer: { id: userId, branchId: BRANCH },
      classStudentIds: async () => null,
      students: async (wanted) => STUDENTS.filter((s) => wanted.includes(s.id)),
    };
  },
  student: async (s) => ({
    studentId: s.studentId,
    ownerId: TEACHER,
    branchId: BRANCH,
    grade: "middle2",
  }),
};
const proxyDb: PracticeDatabase = {
  query: (sql, values) => db.query(sql, values),
  transaction: (run) => db.transaction(run),
};
const catalog = memoryPracticeCatalog([SET]);
const practice = createPracticeService({
  db: proxyDb,
  access,
  catalog,
  now: () => new Date(clock),
  newId: () => uuid(ids++),
});
/** 규칙 판마다 새 서비스 — 시험마다 다른 판을 써서 앞 시험의 결과가 섞이지 않게 */
const service = (rulesVersion: number, over: Partial<SignalServiceDeps> = {}) =>
  createSignalService({
    db: proxyDb,
    access,
    classStudents: async (viewer, classId) =>
      viewer.id === TEACHER && classId === CLASS ? STUDENTS : [],
    catalog,
    now: () => new Date(clock),
    newId: () => uuid(ids++),
    rulesVersion,
    ...over,
  });

let packetNo = 0;
const packet = (
  step: PracticeSignalPacketInput["step"],
  round: number,
  events: PracticeSignalPacketInput["events"],
) =>
  practiceSignalPacketSchema.parse({
    v: 1,
    packetId: uuid(800_000 + ++packetNo),
    session: uuid(799_000 + packetNo),
    seq: 0,
    step,
    round,
    sentT: events.reduce((m, e) => Math.max(m, e.t), 0),
    sentAt: clock,
    events,
  });

/** 판 · 실전 id(연 차례) */
const runs: string[] = [];
let examId = "";

/** 꾸러미 칸을 읽는 질의마다 그 판 · 실전 id · 질의 전부의 수 */
const watch = () => {
  const packetReads: string[][] = [];
  const all = { n: 0 };
  setHook(async (sql, values, next) => {
    all.n++;
    if (
      sql.includes("s.packet") &&
      sql.includes("FROM english_listening_practice_signal s")
    )
      packetReads.push([...((values?.[0] as string[]) ?? [])]);
    return next(sql, values);
  });
  return { packetReads, all };
};

beforeAll(async () => {
  let hook: (next: QueryHook | null) => void;
  ({
    pg,
    db,
    setHook: hook,
  } = await practicePglite({
    users: [TEACHER],
    branches: [BRANCH],
    classes: [CLASS],
    students: STUDENTS.map((s) => s.id),
  }));
  setHook = hook;
  await pg.exec(
    readFileSync("prisma/drafts/listening-practice-signal-table.sql", "utf8"),
  );
  const signals = service(1);
  for (const student of STUDENTS)
    for (const itemId of SET_ITEMS) {
      tick(1);
      const { runId } = await practice.startRun(session(student.id), {
        setId: SET.setId,
        itemId,
        dictationForm: "basic",
      });
      runs.push(runId);
      await signals.receive(
        session(student.id),
        "run",
        runId,
        packet("listen", 1, [
          { type: "play", t: 0 },
          { type: "end", t: 30_000 },
        ]),
        BYTES,
      );
    }
  // 다솜의 실전 — 끝까지 본다
  const third = STUDENTS[2]!.id;
  tick(1);
  let e = await practice.startExam(session(third), SET.setId);
  examId = e.examId;
  for (let index = 0; index < SET_ITEMS.length; index++) {
    e = await practice.examCommand(session(third), e.examId, {
      revision: e.revision,
      event: { type: "played", index },
    });
    tick(2);
    e = await practice.examCommand(session(third), e.examId, {
      revision: e.revision,
      event: {
        type: "answer",
        index,
        itemId: e.step!.items[0]!.itemId,
        choice: 1,
      },
    });
    e = await practice.examCommand(session(third), e.examId, {
      revision: e.revision,
      event: { type: "next", index },
    });
  }
  expect(e.finished).toBe(true);
  await signals.receive(
    session(third),
    "exam",
    examId,
    packet("exam", 0, [
      { type: "shown", t: 0 },
      { type: "next", t: 40_000, by: "student" },
    ]),
    BYTES,
  );
  expect(runs).toHaveLength(9);
});
afterAll(() => pg.close());

describe("2S3 — 펴는 바이트 상한(묶음 = 판 둘 · 요청 = 판 다섯)", () => {
  const budget = { chunkBytes: 2 * BYTES, maxBytes: 5 * BYTES };

  it("반 읽기 — 요청마다 다섯(학생을 가로질러) · 묶음마다 판 둘 · 남은 판은 다음 읽기가 잇는다", async () => {
    const signals = service(50, { readBudget: budget });
    const w = watch();
    try {
      const first = await signals.classSignals(TEACHER, CLASS, {});
      // 연 차례대로 다섯(가온 셋 · 나래 둘) — 합이 상한과 같은 다섯째도 편다(K11)
      expect(w.packetReads).toEqual([
        runs.slice(0, 2),
        runs.slice(2, 4),
        runs.slice(4, 5),
      ]);
      expect(first.pending).toEqual({ runs: 4, exams: 1 });
      w.packetReads.length = 0;
      const second = await signals.classSignals(TEACHER, CLASS, {});
      expect(w.packetReads).toEqual([
        runs.slice(5, 7),
        runs.slice(7, 9),
        [examId],
      ]);
      expect(second.pending).toEqual({ runs: 0, exams: 0 });
      expect(second.students.map((s) => s.summary.runs.opened)).toEqual([
        3, 3, 3,
      ]);
      w.packetReads.length = 0;
      await signals.classSignals(TEACHER, CLASS, {});
      expect(w.packetReads).toEqual([]);
    } finally {
      setHook(null);
    }
  });

  it("학생 읽기 — 상한이 판 둘이면 둘 · 한 묶음 · 다음 읽기가 남은 하나", async () => {
    const signals = service(51, {
      readBudget: { chunkBytes: 2 * BYTES, maxBytes: 2 * BYTES },
    });
    const w = watch();
    try {
      const first = await signals.studentSignals(TEACHER, STUDENTS[0]!.id, {});
      expect(w.packetReads).toEqual([runs.slice(0, 2)]);
      expect(first.pending).toEqual({ runs: 1, exams: 0 });
      const second = await signals.studentSignals(TEACHER, STUDENTS[0]!.id, {});
      expect(w.packetReads).toEqual([runs.slice(0, 2), runs.slice(2, 3)]);
      expect(second.pending).toEqual({ runs: 0, exams: 0 });
    } finally {
      setHook(null);
    }
  });
});

describe("2S2 — 규칙 판이 다른 두 코드가 번갈아 읽는다", () => {
  it("판마다 결과 줄이 따로 있어 서로 갈아 끼우지 않는다 — 두 번째 차례부터는 둘 다 꾸러미를 펴지 않는다", async () => {
    const older = service(101);
    const newer = service(102);
    const w = watch();
    try {
      await older.classSignals(TEACHER, CLASS, {});
      await newer.classSignals(TEACHER, CLASS, {});
      expect(w.packetReads.flat().sort()).toEqual(
        [...runs, ...runs, examId, examId].sort(),
      );
      w.packetReads.length = 0;
      for (let i = 0; i < 2; i++) {
        await older.classSignals(TEACHER, CLASS, {});
        await newer.classSignals(TEACHER, CLASS, {});
      }
      expect(w.packetReads).toEqual([]);
    } finally {
      setHook(null);
    }
    const rows = await pg.query<{ rules_version: number }>(
      `SELECT rules_version FROM english_listening_practice_signal_result
       WHERE target_id = $1 AND rules_version IN (101, 102) ORDER BY rules_version`,
      [runs[0]],
    );
    expect(rows.rows).toEqual([{ rules_version: 101 }, { rules_version: 102 }]);
  });
});

describe("2S4 — 결과가 다 찬 반 읽기의 질의 수는 학생 수와 무관", () => {
  it("학생 셋이나 하나나 질의 여섯(판 · 실전마다 머리 · 합 · 결과) · 응답은 학생 읽기와 같다", async () => {
    const three = service(201);
    const one = service(201, {
      classStudents: async () => [STUDENTS[2]!],
    });
    await three.classSignals(TEACHER, CLASS, {});
    const w = watch();
    let threeOut: Awaited<ReturnType<typeof three.classSignals>>;
    let oneOut: Awaited<ReturnType<typeof one.classSignals>>;
    try {
      threeOut = await three.classSignals(TEACHER, CLASS, {});
      const threeQueries = w.all.n;
      w.all.n = 0;
      oneOut = await one.classSignals(TEACHER, CLASS, {});
      expect(threeQueries).toBe(6);
      expect(w.all.n).toBe(6);
      expect(w.packetReads).toEqual([]);
    } finally {
      setHook(null);
    }
    // 반 읽기의 학생 줄은 그 학생의 기간 읽기와 같다(묶어 읽어도 학생이 섞이지 않는다)
    for (const row of threeOut.students) {
      const alone = await three.studentSignals(TEACHER, row.student.id, {});
      expect(row.summary).toEqual(alone.summary);
    }
    expect(oneOut.students[0]!.summary).toEqual(threeOut.students[2]!.summary);
  });
});
