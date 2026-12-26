// @vitest-environment node
/** 은행 시험지 API — 실제 처리기와 SQL 을 PGlite 의 은행 표 위에서 돌린다. 로그인과 연결만 대역이다. 표본은 은행 지문 열 편. */
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import FIXTURE from "@/app/dev/english-reading/bankFixture.json";
import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
import {
  bankScopeOf,
  bankSheetKey,
  bankSheetRef,
  ENGLISH_BANK_SCOPE_GROUPS,
  ENGLISH_BANK_SET_SCOPE,
  ENGLISH_BANK_SHEET_BODY_MAX_BYTES,
  ENGLISH_BANK_SHEET_PATHS,
  englishBankSheetItemsResponseSchema,
  englishBankSheetScopesResponseSchema,
  type EnglishBankSheetItems,
} from "@/contracts/englishBankSheet.contract";
import { ENGLISH_BANK_TYPES } from "@/contracts/englishReadingBank.contract";
import type { PracticeDatabase } from "@/lib/english/listening/practice/store";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  database: { current: null as PracticeDatabase | null },
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({ getSessionUser: mocks.session }));
vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/errorLog/withErrorLog", () => ({
  withErrorLog: (_: string, handler: unknown) => handler,
}));
vi.mock("@/lib/english/listening/practice/runtime.server", () => ({
  practiceDatabase: {
    query: (...args: Parameters<PracticeDatabase["query"]>) =>
      mocks.database.current!.query(...args),
  },
}));

import { GET as scopes } from "@/app/api/english/questions/bank/scopes/route";
import { POST as candidates } from "@/app/api/english/questions/bank/candidates/route";
import { POST as compose } from "@/app/api/english/questions/bank/compose/route";
import { POST as resolve } from "@/app/api/english/questions/bank/resolve/route";
import { refreshEnglishItems } from "@/lib/english/items/sources";
import { PracticeUnavailableError } from "@/lib/english/listening/practice/store";
import { readingUnitId } from "@/lib/english/reading-bank/ids";
import {
  putReadingUnit,
  retireReadingUnit,
} from "@/lib/english/reading-bank/store";
import {
  bankPassageKey,
  readingBankUnitSchema,
  type ReadingBankUnit,
} from "@/lib/english/reading-bank/unit";
import {
  BRANCH_A,
  COLLEAGUE,
  englishItemPglite,
  TEACHER,
} from "../helpers/englishItemFixture";
import { uuid } from "../helpers/listeningPracticeFixture";

const ORIGIN = "http://localhost";
const UNITS = FIXTURE.map((unit) => readingBankUnitSchema.parse(unit));
const unitOf = (name: string) => UNITS.find(({ slot }) => slot.id === name)!;
const BY = { importedAt: "2026-12-25T00:00:00.000Z", importedBy: TEACHER };
type Fixture = Awaited<ReturnType<typeof englishItemPglite>>;
let fixture: Fixture;

const load = async (target: Fixture, unit: ReadingBankUnit) => {
  await target.db.transaction((tx) => putReadingUnit(tx, unit, BY));
  await refreshEnglishItems(
    target.db,
    { store: "reading_unit", setId: readingUnitId(unit.slot.id) },
    { write: true },
  );
};
async function bank() {
  const made = await englishItemPglite();
  // 운영 표의 칸 그대로(`prisma/schema.prisma` WorkspaceDocument) — updated_at 은 시간대 없는 UTC 다
  await made.pg.exec(`CREATE TABLE workspace_document (
    user_id uuid NOT NULL, id varchar(100) NOT NULL, kind varchar(20) NOT NULL, title varchar(200) NOT NULL,
    payload jsonb NOT NULL, updated_at timestamp(3) NOT NULL, PRIMARY KEY (user_id, id))`);
  for (const unit of UNITS) await load(made, unit);
  return made;
}
beforeAll(async () => {
  fixture = await bank();
});
beforeEach(() => {
  mocks.database.current = fixture.db;
  vi.stubEnv("AUTH_URL", "");
  vi.stubEnv("NEXTAUTH_URL", "");
  signIn();
});
afterEach(() => vi.unstubAllEnvs());

const signIn = (menus: WorkspaceMenu[] = ["english-library"], id = TEACHER) =>
  mocks.session.mockResolvedValue({
    id,
    name: "선생님",
    email: "teacher@example.test",
    isAdmin: false,
    branchId: BRANCH_A,
    menus,
  });
const request = (path: string, body: unknown, headers = {}) =>
  new Request(ORIGIN + path, {
    method: "POST",
    headers: { origin: ORIGIN, ...headers },
    body: JSON.stringify(body),
  });
const read = async (response: Response): Promise<EnglishBankSheetItems> => {
  expect(response.status).toBe(200);
  return englishBankSheetItemsResponseSchema.parse(await response.json()).data;
};
const list = async (body: object) =>
  read(await candidates(request(ENGLISH_BANK_SHEET_PATHS.candidates, body)));
const make = async (body: object) =>
  read(await compose(request(ENGLISH_BANK_SHEET_PATHS.compose, body)));
const reopen = async (body: object) =>
  read(await resolve(request(ENGLISH_BANK_SHEET_PATHS.resolve, body)));
const countOf = async (query = "") => {
  const response = await scopes(
    new Request(ORIGIN + ENGLISH_BANK_SHEET_PATHS.scopes + query),
  );
  expect(response.status).toBe(200);
  const { items } = englishBankSheetScopesResponseSchema.parse(
    await response.json(),
  ).data;
  return Object.fromEntries(items.map(({ id, count }) => [id, count]));
};
const id = readingUnitId;
const passagesOf = ({ items, units }: EnglishBankSheetItems) =>
  items.map(({ unitId }) =>
    bankPassageKey(units.find((unit) => unit.id === unitId)!.unit),
  );

describe("범위", () => {
  it("갈래의 유형은 은행의 유형 전부를 한 번씩 담는다", () => {
    const grouped = ENGLISH_BANK_SCOPE_GROUPS.flatMap(([, types]) => [
      ...types,
    ]);
    expect([...grouped].sort()).toEqual(
      [...ENGLISH_BANK_TYPES, ENGLISH_BANK_SET_SCOPE].sort(),
    );
    expect(bankScopeOf("고1:어법")).toEqual({ grade: "고1", type: "어법" });
    for (const wrong of ["고4:어법", "고1:없음", "고1", "고1:어법:1"])
      expect(bankScopeOf(wrong)).toBeNull();
  });

  it("같은 글은 한 번으로 세고, 장문은 딸린 문항의 수로 센다", async () => {
    const counts = await countOf();
    const grammar = UNITS.filter(
      ({ slot }) =>
        slot.grouping !== "together" &&
        slot.questions.some(({ type }) => type === "grammar"),
    );
    expect(counts["고1:어법"]).toBe(new Set(grammar.map(bankPassageKey)).size);
    expect(counts["고1:장문"]).toBe(
      UNITS.filter(({ slot }) => slot.grouping !== "single").reduce(
        (sum, { slot }) => sum + slot.questions.length,
        0,
      ),
    );
    // 늘 같이 내는 지문의 문항은 한 문항씩 내는 범위에 세지 않는다
    // (장문에 든 내용 일치가 하나 더 있다)
    expect(counts["고1:내용 일치"]).toBe(1);
  });
});

describe("후보", () => {
  it("범위의 문항을 지문 · 코드와 함께 준다 — 지문은 한 번씩만", async () => {
    const page = await list({ scopeIds: ["고1:어법", "고1:어휘"] });
    expect(page.total).toBe(page.items.length);
    expect(page.items.length).toBeGreaterThan(2);
    expect(new Set(page.units.map((unit) => unit.id)).size).toBe(
      page.units.length,
    );
    for (const { unitId, q, scopeId, whole } of page.items) {
      const unit = page.units.find((one) => one.id === unitId)!;
      expect(unit.codes[q]).toMatch(/^ER/);
      expect(unit.state).toBe("current");
      expect(["고1:어법", "고1:어휘"]).toContain(scopeId);
      expect(whole).toBeUndefined();
    }
  });

  it("장문은 지문마다 한 줄이다", async () => {
    const page = await list({ scopeIds: ["고1:장문"] });
    expect(page.items.map(({ unitId }) => unitId).sort()).toEqual(
      UNITS.filter(({ slot }) => slot.grouping !== "single")
        .map(({ slot }) => id(slot.id))
        .sort(),
    );
    expect(page.items.every(({ whole }) => whole)).toBe(true);
    expect(page.total).toBe(page.items.length);
  });

  it("난이도와 글로 거르고, 쪽을 넘겨도 겹치지 않는다", async () => {
    const all = await list({ scopeIds: ["고1:어법", "고1:요지"] });
    const [first] = all.items;
    const unit = all.units.find((one) => one.id === first!.unitId)!;
    const found = await list({
      scopeIds: ["고1:어법", "고1:요지"],
      query: unit.codes[first!.q]!.toLowerCase(),
    });
    expect(found.items).toEqual([first]);
    const mid = await list({ scopeIds: ["고1:어법"], difficulty: "중" });
    for (const { unitId, q } of mid.items)
      expect(
        mid.units
          .find((one) => one.id === unitId)!
          .unit.slot.questions.find((one) => one.q === q)!.level,
      ).toBe("mid");
    const pages = await Promise.all(
      [1, 2].map((page) =>
        list({ scopeIds: ["고1:어법", "고1:요지"], page, pageSize: 2 }),
      ),
    );
    const keys = pages.flatMap(({ items }) => items.map(bankSheetKey));
    expect(new Set(keys).size).toBe(4);
    expect(pages[0]!.total).toBe(all.total);
    // 특수 글자는 글자 그대로
    expect((await list({ scopeIds: ["고1:어법"], query: "%" })).total).toBe(0);
  });

  it("담은 문항과 그 글을 빼고, 같은 글의 다른 문항만 고를 수 있다", async () => {
    const pool = { unitId: id("고1-5-37"), version: 1, q: 2 };
    const without = await list({
      scopeIds: ["고1:어법", "고1:어휘"],
      exclude: [pool],
      excludePassagesOf: [pool],
      pageSize: 100,
    });
    expect(passagesOf(without)).not.toContain(
      bankPassageKey(unitOf("고1-5-37")),
    );
    const same = await list({
      scopeIds: ["고1:어법"],
      samePassageAs: pool,
      exclude: [pool],
      pageSize: 100,
    });
    expect(new Set(passagesOf(same))).toEqual(
      new Set([bankPassageKey(unitOf("고1-5-37"))]),
    );
    expect(same.items.map(bankSheetKey)).not.toContain(bankSheetKey(pool));
    // 같은 글로 따로 만든 배열 문항까지
    expect(same.items.map(({ unitId }) => unitId)).toContain(
      id("고1-5-37-word_order"),
    );
    expect(same.items).toHaveLength(6);
  });
});

describe("자동 구성", () => {
  it("🔴 같은 글이 두 번 나오지 않고, 남긴 문항의 글은 새로 뽑지 않는다", async () => {
    const kept = { unitId: id("고1-5-26-grammar"), version: 1, q: 1 };
    for (let turn = 0; turn < 8; turn++) {
      const made = await make({
        allocations: [
          { scopeId: "고1:어법", count: 1 },
          { scopeId: "고1:요지", count: 1 },
          { scopeId: "고1:도표", count: 1 },
        ],
        exclude: [kept],
      });
      expect(made.items.map(({ scopeId }) => scopeId)).toEqual([
        "고1:어법",
        "고1:요지",
        "고1:도표",
      ]);
      const passages = passagesOf(made);
      expect(new Set(passages).size).toBe(3);
      expect(passages).not.toContain(
        bankPassageKey(unitOf("고1-5-26-grammar")),
      );
      expect(made.notes).toEqual([]);
    }
  });

  it("장문은 한 지문의 문항을 붙여 내고, 모자라면 알린다", async () => {
    const made = await make({
      allocations: [{ scopeId: "고1:장문", count: 40 }],
    });
    const total = UNITS.filter(({ slot }) => slot.grouping !== "single").reduce(
      (sum, { slot }) => sum + slot.questions.length,
      0,
    );
    expect(made.items).toHaveLength(total);
    expect(made.items.every(({ scopeId }) => scopeId === "고1:장문")).toBe(
      true,
    );
    expect(made.notes).toEqual([
      `고1 장문은 40문항 가운데 ${total}문항만 뽑았습니다. 장문은 한 지문에 두 문항부터입니다.`,
    ]);
  });
});

describe("최근 낸 지문 빼기", () => {
  const used = "고1-5-07";
  const sheet = (n: number, over: object = {}) => ({
    user: TEACHER,
    id: `sheet-${n}`,
    builder: "englishBankExam",
    at: "now() AT TIME ZONE 'UTC' - interval '1 day'",
    ...over,
  });
  const put = ({ user, id: name, builder, at }: ReturnType<typeof sheet>) =>
    fixture.pg.query(
      `INSERT INTO workspace_document VALUES ($1, $2, 'englishDraft', '시험지', $3, ${at})`,
      [
        user,
        name,
        JSON.stringify({
          builder,
          problems: [{ unitId: id(used), version: 1, q: 1 }],
        }),
      ],
    );
  const left = async (query: string) => (await countOf(query))["고1:요지"] ?? 0;
  beforeEach(async () => {
    await fixture.pg.exec(
      "DELETE FROM workspace_document; DELETE FROM english_reading_task",
    );
  });

  it("내가 두 주 안에 만든 시험지의 글만 뺀다 — 지금 시험지와 남의 것은 빼지 않는다", async () => {
    const all = await left("");
    expect(all).toBeGreaterThan(0);
    await put(sheet(1));
    expect(await left("")).toBe(all);
    expect(await left("?recent=1")).toBe(all - 1);
    expect(await left("?recent=1&sheetId=sheet-1")).toBe(all);
    signIn(["english-library"], COLLEAGUE);
    expect(await left("?recent=1")).toBe(all);
  });

  it("오래된 시험지 · 다른 화면의 시험지 · 꼴이 깨진 저장본은 보지 않는다", async () => {
    const all = await left("");
    await put(
      sheet(1, { at: "now() AT TIME ZONE 'UTC' - interval '15 days'" }),
    );
    await put(sheet(2, { builder: "englishExam" }));
    await fixture.pg.query(
      `INSERT INTO workspace_document VALUES ($1, 'broken', 'englishDraft', '시험지', '{"builder":"englishBankExam","problems":"x"}', now())`,
      [TEACHER],
    );
    expect(await left("?recent=1")).toBe(all);
  });

  it("같은 글로 따로 만든 문항도 같이 빠지고, 낸 과제의 글도 빠진다", async () => {
    const grammar = (await countOf())["고1:어법"]!;
    await put(sheet(1));
    // 고1-5-07 의 글로 만든 어법 문항(고1-5-07-grammar)
    expect((await countOf("?recent=1"))["고1:어법"]).toBe(grammar - 1);
    await fixture.pg.exec("DELETE FROM workspace_document");
    const task = (n: number, cancelled: string | null) =>
      fixture.pg.query(
        `INSERT INTO english_reading_task(id, owner_id, branch_id, request_id, request_digest, title, snapshot, rules, start_date, cancelled_at)
         VALUES ($1,$2,$3,$1,$4,'지문 과제',$5,'{}','2026-12-25',$6)`,
        [
          uuid(900 + n),
          TEACHER,
          BRANCH_A,
          "d".repeat(64),
          JSON.stringify({
            version: "2",
            sets: [{ source: { unitId: id(used), items: ["q1"] } }],
          }),
          cancelled,
        ],
      );
    await task(1, "2026-12-25T00:00:00Z");
    expect((await countOf("?recent=1"))["고1:어법"]).toBe(grammar);
    await task(2, null);
    expect((await countOf("?recent=1"))["고1:어법"]).toBe(grammar - 1);
    const body = { scopeIds: ["고1:요지"], recent: true, pageSize: 100 };
    expect(passagesOf(await list(body))).not.toContain(
      bankPassageKey(unitOf(used)),
    );
  });
});

describe("저장한 시험지 되읽기", () => {
  it("🔴 은행이 고친 뒤에도 고른 때의 판으로 읽고, 말하면 지금 판으로 바꾼다", async () => {
    const own = await bank();
    mocks.database.current = own.db;
    const name = "고1-5-07";
    const ref = { unitId: id(name), version: 1, q: 1 };
    await load(own, { ...unitOf(name), title: "제목을 고친 지문" });
    const old = await reopen({ items: [ref] });
    expect(old.items).toEqual([{ ...ref, scopeId: "고1:요지" }]);
    expect(old.units[0]).toMatchObject({
      version: 1,
      state: "updated",
      unit: { title: unitOf(name).title },
    });
    const now = await reopen({ items: [ref], current: true });
    expect(now.items[0]).toMatchObject({ version: 2 });
    expect(now.units[0]).toMatchObject({
      state: "current",
      unit: { title: "제목을 고친 지문" },
    });
    const open = (await countOf())["고1:요지"]!;
    await retireReadingUnit(own.db, name, BY.importedAt);
    expect((await reopen({ items: [ref] })).units[0]!.state).toBe("retired");
    expect((await countOf())["고1:요지"]).toBe(open - 1);
  });

  it("차례와 문항을 그대로 돌려주고, 없는 문항이 끼면 거절한다", async () => {
    const items = [
      { unitId: id("고1-5-36"), version: 1, q: 3 },
      { unitId: id("고1-5-07"), version: 1, q: 1 },
      { unitId: id("고1-5-36"), version: 1, q: 1 },
    ];
    const opened = await reopen({ items });
    expect(opened.items.map(bankSheetKey)).toEqual(items.map(bankSheetKey));
    expect(opened.items.map(({ scopeId }) => scopeId)).toEqual([
      "고1:장문",
      "고1:요지",
      "고1:장문",
    ]);
    for (const wrong of [
      { ...items[1]!, q: 2 },
      { ...items[1]!, version: 9 },
      { ...items[1]!, unitId: uuid(1) },
    ]) {
      const response = await resolve(
        request(ENGLISH_BANK_SHEET_PATHS.resolve, {
          items: [items[0], wrong],
        }),
      );
      expect(response.status).toBe(404);
    }
  });

  it("문항의 이름은 열쇠로 적고 되읽을 수 있다", () => {
    const ref = { unitId: id("고1-5-07"), version: 3, q: 1 };
    expect(bankSheetRef(bankSheetKey(ref))).toEqual(ref);
    expect(() => bankSheetRef("x:1:1")).toThrow();
  });
});

describe("관문", () => {
  const calls = {
    범위: () => scopes(new Request(ORIGIN + ENGLISH_BANK_SHEET_PATHS.scopes)),
    후보: () =>
      candidates(
        request(ENGLISH_BANK_SHEET_PATHS.candidates, {
          scopeIds: ["고1:어법"],
        }),
      ),
    구성: () =>
      compose(
        request(ENGLISH_BANK_SHEET_PATHS.compose, {
          allocations: [{ scopeId: "고1:어법", count: 1 }],
        }),
      ),
    되읽기: () =>
      resolve(
        request(ENGLISH_BANK_SHEET_PATHS.resolve, {
          items: [{ unitId: id("고1-5-07"), version: 1, q: 1 }],
        }),
      ),
  };
  it.each(Object.entries(calls))(
    "%s — 로그인과 문제 보관함 메뉴가 있어야 한다",
    async (_, call) => {
      expect((await call()).status).toBe(200);
      signIn(["english-maker", "english-listening", "english-school"]);
      expect((await call()).status).toBe(403);
      mocks.session.mockResolvedValue(null);
      expect((await call()).status).toBe(401);
    },
  );

  it("다른 사이트의 요청 · 틀린 조건 · 너무 큰 본문을 거절한다", async () => {
    const body = { allocations: [{ scopeId: "고1:어법", count: 1 }] };
    const path = ENGLISH_BANK_SHEET_PATHS.compose;
    expect(
      (await compose(request(path, body, { origin: "https://evil.test" })))
        .status,
    ).toBe(403);
    for (const wrong of [
      { allocations: [{ scopeId: "고9:어법", count: 1 }] },
      { allocations: [{ scopeId: "고1:어법", count: 101 }] },
      { allocations: [body.allocations[0], body.allocations[0]] },
      { ...body, difficulty: { 최상: 1 } },
      { ...body, ownerId: TEACHER },
      null,
    ])
      expect((await compose(request(path, wrong))).status).toBe(400);
    const huge = {
      ...body,
      pad: "x".repeat(ENGLISH_BANK_SHEET_BODY_MAX_BYTES),
    };
    expect((await compose(request(path, huge))).status).toBe(413);
  });

  it("표가 없는 서버에서는 503 으로 알린다", async () => {
    mocks.database.current = {
      query: () => Promise.reject(new PracticeUnavailableError()),
    } as unknown as PracticeDatabase;
    expect((await calls["범위"]()).status).toBe(503);
  });
});
