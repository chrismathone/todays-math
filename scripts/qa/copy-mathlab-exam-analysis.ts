/**
 * mathlab «기출분석» 자료를 오늘의수학 공유 DB · 버킷으로 한 번 복사한다
 * (docs/planning/mathlab-merge-review-20261204.md §3 · §6 ① · §7 ⑦ — 메뉴를 열기 직전에).
 *
 *   # 0) 사람 짝 표 빈 틀 — 원장님이 todaysMathId 를 고르신다(이름은 이 파일에만). 있으면 덮어쓰지 않는다.
 *   npx tsx --env-file=<main>/.env scripts/qa/copy-mathlab-exam-analysis.ts --write-map-template
 *   # 1) 드라이런(기본) — 원본 읽기 전용 · 파일 내려받아 크기 · SHA-256 · 대상에 다 써 보고 대조한 뒤 ROLLBACK · 올리지 않는다
 *   npx tsx --env-file=<main>/.env scripts/qa/copy-mathlab-exam-analysis.ts
 *   # 2) 적용 — 짝 표가 다 차야 돈다. 버킷(없으면) → 파일 → DB 한 트랜잭션 → 원장 → 대조
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<main>/.env scripts/qa/copy-mathlab-exam-analysis.ts --apply
 *   # 3) 대조만 — 읽기만
 *   npx tsx --env-file=<main>/.env scripts/qa/copy-mathlab-exam-analysis.ts --verify
 *
 *   --map <파일>          사람 짝 표(기본 ~/.todays-math-private/mathlab-user-map.json — 저장소 밖)
 *   --source-env <파일>   mathlab .env(기본 /Volumes/새 볼륨/mathlab/.env) — DIRECT_URL · SUPABASE_URL · SUPABASE_SERVICE_ROLE_KEY
 *   --include-english     영어 시험지도(기본은 뺀다 — 오늘의수학 기출분석은 수학만)
 *   --include-orphan-refs 원본에서도 시험지가 없는 참조 문항도
 *
 * 대상은 --env-file 의 DIRECT_URL(없으면 DATABASE_URL) · SUPABASE_URL · SUPABASE_SECRET_KEY.
 * 🔴 원본(mathlab DB · 버킷)은 읽기만 한다. 키 · 비밀번호 · 이름은 출력하지 않는다 — 호스트는 앞부분만.
 * 흐름과 가드는 `src/lib/exam-analysis/copy/run.ts`.
 */
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";

import { PrismaClient } from "@prisma/client";

import { MissingLinkError } from "@/lib/exam-analysis/copy/link";
import {
  sourcePublicBase,
  SOURCE_BUCKET,
  type StoredObject,
} from "@/lib/exam-analysis/copy/files";
import {
  CopyStop,
  runCopy,
  type CopyMode,
  type ObjectStore,
  type TargetStore,
} from "@/lib/exam-analysis/copy/run";
import type { CopyDb } from "@/lib/exam-analysis/copy/sql";

const argv = process.argv.slice(2);
const flag = (name: string) => argv.includes(name);
const value = (name: string, fallback: string) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1]! : fallback;
};
const known = new Set([
  "--apply",
  "--verify",
  "--write-map-template",
  "--include-english",
  "--include-orphan-refs",
  "--map",
  "--source-env",
]);
for (const [i, a] of argv.entries())
  if (a.startsWith("--") && !known.has(a)) {
    console.error(`모르는 인자 ${a}`);
    process.exit(1);
  } else if (
    !a.startsWith("--") &&
    !["--map", "--source-env"].includes(argv[i - 1] ?? "")
  ) {
    console.error(`모르는 인자 ${a}`);
    process.exit(1);
  }

const modes = (["--apply", "--verify", "--write-map-template"] as const).filter(
  flag,
);
if (modes.length > 1) {
  console.error("--apply · --verify · --write-map-template 은 하나만.");
  process.exit(1);
}
const mode: CopyMode =
  modes[0] === "--apply"
    ? "apply"
    : modes[0] === "--verify"
      ? "verify"
      : modes[0] === "--write-map-template"
        ? "template"
        : "dry-run";
if (mode === "apply" && process.env.ALLOW_SHARED_IMPORT !== "1") {
  console.error(
    "공유 DB · 저장소 쓰기가 막혀 있다. ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 필요하다.",
  );
  process.exit(1);
}
const mapPath = value(
  "--map",
  path.join(homedir(), ".todays-math-private", "mathlab-user-map.json"),
);
const sourceEnvPath = value("--source-env", "/Volumes/새 볼륨/mathlab/.env");
const repoRoot = path.resolve(__dirname, "../..");
if (path.resolve(mapPath).startsWith(repoRoot + path.sep)) {
  console.error(
    "짝 표는 저장소 밖에 둔다(이름이 들어 있다) — --map 을 저장소 밖으로.",
  );
  process.exit(1);
}

function parseEnvFile(text: string): Record<string, string> {
  return Object.fromEntries(
    text
      .split(/\r?\n/)
      .filter((l) => /^[A-Z_][A-Z0-9_]*=/.test(l))
      .map((l) => {
        const i = l.indexOf("=");
        return [
          l.slice(0, i),
          l
            .slice(i + 1)
            .trim()
            .replace(/^["']|["']$/g, ""),
        ];
      }),
  );
}

const SUPABASE_HOST = /^https:\/\/([a-z0-9]{20})\.supabase\.co$/;

function storageHeaders(key: string): Record<string, string> {
  if (!key || /[\s\x00-\x1f\x7f]/.test(key))
    throw new Error("저장소 키 꼴이 아니다");
  return /^sb_secret_/.test(key)
    ? { apikey: key }
    : { apikey: key, Authorization: `Bearer ${key}` };
}

const encodeKey = (key: string) =>
  key.split("/").map(encodeURIComponent).join("/");

function restStore(url: string, key: string): TargetStore {
  const base = `${url}/storage/v1`;
  const auth = storageHeaders(key);
  const call = async (suffix: string, init: RequestInit = {}) =>
    fetch(`${base}/${suffix}`, {
      ...init,
      redirect: "error",
      signal: AbortSignal.timeout(120_000),
      headers: { ...Object.fromEntries(new Headers(init.headers)), ...auth },
    });
  const fail = async (what: string, response: Response): Promise<never> => {
    const body = await response.text().catch(() => "");
    throw new Error(`${what} ${response.status} ${body.slice(0, 120)}`);
  };
  async function listAll(
    bucket: string,
    prefix: string,
  ): Promise<StoredObject[]> {
    const out: StoredObject[] = [];
    const folder = prefix.replace(/\/$/, "");
    for (let offset = 0; ; offset += 1000) {
      const response = await call(`object/list/${bucket}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          prefix: folder,
          limit: 1000,
          offset,
          sortBy: { column: "name", order: "asc" },
        }),
      });
      if (!response.ok) await fail(`목록 ${bucket}`, response);
      const items = (await response.json()) as {
        id: string | null;
        name: string;
        metadata?: { size?: number; mimetype?: string };
      }[];
      for (const item of items) {
        const full = folder ? `${folder}/${item.name}` : item.name;
        if (item.id === null) out.push(...(await listAll(bucket, full)));
        else
          out.push({
            key: full,
            size: item.metadata?.size ?? -1,
            mime: item.metadata?.mimetype ?? "application/octet-stream",
          });
      }
      if (items.length < 1000) break;
    }
    return out;
  }
  return {
    list: (bucket, prefix) => listAll(bucket, prefix),
    async *read(bucket, objectKey) {
      const response = await call(
        `object/authenticated/${bucket}/${encodeKey(objectKey)}`,
      );
      if (!response.ok) await fail(`내려받기 ${bucket}`, response);
      if (!response.body) throw new Error(`내려받기 ${bucket} 본문 없음`);
      // 조각으로 흘려 넘긴다 — 파일을 통째로 메모리에 올리지 않는다
      for await (const chunk of Readable.fromWeb(
        response.body as WebReadableStream<Uint8Array>,
      ))
        yield chunk as Uint8Array;
    },
    async getBucket(bucket) {
      const response = await call(`bucket/${bucket}`);
      if (response.ok) {
        const bucketInfo = (await response.json()) as {
          public: boolean;
          file_size_limit?: number | string | null;
          allowed_mime_types?: string[] | null;
        };
        const limit =
          bucketInfo.file_size_limit == null
            ? null
            : Number(bucketInfo.file_size_limit);
        if (limit !== null && !Number.isFinite(limit))
          throw new Error(`버킷 ${bucket} 크기 한도를 못 읽었다`);
        return {
          public: bucketInfo.public === true,
          fileSizeLimit: limit,
          allowedMimeTypes: bucketInfo.allowed_mime_types ?? null,
        };
      }
      const body = (await response.json().catch(() => ({}))) as {
        statusCode?: string;
        error?: string;
      };
      if (
        response.status === 404 ||
        String(body.statusCode) === "404" ||
        /not.?found/i.test(String(body.error))
      )
        return null;
      throw new Error(`버킷 조회 ${bucket} ${response.status}`);
    },
    async createBucket(bucket, isPublic) {
      const response = await call("bucket", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: bucket, name: bucket, public: isPublic }),
      });
      if (!response.ok) await fail(`버킷 만들기 ${bucket}`, response);
    },
    async upload(bucket, objectKey, bytes, mime) {
      const response = await call(`object/${bucket}/${encodeKey(objectKey)}`, {
        method: "POST",
        headers: { "content-type": mime, "x-upsert": "false" },
        // fetch 는 ArrayBuffer 위의 배열만 받는다 — 임시 폴더에서 읽은 배열은 이미 그렇다(아니면 한 번 베낀다)
        body:
          bytes.buffer instanceof ArrayBuffer
            ? (bytes as Uint8Array<ArrayBuffer>)
            : new Uint8Array(bytes),
      });
      if (response.ok) return "created";
      const body = (await response.json().catch(() => ({}))) as {
        statusCode?: string;
        error?: string;
      };
      if (
        response.status === 409 ||
        String(body.statusCode) === "409" ||
        /duplicate|already exists/i.test(String(body.error))
      )
        return "exists";
      throw new Error(
        `올리기 ${bucket} ${response.status} ${String(body.error ?? "")}`,
      );
    },
  };
}

function prismaDb(client: PrismaClient): CopyDb {
  return {
    transaction: (run) =>
      client.$transaction(
        (tx) =>
          run({
            query: (sql, values = []) => tx.$queryRawUnsafe(sql, ...values),
            execute: (sql, values = []) => tx.$executeRawUnsafe(sql, ...values),
          }),
        { timeout: 600_000, maxWait: 30_000 },
      ),
  };
}

const dbHost = (url: string) => {
  const u = new URL(url);
  return `${u.hostname.slice(0, 18)}… (${decodeURIComponent(u.username).slice(0, 14)}…)`;
};

async function main() {
  const sourceEnv = parseEnvFile(await readFile(sourceEnvPath, "utf8"));
  const sourceDbUrl = sourceEnv.DIRECT_URL || sourceEnv.DATABASE_URL;
  const targetDbUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
  const sourceUrl = (sourceEnv.SUPABASE_URL ?? "").replace(/\/$/, "");
  const targetUrl = (process.env.SUPABASE_URL ?? "").replace(/\/$/, "");
  const sourceKey =
    sourceEnv.SUPABASE_SERVICE_ROLE_KEY ?? sourceEnv.SUPABASE_SECRET_KEY ?? "";
  const targetKey =
    process.env.SUPABASE_SECRET_KEY ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    "";
  if (!sourceDbUrl || !SUPABASE_HOST.test(sourceUrl) || !sourceKey)
    throw new CopyStop(
      `원본 .env(${sourceEnvPath})에 DIRECT_URL · SUPABASE_URL · SUPABASE_SERVICE_ROLE_KEY 가 없다(값은 출력하지 않는다)`,
    );
  if (!targetDbUrl || !SUPABASE_HOST.test(targetUrl) || !targetKey)
    throw new CopyStop(
      "대상(--env-file)에 DIRECT_URL/DATABASE_URL · SUPABASE_URL · SUPABASE_SECRET_KEY 가 없다",
    );
  const sourceRef = SUPABASE_HOST.exec(sourceUrl)![1]!;
  const targetRef = SUPABASE_HOST.exec(targetUrl)![1]!;
  if (
    sourceRef === targetRef ||
    new URL(sourceDbUrl).username === new URL(targetDbUrl).username
  )
    throw new CopyStop("원본과 대상이 같은 프로젝트다 — 멈춘다");
  console.log(
    `모드: ${mode}${flag("--include-english") ? " · 영어 넣음" : ""}${flag("--include-orphan-refs") ? " · 끊긴 참조 넣음" : ""}`,
  );
  console.log(
    `원본: DB ${dbHost(sourceDbUrl)} · 저장소 ${sourceRef.slice(0, 6)}… 버킷 ${SOURCE_BUCKET} (읽기만)`,
  );
  console.log(
    `대상: DB ${dbHost(targetDbUrl)} · 저장소 ${targetRef.slice(0, 6)}…`,
  );
  console.log(`짝 표: ${mapPath}`);

  const source = new PrismaClient({ datasourceUrl: sourceDbUrl });
  const target = new PrismaClient({ datasourceUrl: targetDbUrl });
  const scratchDir = await mkdtemp(path.join(tmpdir(), "mathlab-copy-"));
  const scratchFile = (key: string) =>
    path.join(scratchDir, createHash("sha256").update(key).digest("hex"));
  try {
    const report = await runCopy(
      {
        source: prismaDb(source),
        target: prismaDb(target),
        sourceStorage: restStore(sourceUrl, sourceKey) satisfies ObjectStore,
        sourceBucket: SOURCE_BUCKET,
        targetStorage: restStore(targetUrl, targetKey),
        sourcePublicBase: sourcePublicBase(sourceUrl),
        scratch: {
          put: (key, chunks) =>
            pipeline(
              Readable.from(chunks),
              createWriteStream(scratchFile(key), { mode: 0o600 }),
            ),
          get: async (key) => new Uint8Array(await readFile(scratchFile(key))),
          clear: () => rm(scratchDir, { recursive: true, force: true }),
        },
        readMap: async () => {
          try {
            return await readFile(mapPath, "utf8");
          } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
            throw error;
          }
        },
        writeMapTemplate: async (text) => {
          await mkdir(path.dirname(mapPath), { recursive: true, mode: 0o700 });
          try {
            await writeFile(mapPath, text, { flag: "wx", mode: 0o600 });
            return "written";
          } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "EEXIST")
              return "exists";
            throw error;
          }
        },
        writeLedger: async (record) => {
          const dir = path.join(path.dirname(mapPath), "mathlab-copy-runs");
          await mkdir(dir, { recursive: true, mode: 0o700 });
          const file = path.join(
            dir,
            `apply-${record.startedAt.replace(/[:.]/g, "-")}.json`,
          );
          await writeFile(file, `${JSON.stringify(record, null, 2)}\n`, {
            flag: "wx",
            mode: 0o600,
          });
          return file;
        },
        log: (line) => console.log(line),
        now: () => new Date(),
      },
      {
        mode,
        includeEnglish: flag("--include-english"),
        includeOrphanRefs: flag("--include-orphan-refs"),
      },
    );
    if (report.outcome === "verify-failed") process.exitCode = 1;
  } finally {
    await rm(scratchDir, { recursive: true, force: true });
    await Promise.all([source.$disconnect(), target.$disconnect()]);
  }
}

main().catch((error: unknown) => {
  if (error instanceof CopyStop || error instanceof MissingLinkError)
    console.error(`\n멈춤: ${error.message}`);
  else console.error(error);
  process.exitCode = 1;
});
