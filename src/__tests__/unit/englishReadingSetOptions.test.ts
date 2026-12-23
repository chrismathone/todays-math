// @vitest-environment node
/**
 * 지문 과제 — 담을 세트의 목록(`GET /api/english/reading/sets`). 운영 연결(`runtime.server.ts`)의 권한과 SQL 을 그대로 두고
 * 표만 PGlite 로 바꿔 주소로 부른다: 범위 밖 세트가 없는가 · 시험마다 읽던 때와 차례가 같은가 · 본문이 실리지 않는가.
 */
import type { PrismaClient } from "@prisma/client";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from "vitest";

import { examLabel } from "@/components/english/englishClient";
import { READING_TASK_ENV } from "@/lib/readingTaskSwitch";

import {
  BANK_BRANCH,
  BANK_OTHER_BRANCH,
  BANK_OTHER_TEACHER,
  BANK_TEACHER,
  bankId,
  bankQuestion,
  createQuestionBankFixture,
  type QuestionBankFixture,
} from "../fixtures/englishQuestionBank";

const world = vi.hoisted(() => ({
  user: {} as Record<string, unknown>,
  queryRaw: (() => {
    throw new Error("표가 아직 없습니다.");
  }) as unknown as PrismaClient["$queryRaw"],
}));
vi.mock("@/lib/db", () => ({
  db: {
    user: { findUnique: async () => world.user },
    $queryRaw: (sql: never) => world.queryRaw(sql),
  },
}));

import { handleReadingHttp } from "@/lib/english/reading/http";
import { readingHttpDeps } from "@/lib/english/reading/runtime.server";

const TEACHER = {
  id: BANK_TEACHER,
  role: "director",
  authSource: "local",
  isAdmin: false,
  isSuperAdmin: false,
  approvalStatus: "approved",
  branchId: BANK_BRANCH,
  branchRole: "teacher",
  deletedAt: null,
  suspendedAt: null,
  manualSuspendedAt: null,
  disabledMenus: [],
  branch: { disabledMenus: [], ownerDisabledMenus: [], menuRevision: 1 },
};

let bank: QuestionBankFixture;
beforeAll(async () => {
  bank = await createQuestionBankFixture();
  world.queryRaw = bank.db.$queryRaw;
});
beforeEach(async () => {
  vi.stubEnv(READING_TASK_ENV, "on");
  world.user = TEACHER;
  await bank.reset();
});
afterEach(() => {
  vi.unstubAllEnvs();
});
afterAll(async () => {
  await bank.pg.close();
});

const call = () =>
  handleReadingHttp(
    new Request("https://app.test/api/english/reading/sets"),
    ["sets"],
    { kind: "teacher", userId: world.user.id as string },
    readingHttpDeps,
  );
async function list() {
  const response = await call();
  expect(response.status).toBe(200);
  return ((await response.json()) as { data: Record<string, unknown>[] }).data;
}

it("내 범위의 세트만 준다 — 교사 · 지점 관리자 · 서비스 관리자", async () => {
  const owners = [
    [BANK_TEACHER, BANK_BRANCH],
    [BANK_OTHER_TEACHER, BANK_BRANCH],
    [BANK_TEACHER, BANK_OTHER_BRANCH],
    [BANK_TEACHER, null],
    [BANK_OTHER_TEACHER, null],
  ] as const;
  for (const [i, [userId, branchId]] of owners.entries()) {
    await bank.exam(bankId(100 + i), { userId, branchId });
    await bank.set(bankId(200 + i), bankId(100 + i));
  }
  const seen = async (patch: object) => {
    world.user = { ...TEACHER, ...patch };
    return (await list()).map((set) => set.id).sort();
  };
  const sets = (...at: number[]) => at.map((i) => bankId(200 + i));
  expect(await seen({})).toEqual(sets(0, 3));
  expect(await seen({ isAdmin: true, branchRole: "manager" })).toEqual(
    sets(0, 1),
  );
  expect(await seen({ isAdmin: true, isSuperAdmin: true })).toEqual(
    sets(0, 1, 2, 3, 4),
  );
});

it("시험은 새로 만든 것부터, 세트는 최근에 고친 것부터 — 질의 하나로 읽고 본문 · 정답 · 지문은 나르지 않는다", async () => {
  const [old, fresh] = [bankId(100), bankId(101)];
  await bank.exam(old, { createdAt: "2026-10-01T00:00:00Z" });
  await bank.exam(fresh, {
    school: "침산중학교",
    grade: "중3",
    title: "2학기 기말고사",
    createdAt: "2026-10-05T00:00:00Z",
  });
  // 옛 시험의 세트를 가장 나중에 고쳤다 — 차례는 시험이 먼저다
  await bank.set(bankId(200), old, { updatedAt: "2026-12-01T00:00:00Z" });
  await bank.set(bankId(201), fresh, { updatedAt: "2026-10-06T00:00:00Z" });
  await bank.set(bankId(202), fresh, {
    title: "나중에 고친 세트",
    status: "검토 완료",
    questions: [bankQuestion("하나"), bankQuestion("둘"), bankQuestion("셋")],
    updatedAt: "2026-10-07T00:00:00Z",
  });
  // 문항이 없는 세트는 담을 수 없다
  await bank.set(bankId(203), fresh, { questions: [] });
  const rows = await list();
  expect(rows.map((set) => set.id)).toEqual([
    bankId(202),
    bankId(201),
    bankId(200),
  ]);
  // 칸은 이것뿐이다 — 시험 이름은 화면이 쓰는 표기와 같다
  expect(rows[0]).toEqual({
    id: bankId(202),
    title: "나중에 고친 세트",
    examId: fresh,
    exam: `침산중학교 · ${examLabel({ grade: "중3", title: "2학기 기말고사" })}`,
    status: "검토 완료",
    questions: 3,
  });
  expect(bank.calls).toHaveLength(1);
  // DB 에서 꺼낸 줄에도 문항이 없다 — 세는 일은 DB 가 한다
  const [sql] = bank.calls;
  const { rows: raw } = await bank.pg.query(sql!.text, sql!.values);
  expect(Object.keys(raw[0] as object).sort()).toEqual(
    Object.keys(rows[0]!).sort(),
  );
});

it("스위치가 꺼졌거나 «문제 보관함» 메뉴가 없으면 읽지 않는다", async () => {
  vi.stubEnv(READING_TASK_ENV, "");
  expect((await call()).status).toBe(404);
  vi.stubEnv(READING_TASK_ENV, "on");
  world.user = { ...TEACHER, disabledMenus: ["english-library"] };
  expect((await call()).status).toBe(403);
  expect(bank.calls).toHaveLength(0);
});
