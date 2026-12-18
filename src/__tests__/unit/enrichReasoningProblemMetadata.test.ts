// @vitest-environment node
/**
 * 추론 갈래(`reasoning:reasoning-*`) 문항의 빠진 메타데이터를 채우는 도구 — 실제 마이그레이션 사슬(트리거 포함) 위에서 잰다.
 *
 * 운영의 1,158행은 메타데이터를 쓰기 전(2026-12-15 · 16 — `78d9e6f18` 앞)의 채택 길로 들어왔다. 고정물도 그 길을
 * 그대로 밟는다: 생성(`generateExamStudy`) → 채택 준비(`prepareReasoningAdoption`) → 채택 저장과 같은 칸으로 행을 넣되
 * 메타데이터만 빼고 넣는다. 그래서 «채택이 썼을 메타데이터»가 시험의 정답(오라클)이다 — 도구가 따로 지은 값이 아니다.
 */
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmdirSync,
  unlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { Prisma } from "@prisma/client";
import type { PGlite, Transaction } from "@electric-sql/pglite";
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";

vi.mock("server-only", () => ({}));

import {
  applyReasoningMetadata,
  commitReasoningMetadata,
  parseReasoningArgs,
  planReasoningMetadata,
  readReasoningState,
  revertReasoningMetadata,
  summarizeReasoningPlan,
  type ReasoningMetadataBackup,
} from "../../../scripts/db/enrich-reasoning-problem-metadata";
import { legacyEnrichMode } from "../../../scripts/db/enrich-legacy-engine-problem-metadata";
import type { SqlClient } from "../../../scripts/db/problem-actual-format";
import { QUESTION_DDL_PATH } from "../../../scripts/import/question-group-backfill";
import type { ProblemMetadata } from "@/contracts/problemMetadata.contract";
import {
  loadReasoningChecks,
  type PreparedReasoningItem,
} from "@/lib/examStudy/adoptReasoningCore";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { ACTUAL_FORMAT_VERSION } from "@/lib/problem/actualFormat";
import { storeProblemMetadata } from "@/lib/problem/metadata/store";
import { prismaPgParameter } from "../helpers/prismaPglite";
import { openTextbookDb } from "../helpers/textbookPglite";

function sqlClient(db: Pick<PGlite | Transaction, "query">): SqlClient {
  async function query(
    sql: Prisma.Sql | TemplateStringsArray,
    args: unknown[],
  ) {
    const statement = "text" in sql ? sql : Prisma.sql(sql, ...args);
    const params = statement.values.map(prismaPgParameter);
    return db.query(
      statement.text,
      params.map((p) => p.value),
      { paramTypes: params.map((p) => p.oid) },
    );
  }
  return {
    $queryRaw: async <T>(
      sql: Prisma.Sql | TemplateStringsArray,
      ...args: unknown[]
    ) => (await query(sql, args)).rows as T,
    $executeRaw: async (
      sql: Prisma.Sql | TemplateStringsArray,
      ...args: unknown[]
    ) => (await query(sql, args)).affectedRows ?? 0,
  } as SqlClient;
}

/** 두 갈래를 한 요청으로 — 운영의 채택처럼(갈래 여럿 · 씨앗 여럿) */
const FAMILIES = [
  "reasoning-m1-reach-prime-sums",
  "reasoning-m1-reach-divisor-rows",
] as const;
const SEEDS = [0, 3, 7] as const;
const TEACHER = randomUUID();

let pg: PGlite;
/** 채택 준비가 낸 그대로 — 바깥 열쇠별 */
const adopted = new Map<string, { id: string; item: PreparedReasoningItem }>();
/** 채택 길이 메타데이터까지 쓴 한 행(12-16 오후 뒤의 채택) */
let withMetadataId = "";

async function adopt(seed: number) {
  const recipe = {
    course: "중1" as const,
    familyIds: [...FAMILIES],
    count: 2,
    seed,
    format: "서술형" as const,
    maxPerFamily: 1 as const,
  };
  const generation = await generateExamStudy(recipe);
  const { prepareReasoningAdoption } = await loadReasoningChecks();
  return prepareReasoningAdoption(
    {
      recipe,
      expectedDigest: generation.digest,
      itemIds: generation.questions.map((q) => q.id),
    },
    generation,
  );
}

async function seedDb(db: PGlite) {
  await db.query(
    `INSERT INTO "user" ("id", "email", "name", "updated_at") VALUES ($1, $2, '원장', now())`,
    [TEACHER, `t-${TEACHER}@example.test`],
  );
  const units = new Map<string, string>();
  for (const seed of SEEDS) {
    for (const item of await adopt(seed)) {
      if (adopted.has(item.externalId)) continue;
      const lesson = JSON.stringify(item.unit);
      let unitId = units.get(lesson);
      if (!unitId) {
        unitId = randomUUID();
        units.set(lesson, unitId);
        await db.query(
          `INSERT INTO "unit" ("id", "grade", "chapter", "section", "order_index", "problem_code_prefix")
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            unitId,
            item.unit.grade,
            item.unit.chapter,
            item.unit.section,
            units.size,
            `J1010${units.size}`,
          ],
        );
      }
      const id = randomUUID();
      // 채택 저장(`storePendingAdoption`)과 같은 칸 — 메타데이터만 없다(12-15 · 16 의 채택 길)
      await db.query(
        `INSERT INTO public.problem (
           id, user_id, unit_id, external_id, family_key, source, difficulty, problem_type, question_type,
           content, answer, solution, solution_source, figure_svg, figure_source, actual_format,
           actual_format_version, actual_format_digest, pool, review_status, direct_use_allowed, updated_at)
         VALUES ($1, $2, $3, $4, $5, 'manual', $6::difficulty, $7, $8, $9, $10, $11, 'original', $12,
           CASE WHEN $12::text IS NOT NULL THEN 'engine' END, $13, $14, $15, 'shared', 'approved', true, now())`,
        [
          id,
          TEACHER,
          unitId,
          item.externalId,
          item.familyKey,
          item.difficulty,
          item.problemType,
          item.questionType,
          item.content,
          item.answer,
          item.solution,
          item.figureSvg,
          item.actualFormat,
          ACTUAL_FORMAT_VERSION,
          item.actualFormatDigest,
        ],
      );
      adopted.set(item.externalId, { id, item });
    }
  }
  // 한 행은 채택 길이 메타데이터까지 썼다 — 도구는 이것을 건드리지 않는다
  const [first] = adopted.values();
  withMetadataId = first.id;
  await storeProblemMetadata(sqlClient(db), [
    { problemId: first.id, metadata: first.item.metadata },
  ]);
}

const state = () => readReasoningState(sqlClient(pg));
const plan = async () => planReasoningMetadata(await state());
const applyInTransaction = (
  apply: (sql: SqlClient) => ReturnType<typeof applyReasoningMetadata>,
) => pg.transaction((tx) => apply(sqlClient(tx)));

function temporaryBackupFile() {
  const dir = mkdtempSync(path.join(tmpdir(), "reasoning-metadata-"));
  const file = path.join(dir, "backup.json");
  onTestFinished(() => {
    if (existsSync(file)) unlinkSync(file);
    rmdirSync(dir);
  });
  return file;
}

const problemSnapshot = async () =>
  (
    await pg.query(
      `SELECT p.* FROM problem p WHERE p.family_key LIKE 'reasoning:%' ORDER BY p.external_id`,
    )
  ).rows;
const metadataSnapshot = async () =>
  (await pg.query(`SELECT m.* FROM problem_metadata m ORDER BY m.problem_id`))
    .rows;
const storedMetadata = async (id: string) =>
  (
    await pg.query<{
      schema_version: number;
      provenance: string;
      content_domain: string | null;
      ability_domain: string | null;
      type_key: string | null;
      details: ProblemMetadata["details"];
    }>(`SELECT * FROM problem_metadata WHERE problem_id = $1`, [id])
  ).rows[0];

beforeAll(async () => {
  pg = await openTextbookDb();
  await pg.exec(readFileSync(QUESTION_DDL_PATH, "utf8"));
  await seedDb(pg);
}, 180_000);
afterAll(async () => {
  await pg?.close();
});

describe("추론 갈래 메타데이터 채우기", () => {
  it("고정물: 두 갈래 · 씨앗 셋에서 서로 다른 행이 넉넉히 들어왔다", () => {
    expect(adopted.size).toBeGreaterThanOrEqual(5);
  });

  it("드라이런 계획: 메타데이터가 없는 행마다 «채택이 썼을 메타데이터»와 바이트까지 같은 값 · 있는 행은 건드리지 않는다", async () => {
    const before = await metadataSnapshot();
    const p = await plan();
    expect(p.issues).toEqual([]);
    expect(p.done).toEqual([withMetadataId]);
    expect(p.rows).toHaveLength(adopted.size - 1);
    for (const row of p.rows) {
      const { id, item } = adopted.get(row.externalId)!;
      expect(row.id).toBe(id);
      // 채택 길이 썼을 값 그대로 — manifest · 씨앗 · 변형 · 갈래 판 · 논리 열쇠 · 내용 지문까지
      expect(row.metadata).toEqual(item.metadata);
    }
    expect(p.rows[0]!.metadata).toMatchObject({
      schemaVersion: 1,
      provenance: "engine",
      abilityDomain: "reasoning",
      details: {
        abilityEvidence: "reviewed-reasoning-method",
        verification: ["independent-solution", "native-rubric"],
        generation: { engine: "exam-study", variant: 0 },
      },
    });
    // 계획만 세웠다
    expect(await metadataSnapshot()).toEqual(before);
  });

  it("다시 만든 행과 칸이 하나라도 다르면 그 행은 걸림으로 남고 --apply 는 멈춘다", async () => {
    const [, second, third, fourth] = [...adopted.values()];
    await pg.exec("BEGIN");
    try {
      await pg.query(
        `UPDATE problem SET solution = solution || ' ' WHERE id = $1`,
        [second.id],
      );
      // 바깥 열쇠가 어떤 사례와도 안 맞는다 / 등록부에 없는 갈래
      await pg.query(
        `UPDATE problem SET external_id = 'reasoning:' || repeat('0', 64) WHERE id = $1`,
        [third.id],
      );
      await pg.query(
        `UPDATE problem SET family_key = 'reasoning:reasoning-m1-no-such-family' WHERE id = $1`,
        [fourth.id],
      );
      const p = await plan();
      const issues = p.issues.join("\n");
      expect(issues).toContain("다시 만든 행과 칸이 다르다(solution) 1행");
      expect(issues).toContain("바깥 열쇠에 맞는 사례가 없다 1행");
      expect(issues).toContain("등록부에 갈래가 없다 1행");
      expect(p.rows.map((r) => r.id)).not.toEqual(
        expect.arrayContaining([second.id]),
      );
      await expect(applyReasoningMetadata(sqlClient(pg), p)).rejects.toThrow(
        "REASONING_METADATA_HAS_ISSUES",
      );
    } finally {
      await pg.exec("ROLLBACK");
    }
  });

  it("계획을 세운 뒤 행이 바뀌거나 메타데이터가 생겼으면 한 줄도 안 쓰고 멈춘다(CAS)", async () => {
    const before = await metadataSnapshot();
    const p = await plan();
    const [target, other] = p.rows;
    await expect(
      pg.transaction(async (tx) => {
        await tx.query(
          `UPDATE problem SET answer = answer || ' ' WHERE id = $1`,
          [target!.id],
        );
        return applyReasoningMetadata(sqlClient(tx), p);
      }),
    ).rejects.toThrow("REASONING_METADATA_PLAN_STALE");
    await expect(
      pg.transaction(async (tx) => {
        await storeProblemMetadata(sqlClient(tx), [
          { problemId: other!.id, metadata: other!.metadata },
        ]);
        return applyReasoningMetadata(sqlClient(tx), p);
      }),
    ).rejects.toThrow("REASONING_METADATA_PLAN_STALE");
    // 계획 밖에서 메타데이터 없는 행이 새로 생겼다 — 드라이런의 수가 더는 맞지 않는다
    await expect(
      pg.transaction(async (tx) => {
        await tx.query(`DELETE FROM problem_metadata WHERE problem_id = $1`, [
          withMetadataId,
        ]);
        return applyReasoningMetadata(sqlClient(tx), p);
      }),
    ).rejects.toThrow("REASONING_METADATA_PLAN_STALE");
    expect(await metadataSnapshot()).toEqual(before);
  });

  it.each(["grade", "chapter", "section"] as const)(
    "같은 단원 ID 에서 %s 이 바뀌어도 적용을 멈춘다",
    async (column) => {
      const before = await metadataSnapshot();
      const p = await plan();
      await expect(
        pg.transaction(async (tx) => {
          await tx.query(
            `UPDATE unit SET ${column} = ${column} || ' 변경' WHERE id = (SELECT unit_id FROM problem WHERE id = $1)`,
            [p.rows[0]!.id],
          );
          return applyReasoningMetadata(sqlClient(tx), p);
        }),
      ).rejects.toThrow("REASONING_METADATA_PLAN_STALE");
      expect(await metadataSnapshot()).toEqual(before);
    },
  );

  it("INSERT 가 성공해도 커밋이 실패하면 메타데이터와 실행 기록이 모두 남지 않는다", async () => {
    const p = await plan();
    const before = await metadataSnapshot();
    const backupFile = temporaryBackupFile();
    await expect(
      commitReasoningMetadata(
        (apply) =>
          pg.transaction(async (tx) => {
            const rows = await apply(sqlClient(tx));
            expect(rows).toHaveLength(p.rows.length);
            // 중복 검사를 커밋까지 미뤄 INSERT 와 재확인 뒤에 거래가 실패하게 한다.
            await tx.exec(`
              CREATE TEMP TABLE commit_guard (id integer UNIQUE DEFERRABLE INITIALLY DEFERRED);
              INSERT INTO commit_guard VALUES (1), (1);
            `);
            return rows;
          }),
        p,
        backupFile,
      ),
    ).rejects.toThrow("commit_guard_id_key");
    expect(existsSync(backupFile)).toBe(false);
    expect(await metadataSnapshot()).toEqual(before);
  });

  it("--apply: 커밋 뒤에 실제 추가한 ID 를 기록한다 · 문항 행은 그대로다 · 다시 채울 행이 없다 · 실행 기록으로 되돌린다", async () => {
    const problemsBefore = await problemSnapshot();
    const metadataBefore = await metadataSnapshot();
    const p = await plan();
    const backupFile = temporaryBackupFile();
    const result = await commitReasoningMetadata(
      (apply) =>
        pg.transaction(async (tx) => {
          const rows = await apply(sqlClient(tx));
          expect(existsSync(backupFile)).toBe(false);
          return rows;
        }),
      p,
      backupFile,
    );
    expect(result).toEqual({ metadata: p.rows.length });
    await expect(
      commitReasoningMetadata(applyInTransaction, p, backupFile),
    ).rejects.toThrow("REASONING_METADATA_BACKUP_EXISTS");

    const backup = JSON.parse(
      readFileSync(backupFile, "utf8"),
    ) as ReasoningMetadataBackup;
    expect(backup.rows.map((r) => r.id).sort()).toEqual(
      p.rows.map((r) => r.id).sort(),
    );
    expect(backup.rows[0]).not.toHaveProperty("metadata");
    expect(backup.rows[0]!.metadataSha256).toMatch(/^[0-9a-f]{64}$/);
    for (const row of p.rows) {
      const stored = await storedMetadata(row.id);
      expect(stored).toMatchObject({
        schema_version: 1,
        provenance: "engine",
        content_domain: row.metadata.contentDomain,
        ability_domain: row.metadata.abilityDomain,
        type_key: row.metadata.typeKey,
      });
      expect(stored!.details).toEqual(
        JSON.parse(JSON.stringify(row.metadata.details)),
      );
    }
    // 문항 행은 한 칸도 안 바뀌었다(갱신 시각 · 형식 · 묶음 키까지)
    expect(await problemSnapshot()).toEqual(problemsBefore);
    const rerun = await plan();
    expect(rerun.rows).toEqual([]);
    expect(rerun.done).toHaveLength(adopted.size);

    const reverted = await pg.transaction((tx) =>
      revertReasoningMetadata(sqlClient(tx), backup),
    );
    expect(reverted).toEqual({ metadata: p.rows.length });
    expect(await metadataSnapshot()).toEqual(metadataBefore);
    expect(await problemSnapshot()).toEqual(problemsBefore);
  });

  it("되돌리기: 커밋 전 형식의 백업은 거절한다", async () => {
    const p = await plan();
    await pg.exec("BEGIN");
    try {
      const rows = await applyReasoningMetadata(sqlClient(pg), p);
      const before = await metadataSnapshot();
      // 파일에서 읽은 옛 기록은 내용이 같아도 실제 커밋 여부를 증명하지 못한다.
      const oldBackup = JSON.parse(
        JSON.stringify({ kind: "reasoning-problem-metadata", rows }),
      ) as ReasoningMetadataBackup;
      await expect(
        revertReasoningMetadata(sqlClient(pg), oldBackup),
      ).rejects.toThrow("REASONING_METADATA_BACKUP_KIND");
      expect(await metadataSnapshot()).toEqual(before);
    } finally {
      await pg.exec("ROLLBACK");
    }
  });

  it("되돌리기: 도구가 쓴 값이 아니게 된 메타데이터가 있으면 한 줄도 안 지우고 사유와 행 수로 멈춘다", async () => {
    const p = await plan();
    await pg.exec("BEGIN");
    try {
      const rows = await applyReasoningMetadata(sqlClient(pg), p);
      const backup: ReasoningMetadataBackup = {
        kind: "reasoning-problem-metadata-committed",
        createdAt: new Date().toISOString(),
        rows,
      };
      await pg.query(
        `UPDATE problem_metadata SET details = details || '{"x":1}'::jsonb WHERE problem_id = $1`,
        [p.rows[0]!.id],
      );
      const afterEdit = await metadataSnapshot();
      await expect(
        revertReasoningMetadata(sqlClient(pg), backup),
      ).rejects.toThrow(
        "REASONING_METADATA_REVERT_REFUSED: 메타데이터가 도구가 쓴 값이 아니다 1행",
      );
      expect(await metadataSnapshot()).toEqual(afterEdit);
    } finally {
      await pg.exec("ROLLBACK");
    }
  });

  it("드라이런 요약에는 수 · 꼴만 — 문항 글 · id · 바깥 열쇠 · 조건 값을 싣지 않는다", async () => {
    const p = await plan();
    const text = JSON.stringify(summarizeReasoningPlan(p));
    expect(JSON.parse(text)).toMatchObject({
      fill: p.rows.length,
      done: 1,
      issues: [],
      byGrade: { 중1: p.rows.length },
    });
    for (const { id, item } of adopted.values()) {
      expect(text).not.toContain(id);
      expect(text).not.toContain(item.externalId);
      expect(text).not.toContain(item.content.slice(0, 20));
      expect(text).not.toContain(
        JSON.stringify(item.metadata.details.generation?.parameters),
      );
    }
  });
});

describe("명령 줄", () => {
  it("기본은 드라이런 · 쓰기는 ALLOW_SHARED_IMPORT=1 · --apply 는 --expect-rows 가 있어야 한다", () => {
    expect(parseReasoningArgs([], {})).toEqual({ mode: "dry-run" });
    expect(() => parseReasoningArgs(["--apply"], {})).toThrow(
      "SHARED_WRITE_GATE_CLOSED",
    );
    expect(() =>
      parseReasoningArgs(["--apply"], { ALLOW_SHARED_IMPORT: "1" }),
    ).toThrow("EXPECT_ROWS_REQUIRED");
    expect(
      parseReasoningArgs(["--apply", "--expect-rows", "1158"], {
        ALLOW_SHARED_IMPORT: "1",
      }),
    ).toEqual({ mode: "apply", expectRows: 1158, backup: undefined });
    expect(() => parseReasoningArgs(["--revert", "b.json"], {})).toThrow(
      "SHARED_WRITE_GATE_CLOSED",
    );
    expect(
      parseReasoningArgs(["--revert", "b.json"], { ALLOW_SHARED_IMPORT: "1" }),
    ).toEqual({ mode: "revert", revertFile: "b.json" });
    expect(() => parseReasoningArgs(["--grades", "중1"], {})).toThrow();
  });

  it("기존 엔진 메타데이터 도구가 --reasoning 을 추론 갈래 갈래로 보낸다", () => {
    expect(legacyEnrichMode(["--reasoning", "--apply"])).toBe("reasoning");
    expect(legacyEnrichMode(["--grades", "중1"])).toBe("legacy");
    expect(legacyEnrichMode([])).toBe("legacy");
  });
});
