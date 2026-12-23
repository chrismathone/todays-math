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
 *  - 3차: 3S2 같은 규칙 판의 줄 갈아 끼우기 · 3F2 문항 문맥은 연 세트 판 · 3F1 규칙 지문이 열쇠 · 3S1 판 609 에서도 질의 여섯(맨 끝).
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
      branchName: async () => null,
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
  // 혼자 연습 · 실전을 연 판 — 운영의 학생은 배정된 숙제만(원장님 2026-12-22)
  selfPractice: true,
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

describe("2S2 · 4S2 — 규칙 판이 다른 두 코드가 번갈아 읽는다", () => {
  it("값은 늘 제 규칙의 것 · 쓰는 쪽이 같은 판의 다른 규칙 줄을 지운다(판마다 한 줄) — 번갈아 읽으면 매번 다시 계산한다", async () => {
    const older = service(101);
    const newer = service(102);
    const w = watch();
    let a: Awaited<ReturnType<typeof older.classSignals>>;
    let b: Awaited<ReturnType<typeof older.classSignals>>;
    try {
      a = await older.classSignals(TEACHER, CLASS, {});
      await newer.classSignals(TEACHER, CLASS, {});
      w.packetReads.length = 0;
      b = await older.classSignals(TEACHER, CLASS, {});
      // 4S2 의 값 — 남이 지운 줄이라 다시 편다(규칙 판을 올린 배포 · 미리보기가 겹치는 동안만)
      expect(w.packetReads.flat().sort()).toEqual([...runs, examId].sort());
    } finally {
      setHook(null);
    }
    expect(b.students.map((s) => s.summary)).toEqual(
      a.students.map((s) => s.summary),
    );
    const rows = await pg.query<{ rules_version: number }>(
      `SELECT rules_version FROM english_listening_practice_signal_result
       WHERE target_id = $1 ORDER BY rules_version`,
      [runs[0]],
    );
    expect(rows.rows).toEqual([{ rules_version: 101 }]);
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

describe("3S2 — 같은 규칙 판의 줄 갈아 끼우기(3차 검토)", () => {
  it("결과가 찬 판에 새 꾸러미가 오면 다음 읽기가 한 번 펴서 갈아 끼우고, 그 뒤 읽기는 펴지 않는다(펴는 판 1 · 0 · 0)", async () => {
    const signals = service(301);
    await signals.classSignals(TEACHER, CLASS, {});
    const target = runs[0]!;
    tick(1);
    await signals.receive(
      session(STUDENTS[0]!.id),
      "run",
      target,
      packet("listen", 2, [
        { type: "play", t: 0 },
        { type: "end", t: 30_000 },
      ]),
      BYTES,
    );
    const w = watch();
    const opened: number[] = [];
    try {
      for (let i = 0; i < 3; i++) {
        w.packetReads.length = 0;
        await signals.classSignals(TEACHER, CLASS, {});
        opened.push(w.packetReads.flat().filter((id) => id === target).length);
      }
    } finally {
      setHook(null);
    }
    expect(opened).toEqual([1, 0, 0]);
    const rows = await pg.query<{ packets: number; bytes: number }>(
      `SELECT packets, bytes FROM english_listening_practice_signal_result
       WHERE target_id = $1 AND rules_version = 301`,
      [target],
    );
    expect(rows.rows).toEqual([{ packets: 2, bytes: 2 * BYTES }]);
  });
});

describe("3F2 — 문항 문맥은 판을 연 세트 판에서(3차 검토)", () => {
  it("판을 연 뒤 세트가 고쳐져 판이 올라도 옛 판의 결과는 연 판의 유형으로 계산된다", async () => {
    const edited = memoryPracticeCatalog([SET]);
    edited.publish({
      ...SET,
      items: SET.items.map((i, n) => (n === 0 ? { ...i, type: "gist" } : i)),
    });
    const signals = service(401, { catalog: edited });
    await signals.studentSignals(TEACHER, STUDENTS[0]!.id, {});
    const rows = await pg.query<{ result: { type: string; number: number } }>(
      `SELECT result FROM english_listening_practice_signal_result
       WHERE target_id = $1 AND rules_version = 401`,
      [runs[0]],
    );
    expect(rows.rows).toHaveLength(1);
    expect(rows.rows[0]!.result).toMatchObject({
      type: "reply",
      number: 1,
      context: "ok",
    });
  });
});

describe("3F1 — 규칙 지문이 결과 캐시의 열쇠(3차 검토)", () => {
  it("같은 규칙 판 번호라도 지문이 다르면 서로의 줄을 읽지 않고 다시 계산한다 · 같은 판에 남는 줄은 마지막에 쓴 지문 하나(4S2)", async () => {
    const a = service(601, { rulesDigest: "a".repeat(64) });
    const b = service(601, { rulesDigest: "b".repeat(64) });
    const w = watch();
    try {
      await a.classSignals(TEACHER, CLASS, {});
      expect(w.packetReads.flat().sort()).toEqual([...runs, examId].sort());
      w.packetReads.length = 0;
      await b.classSignals(TEACHER, CLASS, {});
      expect(w.packetReads.flat().sort()).toEqual([...runs, examId].sort());
      w.packetReads.length = 0;
      await b.classSignals(TEACHER, CLASS, {});
      expect(w.packetReads).toEqual([]);
    } finally {
      setHook(null);
    }
    const rows = await pg.query<{ rules_digest: string }>(
      `SELECT rules_digest FROM english_listening_practice_signal_result
       WHERE target_id = $1 ORDER BY rules_digest`,
      [runs[0]],
    );
    expect(rows.rows.map((r) => r.rules_digest[0])).toEqual(["b"]);
  });
});

describe("4S2 — 옛 결과 줄은 지우고 원 기록은 그대로(4차 검토)", () => {
  it("규칙 지문이 셋 바뀌어도 판마다 결과 줄은 하나 · 꾸러미 · 판 · 실전 줄 수는 그대로", async () => {
    const counts = async () =>
      (
        await pg.query<{ signals: number; runs: number; exams: number }>(
          `SELECT (SELECT count(*)::int FROM english_listening_practice_signal) AS signals,
                  (SELECT count(*)::int FROM english_listening_practice_run) AS runs,
                  (SELECT count(*)::int FROM english_listening_practice_exam) AS exams`,
        )
      ).rows[0]!;
    const before = await counts();
    for (const d of ["c", "d", "e"])
      await service(701, { rulesDigest: d.repeat(64) }).classSignals(
        TEACHER,
        CLASS,
        {},
      );
    expect(await counts()).toEqual(before);
    const rows = await pg.query<{ target_id: string; n: number }>(
      `SELECT target_id::text, count(*)::int AS n FROM english_listening_practice_signal_result
       GROUP BY target_id HAVING count(*) > 1`,
    );
    expect(rows.rows).toEqual([]);
    const total = await pg.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM english_listening_practice_signal_result
       WHERE rules_version = 701 AND rules_digest = $1`,
      ["e".repeat(64)],
    );
    expect(total.rows[0]!.n).toBe(runs.length + 1);
    // 5S1 — 지우기는 «쓴 판»만이다: 학생 한 명을 다른 지문으로 읽어도 다른 학생 판의 줄은 그대로(변이 D1 «판 조건 뺌»을 문다)
    await service(701, { rulesDigest: "f".repeat(64) }).studentSignals(
      TEACHER,
      STUDENTS[0]!.id,
      {},
    );
    const left = await pg.query<{ target_id: string; d: string }>(
      `SELECT target_id::text, left(rules_digest, 1) AS d FROM english_listening_practice_signal_result
       WHERE target_id = ANY($1::uuid[]) ORDER BY target_id`,
      [[...runs.slice(3), examId]],
    );
    expect(left.rows.map((r) => r.d)).toEqual(
      Array(runs.length - 3 + 1).fill("e"),
    );
  });
});

describe("5S2 — 결과 캐시 쓰기가 던져도 읽기는 셈한 값을 낸다(5차 검토)", () => {
  it("쓰기가 던지는 db — 반 읽기는 성공 · 값은 정상 읽기와 같다 · 실패는 남긴다", async () => {
    const normal = await service(801).classSignals(TEACHER, CLASS, {});
    const failing: typeof proxyDb = {
      query: (sql, values) =>
        /INSERT INTO english_listening_practice_signal_result/.test(sql)
          ? Promise.reject(new Error("deadlock detected"))
          : db.query(sql, values),
      transaction: (run) => db.transaction(run),
    };
    const seen: { message: string; info: unknown }[] = [];
    const out = await service(802, {
      db: failing,
      onCacheWriteError: (error, info) => {
        seen.push({ message: (error as Error).message, info });
      },
    }).classSignals(TEACHER, CLASS, {});
    expect(out.students).toEqual(normal.students);
    expect(out.pending).toEqual({ runs: 0, exams: 0 });
    expect(seen).toEqual([
      { message: "deadlock detected", info: { kind: "run", targets: 9 } },
      { message: "deadlock detected", info: { kind: "exam", targets: 1 } },
    ]);
    const rows = await pg.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM english_listening_practice_signal_result WHERE rules_version = 802`,
    );
    expect(rows.rows[0]!.n).toBe(0);
    // 남기기가 던져도 읽기는 성공한다
    const again = await service(803, {
      db: failing,
      onCacheWriteError: () => {
        throw new Error("오류 기록 실패");
      },
    }).classSignals(TEACHER, CLASS, {});
    expect(again.students).toEqual(normal.students);
  });
});

/** 🔴 맨 끝에 둔다 — 판 줄을 600 개 불려 넣어 위 시험들의 장면을 바꾼다 */
describe("3S1 — 반 읽기의 질의 수는 판 수와도 무관(3차 검토)", () => {
  it("판 609(학생 셋) · 결과가 다 찬 반 읽기는 질의 여섯 — 판 200 마다 늘지 않는다", async () => {
    // 끝난 판으로 복제한다(열린 혼자 연습 판은 학생 · 문항마다 하나)
    await pg.query(
      `INSERT INTO english_listening_practice_run
         (id, student_id, owner_id, branch_id, set_id, item_id, set_version, revision, state, phase, started_at, finished_at)
       SELECT gen_random_uuid(), r.student_id, r.owner_id, r.branch_id, r.set_id, r.item_id, r.set_version, r.revision,
              r.state, 'done', r.started_at, r.started_at
       FROM english_listening_practice_run r, generate_series(1, 200)
       WHERE r.id = ANY($1::uuid[])`,
      [runs.slice(0, 3)],
    );
    const n = await pg.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM english_listening_practice_run`,
    );
    expect(n.rows[0]!.n).toBe(609);
    const signals = service(501);
    await signals.classSignals(TEACHER, CLASS, {});
    const w = watch();
    let out: Awaited<ReturnType<typeof signals.classSignals>>;
    try {
      out = await signals.classSignals(TEACHER, CLASS, {});
    } finally {
      setHook(null);
    }
    expect(w.all.n).toBe(6);
    expect(w.packetReads).toEqual([]);
    expect(out.students.map((s) => s.summary.runs.opened)).toEqual([603, 3, 3]);
  });
});
