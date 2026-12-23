// @vitest-environment node
/**
 * 듣기평가 연습 신호 — 원 기록을 지우지 않고 쌓는다(원장님 2026-12-11 «누적해서 계속 쌓아가야함»). 오래 쌓여도 버티는가:
 *  (가) 교사 읽기가 실제로 보내는 질의 글을 가로채 `EXPLAIN` 에 넣어, 학생 · 기간 · 세트로 읽는 길이 색인을 타는지 본다
 *      (`enable_seqscan = off` — 작은 표에서도 «쓸 수 있는 색인»이 무엇인지 드러나게).
 *  (나) 보통 문항 판 하나의 꾸러미(화면 기록기로 만든 것)를 쌓아 디스크 크기를 잰다 — `pg_column_size`(jsonb · TOAST 압축 뒤)
 *      · 표 · 색인. `SIGNAL_SIZE_REPORT=1` 이면 잰 값을 찍는다(보고서 signals.md §3.3 의 숫자가 이것이다).
 */
import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  practiceSignalBytes,
  practiceSignalPacketSchema,
  type PracticeSignalPacket,
} from "@/contracts/listeningPracticeSignals.contract";
import { PracticeSignalRecorder } from "@/components/learn/english-listening/practice/signalRecorder";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import {
  createPracticeService,
  type PracticeAccess,
} from "@/lib/english/listening/practice/service";
import { createSignalService } from "@/lib/english/listening/practice/signals/service";
import {
  countSignals,
  findSignalTarget,
  insertSignal,
} from "@/lib/english/listening/practice/signals/store";
import type { PracticeDatabase } from "@/lib/english/listening/practice/store";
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
const S1 = uuid(11);
const S2 = uuid(12);
const COPIES = 150;

let pg: PGlite;
let db: PracticeDatabase;
let setHook: (hook: QueryHook | null) => void;
let ids = 30_000;
const clock = Date.parse("2026-12-14T01:00:00.000Z");
const access: PracticeAccess = {
  teacher: async (userId) => ({
    viewer: { id: userId, branchId: BRANCH },
    classStudentIds: async () => null,
    branchName: async () => null,
    students: async (wanted) =>
      wanted.map((id) => ({ id, name: id === S1 ? "가온" : "나래" })),
  }),
  student: async (s) => ({
    studentId: s.studentId,
    ownerId: TEACHER,
    branchId: BRANCH,
    grade: "middle2",
  }),
};
const proxy: PracticeDatabase = {
  query: (sql, values) => db.query(sql, values),
  transaction: (run) => db.transaction(run),
};
const catalog = memoryPracticeCatalog([SET]);
const practice = createPracticeService({
  db: proxy,
  access,
  catalog,
  now: () => new Date(clock),
  newId: () => uuid(ids++),
  // 혼자 연습 · 실전을 연 판 — 운영의 학생은 배정된 숙제만(원장님 2026-12-22)
  selfPractice: true,
});
const signals = createSignalService({
  db: proxy,
  access,
  classStudents: async () => [
    { id: S1, name: "가온" },
    { id: S2, name: "나래" },
  ],
  catalog,
  now: () => new Date(clock),
  newId: () => uuid(ids++),
});

/** 보통 문항 판 하나 — 듣기 → 틀림 → 다시 듣기 → 둘째 답 → 기본형 받아쓰기 세 문장 → 나가기(화면 기록기가 자른 그대로) */
function typicalRun(): PracticeSignalPacket[] {
  let now = 0;
  const bodies: string[] = [];
  const r = new PracticeSignalRecorder({
    url: "/x",
    now: () => now,
    wall: () => clock + now,
    newId: () => crypto.randomUUID(),
    transport: {
      post: async (_url, body) => {
        bodies.push(body);
        return { result: "ok", status: 200 };
      },
      beacon: (_url, body) => {
        bodies.push(body);
        return true;
      },
    },
    schedule: () => {},
  });
  const at = (ms: number) => {
    now += ms;
  };
  r.record({ type: "open", nav: "navigate", resume: false });
  r.record({ type: "device", w: 390, h: 844, touch: true, kind: "phone" });
  r.record({ type: "input", via: "touch" });
  r.begin("listen", 1);
  at(300);
  r.record({ type: "play", delay: 140 });
  at(28_000);
  r.record({ type: "end" });
  r.begin("question", 1);
  at(2_400);
  r.record({ type: "choose", choice: 2 });
  at(1_800);
  r.record({ type: "choose", choice: 3 });
  at(900);
  r.record({ type: "confirm", choice: 3 });
  r.begin("practice", 1);
  for (let s = 0; s < 3; s++) {
    at(1_200);
    r.record({ type: "sentence", s });
    r.record({ type: "play", s, delay: 90 });
    at(2_600);
    r.record({ type: "end", s });
    if (s === 1) {
      r.record({ type: "translation", on: true });
      at(700);
      r.record({ type: "play", s, delay: 80 });
      at(2_600);
      r.record({ type: "end", s });
    }
  }
  at(1_500);
  r.record({ type: "back" });
  r.begin("question", 2);
  at(1_100);
  r.record({ type: "choose", choice: 2 });
  at(600);
  r.record({ type: "confirm", choice: 2 });
  r.begin("dictation", 1);
  r.record({ type: "input", via: "softkeyboard" });
  for (let s = 0; s < 3; s++) {
    r.record({ type: "dictStart", s, form: "basic" });
    r.record({ type: "play", s, delay: 70 });
    at(2_600);
    r.record({ type: "end", s });
    for (let k = 0; k < 20; k++) {
      at(k % 7 === 6 ? 1_900 : 330);
      const slot = Math.floor(k / 7);
      const pos = k % 7;
      if (k === 4 || k === 13) {
        r.record({ type: "key", s, slot, pos, ch: "p", ok: false, want: "b" });
        at(400);
        r.record({ type: "erase", s, slot, pos });
        at(300);
      }
      if (k === 10) {
        r.record({ type: "play", s, delay: 60 });
        at(2_600);
        r.record({ type: "end", s });
      }
      r.record({ type: "key", s, slot, pos, ch: "b", ok: true });
    }
    r.record({ type: "done", s });
  }
  r.begin("page", 0);
  at(800);
  r.record({ type: "hidden" });
  at(4_000);
  r.record({ type: "visible" });
  r.leave("exit");
  // 떠날 때 beacon 은 답을 못 받은 꾸러미를 같은 id 로 다시 보낸다 — 서버는 한 번으로 친다(꾸러미 id)
  const seen = new Set<string>();
  return bodies
    .map((b) => practiceSignalPacketSchema.parse(JSON.parse(b)))
    .filter((p) => !seen.has(p.packetId) && Boolean(seen.add(p.packetId)));
}

const runIds: string[] = [];
let typical: PracticeSignalPacket[] = [];
/** 첫 벌(첫 판 · S1)에 넣은 꾸러미 — 받기 시험이 같은 꾸러미를 다시 보내 «한 번»으로 끝나게(잰 양을 바꾸지 않는다) */
const stored: PracticeSignalPacket[] = [];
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
    students: [S1, S2],
  }));
  setHook = hook;
  await pg.exec(
    readFileSync("prisma/drafts/listening-practice-signal-table.sql", "utf8"),
  );
  for (const student of [S1, S2])
    for (const itemId of SET_ITEMS)
      runIds.push(
        (
          await practice.startRun(session(student), {
            setId: SET.setId,
            itemId,
            dictationForm: "basic",
          })
        ).runId,
      );
  typical = typicalRun();
  // 보통 판 COPIES 벌 — 꾸러미 id 만 새로 · 판 여섯에 돌려 담는다(크기는 판 수와 무관하다)
  for (let copy = 0; copy < COPIES; copy++) {
    const target = (await findSignalTarget(
      proxy,
      "run",
      runIds[copy % runIds.length]!,
    ))!;
    for (const packet of typical) {
      const fresh = { ...packet, packetId: crypto.randomUUID() };
      if (copy === 0) stored.push(fresh);
      await insertSignal(proxy, {
        id: crypto.randomUUID(),
        target,
        packet: fresh,
        bytes: practiceSignalBytes(JSON.stringify(fresh)),
        receivedAt: new Date(clock).toISOString(),
      });
    }
  }
  await pg.exec("ANALYZE");
});
afterAll(() => pg.close());

/** 교사 읽기 하나를 돌리며 신호 질의 글과 값을 가로챈다 */
async function capture(run: () => Promise<unknown>) {
  const seen: { sql: string; values: readonly unknown[] }[] = [];
  setHook(async (sql, values, next) => {
    if (
      /english_listening_practice_(signal|signal_result|run|exam)\b/.test(sql)
    )
      seen.push({ sql, values: values ?? [] });
    return next(sql, values);
  });
  try {
    await run();
  } finally {
    setHook(null);
  }
  return seen;
}
async function plan(sql: string, values: readonly unknown[]) {
  await pg.exec("SET enable_seqscan = off");
  try {
    const rows = await db.query<{ "QUERY PLAN": string }>(
      `EXPLAIN ${sql}`,
      values,
    );
    return rows.map((r) => r["QUERY PLAN"]).join("\n");
  } finally {
    await pg.exec("SET enable_seqscan = on");
  }
}
/**
 * 색인만 읽고 끝나는가 — 운영의 자동 VACUUM 이 가시성 지도를 채운 뒤처럼(이 시험의 표는 막 넣어 지도가 비어 계획기가 비트맵을
 * 고른다). 판 색인이 `bytes` 를 품지 않으면 여기서 «Index Only Scan» 이 나올 수 없다.
 */
async function indexOnlyPlan(sql: string, values: readonly unknown[]) {
  await pg.exec("VACUUM english_listening_practice_signal");
  await pg.exec("SET enable_bitmapscan = off");
  try {
    return await plan(sql, values);
  } finally {
    await pg.exec("SET enable_bitmapscan = on");
  }
}

describe("(가) 오래 쌓여도 — 읽는 길이 색인을 탄다", () => {
  it("학생 기간 읽기 — 판 · 실전은 (학생, 시작 시각) · 꾸러미는 판 id 로", async () => {
    const seen = await capture(() =>
      signals.studentSignals(TEACHER, S1, {
        from: "2026-12-01",
        to: "2026-12-14",
      }),
    );
    const runs = seen.find((q) =>
      /FROM english_listening_practice_run r/.test(q.sql),
    )!;
    const exams = seen.find((q) =>
      /FROM english_listening_practice_exam/.test(q.sql),
    )!;
    // 꾸러미 펴기 · 결과가 맞는지 보는 합(수 · 바이트) · 저장된 결과 — 셋 다 판 id 로(처음 읽기라 결과가 비어 꾸러미를 편다)
    const rows = seen.find(
      (q) =>
        /FROM english_listening_practice_signal s/.test(q.sql) &&
        q.sql.includes("s.packet"),
    )!;
    const totals = seen.find((q) => /GROUP BY s\.run_id/.test(q.sql))!;
    const results = seen.find((q) =>
      /FROM english_listening_practice_signal_result r/.test(q.sql),
    )!;
    expect(await plan(totals.sql, totals.values)).toMatch(
      /Index.*english_listening_practice_signal_run_idx/,
    );
    expect(await indexOnlyPlan(totals.sql, totals.values)).toMatch(
      /Index Only Scan using english_listening_practice_signal_run_idx/,
    );
    expect(await plan(results.sql, results.values)).toMatch(
      /Index.*english_listening_practice_signal_result_pkey/,
    );
    expect(await plan(runs.sql, runs.values)).toMatch(
      /Index.*english_listening_practice_run_student_started_idx[\s\S]*Index Cond: \(\(student_id = ANY[\s\S]*started_at >=/,
    );
    expect(await plan(exams.sql, exams.values)).toMatch(
      /Index.*english_listening_practice_exam_student_started_idx[\s\S]*Index Cond: \(\(student_id = ANY[\s\S]*started_at >=/,
    );
    expect(await plan(rows.sql, rows.values)).toMatch(
      /Index.*english_listening_practice_signal_run_idx/,
    );
  });

  it("학생 한 회차 — 판은 학생 색인으로 좁힌다(세트 색인 · 시작 시각 색인 어느 쪽이든) · 받기의 꾸러미 수 세기는 판 id 색인", async () => {
    const seen = await capture(() =>
      signals.studentRoundSignals(TEACHER, S1, SET.setId),
    );
    const runs = seen.find((q) =>
      /FROM english_listening_practice_run r/.test(q.sql),
    )!;
    const roundPlan = await plan(runs.sql, runs.values);
    expect(roundPlan).toMatch(
      /Index.*english_listening_practice_run_student_(set|started)_idx[\s\S]*Index Cond: \(\(?student_id = ANY/,
    );
    expect(roundPlan).not.toMatch(/Seq Scan/);
    // 받기 — 같은 꾸러미는 중복 열쇠로 먼저 거르고(세기 앞 · 검토 S3), 꾸러미 수 · 바이트 합은 판 색인만 읽는다(검토 F7)
    const dup = await capture(async () =>
      expect(
        await signals.receive(session(S1), "run", runIds[0]!, stored[0]!, 100),
      ).toEqual({ stored: false, duplicate: true }),
    );
    const known = dup.find((q) => q.sql.includes("s.packet_id = $2"))!;
    expect(await plan(known.sql, known.values)).toMatch(
      /Index.*english_listening_practice_signal_packet_key/,
    );
    expect(dup.some((q) => /count\(\*\)/.test(q.sql))).toBe(false);
    const count = await capture(() =>
      countSignals(db, { kind: "run", id: runIds[0]! }),
    );
    expect(await plan(count[0]!.sql, count[0]!.values)).toMatch(
      /Index.*english_listening_practice_signal_run_idx/,
    );
    expect(await indexOnlyPlan(count[0]!.sql, count[0]!.values)).toMatch(
      /Index Only Scan using english_listening_practice_signal_run_idx/,
    );
  });

  it("읽는 길에 없는 색인을 두지 않는다 — 신호 표의 색인은 셋(꾸러미 중복 · 판 · 실전)", async () => {
    const rows = await pg.query<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes WHERE tablename = 'english_listening_practice_signal' ORDER BY indexname`,
    );
    expect(rows.rows.map((r) => r.indexname)).toEqual([
      "english_listening_practice_signal_exam_idx",
      "english_listening_practice_signal_packet_key",
      "english_listening_practice_signal_pkey",
      "english_listening_practice_signal_run_idx",
    ]);
  });
});

describe("(나) 디스크 크기 — 보통 판 하나", () => {
  it("꾸러미 글 크기 · jsonb 크기 · 표와 색인을 잰다", async () => {
    const [m] = (
      await pg.query<{
        packets: number;
        text_bytes: number;
        jsonb_bytes: number;
        compressed: number;
        heap: number;
        table: number;
        indexes: number;
        total: number;
      }>(
        `SELECT count(*)::int AS packets, sum(bytes)::int AS text_bytes,
           sum(pg_column_size(packet))::int AS jsonb_bytes,
           count(*) FILTER (WHERE pg_column_size(packet) < octet_length(packet::text))::int AS compressed,
           pg_relation_size('english_listening_practice_signal')::int AS heap,
           pg_table_size('english_listening_practice_signal')::int AS table,
           pg_indexes_size('english_listening_practice_signal')::int AS indexes,
           pg_total_relation_size('english_listening_practice_signal')::int AS total
         FROM english_listening_practice_signal`,
      )
    ).rows;
    const runs = COPIES;
    const perRun = {
      packets: m!.packets / runs,
      text: Math.round(m!.text_bytes / runs),
      jsonb: Math.round(m!.jsonb_bytes / runs),
      table: Math.round(m!.table / runs),
      indexes: Math.round(m!.indexes / runs),
      total: Math.round(m!.total / runs),
    };
    if (process.env.SIGNAL_SIZE_REPORT)
      console.log(
        JSON.stringify({
          packetsPerRun: typical.length,
          packetBytes: typical.map((p) =>
            practiceSignalBytes(JSON.stringify(p)),
          ),
          eventsPerRun: typical.reduce((n, p) => n + p.events.length, 0),
          measured: m,
          perRun,
        }),
      );
    expect(m!.packets).toBe(COPIES * typical.length);
    // 보통 판 하나가 디스크(표 + 색인)에서 차지하는 몫 — 잰 값(보고서 §3.3)에 넉넉한 여유. 색인 · 칸을 더해 크게 늘면 운다
    expect(perRun.total).toBeLessThan(16 * 1024);
  });

  it("판마다의 계산 결과 한 줄(검토 F6) — 꾸러미보다 훨씬 작다", async () => {
    // (가)의 교사 읽기가 1번 학생의 판 결과를 채웠다(읽으며 채움)
    const [r] = (
      await pg.query<{
        rows: number;
        result_bytes: number;
        total: number;
      }>(
        `SELECT count(*)::int AS rows, COALESCE(sum(pg_column_size(result)), 0)::int AS result_bytes,
           pg_total_relation_size('english_listening_practice_signal_result')::int AS total
         FROM english_listening_practice_signal_result`,
      )
    ).rows;
    if (process.env.SIGNAL_SIZE_REPORT)
      console.log(
        JSON.stringify({
          resultRows: r!.rows,
          resultBytesPerRow: Math.round(r!.result_bytes / r!.rows),
          totalPerRow: Math.round(r!.total / r!.rows),
        }),
      );
    expect(r!.rows).toBeGreaterThan(0);
    // 보통 판 하나의 결과 jsonb — 꾸러미(판 하나 ≈ 9 KiB)보다 작아야 반 읽기가 이 표만 읽는 뜻이 있다
    expect(r!.result_bytes / r!.rows).toBeLessThan(6 * 1024);
  });

  it("큰 꾸러미(48 KiB 가까이)는 TOAST 가 눌러 담는다", async () => {
    let now = 0;
    const bodies: string[] = [];
    const r = new PracticeSignalRecorder({
      url: "/x",
      now: () => now,
      wall: () => clock,
      newId: () => crypto.randomUUID(),
      transport: {
        post: async (_url, body) => {
          bodies.push(body);
          return { result: "ok", status: 200 };
        },
        beacon: () => true,
      },
      schedule: () => {},
      maxAgeMs: 10 * 60_000,
    });
    r.begin("dictation", 1);
    for (let i = 0; i < 1_400; i++) {
      now += 40;
      r.record({
        type: "key",
        s: 4,
        slot: i % 60,
        pos: i % 9,
        ch: "e",
        ok: i % 5 !== 0,
        ...(i % 5 === 0 ? { want: "a" } : {}),
      });
    }
    r.flush();
    await Promise.resolve();
    const big = practiceSignalPacketSchema.parse(JSON.parse(bodies[0]!));
    const bytes = practiceSignalBytes(bodies[0]!);
    expect(bytes).toBeGreaterThan(40 * 1024);
    const target = (await findSignalTarget(proxy, "run", runIds[1]!))!;
    await insertSignal(proxy, {
      id: crypto.randomUUID(),
      target,
      packet: big,
      bytes,
      receivedAt: new Date(clock).toISOString(),
    });
    const [row] = (
      await pg.query<{ stored: number }>(
        `SELECT pg_column_size(packet)::int AS stored FROM english_listening_practice_signal WHERE packet_id = $1::uuid`,
        [big.packetId],
      )
    ).rows;
    if (process.env.SIGNAL_SIZE_REPORT)
      console.log(JSON.stringify({ bigText: bytes, bigStored: row!.stored }));
    expect(row!.stored).toBeLessThan(bytes / 2);
  });
});
