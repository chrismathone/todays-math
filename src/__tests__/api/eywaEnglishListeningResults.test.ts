// @vitest-environment node
/**
 * 에이와로 보내는 «듣기 과제» 결과 통로(보강 계획 단계 3의 나머지) — 실제 라우트 · 실제 서명 검증 · 실제 듣기 서비스로 돈다.
 * 듣기 표는 저장소의 SQL 을 PGlite 에 적용한 것이고(원시 SQL · Prisma 의 매개변수 형), 에이와 연결 · 반 · 학생은 지문 과제 통로의
 * 시험(`eywaEnglishResults.test.ts`)과 같은 메모리 대역(`managedRelationDb`)이다.
 *
 * 🔴 «통로의 수 = 교사 화면의 수»가 이 시험의 중심이다 — 검사표 · 그날 기록 · 학생 리포트(A4)를 같은 표에서 불러 맞댄다.
 */
import { createHash } from "node:crypto";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from "vitest";

import { GET as getDay } from "@/app/api/integrations/eywa/v2/english-listening-results/[date]/route";
import { GET as getDays } from "@/app/api/integrations/eywa/v2/english-listening-results/route";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import type { ListeningPracticeHomeworkSettings } from "@/contracts/listeningPracticeHttp.contract";
import {
  createPracticeService,
  type PracticeAccess,
} from "@/lib/english/listening/practice/service";
import {
  createStoredPracticeCatalog,
  putPracticeSetVersion,
} from "@/lib/english/listening/practice/setStore";
import { settleErrorLogWrites } from "@/lib/errorLog/withErrorLog";
import type { EnglishListeningResultRow } from "@/lib/eywa/managedEnglishListeningResults";
import { signedHeaders, type BindingConfig } from "@/lib/eywa/sync-contract";

import {
  practiceSetPglite,
  SET,
  studentSession,
  uuid,
} from "../helpers/listeningPracticeFixture";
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

const PATH = "/api/integrations/eywa/v2/english-listening-results";
/** 과제 날 셋 — 월 · 화 · 수(학원 날짜). 하루 두 문항이라 월요일은 1 · 2번, 화요일은 3번이다 */
const [MON, TUE, WED] = ["2026-12-21", "2026-12-22", "2026-12-23"] as const;
const at = (date: string, clock = "12:00") =>
  new Date(`${date}T${clock}:00.000+09:00`);
const NOW = at(WED);

const [TEACHER, OUTSIDER] = [uuid(1), uuid(2)];
const [BRANCH, OTHER_BRANCH] = [uuid(5), uuid(6)];
const [BINDING, OTHER_BINDING] = [uuid(7), uuid(8)];
const [CLASS, LOCAL_CLASS, FOREIGN_CLASS] = [uuid(10), uuid(11), uuid(12)];
const [KIM, LEE, LOCAL, TESTER, FOREIGN] = [21, 22, 23, 24, 25].map(
  uuid,
) as string[] as [string, string, string, string, string];
const source = (id: string) => id.replace(/^0{8}/, "eeeeeeee");
const ANSWER = new Map(SET.items.map((i) => [i.itemId, i.answer]));
const right = (itemId: string) => ANSWER.get(itemId)!;
const wrong = (itemId: string) => (right(itemId) % 5) + 1;
const ITEMS = SET.items.map((i) => i.itemId) as [string, string, string];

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
const SETTINGS: ListeningPracticeHomeworkSettings = {
  start: { mode: "round", grade: "middle2", year: 2026, round: 2 },
  kind: "original",
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  itemsPerDay: 2,
  startDate: MON,
  endDate: "2026-12-31",
  dictationScope: "wrongOnly",
  dictationForm: "basic",
  passMark: 70,
  retryBelowPass: true,
  afterRounds: "stop",
};

/** 세트 한 판을 실제 싣는 길로 넣는다 — 그림이 없는 세트라 매체 지도는 음원과 구간뿐이다 */
const versionOf = (set: ListeningPracticeSet) => {
  const assetId = set.items[0]!.audio.assetId;
  return {
    set,
    media: {
      v: 1 as const,
      carrierSetId: uuid(31),
      ownerId: TEACHER,
      audio: [
        {
          placeholder: uuid(32),
          assetId,
          mimeType: "audio/mpeg" as const,
          originalSha256: "a".repeat(64),
          playbackSha256: "b".repeat(64),
          playbackBytes: 500_000,
          durationMs: 300_000,
        },
      ],
      clips: Object.fromEntries(
        set.items.map((i, n) => [
          i.itemId,
          {
            assetId,
            start: n * 100_000,
            endExclusive: n * 100_000 + 50_000,
            durationMs: 30_000,
          },
        ]),
      ),
      images: {},
    },
    contentSha256: createHash("sha256")
      .update(JSON.stringify(set))
      .digest("hex"),
    source: { folder: "중2/2026-2" },
    importedAt: "2026-12-20T00:00:00.000Z",
    importedBy: TEACHER,
  };
};

type Target = readonly [student: string, cls: string | null];

async function world() {
  const { db, pg, setHook } = await practiceSetPglite({
    users: [TEACHER, OUTSIDER],
    branches: [BRANCH, OTHER_BRANCH],
    classes: [CLASS, LOCAL_CLASS, FOREIGN_CLASS],
    students: [KIM, LEE, LOCAL, TESTER, FOREIGN],
  });
  const putSet = (set: ListeningPracticeSet) =>
    db.transaction((tx) => putPracticeSetVersion(tx, versionOf(set)));
  await putSet(SET);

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
  /** 통로가 표에 던진 질의 — 목록이 학생 수만큼 늘지 않는지 센다 */
  const asked: string[] = [];
  // 제품이 쓰는 그대로 — `practiceDatabase`(runtime.server.ts)가 Prisma 의 `$queryRawUnsafe` 로 부른다
  state.db = {
    ...relations.tx,
    $queryRawUnsafe: (sql: string, ...values: unknown[]) => {
      asked.push(sql);
      return db.query(sql, values);
    },
  };

  let seq = 1000;
  let targets: readonly Target[] = [];
  let teacherBranch: string | null = BRANCH;
  /** 교사 화면 · 학생 화면 쪽의 권한 — 통로와는 따로다. 과제는 낸 교사의 지점을 적는다 */
  const access: PracticeAccess = {
    teacher: async (userId) => ({
      viewer:
        userId === OUTSIDER
          ? { id: OUTSIDER, isSuperAdmin: true, branchId: teacherBranch }
          : { id: userId, branchId: teacherBranch },
      branchName: async () => null,
      classStudentIds: async (classId) =>
        targets.filter(([, cls]) => cls === classId).map(([id]) => id),
      students: async (ids) => ids.map((id) => ({ id, name: id })),
    }),
    student: async ({ studentId }) => ({
      studentId,
      ownerId: TEACHER,
      branchId: BRANCH,
    }),
  };
  const service = createPracticeService({
    db,
    access,
    catalog: createStoredPracticeCatalog(db, { includeOriginals: () => true }),
    newId: () => uuid(seq++),
  });
  /** 과제를 낸다 — 대상은 [학생, 반(없으면 따로 고른 학생)] */
  async function issue(
    to: readonly Target[],
    options: {
      mode?: "steps" | "exam";
      settings?: Partial<ListeningPracticeHomeworkSettings>;
      by?: string;
      branch?: string | null;
    } = {},
  ) {
    targets = to;
    teacherBranch = options.branch === undefined ? BRANCH : options.branch;
    // 과제는 시작하는 날(월요일)에 낸다 — 지난 날로는 낼 수 없다
    const clock = new Date();
    vi.setSystemTime(at(MON, "09:00"));
    const { homeworkId } = await service.createHomework(options.by ?? TEACHER, {
      requestId: uuid(seq++),
      classIds: [
        ...new Set(to.flatMap(([, cls]) => (cls === null ? [] : [cls]))),
      ],
      studentIds: to.flatMap(([id, cls]) => (cls === null ? [id] : [])),
      settings: { ...SETTINGS, ...options.settings },
      ...(options.mode ? { mode: options.mode } : {}),
    });
    vi.setSystemTime(clock);
    teacherBranch = BRANCH;
    return homeworkId;
  }
  const plan = async (homeworkId: string, date: string) =>
    (await service.homeworkPlan(OUTSIDER, homeworkId, date)).items;
  /**
   * 한 문항씩 낸 과제의 하루 몫을 푼다. 틀리면 받아쓰기를 한다 — `sloppy` 면 첫 번에 한 문장을 비운다(처음 점수가 100 이 아니다).
   * `only` 를 주면 앞에서 그만큼만 푼다.
   */
  async function solve(
    homeworkId: string,
    studentId: string,
    date: string,
    options: {
      choose?: (itemId: string) => number;
      only?: number;
      sloppy?: boolean;
      fromExamId?: string;
    } = {},
  ) {
    const session = studentSession(studentId);
    const { choose = right, sloppy = false, only, fromExamId } = options;
    for (const { setId, itemId } of (await plan(homeworkId, date)).slice(
      0,
      only,
    )) {
      let run = await service.startRun(session, {
        setId,
        itemId,
        homeworkId,
        homeworkDate: date,
        ...(fromExamId ? { fromExamId } : {}),
      });
      if (run.phase === "listen" || run.phase === "question")
        run = await service.runCommand(session, run.runId, {
          revision: run.revision,
          event: { type: "answer", choice: choose(itemId) },
        });
      for (const skip of sloppy ? [true, false] : [false]) {
        if (run.phase !== "dictation") break;
        run = await service.runCommand(session, run.runId, {
          revision: run.revision,
          event: {
            type: "dictation",
            form: run.dictation!.form,
            sentences: run.dictation!.sheet.map(({ index, answers }, n) => ({
              index,
              answers: skip && n === 0 ? answers!.map(() => "zzz") : answers!,
            })),
          },
        });
      }
      expect(run.phase).toBe("done");
    }
  }
  /** «실전처럼» 낸 과제의 하루 판을 연다 */
  const open = (homeworkId: string, studentId: string, date: string) =>
    service.startHomeworkExam(studentSession(studentId), {
      homeworkId,
      homeworkDate: date,
    });
  /** 하루 판을 끝까지 친다 — 답을 고르면 곧장 다음 걸음으로 간다 */
  async function sit(
    homeworkId: string,
    studentId: string,
    date: string,
    choose: (itemId: string) => number = right,
  ) {
    const session = studentSession(studentId);
    let exam = await open(homeworkId, studentId, date);
    while (!exam.finished) {
      const send = async (event: object) => {
        exam = await service.examCommand(session, exam.examId, {
          revision: exam.revision,
          event: { index: exam.current, ...event } as never,
        });
      };
      const { itemId } = exam.step!.items[0]!;
      await send({ type: "played" });
      await send({ type: "answer", itemId, choice: choose(itemId) });
      await send({ type: "next" });
    }
    return exam;
  }

  const request = (relative: string, signed = true) =>
    new Request(config.targetBaseUrl + relative, {
      headers: signed ? signedHeaders(config, "webhook", "GET", relative) : {},
    });
  const list = (from: string = MON, to: string = WED, bindingId = BINDING) =>
    getDays(request(`${PATH}?bindingId=${bindingId}&from=${from}&to=${to}`));
  const day = (date: string = MON, bindingId = BINDING, signed = true) =>
    getDay(request(`${PATH}/${date}?bindingId=${bindingId}`, signed), {
      params: Promise.resolve({ date }),
    });
  /** 그날의 행 — 200 인지 보고 읽는다. 날짜별 지문이 그날 행의 지문과 같은지도 늘 같이 본다 */
  async function rows(date: string = MON) {
    const response = await day(date);
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      sha256: string;
      rows: EnglishListeningResultRow[];
    };
    const [entry] = await days(date, date);
    expect(entry ?? null).toEqual(
      body.rows.length
        ? { date, count: body.rows.length, sha256: body.sha256 }
        : null,
    );
    return body.rows;
  }
  /** 기간의 날짜별 지문 */
  async function days(from: string = MON, to: string = WED) {
    const response = await list(from, to);
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      days: { date: string; count: number; sha256: string }[];
    };
    return body.days;
  }
  return {
    pg,
    setHook,
    tables,
    service,
    putSet,
    asked,
    issue,
    solve,
    open,
    sit,
    list,
    day,
    rows,
    days,
  };
}

let w: Awaited<ReturnType<typeof world>>;
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  state.refresh = vi.fn();
  vi.stubEnv("ENGLISH_LISTENING_PRACTICE", "on");
  vi.stubEnv("ENGLISH_LISTENING_ENABLED", "");
  vi.stubEnv("ENGLISH_LISTENING_NATIONAL_IMPORT", "on");
  vi.stubEnv("EYWA_SYNC_BINDINGS_JSON", JSON.stringify([config]));
  vi.stubEnv("EYWA_SYNC_AUTO_JSON", "");
  w = await world();
});
afterEach(async () => {
  await settleErrorLogWrites();
  await w.pg.close();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

/** 오류이고 본문에 행 · 날짜 목록이 없다 — 빈 목록을 주면 에이와가 그날 결과를 지운다 */
async function refused(response: Response, code: string) {
  expect(response.status).toBe(409);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ error: { code } });
}

describe("영어 듣기 과제 결과 — 행과 지문", () => {
  it("한 문항씩 낸 과제 — 끝낸 하루 몫이 한 행이다. 점수는 없고 첫 답이 맞은 수와 받아쓰기 점수를 싣는다", async () => {
    const homework = await w.issue([
      [KIM, CLASS],
      [LEE, null],
    ]);
    await w.solve(homework, KIM, MON, {
      choose: (id) => (id === ITEMS[1] ? wrong(id) : right(id)),
      sloppy: true,
    });
    await w.solve(homework, LEE, MON);
    const response = await w.day(MON);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    const row = {
      sourceTestId: homework,
      kind: "english-listening",
      mode: "steps",
      title: null,
      unitName: null,
      testDate: MON,
      questionCount: 2,
      maxScore: null,
      absent: false,
      score: null,
      takenAt: NOW.toISOString(),
    };
    const { dictationScore } = body.rows[0];
    expect(dictationScore).toBeGreaterThan(0);
    expect(dictationScore).toBeLessThan(100);
    expect(body).toEqual({
      bindingId: BINDING,
      date: MON,
      sha256: expect.stringMatching(/^[0-9a-f]{64}$/),
      rows: [
        {
          ...row,
          sourceStudentId: source(KIM),
          sourceClassId: source(CLASS),
          correctCount: 1,
          dictationScore,
        },
        // 따로 고른 학생 — 반이 없다. 다 맞혀 받아쓰기를 하지 않았으면 0점이 아니라 빈 칸이다
        {
          ...row,
          sourceStudentId: source(LEE),
          sourceClassId: null,
          correctCount: 2,
          dictationScore: null,
        },
      ],
    });
    const list = await (await w.list("2026-12-01", WED)).json();
    expect(list).toEqual({
      bindingId: BINDING,
      from: "2026-12-01",
      to: WED,
      days: [{ date: MON, count: 2, sha256: body.sha256 }],
    });
  });

  it("«실전처럼» 낸 과제 — 그 판의 점수 · 맞은 수 · 문항 수. 받아쓰기는 없다", async () => {
    const homework = await w.issue([[KIM, CLASS]], { mode: "exam" });
    await w.sit(homework, KIM, MON, (id) =>
      id === ITEMS[0] ? right(id) : wrong(id),
    );
    expect(await w.rows(MON)).toEqual([
      {
        sourceTestId: homework,
        sourceStudentId: source(KIM),
        sourceClassId: source(CLASS),
        kind: "english-listening",
        mode: "exam",
        title: null,
        unitName: null,
        testDate: MON,
        questionCount: 2,
        maxScore: 100,
        absent: false,
        score: 50,
        correctCount: 1,
        dictationScore: null,
        takenAt: NOW.toISOString(),
      },
    ]);
  });

  it("실전 뒤의 «틀린 문항 연습하기»는 그 과제의 결과가 아니다 — 하루 몫을 다 연습해도 행과 지문이 그대로다", async () => {
    const homework = await w.issue([[KIM, CLASS]], { mode: "exam" });
    // 다 틀려야 연습이 그날 몫 전부가 된다 — 하나만 연습하면 «다 끝내지 않은 몫»이라 어차피 행이 없다
    const { examId } = await w.sit(homework, KIM, MON, wrong);
    const [before, rows] = [await w.days(), await w.rows(MON)];
    expect(rows).toMatchObject([{ mode: "exam", score: 0 }]);
    vi.setSystemTime(at(WED, "13:00"));
    await w.solve(homework, KIM, MON, { fromExamId: examId });
    expect(await w.rows(MON)).toEqual(rows);
    expect(await w.days()).toEqual(before);
  });

  it("날짜는 푼 날이 아니라 몫의 날이다 — 늦게 한 두 몫은 같은 날 끝냈어도 제 날에 한 행씩이고, 끝낸 때는 takenAt 이다", async () => {
    const homework = await w.issue([[KIM, CLASS]]);
    await w.solve(homework, KIM, MON);
    vi.setSystemTime(at(WED, "13:00"));
    await w.solve(homework, KIM, TUE);
    expect((await w.days()).map((d) => [d.date, d.count])).toEqual([
      [MON, 1],
      [TUE, 1],
    ]);
    expect(await w.rows(MON)).toMatchObject([
      { testDate: MON, questionCount: 2, takenAt: NOW.toISOString() },
    ]);
    expect(await w.rows(TUE)).toMatchObject([
      {
        testDate: TUE,
        questionCount: 1,
        takenAt: at(WED, "13:00").toISOString(),
      },
    ]);
    expect(await w.rows(WED)).toEqual([]);
    // 하루만 물으면 그날만
    for (const date of [MON, TUE])
      expect((await w.days(date, date)).map((d) => d.date)).toEqual([date]);
  });

  it("끝낸 때는 그날 몫의 마지막 문항을 끝낸 때다", async () => {
    const homework = await w.issue([[KIM, CLASS]]);
    await w.solve(homework, KIM, MON, { only: 1 });
    vi.setSystemTime(at(WED, "15:30"));
    await w.solve(homework, KIM, MON);
    expect(await w.rows(MON)).toMatchObject([
      { takenAt: at(WED, "15:30").toISOString() },
    ]);
  });

  it("실전을 시각이 끝냈으면 학생이 돌아오지 않아도 나간다 — 돌아와 적혀도 행과 지문은 그대로다", async () => {
    const homework = await w.issue([[KIM, CLASS]], { mode: "exam" });
    const exam = await w.open(homework, KIM, MON);
    expect(await w.rows(MON)).toEqual([]);
    vi.setSystemTime(at(WED, "14:00"));
    const before = await w.rows(MON);
    expect(before).toMatchObject([
      { score: 0, correctCount: 0, questionCount: 2 },
    ]);
    // 물은 때가 아니라 판이 끝난 때
    expect(Date.parse(before[0]!.takenAt)).toBeLessThan(
      at(WED, "12:10").getTime(),
    );
    const [digest] = await w.days(MON, MON);
    await expect(
      w.service.examCommand(studentSession(KIM), exam.examId, {
        revision: exam.revision,
        event: {
          type: "answer",
          index: 0,
          itemId: ITEMS[0],
          choice: right(ITEMS[0]),
        },
      }),
    ).rejects.toMatchObject({ code: "FINISHED" });
    expect(await w.rows(MON)).toEqual(before);
    expect(await w.days(MON, MON)).toEqual([digest]);
  });

  it("같은 날의 행은 과제 · 학생 차례다", async () => {
    const both = [
      [KIM, CLASS],
      [LEE, CLASS],
    ] as const;
    const homeworks = [await w.issue(both), await w.issue(both)];
    for (const id of [...homeworks].reverse())
      for (const student of [LEE, KIM]) await w.solve(id, student, MON);
    expect(
      (await w.rows(MON)).map((r) => [r.sourceTestId, r.sourceStudentId]),
    ).toEqual(
      [...homeworks]
        .sort()
        .flatMap((id) => [KIM, LEE].map((student) => [id, source(student)])),
    );
  });
});

describe("영어 듣기 과제 결과 — 화면의 수와 같다", () => {
  const TARGETS = [
    [KIM, CLASS],
    [LEE, CLASS],
  ] as const;

  /** 통로의 행 전부(월 ~ 수)를 교사 화면 셋과 맞댄다 — 행이 있는 날과 «다 함»인 날이 같고, 수가 하나하나 같다 */
  async function matchesScreens(homeworks: readonly string[]) {
    const rows = (
      await Promise.all([MON, TUE, WED].map((date) => w.rows(date)))
    ).flat();
    const done: string[] = [];
    for (const homework of homeworks) {
      const check = await w.service.homeworkCheck(TEACHER, homework, "2026-12");
      for (const { studentId, marks, exam } of check.rows)
        for (const [date, mark] of Object.entries(marks)) {
          if (mark !== "done") continue;
          done.push(`${homework}|${source(studentId)}|${date}`);
          const row = rows.find(
            (r) =>
              r.sourceTestId === homework &&
              r.sourceStudentId === source(studentId) &&
              r.testDate === date,
          );
          // A4 의 그날 줄 · 교사의 «그날 기록»
          const report = await w.service.studentReport(TEACHER, studentId, {
            from: MON,
            to: WED,
            homeworkId: homework,
          });
          const line = report.days.find((d) => d.date === date)!;
          const shown = await w.service.homeworkDay(
            TEACHER,
            homework,
            studentId,
            date,
          );
          expect(shown.mark).toBe("done");
          expect(row).toMatchObject({
            questionCount: line.planned,
            dictationScore: line.dictationScore,
          });
          expect(row!.dictationScore).toBe(shown.dictation?.firstScore ?? null);
          if (row!.mode === "exam") {
            // 실전 — 세 화면이 보이는 그 판의 점수. «첫 답»(`firstTryCorrect`)이 아니다
            const [paper] = report.homeworks;
            for (const days of [exam!.days, paper!.exam!.days, [shown.exam!]])
              expect(days.find((d) => d.date === date)).toMatchObject({
                finished: true,
                score: row!.score,
                correct: row!.correctCount,
                total: row!.questionCount,
              });
          } else {
            // 한 문항씩 — «한 번에 맞힘». 점수는 어느 화면에도 없다
            expect(row!.score).toBeNull();
            expect(row!.correctCount).toBe(line.firstTryCorrect);
            expect(row!.correctCount).toBe(
              shown.items.filter((i) => i.correct).length,
            );
            expect([exam, shown.exam]).toEqual([undefined, undefined]);
          }
        }
    }
    expect(
      rows
        .map((r) => `${r.sourceTestId}|${r.sourceStudentId}|${r.testDate}`)
        .sort(),
    ).toEqual(done.sort());
    return rows;
  }

  it("두 방식 · 늦은 몫 · 하다 만 날 · 안 한 날을 섞어도 검사표 · 그날 기록 · A4 와 같다", async () => {
    vi.setSystemTime(at(MON));
    const steps = await w.issue(TARGETS);
    await w.solve(steps, KIM, MON, { choose: wrong, sloppy: true });
    await w.solve(steps, LEE, MON, { only: 1 });
    vi.setSystemTime(at(WED));
    await w.solve(steps, KIM, TUE);
    // 같은 문항을 다시 낸 과제 — 이번에는 다 맞혔어도 «맞은 수»는 처음 고른 답으로 센다(A4 · 검사표의 셈)
    const again = await w.issue(TARGETS);
    await w.solve(again, KIM, MON);
    const rows = await matchesScreens([steps, again]);
    expect(rows).toHaveLength(3);
    expect(rows.find((r) => r.sourceTestId === again)).toMatchObject({
      correctCount: 0,
      dictationScore: null,
    });
    expect(rows.filter((r) => r.dictationScore !== null)).toHaveLength(1);
  });

  it("«실전처럼» 낸 과제도 같다 — 다 친 날 · 치는 중인 날", async () => {
    const exam = await w.issue(TARGETS, { mode: "exam" });
    await w.sit(exam, KIM, MON, (id) =>
      id === ITEMS[1] ? right(id) : wrong(id),
    );
    await w.sit(exam, KIM, TUE);
    await w.open(exam, LEE, MON);
    const rows = await matchesScreens([exam]);
    expect(rows.map((r) => [r.testDate, r.score])).toEqual([
      [MON, 50],
      [TUE, 100],
    ]);
  });

  it("예전에 틀린 문항을 실전으로 다시 맞히면 그 판의 점수가 나간다 — 첫 답으로 세지 않는다", async () => {
    const steps = await w.issue(TARGETS);
    await w.solve(steps, KIM, MON, { choose: wrong });
    vi.setSystemTime(at(WED, "13:00"));
    const exam = await w.issue(TARGETS, { mode: "exam" });
    await w.sit(exam, KIM, MON);
    const rows = await matchesScreens([steps, exam]);
    expect(rows.map((r) => [r.mode, r.correctCount, r.score]).sort()).toEqual([
      ["exam", 2, 100],
      ["steps", 0, null],
    ]);
  });

  it("문항의 정답을 고쳐 세트의 판이 오르면 맞은 수가 화면과 같이 바뀌고, 그날의 지문도 바뀐다", async () => {
    const homework = await w.issue(TARGETS);
    await w.solve(homework, KIM, MON, { choose: wrong });
    const [before] = await w.days(MON, MON);
    expect(await w.rows(MON)).toMatchObject([{ correctCount: 0 }]);
    await w.putSet({
      ...SET,
      items: SET.items.map((i) =>
        i.itemId === ITEMS[0] ? { ...i, answer: wrong(i.itemId) } : i,
      ),
    });
    const [after] = await w.days(MON, MON);
    expect(after!.sha256).not.toBe(before!.sha256);
    expect(await matchesScreens([homework])).toMatchObject([
      { correctCount: 1 },
    ]);
    // 원본 스위치를 끄면 고친 정답을 읽지 못해 수가 풀 때의 판정으로 돌아간다 — 그날을 다시 받아 가게 지문도 바뀐다
    vi.stubEnv("ENGLISH_LISTENING_NATIONAL_IMPORT", "off");
    expect(await w.rows(MON)).toMatchObject([{ correctCount: 0 }]);
    const [off] = await w.days(MON, MON);
    expect(off!.sha256).not.toBe(after!.sha256);
  });

  it("반의 에이와 번호가 바뀌면 행이 바뀌므로 그날의 지문도 바뀐다", async () => {
    const homework = await w.issue([[KIM, CLASS]]);
    await w.solve(homework, KIM, MON);
    const [before] = await w.days(MON, MON);
    const moved = source(LOCAL_CLASS);
    w.tables.class.find((c) => c.id === CLASS)!.eywaClassId = moved;
    expect(await w.rows(MON)).toMatchObject([{ sourceClassId: moved }]);
    const [after] = await w.days(MON, MON);
    expect(after!.sha256).not.toBe(before!.sha256);
  });
});

describe("영어 듣기 과제 결과 — 나가면 안 되는 것", () => {
  it("이 연결의 학생만 — 에이와에 없는 학생 · 시험용 학생 · 다른 연결의 학생은 뺀다", async () => {
    const students = [KIM, LOCAL, TESTER, FOREIGN];
    const homework = await w.issue(students.map((id) => [id, CLASS] as const));
    for (const id of students) await w.solve(homework, id, MON);
    expect((await w.rows(MON)).map((r) => r.sourceStudentId)).toEqual([
      source(KIM),
    ]);

    // 연결은 같아도 지금 지점이 다르면 뺀다 — 두 조건을 따로 잰다
    const kim = w.tables.student.find((s) => s.id === KIM)!;
    kim.branchId = OTHER_BRANCH;
    expect(await w.rows(MON)).toEqual([]);
    Object.assign(kim, { branchId: BRANCH, eywaBindingId: OTHER_BINDING });
    expect(await w.rows(MON)).toEqual([]);
  });

  it("반으로 건 과제는 이 연결 · 이 지점의 반만 — 수학 통로와 같은 규칙", async () => {
    const mine = await w.issue([[KIM, CLASS]]);
    const local = await w.issue([[KIM, LOCAL_CLASS]]);
    const foreign = await w.issue([[KIM, FOREIGN_CLASS]]);
    for (const id of [mine, local, foreign]) await w.solve(id, KIM, MON);
    expect((await w.rows(MON)).map((r) => r.sourceTestId)).toEqual([mine]);
    // 연결은 같아도 다른 지점의 반
    w.tables.class.find((c) => c.id === CLASS)!.branchId = OTHER_BRANCH;
    expect(await w.rows(MON)).toEqual([]);
  });

  it("따로 고른 학생의 과제는 이 지점이 낸 것만 — 다른 지점 · 지점 없는 과제는 뺀다", async () => {
    const mine = await w.issue([[KIM, null]]);
    const other = await w.issue([[KIM, null]], {
      by: OUTSIDER,
      branch: OTHER_BRANCH,
    });
    const none = await w.issue([[KIM, null]], { by: OUTSIDER, branch: null });
    for (const id of [mine, other, none]) await w.solve(id, KIM, MON);
    expect((await w.rows(MON)).map((r) => r.sourceTestId)).toEqual([mine]);
  });

  it("다른 지점의 서비스 관리자가 이 지점의 반에 낸 과제는 나간다 — 받는 반이 이 지점의 것이다", async () => {
    const homework = await w.issue([[KIM, CLASS]], {
      by: OUTSIDER,
      branch: OTHER_BRANCH,
    });
    await w.solve(homework, KIM, MON);
    expect(await w.rows(MON)).toMatchObject([
      { sourceTestId: homework, sourceStudentId: source(KIM) },
    ]);
  });

  it.each(["steps", "exam"] as const)(
    "취소한 과제 · 대상에서 뺀 학생은 행이 없다(%s)",
    async (mode) => {
      const homework = await w.issue(
        [
          [KIM, CLASS],
          [LEE, CLASS],
        ],
        { mode },
      );
      for (const id of [KIM, LEE])
        await (mode === "exam" ? w.sit : w.solve)(homework, id, MON);
      expect(await w.rows(MON)).toHaveLength(2);
      // 대상에서 빼는 화면은 듣기에 아직 없다 — 그 칸(`revoked_at`)만 적어 본다
      await w.pg.query(
        `UPDATE english_listening_practice_homework_target SET revoked_at = now() WHERE student_id = $1`,
        [LEE],
      );
      expect((await w.rows(MON)).map((r) => r.sourceStudentId)).toEqual([
        source(KIM),
      ]);
      const { revision } = await w.service.getHomework(TEACHER, homework);
      await w.service.cancelHomework(TEACHER, homework, revision);
      expect(await w.rows(MON)).toEqual([]);
    },
  );

  it("다 끝내지 않은 몫 · 풀이 중인 문항 · 치는 중인 실전은 행이 없다", async () => {
    const steps = await w.issue([[KIM, CLASS]]);
    await w.solve(steps, KIM, MON, { only: 1 });
    expect(await w.rows(MON)).toEqual([]);
    // 둘째 문항을 열고 틀려 받아쓰기 중 — 답은 골랐지만 끝나지 않았다
    const session = studentSession(KIM);
    const run = await w.service.startRun(session, {
      setId: SET.setId,
      itemId: ITEMS[1],
      homeworkId: steps,
      homeworkDate: MON,
    });
    await w.service.runCommand(session, run.runId, {
      revision: run.revision,
      event: { type: "answer", choice: wrong(ITEMS[1]) },
    });
    expect(await w.rows(MON)).toEqual([]);

    const exam = await w.issue([[LEE, CLASS]], { mode: "exam" });
    await w.open(exam, LEE, MON);
    expect(await w.rows(MON)).toEqual([]);
  });
});

describe("영어 듣기 과제 결과 — 읽는 값", () => {
  it("날짜별 지문은 학생이 늘어도 질의 수가 늘지 않고, 과제의 차례 · 세트 글을 읽지 않는다", async () => {
    const homework = await w.issue([
      [KIM, CLASS],
      [LEE, CLASS],
    ]);
    await w.solve(homework, KIM, MON);
    w.asked.length = 0;
    await w.days();
    const one = w.asked.length;
    await w.solve(homework, LEE, MON);
    w.asked.length = 0;
    expect(await w.days()).toMatchObject([{ count: 2 }]);
    expect(w.asked).toHaveLength(one);
    for (const sql of w.asked) {
      expect(sql).not.toMatch(/\bdocument\b/);
      expect(sql).not.toMatch(/h\.sequence(?!\))/);
    }
  });
});

describe("영어 듣기 과제 결과 — 문", () => {
  it("서명이 없거나 다른 연결을 물으면 거절한다", async () => {
    await refused(
      await w.day(MON, BINDING, false),
      "invalid_or_conflicting_request",
    );
    await refused(await w.day(MON, OTHER_BINDING), "binding_mismatch");
    await refused(await w.list(MON, WED, OTHER_BINDING), "binding_mismatch");
  });

  it.each([
    ["듣기평가 연습 스위치", "ENGLISH_LISTENING_PRACTICE", "ON"],
    ["서비스 전체 스위치", "ENGLISH_LISTENING_ENABLED", "false"],
  ])("%s가 꺼져 있으면 두 주소 모두 없는 주소다", async (_what, key, value) => {
    vi.stubEnv(key, value);
    for (const response of [await w.day(), await w.list()]) {
      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({
        error: { code: "NOT_FOUND" },
      });
    }
    expect(w.asked).toEqual([]);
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
    await w.pg.exec("DROP TABLE english_listening_practice_homework CASCADE");
    await refused(await w.day(), "invalid_or_conflicting_request");
    await refused(await w.list(), "invalid_or_conflicting_request");
  });

  it("날짜 · 기간이 틀리면 수학 통로와 같은 까닭으로 거절한다", async () => {
    await refused(await w.day("2026-02-30"), "invalid_date");
    await refused(await w.list("x", WED), "invalid_date");
    await refused(await w.list(WED, MON), "invalid_window");
    await refused(await w.list("2026-01-01", WED), "invalid_window");
  });
});
