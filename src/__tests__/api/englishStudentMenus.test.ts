// @vitest-environment node
/**
 * 영어 과제를 낼 때의 학생 메뉴 — 닫힌 학생을 알리고 그 자리에서 연다(원장님 2026-12-24 «안내도 추가하고»).
 * 🔴 여는 권한은 넓히지 않는다 — 학생 계정 화면과 같은 함수(`saveManagedStudentLearningMenus`)를 지난다.
 */
import type { Prisma } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { managedRelationDb } from "../helpers/managedRelationDb";

const state = vi.hoisted(() => ({
  auth: vi.fn(),
  db: {} as Record<string, unknown>,
}));
vi.mock("@/lib/auth", () => ({ auth: state.auth }));
vi.mock("@/lib/db", () => ({
  db: new Proxy({}, { get: (_target, key) => Reflect.get(state.db, key) }),
}));
vi.mock("@/lib/eywa/managedAccounts", () => ({
  getManagedClassGrants: vi.fn(async () => null),
  refreshManagedBinding: vi.fn(),
}));
vi.mock("@/lib/errorLog/withErrorLog", () => ({
  withErrorLog: (_path: string, handler: unknown) => handler,
}));

import { GET, POST } from "@/app/api/english/student-menus/route";
import {
  ENGLISH_MENU_OPEN_MAX,
  englishMenuOpenResultSchema,
  englishStudentMenusSchema,
} from "@/contracts/englishStudentMenus.contract";
import { englishRouteAllowed } from "@/lib/accountRouteAccess";
import { studentLearningMenusKey } from "@/lib/learn/studentLearningMenusStore";

const id = (kind: number, n: number) =>
  `${kind}0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [HERE, THERE] = [id(5, 1), id(5, 2)];
const [CLASS, OTHER] = [id(4, 1), id(4, 2)];
/** 하나 · 둘은 우리 반, 셋은 다른 지점 */
const [ONE, TWO, THREE] = [id(3, 1), id(3, 2), id(3, 3)];

const MANAGER = {
  id: "manager",
  branchId: HERE,
  branchRole: "manager",
  isAdmin: true,
};
const TEACHER = {
  ...MANAGER,
  id: "teacher",
  branchRole: "teacher",
  isAdmin: false,
};

let rows: Map<string, { value: unknown; updatedAt: Date }>;
let audits: { details: Record<string, unknown> }[];

const login = (
  user: Record<string, unknown> = MANAGER,
  menus: string[] = ["english-library"],
) =>
  state.auth.mockResolvedValue({
    user: { approvalStatus: "approved", menus, ...user },
  });
const url = "http://localhost/api/english/student-menus";
const read = () => GET(new Request(url) as never);
const send = (body: unknown, origin = "http://localhost") =>
  POST(
    new Request(url, {
      method: "POST",
      headers: { origin },
      body: JSON.stringify(body),
    }) as never,
  );
const menusOf = (studentId: string) =>
  (
    rows.get(studentLearningMenusKey(studentId))?.value as
      { enabled: string[] } | undefined
  )?.enabled;
const grant = (studentId: string, enabled: string[]) =>
  rows.set(studentLearningMenusKey(studentId), {
    value: { version: 1, enabled },
    updatedAt: new Date("2026-12-01T00:00:00Z"),
  });

beforeEach(() => {
  vi.stubEnv("AUTH_URL", "http://localhost");
  rows = new Map();
  audits = [];
  const fixture = managedRelationDb();
  for (const [classId, branchId] of [
    [CLASS, HERE],
    [OTHER, THERE],
  ])
    fixture.tables.class!.push({
      id: classId,
      branchId,
      userId: TEACHER.id,
      eywaBindingId: null,
      active: true,
      closedAt: null,
    });
  for (const [studentId, classId, branchId] of [
    [ONE, CLASS, HERE],
    [TWO, CLASS, HERE],
    [THREE, OTHER, THERE],
  ])
    fixture.tables.student!.push({
      id: studentId,
      classId,
      branchId,
      eywaBindingId: null,
      isTest: false,
      eywaWithdrawnAt: null,
    });
  Object.assign(fixture.tx, {
    appSetting: {
      findUnique: async ({ where }: { where: { key: string } }) =>
        rows.get(where.key) ?? null,
      findMany: async ({ where }: { where: { key: { startsWith: string } } }) =>
        [...rows]
          .filter(([key]) => key.startsWith(where.key.startsWith))
          .map(([key, row]) => ({ key, ...row })),
      upsert: async ({
        where,
        create,
      }: {
        where: { key: string };
        create: { value: unknown };
      }) => {
        const row = { value: create.value, updatedAt: new Date() };
        rows.set(where.key, row);
        return row;
      },
    },
    accountAuditLog: {
      create: async ({ data }: { data: (typeof audits)[number] }) =>
        audits.push(data),
    },
  });
  state.db = {
    ...fixture.tx,
    $transaction: (work: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
      fixture.transaction(work),
  };
  login();
});
afterEach(() => vi.unstubAllEnvs());

describe("영어 메뉴가 열린 학생", () => {
  it("볼 수 있는 학생 가운데 영어 메뉴가 열린 학생만 — 다른 지점 학생은 없다", async () => {
    grant(ONE, ["english-listening"]);
    grant(TWO, ["lectures"]);
    grant(THREE, ["english-listening"]);
    const response = await read();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    const { data } = await response.json();
    expect(englishStudentMenusSchema.parse(data)).toEqual({
      open: [ONE],
      canOpen: true,
    });
  });

  it("강사는 읽을 수 있지만 열 수 없다 — 아무것도 쓰이지 않는다", async () => {
    login(TEACHER);
    expect((await (await read()).json()).data.canOpen).toBe(false);
    expect((await send({ studentIds: [ONE] })).status).toBe(403);
    expect(rows.size).toBe(0);
  });
});

describe("그 자리에서 열기", () => {
  it("영어 메뉴만 더한다 — 이미 연 메뉴는 그대로, 학생마다 기록 하나", async () => {
    grant(ONE, ["lectures", "textbook"]);
    const response = await send({ studentIds: [ONE, TWO] });
    expect(response.status).toBe(200);
    expect(
      englishMenuOpenResultSchema.parse((await response.json()).data),
    ).toEqual({ opened: [ONE, TWO] });
    expect(menusOf(ONE)).toEqual(["lectures", "textbook", "english-listening"]);
    expect(menusOf(TWO)).toEqual(["english-listening"]);
    expect(audits.map(({ details }) => details)).toMatchObject([
      { studentId: ONE, previousEnabled: ["lectures", "textbook"] },
      { studentId: TWO, previousEnabled: [] },
    ]);
  });

  it("이미 열려 있으면 다시 쓰지 않는다", async () => {
    grant(ONE, ["english-listening"]);
    expect((await (await send({ studentIds: [ONE] })).json()).data).toEqual({
      opened: [ONE],
    });
    expect(audits).toEqual([]);
  });

  it("다른 지점 학생은 열지 못하고, 나머지는 연다", async () => {
    const response = await send({ studentIds: [THREE, ONE] });
    expect((await response.json()).data).toEqual({ opened: [ONE] });
    expect(menusOf(THREE)).toBeUndefined();
  });

  it("다른 사이트의 요청 · 빈 목록 · 너무 긴 목록은 거절한다", async () => {
    expect((await send({ studentIds: [ONE] }, "http://evil.test")).status).toBe(
      403,
    );
    expect((await send({ studentIds: [] })).status).toBe(400);
    const many = Array.from({ length: ENGLISH_MENU_OPEN_MAX + 1 }, (_, n) =>
      id(3, n + 1),
    );
    expect((await send({ studentIds: many })).status).toBe(400);
    expect(rows.size).toBe(0);
  });
});

describe("관문", () => {
  it("영어 과제를 낼 수 있는 메뉴(문제 보관함 · 영어듣기)에만 연다", async () => {
    const path = "/api/english/student-menus";
    for (const method of ["GET", "POST"]) {
      expect(englishRouteAllowed(["english-library"], method, path)).toBe(true);
      expect(englishRouteAllowed(["english-listening"], method, path)).toBe(
        true,
      );
      expect(englishRouteAllowed(["english-bank"], method, path)).toBe(false);
    }
    expect(englishRouteAllowed(["english-library"], "DELETE", path)).toBe(
      false,
    );
    login(MANAGER, ["teaching"]);
    expect((await read()).status).toBe(403);
    state.auth.mockResolvedValue(null);
    expect((await read()).status).toBe(401);
  });
});
