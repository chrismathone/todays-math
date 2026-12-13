// @vitest-environment node
/**
 * RUN_CONCEPT_LOCAL_POSTGRES=1 node_modules/.bin/vitest run --maxWorkers=2 src/__tests__/integration/conceptProduction.postgres.test.ts
 * 이 시험이 직접 만든 유닉스 소켓과 빈 DB만 쓴다. 마이그레이션을 읽거나 실행하지 않는다.
 */
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient, type Prisma } from "@prisma/client";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

type Tx = Prisma.TransactionClient;
const local = vi.hoisted(() => ({
  client: null as PrismaClient | null,
  beforeReceive: null as null | ((tx: Tx) => Promise<void>),
}));
// 수신 트랜잭션이 열렸을 때만 강의 행을 잠근다. 다른 연결은 실제 서비스의 단건 쓰기를 실행한다.
vi.mock("@/lib/db", () => ({
  db: new Proxy(
    {},
    {
      get(_, key) {
        const client = local.client!;
        if (key === "$transaction" && local.beforeReceive) {
          const start = local.beforeReceive;
          local.beforeReceive = null;
          return (work: (tx: Tx) => Promise<unknown>, options: object) =>
            client.$transaction(
              async (tx) => {
                await start(tx);
                return work(tx);
              },
              { ...options, timeout: 10000 },
            );
        }
        const value = Reflect.get(client, key);
        return typeof value === "function" ? value.bind(client) : value;
      },
    },
  ),
}));
import { applyLectureAction } from "@/lib/concept/adminService";
import { receiveProduction } from "@/lib/concept/productionService";
import { signProduction } from "@/lib/concept/productionSignature";
import { fakeEntry, fakeLecture, fakeList } from "../helpers/conceptProduction";

const run = process.env.RUN_CONCEPT_LOCAL_POSTGRES === "1";
const secret = randomBytes(32).toString("hex");
const incoming = fakeEntry("m2-7-2", { videoSha256: "b".repeat(64) });
const url = incoming.upload!.url;
const now = new Date("2026-12-13T03:40:00.000Z");
const receive = (entry: ReturnType<typeof fakeEntry>, age = 0) =>
  receiveProduction(
    signProduction(
      {
        ...fakeList([entry]),
        generatedAt: new Date(now.getTime() - age).toISOString(),
      },
      secret,
    ),
    now,
  );
let dir = "",
  data = "";
function tool(program: string, args: string[]) {
  execFileSync(program, args, {
    env: { NODE_ENV: "test", PATH: process.env.PATH, LC_ALL: "C" },
    stdio: "pipe",
    timeout: 30000,
  });
}

describe.runIf(run)("로컬 PostgreSQL 두 연결의 단건 쓰기", () => {
  beforeAll(async () => {
    dir = mkdtempSync("/tmp/concept-pg-");
    data = join(dir, "data");
    const port = "55432",
      user = "concept_test",
      dbName = "review_" + randomUUID().replaceAll("-", "");
    tool("initdb", [
      "-A",
      "trust",
      "-D",
      data,
      "--no-sync",
      "--encoding=UTF8",
      "--locale=C",
      "-U",
      user,
    ]);
    tool("pg_ctl", [
      "-D",
      data,
      "-l",
      join(dir, "postgres.log"),
      "-o",
      `-F -c listen_addresses='' -k ${dir} -p ${port}`,
      "-w",
      "start",
    ]);
    tool("createdb", ["-h", dir, "-p", port, "-U", user, dbName]);
    const client = new PrismaClient({
      datasourceUrl: `postgresql://${user}@127.0.0.1:${port}/${dbName}?host=${encodeURIComponent(dir)}&connection_limit=2`,
    });
    local.client = client;
    const [scope] = await client.$queryRaw<
      Array<{ database: string; directory: string; local: boolean }>
    >`SELECT current_database() AS database,current_setting('data_directory') AS directory,inet_server_addr() IS NULL AS local`;
    expect(scope?.local).toBe(true);
    expect(scope?.database).toBe(dbName);
    expect(realpathSync(scope!.directory)).toBe(realpathSync(data));
    // 합성 강의에 필요한 칸만 둔다. 새 목록 표가 없는 경우도 별도로 시험한다.
    await client.$executeRaw`CREATE TYPE concept_lecture_status AS ENUM('draft','published','archived')`;
    await client.$executeRaw`CREATE TABLE concept_lecture (
      id uuid PRIMARY KEY,unit_id uuid NOT NULL,title text NOT NULL,video_url text,seconds int NOT NULL,
      disclosure text,source_job_id text UNIQUE,sort_order int NOT NULL,status concept_lecture_status NOT NULL,
      reviewed_at timestamp,published_at timestamp,created_by_id uuid,created_at timestamp DEFAULT now(),updated_at timestamp
    )`;
  }, 45000);
  beforeEach(async () => {
    vi.stubEnv("CONCEPT_PRODUCTION_SECRET", secret);
    const client = local.client!;
    await client.conceptLecture.deleteMany();
    await client.$executeRaw`DROP TABLE IF EXISTS concept_production_list`;
  });
  afterAll(async () => {
    try {
      await local.client?.$disconnect();
    } finally {
      vi.unstubAllEnvs();
      if (dir && existsSync(join(data, "postmaster.pid")))
        tool("pg_ctl", ["-D", data, "-m", "fast", "-w", "stop"]);
      if (dir) rmSync(dir, { recursive: true, force: true });
    }
  }, 30000);
  async function makeListTable() {
    await local.client!.$executeRaw`CREATE TABLE concept_production_list (
       id int PRIMARY KEY,revision char(64) NOT NULL,generated_at timestamptz NOT NULL,received_at timestamptz NOT NULL,
       document jsonb NOT NULL,anchors jsonb NOT NULL DEFAULT '{}'::jsonb
    )`;
  }
  it("목록 표가 없는 상태에서도 기존 초안의 주소 수정과 게시가 된다", async () => {
    const row = fakeLecture();
    await local.client!.conceptLecture.create({ data: row });
    const video = await applyLectureAction(
      row.id,
      { action: "video", videoUrl: url },
      now,
    );
    expect(video.ok).toBe(true);
    const result = await applyLectureAction(row.id, { action: "publish" }, now);
    expect(result).toMatchObject({
      ok: true,
      data: { status: "published", videoUrl: url },
    });
  });
  it("목록이 같은 판이면 게시한다", async () => {
    await makeListTable();
    const row = fakeLecture({ videoUrl: url });
    await local.client!.conceptLecture.create({ data: row });
    expect((await receive(fakeEntry())).ok).toBe(true);
    expect(
      await applyLectureAction(row.id, { action: "publish" }, now),
    ).toMatchObject({ ok: true, data: { status: "published" } });
  });
  it.each([
    ["게시", "publish", true, incoming],
    ["주소 변경", "video", true, incoming],
    ["첫 목록 수신 중 게시", "publish", false, incoming],
    ["같은 영상의 새 판 게시", "publish", true, fakeEntry()],
    ["게시 내리기", "archive", true, incoming],
  ] as const)(
    "%s 요청이 강의 행을 기다리는 동안 먼저 바뀐 제작 목록을 반영한다",
    async (_label, action, existing, next) => {
      const client = local.client!;
      await makeListTable();
      const publish = action === "publish",
        archive = action === "archive";
      const row = archive
        ? fakeLecture({ videoUrl: url, status: "published", publishedAt: now })
        : publish
          ? fakeLecture({ videoUrl: url })
          : fakeLecture({
              sourceJobId: null,
              videoUrl: "https://www.youtube.com/watch?v=MOCKVIDEO02",
              reviewedAt: now,
            });
      await client.conceptLecture.create({ data: row });
      if (existing)
        expect(
          (
            await receive(
              action === "video"
                ? fakeEntry("another", { upload: null })
                : fakeEntry(),
              1000,
            )
          ).ok,
        ).toBe(true);
      let writer: ReturnType<typeof applyLectureAction> | undefined;
      local.beforeReceive = async (tx) => {
        await tx.$queryRaw`SELECT id FROM concept_lecture WHERE id=${row.id}::uuid FOR UPDATE`;
        writer = applyLectureAction(
          row.id,
          action === "video" ? { action, videoUrl: url } : { action },
          now,
        );
        // 대기 시간을 추측하지 않고 두 번째 연결이 실제로 위 행을 기다리는지 확인한다.
        await vi.waitFor(
          async () => {
            const [blocked] = await tx.$queryRaw<
              Array<{ waiting: boolean }>
            >`SELECT EXISTS (
          SELECT 1 FROM pg_locks WHERE relation='concept_lecture'::regclass AND pid<>pg_backend_pid()
            AND pg_backend_pid()=ANY(pg_blocking_pids(pid))
        ) AS waiting`;
            expect(blocked?.waiting).toBe(true);
          },
          { interval: 10, timeout: 3000 },
        );
      };
      const received = await receive(next);
      expect(received.ok).toBe(true);
      const result = await writer;
      if (archive) {
        expect(result).toMatchObject({
          ok: true,
          data: { status: "archived", videoUrl: null, productionHeld: true },
        });
        expect(
          await client.conceptLecture.findUnique({ where: { id: row.id } }),
        ).toMatchObject({ status: "archived", videoUrl: row.videoUrl });
      } else {
        expect(result).toMatchObject({
          ok: false,
          status: 409,
          code: "CONFLICT",
          message: expect.stringContaining("다시 확인"),
        });
        expect(
          await client.conceptLecture.findUnique({ where: { id: row.id } }),
        ).toMatchObject(row);
      }
      expect(
        await client.conceptProductionList.findUnique({ where: { id: 1 } }),
      ).toMatchObject({ document: { entries: [next] } });
    },
  );
});
