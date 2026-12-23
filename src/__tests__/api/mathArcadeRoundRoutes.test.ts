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
        findMany: async ({ where }: { where: { studentId: string } }) =>
          f.rows.filter((r) => r.studentId === where.studentId).reverse(),
      },
    },
  };
});

import { POST } from "@/app/api/learn/math-arcade/rounds/route";
import { GET } from "@/app/api/students/[id]/math-srs/arcade/route";
import { arcadeTeacherResponseSchema } from "@/contracts/mathArcade.contract";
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
const read = (id: string = ids.studied) =>
  GET(new Request(`${origin}/api/students/${id}/math-srs/arcade`), params(id));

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
