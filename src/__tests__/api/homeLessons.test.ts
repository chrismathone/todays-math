// @vitest-environment node
/** GET /api/home/lessons — 수학 «오늘 수업»의 하루 시간표 */
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/home/lessons/route";
import { homeLessonsResponseSchema } from "@/contracts/home.contract";
import { operating } from "../helpers/classScope";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  classes: vi.fn(),
  tests: vi.fn(),
  draftDays: vi.fn(),
  enrollments: vi.fn(),
  students: vi.fn(),
}));
vi.mock("@/lib/eywa/managedAccounts", () => ({
  getManagedClassGrants: async () => null,
}));
vi.mock("@/lib/session", () => ({ getSessionUser: mocks.session }));
vi.mock("@/lib/db", () => ({
  db: {
    class: { findMany: mocks.classes },
    test: { findMany: mocks.tests, groupBy: mocks.draftDays },
    studentEnrollment: { findMany: mocks.enrollments },
    student: { findMany: mocks.students },
  },
}));

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const teacher = {
  id: uuid(1),
  name: "김수학",
  email: "private@example.com",
  isAdmin: false,
  branchId: null,
  menus: ["home", "teaching", "bank", "library"],
};
const own = operating({
  userId: teacher.id,
  eywaBindingId: null,
  OR: [{ branchId: null }],
});
const period = (n: number, start: string, end: string, dayOfWeek = "sat") => ({
  id: uuid(500 + n),
  dayOfWeek,
  startTime: start,
  endTime: end,
  validFrom: "2026-03-01",
  validTo: null,
  teacherId: null,
});
const cls = (n: number, name: string, eywaSchedules: unknown) => ({
  id: uuid(n),
  name,
  grade: "중1",
  userId: teacher.id,
  user: { name: teacher.name },
  eywaSchedules,
});
const LATE = cls(10, "늦은 반", [period(1, "19:00", "20:00")]);
const EARLY = cls(11, "이른 반", [
  period(2, "10:00", "10:55"),
  period(3, "10:55", "11:50"),
]);
const WEEKDAY = cls(12, "월요일 반", [period(4, "17:00", "18:00", "mon")]);
const UNKNOWN = cls(13, "시간표 없는 반", null);
const sheet = (n: number, classId: string, name: string | null) => ({
  id: uuid(n),
  classId,
  testType: "review",
  status: "draft",
  studentId: name ? uuid(n + 100) : null,
  student: name ? { name } : null,
});
const enrolled = (n: number, name: string, attendanceDays: string[]) => ({
  classId: EARLY.id,
  studentId: uuid(n),
  attendanceDays,
  student: { name },
});
const call = (query = "") =>
  GET(new NextRequest(`http://localhost/api/home/lessons${query}`));
const read = async (query = "") => {
  const response = await call(query);
  expect(response.status).toBe(200);
  return homeLessonsResponseSchema.parse(await response.json()).data;
};

beforeEach(() => {
  vi.resetAllMocks();
  // 2026-12-26 09:00 KST(토)
  vi.useFakeTimers({ now: new Date("2026-12-26T00:00:00Z"), toFake: ["Date"] });
  mocks.session.mockResolvedValue(teacher);
  mocks.classes.mockImplementation(({ select }) =>
    select.progresses
      ? [
          {
            id: EARLY.id,
            progresses: [
              { unit: { chapter: "문자와 식", section: "일차방정식" } },
            ],
          },
          { id: LATE.id, progresses: [] },
        ]
      : [LATE, EARLY, WEEKDAY, UNKNOWN],
  );
  mocks.tests.mockResolvedValue([
    sheet(202, EARLY.id, "박하늘"),
    sheet(201, EARLY.id, "강바다"),
  ]);
  mocks.draftDays.mockResolvedValue([
    { testDate: new Date("2026-12-26T00:00:00Z"), _count: { _all: 2 } },
    { testDate: new Date("2026-12-24T00:00:00Z"), _count: { _all: 3 } },
    { testDate: new Date("2026-12-19T00:00:00Z"), _count: { _all: 4 } },
  ]);
  mocks.enrollments.mockResolvedValue([
    enrolled(301, "강바다", []),
    enrolled(402, "정나무", ["sat"]),
    enrolled(303, "월요 학생", ["mon"]),
  ]);
  mocks.students.mockResolvedValue([
    { id: uuid(312), name: "학생 10", classId: LATE.id },
    { id: uuid(311), name: "학생 2", classId: LATE.id },
  ]);
});
afterEach(() => vi.useRealTimers());

const nothingRead = () => {
  for (const mock of [mocks.classes, mocks.tests, mocks.draftDays])
    expect(mock).not.toHaveBeenCalled();
};

describe("GET /api/home/lessons", () => {
  it("로그인하지 않으면 401 · 두 메뉴가 다 없으면 403 — 반을 읽지 않는다", async () => {
    mocks.session.mockResolvedValueOnce(null);
    expect((await call()).status).toBe(401);
    for (const menus of [["home"], ["teaching"], []]) {
      mocks.session.mockResolvedValueOnce({ ...teacher, menus });
      expect((await call()).status).toBe(403);
    }
    nothingRead();
  });

  it("날짜가 아닌 값은 400", async () => {
    for (const query of ["?day=2026-13-01", "?day=today", "?week=1"])
      expect((await call(query)).status).toBe(400);
    nothingRead();
  });

  it("오늘 수업을 시작 시각 차례로 — 이어진 교시는 한 줄, 오는 학생만 이름으로 싣는다", async () => {
    const data = await read();
    expect(data).toMatchObject({
      today: "2026-12-26",
      day: "2026-12-26",
      total: 4,
      unscheduled: 1,
    });
    expect(data.classes).toEqual([
      {
        classId: EARLY.id,
        name: "이른 반",
        grade: "중1",
        times: [{ start: "10:00", end: "11:50" }],
        unit: "일차방정식",
        // 월요일에만 오는 학생은 없고, 오늘 오지 않아도 시험지가 있는 학생(박하늘)은 이름을 달고 선다
        students: [
          { id: uuid(301), name: "강바다" },
          { id: uuid(302), name: "박하늘" },
          { id: uuid(302 + 100), name: "정나무" },
        ],
        works: [
          {
            kind: "review",
            taskId: null,
            title: null,
            endDate: null,
            items: [
              { studentId: uuid(302), state: "draft", testId: uuid(202) },
              { studentId: uuid(301), state: "draft", testId: uuid(201) },
            ],
          },
        ],
      },
      {
        classId: LATE.id,
        name: "늦은 반",
        grade: "중1",
        times: [{ start: "19:00", end: "20:00" }],
        unit: null,
        students: [
          { id: uuid(311), name: "학생 2" },
          { id: uuid(312), name: "학생 10" },
        ],
        works: [],
      },
    ]);
  });

  it("일일테스트와 확인테스트를 따로 묶고, 반 전체에게 낸 시험지는 학생 없이 싣는다", async () => {
    mocks.tests.mockResolvedValue([
      sheet(201, EARLY.id, "강바다"),
      { ...sheet(203, EARLY.id, null), testType: "daily", status: "printed" },
    ]);
    const works = (await read()).classes[0]!.works;
    expect(works.map((work) => [work.kind, work.items])).toEqual([
      ["daily", [{ studentId: null, state: "printed", testId: uuid(203) }]],
      ["review", [{ studentId: uuid(301), state: "draft", testId: uuid(201) }]],
    ]);
  });

  it("한 주의 수업 수와 초안 수 · 이레 안에 지나간 초안", async () => {
    const data = await read();
    expect(data.week.map((item) => [item.day, item.count, item.flags])).toEqual(
      [
        ["2026-12-21", 1, 0],
        ["2026-12-22", 0, 0],
        ["2026-12-23", 0, 0],
        ["2026-12-24", 0, 3],
        ["2026-12-25", 0, 0],
        ["2026-12-26", 2, 2],
        ["2026-12-27", 0, 0],
      ],
    );
    expect(data.drafts).toEqual({ today: 2, past: 7, pastDay: "2026-12-24" });
    // 다른 주를 보고 있어도 할 일은 오늘 기준이다
    expect((await read("?day=2026-11-02")).drafts).toEqual(data.drafts);
  });

  it("수업이 없는 날의 시험지도 맨 아래에 선다 — 지난 초안을 눌러 가면 보인다", async () => {
    mocks.tests.mockResolvedValue([sheet(203, UNKNOWN.id, "정나무")]);
    const data = await read("?day=2026-12-21");
    expect(data.day).toBe("2026-12-21");
    expect(data.classes.map((item) => [item.name, item.times.length])).toEqual([
      ["월요일 반", 1],
      ["시간표 없는 반", 0],
    ]);
    expect(mocks.tests.mock.calls[0]![0].where.AND[1]).toEqual({
      testDate: new Date("2026-12-21T00:00:00Z"),
    });
  });

  it("시간표가 하나도 없는 학원에는 반을 모두 세운다", async () => {
    mocks.classes.mockImplementation(({ select }) =>
      select.progresses ? [] : [UNKNOWN, cls(14, "가 반", null)],
    );
    mocks.tests.mockResolvedValue([]);
    const data = await read();
    expect(data.classes.map((item) => [item.name, item.times])).toEqual([
      ["가 반", []],
      ["시간표 없는 반", []],
    ]);
    expect(data).toMatchObject({ total: 2, unscheduled: 2 });
  });

  it("반 · 시험지를 소유 범위와 운영 반으로 묶는다", async () => {
    await read();
    expect(mocks.classes.mock.calls[0]![0].where).toEqual(own);
    const scoped = mocks.tests.mock.calls[0]![0].where.AND[0];
    expect(scoped.AND).toContainEqual({ class: own });
    expect(scoped.AND).toContainEqual({ publicationId: null });
    expect(mocks.draftDays.mock.calls[0]![0].where.AND[0]).toEqual(scoped);
    // 학생 이름은 학생을 볼 수 있는 반에서만 읽는다
    const roster = mocks.students.mock.calls[0]![0].where;
    expect(roster).toMatchObject({
      eywaBindingId: null,
      eywaWithdrawnAt: null,
    });
    expect(JSON.stringify(roster.class)).toContain(teacher.id);
  });

  it("담당은 관리자에게만 싣는다", async () => {
    expect((await read()).classes[0]).not.toHaveProperty("owner");
    mocks.session.mockResolvedValue({
      ...teacher,
      isAdmin: true,
      branchId: uuid(2),
    });
    expect((await read()).classes[0]!.owner).toEqual({
      name: "김수학",
      mine: true,
    });
  });

  it("시험지를 볼 수 없는 계정에게는 시험지를 읽지도 싣지도 않는다", async () => {
    mocks.session.mockResolvedValue({
      ...teacher,
      menus: ["home", "teaching"],
    });
    const data = await read();
    expect(data.drafts).toBeNull();
    expect(data.classes.every((item) => item.works.length === 0)).toBe(true);
    expect(mocks.tests).not.toHaveBeenCalled();
    expect(mocks.draftDays).not.toHaveBeenCalled();
  });
});
