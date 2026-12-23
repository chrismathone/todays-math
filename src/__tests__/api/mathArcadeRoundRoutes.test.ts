// @vitest-environment node
// 오락실 기록의 두 끝점 — 학생은 자기 것만 남기고, 교사는 자기 범위의 학생만 읽는다. DB 는 메모리의 대역이다.
import { beforeEach, describe, expect, it, vi } from "vitest";

const f = vi.hoisted(() => ({
  rows: [] as Record<string, unknown>[],
  account: { disabledAt: null } as { disabledAt: Date | null } | null,
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", async () => {
  return (await import("../helpers/srsTeacherWorld")).authModule;
});
vi.mock("@/lib/errorLog/withErrorLog", () => ({
  withErrorLog: (_: string, fn: unknown) => fn,
}));
vi.mock("@/lib/db", async () => {
  const { db } = await import("../helpers/srsTeacherWorld");
  return {
    db: {
      ...db,
      studentAccount: { findUnique: async () => f.account },
      mathArcadeRound: {
        createMany: async ({ data }: { data: Record<string, unknown>[] }) => {
          for (const row of data)
            if (!f.rows.some((r) => r.id === row.id))
              f.rows.push({ ...row, playedAt: new Date() });
          return { count: data.length };
        },
        // 새것부터(`desc`) — 검사표만 옛것부터 묻는다
        findMany: async ({
          where,
          orderBy,
        }: {
          where: {
            studentId: string | { in: string[] };
            playedAt?: { gte: Date; lt: Date };
          };
          orderBy: { playedAt: "asc" | "desc" };
        }) => {
          const { studentId, playedAt } = where;
          const rows = f.rows.filter((r) => {
            const at = r.playedAt as Date;
            return (
              (typeof studentId === "string"
                ? r.studentId === studentId
                : studentId.in.includes(r.studentId as string)) &&
              (!playedAt || (at >= playedAt.gte && at < playedAt.lt))
            );
          });
          return orderBy.playedAt === "desc" ? rows.reverse() : rows;
        },
      },
    },
  };
});

import { POST } from "@/app/api/learn/math-arcade/rounds/route";
import { GET as GET_CHECK } from "@/app/api/math-srs/arcade/route";
import { GET } from "@/app/api/students/[id]/math-srs/arcade/route";
import {
  arcadeCheckResponseSchema,
  arcadeTeacherResponseSchema,
} from "@/contracts/mathArcade.contract";
import {
  ids,
  otherBranchAdmin,
  params,
  studentSession,
  teacherSession,
  world,
} from "../helpers/srsTeacherWorld";

const origin = "http://localhost:3000";
const round = {
  roundId: "0b0e7d0c-5f3a-4c55-9c39-6f4f6a0f1a11",
  game: "drill",
  scope: "중1::2. 정수와 유리수",
  level: null,
  score: 1,
  total: 2,
  elapsedMs: 5000,
  items: [
    { kind: "a", label: "덧셈", right: true },
    { kind: "b", label: "뺄셈", right: false },
  ],
};
const save = (body: unknown = round, headers: Record<string, string> = {}) =>
  POST(
    new Request(`${origin}/api/learn/math-arcade/rounds`, {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        "x-student-id": ids.studied,
        ...headers,
      },
      body: JSON.stringify(body),
    }),
  );
const read = (id: string = ids.studied, query = "") =>
  GET(
    new Request(`${origin}/api/students/${id}/math-srs/arcade${query}`),
    params(id),
  );
const check = (query = "") =>
  GET_CHECK(new Request(`${origin}/api/math-srs/arcade${query}`));

beforeEach(() => {
  world.reset();
  f.rows = [];
  f.account = { disabledAt: null };
  world.session = studentSession();
});

describe("POST /api/learn/math-arcade/rounds", () => {
  it("로그인한 학생의 한 줄로 남기고, 다시 보내도 한 줄이다", async () => {
    expect((await save()).status).toBe(200);
    expect((await save()).status).toBe(200);
    expect(f.rows).toHaveLength(1);
    expect(f.rows[0]).toMatchObject({
      id: round.roundId,
      studentId: ids.studied,
      items: round.items,
    });
    expect(world.writes).toBe(0);
  });

  it("학생이 아니거나 꺼진 계정이면 401", async () => {
    world.session = null;
    expect((await save()).status).toBe(401);
    world.session = teacherSession();
    expect((await save()).status).toBe(401);
    world.session = studentSession();
    f.account = { disabledAt: new Date() };
    expect((await save()).status).toBe(401);
    expect(f.rows).toEqual([]);
  });

  it("다른 학생의 화면 · 다른 사이트에서 온 것은 적지 않는다", async () => {
    expect((await save(round, { "x-student-id": ids.fresh })).status).toBe(409);
    expect((await save(round, { origin: "https://evil.test" })).status).toBe(
      403,
    );
    expect(f.rows).toEqual([]);
  });

  it.each([
    ["학생이 쓴 답을 실은 것", { ...round, given: "3" }],
    ["문항 수보다 큰 점수", { ...round, score: 3 }],
    ["모르는 게임", { ...round, game: "chess" }],
    ["학년이 아닌 범위", { ...round, scope: "아무거나" }],
    ["빈 몸", null],
  ])("%s은 422 로 거절한다", async (_, body) => {
    const response = await save(body);
    expect([400, 422]).toContain(response.status);
    expect(f.rows).toEqual([]);
  });
});

describe("GET /api/students/{id}/math-srs/arcade", () => {
  beforeEach(async () => {
    await save();
  });
  it("맡은 학생의 최근 판과 다시 볼 유형을 준다", async () => {
    world.session = teacherSession();
    const response = await read();
    expect(response.status).toBe(200);
    const { data } = arcadeTeacherResponseSchema.parse(await response.json());
    expect(data.weak).toEqual([
      { scope: round.scope, kind: "b", label: "뺄셈", level: 2 },
    ]);
    expect(data.rounds).toHaveLength(1);
  });
  it("기록이 없는 학생은 빈 목록이다", async () => {
    world.session = teacherSession();
    const { data } = await (await read(ids.fresh)).json();
    expect(data).toMatchObject({ weak: [], rounds: [] });
  });
  it("다른 지점 · 메뉴 없는 교사 · 학생에게는 주지 않는다", async () => {
    world.session = otherBranchAdmin();
    expect([403, 404]).toContain((await read()).status);
    world.session = teacherSession({ menus: ["teaching"] });
    expect((await read()).status).toBe(403);
    world.session = studentSession();
    expect((await read()).status).toBe(401);
  });
});

describe("GET /api/math-srs/arcade — 검사표", () => {
  const row = (playedAt: string, score: number, total: number | null) => ({
    ...round,
    id: crypto.randomUUID(),
    studentId: ids.studied,
    playedAt: new Date(playedAt),
    score,
    total,
  });
  beforeEach(() => {
    world.session = teacherSession();
    f.rows = [
      // 학원 시간 11-30 23:59 · 12-01 00:00 · 12-01 저녁(점수제) · 01-01 00:00
      row("2026-11-30T14:59:00Z", 1, 10),
      row("2026-11-30T15:00:00Z", 8, 10),
      row("2026-12-01T10:00:00Z", 1500, null),
      row("2026-12-31T15:00:00Z", 2, 10),
    ];
  });

  it("맡은 반의 한 달을 학원 날짜로 센다 — 점수제 게임은 판 수에만", async () => {
    const response = await check("?month=2026-12");
    expect(response.status).toBe(200);
    const { data } = arcadeCheckResponseSchema.parse(await response.json());
    expect(data.classId).toBe(ids.classId);
    expect(data.classes).toEqual([{ id: ids.classId, name: "중1 A" }]);
    expect(data.students.find((s) => s.id === ids.studied)?.days).toEqual([
      { date: "2026-12-01", rounds: 2, right: 8, asked: 10 },
    ]);
    expect(data.students.find((s) => s.id === ids.fresh)?.days).toEqual([]);
    expect(data.students.some((s) => s.id === ids.withdrawn)).toBe(false);
  });

  it("학생 하나는 물은 달의 판만 준다", async () => {
    const { data } = await (await read(ids.studied, "?month=2026-12")).json();
    expect(data.rounds).toHaveLength(2);
    expect((await read(ids.studied, "?month=2026-13")).status).toBe(400);
  });

  it("다른 지점 · 메뉴 없는 교사 · 학생 · 모르는 반에는 주지 않는다", async () => {
    expect((await check(`?classId=${crypto.randomUUID()}`)).status).toBe(404);
    expect((await check("?month=12")).status).toBe(400);
    world.session = otherBranchAdmin();
    expect((await check(`?classId=${ids.classId}`)).status).toBe(404);
    world.session = teacherSession({ menus: ["teaching"] });
    expect((await check()).status).toBe(403);
    world.session = studentSession();
    expect((await check()).status).toBe(401);
  });
});
