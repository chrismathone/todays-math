/**
 * 복사 흐름 전체 — 원본은 mathlab 고정본 PGlite, 대상은 오늘의수학 마이그레이션 사슬 PGlite(Prisma 파라미터 형),
 * 저장소는 메모리. 운영 DB · 외부 저장소에 닿지 않는다.
 */
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { manifestDigest } from "@/lib/exam-analysis/copy/files";
import { MissingLinkError } from "@/lib/exam-analysis/copy/link";
import { parseMapFile } from "@/lib/exam-analysis/copy/personMap";
import {
  CopyStop,
  readSource,
  runCopy,
  type CopyDeps,
  type CopyOptions,
  type LedgerRecord,
  type TargetStore,
} from "@/lib/exam-analysis/copy/run";
import type { CopyDb, CopySql } from "@/lib/exam-analysis/copy/sql";
import { COPY_TABLES } from "@/lib/exam-analysis/copy/tables";
import {
  bindCopySql,
  openCopySourceDb,
  openCopyTargetDb,
} from "../helpers/examAnalysisCopyDb";

const cid = (label: string) => `c${label.padStart(24, "0")}`;
const HOME = cid("home");
const DEMO = cid("demo");
const OWNER = cid("owner");
const TEACHER = cid("teacher");
const ADMIN = cid("admin");
const DEMO_T = cid("demoteacher");
const P1 = cid("p1");
const P2 = cid("p2");
const PD = cid("pd");
const PE = cid("pe");
const BASE =
  "https://srcproject00000000000.supabase.co/storage/v1/object/public/uploads/";

const BRANCH = "becaa316-e636-42e9-9d09-08b133e0b094";
const DEMO_BRANCH = "00000000-0000-4000-8000-000000000101";
const U_OWNER = "11111111-1111-4111-8111-111111111111";
const U_TEACHER = "22222222-2222-4222-8222-222222222222";
const U_ADMIN = "33333333-3333-4333-8333-333333333333";
const U_OTHER = "44444444-4444-4444-8444-444444444444";
const NAMES = [
  "원장일",
  "강사이",
  "관리삼",
  "데모사",
  "침산원장",
  "침산강사",
  "관리자님",
  "다른강사",
];

let source: Awaited<ReturnType<typeof openCopySourceDb>>;
let target: Awaited<ReturnType<typeof openCopyTargetDb>>;

async function seedSource() {
  await source.pg.exec(`
    INSERT INTO "Tenant" (id, slug, name, "updatedAt") VALUES
      ('${HOME}', 'csganga', '인재원 본원', now()), ('${DEMO}', 'demo', '데모 체험', now());
    INSERT INTO "User" (id, username, "passwordHash", name, role, "tenantId", "updatedAt") VALUES
      ('${OWNER}', 'o', 'h', '원장일', 'OWNER', '${HOME}', now()),
      ('${TEACHER}', 't', 'h', '강사이', 'TEACHER', '${HOME}', now()),
      ('${ADMIN}', 'a', 'h', '관리삼', 'SUPER_ADMIN', NULL, now()),
      ('${DEMO_T}', 'd', 'h', '데모사', 'TEACHER', '${DEMO}', now());
    INSERT INTO "School" (id, name, "schoolType", city, district, latitude) VALUES
      ('${cid("s1")}', '가람고', 'high', '대구', '북구', 35.8913456789012), ('${cid("s2")}', '나래중', 'middle', '대구', '서구', NULL);
    INSERT INTO "ExamPaper" (id, "tenantId", "teacherId", title, subject, grade, "examScope", "schoolId", "fileUrls", "fileType", status, "createdAt", "updatedAt") VALUES
      ('${P1}', '${HOME}', '${OWNER}', '시험 1', 'MATH', '고1', '{"examYear": 2026, "topics": []}', '${cid("s1")}', '${BASE}exam-analysis/1-a.pdf', 'pdf', 'COMPLETED', '2026-06-02 01:02:03.456', '2026-06-02 01:02:03.4'),
      ('${P2}', '${HOME}', '${TEACHER}', '시험 2', 'MATH', '중2', NULL, NULL, '${BASE}exam-analysis/2-b.pdf', 'pdf', 'COMPLETED', now(), now()),
      ('${PD}', '${DEMO}', '${DEMO_T}', '데모', 'MATH', '중1', NULL, NULL, '${BASE}exam-analysis/9-demo.pdf', 'pdf', 'COMPLETED', now(), now()),
      ('${PE}', '', '${ADMIN}', 'English', 'ENGLISH', '고2', NULL, NULL, '${BASE}exam-analysis/5-en.pdf', 'pdf', 'COMPLETED', now(), now());
    INSERT INTO "ExamAnalysis" (id, "examPaperId", questions, summary, "analyzedBy") VALUES
      ('${cid("a1")}', '${P1}', '[{"n": 1, "points": 4.50, "big": 123456789012345678901234567890}]', 'null', '${ADMIN}'),
      ('${cid("a2")}', '${P2}', '[]', NULL, '${TEACHER}'),
      ('${cid("ad")}', '${PD}', '[]', NULL, '${DEMO_T}'),
      ('${cid("ae")}', '${PE}', '[]', NULL, '${ADMIN}');
    INSERT INTO "ExamAnalysisExtension" (id, "analysisId", "agentType", result, "lastRunBy") VALUES
      ('${cid("x1")}', '${cid("a1")}', 'commentary', '{"text": "줄\\n바꿈"}', '${OWNER}'),
      ('${cid("xd")}', '${cid("ad")}', 'commentary', '{}', '${DEMO_T}');
    INSERT INTO "ArticleCopyEvent" (id, "examPaperId", "userId") VALUES
      ('${cid("e1")}', '${P1}', '${TEACHER}'), ('${cid("ed")}', '${PD}', '${DEMO_T}');
    INSERT INTO "ExamQuestionReference" (id, subject, grade, difficulty, "questionType", content, source, "examPaperId", "analysisId", "reviewStatus", confidence) VALUES
      ('${cid("r1")}', 'MATH', '고1', 'HIGH', 'ESSAY', '문제', 'ExamPaper:${P1}', '${P1}', '${cid("a1")}', 'approved', 0.1),
      ('${cid("rd")}', 'MATH', '중1', 'HIGH', 'ESSAY', '문제', 'ExamPaper:${PD}', '${PD}', '${cid("ad")}', 'pending', NULL),
      ('${cid("ro")}', 'MATH', '중3', 'HIGH', 'ESSAY', '문제', 'ExamPaper:${cid("gone")}', '${cid("gone")}', '${cid("gonea")}', 'approved', NULL);
    INSERT INTO "MetadataCorrectionLog" (id, "examPaperId", "tenantId", "questionNumber", field, "userId") VALUES
      ('${cid("m1")}', '${P1}', '${HOME}', '3', 'difficulty', '${OWNER}');
    INSERT INTO "MetadataCalibration" (id, subject, field, kind, "globalBias", "updatedAt") VALUES
      ('${cid("k1")}', 'MATH', 'difficulty', 'numeric', -0.1234567890123, now());
  `);
}

async function seedTarget() {
  await target.pg.exec(`
    INSERT INTO branch (id, name) VALUES ('${BRANCH}', '인재원 침산'), ('${DEMO_BRANCH}', '데모 지점') ON CONFLICT (id) DO NOTHING;
    INSERT INTO "user" (id, email, name, updated_at, branch_id, branch_role, is_super_admin) VALUES
      ('${U_OWNER}', 'o@x', '침산원장', now(), '${BRANCH}', 'owner', false),
      ('${U_TEACHER}', 't@x', '침산강사', now(), '${BRANCH}', 'teacher', false),
      ('${U_ADMIN}', 'a@x', '관리자님', now(), NULL, NULL, true),
      ('${U_OTHER}', 'd@x', '다른강사', now(), '${DEMO_BRANCH}', 'teacher', false);
  `);
}

const bytes = (text: string) => new TextEncoder().encode(text);

interface MemoryBucket {
  public: boolean;
  fileSizeLimit?: number | null;
  allowedMimeTypes?: string[] | null;
  objects: Map<string, { bytes: Uint8Array; mime: string }>;
}

/** Supabase 처럼 — 버킷의 크기 · 형식 한도를 올릴 때 지킨다 */
class MemoryStore implements TargetStore {
  buckets = new Map<string, MemoryBucket>();
  failDownload = new Map<string, number>();
  async getBucket(bucket: string) {
    const b = this.buckets.get(bucket);
    return b
      ? {
          public: b.public,
          fileSizeLimit: b.fileSizeLimit ?? null,
          allowedMimeTypes: b.allowedMimeTypes ?? null,
        }
      : null;
  }
  async createBucket(bucket: string, isPublic: boolean) {
    if (this.buckets.has(bucket)) throw new Error("exists");
    this.buckets.set(bucket, { public: isPublic, objects: new Map() });
  }
  async list(bucket: string, prefix: string) {
    const b = this.buckets.get(bucket);
    if (!b) throw new Error("no bucket");
    return [...b.objects]
      .filter(([key]) => key.startsWith(prefix))
      .map(([key, o]) => ({ key, size: o.bytes.byteLength, mime: o.mime }));
  }
  /** 가장 큰 조각 — 흘려 읽기가 파일을 통째로 넘기지 않는지 */
  largestChunk = 0;
  /** 2바이트 조각으로 흘려 준다 — 받는 쪽이 조각마다 해시 · 크기를 쌓아야 맞는 값이 나온다 */
  async *read(bucket: string, key: string): AsyncGenerator<Uint8Array> {
    const left = this.failDownload.get(key) ?? 0;
    if (left > 0) {
      this.failDownload.set(key, left - 1);
      throw new Error("일시 오류");
    }
    const o = this.buckets.get(bucket)?.objects.get(key);
    if (!o) throw new Error(`404 ${key}`);
    for (let i = 0; i < o.bytes.byteLength; i += 2) {
      const chunk = o.bytes.slice(i, i + 2);
      this.largestChunk = Math.max(this.largestChunk, chunk.byteLength);
      yield chunk;
    }
  }
  async upload(bucket: string, key: string, data: Uint8Array, mime: string) {
    const b = this.buckets.get(bucket)!;
    if (b.objects.has(key)) return "exists" as const;
    if (b.fileSizeLimit && data.byteLength > b.fileSizeLimit)
      throw new Error(`413 ${key}`);
    if (b.allowedMimeTypes?.length && !b.allowedMimeTypes.includes(mime))
      throw new Error(`415 ${key} ${mime}`);
    b.objects.set(key, { bytes: data, mime });
    return "created" as const;
  }
}

function sourceStore() {
  const store = new MemoryStore();
  store.buckets.set("uploads", { public: true, objects: new Map() });
  const put = (key: string, text: string, mime: string) =>
    store.buckets
      .get("uploads")!
      .objects.set(key, { bytes: bytes(text), mime });
  put("exam-analysis/1-a.pdf", "PDF-1", "application/pdf");
  put("exam-analysis/2-b.pdf", "PDF-22", "application/pdf");
  put("exam-analysis/9-demo.pdf", "PDF-demo", "application/pdf");
  put("exam-analysis/5-en.pdf", "PDF-en", "application/pdf");
  put("exam-analysis/7-nobody.pdf", "PDF-x", "application/pdf");
  put(`naver-sections/${P1}/std_s1.png`, "PNG-1", "image/png");
  put(`naver-sections/${PD}/std_s1.png`, "PNG-d", "image/png");
  put("question-images/q.png", "PNG-q", "image/png");
  return store;
}

interface Harness {
  deps: CopyDeps;
  logs: string[];
  ledgers: LedgerRecord[];
  map: { text: string | null };
  sourceStorage: MemoryStore;
  targetStorage: MemoryStore;
  scratch: Map<string, Uint8Array>;
  scratchPuts: string[];
}

function harness(overrides: Partial<CopyDeps> = {}): Harness {
  const logs: string[] = [];
  const ledgers: LedgerRecord[] = [];
  const map = { text: null as string | null };
  const scratch = new Map<string, Uint8Array>();
  const scratchPuts: string[] = [];
  const sourceStorage = sourceStore();
  const targetStorage = new MemoryStore();
  const deps: CopyDeps = {
    source: source.db,
    target: target.db,
    sourceStorage,
    sourceBucket: "uploads",
    targetStorage,
    sourcePublicBase: BASE,
    scratch: {
      put: async (k, chunks) => {
        scratchPuts.push(k);
        const parts: Uint8Array[] = [];
        for await (const chunk of chunks) parts.push(chunk);
        scratch.set(k, new Uint8Array(Buffer.concat(parts)));
      },
      get: async (k) => scratch.get(k)!,
      clear: async () => scratch.clear(),
    },
    readMap: async () => map.text,
    writeMapTemplate: async (text) => {
      if (map.text !== null) return "exists";
      map.text = text;
      return "written";
    },
    writeLedger: async (record) => {
      ledgers.push(record);
      return `ledger-${ledgers.length}.json`;
    },
    log: (line) => logs.push(line),
    now: () => new Date("2026-12-07T10:00:00.000Z"),
    retryDelayMs: 0,
    ...overrides,
  };
  return {
    deps,
    logs,
    ledgers,
    map,
    sourceStorage,
    targetStorage,
    scratch,
    scratchPuts,
  };
}

const DEFAULT: CopyOptions = {
  mode: "dry-run",
  includeEnglish: false,
  includeOrphanRefs: false,
};

async function fillMap(h: Harness) {
  await runCopy(h.deps, { ...DEFAULT, mode: "template" });
  const file = parseMapFile(h.map.text!);
  const pick: Record<string, string> = {
    [OWNER]: U_OWNER,
    [TEACHER]: U_TEACHER,
    [ADMIN]: U_ADMIN,
  };
  h.map.text = JSON.stringify({
    ...file,
    people: file.people.map((p) => ({
      ...p,
      todaysMathId: pick[p.mathlabId] ?? null,
    })),
  });
}

async function targetCounts() {
  const out: Record<string, number> = {};
  for (const t of COPY_TABLES)
    out[t.target] = (
      await target.pg.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM ${t.target}`,
      )
    ).rows[0]!.n;
  return out;
}
const total = (counts: Record<string, number>) =>
  Object.values(counts).reduce((a, b) => a + b, 0);

async function sourceDump() {
  const out: Record<string, unknown[]> = {};
  for (const t of [...COPY_TABLES.map((x) => x.source), "Tenant", "User"])
    out[t] = (
      await source.pg.query(
        `SELECT to_jsonb(t)::text AS j FROM "${t}" t ORDER BY id`,
      )
    ).rows;
  return out;
}

// 시험마다 마이그레이션 사슬 전부를 새로 세우고 runCopy 를 여러 번 돈다 — 다른 시험 파일 · 다른 세션과 함께 돌면
// 기본 20초를 넘길 때가 있다(혼자 돌면 시험 하나 2~3초)
vi.setConfig({ testTimeout: 180_000 });
beforeEach(async () => {
  [source, target] = await Promise.all([
    openCopySourceDb(),
    openCopyTargetDb(),
  ]);
  await Promise.all([seedSource(), seedTarget()]);
}, 60_000);
afterEach(async () => {
  await Promise.all([source.pg.close(), target.pg.close()]);
}, 60_000);

describe("빈 틀", () => {
  it("사람 짝 표 빈 틀은 이름을 파일에만 넣고, 있는 파일은 덮어쓰지 않는다", async () => {
    const h = harness();
    const report = await runCopy(h.deps, { ...DEFAULT, mode: "template" });
    expect(report.outcome).toBe("template-written");
    const file = parseMapFile(h.map.text!);
    expect(
      file.people.map((p) => [
        p.mathlabId,
        p.mathlabRole,
        p.papers,
        p.neededByDefault,
      ]),
    ).toEqual([
      [OWNER, "OWNER", 1, true],
      [TEACHER, "TEACHER", 1, true],
      [ADMIN, "SUPER_ADMIN", 1, true],
    ]);
    expect(file.candidates.map((c) => c.id)).toEqual([
      U_OWNER,
      U_TEACHER,
      U_ADMIN,
    ]);
    expect(h.map.text).toContain("침산원장");
    h.map.text = h.map.text!.replace(
      `"todaysMathId": null`,
      `"todaysMathId": "${U_OWNER}"`,
    );
    const kept = h.map.text;
    expect(
      (await runCopy(h.deps, { ...DEFAULT, mode: "template" })).outcome,
    ).toBe("template-exists");
    expect(h.map.text).toBe(kept);
    for (const name of NAMES) expect(h.logs.join("\n")).not.toContain(name);
  });
});

describe("드라이런", () => {
  it("🔴 대상에 다 써 보고 같은 트랜잭션에서 대조한 뒤 ROLLBACK — 행 · 파일 · 버킷 · 원장 모두 0", async () => {
    const h = harness();
    const report = await runCopy(h.deps, DEFAULT);
    expect(report.outcome).toBe("rolled-back");
    expect(report.verify?.problems).toEqual([]);
    expect(total(await targetCounts())).toBe(0);
    expect(h.targetStorage.buckets.size).toBe(0);
    expect(h.ledgers).toEqual([]);
    expect(h.scratch.size).toBe(0);
    // 드라이런은 파일을 조각으로 흘려 읽어 크기 · 해시만 — 임시 폴더에도 쓰지 않는다
    expect(h.scratchPuts).toEqual([]);
    expect(h.sourceStorage.largestChunk).toBe(2);
    const byTable = Object.fromEntries(
      report.tables.map((t) => [t.source, [t.total, t.selected, t.insert]]),
    );
    expect(byTable).toMatchObject({
      ExamPaper: [4, 2, 2],
      ExamAnalysis: [4, 2, 2],
      ExamAnalysisExtension: [2, 1, 1],
      ArticleCopyEvent: [2, 1, 1],
      ExamQuestionReference: [3, 1, 1],
      MetadataCorrectionLog: [1, 1, 1],
      MetadataCalibration: [1, 1, 1],
      School: [2, 2, 2],
    });
    expect(
      report.tables.find((t) => t.source === "ExamPaper")!.skipped,
    ).toEqual({ "지점:demo": 1, 영어: 1 });
    expect(report.people).toMatchObject({
      required: 3,
      mapped: 0,
      placeholder: 3,
    });
    expect(report.english).toEqual({ total: 1, inScope: 1, included: false });
    expect(report.orphanRefs).toEqual({
      count: 1,
      byStatus: { approved: 1 },
      included: false,
    });
    const sha = (text: string) =>
      createHash("sha256").update(text).digest("hex");
    expect(report.files.buckets).toEqual([
      {
        bucket: "exam-analysis-private",
        public: false,
        count: 2,
        bytes: 11,
        bucketAction: "create",
        upload: 2,
        already: 0,
        rules: null,
        misfit: 0,
        digest: manifestDigest([
          { key: "exam-analysis/1-a.pdf", size: 5, sha256: sha("PDF-1") },
          { key: "exam-analysis/2-b.pdf", size: 6, sha256: sha("PDF-22") },
        ]),
      },
      {
        bucket: "exam-analysis-public",
        public: true,
        count: 1,
        bytes: 5,
        bucketAction: "create",
        upload: 1,
        already: 0,
        rules: null,
        misfit: 0,
        digest: manifestDigest([
          {
            key: `naver-sections/${P1}/std_s1.png`,
            size: 5,
            sha256: sha("PNG-1"),
          },
        ]),
      },
    ]);
    expect(report.files.skipped).toEqual({
      "exam-analysis/ 뺀 시험지": { count: 2, bytes: 14 },
      "exam-analysis/ 가리키는 행 없음": { count: 1, bytes: 5 },
      "naver-sections/ 뺀 시험지": { count: 1, bytes: 5 },
      "question-images/ 옮기지 않음": { count: 1, bytes: 5 },
    });
    expect(report.files.questionImagesMentions).toEqual({});
    expect(report.files.hashed).toBe(3);
    expect(report.files.misfits).toEqual([]);
    expect(report.files.mimeByExtension).toEqual([]);
    for (const name of NAMES) expect(h.logs.join("\n")).not.toContain(name);
  });

  it("되돌리기가 빠지면(쓰기가 남으면) 드라이런이 멈춘다 — 가드가 살아 있다", async () => {
    const h = harness();
    // ROLLBACK 을 삼키는 대상: run 이 던져도 트랜잭션 안의 쓰기를 COMMIT 한 뒤 그 오류를 넘긴다
    const leaky: CopyDb = {
      async transaction(run) {
        let failure: unknown = null;
        let result: unknown;
        await target.pg.transaction(async (tx) => {
          try {
            result = await run(bindCopySql(tx));
          } catch (error) {
            failure = error;
          }
        });
        if (failure) throw failure;
        return result as never;
      },
    };
    await expect(
      runCopy({ ...h.deps, target: leaky }, DEFAULT),
    ).rejects.toThrow(/ROLLBACK 이 안 됐다/);
  });

  it("영어는 --include-english 로만 — 지점 없는 영어 시험지는 인재원 침산으로 간다", async () => {
    const h = harness();
    await fillMap(h);
    const report = await runCopy(h.deps, { ...DEFAULT, includeEnglish: true });
    expect(report.tables.find((t) => t.source === "ExamPaper")!.selected).toBe(
      3,
    );
    expect(report.files.buckets[0]!.count).toBe(3);
  });
});

describe("적용", () => {
  it("🔴 짝 표가 비어 있으면 --apply 는 아무것도 쓰지 않고 멈춘다", async () => {
    const h = harness();
    await expect(
      runCopy(h.deps, { ...DEFAULT, mode: "apply" }),
    ).rejects.toBeInstanceOf(MissingLinkError);
    expect(total(await targetCounts())).toBe(0);
    expect(h.targetStorage.buckets.size).toBe(0);
    expect(h.ledgers).toEqual([]);
  });

  it("짝 표가 차면: 버킷 둘(비공개 · 공개) → 파일 → 한 트랜잭션 → 원장 → 대조. 원본은 한 글자도 안 바뀐다", async () => {
    const h = harness();
    await fillMap(h);
    const before = await sourceDump();
    const report = await runCopy(h.deps, { ...DEFAULT, mode: "apply" });
    expect(report.outcome).toBe("committed");
    expect(report.verify?.problems).toEqual([]);
    // 적용만 올릴 파일을 임시 폴더에 둔다 — 올릴 것 하나에 한 번
    expect(h.scratchPuts.sort()).toEqual([
      "exam-analysis/1-a.pdf",
      "exam-analysis/2-b.pdf",
      `naver-sections/${P1}/std_s1.png`,
    ]);
    expect(h.scratch.size).toBe(0);
    expect(await sourceDump()).toEqual(before);
    expect(h.sourceStorage.buckets.get("uploads")!.objects.size).toBe(8);

    expect(h.targetStorage.buckets.get("exam-analysis-private")!.public).toBe(
      false,
    );
    expect(h.targetStorage.buckets.get("exam-analysis-public")!.public).toBe(
      true,
    );
    expect(
      [
        ...h.targetStorage.buckets.get("exam-analysis-private")!.objects.keys(),
      ].sort(),
    ).toEqual(["exam-analysis/1-a.pdf", "exam-analysis/2-b.pdf"]);
    expect([
      ...h.targetStorage.buckets.get("exam-analysis-public")!.objects.keys(),
    ]).toEqual([`naver-sections/${P1}/std_s1.png`]);

    const counts = await targetCounts();
    expect(counts).toMatchObject({
      mathlab_exam_paper: 2,
      mathlab_exam_analysis: 2,
      mathlab_school: 2,
    });
    const paper = (
      await target.pg.query<Record<string, string>>(
        `SELECT branch_id::text b, teacher_id::text t, exam_scope::text s, created_at::text c FROM mathlab_exam_paper WHERE id = $1`,
        [P1],
      )
    ).rows[0]!;
    expect(paper).toEqual({
      b: BRANCH,
      t: U_OWNER,
      s: '{"topics": [], "examYear": 2026}',
      c: "2026-06-02 01:02:03.456",
    });
    const analysis = (
      await target.pg.query<{ q: string; s: string | null; isnull: boolean }>(
        `SELECT questions::text q, summary::text s, summary IS NULL AS isnull FROM mathlab_exam_analysis WHERE id = $1`,
        [cid("a1")],
      )
    ).rows[0]!;
    expect(analysis).toEqual({
      q: '[{"n": 1, "big": 123456789012345678901234567890, "points": 4.50}]',
      s: "null",
      isnull: false,
    });

    expect(h.ledgers).toHaveLength(1);
    expect(h.ledgers[0]).toMatchObject({
      committed: true,
      createdBuckets: ["exam-analysis-private", "exam-analysis-public"],
      uploaded: {
        "exam-analysis-private": [
          "exam-analysis/1-a.pdf",
          "exam-analysis/2-b.pdf",
        ],
        "exam-analysis-public": [`naver-sections/${P1}/std_s1.png`],
      },
    });
    expect(h.ledgers[0]!.inserted.mathlab_exam_paper).toEqual([P1, P2]);
    for (const name of NAMES) expect(h.logs.join("\n")).not.toContain(name);
  });

  it("다시 돌리면 «이미 복사됨» — 아무것도 안 쓰고 원장도 새로 안 쓴다. --verify 는 다 같다", async () => {
    const h = harness();
    await fillMap(h);
    const first = await runCopy(h.deps, { ...DEFAULT, mode: "apply" });
    const again = harness();
    again.map.text = h.map.text;
    again.deps = { ...again.deps, targetStorage: h.targetStorage };
    expect(
      (await runCopy(again.deps, { ...DEFAULT, mode: "apply" })).outcome,
    ).toBe("already");
    expect((await runCopy(again.deps, DEFAULT)).outcome).toBe("already");
    expect(again.ledgers).toEqual([]);
    const verify = await runCopy(again.deps, { ...DEFAULT, mode: "verify" });
    expect(verify.outcome).toBe("verified");
    expect(verify.verify!.checks.every((c) => c.ok)).toBe(true);
    expect(
      verify.files.buckets.map((b) => [b.digest, b.already, b.upload]),
    ).toEqual(first.files.buckets.map((b) => [b.digest, b.count, 0]));
  });

  it("🔴 같은 id 인데 글이 다르면 덮어쓰지 않고 멈춘다 — 대조는 그 칸을 짚는다", async () => {
    const h = harness();
    await fillMap(h);
    await runCopy(h.deps, { ...DEFAULT, mode: "apply" });
    await target.pg.exec(
      `UPDATE mathlab_exam_paper SET title = '바뀜' WHERE id = '${P2}'`,
    );
    const again = harness();
    again.map.text = h.map.text;
    again.deps = { ...again.deps, targetStorage: h.targetStorage };
    await expect(
      runCopy(again.deps, { ...DEFAULT, mode: "apply" }),
    ).rejects.toThrow(
      new RegExp(
        `덮어쓰지 않고 멈춘다[\\s\\S]*mathlab_exam_paper ${P2}\\(title\\)`,
      ),
    );
    expect(
      (
        await target.pg.query<{ title: string }>(
          `SELECT title FROM mathlab_exam_paper WHERE id = $1`,
          [P2],
        )
      ).rows[0]!.title,
    ).toBe("바뀜");
    expect(again.ledgers).toEqual([]);
    const verify = await runCopy(again.deps, { ...DEFAULT, mode: "verify" });
    expect(verify.outcome).toBe("verify-failed");
    expect(verify.verify!.problems).toEqual([
      `mathlab_exam_paper: 없음 0 · 글이 다름 1 (${P2}:title)`,
    ]);
  });

  it("🔴 같은 키의 파일이 다르면 덮어쓰지 않고 멈춘다", async () => {
    const h = harness();
    await fillMap(h);
    await runCopy(h.deps, { ...DEFAULT, mode: "apply" });
    h.targetStorage.buckets
      .get("exam-analysis-private")!
      .objects.set("exam-analysis/2-b.pdf", {
        bytes: bytes("PDF-zz"),
        mime: "application/pdf",
      });
    const again = harness();
    again.map.text = h.map.text;
    again.deps = { ...again.deps, targetStorage: h.targetStorage };
    await expect(
      runCopy(again.deps, { ...DEFAULT, mode: "verify" }),
    ).rejects.toThrow(/2-b\.pdf 가 이미 있고 내용이 다르다/);
  });

  it("🔴 대상 버킷 한도에 안 맞는 파일은 드라이런이 키 · 크기 · 형식으로 보고하고, --apply 는 아무것도 쓰기 전에 멈춘다", async () => {
    const h = harness();
    await fillMap(h);
    h.sourceStorage.buckets
      .get("uploads")!
      .objects.get("exam-analysis/1-a.pdf")!.mime = "application/octet-stream";
    h.targetStorage.buckets.set("exam-analysis-private", {
      public: false,
      fileSizeLimit: 5,
      allowedMimeTypes: ["application/pdf", "image/png"],
      objects: new Map(),
    });
    h.targetStorage.buckets.set("exam-analysis-public", {
      public: true,
      fileSizeLimit: 100,
      allowedMimeTypes: ["image/png"],
      objects: new Map(),
    });

    const dry = await runCopy(h.deps, DEFAULT);
    expect(dry.outcome).toBe("rolled-back");
    expect(dry.files.misfits).toEqual([
      {
        bucket: "exam-analysis-private",
        key: "exam-analysis/2-b.pdf",
        size: 6,
        mime: "application/pdf",
        reasons: ["크기 6 > 한도 5"],
      },
    ]);
    expect(dry.files.mimeByExtension).toEqual(["exam-analysis/1-a.pdf"]);
    expect(
      dry.files.buckets.map((b) => [
        b.bucket,
        b.bucketAction,
        b.misfit,
        b.rules,
      ]),
    ).toEqual([
      [
        "exam-analysis-private",
        "ok",
        1,
        {
          fileSizeLimit: 5,
          allowedMimeTypes: ["application/pdf", "image/png"],
        },
      ],
      [
        "exam-analysis-public",
        "ok",
        0,
        { fileSizeLimit: 100, allowedMimeTypes: ["image/png"] },
      ],
    ]);
    const log = h.logs.join("\n");
    expect(log).toContain(
      "버킷 한도에 안 맞음 exam-analysis-private/exam-analysis/2-b.pdf 6바이트 application/pdf — 크기 6 > 한도 5",
    );
    expect(log).toContain("형식을 확장자로 정한 파일 1개");
    expect(log).toContain("--apply 는 멈춘다");

    await expect(
      runCopy(h.deps, { ...DEFAULT, mode: "apply" }),
    ).rejects.toThrow(
      /버킷 한도에 안 맞는 파일 1개 — 버킷 설정은 바꾸지 않는다/,
    );
    expect(total(await targetCounts())).toBe(0);
    expect(
      h.targetStorage.buckets.get("exam-analysis-private")!.objects.size,
    ).toBe(0);
    expect(
      h.targetStorage.buckets.get("exam-analysis-private")!.fileSizeLimit,
    ).toBe(5);
    expect(h.ledgers).toEqual([]);

    // 한도를 넓히면(리드의 몫) 적용이 돈다 — 형식이 빈 파일은 확장자의 형식으로 올라간다
    h.targetStorage.buckets.get("exam-analysis-private")!.fileSizeLimit = 100;
    expect((await runCopy(h.deps, { ...DEFAULT, mode: "apply" })).outcome).toBe(
      "committed",
    );
    expect(
      h.targetStorage.buckets
        .get("exam-analysis-private")!
        .objects.get("exam-analysis/1-a.pdf")!.mime,
    ).toBe("application/pdf");
  });

  it("🔴 비공개여야 할 버킷이 공개로 있으면 드라이런부터 멈춘다", async () => {
    const h = harness();
    h.targetStorage.buckets.set("exam-analysis-private", {
      public: true,
      objects: new Map(),
    });
    await expect(runCopy(h.deps, DEFAULT)).rejects.toThrow(
      /exam-analysis-private 버킷이 공개다/,
    );
  });

  it("일시 오류는 다시 받는다 — 세 번 다 실패하면 아무것도 쓰지 않고 멈춘다", async () => {
    const h = harness();
    await fillMap(h);
    h.sourceStorage.failDownload.set("exam-analysis/1-a.pdf", 2);
    expect((await runCopy(h.deps, DEFAULT)).outcome).toBe("rolled-back");
    h.sourceStorage.failDownload.set("exam-analysis/1-a.pdf", 3);
    await expect(
      runCopy(h.deps, { ...DEFAULT, mode: "apply" }),
    ).rejects.toThrow(/1-a\.pdf — 3번 해도 안 됐다/);
    expect(total(await targetCounts())).toBe(0);
    expect(h.targetStorage.buckets.size).toBe(0);
  });

  it("🔴 글(jsonb) 안에 mathlab 사람 · 지점 id 나 고르지 않은 원본 행 id 가 있으면 써 본 뒤 멈춘다", async () => {
    const h = harness();
    await fillMap(h);
    await source.pg.exec(
      `UPDATE "ExamAnalysisExtension" SET result = '{"by": "${OWNER}"}' WHERE id = '${cid("x1")}'`,
    );
    await expect(runCopy(h.deps, DEFAULT)).rejects.toThrow(
      /대조가 어긋난다[\s\S]*mathlab 사람 · 지점 id 가 남았다 mathlab_exam_analysis_extension\.result: 1줄/,
    );
    await source.pg.exec(
      `UPDATE "ExamAnalysisExtension" SET result = '{"see": "${PD}"}' WHERE id = '${cid("x1")}'`,
    );
    await expect(runCopy(h.deps, DEFAULT)).rejects.toThrow(
      /고르지 않은 원본 행을 가리킨다 mathlab_exam_analysis_extension\.result: 1줄/,
    );
    expect(total(await targetCounts())).toBe(0);
  });

  it("끊긴 가리킴(참조 문항 source 가 다른 시험지)이 생기면 써 본 뒤 멈춘다", async () => {
    const h = harness();
    await fillMap(h);
    await source.pg.exec(
      `UPDATE "ExamQuestionReference" SET source = 'ExamPaper:${P2}' WHERE id = '${cid("r1")}'`,
    );
    await expect(runCopy(h.deps, DEFAULT)).rejects.toThrow(
      /끊긴 가리킴 mathlab_exam_question_reference\.source = ExamPaper:\{exam_paper_id\}: 1줄/,
    );
  });

  it("원본에서도 끊겨 있던 가리킴(지워진 분석을 가리키는 참조 문항)은 그대로 옮기고 따로 센다", async () => {
    const h = harness();
    await fillMap(h);
    await source.pg.exec(
      `UPDATE "ExamQuestionReference" SET "analysisId" = '${cid("deletedanalysis")}' WHERE id = '${cid("r1")}'`,
    );
    const report = await runCopy(h.deps, DEFAULT);
    expect(report.outcome).toBe("rolled-back");
    expect(report.verify!.inherited).toEqual([
      {
        rule: "mathlab_exam_question_reference.analysis_id → mathlab_exam_analysis",
        count: 1,
      },
    ]);
    expect(h.logs.join("\n")).toContain(
      "원본에서도 끊긴 가리킴(그대로 옮김) mathlab_exam_question_reference.analysis_id → mathlab_exam_analysis: 1줄",
    );
  });

  it("--verify 는 복사 뒤 바뀐 사람 칸을 «글이 다름»과 «짝 표에 없는 값» 둘로 짚는다", async () => {
    const h = harness();
    await fillMap(h);
    await runCopy(h.deps, { ...DEFAULT, mode: "apply" });
    await target.pg.exec(
      `UPDATE mathlab_exam_paper SET teacher_id = '${U_OTHER}' WHERE id = '${P1}'`,
    );
    const again = harness();
    again.map.text = h.map.text;
    again.deps = { ...again.deps, targetStorage: h.targetStorage };
    const verify = await runCopy(again.deps, { ...DEFAULT, mode: "verify" });
    expect(verify.verify!.problems).toEqual([
      `mathlab_exam_paper: 없음 0 · 글이 다름 1 (${P1}:teacher_id)`,
      "mathlab_exam_paper.teacher_id: 짝 표에 없는 값 1줄",
    ]);
  });

  it("원본 목록의 크기와 흘려 받은 크기가 다르면 멈춘다", async () => {
    const h = harness();
    const list = h.sourceStorage.list.bind(h.sourceStorage);
    h.sourceStorage.list = async (bucket, prefix) =>
      (await list(bucket, prefix)).map((o) =>
        o.key === "exam-analysis/1-a.pdf" ? { ...o, size: o.size + 1 } : o,
      );
    await expect(runCopy(h.deps, DEFAULT)).rejects.toThrow(
      /원본 파일 exam-analysis\/1-a\.pdf: 목록 크기 6 · 받은 크기 5/,
    );
  });

  it("짝 표의 계정이 다른 지점이면 잘못으로 멈춘다(드라이런도)", async () => {
    const h = harness();
    await fillMap(h);
    h.map.text = h.map.text!.replace(U_TEACHER, U_OTHER);
    await expect(runCopy(h.deps, DEFAULT)).rejects.toThrow(/짝 표가 틀렸다/);
  });
});

describe("원본은 읽기만", () => {
  it("🔴 원본 트랜잭션의 첫 문장은 READ ONLY 이고, 쓰는 문장을 보내지 않는다", async () => {
    const statements: string[] = [];
    await source.db.transaction(async (sql) => {
      const spy: CopySql = {
        query: (s, v) => (statements.push(s), sql.query(s, v)),
        execute: (s, v) => (statements.push(s), sql.execute(s, v)),
      };
      await readSource(spy, false);
    });
    expect(statements[0]).toMatch(
      /^SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY$/,
    );
    expect(
      statements.filter((s) =>
        /^\s*(INSERT|UPDATE|DELETE|ALTER|CREATE|DROP|TRUNCATE)\b/i.test(s),
      ),
    ).toEqual([]);
  });

  it("읽기 전용이 안 서면 원본을 읽지 않고 멈춘다", async () => {
    await expect(
      source.db.transaction(async (sql) => {
        const fake: CopySql = {
          query: async (s, v) =>
            /transaction_read_only/.test(s)
              ? ([{ transaction_read_only: "off" }] as never)
              : sql.query(s, v),
          execute: (s, v) => sql.execute(s, v),
        };
        await readSource(fake, false);
      }),
    ).rejects.toThrow(/읽기 전용 트랜잭션이 아니다/);
  });

  it("원본 읽기 중 연결이 끊기면 읽기만 다시 한다 — 가드의 멈춤은 다시 하지 않는다", async () => {
    let calls = 0;
    const flaky: CopyDb = {
      transaction: (run) => {
        calls++;
        return calls === 1
          ? Promise.reject(new Error("Server has closed the connection."))
          : source.db.transaction(run);
      },
    };
    expect(
      (await runCopy({ ...harness().deps, source: flaky }, DEFAULT)).outcome,
    ).toBe("rolled-back");
    expect(calls).toBe(2);

    calls = 0;
    await source.pg.exec(`ALTER TABLE "ExamPaper" ADD COLUMN "newThing" text`);
    const counted: CopyDb = {
      transaction: (run) => (calls++, source.db.transaction(run)),
    };
    await expect(
      runCopy({ ...harness().deps, source: counted }, DEFAULT),
    ).rejects.toThrow(/newThing/);
    expect(calls).toBe(1);
  });

  it("원본에 짝에 없는 칸이 생기면 멈춘다", async () => {
    await source.pg.exec(`ALTER TABLE "ExamPaper" ADD COLUMN "newThing" text`);
    await expect(runCopy(harness().deps, DEFAULT)).rejects.toBeInstanceOf(
      CopyStop,
    );
  });
});
