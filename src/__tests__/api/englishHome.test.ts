// @vitest-environment node
/** GET /api/english/home — 영어 «오늘 수업»의 그날 할 과제. 두 과제의 질의는 실제 표(PGlite)로 돌린다. */
import type { PGlite } from "@electric-sql/pglite";
import { NextRequest } from "next/server";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { homeEnglishResponseSchema } from "@/contracts/home.contract";
import type { PracticeDatabase } from "@/lib/english/listening/practice/store";
import type { ReadingDatabase } from "@/lib/english/reading/store";
import { readingPglite } from "../helpers/englishReadingFixture";
import { practicePglite, uuid } from "../helpers/listeningPracticeFixture";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  classes: vi.fn(),
  readingSql: { query: vi.fn() },
  practiceSql: { query: vi.fn() },
  reading: vi.fn(),
  listening: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({ getSessionUser: mocks.session }));
vi.mock("@/lib/db", () => ({ db: { class: { findMany: mocks.classes } } }));
vi.mock("@/lib/readingTaskSwitch", () => ({
  readingTaskEnabled: mocks.reading,
}));
vi.mock("@/lib/listeningPilot", () => ({
  listeningPracticeEnabled: mocks.listening,
  listeningServiceEnabled: () => true,
}));
vi.mock("@/lib/english/reading/runtime.server", () => ({
  readingDatabase: mocks.readingSql,
}));
vi.mock("@/lib/english/listening/practice/runtime.server", () => ({
  practiceDatabase: mocks.practiceSql,
}));

import { GET } from "@/app/api/english/home/route";
import {
  listeningHomeTasks,
  readingHomeTasks,
} from "@/lib/english/home.server";

/** 2026-12-26(토) 14:00 KST — 이 주는 12-21(월) ~ 12-27(일) */
const NOW = new Date("2026-12-26T05:00:00Z");
const TODAY = "2026-12-26";
const [T1, T2, B1, B2, C1, C2] = [1, 2, 3, 5, 4, 6].map(uuid) as [
  string,
  string,
  string,
  string,
  string,
  string,
];
const S = [11, 12, 13, 14, 15].map(uuid) as [
  string,
  string,
  string,
  string,
  string,
];
const viewer = { id: T1, isAdmin: false, branchId: B1 };
const session = {
  ...viewer,
  name: "이영어",
  email: "private@example.com",
  menus: ["english-school", "english-library", "english-listening"],
};
const call = (query = "") =>
  GET(new NextRequest(`http://localhost/api/english/home${query}`));
const read = async (query = "") => {
  const response = await call(query);
  expect(response.status).toBe(200);
  return homeEnglishResponseSchema.parse(await response.json()).data;
};
/** 시험이 이름을 읽으므로 이름 칸을 더한다 */
const NAMES = `
  ALTER TABLE student ADD COLUMN name text;
  UPDATE student SET name = '학생 ' || right(id::text, 2);
`;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  mocks.session.mockReset().mockResolvedValue(session);
  mocks.classes.mockReset().mockResolvedValue([]);
  mocks.readingSql.query.mockReset().mockResolvedValue([]);
  mocks.practiceSql.query.mockReset().mockResolvedValue([]);
  mocks.reading.mockReset().mockReturnValue(true);
  mocks.listening.mockReset().mockReturnValue(true);
});
afterEach(() => vi.useRealTimers());

describe("GET /api/english/home", () => {
  const nothingRead = () => {
    expect(mocks.readingSql.query).not.toHaveBeenCalled();
    expect(mocks.practiceSql.query).not.toHaveBeenCalled();
  };

  it("로그인하지 않으면 401 · 영어 «오늘 수업»이 없으면 403 · 날짜가 아니면 400", async () => {
    mocks.session.mockResolvedValueOnce(null);
    expect((await call()).status).toBe(401);
    mocks.session.mockResolvedValueOnce({
      ...session,
      menus: ["english-library"],
    });
    expect((await call()).status).toBe(403);
    for (const query of ["?day=2026-13-01", "?day=today", "?week=1"])
      expect((await call(query)).status).toBe(400);
    nothingRead();
  });

  it("메뉴나 스위치가 꺼진 과제는 읽지 않는다 — «못 읽음»도 아니다", async () => {
    mocks.session.mockResolvedValueOnce({
      ...session,
      menus: ["english-school", "english-library"],
    });
    mocks.reading.mockReturnValue(false);
    expect(await read()).toMatchObject({
      today: TODAY,
      day: TODAY,
      classes: [],
      pending: [],
      failed: [],
    });
    nothingRead();
  });

  it("한쪽을 못 읽어도 다른 쪽은 나가고, 못 읽은 쪽을 알린다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.practiceSql.query.mockRejectedValue(new Error("no table"));
    mocks.readingSql.query.mockResolvedValue([
      {
        task_id: uuid(701),
        title: "3과",
        start_date: "2026-12-20",
        end_date: TODAY,
        student_id: S[0],
        class_id: C1,
        name: "학생 가",
        pending: null,
        started: false,
      },
      {
        task_id: uuid(701),
        title: "3과",
        start_date: "2026-12-20",
        end_date: TODAY,
        student_id: S[1],
        class_id: null,
        name: "학생 나",
        pending: 2,
        started: true,
      },
    ]);
    mocks.classes.mockResolvedValue([
      {
        id: C1,
        name: "중1 A반",
        grade: "중1",
        userId: T1,
        user: { name: "이영어" },
        eywaSchedules: null,
      },
    ]);
    const data = await read();
    expect(data.failed).toEqual(["listening"]);
    // 반마다 제 학생만 싣고, 반 없이 낸 학생은 맨 아래 한 줄
    expect(data.classes).toEqual([
      expect.objectContaining({
        classId: C1,
        name: "중1 A반",
        students: [{ id: S[0], name: "학생 가" }],
        works: [
          {
            kind: "reading",
            taskId: uuid(701),
            title: "3과",
            endDate: TODAY,
            items: [{ studentId: S[0], state: "open", testId: null }],
          },
        ],
      }),
      expect.objectContaining({
        classId: null,
        name: "따로 낸 학생",
        students: [{ id: S[1], name: "학생 나" }],
      }),
    ]);
    // 담당은 관리자에게만 싣는다
    expect(data.classes[0]).not.toHaveProperty("owner");
    expect(data.pending).toEqual([
      { taskId: uuid(701), title: "3과", count: 2 },
    ]);
    expect(
      data.week.map((item) => [item.day.slice(8), item.count, item.flags]),
    ).toEqual([
      ["21", 1, 0],
      ["22", 1, 0],
      ["23", 1, 0],
      ["24", 1, 0],
      ["25", 1, 0],
      ["26", 1, 1],
      ["27", 0, 0],
    ]);
  });
});

describe("지문 과제 — 실제 SQL", () => {
  let pg: PGlite;
  let db: ReadingDatabase;
  const task = async (
    n: number,
    start: string,
    end: string | null,
    over: { owner?: string; branch?: string; cancelled?: boolean } = {},
  ) => {
    await pg.query(
      `INSERT INTO english_reading_task (id, owner_id, branch_id, request_id, request_digest, title, snapshot, rules, start_date, end_date, cancelled_at)
       VALUES ($1, $2, $3, $4, $5, $6, '{}', '{}', $7, $8, $9)`,
      [
        uuid(n),
        over.owner ?? T1,
        over.branch ?? B1,
        uuid(n + 1000),
        "0".repeat(64),
        `과제 ${n}`,
        start,
        end,
        over.cancelled ? "2026-12-21T00:00:00Z" : null,
      ],
    );
  };
  const target = (
    n: number,
    student: string,
    classId: string | null = C1,
    revoked = false,
  ) =>
    pg.query(
      `INSERT INTO english_reading_target (task_id, student_id, class_id, revoked_at) VALUES ($1, $2, $3, $4)`,
      [uuid(n), student, classId, revoked ? "2026-12-21T00:00:00Z" : null],
    );
  let attempts = 0;
  /** `pending` 이 null 이면 아직 안 냈다 */
  const attempt = (
    n: number,
    student: string,
    ordinal: number,
    pending: number | null,
  ) =>
    pg.query(
      `INSERT INTO english_reading_attempt (id, task_id, student_id, ordinal, state, grade, score, correct, pending, total, started_at, submitted_at)
       VALUES ($1, $2, $3, $4, '{}', $5, $6, $7, $8, $9, now(), $10)`,
      [
        uuid(5000 + ++attempts),
        uuid(n),
        student,
        ordinal,
        ...(pending === null
          ? [null, null, null, null, null, null]
          : ["{}", 50, 1, pending, 10, "2026-12-26T01:00:00Z"]),
      ],
    );

  beforeAll(async () => {
    ({ pg, db } = await readingPglite({
      users: [T1, T2],
      branches: [B1, B2],
      classes: [C1, C2],
      students: S,
    }));
    await pg.exec(NAMES);
    // 701: 이 주 내내 — 판정 대기 · 다시 풀어 끝냄 · 푸는 중 · 아직 · 뺀 학생
    await task(701, "2026-12-20", "2026-12-30");
    for (const student of S.slice(0, 2)) await target(701, student);
    await target(701, S[2], C2);
    await target(701, S[3], null);
    await target(701, S[4], C1, true);
    await attempt(701, S[0], 1, 2);
    await attempt(701, S[1], 1, 3);
    await attempt(701, S[1], 2, 0);
    await attempt(701, S[2], 1, null);
    // 702: 마감이 없고 모두 냈다 — 더 할 것이 없다 · 703: 마감이 없고 아직 — 시작한 날부터 선다
    await task(702, "2026-12-20", null);
    await target(702, S[0]);
    await attempt(702, S[0], 1, 0);
    await task(703, "2026-12-25", null);
    await target(703, S[0]);
    // 704: 지난 과제지만 판정이 남았다
    await task(704, "2026-12-01", "2026-12-10");
    await target(704, S[0]);
    await attempt(704, S[0], 1, 1);
    // 안 서는 것: 취소 · 다음 주 · 남의 과제
    await task(705, "2026-12-20", "2026-12-30", { cancelled: true });
    await target(705, S[0]);
    await attempt(705, S[0], 1, 4);
    await task(706, "2026-12-28", "2026-12-30");
    await target(706, S[0]);
    await task(707, "2026-12-20", "2026-12-30", { owner: T2, branch: B2 });
    await target(707, S[4]);
  });
  afterAll(() => pg.close());

  it("학생의 상태는 가장 최근에 낸 차수로 정하고, 뺀 학생은 싣지 않는다", async () => {
    const { tasks } = await readingHomeTasks(db, viewer, TODAY);
    expect(tasks.map((item) => [item.taskId, item.days.length])).toEqual([
      [uuid(701), 7],
      [uuid(703), 3],
    ]);
    expect(
      tasks[0]!.targets.map((one) => [one.name, one.classId, one.state]).sort(),
    ).toEqual([
      ["학생 11", C1, "pending"],
      ["학생 12", C1, "done"],
      ["학생 13", C2, "partial"],
      ["학생 14", null, "open"],
    ]);
  });

  it("판정 대기는 마감이 지난 과제까지 센다", async () => {
    const { pending } = await readingHomeTasks(db, viewer, TODAY);
    expect(pending.map((item) => [item.taskId, item.count]).sort()).toEqual([
      [uuid(701), 2],
      [uuid(704), 1],
    ]);
  });

  it("그날의 과제가 아니면 학생을 싣지 않고, 소유 범위를 지킨다", async () => {
    const monday = await readingHomeTasks(db, viewer, "2026-12-21");
    expect(
      monday.tasks.map((item) => [item.taskId, item.targets.length]),
    ).toEqual([
      [uuid(701), 4],
      [uuid(703), 0],
    ]);
    const other = await readingHomeTasks(
      db,
      { id: T2, isAdmin: false, branchId: B2 },
      TODAY,
    );
    expect(other.tasks.map((item) => item.taskId)).toEqual([uuid(707)]);
    expect(other.pending).toEqual([]);
    const all = await readingHomeTasks(
      db,
      { id: T2, isAdmin: true, isSuperAdmin: true, branchId: null },
      TODAY,
    );
    expect(all.tasks).toHaveLength(3);
  });
});

describe("듣기 과제 — 실제 SQL", () => {
  let pg: PGlite;
  let db: PracticeDatabase;
  const homework = async (
    n: number,
    over: Partial<{
      owner: string;
      branch: string;
      start: string;
      end: string;
      weekdays: number[];
      itemsPerDay: number;
      items: number;
      mode: "exam";
      cancelled: boolean;
    }> = {},
  ) => {
    const startDate = over.start ?? "2026-12-19";
    const endDate = over.end ?? "2027-01-20";
    await pg.query(
      `INSERT INTO english_listening_practice_homework
         (id, owner_id, branch_id, request_id, request_digest, settings, sequence, start_date, end_date, created_at, cancelled_at, mode)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, now(), $10, $11)`,
      [
        uuid(n),
        over.owner ?? T1,
        over.branch ?? B1,
        uuid(n + 1000),
        "0".repeat(64),
        JSON.stringify({
          start: { mode: "round", grade: "middle2", year: 2026, round: 1 },
          weekdays: over.weekdays ?? [6],
          itemsPerDay: over.itemsPerDay ?? 2,
          startDate,
          endDate,
        }),
        JSON.stringify(Array.from({ length: over.items ?? 20 }, () => ({}))),
        startDate,
        endDate,
        over.cancelled ? "2026-12-21T00:00:00Z" : null,
        over.mode ?? null,
      ],
    );
  };
  const target = (
    n: number,
    student: string,
    classId: string | null = C1,
    revoked = false,
  ) =>
    pg.query(
      `INSERT INTO english_listening_practice_homework_target (homework_id, student_id, class_id, revoked_at)
       VALUES ($1, $2, $3, $4)`,
      [uuid(n), student, classId, revoked ? "2026-12-21T00:00:00Z" : null],
    );
  let runs = 0;
  const run = (n: number, student: string, date: string, done = true) =>
    pg.query(
      `INSERT INTO english_listening_practice_run
         (id, student_id, owner_id, branch_id, homework_id, homework_date, set_id, item_id, state, phase, started_at, finished_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, '{}', $9, now(), $10)`,
      [
        uuid(6000 + ++runs),
        student,
        T1,
        B1,
        uuid(n),
        date,
        uuid(50),
        uuid(100 + runs),
        done ? "done" : "question",
        done ? "2026-12-26T01:00:00Z" : null,
      ],
    );
  /** 문항 하나짜리 판 — `shownAt` 뒤 50초가 지나면 시각이 닫는다 */
  const exam = (n: number, student: string, shownAt: string, done = false) =>
    pg.query(
      `INSERT INTO english_listening_practice_homework_exam
         (id, homework_id, homework_date, student_id, owner_id, branch_id, state, grade, score, correct, total, started_at, finished_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        uuid(7000 + ++runs),
        uuid(n),
        TODAY,
        student,
        T1,
        B1,
        JSON.stringify({
          v: 2,
          startedAt: shownAt,
          finishedAt: done ? shownAt : null,
          current: 0,
          items: [
            { itemId: uuid(101), type: "reply", answer: 1, choiceCount: 5 },
          ],
          steps: [
            {
              items: [0],
              durationMs: 30_000,
              shownAt,
              playedAt: null,
              audioEndedAt: null,
            },
          ],
          entries: [{ choice: null, answeredAt: null, timedOut: false }],
        }),
        ...(done ? ["{}", 0, 0, 1] : [null, null, null, null]),
        shownAt,
        done ? shownAt : null,
      ],
    );

  beforeAll(async () => {
    ({ pg, db } = await practicePglite({
      users: [T1, T2],
      branches: [B1, B2],
      classes: [C1, C2],
      students: S,
    }));
    await pg.exec(NAMES);
    // 801: 토요일마다 두 문항 — 두 문항을 다 끝냄 · 하나만 · 풀다 만 것 · 지난 토요일만 · 뺀 학생
    await homework(801);
    for (const student of S.slice(0, 4)) await target(801, student);
    await target(801, S[4], C1, true);
    await run(801, S[0], TODAY);
    await run(801, S[0], TODAY);
    await run(801, S[1], TODAY);
    await run(801, S[2], TODAY, false);
    await run(801, S[3], "2026-12-19");
    // 802: 월 · 수에만 — 오늘은 쉬는 날
    await homework(802, { weekdays: [1, 3], end: "2026-12-30" });
    await target(802, S[0]);
    // 803: «실전처럼» — 끝냄 · 시각이 닫은 판 · 지금 푸는 판 · 안 엶
    await homework(803, { mode: "exam", itemsPerDay: 1, end: "2027-02-01" });
    for (const student of S.slice(0, 4)) await target(803, student, C2);
    await exam(803, S[0], "2026-12-26T01:00:00.000Z", true);
    await exam(803, S[1], "2026-12-26T01:00:00.000Z");
    await exam(803, S[2], "2026-12-26T04:59:50.000Z");
    // 안 서는 것: 취소 · 지난주에 끝남 · 다음 주 · 문항을 다 낸 과제 · 남의 과제
    await homework(804, { cancelled: true });
    await homework(805, { end: "2026-12-20" });
    await homework(806, { start: "2026-12-28" });
    await homework(807, { items: 2 });
    await homework(808, { owner: T2, branch: B2 });
  });
  afterAll(() => pg.close());

  const states = (targets: { name: string; state: string }[]) =>
    targets.map((one) => [one.name, one.state]).sort();

  it("그날 몫을 다 끝내야 «끝냄» — 하나만 한 것 · 풀다 만 것은 «푸는 중»", async () => {
    const tasks = await listeningHomeTasks(db, viewer, TODAY, NOW);
    expect(tasks.map((item) => [item.taskId, item.endDate, item.days])).toEqual(
      [
        [uuid(802), "2026-12-30", ["2026-12-21", "2026-12-23"]],
        [uuid(801), "2027-01-20", [TODAY]],
        [uuid(803), "2027-02-01", [TODAY]],
      ],
    );
    // 쉬는 날에는 학생을 싣지 않는다
    expect(tasks[0]!.targets).toEqual([]);
    expect(tasks[1]!.title).toBe("하루 2문항");
    expect(states(tasks[1]!.targets)).toEqual([
      ["학생 11", "done"],
      ["학생 12", "partial"],
      ["학생 13", "partial"],
      ["학생 14", "open"],
    ]);
  });

  it("«실전처럼»은 그날의 판이 끝나야 끝난 것이다 — 시각이 닫은 판도 끝난 판이다", async () => {
    const tasks = await listeningHomeTasks(db, viewer, TODAY, NOW);
    expect(tasks[2]!.title).toBe("실전처럼 1문항");
    expect(states(tasks[2]!.targets)).toEqual([
      ["학생 11", "done"],
      ["학생 12", "done"],
      ["학생 13", "partial"],
      ["학생 14", "open"],
    ]);
  });

  it("과제의 소유 범위를 지킨다", async () => {
    const other = await listeningHomeTasks(
      db,
      { id: T2, isAdmin: false, branchId: B2 },
      TODAY,
      NOW,
    );
    expect(other.map((item) => item.taskId)).toEqual([uuid(808)]);
    const all = await listeningHomeTasks(
      db,
      { id: T2, isAdmin: true, isSuperAdmin: true, branchId: null },
      TODAY,
      NOW,
    );
    expect(all).toHaveLength(4);
  });
});
