// @vitest-environment node
/**
 * 본래 서술형 30행을 추론 갈래의 꼴로 옮기는 도구 — 실제 마이그레이션 사슬(트리거 포함) 위에서 잰다.
 *
 * 운영과 같은 꼴로 세운다: 엔진이 낸 본문 · 답 · 풀이, 옛 키 `native-desc:…`, 유형 «개념»/«활용», 풀이 출처 none,
 * existing_bank 메타데이터, 실제 형식 세 칸, 문항 코드는 트리거가 붙인다(문항류 행도 트리거가 만든다).
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { Prisma } from "@prisma/client";
import type { PGlite, Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  applyNativeMigration,
  planNativeMigration,
  readNativeState,
  revertNativeMigration,
  writeBackupOnce,
  type MigrationBackup,
} from "../../../scripts/db/migrate-native-descriptive-to-reasoning";
import type { SqlClient } from "../../../scripts/db/problem-actual-format";
import { QUESTION_DDL_PATH } from "../../../scripts/import/question-group-backfill";
import {
  legacyNativeFamilyKey,
  nativeExternalId,
  nativeFamilyKey,
} from "@/contracts/nativeDescriptive.contract";
import {
  generateNativeDescriptive,
  nativeDescriptiveDefinition,
} from "@/lib/engine/nativeDescriptive20261018";
import { ENGINE_PROBLEM_SQL } from "@/lib/problem/engineProvenance";
import {
  ACTUAL_FORMAT_VERSION,
  actualFormatDigest,
} from "@/lib/problem/actualFormat";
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
      {
        paramTypes: params.map((p) => p.oid),
      },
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

const DEFS = [
  { id: "e4-equilateral-audit-r1", prefix: "E40803", oldType: "개념" },
  { id: "m3-factor-error-proof-r1", prefix: "J30202", oldType: "활용" },
] as const;
const SEEDS = [
  [20261018, 0],
  [20261018, 1],
] as const;

let pg: PGlite;
const ids: string[] = [];

async function seed(db: PGlite) {
  for (const { id: definitionId, prefix, oldType } of DEFS) {
    const d = nativeDescriptiveDefinition(definitionId);
    await db.query(
      `INSERT INTO "unit" ("id", "grade", "chapter", "section", "order_index", "problem_code_prefix")
       VALUES ($1, $2, $3, $4, 1, $5)`,
      [d.unitId, d.grade, d.chapter, d.unitSection, prefix],
    );
    for (const [s, v] of SEEDS) {
      const p = generateNativeDescriptive(definitionId, s, v);
      const id = randomUUID();
      ids.push(id);
      const familyKey = legacyNativeFamilyKey(definitionId);
      await db.query(
        `INSERT INTO "problem" ("id", "unit_id", "source", "difficulty", "problem_type", "question_type", "content",
           "answer", "solution", "review_status", "direct_use_allowed", "pool", "updated_at", "external_id", "family_key",
           "solution_source")
         VALUES ($1, $2, 'manual', $3::"difficulty", $4, '서술형', $5, $6, $7, 'approved', true, 'shared', now(), $8, $9, 'none')`,
        [
          id,
          d.unitId,
          d.difficulty,
          oldType,
          p.content,
          p.answer,
          p.solution,
          nativeExternalId({ definitionId, seed: s, variant: v }),
          familyKey,
        ],
      );
      const digest = actualFormatDigest({
        content: p.content,
        answer: p.answer,
        questionType: "서술형",
        problemType: oldType,
        familyKey,
        questionGroupKey: null,
      });
      await db.query(
        `UPDATE "problem" SET actual_format = 'descriptive', actual_format_version = $2, actual_format_digest = $3 WHERE id = $1`,
        [id, ACTUAL_FORMAT_VERSION, digest],
      );
      await db.query(
        `INSERT INTO problem_metadata (problem_id, schema_version, content_domain, ability_domain, type_key, provenance, details, updated_at)
         VALUES ($1, 1, $2, NULL, NULL, 'existing_bank', $3::jsonb, '2026-12-16T08:00:00Z')`,
        [
          id,
          d.grade === "초4" ? "shape_measure" : "change_relation",
          JSON.stringify({
            typeLabel: d.title,
            generation: {
              seed: s,
              engine: "legacy-math",
              variant: v,
              familyId: definitionId,
            },
          }),
        ],
      );
    }
  }
}

const state = () => readNativeState(sqlClient(pg));
/** 다른 단원 하나 — 새 키가 그 단원의 문항류 행을 트리거로 만든다 */
async function insertOtherUnit(db: Pick<PGlite | Transaction, "query">) {
  const id = randomUUID();
  await db.query(
    `INSERT INTO "unit" ("id", "grade", "chapter", "section", "order_index", "problem_code_prefix")
     VALUES ($1, '중3', $2, $3, 9, 'J39901')`,
    [id, `다른 대단원 ${id}`, `다른 소단원 ${id}`],
  );
  return id;
}
/** 새 키를 쓰는 다른 문항(손 문항 — 바깥 열쇠 없음) */
async function insertOther(
  db: Pick<PGlite | Transaction, "query">,
  unitId: string,
  definitionId: string,
) {
  await db.query(
    `INSERT INTO problem (id, unit_id, source, difficulty, problem_type, question_type, content, answer, solution,
       review_status, direct_use_allowed, pool, updated_at, family_key)
     VALUES ($1, $2, 'manual', '응용', '서술형', '서술형', 'x', 'y', 'z', 'pending', true, 'shared', now(), $3)`,
    [randomUUID(), unitId, nativeFamilyKey(definitionId)],
  );
}
const engineIds = async () =>
  (
    await pg.query<{ id: string }>(
      `SELECT p.id FROM problem p WHERE ${ENGINE_PROBLEM_SQL}`,
    )
  ).rows.map((r) => r.id);
const snapshotRows = async () =>
  (
    await pg.query(
      `SELECT p.id, p.problem_code, p.external_id, p.family_key, p.problem_type, p.solution_source::text, p.user_id,
              p.question_group_key, p.actual_format, p.actual_format_version, p.actual_format_digest,
              m.provenance, m.type_key, m.content_domain, m.ability_domain, m.details, m.updated_at
         FROM problem p LEFT JOIN problem_metadata m ON m.problem_id = p.id
        WHERE p.external_id LIKE 'engine-native-desc:%' ORDER BY p.external_id`,
    )
  ).rows;
const familyRows = async () =>
  (
    await pg.query<{
      unit_id: string;
      family_key: string;
      family_code: string;
      next_seq: number;
    }>(
      `SELECT unit_id, family_key, family_code, next_seq FROM problem_family ORDER BY unit_id, family_key`,
    )
  ).rows;

beforeAll(async () => {
  pg = await openTextbookDb();
  // 운영의 `question_group_key` 칸과 그 트리거는 마이그레이션 사슬 밖(supabase DDL)에 있다 — 운영과 같게 얹는다
  await pg.exec(readFileSync(QUESTION_DDL_PATH, "utf8"));
  await seed(pg);
}, 120_000);
afterAll(async () => {
  await pg?.close();
});

describe("본래 서술형 → 추론 갈래 꼴 이전 도구", () => {
  it("드라이런 계획: 엔진이 다시 낸 것과 같고 독립 검산을 지난 행만, 바꿀 값은 추론 갈래와 같은 꼴", async () => {
    const { rows, families, otherNewKeyProblems } = await state();
    expect(rows).toHaveLength(4);
    const plan = planNativeMigration(rows, families, otherNewKeyProblems);
    expect(plan.issues).toEqual([]);
    expect(plan.rows).toHaveLength(4);
    expect(plan.families.map((f) => [f.before, f.after, f.nextSeq])).toEqual(
      expect.arrayContaining(
        DEFS.map(({ id }) => [
          legacyNativeFamilyKey(id),
          nativeFamilyKey(id),
          3,
        ]),
      ),
    );
    const m3 = plan.rows.find((r) => r.externalId.includes("m3-factor"))!;
    expect(m3.after).toMatchObject({
      familyKey: "reasoning:reasoning-m3-factor-error-proof-r1",
      problemType: "서술형",
      solutionSource: "original",
      actualFormat: "descriptive",
      actualFormatVersion: ACTUAL_FORMAT_VERSION,
    });
    expect(m3.after.metadata).toMatchObject({
      provenance: "engine",
      abilityDomain: "reasoning",
      contentDomain: "change_relation",
      typeKey: "reasoning-m3-factor-error-proof-r1",
      details: {
        typeLabel: "인수분해 오류 진단과 항등식 검산",
        abilityEvidence: "reviewed-reasoning-method",
        conceptLinks: [
          { id: "m3-02-02-c2", role: "target" },
          { id: "m3-02-02-c7", role: "target" },
        ],
        verification: ["independent-solution", "native-rubric"],
        representation: "text",
        generation: {
          engine: "legacy-math",
          familyId: "m3-factor-error-proof-r1",
        },
      },
    });
    expect(Object.keys(m3.after.metadata.details).sort()).toEqual([
      "abilityEvidence",
      "conceptLinks",
      "difficultyBasis",
      "generation",
      "representation",
      "rubric",
      "typeLabel",
      "verification",
    ]);
    // 계획만 세웠다 — 아무것도 안 바뀌었다
    expect(
      (await state()).rows.every((r) =>
        r.familyKey?.startsWith("native-desc:"),
      ),
    ).toBe(true);
    expect(await engineIds()).not.toEqual(expect.arrayContaining([ids[0]]));
  });

  it("엔진이 다시 낸 것과 바이트가 다른 행은 계획이 거절하고 --apply 는 멈춘다", async () => {
    await pg.exec("BEGIN");
    try {
      await pg.query(
        `UPDATE problem SET solution = solution || ' ' WHERE id = $1`,
        [ids[0]],
      );
      const { rows, families, otherNewKeyProblems } = await state();
      const plan = planNativeMigration(rows, families, otherNewKeyProblems);
      expect(plan.issues.join("\n")).toContain("바이트가 다르다");
      await expect(applyNativeMigration(sqlClient(pg), plan)).rejects.toThrow(
        "MIGRATION_HAS_ISSUES",
      );
    } finally {
      await pg.exec("ROLLBACK");
    }
  });

  it("계획을 세운 뒤 값이 바뀌었으면 한 줄도 안 쓰고 멈춘다(CAS)", async () => {
    const before = await snapshotRows();
    const { rows, families, otherNewKeyProblems } = await state();
    const plan = planNativeMigration(rows, families, otherNewKeyProblems);
    await expect(
      pg.transaction(async (tx) => {
        await tx.query(
          `UPDATE problem_metadata SET details = details || '{"x":1}'::jsonb WHERE problem_id = $1`,
          [ids[1]],
        );
        return applyNativeMigration(sqlClient(tx), plan);
      }),
    ).rejects.toThrow("MIGRATION_PLAN_STALE");
    expect(await snapshotRows()).toEqual(before);
  });

  it("--apply: 한 거래 · 단계마다 바뀐 행 수 · 트리거가 지운 메타데이터와 형식을 되살린다 · 코드와 묶음은 그대로", async () => {
    const before = await snapshotRows();
    const familiesBefore = await familyRows();
    const { rows, families, otherNewKeyProblems } = await state();
    const plan = planNativeMigration(rows, families, otherNewKeyProblems);
    const dir = mkdtempSync(path.join(tmpdir(), "native-migrate-"));
    const backupFile = path.join(dir, "backup.json");
    writeBackupOnce(backupFile, plan);
    expect(() => writeBackupOnce(backupFile, plan)).toThrow(/EEXIST/);

    const result = await pg.transaction((tx) =>
      applyNativeMigration(sqlClient(tx), plan),
    );
    expect(result).toEqual({
      problems: 4,
      families: 2,
      metadata: 4,
      formats: 4,
    });

    const after = await snapshotRows();
    for (const [i, row] of after.entries()) {
      const old = before[i] as Record<string, unknown>;
      expect(row).toMatchObject({
        id: old.id,
        problem_code: old.problem_code, // 불변
        external_id: old.external_id, // 신분 그대로
        problem_type: "서술형",
        solution_source: "original",
        user_id: null,
        question_group_key: null,
        actual_format: "descriptive",
        actual_format_version: ACTUAL_FORMAT_VERSION,
        provenance: "engine",
        ability_domain: "reasoning",
      });
      expect((row as { family_key: string }).family_key).toMatch(
        /^reasoning:reasoning-(g4|m3)-/,
      );
      expect(
        (row as { actual_format_digest: string }).actual_format_digest,
      ).not.toBe(old.actual_format_digest);
    }
    // 문항류 행은 키만 바뀌고 코드 자리 · 다음 아류 번호는 그대로 — 새로 들어오는 같은 갈래 문항이 같은 `A` 자리를 잇는다
    const familiesAfter = await familyRows();
    expect(
      familiesAfter.map((f) => [f.unit_id, f.family_code, f.next_seq]),
    ).toEqual(
      familiesBefore.map((f) => [f.unit_id, f.family_code, f.next_seq]),
    );
    expect(
      familiesAfter.every((f) =>
        f.family_key.startsWith("reasoning:reasoning-"),
      ),
    ).toBe(true);
    const d = nativeDescriptiveDefinition("m3-factor-error-proof-r1");
    const m3Code = (
      before.find((r) =>
        String((r as { external_id: string }).external_id).includes("m3-"),
      ) as {
        problem_code: string;
      }
    ).problem_code;
    await pg.exec("BEGIN"); // 확인용 한 행은 되돌린다(아류 번호도 같이)
    try {
      const { rows: added } = await pg.query<{ problem_code: string }>(
        `INSERT INTO problem (id, unit_id, source, difficulty, problem_type, question_type, content, answer, solution,
           review_status, direct_use_allowed, pool, updated_at, family_key)
         VALUES ($1, $2, 'manual', '응용', '서술형', '서술형', 'x', 'y', 'z', 'pending', true, 'shared', now(), $3)
         RETURNING problem_code`,
        [randomUUID(), d.unitId, nativeFamilyKey(d.definitionId)],
      );
      expect(added[0]!.problem_code.slice(0, 10)).toBe(m3Code.slice(0, 10));
      expect(added[0]!.problem_code.endsWith("-003")).toBe(true);
    } finally {
      await pg.exec("ROLLBACK");
    }

    // 하나의 «엔진» 정의가 이제 이 행들을 엔진으로 읽는다
    expect(await engineIds()).toEqual(expect.arrayContaining(ids));
    // 다시 돌려도 할 일이 없다
    const again = await state();
    const rerun = planNativeMigration(
      again.rows,
      again.families,
      again.otherNewKeyProblems,
    );
    expect(rerun).toMatchObject({ rows: [], families: [], issues: [] });
    expect(rerun.done).toHaveLength(4);

    // 백업으로 되돌리면 바이트까지 처음 값 — 메타데이터의 갱신 시각까지
    const backup = JSON.parse(
      readFileSync(backupFile, "utf8"),
    ) as MigrationBackup;
    const reverted = await pg.transaction((tx) =>
      revertNativeMigration(sqlClient(tx), backup),
    );
    expect(reverted).toEqual({
      problems: 4,
      families: 2,
      metadata: 4,
      formats: 4,
    });
    expect(await snapshotRows()).toEqual(before);
    expect(await familyRows()).toEqual(familiesBefore);
    expect(await engineIds()).not.toEqual(expect.arrayContaining([ids[0]]));
  });

  it("드라이런 뒤 다른 단원 문항이 새 키를 쓰게 되면 잠근 뒤 다시 세운 계획이 걸려 적용이 멈춘다", async () => {
    const { rows, families, otherNewKeyProblems } = await state();
    const plan = planNativeMigration(rows, families, otherNewKeyProblems);
    expect(plan.issues).toEqual([]);
    const before = await snapshotRows();
    await expect(
      pg.transaction(async (tx) => {
        // 바깥 열쇠가 없는 손 문항 — `NOT LIKE` 는 NULL 을 거르므로 이 꼴로 세운다
        await insertOther(
          tx,
          await insertOtherUnit(tx),
          "m3-factor-error-proof-r1",
        );
        return applyNativeMigration(sqlClient(tx), plan);
      }),
    ).rejects.toThrow(/MIGRATION_HAS_ISSUES[^]*새 키를 이미 다른 문항이 쓴다/);
    expect(await snapshotRows()).toEqual(before);
  });

  describe("되돌리기는 도구가 쓴 값 그대로일 때만 — 어긋나면 한 줄도 안 쓰고 사유와 행 수로 멈춘다", () => {
    /** 적용한 상태를 한 거래 안에 세우고, 끝나면 거래째 버린다 */
    async function withApplied(
      change: (backup: MigrationBackup) => Promise<void>,
    ) {
      const { rows, families, otherNewKeyProblems } = await state();
      const plan = planNativeMigration(rows, families, otherNewKeyProblems);
      expect(plan.issues).toEqual([]);
      const backup: MigrationBackup = {
        kind: "native-descriptive-to-reasoning",
        createdAt: "2026-12-17T00:00:00.000Z",
        plan: { rows: plan.rows, families: plan.families },
      };
      const original = await snapshotRows();
      const originalFamilies = await familyRows();
      await pg.exec("BEGIN");
      try {
        await applyNativeMigration(sqlClient(pg), plan);
        await change(backup);
        const changed = await snapshotRows();
        const changedFamilies = await familyRows();
        const refused = await revertNativeMigration(sqlClient(pg), backup).then(
          () => null,
          (error: unknown) => error as Error,
        );
        // 거절이면 한 줄도 안 썼다 · 되돌렸으면 바이트까지 처음 값
        expect(await snapshotRows()).toEqual(refused ? changed : original);
        expect(await familyRows()).toEqual(
          refused ? changedFamilies : originalFamilies,
        );
        return refused;
      } finally {
        await pg.exec("ROLLBACK");
      }
    }

    it("적용 뒤 본문이 바뀐 행", async () => {
      const refused = await withApplied(async () => {
        await pg.query(
          `UPDATE problem SET content = content || ' ' WHERE id = $1`,
          [ids[0]],
        );
      });
      expect(refused?.message).toMatch(
        /^MIGRATION_REVERT_REFUSED: [^]*본문 · 답 · 풀이가 백업과 다르다 1행/,
      );
    });

    it("적용 뒤 메타데이터가 바뀐 행", async () => {
      const refused = await withApplied(async () => {
        await pg.query(
          `UPDATE problem_metadata SET details = details || '{"x":1}'::jsonb WHERE problem_id = $1`,
          [ids[1]],
        );
      });
      expect(refused?.message).toMatch(
        /^MIGRATION_REVERT_REFUSED: [^]*메타데이터가 도구가 쓴 값이 아니다 1행/,
      );
    });

    it("적용 뒤 새 키로 다른 문항이 들어온 경우 — 같은 단원 · 다른 단원", async () => {
      const refused = await withApplied(async () => {
        const d = nativeDescriptiveDefinition("m3-factor-error-proof-r1");
        await insertOther(pg, d.unitId, d.definitionId);
        await insertOther(pg, await insertOtherUnit(pg), d.definitionId);
      });
      expect(refused?.message).toMatch(
        /^MIGRATION_REVERT_REFUSED: [^]*새 키를 쓰는 다른 문항 2행/,
      );
    });

    it("아무도 안 건드렸으면 되돌린다(같은 거래 안에서)", async () => {
      expect(await withApplied(async () => {})).toBeNull();
    });
  });

  it("새 키를 이미 다른 문항이 쓰면 계획이 거절한다", async () => {
    const { rows, families } = await state();
    const plan = planNativeMigration(rows, families, [
      {
        id: randomUUID(),
        familyKey: nativeFamilyKey("m3-factor-error-proof-r1"),
      },
    ]);
    expect(plan.issues.join("\n")).toContain("새 키를 이미 다른 문항이 쓴다");
  });
});
