// @vitest-environment node
/** 영어 문항 API — 관문 · 갈래마다의 메뉴 · 고치기의 권한. 찾기의 소유 판정은 `englishItemSearch.test.ts` 가 표 위에서 잰다. */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
import {
  englishItemPageSchema,
  englishItemPaths,
  englishItemRowSchema,
  type EnglishItemQuery,
} from "@/contracts/englishItem.contract";
import type { PracticeDatabase } from "@/lib/english/listening/practice/store";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  database: { current: null as PracticeDatabase | null },
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({ getSessionUser: mocks.session }));
vi.mock("@/lib/errorLog/withErrorLog", () => ({
  withErrorLog: (_: string, handler: unknown) => handler,
}));
vi.mock("@/lib/english/listening/practice/runtime.server", () => ({
  practiceDatabase: {
    query: (...args: Parameters<PracticeDatabase["query"]>) =>
      mocks.database.current!.query(...args),
    transaction: (...args: Parameters<PracticeDatabase["transaction"]>) =>
      mocks.database.current!.transaction(...args),
  },
}));

import { GET as list } from "@/app/api/english/items/route";
import {
  GET as one,
  PATCH as patch,
} from "@/app/api/english/items/[code]/route";
import {
  listeningItemDrafts,
  practiceItemDrafts,
  questionItemDrafts,
} from "@/lib/english/items/draft";
import { syncEnglishItems } from "@/lib/english/items/store";
import { PracticeUnavailableError } from "@/lib/english/listening/practice/store";
import {
  BRANCH_A,
  BRANCH_B,
  englishItemPglite,
  listeningDocument,
  OUTSIDER,
  practiceSet,
  questionSet,
  TEACHER,
} from "../helpers/englishItemFixture";
import { uuid } from "../helpers/listeningPracticeFixture";

const ORIGIN = "http://localhost";
const AT = "2026-12-22T00:00:00.000Z";
let fixture: Awaited<ReturnType<typeof englishItemPglite>>;
let code: { own: string; shared: string; reading: string };

beforeAll(async () => {
  fixture = await englishItemPglite();
  const document = listeningDocument({ id: uuid(1) });
  const set = practiceSet("original", 100);
  const source = questionSet({ id: uuid(3) });
  await fixture.putListeningSet(document);
  await fixture.putPracticeSet(set);
  await fixture.putQuestionSet(source);
  const own = listeningItemDrafts({ document, published: true, updatedAt: AT });
  if (!own.ok) throw new Error(own.reason);
  for (const draft of [
    own.set,
    practiceItemDrafts({ set, version: 1, updatedAt: AT }),
    questionItemDrafts(source),
  ])
    await syncEnglishItems(fixture.db, draft, { write: true });
  const { rows } = await fixture.pg.query<{ store: string; code: string }>(
    `SELECT store, code FROM english_item WHERE number = 1`,
  );
  const of = (store: string) => rows.find((row) => row.store === store)!.code;
  code = {
    own: of("listening_set"),
    shared: of("practice_set"),
    reading: of("question_set"),
  };
});
beforeEach(() => {
  mocks.database.current = fixture.db;
  vi.stubEnv("AUTH_URL", "");
  vi.stubEnv("NEXTAUTH_URL", "");
  vi.stubEnv("ENGLISH_LISTENING_NATIONAL_IMPORT", "on");
  vi.stubEnv("ENGLISH_LISTENING_PRACTICE", "on");
});
afterEach(() => vi.unstubAllEnvs());

const signIn = (
  menus: WorkspaceMenu[] = ["english-listening", "english-library"],
  over: object = {},
) =>
  mocks.session.mockResolvedValue({
    id: TEACHER,
    name: "선생님",
    email: "teacher@example.test",
    isAdmin: false,
    branchId: BRANCH_A,
    menus,
    ...over,
  });
const find = (query: EnglishItemQuery | string) =>
  list(
    new Request(
      ORIGIN +
        (typeof query === "string"
          ? `/api/english/items${query}`
          : englishItemPaths.list(query)),
    ),
  );
const item = (value: string, init?: RequestInit) =>
  (init ? patch : one)(
    new Request(ORIGIN + englishItemPaths.item(value), {
      ...init,
      headers: { origin: ORIGIN, ...init?.headers },
    }),
    { params: Promise.resolve({ code: value }) },
  );
const edit = (value: string, body: unknown, headers = {}) =>
  item(value, { method: "PATCH", body: JSON.stringify(body), headers });
const error = async (response: Response) =>
  ((await response.json()) as { error: { message: string } }).error.message;

describe("영어 문항 API", () => {
  it("로그인하지 않았거나 학생이면 401 이다", async () => {
    mocks.session.mockResolvedValue(null);
    expect((await find({ skill: "listening" })).status).toBe(401);
    expect((await item(code.own)).status).toBe(401);
    expect((await edit(code.own, { theme: null })).status).toBe(401);
  });

  it("목록은 계약의 꼴이고 저장되지 않는다", async () => {
    signIn();
    const response = await find({ skill: "listening", view: "sets" });
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const page = englishItemPageSchema.parse((await response.json()).data);
    expect(page.sets.map((set) => set.store).sort()).toEqual([
      "listening_set",
      "practice_set",
    ]);
  });

  it.each([
    [["english-listening"], 200, 403],
    [["english-library"], 403, 200],
    [["english-maker"], 403, 200],
    [["english-school"], 403, 403],
    [["home"], 403, 403],
  ] as [WorkspaceMenu[], number, number][])(
    "메뉴 %j — 듣기 %i · 지문 %i",
    async (menus, listening, reading) => {
      signIn(menus);
      expect((await find({ skill: "listening" })).status).toBe(listening);
      expect((await find({ skill: "reading" })).status).toBe(reading);
      expect((await item(code.own)).status).toBe(
        listening === 200 ? 200 : reading === 200 ? 404 : 403,
      );
    },
  );

  it("스위치 둘이 꺼지면 실제 기출과 연습 세트가 사라진다", async () => {
    signIn();
    const total = async () =>
      (await (await find({ skill: "listening" })).json()).data.total;
    expect(await total()).toBe(4);
    vi.stubEnv("ENGLISH_LISTENING_NATIONAL_IMPORT", "");
    expect(await total()).toBe(1);
    expect((await item(code.shared)).status).toBe(404);
    vi.stubEnv("ENGLISH_LISTENING_NATIONAL_IMPORT", "on");
    vi.stubEnv("ENGLISH_LISTENING_PRACTICE", "");
    expect(await total()).toBe(1);
  });

  it.each([
    "",
    "?query=%7B",
    '?query={"skill":"말하기"}',
    '?query={"skill":"listening","모르는칸":1}',
    '?query={"skill":"listening","cursor":"xx"}',
  ])("읽을 수 없는 조건은 400 이다 — %s", async (query) => {
    signIn();
    expect((await find(query)).status).toBe(400);
  });

  it("고치면 고친 줄을 돌려준다", async () => {
    signIn();
    const response = await edit(code.own, { theme: "daily", ability: null });
    expect(response.status).toBe(200);
    expect(
      englishItemRowSchema.parse((await response.json()).data),
    ).toMatchObject({
      code: code.own,
      theme: "daily",
      metadata: { ability: null, provenance: { theme: "teacher" } },
    });
    const page = await find({ skill: "listening", themes: ["daily"] });
    expect((await page.json()).data.total).toBe(1);
  });

  it("다른 갈래의 유형 · 빈 고침 · 모르는 칸은 400 이다", async () => {
    signIn();
    for (const body of [{ type: "주제" }, {}, { prompt: "바꿈" }])
      expect((await edit(code.own, body)).status).toBe(400);
    expect((await edit(code.reading, { type: "gist" })).status).toBe(400);
    expect((await item("EL99-0000")).status).toBe(400);
  });

  it("🔴 남의 문항은 없는 것이고, 모두가 쓰는 문항은 서비스 관리자만 고친다", async () => {
    signIn(undefined, { id: OUTSIDER, branchId: BRANCH_B });
    expect((await item(code.own)).status).toBe(404);
    expect((await edit(code.own, { theme: null })).status).toBe(404);
    signIn(undefined, { isAdmin: true });
    const shared = await edit(code.shared, { theme: "daily" });
    expect(shared.status).toBe(403);
    expect(await error(shared)).toContain("서비스 관리자");
    // 화면은 이 칸으로 고치기 단추를 가린다 — 서버의 판정과 같은 값이다
    const editable = async (which: string) =>
      (await (await item(which)).json()).data.editable;
    expect(await editable(code.shared)).toBe(false);
    signIn(undefined, { isAdmin: true, isSuperAdmin: true });
    expect(await editable(code.shared)).toBe(true);
    expect((await edit(code.shared, { theme: "daily" })).status).toBe(200);
  });

  it("다른 사이트에서 온 고침은 받지 않는다", async () => {
    signIn();
    expect(
      (
        await edit(
          code.own,
          { theme: null },
          { origin: "https://evil.example" },
        )
      ).status,
    ).toBe(403);
  });

  it("표가 없으면 503 이다", async () => {
    signIn();
    mocks.database.current = {
      query: () => Promise.reject(new PracticeUnavailableError()),
      transaction: () => Promise.reject(new PracticeUnavailableError()),
    };
    const response = await find({ skill: "listening" });
    expect(response.status).toBe(503);
    expect(await error(response)).toContain("영어 문항 목록");
  });
});

describe("🔴 학생에게 가는 길에는 문항 메타데이터가 없다", () => {
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const file = path.join(dir, entry.name);
      return entry.isDirectory()
        ? files(file)
        : /\.tsx?$/.test(entry.name)
          ? [file]
          : [];
    });
  it("학생 API · 학생 화면이 문항 모듈을 부르지 않는다", () => {
    const roots = [
      "src/app/api/learn",
      "src/app/learn",
      "src/components/learn",
    ];
    const all = roots.flatMap(files);
    expect(all.length).toBeGreaterThan(50);
    expect(
      all.filter((file) =>
        /english\/items\/|englishItem\.contract/.test(
          readFileSync(file, "utf8"),
        ),
      ),
    ).toEqual([]);
  });
});
