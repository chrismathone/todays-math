// @vitest-environment node
/**
 * 듣기평가 연습 신호 — 받기 · 교사 읽기 · 받는 길의 본문 상한(D-166 · listen-signals). 연습 표 초안과 신호 표 초안을 PGlite 에
 * 그대로 적용하고 Prisma 6 의 매개변수 형을 흉내 낸다(교훈 2026-11-25). 판 · 실전은 연습 서비스로 진짜로 연다.
 * 남의 판 거절 · 중복 꾸러미 · 끝난 판 5분 · 걸음 맞대기 · 꾸러미 수 상한 · 교사 범위 · 차례 값 걷기 · 본문 상한 = 계약 상수.
 */
import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  PRACTICE_SIGNAL_LATE_MS,
  PRACTICE_SIGNAL_MAX_PACKETS,
  PRACTICE_SIGNAL_PACKET_MAX_BYTES,
  type PracticeSignalPacketInput,
  practiceSignalPacketSchema,
} from "@/contracts/listeningPracticeSignals.contract";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import {
  createPracticeService,
  type PracticeAccess,
} from "@/lib/english/listening/practice/service";
import { createSignalService } from "@/lib/english/listening/practice/signals/service";
import {
  handleSignalHttp,
  signalHandler,
} from "@/lib/english/listening/practice/signals/http";
import {
  handlePracticeHttp,
  type PracticeHttpDeps,
  type PracticeSignalHandler,
} from "@/lib/english/listening/practice/http";
import {
  PracticeError,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";
import {
  practicePglite,
  rejects,
  SET,
  SET_ITEMS,
  studentSession as session,
  uuid,
  type QueryHook,
} from "../helpers/listeningPracticeFixture";

const TEACHER = uuid(1);
const OTHER_TEACHER = uuid(2);
const BRANCH = uuid(3);
const CLASS = uuid(4);
const S1 = uuid(11);
const S2 = uuid(12);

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
    if (userId !== TEACHER && userId !== OTHER_TEACHER)
      throw new PracticeError(404, "NOT_FOUND", "없음");
    const mine = userId === TEACHER;
    return {
      viewer: { id: userId, branchId: BRANCH },
      classStudentIds: async () => null,
      students: async (wanted) =>
        mine
          ? wanted
              .filter((id) => id === S1 || id === S2)
              .map((id) => ({ id, name: id === S1 ? "가온" : "나래" }))
          : [],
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
const signals = createSignalService({
  db: proxyDb,
  access,
  classStudents: async (viewer, classId) =>
    viewer.id === TEACHER && classId === CLASS
      ? [
          { id: S1, name: "가온" },
          { id: S2, name: "나래" },
        ]
      : [],
  catalog,
  now: () => new Date(clock),
  newId: () => uuid(ids++),
});

let packetNo = 0;
function packet(
  step: PracticeSignalPacketInput["step"],
  round: number,
  events: PracticeSignalPacketInput["events"],
  over: Partial<PracticeSignalPacketInput> = {},
) {
  return practiceSignalPacketSchema.parse({
    v: 1,
    packetId: uuid(800_000 + ++packetNo),
    session: uuid(799_000),
    seq: packetNo,
    step,
    round,
    sentT: events.reduce((m, e) => Math.max(m, e.t), 0),
    sentAt: clock,
    events,
    ...over,
  });
}

let runId = "";
beforeAll(async () => {
  let hook: (next: QueryHook | null) => void;
  ({
    pg,
    db,
    setHook: hook,
  } = await practicePglite({
    users: [TEACHER, OTHER_TEACHER],
    branches: [BRANCH],
    classes: [CLASS],
    students: [S1, S2],
  }));
  setHook = hook;
  await pg.exec(
    readFileSync("prisma/drafts/listening-practice-signal-table.sql", "utf8"),
  );
  runId = (
    await practice.startRun(session(S1), {
      setId: SET.setId,
      itemId: SET_ITEMS[0]!,
      dictationForm: "advanced",
    })
  ).runId;
});
afterAll(() => pg.close());

describe("받기 — 판 주인 · 중복 · 걸음", () => {
  it("판 주인의 꾸러미를 넣는다 · 같은 꾸러미는 두 번째에 duplicate", async () => {
    const p = packet("listen", 1, [
      { type: "play", t: 100 },
      { type: "end", t: 30_100 },
    ]);
    expect(await signals.receive(session(S1), "run", runId, p, 300)).toEqual({
      stored: true,
      duplicate: false,
    });
    expect(await signals.receive(session(S1), "run", runId, p, 300)).toEqual({
      stored: false,
      duplicate: true,
    });
    const rows = await pg.query<{
      n: number;
      set_version: number;
      run_revision: number;
      item_id: string;
      step: string;
    }>(
      `SELECT count(*)::int AS n, max(set_version) AS set_version, max(run_revision) AS run_revision,
         max(item_id::text) AS item_id, max(step) AS step
       FROM english_listening_practice_signal WHERE run_id = $1`,
      [runId],
    );
    expect(rows.rows[0]).toEqual({
      n: 1,
      set_version: 1,
      run_revision: 1,
      item_id: SET_ITEMS[0],
      step: "listen",
    });
  });

  it("🔴 남의 판 · 없는 판은 404 — 아무것도 넣지 않는다", async () => {
    const p = packet("listen", 1, [{ type: "play", t: 1 }]);
    await rejects(
      signals.receive(session(S2), "run", runId, p, 50),
      404,
      "NOT_FOUND",
    );
    await rejects(
      signals.receive(session(S1), "run", uuid(4242), p, 50),
      404,
      "NOT_FOUND",
    );
    // 판 id 를 실전 자리로 보내도 없다
    await rejects(
      signals.receive(
        session(S1),
        "exam",
        runId,
        packet("exam", 0, [{ type: "shown", t: 1 }]),
        50,
      ),
      404,
      "NOT_FOUND",
    );
    const rows = await pg.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM english_listening_practice_signal WHERE student_id = $1",
      [S2],
    );
    expect(rows.rows[0]!.n).toBe(0);
  });

  it("문항 판에 실전 걸음은 400", async () => {
    await rejects(
      signals.receive(
        session(S1),
        "run",
        runId,
        packet("exam", 0, [{ type: "shown", t: 1 }]),
        50,
      ),
      400,
      "VALIDATION_ERROR",
    );
  });

  it("판 하나의 꾸러미 수 상한 — 닿으면 409 SIGNAL_FULL", async () => {
    setHook(async (sql, values, next) =>
      sql.includes("count(*)::int AS n FROM english_listening_practice_signal")
        ? [{ n: PRACTICE_SIGNAL_MAX_PACKETS }]
        : next(sql, values),
    );
    try {
      await rejects(
        signals.receive(
          session(S1),
          "run",
          runId,
          packet("listen", 1, [{ type: "play", t: 1 }]),
          50,
        ),
        409,
        "SIGNAL_FULL",
      );
    } finally {
      setHook(null);
    }
  });
});

describe("받기 — 끝난 판은 5분까지", () => {
  it("판을 끝내고 5분 안 꾸러미는 받고, 넘으면 409 SIGNAL_CLOSED", async () => {
    let v = await practice.getRun(session(S1), runId);
    tick(30);
    v = await practice.runCommand(session(S1), runId, {
      revision: v.revision,
      event: { type: "listened" },
    });
    v = await practice.runCommand(session(S1), runId, {
      revision: v.revision,
      event: { type: "answer", choice: 2 },
    });
    v = await practice.runCommand(session(S1), runId, {
      revision: v.revision,
      event: {
        type: "dictation",
        form: "advanced",
        sentences: [0, 1, 2].map((index) => ({ index, skipped: true })),
      },
    });
    expect(v.phase).toBe("done");
    tick(PRACTICE_SIGNAL_LATE_MS / 1000 - 1);
    const last = packet("page", 0, [{ type: "leave", t: 90_000, via: "exit" }]);
    expect(
      (await signals.receive(session(S1), "run", runId, last, 60)).stored,
    ).toBe(true);
    tick(2);
    await rejects(
      signals.receive(
        session(S1),
        "run",
        runId,
        packet("page", 0, [{ type: "visible", t: 91_000 }]),
        60,
      ),
      409,
      "SIGNAL_CLOSED",
    );
  });
});

describe("실전 — 꾸러미 받기 · 시간으로 끝난 실전", () => {
  it("실전 걸음 · 화면 꾸러미만 받는다 · 시각으로 끝난 실전도 5분 뒤 닫힌다", async () => {
    const exam = await practice.startExam(session(S1), SET.setId);
    const examId = exam.examId as string;
    expect(
      (
        await signals.receive(
          session(S1),
          "exam",
          examId,
          packet("exam", 0, [
            { type: "shown", t: 0 },
            { type: "play", t: 1_000, delay: 120 },
          ]),
          120,
        )
      ).stored,
    ).toBe(true);
    await rejects(
      signals.receive(
        session(S1),
        "exam",
        examId,
        packet("question", 1, [{ type: "choose", t: 1, choice: 1 }]),
        50,
      ),
      400,
      "VALIDATION_ERROR",
    );
    // 학생이 창을 닫았다 — 서버가 시각으로 넘겨 끝낸 뒤 5분이 지나면 닫힌다
    tick(3 * 60 + 6 * 60);
    await rejects(
      signals.receive(
        session(S1),
        "exam",
        examId,
        packet("page", 0, [{ type: "visible", t: 2_000 }]),
        50,
      ),
      409,
      "SIGNAL_CLOSED",
    );
  });
});

describe("교사 읽기", () => {
  it("학생 기간 지표 — 꾸러미에서 다시 계산 · 🔴 취약 낱말에 차례 값이 없다", async () => {
    const out = await signals.studentSignals(TEACHER, S1, {});
    expect(out.student).toEqual({ id: S1, name: "가온" });
    expect(out.period).toEqual({ from: "2026-11-15", to: "2026-12-14" });
    expect(out.summary.runs).toMatchObject({
      opened: 1,
      finished: 1,
      completion: 100,
    });
    expect(out.summary.exams.opened).toBe(1);
    expect(JSON.stringify(out)).not.toContain("priority");
  });

  it("🔴 범위 밖 교사 · 기간 확인", async () => {
    await rejects(
      signals.studentSignals(OTHER_TEACHER, S1, {}),
      404,
      "NOT_FOUND",
    );
    await rejects(
      signals.studentSignals(TEACHER, S1, { from: "2026-12-01" }),
      400,
      "VALIDATION_ERROR",
    );
    await rejects(
      signals.studentSignals(TEACHER, S1, {
        from: "2026-01-01",
        to: "2026-12-14",
      }),
      400,
      "VALIDATION_ERROR",
    );
    await rejects(
      signals.classSignals(TEACHER, uuid(4343), {}),
      404,
      "NOT_FOUND",
    );
    await rejects(
      signals.classSignals(OTHER_TEACHER, CLASS, {}),
      404,
      "NOT_FOUND",
    );
    await rejects(
      signals.classSignals(TEACHER, CLASS, {
        from: "2026-11-01",
        to: "2026-12-14",
      }),
      400,
      "VALIDATION_ERROR",
    );
  });

  it("반 — 학생마다 · 반의 취약 낱말 · 취약 유형", async () => {
    const out = await signals.classSignals(TEACHER, CLASS, {});
    expect(out.students.map((s) => s.student.name)).toEqual(["가온", "나래"]);
    expect(out.students[1]!.summary.runs.opened).toBe(0);
    expect(JSON.stringify(out)).not.toContain("priority");
  });

  it("학생 한 회차 — 판마다 자세히(세트 판의 정답 · 유형으로)", async () => {
    const out = await signals.studentRoundSignals(TEACHER, S1, SET.setId);
    expect(out.runs).toHaveLength(1);
    expect(out.runs[0]).toMatchObject({
      runId,
      type: "reply",
      number: 1,
      finished: true,
      listen: { plays: 1, ended: true },
    });
    expect(out.runs[0]!.page.leave).toEqual({
      via: "exit",
      step: "page",
      round: 0,
    });
    expect(out.exams).toHaveLength(1);
    expect(out.exams[0]!.steps[0]!.playDelay).toBe(120);
    await rejects(
      signals.studentRoundSignals(TEACHER, S1, uuid(9898)),
      404,
      "NOT_FOUND",
    );
  });
});

describe("받는 길 — 본문 상한은 계약 상수 하나", () => {
  const deps = {
    service: signals,
    enabled: () => true,
    sameOrigin: () => true,
  };
  const post = (body: string, headers: Record<string, string> = {}) =>
    handleSignalHttp(
      new Request(
        `https://x.test/api/english/learn/listening/practice/runs/${runId}/signals`,
        {
          method: "POST",
          body,
          headers,
        },
      ),
      { kind: "receive", target: "run", id: runId },
      { kind: "student", session: session(S1) },
      deps,
    );

  it("🔴 상한 + 1 바이트는 413 · 상한 그대로는 본문을 읽는다(400 — JSON 아님)", async () => {
    expect(
      (await post("x".repeat(PRACTICE_SIGNAL_PACKET_MAX_BYTES + 1))).status,
    ).toBe(413);
    expect(
      (await post("x".repeat(PRACTICE_SIGNAL_PACKET_MAX_BYTES))).status,
    ).toBe(400);
    // 한글 한 자는 3 바이트 — 글자 수가 아니라 바이트로 잰다
    expect(
      (await post("가".repeat(PRACTICE_SIGNAL_PACKET_MAX_BYTES / 3 + 1)))
        .status,
    ).toBe(413);
    expect(
      (
        await post("{}", {
          "content-length": String(PRACTICE_SIGNAL_PACKET_MAX_BYTES + 1),
        })
      ).status,
    ).toBe(413);
  });

  it("beacon 의 글 형(text/plain) 본문도 JSON 으로 읽는다 · 교사 · 꺼진 스위치 · 다른 사이트", async () => {
    // 열린 판 하나(2번 문항) — 앞 판은 끝난 지 5분이 넘었다
    const open = (
      await practice.startRun(session(S1), {
        setId: SET.setId,
        itemId: SET_ITEMS[1]!,
        dictationForm: "basic",
      })
    ).runId;
    const body = JSON.stringify(
      packet("page", 0, [{ type: "hidden", t: 95_000 }]),
    );
    const ok = await handleSignalHttp(
      new Request(
        `https://x.test/api/english/learn/listening/practice/runs/${open}/signals`,
        {
          method: "POST",
          body,
          headers: { "content-type": "text/plain;charset=UTF-8" },
        },
      ),
      { kind: "receive", target: "run", id: open },
      { kind: "student", session: session(S1) },
      deps,
    );
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ stored: true, duplicate: false });
    expect((await post(body)).status).toBe(409); // 끝난 지 오래된 판(1번)
    const asTeacher = await handleSignalHttp(
      new Request("https://x.test/a", { method: "POST", body }),
      { kind: "receive", target: "run", id: runId },
      { kind: "teacher", userId: TEACHER },
      deps,
    );
    expect(asTeacher.status).toBe(404);
    const off = await handleSignalHttp(
      new Request("https://x.test/a", { method: "POST", body }),
      { kind: "receive", target: "run", id: runId },
      { kind: "student", session: session(S1) },
      { ...deps, enabled: () => false },
    );
    expect(off.status).toBe(404);
    const cross = await handleSignalHttp(
      new Request("https://x.test/a", { method: "POST", body }),
      { kind: "receive", target: "run", id: runId },
      { kind: "student", session: session(S1) },
      { ...deps, sameOrigin: () => false },
    );
    expect(cross.status).toBe(403);
  });

  it("연습 라우터의 학생 · 교사 경로 표가 신호 다섯 줄을 신호 쪽에 넘긴다 · 손잡이가 없으면 503", async () => {
    const open = (
      await practice.startRun(session(S2), {
        setId: SET.setId,
        itemId: SET_ITEMS[0]!,
        dictationForm: "basic",
      })
    ).runId;
    const body = JSON.stringify(packet("listen", 1, [{ type: "play", t: 10 }]));
    const base: PracticeHttpDeps = {
      service: practice,
      enabled: () => true,
      sameOrigin: () => true,
    };
    const real = { ...base, signals: signalHandler(deps) };
    const studentPost = (segments: string[], d: PracticeHttpDeps) =>
      handlePracticeHttp(
        new Request(
          `https://x.test/api/english/learn/listening/practice/${segments.join("/")}`,
          { method: "POST", body },
        ),
        segments,
        { kind: "student", session: session(S2) },
        d,
      );
    const teacherGet = (segments: string[], d: PracticeHttpDeps, query = "") =>
      handlePracticeHttp(
        new Request(
          `https://x.test/api/english/listening/practice/${segments.join("/")}${query}`,
        ),
        segments,
        { kind: "teacher", userId: TEACHER },
        d,
      );

    // 진짜 손잡이 — 받기는 저장 · 교사 읽기는 계산(쿼리는 신호 쪽이 본다)
    const res = await studentPost(["runs", open, "signals"], real);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ stored: true, duplicate: false });
    const period = await teacherGet(["students", S2, "signals"], real);
    expect(period.status).toBe(200);
    expect((await period.json()).student).toEqual({ id: S2, name: "나래" });
    expect(
      (await teacherGet(["students", S2, "signals"], real, "?x=1")).status,
    ).toBe(400);
    expect((await teacherGet(["classes", CLASS, "signals"], real)).status).toBe(
      200,
    );
    expect(
      (await teacherGet(["students", S2, "sets", SET.setId, "signals"], real))
        .status,
    ).toBe(200);

    // 줄마다 무엇을 넘기나 · uuid 가 아니면 신호 쪽에 닿지 않는다
    const seen: unknown[] = [];
    const spy: PracticeSignalHandler = async (_request, route, actor) => {
      seen.push([route, actor.kind]);
      return Response.json({});
    };
    const d = { ...base, signals: spy };
    await studentPost(["exams", uuid(7777), "signals"], d);
    await teacherGet(["students", uuid(7), "sets", uuid(8), "signals"], d);
    await teacherGet(["classes", uuid(9), "signals"], d);
    expect((await studentPost(["runs", "nope", "signals"], d)).status).toBe(
      404,
    );
    expect(seen).toEqual([
      [{ kind: "receive", target: "exam", id: uuid(7777) }, "student"],
      [{ kind: "round", studentId: uuid(7), setId: uuid(8) }, "teacher"],
      [{ kind: "class", classId: uuid(9) }, "teacher"],
    ]);
    // 학생은 교사 읽기 줄을, 교사는 받기 줄을 못 지난다(각자의 표에 없다)
    expect(
      (
        await handlePracticeHttp(
          new Request("https://x.test/a"),
          ["students", S2, "signals"],
          { kind: "student", session: session(S2) },
          d,
        )
      ).status,
    ).toBe(404);
    expect(seen).toHaveLength(3);
    expect((await studentPost(["runs", open, "signals"], base)).status).toBe(
      503,
    );
    expect((await teacherGet(["classes", CLASS, "signals"], base)).status).toBe(
      503,
    );
  });

  it("교사 읽기 길 — 모르는 쿼리는 400 · 학생은 404", async () => {
    const get = (url: string, actor: Parameters<typeof handleSignalHttp>[2]) =>
      handleSignalHttp(
        new Request(url),
        { kind: "student", studentId: S1 },
        actor,
        deps,
      );
    expect(
      (await get("https://x.test/a?x=1", { kind: "teacher", userId: TEACHER }))
        .status,
    ).toBe(400);
    const res = await get("https://x.test/a", {
      kind: "teacher",
      userId: TEACHER,
    });
    expect(res.status).toBe(200);
    expect(
      (await get("https://x.test/a", { kind: "student", session: session(S1) }))
        .status,
    ).toBe(404);
  });
});
