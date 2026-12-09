/**
 * GET /api/tests/library — 수학 «내 시험지»에 함께 싣는 «오늘의 테스트»(원장님 2026-12-09 «함께 보이게»).
 *
 * 짝으로 잰다: 같은 픽스처를 «내 시험 · 남의 반 시험 · 반에 낸 시험»으로 심고, 범위(내 자료만 · 학원 전체 · 지점 없음)를 바꿔
 * 같은 요청을 보낸다. 담은 곳 표지는 표의 칸(`autoDraftRunId` · `predictionRunId`)으로만 가르고, 못 가르면 null 이다.
 */
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const sessionState = vi.hoisted(() => ({
  user: null as null | {
    id: string;
    email: string;
    name: string;
    isAdmin?: boolean;
    isSuperAdmin?: boolean;
    branchId?: string | null;
  },
}));
vi.mock("@/lib/session", () => ({
  getSessionUser: vi.fn(async () => sessionState.user),
}));

import { GET } from "@/app/api/tests/library/route";
import { testLibraryResponseSchema } from "@/contracts/test.contract";
import { db } from "@/lib/db";
import {
  CLASS_A_ID,
  CLASS_OTHER_ID,
  MOCK_TESTS,
  MOCK_UNITS,
  STUDENT_IDS,
  USER_OTHER_ID,
  USER_TEACHER_ID,
} from "@/mocks/data";
import { seedPublicationTest } from "@/mocks/prismaTestDouble";

const TEACHER = {
  id: USER_TEACHER_ID,
  email: "teacher@todaysmath.test",
  name: "테스트 강사",
};
const get = async (query = "") => {
  const response = await GET(
    new NextRequest(`http://localhost/api/tests/library${query}`),
  );
  return { status: response.status, body: await response.json() };
};
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

beforeEach(() => {
  sessionState.user = TEACHER;
});

describe("GET /api/tests/library", () => {
  it("로그인 없으면 401 · 모르는 칸은 400", async () => {
    sessionState.user = null;
    expect((await get()).status).toBe(401);
    sessionState.user = TEACHER;
    expect((await get("?mine=0")).status).toBe(400);
    expect((await get("?page=2")).status).toBe(400);
  });

  it("내 시험 — 반 이름 · 문항 수 · 날짜 · 상태 · 표지, 시험일 내림차순 · 계약 그대로", async () => {
    const { status, body } = await get();
    expect(status).toBe(200);
    const data = testLibraryResponseSchema.parse(body).data;
    const draft = MOCK_TESTS.find((test) => test.status === "draft")!;
    const item = data.items.find((row) => row.id === draft.id)!;
    expect(item).toMatchObject({
      testType: draft.testType,
      status: "draft",
      testDate: draft.testDate,
      mine: true,
      origin: null,
    });
    expect(item.className).not.toBe("");
    expect(item.problemCount).toBeGreaterThan(0);
    const dates = data.items.map((row) => row.testDate);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(data.total).toBe(data.items.length);
    // 남의 반 시험은 없다
    expect(data.items.every((row) => row.mine)).toBe(true);
  });

  it("담은 곳 — 자동 출제 · 예측 문제지는 표의 칸으로, 장바구니 · 직접 생성은 표지 없음", async () => {
    const run = await db.autoDraftRun.create({
      data: {
        day: day("2026-12-09"),
        targets: 1,
        created: 1,
        skipped: 0,
        skips: [],
      },
    });
    const base = {
      userId: USER_TEACHER_ID,
      classId: CLASS_A_ID,
      studentId: null,
      testType: "daily" as const,
      rangeStartUnitId: null,
      rangeEndUnitId: MOCK_UNITS[0]!.id,
      status: "draft" as const,
      modified: false,
      printedAt: null,
    };
    const auto = await db.test.create({
      data: { ...base, testDate: day("2026-12-09"), autoDraftRunId: run.id },
    });
    const predicted = await db.test.create({
      data: {
        ...base,
        testDate: day("2026-12-08"),
        predictionRunId: "a0000000-0000-4000-8000-0000000000f1",
      },
    });
    const student = await db.test.create({
      data: {
        ...base,
        studentId: STUDENT_IDS[0]!,
        testDate: day("2026-12-07"),
      },
    });
    const data = testLibraryResponseSchema.parse((await get()).body).data;
    const by = (id: string) => data.items.find((row) => row.id === id)!;
    expect(by(auto.id).origin).toBe("autoDraft");
    expect(by(predicted.id).origin).toBe("prediction");
    expect(by(student.id).origin).toBeNull();
    expect(by(student.id).studentName).not.toBeNull();
    expect(by(auto.id).studentName).toBeNull();
    expect(by(auto.id).problemCount).toBe(0);
    expect(data.items[0]!.id).toBe(auto.id);
  });

  it("반에 낸 월말평가는 싣지 않는다(내 시험지의 시험지 줄이 있다)", async () => {
    const id = seedPublicationTest({
      userId: USER_TEACHER_ID,
      classId: CLASS_A_ID,
      studentId: null,
      testType: "review",
      rangeStartUnitId: MOCK_UNITS[0]!.id,
      rangeEndUnitId: MOCK_UNITS.at(-1)!.id,
      status: "printed",
      modified: false,
      testDate: day("2026-12-09"),
      printedAt: new Date(),
      publicationId: "a0000000-0000-4000-8000-0000000000e1",
    });
    expect(JSON.stringify((await get()).body)).not.toContain(id);
  });

  it("지점 없는 계정은 늘 내 시험만 — 관리자 · 최고관리자여도 남의 시험이 섞이지 않는다", async () => {
    const other = await db.test.create({
      data: {
        userId: USER_OTHER_ID,
        classId: CLASS_OTHER_ID,
        studentId: null,
        testType: "daily",
        rangeStartUnitId: null,
        rangeEndUnitId: MOCK_UNITS[0]!.id,
        testDate: day("2026-12-09"),
      },
    });
    for (const user of [
      TEACHER,
      { ...TEACHER, isAdmin: true },
      { ...TEACHER, isSuperAdmin: true },
    ]) {
      sessionState.user = user;
      const body = JSON.stringify((await get()).body);
      expect(body).not.toContain(other.id);
    }
    // 그 반의 주인은 자기 시험을 본다(«내 자료»)
    sessionState.user = { ...TEACHER, id: USER_OTHER_ID };
    const mine = testLibraryResponseSchema.parse((await get()).body).data;
    expect(mine.items.map((row) => row.id)).toEqual([other.id]);
    expect(mine.items[0]!.mine).toBe(true);
  });

  it("mine=1 은 지점 소속이어도 내 시험만", async () => {
    sessionState.user = {
      ...TEACHER,
      isSuperAdmin: true,
      branchId: "b0000000-0000-4000-8000-000000000001",
    };
    const mine = testLibraryResponseSchema.parse(
      (await get("?mine=1")).body,
    ).data;
    expect(mine.items.every((row) => row.mine)).toBe(true);
    // 지점 소속이면 그 지점 반의 시험만 — 지점 없는 픽스처 반의 시험은 «학원 전체»에 없다
    const all = testLibraryResponseSchema.parse((await get()).body).data;
    expect(all.items).toEqual([]);
  });
});
