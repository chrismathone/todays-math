// @vitest-environment node
// 수학 학습실 과제 — 교사의 반 목록 · 과제 만들기(멱등 · 범위) · 취소, 학생의 오늘 몫 · 밀린 몫, 과제 몫으로 남기는 판.
// DB 는 메모리의 대역이다(학생 · 지점 세계는 `srsTeacherWorld` — where 를 실제로 읽는다).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type HomeworkRow = {
  id: string;
  userId: string;
  branchId: string | null;
  settings: unknown;
  startDate: Date;
  endDate: Date;
  requestId: string;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};
type TargetRow = {
  id: string;
  homeworkId: string;
  studentId: string;
  classId: string | null;
  revokedAt: Date | null;
  createdAt: Date;
};
type RoundRow = Record<string, unknown> & {
  studentId: string;
  homeworkId: string | null;
  homeworkDate: Date | null;
  game: string;
};

const f = vi.hoisted(() => ({
  homeworks: [] as HomeworkRow[],
  targets: [] as TargetRow[],
  rounds: [] as RoundRow[],
  account: { disabledAt: null } as { disabledAt: Date | null } | null,
  classActive: true,
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", async () => {
  return (await import("../helpers/srsTeacherWorld")).authModule;
});
vi.mock("@/lib/errorLog/withErrorLog", () => ({
  withErrorLog: (_: string, fn: unknown) => fn,
}));
vi.mock("@/lib/db", async () => {
  const world = await import("../helpers/srsTeacherWorld");
  const base = world.db;
  const { ids, BRANCH_1 } = world;
  const cls = () => ({
    id: ids.classId,
    name: "중1 A",
    grade: "중1",
    userId: ids.owner,
    branchId: BRANCH_1,
    eywaBindingId: null,
    active: f.classActive,
    closedAt: null,
  });
  type Where = Record<string, unknown>;
  const matches = (row: Record<string, unknown>, where: Where = {}): boolean =>
    Object.entries(where).every(([key, cond]) => {
      if (cond === undefined) return true;
      if (key === "OR" || key === "AND") {
        const list = (cond as Where[]).map((part) => matches(row, part));
        return key === "OR" ? list.some(Boolean) : list.every(Boolean);
      }
      if (cond instanceof Date)
        return (row[key] as Date | null)?.getTime() === cond.getTime();
      if (cond && typeof cond === "object") {
        const c = cond as Record<string, unknown>;
        if ("in" in c) return (c.in as unknown[]).includes(row[key]);
        if ("not" in c) return row[key] !== c.not;
        if ("gte" in c || "lte" in c || "gt" in c || "lt" in c) {
          const v = row[key] as Date | null;
          if (v === null || v === undefined) return false;
          const t = v.getTime();
          return (
            (!("gte" in c) || t >= (c.gte as Date).getTime()) &&
            (!("lte" in c) || t <= (c.lte as Date).getTime()) &&
            (!("gt" in c) || t > (c.gt as Date).getTime()) &&
            (!("lt" in c) || t < (c.lt as Date).getTime())
          );
        }
        return matches((row[key] ?? {}) as Where, c as Where);
      }
      return (row[key] ?? null) === cond;
    });
  const studentName = async (id: string) =>
    ((await base.student.findUnique({ where: { id } })) as { name: string })
      .name;
  const withTargets = async (row: HomeworkRow) => ({
    ...row,
    targets: await Promise.all(
      f.targets
        .filter((t) => t.homeworkId === row.id)
        .map(async (t) => ({
          ...t,
          student: { name: await studentName(t.studentId) },
        })),
    ),
  });
  const db = {
    ...base,
    studentAccount: { findUnique: async () => f.account },
    class: {
      ...base.class,
      findUnique: async ({ where }: { where: { id: string } }) =>
        where.id === ids.classId ? cls() : null,
      findMany: async ({ where }: { where: Where }) =>
        matches(cls(), where)
          ? [{ id: ids.classId, name: "중1 A", grade: "중1" }]
          : [],
    },
    mathStudyHomework: {
      findUnique: async ({
        where,
        include,
      }: {
        where: { id?: string; requestId?: string };
        include?: unknown;
      }) => {
        const row = f.homeworks.find((h) =>
          where.id ? h.id === where.id : h.requestId === where.requestId,
        );
        if (!row) return null;
        return include ? withTargets(row) : { ...row };
      },
      findMany: async ({ where }: { where: { userId: string } }) =>
        Promise.all(
          f.homeworks
            .filter((h) => h.userId === where.userId)
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .map(withTargets),
        ),
      create: async ({ data }: { data: Partial<HomeworkRow> }) => {
        if (f.homeworks.some((h) => h.requestId === data.requestId))
          throw Object.assign(new Error("unique"), { code: "P2002" });
        const row = {
          id: crypto.randomUUID(),
          branchId: null,
          cancelledAt: null,
          createdAt: new Date(Date.now() + f.homeworks.length),
          updatedAt: new Date(),
          ...data,
        } as HomeworkRow;
        f.homeworks.push(row);
        return { ...row };
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<HomeworkRow>;
      }) => {
        const row = f.homeworks.find((h) => h.id === where.id)!;
        Object.assign(row, data);
        return { ...row };
      },
    },
    mathStudyHomeworkTarget: {
      createMany: async ({ data }: { data: Partial<TargetRow>[] }) => {
        for (const t of data)
          f.targets.push({
            id: crypto.randomUUID(),
            classId: null,
            revokedAt: null,
            createdAt: new Date(),
            ...t,
          } as TargetRow);
        return { count: data.length };
      },
      findMany: async ({ where }: { where: Where }) =>
        f.targets
          .map((t) => ({
            ...t,
            homework: f.homeworks.find((h) => h.id === t.homeworkId)!,
          }))
          .filter((t) => matches(t, where)),
      findFirst: async ({ where }: { where: Where }) =>
        f.targets
          .map((t) => ({
            ...t,
            homework: f.homeworks.find((h) => h.id === t.homeworkId)!,
          }))
          .find((t) => matches(t, where)) ?? null,
    },
    mathArcadeRound: {
      createMany: async ({ data }: { data: RoundRow[] }) => {
        for (const row of data)
          if (!f.rounds.some((r) => r.id === row.id))
            f.rounds.push({
              ...row,
              homeworkId: row.homeworkId ?? null,
              homeworkDate: row.homeworkDate ?? null,
              playedAt: new Date(),
            });
        return { count: data.length };
      },
      findMany: async ({ where }: { where: Where }) =>
        f.rounds.filter((r) => matches(r, where)),
    },
  };
  return { db };
});

import { POST as SAVE_ROUND } from "@/app/api/learn/math-arcade/rounds/route";
import { GET as GET_TODAY } from "@/app/api/learn/math-study/today/route";
import { GET as GET_CLASSES } from "@/app/api/math-study/classes/route";
import { POST as CANCEL } from "@/app/api/math-study/homeworks/[id]/cancel/route";
import {
  GET as LIST,
  POST as CREATE,
} from "@/app/api/math-study/homeworks/route";
import {
  mathStudyClassesResponseSchema,
  mathStudyHomeworkListResponseSchema,
  mathStudyHomeworkResponseSchema,
  mathStudyTodayResponseSchema,
} from "@/contracts/mathStudyHomework.contract";
import { arcadeChapters } from "@/lib/math-arcade/pool";
import {
  loadMathStudyDay,
  loadMathStudyToday,
} from "@/lib/math-study/studentHome";
import {
  ids,
  otherBranchAdmin,
  params,
  studentSession,
  teacherSession,
  world,
} from "../helpers/srsTeacherWorld";

const origin = "http://localhost:3000";
const chapters = arcadeChapters().find((g) => g.grade === "중1")!.chapters;
const [first, second] = [chapters[0]!, chapters[1]!];
const settings = {
  chapterKeys: [first.key, second.key],
  games: ["truth", "board"],
  roundsPerGame: 2,
  weekdays: [1, 3, 5],
};
// 2026-12-21(월) ~ 2027-01-03 — 과제 날: 12-21 · 12-23 · 12-25 · 12-28 · 12-30 · 01-01
const body = (extra: Record<string, unknown> = {}) => ({
  requestId: crypto.randomUUID(),
  classIds: [ids.classId],
  settings,
  startDate: "2026-12-21",
  endDate: "2027-01-03",
  ...extra,
});
const send = (
  path: string,
  method = "GET",
  payload?: unknown,
  headers: Record<string, string> = {},
) =>
  new Request(`${origin}${path}`, {
    method,
    headers: { origin, "content-type": "application/json", ...headers },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
  });
const create = (payload: unknown = body(), headers = {}) =>
  CREATE(send("/api/math-study/homeworks", "POST", payload, headers));
const list = () => LIST(send("/api/math-study/homeworks"));
const cancel = (id: string, headers = {}) =>
  CANCEL(
    send(`/api/math-study/homeworks/${id}/cancel`, "POST", {}, headers),
    params(id),
  );
const today = () => GET_TODAY();
const round = (extra: Record<string, unknown> = {}) => ({
  roundId: crypto.randomUUID(),
  game: "truth",
  scope: first.key,
  level: null,
  score: 3,
  total: 5,
  elapsedMs: 1000,
  items: [],
  ...extra,
});
const save = (payload: unknown) =>
  SAVE_ROUND(
    send("/api/learn/math-arcade/rounds", "POST", payload, {
      "x-student-id": ids.studied,
    }),
  );
const created = async (payload: unknown = body()) => {
  world.session = teacherSession();
  const response = await create(payload);
  expect(response.status).toBe(200);
  return mathStudyHomeworkResponseSchema.parse(await response.json()).data
    .homework;
};

beforeEach(() => {
  world.reset();
  f.homeworks = [];
  f.targets = [];
  f.rounds = [];
  f.account = { disabledAt: null };
  f.classActive = true;
  vi.useFakeTimers({ toFake: ["Date"] });
  // KST 2026-12-23(수) 12:00
  vi.setSystemTime(new Date("2026-12-23T03:00:00Z"));
});
afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/math-study/classes", () => {
  it("운영 중인 반과 그 반의 지금 학생(탈퇴 제외)을 준다", async () => {
    world.session = teacherSession();
    const response = await GET_CLASSES(send("/api/math-study/classes"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    const { data } = mathStudyClassesResponseSchema.parse(
      await response.json(),
    );
    expect(data).toHaveLength(1);
    expect(data[0]).toMatchObject({ id: ids.classId, grade: "중1" });
    const names = data[0]!.students.map((s) => s.id);
    expect(names).toContain(ids.studied);
    expect(names).not.toContain(ids.withdrawn);
  });
  it("종강한 반은 빼고 · 다른 지점 · 메뉴 없는 교사 · 학생에게는 주지 않는다", async () => {
    world.session = teacherSession();
    f.classActive = false;
    const closed = await (
      await GET_CLASSES(send("/api/math-study/classes"))
    ).json();
    expect(closed.data).toEqual([]);
    f.classActive = true;
    world.session = otherBranchAdmin();
    expect(
      (await (await GET_CLASSES(send("/api/math-study/classes"))).json()).data,
    ).toEqual([]);
    world.session = teacherSession({ menus: ["teaching"] });
    expect((await GET_CLASSES(send("/api/math-study/classes"))).status).toBe(
      403,
    );
    world.session = studentSession();
    expect((await GET_CLASSES(send("/api/math-study/classes"))).status).toBe(
      401,
    );
  });
});

describe("POST /api/math-study/homeworks", () => {
  it("반으로 내면 그 반의 지금 학생 전부가 반 표시와 함께 대상이 된다", async () => {
    const homework = await created();
    expect(homework.settings).toEqual(settings);
    expect(homework.cancelledAt).toBeNull();
    const targets = homework.targets.map((t) => t.studentId).sort();
    expect(targets).toContain(ids.studied);
    expect(targets).not.toContain(ids.withdrawn);
    expect(homework.targets.every((t) => t.classId === ids.classId)).toBe(true);
    expect(homework.targets[0]!.className).toBe("중1 A");
    expect(f.homeworks[0]).toMatchObject({ userId: ids.owner });
  });

  it("같은 requestId 는 한 벌 — 두 번째도 그 과제를 그대로 돌려준다", async () => {
    const payload = body();
    const a = await created(payload);
    const b = await created(payload);
    expect(b.id).toBe(a.id);
    expect(f.homeworks).toHaveLength(1);
    expect(new Set(f.targets.map((t) => t.studentId)).size).toBe(
      f.targets.length,
    );
  });

  it("학생으로만 내면 반 표시가 없고 · 반과 겹친 학생은 한 줄", async () => {
    const only = await created(
      body({ classIds: [], studentIds: [ids.studied] }),
    );
    expect(only.targets).toEqual([
      expect.objectContaining({
        studentId: ids.studied,
        classId: null,
        className: null,
        revoked: false,
      }),
    ]);
    const both = await created(body({ studentIds: [ids.studied] }));
    expect(
      both.targets.filter((t) => t.studentId === ids.studied),
    ).toHaveLength(1);
  });

  it("범위 밖 반 · 학생은 거절하고 아무것도 남기지 않는다", async () => {
    world.session = otherBranchAdmin();
    expect([403, 404]).toContain((await create()).status);
    expect([403, 404]).toContain(
      (await create(body({ classIds: [], studentIds: [ids.studied] }))).status,
    );
    world.session = teacherSession();
    expect(
      [403, 404].includes(
        (await create(body({ classIds: [crypto.randomUUID()] }))).status,
      ),
    ).toBe(true);
    expect(
      [403, 404].includes(
        (await create(body({ classIds: [], studentIds: [ids.withdrawn] })))
          .status,
      ),
    ).toBe(true);
    expect(f.homeworks).toEqual([]);
    expect(f.targets).toEqual([]);
  });

  it("재료가 없는 단원에 유형 계산 · 예·반례 쓰기를 내면 끝낼 수 없어 거절", async () => {
    world.session = teacherSession();
    const elementary = arcadeChapters()[0]!.chapters[0]!.key;
    for (const game of ["drill", "example"] as const) {
      const response = await create(
        body({
          settings: { ...settings, chapterKeys: [elementary], games: [game] },
        }),
      );
      expect(response.status).toBe(422);
      expect((await response.json()).error.message).toContain(
        "재료가 없습니다",
      );
    }
    expect(f.homeworks).toEqual([]);
  });

  it("틀린 입력 · 다른 사이트 · 메뉴 없는 교사 · 학생은 거절", async () => {
    world.session = teacherSession();
    expect(
      (await create(body({ settings: { ...settings, games: [] } }))).status,
    ).toBe(400);
    expect((await create(body(), { origin: "https://evil.test" })).status).toBe(
      403,
    );
    world.session = teacherSession({ menus: ["teaching"] });
    expect((await create()).status).toBe(403);
    world.session = studentSession();
    expect((await create()).status).toBe(401);
    expect(f.homeworks).toEqual([]);
  });
});

describe("GET /api/math-study/homeworks · POST …/cancel", () => {
  it("내 과제만 최근 것부터 · 취소한 것도 보인다", async () => {
    const a = await created();
    const b = await created();
    world.session = teacherSession();
    expect((await cancel(a.id)).status).toBe(200);
    const response = await list();
    expect(response.headers.get("cache-control")).toContain("no-store");
    const { data } = mathStudyHomeworkListResponseSchema.parse(
      await response.json(),
    );
    expect(data.homeworks.map((h) => h.id)).toEqual([b.id, a.id]);
    expect(data.homeworks[1]!.cancelledAt).not.toBeNull();
    world.session = otherBranchAdmin();
    expect(
      mathStudyHomeworkListResponseSchema.parse(await (await list()).json())
        .data.homeworks,
    ).toEqual([]);
  });

  it("취소는 멱등 — 처음 찍은 때가 남는다 · 남의 과제는 404", async () => {
    const a = await created();
    world.session = teacherSession();
    const one = mathStudyHomeworkResponseSchema.parse(
      await (await cancel(a.id)).json(),
    ).data.homework.cancelledAt;
    vi.setSystemTime(new Date("2026-12-23T05:00:00Z"));
    const two = mathStudyHomeworkResponseSchema.parse(
      await (await cancel(a.id)).json(),
    ).data.homework.cancelledAt;
    expect(two).toBe(one);
    expect((await cancel(a.id, { origin: "https://evil.test" })).status).toBe(
      403,
    );
    world.session = teacherSession({ id: ids.colleague });
    expect((await cancel(a.id)).status).toBe(404);
    expect((await cancel(crypto.randomUUID())).status).toBe(404);
  });
});

describe("GET /api/learn/math-study/today", () => {
  it("오늘 몫(수요일 · 2일차 · 둘째 단원)과 밀린 월요일 몫", async () => {
    const homework = await created();
    world.session = studentSession();
    const response = await today();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    const { data } = mathStudyTodayResponseSchema.parse(await response.json());
    expect(data.today).toBe("2026-12-23");
    expect(data.days).toEqual([
      {
        homeworkId: homework.id,
        date: "2026-12-23",
        day: 2,
        days: 6,
        chapterKey: second.key,
        chapterTitle: second.title,
        grade: "중1",
        games: [
          { game: "truth", done: 0, need: 2 },
          { game: "board", done: 0, need: 2 },
        ],
        complete: false,
      },
    ]);
    expect(data.late.map((d) => [d.date, d.day, d.chapterKey])).toEqual([
      ["2026-12-21", 1, first.key],
    ]);
    expect(await loadMathStudyToday(ids.studied, new Date())).toEqual(data);
  });

  it("과제 몫의 판을 세고 · 끝난 밀린 날은 빠진다 · 자유 연습 판은 안 센다", async () => {
    const homework = await created();
    world.session = studentSession();
    for (const game of ["truth", "truth", "board", "board"])
      expect(
        (
          await save(
            round({
              game,
              homework: { id: homework.id, date: "2026-12-21" },
            }),
          )
        ).status,
      ).toBe(200);
    expect(
      (
        await save(
          round({
            scope: second.key,
            homework: { id: homework.id, date: "2026-12-23" },
          }),
        )
      ).status,
    ).toBe(200);
    expect((await save(round({ scope: second.key }))).status).toBe(200);
    const { data } = mathStudyTodayResponseSchema.parse(
      await (await today()).json(),
    );
    expect(data.late).toEqual([]);
    expect(data.days[0]!.games).toEqual([
      { game: "truth", done: 1, need: 2 },
      { game: "board", done: 0, need: 2 },
    ]);
  });

  it("취소된 과제 · 빠진 학생 · 다른 학생 · 기간 밖은 없다", async () => {
    const homework = await created();
    world.session = teacherSession();
    await cancel(homework.id);
    world.session = studentSession();
    expect(
      mathStudyTodayResponseSchema.parse(await (await today()).json()).data,
    ).toMatchObject({ days: [], late: [] });

    const again = await created();
    f.targets
      .filter((t) => t.homeworkId === again.id && t.studentId === ids.studied)
      .forEach((t) => (t.revokedAt = new Date()));
    world.session = studentSession();
    expect(
      mathStudyTodayResponseSchema.parse(await (await today()).json()).data,
    ).toMatchObject({ days: [], late: [] });

    await created(body({ startDate: "2027-01-04", endDate: "2027-01-31" }));
    world.session = studentSession();
    expect(
      mathStudyTodayResponseSchema.parse(await (await today()).json()).data,
    ).toMatchObject({ days: [], late: [] });
  });

  it("학생이 아니면 401", async () => {
    world.session = teacherSession();
    expect((await today()).status).toBe(401);
  });
});

describe("loadMathStudyDay", () => {
  it("오늘 · 밀린 범위의 과제 날만 준다", async () => {
    const homework = await created();
    const now = new Date();
    expect(
      await loadMathStudyDay(ids.studied, homework.id, "2026-12-23", now),
    ).toMatchObject({ day: 2, chapterKey: second.key });
    expect(
      await loadMathStudyDay(ids.studied, homework.id, "2026-12-21", now),
    ).toMatchObject({ day: 1, chapterKey: first.key });
    // 과제 날이 아님 · 앞날 · 다른 학생 · 모르는 과제
    for (const [student, id, date] of [
      [ids.studied, homework.id, "2026-12-22"],
      [ids.studied, homework.id, "2026-12-25"],
      [ids.withdrawn, homework.id, "2026-12-23"],
      [ids.studied, crypto.randomUUID(), "2026-12-23"],
    ] as const)
      expect(await loadMathStudyDay(student, id, date, now)).toBeNull();
    // 밀린 범위(7일)를 넘으면 닫힌다
    expect(
      await loadMathStudyDay(
        ids.studied,
        homework.id,
        "2026-12-21",
        new Date("2026-12-29T03:00:00Z"),
      ),
    ).toBeNull();
  });
});

describe("POST /api/learn/math-arcade/rounds — 과제 몫", () => {
  it("검증을 지나면 과제 칸과 함께 남긴다", async () => {
    const homework = await created();
    world.session = studentSession();
    const r = round({
      scope: second.key,
      homework: { id: homework.id, date: "2026-12-23" },
    });
    expect((await save(r)).status).toBe(200);
    expect(f.rounds[0]).toMatchObject({
      id: r.roundId,
      studentId: ids.studied,
      homeworkId: homework.id,
      game: "truth",
    });
    expect((f.rounds[0]!.homeworkDate as Date).toISOString()).toBe(
      "2026-12-23T00:00:00.000Z",
    );
    expect(f.rounds[0]).not.toHaveProperty("homework");
  });

  it("과제 칸이 없거나 null 이면 자유 연습 — 과제 칸 없이 남는다", async () => {
    world.session = studentSession();
    expect((await save(round())).status).toBe(200);
    expect((await save(round({ homework: null }))).status).toBe(200);
    expect(f.rounds.map((r) => r.homeworkId)).toEqual([null, null]);
  });

  it.each([
    ["과제에 없는 게임", { game: "drill" }, "2026-12-23"],
    ["그날 단원이 아닌 범위", { scope: "중1" }, "2026-12-23"],
    ["과제 날이 아닌 날", {}, "2026-12-22"],
    ["앞날", {}, "2026-12-25"],
  ])("%s 은 422 — 자유 연습으로도 남기지 않는다", async (_, extra, date) => {
    const homework = await created();
    world.session = studentSession();
    const response = await save(
      round({
        scope: second.key,
        ...extra,
        homework: { id: homework.id, date },
      }),
    );
    expect(response.status).toBe(422);
    expect(f.rounds).toEqual([]);
  });

  it("취소된 과제 · 빠진 학생 · 모르는 과제 · 밀린 범위 밖은 422", async () => {
    const homework = await created();
    world.session = studentSession();
    const r = () =>
      round({
        scope: second.key,
        homework: { id: homework.id, date: "2026-12-23" },
      });
    expect(
      (
        await save(
          round({ homework: { id: crypto.randomUUID(), date: "2026-12-23" } }),
        )
      ).status,
    ).toBe(422);
    f.targets.forEach((t) => (t.revokedAt = new Date()));
    expect((await save(r())).status).toBe(422);
    f.targets.forEach((t) => (t.revokedAt = null));
    f.homeworks[0]!.cancelledAt = new Date();
    expect((await save(r())).status).toBe(422);
    f.homeworks[0]!.cancelledAt = null;
    vi.setSystemTime(new Date("2027-01-02T03:00:00Z"));
    expect((await save(r())).status).toBe(422);
    expect(f.rounds).toEqual([]);
  });
});
