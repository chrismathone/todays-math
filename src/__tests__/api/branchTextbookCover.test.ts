// @vitest-environment node
/**
 * 지점관리 → 교재 표지 API(2026-12-21) — 원장만 · 같은 계약으로 거절 · 글꼴에 없는 글자 · 409 · 감사.
 * DB 는 PGlite(저장소의 마이그레이션 사슬 전부) 위의 실제 Prisma 엔진 — 손으로 쓴 SQL 이 운영과 같은 길로 간다.
 */
import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({
  session: null as unknown,
  client: null as unknown,
}));
vi.mock("@/lib/auth", () => ({ auth: async () => state.session }));
vi.mock("@/lib/errorLog/withErrorLog", () => ({
  withErrorLog: (_: string, fn: unknown) => fn,
}));
vi.mock("@/lib/db", () => ({
  get db() {
    return state.client;
  },
}));

import { GET, PATCH } from "@/app/api/branch/textbook-cover/route";
import { type Db, openTextbookDb } from "../helpers/textbookPglite";
import { pglitePrisma } from "../helpers/pglitePrisma";

let pg: Db;
let branchId: string;
const owner = randomUUID();
const req = (body?: unknown) =>
  new Request("http://localhost/api/branch/textbook-cover", {
    method: body === undefined ? "GET" : "PATCH",
    headers: { origin: "http://localhost" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const session = (branchRole: string, id = branchId) => ({
  user: {
    id: owner,
    name: "원장",
    isAdmin: true,
    approvalStatus: "approved",
    branchId: id,
    branchRole,
    menus: [],
  },
});
const row = async () =>
  (
    await pg.query<{ name: string | null; latin: string | null }>(
      `SELECT "textbook_academy_name" AS "name", "textbook_academy_latin" AS "latin" FROM "branch" WHERE "id" = $1`,
      [branchId],
    )
  ).rows[0];
const audits = async () =>
  (
    await pg.query<{ action: string; details: Record<string, unknown> }>(
      `SELECT "action", "details" FROM "account_audit_log" WHERE "action" = 'branch.textbook_cover_changed' ORDER BY "created_at"`,
    )
  ).rows;

beforeAll(async () => {
  pg = await openTextbookDb();
  state.client = pglitePrisma(pg, "branch-textbook-cover")
    .client as PrismaClient;
}, 120_000);
afterAll(async () => {
  await pg?.close();
});
beforeEach(async () => {
  process.env.AUTH_URL = "http://localhost";
  branchId = randomUUID();
  await pg.query(
    `INSERT INTO "branch" ("id", "name") VALUES ($1, '데모 지점')`,
    [branchId],
  );
  await pg.query(
    `INSERT INTO "user" ("id", "email", "name", "branch_id", "approval_status", "updated_at")
     VALUES ($1, $2, '원장', $3, 'approved', now()) ON CONFLICT ("id") DO UPDATE SET "branch_id" = $3`,
    [owner, `${owner}@example.test`, branchId],
  );
  state.session = session("owner");
});

describe("교재 표지 API", () => {
  it("원장만 — 지점 관리자 · 강사 · 지점 없는 계정은 403", async () => {
    for (const role of ["manager", "teacher"]) {
      state.session = session(role);
      expect((await GET(req())).status).toBe(403);
      expect(
        (
          await PATCH(
            req({
              name: "가",
              latin: "",
              expected: { name: "데모 지점", latin: null },
            }),
          )
        ).status,
      ).toBe(403);
    }
    state.session = { user: { ...session("owner").user, branchId: null } };
    expect((await GET(req())).status).toBe(403);
    expect(await row()).toEqual({ name: null, latin: null });
  });

  it("값이 없으면 지점 이름 · 영문 없음 · 적은 적 없음", async () => {
    const response = await GET(req());
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect((await response.json()).data).toEqual({
      branchName: "데모 지점",
      name: "데모 지점",
      latin: null,
      saved: false,
    });
  });

  it("저장 — 정규화 · 감사 · 같은 값이면 감사 없음", async () => {
    const saved = await PATCH(
      req({
        name: " 모멘텀  수학 ",
        latin: "momentum academy",
        expected: { name: "데모 지점", latin: null },
      }),
    );
    expect(saved.status).toBe(200);
    expect((await saved.json()).data).toEqual({
      branchName: "데모 지점",
      name: "모멘텀 수학",
      latin: "MOMENTUM ACADEMY",
      saved: true,
    });
    expect(await row()).toEqual({
      name: "모멘텀 수학",
      latin: "MOMENTUM ACADEMY",
    });
    const before = (await audits()).length;
    const again = await PATCH(
      req({
        name: "모멘텀 수학",
        latin: "MOMENTUM ACADEMY",
        expected: { name: "모멘텀 수학", latin: "MOMENTUM ACADEMY" },
      }),
    );
    expect(again.status).toBe(200);
    expect((await audits()).length).toBe(before);
    const log = (await audits()).at(-1)!;
    expect(log.details).toMatchObject({
      branchId,
      branchName: "데모 지점",
      actorName: "원장",
      previousName: "데모 지점",
      previousLatin: null,
      name: "모멘텀 수학",
      latin: "MOMENTUM ACADEMY",
    });
    // 영문을 비우면 영문 없음
    const cleared = await PATCH(
      req({
        name: "모멘텀 수학",
        latin: "  ",
        expected: { name: "모멘텀 수학", latin: "MOMENTUM ACADEMY" },
      }),
    );
    expect((await cleared.json()).data.latin).toBeNull();
    expect(await row()).toEqual({ name: "모멘텀 수학", latin: null });
  });

  it.each([
    [
      { name: "가".repeat(23), latin: "" },
      "20자를 넘었습니다. 3자를 줄여 주세요.",
    ],
    [
      { name: "가", latin: "W".repeat(17) },
      "16자를 넘었습니다. 1자를 줄여 주세요.",
    ],
    [
      { name: "가", latin: "인재원" },
      "영문 표지는 영문 · 숫자 · 띄어쓰기만 적습니다.",
    ],
    [{ name: "  ", latin: "" }, "학원 이름을 적어 주세요."],
    [
      { name: "학원😀", latin: "" },
      "교재 글꼴에 없는 글자가 있습니다: 😀 — 다른 글자로 바꿔 주세요.",
    ],
  ])("거절 — %j", async (body, message) => {
    const response = await PATCH(
      req({ ...body, expected: { name: "데모 지점", latin: null } }),
    );
    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toBe(message);
    expect(await row()).toEqual({ name: null, latin: null });
  });

  it("다른 곳에서 먼저 바꿨으면 409 — 덮어쓰지 않는다", async () => {
    await pg.query(
      `UPDATE "branch" SET "textbook_academy_name" = '먼저 저장', "textbook_academy_latin" = 'FIRST' WHERE "id" = $1`,
      [branchId],
    );
    const response = await PATCH(
      req({
        name: "나중 저장",
        latin: "",
        expected: { name: "데모 지점", latin: null },
      }),
    );
    expect(response.status).toBe(409);
    expect((await response.json()).error.message).toContain(
      "최신 설정을 불러와",
    );
    expect(await row()).toEqual({ name: "먼저 저장", latin: "FIRST" });
  });

  it("다른 지점의 칸은 건드리지 않는다", async () => {
    const other = randomUUID();
    await pg.query(
      `INSERT INTO "branch" ("id", "name") VALUES ($1, '다른 지점')`,
      [other],
    );
    await PATCH(
      req({
        name: "우리 학원",
        latin: "",
        expected: { name: "데모 지점", latin: null },
      }),
    );
    const { rows } = await pg.query<{ name: string | null }>(
      `SELECT "textbook_academy_name" AS "name" FROM "branch" WHERE "id" = $1`,
      [other],
    );
    expect(rows[0]!.name).toBeNull();
  });
});
