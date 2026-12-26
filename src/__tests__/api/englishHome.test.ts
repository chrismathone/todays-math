// @vitest-environment node
/** GET /api/english/home — 영어 «오늘 작업»의 진행 중인 과제. 듣기 질의는 실제 표(PGlite)로 돌린다. */
import type { PGlite } from "@electric-sql/pglite";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { homeEnglishResponseSchema } from "@/contracts/home.contract";
import type { PracticeDatabase } from "@/lib/english/listening/practice/store";
import { practicePglite, uuid } from "../helpers/listeningPracticeFixture";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  listTasks: vi.fn(),
  practice: { query: vi.fn() },
  reading: vi.fn(),
  listening: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({ getSessionUser: mocks.session }));
vi.mock("@/lib/readingTaskSwitch", () => ({
  readingTaskEnabled: mocks.reading,
}));
vi.mock("@/lib/listeningPilot", () => ({
  listeningPracticeEnabled: mocks.listening,
  listeningServiceEnabled: () => true,
}));
vi.mock("@/lib/english/reading/runtime.server", () => ({
  readingDatabase: {},
}));
vi.mock("@/lib/english/reading/store", () => ({ listTasks: mocks.listTasks }));
vi.mock("@/lib/english/listening/practice/runtime.server", () => ({
  practiceDatabase: mocks.practice,
}));

import { GET } from "@/app/api/english/home/route";
import {
  listeningHomeTasks,
  readingHomeTasks,
} from "@/lib/english/home.server";

const TODAY = "2026-12-26"; // 토
const viewer = { id: uuid(1), isAdmin: false, branchId: uuid(3) };
const session = {
  ...viewer,
  name: "이영어",
  email: "private@example.com",
  menus: ["english-school", "english-library", "english-listening"],
};
const task = (over: object) => ({
  id: uuid(700),
  title: "3과 본문",
  start_date: "2026-12-20",
  end_date: "2026-12-30",
  created_at: "",
  cancelled_at: null,
  released_at: null,
  total: 10,
  targets: 4,
  submitted: 1,
  pending: 0,
  ...over,
});
const call = () => GET();

beforeEach(() => {
  mocks.session.mockReset().mockResolvedValue(session);
  mocks.listTasks.mockReset().mockResolvedValue([]);
  mocks.practice.query.mockReset().mockResolvedValue([]);
  mocks.reading.mockReset().mockReturnValue(true);
  mocks.listening.mockReset().mockReturnValue(true);
});

describe("GET /api/english/home", () => {
  it("로그인하지 않으면 401 · 영어 «오늘 작업»이 없으면 403", async () => {
    mocks.session.mockResolvedValueOnce(null);
    expect((await call()).status).toBe(401);
    mocks.session.mockResolvedValueOnce({
      ...session,
      menus: ["english-library"],
    });
    expect((await call()).status).toBe(403);
    expect(mocks.listTasks).not.toHaveBeenCalled();
    expect(mocks.practice.query).not.toHaveBeenCalled();
  });

  it("메뉴나 스위치가 꺼진 과제는 읽지 않고 null 로 낸다", async () => {
    mocks.session.mockResolvedValueOnce({
      ...session,
      menus: ["english-school", "english-library"],
    });
    mocks.reading.mockReturnValue(false);
    const { data } = homeEnglishResponseSchema.parse(
      await (await call()).json(),
    );
    expect(data).toMatchObject({ reading: null, listening: null, failed: [] });
    expect(mocks.listTasks).not.toHaveBeenCalled();
    expect(mocks.practice.query).not.toHaveBeenCalled();
  });

  it("한쪽을 못 읽어도 다른 쪽은 나가고, 못 읽은 쪽을 알린다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.practice.query.mockRejectedValue(new Error("no table"));
    const response = await call();
    expect(response.status).toBe(200);
    const { data } = homeEnglishResponseSchema.parse(await response.json());
    expect(data).toMatchObject({
      reading: [],
      listening: null,
      failed: ["listening"],
    });
  });
});

describe("지문 과제", () => {
  it("취소 · 먼 과제 · 다 끝난 과제는 빼고, 마감이 가까운 것부터 — 판정이 남았으면 지난 과제도 선다", async () => {
    mocks.listTasks.mockResolvedValue([
      task({ id: uuid(701), title: "마감 없음", end_date: null }),
      task({ id: uuid(702), title: "취소", cancelled_at: "2026-12-21" }),
      task({ id: uuid(703), title: "먼 과제", start_date: "2027-01-03" }),
      task({ id: uuid(704), title: "이레 뒤", start_date: "2027-01-02" }),
      task({ id: uuid(705), title: "끝남", end_date: "2026-12-25" }),
      task({
        id: uuid(706),
        title: "판정 남음",
        end_date: "2026-12-25",
        pending: 2,
      }),
      task({ id: uuid(707), title: "오늘 마감", end_date: TODAY }),
    ]);
    const tasks = await readingHomeTasks({ query: vi.fn() }, viewer, TODAY);
    expect(tasks.map((item) => item.title)).toEqual([
      "판정 남음",
      "오늘 마감",
      "이레 뒤",
      "마감 없음",
    ]);
    expect(tasks[0]).toMatchObject({ targets: 4, done: 1, pending: 2 });
  });
});

describe("듣기 과제 — 실제 SQL", () => {
  const [T1, T2, B1, B2, C1, C2] = [1, 2, 3, 5, 4, 6].map(uuid) as string[];
  const students = [11, 12, 13, 14].map(uuid);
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
      cancelled: boolean;
    }> = {},
  ) => {
    await pg.query(
      `INSERT INTO english_listening_practice_homework
         (id, owner_id, branch_id, request_id, request_digest, settings, sequence, start_date, end_date, created_at, cancelled_at)
       VALUES ($1, $2, $3, $4, $5, $6, '[{}]', $7, $8, now(), $9)`,
      [
        uuid(n),
        over.owner ?? T1,
        over.branch ?? B1,
        uuid(n + 1000),
        "0".repeat(64),
        JSON.stringify({ weekdays: over.weekdays ?? [6] }),
        over.start ?? "2026-12-20",
        over.end ?? "2027-01-20",
        over.cancelled ? "2026-12-21T00:00:00Z" : null,
      ],
    );
  };
  const target = (
    n: number,
    student: string,
    classId: string | null,
    revoked = false,
  ) =>
    pg.query(
      `INSERT INTO english_listening_practice_homework_target (homework_id, student_id, class_id, revoked_at)
       VALUES ($1, $2, $3, $4)`,
      [uuid(n), student, classId, revoked ? "2026-12-21T00:00:00Z" : null],
    );
  const run = (
    id: number,
    n: number,
    student: string,
    item: number,
    date: string,
    done = true,
  ) =>
    pg.query(
      `INSERT INTO english_listening_practice_run
         (id, student_id, owner_id, branch_id, homework_id, homework_date, set_id, item_id, state, phase, started_at, finished_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, '{}', $9, now(), $10)`,
      [
        uuid(id),
        student,
        T1,
        B1,
        uuid(n),
        date,
        uuid(50),
        uuid(item),
        done ? "done" : "question",
        done ? "2026-12-26T01:00:00Z" : null,
      ],
    );

  beforeAll(async () => {
    ({ pg, db } = await practicePglite({
      users: [T1!, T2!],
      branches: [B1!, B2!],
      classes: [C1!, C2!],
      students,
    }));
    await pg.exec(`
      ALTER TABLE class ADD COLUMN name text; ALTER TABLE student ADD COLUMN name text;
      UPDATE class SET name = CASE id WHEN '${C1}' THEN '중1 A반' ELSE '중2 B반' END;
      UPDATE student SET name = '학생 ' || right(id::text, 2);
    `);
    // 801: 한 반 셋(한 명은 뺌) — 오늘 푼 사람 하나(두 문항), 어제 푼 사람 · 풀다 만 사람은 안 센다
    await homework(801);
    await target(801, students[0]!, C1!);
    await target(801, students[1]!, C1!);
    await target(801, students[2]!, C1!, true);
    await run(1, 801, students[0]!, 101, TODAY);
    await run(2, 801, students[0]!, 102, TODAY);
    await run(3, 801, students[1]!, 101, "2026-12-25");
    await run(4, 801, students[1]!, 102, TODAY, false);
    await run(5, 801, students[2]!, 101, TODAY);
    // 802: 두 반 · 오늘은 쉬는 요일 · 마감이 더 가깝다
    await homework(802, { weekdays: [1, 3], end: "2026-12-30" });
    await target(802, students[0]!, C1!);
    await target(802, students[3]!, C2!);
    // 803: 반 없이 학생만
    await homework(803, { end: "2027-02-01" });
    await target(803, students[0]!, null);
    await target(803, students[1]!, null);
    // 안 서는 것: 취소 · 끝남 · 먼 과제 · 남의 과제
    await homework(804, { cancelled: true });
    await homework(805, { end: "2026-12-25" });
    await homework(806, { start: "2027-01-03" });
    await homework(807, { owner: T2, branch: B2 });
  });
  afterAll(() => pg.close());

  it("받는 학생과 오늘 푼 학생을 센다 — 뺀 학생 · 다른 날 · 풀다 만 것은 안 센다", async () => {
    const tasks = await listeningHomeTasks(db, viewer, TODAY);
    expect(
      tasks.map((item) => [
        item.title,
        item.endDate,
        item.done,
        item.targets,
        item.dueToday,
      ]),
    ).toEqual([
      ["중1 A반 외 1개 반", "2026-12-30", 0, 2, false],
      ["중1 A반", "2027-01-20", 1, 2, true],
      ["학생 11 외 1명", "2027-02-01", 0, 2, true],
    ]);
  });

  it("과제의 소유 범위를 지킨다", async () => {
    const other = await listeningHomeTasks(
      db,
      { id: T2!, isAdmin: false, branchId: B2 },
      TODAY,
    );
    expect(other.map((item) => item.id)).toEqual([uuid(807)]);
    const all = await listeningHomeTasks(
      db,
      { id: T2!, isAdmin: true, isSuperAdmin: true, branchId: null },
      TODAY,
    );
    expect(all).toHaveLength(4);
  });
});
