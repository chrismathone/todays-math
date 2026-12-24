// @vitest-environment node
/**
 * 에이와로 보내는 «지문 과제» 결과 통로(보강 계획 단계 3) — 실제 라우트 · 실제 서명 검증 · 실제 서비스로 돈다.
 * 지문 과제 표는 미적용 초안 SQL 을 PGlite 에 적용한 것이고(원시 SQL · Prisma 의 매개변수 형), 에이와 연결 · 반 · 학생은
 * 수학 통로의 시험(`managedTestResults.test.ts`)과 같은 메모리 대역(`managedRelationDb`)이다.
 */
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from "vitest";

import { GET as getDay } from "@/app/api/integrations/eywa/v2/english-results/[date]/route";
import { GET as getDays } from "@/app/api/integrations/eywa/v2/english-results/route";
import {
  createReadingService,
  type ReadingTeacherAccess,
} from "@/lib/english/reading/service";
import { settleErrorLogWrites } from "@/lib/errorLog/withErrorLog";
import type { EnglishReadingResultRow } from "@/lib/eywa/managedEnglishReadingResults";
import { signedHeaders, type BindingConfig } from "@/lib/eywa/sync-contract";

import {
  attemptAt,
  readingPglite,
  readingSourceSet,
  uuid,
} from "../helpers/englishReadingFixture";
import { managedRelationDb } from "../helpers/managedRelationDb";

const state = vi.hoisted(() => ({
  db: {} as object,
  refresh: undefined as unknown as Mock,
}));
vi.mock("@/lib/db", () => ({
  db: new Proxy({}, { get: (_target, key) => Reflect.get(state.db, key) }),
}));
vi.mock("@/lib/eywa/managedAccounts", () => ({
  refreshManagedBinding: (...args: unknown[]) => state.refresh(...args),
  getManagedClassGrants: vi.fn(),
}));
vi.mock("@/lib/errorLog/record", () => ({
  recordErrorLog: vi.fn(async () => undefined),
}));

const PATH = "/api/integrations/eywa/v2/english-results";
const NOW = new Date("2026-12-23T03:00:00.000Z");
const TODAY = "2026-12-23";

const [TEACHER, OUTSIDER] = [uuid(1), uuid(2)];
const [BRANCH, OTHER_BRANCH] = [uuid(5), uuid(6)];
const [BINDING, OTHER_BINDING] = [uuid(7), uuid(8)];
const [CLASS, LOCAL_CLASS, FOREIGN_CLASS] = [uuid(10), uuid(11), uuid(12)];
const [KIM, LEE, LOCAL, TESTER, FOREIGN] = [21, 22, 23, 24, 25].map(
  uuid,
) as string[] as [string, string, string, string, string];
const source = (id: string) => id.replace(/^0{8}/, "eeeeeeee");

const config: BindingConfig = {
  bindingId: BINDING,
  tenantId: uuid(70),
  targetBranchId: BRANCH,
  sourceBaseUrl: "https://eywa.example.test",
  targetBaseUrl: "https://math.example.test",
  keyId: "fixture",
  controlSecret: "c".repeat(32),
  webhookSecret: "w".repeat(32),
  ssoSecret: "s".repeat(32),
};

async function world(options: { tables?: boolean } = {}) {
  const { db, pg } = await readingPglite(
    {
      users: [TEACHER, OUTSIDER],
      branches: [BRANCH, OTHER_BRANCH],
      classes: [CLASS, LOCAL_CLASS, FOREIGN_CLASS],
      students: [KIM, LEE, LOCAL, TESTER, FOREIGN],
    },
    options,
  );
  const relations = managedRelationDb();
  const { tables } = relations;
  tables.eywaBinding.push({
    id: BINDING,
    tenantId: config.tenantId,
    targetBranchId: BRANCH,
    mode: "active",
    enabled: true,
    healthy: true,
    retiredAt: null,
    leaseExpiresAt: new Date(NOW.getTime() + 86_400_000),
  });
  tables.class.push(
    {
      id: CLASS,
      eywaClassId: source(CLASS),
      eywaBindingId: BINDING,
      branchId: BRANCH,
    },
    {
      id: LOCAL_CLASS,
      eywaClassId: null,
      eywaBindingId: null,
      branchId: BRANCH,
    },
    {
      id: FOREIGN_CLASS,
      eywaClassId: source(FOREIGN_CLASS),
      eywaBindingId: OTHER_BINDING,
      branchId: OTHER_BRANCH,
    },
  );
  const student = (id: string, over: Record<string, unknown> = {}) => ({
    id,
    eywaStudentId: source(id),
    eywaBindingId: BINDING,
    branchId: BRANCH,
    isTest: false,
    ...over,
  });
  tables.student.push(
    student(KIM),
    student(LEE),
    student(LOCAL, { eywaStudentId: null, eywaBindingId: null }),
    student(TESTER, { isTest: true }),
    student(FOREIGN, { eywaBindingId: OTHER_BINDING, branchId: OTHER_BRANCH }),
  );
  // 제품이 쓰는 그대로 — `readingDatabase`(runtime.server.ts)가 Prisma 의 `$queryRawUnsafe` 로 부른다
  state.db = {
    ...relations.tx,
    $queryRawUnsafe: (sql: string, ...values: unknown[]) =>
      db.query(sql, values),
  };

  let clock = NOW;
  let seq = 1000;
  const service = createReadingService({
    db,
    now: () => clock,
    newId: () => uuid(seq++),
  });
  const branchOf = (rows: Record<string, unknown>[], id: string) =>
    (rows.find((row) => row.id === id)?.branchId ?? null) as string | null;
  const access = (
    targets: readonly (readonly [string, string | null])[] = [],
    viewer: ReadingTeacherAccess["viewer"] = { id: TEACHER, branchId: BRANCH },
  ): ReadingTeacherAccess => ({
    viewer,
    sets: async () => [readingSourceSet(1)],
    units: async () => [],
    setOptions: async () => [],
    classStudentIds: async (classId) =>
      targets.filter(([, cls]) => cls === classId).map(([id]) => id),
    students: async (ids) => ids.map((id) => ({ id, name: "학생" })),
    // 운영 연결(`runtime.server.ts`)처럼 반 · 학생 표의 지금 지점을 읽는다
    branches: async ({ classIds, studentIds }) => [
      ...classIds.map((id) => branchOf(tables.class, id)),
      ...studentIds.map((id) => branchOf(tables.student, id)),
    ],
    classes: async () => [],
  });
  /** 과제를 낸다 — 대상은 [학생, 반(없으면 따로 고른 학생)] */
  async function issue(
    targets: readonly (readonly [string, string | null])[],
    viewer?: ReadingTeacherAccess["viewer"],
  ) {
    // 과제를 넣는 트랜잭션은 지점을 원시 SQL 로 다시 읽는다 — 메모리 대역의 지금 지점을 그 표에도 옮긴다
    for (const table of ["class", "student"] as const)
      for (const row of tables[table])
        await pg.query(`UPDATE ${table} SET branch_id = $1 WHERE id = $2`, [
          row.branchId,
          row.id,
        ]);
    const { task } = await service.createTask(access(targets, viewer), {
      requestId: uuid(seq++),
      title: "개구리 과제",
      setIds: [readingSourceSet(1).id],
      classIds: [
        ...new Set(targets.flatMap(([, cls]) => (cls === null ? [] : [cls]))),
      ],
      studentIds: targets.flatMap(([id, cls]) => (cls === null ? [id] : [])),
      startDate: "2026-12-01",
      endDate: null,
    });
    return task.id;
  }
  /** 첫 차수를 끝까지 풀어 제출한다 — 어법 정답 · 주제 오답 · 영영풀이 오답 · 서술형 판정 대기 */
  async function solve(taskId: string, studentId: string, at = NOW) {
    clock = at;
    const session = { studentId };
    const started = await service.start(session, taskId, { attempt: 1 });
    const saved = await service.save(session, taskId, {
      ...attemptAt(started),
      answers: { s1q1: "4" },
      advance: true,
    });
    await service.submit(session, taskId, {
      ...attemptAt(saved),
      answers: { s1q2: "1", s1q3: "found", s1q4: "They love frogs." },
    });
  }
  /** 1차의 해설을 보고 2차를 연다(틀린 문항만) */
  async function reopen(taskId: string, studentId: string, at: Date) {
    clock = at;
    await service.review({ studentId }, taskId, { attempt: 1 });
    return service.start({ studentId }, taskId, { attempt: 2 });
  }

  const request = (relative: string, signed = true) =>
    new Request(config.targetBaseUrl + relative, {
      headers: signed ? signedHeaders(config, "webhook", "GET", relative) : {},
    });
  const list = (from = TODAY, to = TODAY, bindingId = BINDING) =>
    getDays(request(`${PATH}?bindingId=${bindingId}&from=${from}&to=${to}`));
  const day = (date = TODAY, bindingId = BINDING, signed = true) =>
    getDay(request(`${PATH}/${date}?bindingId=${bindingId}`, signed), {
      params: Promise.resolve({ date }),
    });
  return {
    tables,
    service,
    access,
    issue,
    solve,
    reopen,
    list,
    day,
    /** 그날의 행 — 200 인지 보고 읽는다 */
    async rows(date = TODAY) {
      const response = await day(date);
      expect(response.status).toBe(200);
      return ((await response.json()) as { rows: EnglishReadingResultRow[] })
        .rows;
    },
    /** 기간의 [날짜, 행 수] */
    async days(from: string, to: string) {
      const response = await list(from, to);
      expect(response.status).toBe(200);
      const body = (await response.json()) as {
        days: { date: string; count: number; sha256: string }[];
      };
      return body.days;
    },
  };
}

let w: Awaited<ReturnType<typeof world>>;
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  state.refresh = vi.fn();
  vi.stubEnv("ENGLISH_READING_TASK", "on");
  vi.stubEnv("EYWA_SYNC_BINDINGS_JSON", JSON.stringify([config]));
  vi.stubEnv("EYWA_SYNC_AUTO_JSON", "");
  w = await world();
});
afterEach(async () => {
  await settleErrorLogWrites();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

/** 오류이고 본문에 행 · 날짜 목록이 없다 — 빈 목록을 주면 에이와가 그날 결과를 지운다 */
async function refused(response: Response, code: string) {
  expect(response.status).toBe(409);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ error: { code } });
}

describe("영어 지문 과제 결과 — 행과 지문", () => {
  it("한 학생 · 한 과제가 한 행이다 — 수학 행의 칸에 차수 · 판정 대기를 더한다", async () => {
    const task = await w.issue([
      [KIM, CLASS],
      [LEE, null],
    ]);
    await w.solve(task, KIM);
    await w.solve(task, LEE);
    const response = await w.day();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    const row = {
      sourceTestId: task,
      kind: "english-reading",
      title: "개구리 과제",
      unitName: null,
      testDate: TODAY,
      questionCount: 4,
      maxScore: 100,
      absent: false,
      score: 25,
      correctCount: 1,
      takenAt: NOW.toISOString(),
      pending: 1,
      attempt: 1,
    };
    expect(body).toEqual({
      bindingId: BINDING,
      date: TODAY,
      sha256: expect.stringMatching(/^[0-9a-f]{64}$/),
      rows: [
        { ...row, sourceStudentId: source(KIM), sourceClassId: source(CLASS) },
        // 따로 고른 학생 — 반이 없다
        { ...row, sourceStudentId: source(LEE), sourceClassId: null },
      ],
    });
    // 날짜별 지문은 그날 행의 지문과 같다
    const list = await (await w.list("2026-12-01", TODAY)).json();
    expect(list).toEqual({
      bindingId: BINDING,
      from: "2026-12-01",
      to: TODAY,
      days: [{ date: TODAY, count: 2, sha256: body.sha256 }],
    });
  });

  it("날짜는 제출한 학원 날짜(KST)다 — 자정 앞뒤가 갈린다", async () => {
    const task = await w.issue([
      [KIM, CLASS],
      [LEE, CLASS],
    ]);
    await w.solve(task, KIM, new Date("2026-12-21T14:59:59.999Z"));
    await w.solve(task, LEE, new Date("2026-12-21T15:00:00.000Z"));
    const days = await w.days("2026-12-21", "2026-12-22");
    expect(days.map((d) => [d.date, d.count])).toEqual([
      ["2026-12-21", 1],
      ["2026-12-22", 1],
    ]);
    // 하루만 물으면 그날만 — 앞날도 뒷날도 넘어오지 않는다
    for (const date of ["2026-12-21", "2026-12-22"])
      expect((await w.days(date, date)).map((d) => d.date)).toEqual([date]);
    expect(await w.rows("2026-12-21")).toMatchObject([
      { sourceStudentId: source(KIM), testDate: "2026-12-21" },
    ]);
    expect(await w.rows("2026-12-22")).toMatchObject([
      { sourceStudentId: source(LEE), testDate: "2026-12-22" },
    ]);
  });

  it("교사가 판정을 고치면 점수와 그날의 지문이 바뀐다", async () => {
    const task = await w.issue([[KIM, CLASS]]);
    await w.solve(task, KIM);
    const [before] = await w.days(TODAY, TODAY);
    const record = await w.service.studentRecord(w.access(), task, KIM);
    await w.service.judge(w.access(), task, KIM, {
      attempt: record.attempt,
      revision: record.revision,
      verdicts: { s1q4: "correct" },
    });
    const [after] = await w.days(TODAY, TODAY);
    expect(after!.sha256).not.toBe(before!.sha256);
    expect(await w.rows()).toMatchObject([
      { score: 50, correctCount: 2, pending: 0, attempt: 1 },
    ]);
  });

  it("반의 에이와 번호가 바뀌면 행이 바뀌므로 그날의 지문도 바뀐다", async () => {
    const task = await w.issue([[KIM, CLASS]]);
    await w.solve(task, KIM);
    const [before] = await w.days(TODAY, TODAY);
    const moved = source(LOCAL_CLASS);
    w.tables.class.find((c) => c.id === CLASS)!.eywaClassId = moved;
    expect(await w.rows()).toMatchObject([{ sourceClassId: moved }]);
    const [after] = await w.days(TODAY, TODAY);
    expect(after!.sha256).not.toBe(before!.sha256);
  });

  it("다시 풀면 가장 최근 제출 차수만 남는다 — 앞 차수의 날에서는 빠지고, 푸는 중인 차수는 안 나간다", async () => {
    const task = await w.issue([[KIM, CLASS]]);
    await w.solve(task, KIM, new Date("2026-12-21T03:00:00.000Z"));
    const opened = await w.reopen(
      task,
      KIM,
      new Date("2026-12-22T03:00:00.000Z"),
    );
    // 2차를 푸는 중 — 아직 1차의 결과다
    expect(await w.rows("2026-12-21")).toMatchObject([
      { attempt: 1, score: 25 },
    ]);
    expect(await w.rows("2026-12-22")).toEqual([]);

    await w.service.submit({ studentId: KIM }, task, {
      ...attemptAt(opened),
      answers: { s1q2: "2" },
    });
    expect(
      (await w.days("2026-12-20", TODAY)).map((d) => [d.date, d.count]),
    ).toEqual([["2026-12-22", 1]]);
    expect(await w.rows("2026-12-21")).toEqual([]);
    expect(await w.rows("2026-12-22")).toMatchObject([
      { attempt: 2, score: 50, correctCount: 2 },
    ]);
  });
});

describe("영어 지문 과제 결과 — 나가면 안 되는 것", () => {
  it("이 연결의 학생만 — 에이와에 없는 학생 · 시험용 학생 · 다른 연결의 학생은 뺀다", async () => {
    const students = [KIM, LOCAL, TESTER, FOREIGN];
    // 다른 지점 학생은 낼 때는 이 지점이었다가 옮겨 갔다 — 한 과제에 두 지점의 학생을 담아 낼 수는 없다
    const foreign = w.tables.student.find((s) => s.id === FOREIGN)!;
    foreign.branchId = BRANCH;
    const task = await w.issue(students.map((id) => [id, null] as const));
    foreign.branchId = OTHER_BRANCH;
    for (const id of students) await w.solve(task, id);
    expect((await w.rows()).map((r) => r.sourceStudentId)).toEqual([
      source(KIM),
    ]);
    expect(await w.days(TODAY, TODAY)).toMatchObject([{ count: 1 }]);

    // 연결은 같아도 지금 지점이 다르면 뺀다 — 두 조건을 따로 잰다
    const kim = w.tables.student.find((s) => s.id === KIM)!;
    kim.branchId = OTHER_BRANCH;
    expect(await w.rows()).toEqual([]);
    Object.assign(kim, { branchId: BRANCH, eywaBindingId: OTHER_BINDING });
    expect(await w.rows()).toEqual([]);
  });

  it("반으로 건 과제는 이 연결 · 이 지점의 반만 — 수학 통로와 같은 규칙", async () => {
    const mine = await w.issue([[KIM, CLASS]]);
    const local = await w.issue([[KIM, LOCAL_CLASS]]);
    const cls = w.tables.class.find((c) => c.id === FOREIGN_CLASS)!;
    cls.branchId = BRANCH; // 낼 때는 이 지점의 반이었다
    const foreign = await w.issue([[KIM, FOREIGN_CLASS]]);
    cls.branchId = OTHER_BRANCH;
    for (const task of [mine, local, foreign]) await w.solve(task, KIM);
    expect((await w.rows()).map((r) => r.sourceTestId)).toEqual([mine]);
    // 연결은 같아도 다른 지점의 반
    w.tables.class.find((c) => c.id === CLASS)!.branchId = OTHER_BRANCH;
    expect(await w.rows()).toEqual([]);
  });

  it("다른 지점의 과제 · 지점이 없는 과제는 이 연결의 학생이 풀었어도 뺀다", async () => {
    // 과제의 지점은 낼 때 받는 학생의 지점이다 — 그 뒤 이 지점으로 옮겨 온 학생
    const kim = w.tables.student.find((s) => s.id === KIM)!;
    const issuedIn = async (branchId: string | null) => {
      kim.branchId = branchId;
      const task = await w.issue([[KIM, null]]);
      kim.branchId = BRANCH;
      return task;
    };
    const other = await issuedIn(OTHER_BRANCH);
    const none = await issuedIn(null);
    for (const task of [other, none]) await w.solve(task, KIM);
    expect(await w.rows()).toEqual([]);
    expect(await w.days("2026-12-01", TODAY)).toEqual([]);
  });

  it("다른 지점의 서비스 관리자가 이 지점의 반에 낸 과제도 나간다 — 과제의 지점은 받는 반의 지점이다", async () => {
    const task = await w.issue([[KIM, CLASS]], {
      id: OUTSIDER,
      isSuperAdmin: true,
      branchId: OTHER_BRANCH,
    });
    await w.solve(task, KIM);
    expect(await w.rows()).toMatchObject([
      { sourceTestId: task, sourceStudentId: source(KIM) },
    ]);
  });

  it("취소한 과제 · 대상에서 뺀 학생 · 제출이 없는 학생은 행이 없다", async () => {
    const cancelled = await w.issue([[KIM, CLASS]]);
    const kept = await w.issue([
      [KIM, CLASS],
      [LEE, CLASS],
    ]);
    await w.solve(cancelled, KIM);
    await w.solve(kept, KIM);
    await w.service.start({ studentId: LEE }, kept, { attempt: 1 }); // 풀기만 하고 제출하지 않았다
    expect(await w.rows()).toHaveLength(2);
    await w.service.cancelTask(w.access(), cancelled);
    expect((await w.rows()).map((r) => r.sourceTestId)).toEqual([kept]);
    await w.service.revokeTarget(w.access(), kept, KIM);
    expect(await w.rows()).toEqual([]);
  });
});

describe("영어 지문 과제 결과 — 문", () => {
  it("서명이 없거나 다른 연결을 물으면 거절한다", async () => {
    await refused(
      await w.day(TODAY, BINDING, false),
      "invalid_or_conflicting_request",
    );
    await refused(await w.day(TODAY, OTHER_BINDING), "binding_mismatch");
    await refused(
      await w.list(TODAY, TODAY, OTHER_BINDING),
      "binding_mismatch",
    );
  });

  it("스위치가 꺼져 있으면 두 주소 모두 없는 주소다", async () => {
    vi.stubEnv("ENGLISH_READING_TASK", "ON");
    for (const response of [await w.day(), await w.list()]) {
      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({
        error: { code: "NOT_FOUND" },
      });
    }
  });

  it("🔴 연결이 꺼졌거나 확인이 안 되면 빈 목록이 아니라 오류다", async () => {
    const [binding] = w.tables.eywaBinding;
    binding!.enabled = false;
    await refused(await w.day(), "binding_inactive");
    await refused(await w.list(), "binding_inactive");
    binding!.enabled = true;
    binding!.leaseExpiresAt = NOW;
    state.refresh.mockRejectedValue(new Error("source_unavailable"));
    await refused(await w.day(), "invalid_or_conflicting_request");
  });

  it("🔴 표가 아직 없으면 빈 목록이 아니라 오류다", async () => {
    w = await world({ tables: false });
    await refused(await w.day(), "invalid_or_conflicting_request");
    await refused(await w.list(), "invalid_or_conflicting_request");
  });

  it("날짜 · 기간이 틀리면 수학 통로와 같은 까닭으로 거절한다", async () => {
    await refused(await w.day("2026-02-30"), "invalid_date");
    await refused(await w.list("x", TODAY), "invalid_date");
    await refused(await w.list(TODAY, "2026-12-01"), "invalid_window");
    await refused(await w.list("2026-01-01", TODAY), "invalid_window");
  });
});
