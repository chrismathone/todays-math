// @vitest-environment node
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  LISTENING_PRACTICE_DEV_PATH,
  practiceDirectorPreviewPaths as urls,
} from "@/lib/english/listening/practice/mediaPaths";
import {
  applyPracticeImportPlan,
  planPracticeSetFolder,
} from "@/lib/english/listening/practice/setImport";
import {
  createStoredPracticeCatalog,
  type StoredPracticeSet,
} from "@/lib/english/listening/practice/setStore";
import type { PracticeDevSetSummary } from "@/lib/english/listening/practiceDevStages";
import {
  memoryPracticeAudio,
  writeOriginalFolder,
  writeVariantFolder,
} from "../helpers/listeningPracticeSetFolder";
import {
  practiceSetPglite,
  studentSession,
  uuid,
} from "../helpers/listeningPracticeFixture";

const { session, read, write, serve, audit } = vi.hoisted(() => ({
  session: vi.fn(),
  read: vi.fn(),
  write: vi.fn(() => {
    throw new Error("시연이 Prisma에 쓰려고 했습니다.");
  }),
  serve: vi.fn(),
  audit: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: (handler?: (request: unknown) => unknown) =>
    handler
      ? (request: NextRequest) =>
          handler(Object.assign(request, { auth: session() }))
      : Promise.resolve(session()),
}));
vi.mock("@/lib/audit", () => ({ recordAudit: audit }));
// 운영 오류 기록(withErrorLog)은 학생 기록이 아니다 — 쓰기 검출(write)에서 떼어 따로 본다.
const errorLogged = vi.hoisted(() => vi.fn());
vi.mock("@/lib/errorLog/record", () => ({ recordErrorLog: errorLogged }));
vi.mock("@/lib/db", () => ({
  db: new Proxy(
    { $queryRawUnsafe: read },
    {
      get(target, key) {
        if (key === "$queryRawUnsafe") return target[key];
        // 트랜잭션 · 원시 쓰기 · Prisma 모델 메서드 호출은 전부 검출한다.
        return new Proxy(write, { get: () => write });
      },
    },
  ),
}));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  connection: async () => {},
}));
vi.mock("@/lib/english/listening/media/storageApi", async (original) => {
  const { fakeListeningStorage } =
    await import("../fixtures/english-listening/fakeStorage");
  return {
    ...(await original<
      typeof import("@/lib/english/listening/media/storageApi")
    >()),
    readListeningStorageConfig: () => fakeListeningStorage().config,
  };
});
vi.mock("@/lib/english/listening/media/service", () => ({
  createListeningMediaService: () => ({ serve }),
}));

import page from "@/app/dev/listening-practice/page";
import {
  GET,
  HEAD,
} from "@/app/dev/listening-practice/preview/[...path]/route";
import { proxy } from "@/proxy";

const OWNER = uuid(1);
const director = {
  user: {
    id: OWNER,
    role: "director",
    isSuperAdmin: true,
    approvalStatus: "approved",
    menus: [],
  },
};
const teacher = {
  user: {
    ...director.user,
    id: uuid(2),
    isSuperAdmin: false,
    branchRole: "teacher",
    menus: ["english-listening"],
  },
};
const reviewer = { user: { ...director.user, role: "reviewer" } };
const waiting = { user: { ...director.user, approvalStatus: "pending" } };
const student = { student: studentSession(uuid(3)) };
const currentStem = "새로 지어낸 발문";
let current: StoredPracticeSet;
let original: StoredPracticeSet;
let testDb: Awaited<ReturnType<typeof practiceSetPglite>>;

const pageRequest = (params: Record<string, string> = {}) =>
  page({ searchParams: Promise.resolve(params) });

const request = (url: string, init?: RequestInit) =>
  new Request(`http://localhost${url}`, init);

function mediaRequest(url: string, init?: RequestInit) {
  const path = url.split("/").slice(4).map(decodeURIComponent);
  const handle = init?.method === "HEAD" ? HEAD : GET;
  return handle(request(url, init), { params: Promise.resolve({ path }) });
}

const proxyRequest = (url: string) =>
  (proxy as unknown as (request: NextRequest) => Promise<Response>)(
    new NextRequest(`http://localhost${url}`),
  );

beforeAll(async () => {
  testDb = await practiceSetPglite({
    users: [OWNER],
    branches: [],
    classes: [],
    students: [],
  });
  const root = mkdtempSync(path.join(tmpdir(), "practice-director-"));
  const { audio } = memoryPracticeAudio();
  try {
    const install = async (folder: string) =>
      applyPracticeImportPlan(
        await planPracticeSetFolder({ folder, nationalImport: true }),
        { ownerId: OWNER },
        { db: testDb.db, audio },
      );
    await install(writeOriginalFolder(root).folder);
    await install(writeVariantFolder(root, "low").folder);
    await install(
      writeVariantFolder(root, "low", {
        edit: (set) => ({
          ...set,
          items: set.items.map((item, index) =>
            index === 0 ? { ...item, stemKo: currentStem } : item,
          ),
        }),
      }).folder,
    );
    const sets = await createStoredPracticeCatalog(testDb.db, {
      includeOriginals: () => true,
    }).list();
    original = sets[0]!;
    current = sets[1]!;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

afterAll(async () => {
  await testDb?.pg.close();
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("ENABLE_RENDER_QA", "1");
  vi.stubEnv("ENGLISH_LISTENING_PRACTICE", "on");
  vi.stubEnv("ENGLISH_LISTENING_ENABLED", "");
  vi.stubEnv("ENGLISH_LISTENING_NATIONAL_IMPORT", "off");
  session.mockReturnValue(director);
  read.mockImplementation((sql: string, ...values: unknown[]) => {
    if (!/^SELECT\b/i.test(sql.trim())) return write();
    return testDb.db.query(sql, values);
  });
});

afterEach(() => {
  expect(write).not.toHaveBeenCalled();
  expect(audit).not.toHaveBeenCalled();
  vi.unstubAllEnvs();
});

describe("운영 원장용 듣기평가 연습", () => {
  it.each([
    ["비로그인", null],
    ["교사", teacher],
    ["학생", student],
    ["검수 계정", reviewer],
    ["승인 대기", waiting],
  ])("%s 요청은 페이지 · 음원 · 그림을 읽기 전에 404", async (_name, who) => {
    session.mockReturnValue(who);
    expect((await proxyRequest(LISTENING_PRACTICE_DEV_PATH)).status).toBe(404);
    await expect(pageRequest()).rejects.toMatchObject({
      digest: expect.stringMatching(/;404$/),
    });
    for (const url of [
      urls.set(current.set.setId),
      urls.audio(current.set.setId, current.media.audio[0]!.assetId),
      urls.image(current.set.setId, current.set.items[0]!.stemImage!.key),
    ]) {
      expect((await proxyRequest(url)).status).toBe(404);
      expect((await mediaRequest(url)).status).toBe(404);
    }
    expect(read).not.toHaveBeenCalled();
    expect(serve).not.toHaveBeenCalled();
  });

  it.each(["ENGLISH_LISTENING_PRACTICE", "ENGLISH_LISTENING_ENABLED"])(
    "%s 스위치가 꺼지면 원장도 404",
    async (flag) => {
      vi.stubEnv(flag, "false");
      expect((await proxyRequest(LISTENING_PRACTICE_DEV_PATH)).status).toBe(
        404,
      );
      await expect(pageRequest()).rejects.toMatchObject({
        digest: expect.stringMatching(/;404$/),
      });
      expect((await mediaRequest(urls.set(current.set.setId))).status).toBe(
        404,
      );
      expect(read).not.toHaveBeenCalled();
    },
  );

  it("원장은 문항 바로 열기를 써도 목록 정보만 받고, 요청한 회차의 최신 판만 읽는다", async () => {
    vi.stubEnv("LISTENING_PRACTICE_DEV_ROOT", "/없는-폴더");
    expect((await proxyRequest(LISTENING_PRACTICE_DEV_PATH)).status).toBe(200);
    const { props } = await pageRequest({
      set: current.set.setId,
      no: "2",
      stage: "wrong",
      fake: "1",
    });
    expect(props).toMatchObject({
      startSetId: current.set.setId,
      startNo: 2,
      startStage: "wrong",
      fake: false,
    });
    expect(props).not.toHaveProperty("sets");
    expect(
      props.storedSets.map((set: PracticeDevSetSummary) => set.kind),
    ).toEqual(["low"]);
    expect(Object.keys(props.storedSets[0].items[0]).sort()).toEqual([
      "itemId",
      "number",
      "type",
    ]);
    const response = await mediaRequest(urls.set(current.set.setId));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    const body = await response.json();
    expect(body.version).toBe(2);
    expect(body.set.items[0].stemKo).toBe(currentStem);
  });

  /**
   * 듣기 시연 계정(`LISTENING_DEMO_VIEWER_IDS` · 원장님 2026-12-14 · 12-22). 화면 안의 문만 열고 프록시의 이 갈래를
   * 안 열어, 운영에서 학생 화면 · preview 길이 본문 없는 404 였다(교사 화면도 세트를 이 길로 읽는다).
   */
  it("듣기 시연 계정은 프록시 · 페이지 · 매체를 같이 지나고, 목록의 검수 계정 · 승인 대기는 404", async () => {
    const demo = { user: { ...teacher.user, id: uuid(4), menus: [] } };
    vi.stubEnv("LISTENING_DEMO_VIEWER_IDS", `${uuid(9)}, ${uuid(4)}`);
    session.mockReturnValue(demo);
    const urlsToRead = [
      urls.set(current.set.setId),
      urls.image(current.set.setId, current.set.items[0]!.stemImage!.key),
    ];
    expect((await proxyRequest(LISTENING_PRACTICE_DEV_PATH)).status).toBe(200);
    expect(
      (await pageRequest()).props.storedSets.map(
        (set: PracticeDevSetSummary) => set.kind,
      ),
    ).toEqual(["low"]);
    for (const url of urlsToRead) {
      expect((await proxyRequest(url)).status).toBe(200);
      expect((await mediaRequest(url)).status).toBe(200);
    }
    for (const who of [
      { user: { ...demo.user, role: "reviewer" } },
      { user: { ...demo.user, approvalStatus: "pending" } },
      { user: { ...demo.user, id: uuid(5) } },
    ]) {
      session.mockReturnValue(who);
      expect((await proxyRequest(LISTENING_PRACTICE_DEV_PATH)).status).toBe(
        404,
      );
      expect((await proxyRequest(urlsToRead[0]!)).status).toBe(404);
    }
  });

  it("원본 스위치가 목록 · 직접 접근 · 매체에 함께 적용된다", async () => {
    const { set, media } = original;
    for (const url of [
      urls.set(set.setId),
      urls.audio(set.setId, media.audio[0]!.assetId),
      urls.image(set.setId, set.items[0]!.stemImage!.key),
    ])
      expect((await mediaRequest(url)).status).toBe(404);
    vi.stubEnv("ENGLISH_LISTENING_NATIONAL_IMPORT", "on");
    expect(
      (await pageRequest()).props.storedSets.map(
        (item: PracticeDevSetSummary) => item.kind,
      ),
    ).toEqual(["original", "low"]);
    expect((await mediaRequest(urls.set(set.setId))).status).toBe(200);
  });

  it("개발 서버에서 지정한 폴더 자료는 DB 없이 기존 방식으로 문항을 바로 연다", async () => {
    const root = mkdtempSync(path.join(tmpdir(), "practice-director-local-"));
    try {
      const { set } = writeVariantFolder(root, "low");
      vi.stubEnv("NODE_ENV", "development");
      vi.stubEnv("LISTENING_PRACTICE_DEV_ROOT", root);
      vi.stubEnv("LISTENING_PRACTICE_DEV_DIR", "");
      session.mockReturnValue(null);
      const { props } = await pageRequest({ set: set.setId, no: "2" });
      expect(props).toMatchObject({ startSetId: set.setId, startNo: 2 });
      expect(props).not.toHaveProperty("storedSets");
      expect(props.sets).toHaveLength(1);
      expect(read).not.toHaveBeenCalled();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("같은 세트의 음원 범위 · 그림만 제공하고 스토리지 주소를 내보내지 않는다", async () => {
    vi.stubEnv("ENGLISH_LISTENING_NATIONAL_IMPORT", "on");
    const { set, media } = current;
    const asset = media.audio[0]!.assetId;
    serve.mockImplementation(
      async () => new Response(new Uint8Array(8), { status: 206 }),
    );
    const audio = await mediaRequest(urls.audio(set.setId, asset), {
      headers: { Range: "bytes=0-7" },
    });
    expect(audio.status).toBe(206);
    expect(audio.headers.has("location")).toBe(false);
    expect(serve).toHaveBeenCalledWith(
      { carrierSetId: media.carrierSetId, assetId: asset },
      {
        setId: media.carrierSetId,
        assetId: asset,
        method: "GET",
        range: "bytes=0-7",
      },
      { signal: expect.any(AbortSignal) },
    );
    const image = await mediaRequest(
      urls.image(set.setId, set.items[0]!.stemImage!.key),
      { method: "HEAD" },
    );
    expect(image.status).toBe(200);
    expect(image.headers.get("content-type")).toBe("image/png");
    expect(image.headers.get("cache-control")).toBe("private, no-cache");
    const others = [
      urls.audio(set.setId, original.media.audio[0]!.assetId),
      urls.image(set.setId, original.set.items[0]!.stemImage!.key),
    ];
    for (const url of others)
      expect((await mediaRequest(url)).status).toBe(404);
    expect(serve).toHaveBeenCalledTimes(1);
  });
});
