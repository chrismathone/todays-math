// @vitest-environment node
/**
 * 공통수학1 회복 849행의 적재 · 복구를 저장소의 마이그레이션과 트리거가 전부 선 PGlite 에서 돌린다.
 * 옛 840행은 엔진으로 다시 만들어 운영의 ID · 잠금 · 묶음 열쇠와 함께 세운다. 운영 DB 는 부르지 않는다.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Prisma } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import {
  allowlistEntry,
  approvalKeyOf,
  bodyDigest,
  insertFaults,
  metadataDigest,
  relationFaults,
  stem,
  type Body,
  type Manifest,
} from "../../../scripts/qa/high-gap-audit/adoption/manifest";
import { replayStored } from "../../../scripts/qa/high-gap-audit/adoption/stored";
import {
  inspectType,
  releaseType,
  revertType,
  typesOf,
  withdrawType,
  writeType,
  type Before,
  type Host,
} from "../../../scripts/qa/high-gap-audit/adoption/store";
import type { ProblemMetadata } from "@/contracts/problemMetadata.contract";
import { parseHighExternalId } from "@/lib/high/loadKey";
import {
  ENGINE_PROBLEM_SQL,
  engineProvenanceWith,
} from "@/lib/problem/engineProvenance";
import { questionPredicateSql } from "@/lib/problem/questionCountSql";
import { problemEligibleWhere } from "@/lib/problemEligibility";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { TEXTBOOK_BANK_ROW_SQL } from "@/lib/textbook/server/bankSource";
import { bindPrismaPglite } from "../helpers/prismaPglite";
import { type Db, openTextbookDb } from "../helpers/textbookPglite";
import { insertTeacher } from "../helpers/textbookServerWorld";

vi.mock("server-only", () => ({}));

const manifest = JSON.parse(
  gunzipSync(
    readFileSync("scripts/qa/reports/high-common1-recovery/manifest.json.gz"),
  ).toString("utf8"),
) as Manifest;
const types = typesOf(manifest);

let pg: Db;
let host: Host;
let teacherId: string;
let failOn: RegExp | null = null;
const ledgers = new Map<string, Before[]>();
const keep = (type: string) => (rows: readonly Before[]) => {
  ledgers.set(type, [...(ledgers.get(type) ?? []), ...rows]);
};

function adapter(client: Pick<Db, "query">) {
  const query = (text: string, values: readonly unknown[]) => {
    if (failOn?.test(text)) throw new Error("끊김");
    return bindPrismaPglite(client).query(text, values);
  };
  const run = (q: Prisma.Sql | TemplateStringsArray, ...values: unknown[]) => {
    const sql = "raw" in q ? Prisma.sql(q, ...values) : q;
    return query(sql.text, sql.values);
  };
  return {
    $queryRaw: run,
    $executeRaw: run,
    $queryRawUnsafe: (text: string, ...values: unknown[]) =>
      query(text, values),
  };
}
const list = async <T>(sql: string, values: unknown[] = []) =>
  (await pg.query<T>(sql, values)).rows;
/** 문항과 메타데이터 한 벌의 지문. 저장 시각만 뺀다. */
const snapshot = async (where = "TRUE") =>
  new Map(
    (
      await list<{ id: string; h: string }>(
        `SELECT p.id::text AS id, md5((to_jsonb(p) - 'updated_at')::text
           || coalesce((to_jsonb(m) - 'updated_at')::text, '')) AS h
         FROM problem p LEFT JOIN problem_metadata m ON m.problem_id = p.id
         WHERE ${where} ORDER BY p.id`,
      )
    ).map((r) => [r.id, r.h]),
  );
/** 저장된 글만의 지문 */
const texts = () =>
  list(`SELECT id::text, md5(row(external_id, family_key, unit_id, content, answer, solution,
      figure_svg, question_type, problem_type, problem_code)::text) AS h
    FROM problem WHERE external_id LIKE 'engine-high:high-gap-20261222|%' ORDER BY id`);

beforeAll(async () => {
  pg = await openTextbookDb();
  await pg.exec(
    readFileSync(
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "utf8",
    ),
  );
  teacherId = (await insertTeacher(pg)).id;
  const unitIds = new Map(
    [...manifest.stored, ...manifest.rows].map((r) => [
      parseHighExternalId(r.externalId)!.typeKey.split("|")[1]!,
      r.unitId,
    ]),
  );
  const seeded = buildUnitCodePrefixes(CURRICULUM_UNITS)
    .filter((u) => u.grade === "공통수학1")
    .map((u) => ({ ...u, id: unitIds.get(u.section) ?? null }));
  await pg.query(
    `INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix)
     SELECT coalesce(id, gen_random_uuid()), grade, chapter, section, "orderIndex", prefix
     FROM jsonb_to_recordset($1::jsonb) AS u(id uuid, grade text, chapter text, section text, "orderIndex" int, prefix text)`,
    [JSON.stringify(seeded)],
  );
  const units = await list<{ id: string; chapter: string; section: string }>(
    "SELECT id::text, chapter, section FROM unit",
  );
  const old = await replayStored(
    manifest.stored.map((s) => s.externalId),
    units,
  );
  await pg.query(
    `INSERT INTO problem (id, unit_id, external_id, family_key, source, difficulty,
       problem_type, question_type, content, answer, solution, solution_source,
       figure_svg, figure_source, question_group_key, review_status,
       direct_use_allowed, updated_at)
     SELECT c.id, c."unitId", c."externalId", c."familyKey", 'manual',
       c.difficulty::difficulty, c."problemType", c."questionType", c.content, c.answer,
       c.solution, 'original', c."figureSvg",
       CASE WHEN c."figureSvg" IS NOT NULL THEN 'engine' END, c."groupKey", 'approved',
       c.allowed, now()
     FROM jsonb_to_recordset($1::jsonb) AS c(id uuid, "unitId" uuid, "externalId" text,
       "familyKey" text, difficulty text, "problemType" text, "questionType" text,
       content text, answer text, solution text, "figureSvg" text, "groupKey" text, allowed bool)`,
    [
      JSON.stringify(
        manifest.stored.map((s) => ({ ...old.get(s.externalId)!, ...s })),
      ),
    ],
  );
  await pg.query(
    `INSERT INTO problem_metadata (problem_id, content_domain, ability_domain, type_key, provenance, details)
     SELECT id, "contentDomain", "abilityDomain", "typeKey", provenance, details
     FROM jsonb_to_recordset($1::jsonb) AS c(id uuid, "contentDomain" text,
       "abilityDomain" text, "typeKey" text, provenance text, details jsonb)`,
    [
      JSON.stringify(
        manifest.stored.map((s) => ({
          id: s.id,
          ...old.get(s.externalId)!.metadata,
        })),
      ),
    ],
  );
  for (const s of manifest.stored) {
    const o = old.get(s.externalId)!;
    if (
      bodyDigest(o) !== s.rowDigest ||
      metadataDigest(o.metadata) !== s.metadataDigest
    )
      throw new Error(`운영의 행과 다르다: ${s.externalId}`);
  }
  host = {
    ...adapter(pg),
    $transaction: (work: (tx: never) => Promise<unknown>) =>
      pg.transaction((tx) => work(adapter(tx) as never)),
  } as unknown as Host;
}, 180_000);
afterAll(() => pg?.close());

describe("명부", () => {
  it("849행이 엔진의 글 · 개념 등록부 · 형식 · 자체 지문과 맞고 관계가 어긋나지 않는다", async () => {
    expect(manifest.rows).toHaveLength(849);
    expect(manifest.stored).toHaveLength(840);
    expect(relationFaults(manifest)).toEqual([]);
    const faults: string[] = [];
    for (const r of manifest.rows)
      if (r.action === "insert")
        for (const f of await insertFaults(r))
          faults.push(`${r.externalId}: ${f}`);
    expect(faults).toEqual([]);
  }, 120_000);

  it("글 · 난도 · 개념 · 열쇠를 한 곳이라도 바꾼 명부는 걸린다", async () => {
    const at = manifest.rows.findIndex(
      (r) => r.action === "insert" && r.questionType === "객관식",
    );
    const change = async (edit: (r: Manifest["rows"][number]) => void) => {
      const r = structuredClone(manifest.rows[at]!);
      edit(r);
      return insertFaults(r);
    };
    for (const edit of [
      (r) => (r.body!.answer = r.body!.answer === "①" ? "②" : "①"),
      (r) => (r.body!.solution += " "),
      (r) => (r.body!.difficulty = "연산"),
      (r) => (r.body!.unitId = manifest.rows[at + 200]!.id),
      (r) =>
        (r.metadata.details.conceptLinks = [
          { id: "h1-02-17-c1", role: "target" },
        ]),
      (r) => (r.metadata.details.solutionStrategy += "."),
      (r) => (r.groupKey = null),
      (r) => (r.actualFormat = "short_answer"),
    ] as ((r: Manifest["rows"][number]) => void)[])
      expect(await change(edit)).not.toEqual([]);
    const relation = (edit: (m: Manifest) => void) => {
      const m = structuredClone(manifest);
      edit(m);
      return relationFaults(m);
    };
    expect(relation((m) => m.rows.push(m.rows[0]!))).not.toEqual([]);
    expect(relation((m) => (m.rows[at]!.replaces = []))).not.toEqual([]);
    expect(
      relation((m) => {
        const id = m.rows[at]!.replaces[0];
        m.stored.find((s) => s.externalId === id)!.allowed = true;
      }),
    ).not.toEqual([]);
  }, 60_000);
});

describe("멈추는 자리", () => {
  /** 트리거를 거치지 않고 바꿨다가 그대로 되돌린다. */
  async function tampered(
    change: string,
    restore: string,
    run: () => Promise<unknown>,
  ) {
    const start = await snapshot();
    const exec = (sql: string) =>
      pg.exec(`SET session_replication_role = replica; ${sql};
        SET session_replication_role = DEFAULT;`);
    await exec(change);
    const changed = await snapshot();
    try {
      await run();
      expect(await snapshot()).toEqual(changed);
    } finally {
      await exec(restore);
    }
    expect(await snapshot()).toEqual(start);
  }
  // 되살리는 행 · 난도만 고치는 행 · 새 판 · 잠긴 옛 행이 한 유형에 다 있다.
  const type = types.find((t) =>
    (["metadata", "difficulty", "insert"] as const).every((a) =>
      manifest.rows.some((r) => r.type === t && r.action === a),
    ),
  )!;
  const rowOf = (action: string) =>
    manifest.rows.find((r) => r.type === type && r.action === action)!;
  const attempt = (written = keep("버림")) =>
    writeType(host, manifest, type, written);

  it("본문 · 메타데이터 · 잠금 · 묶음 가운데 하나라도 명부와 다르면 쓰지 않는다", async () => {
    const meta = rowOf("metadata").id;
    const retired = manifest.stored.find(
      (s) => s.externalId === rowOf("insert").replaces[0],
    )!.id;
    for (const [table, column, value, id] of [
      ["problem", "solution", "solution || ' '", meta],
      ["problem", "answer", "answer || ' '", meta],
      ["problem", "figure_svg", "'<svg/>'", meta],
      ["problem", "direct_use_allowed", "NOT direct_use_allowed", meta],
      ["problem", "question_group_key", "NULL", meta],
      ["problem", "review_status", "'pending'", meta],
      ["problem", "direct_use_allowed", "true", retired],
      ["problem", "content", "content || ' '", retired],
      ["problem_metadata", "type_key", "'다른 유형'", meta],
      ["problem_metadata", "details", `details || '{"x":1}'`, meta],
    ] as const) {
      const key = table === "problem" ? "id" : "problem_id";
      await pg.exec(
        `DROP TABLE IF EXISTS kept; CREATE TABLE kept AS SELECT ${column} AS v FROM ${table} WHERE ${key} = '${id}'`,
      );
      await tampered(
        `UPDATE ${table} SET ${column} = ${value} WHERE ${key} = '${id}'`,
        `UPDATE ${table} SET ${column} = (SELECT v FROM kept) WHERE ${key} = '${id}'`,
        () => expect(attempt(), column).rejects.toThrow(/상태|옛 행/),
      );
    }
  }, 60_000);

  it("명부 밖에 발문이 같은 문항이 있으면 멈춘다", async () => {
    const body = rowOf("insert").body!;
    const id = "00000000-0000-4000-8000-00000000000a";
    await pg.query(
      `INSERT INTO problem (id, unit_id, source, difficulty, problem_type, content, answer, review_status, updated_at)
       SELECT $1, id, 'manual', '기본', '계산', $2, '$1$', 'approved', now() FROM unit WHERE id <> $3 LIMIT 1`,
      [id, stem(body.content), body.unitId],
    );
    await expect(attempt()).rejects.toThrow("겹치는 문항");
    await pg.query("DELETE FROM problem WHERE id = $1", [id]);
  });

  it("쓰인 기록이 있는 행의 난도는 고치지 않는다", async () => {
    const id = rowOf("difficulty").id;
    await pg.query(
      `INSERT INTO basket_item (id, user_id, problem_id, order_index) VALUES (gen_random_uuid(), $1, $2, 1)`,
      [teacherId, id],
    );
    const before = await snapshot();
    await expect(attempt()).rejects.toThrow("쓰인 기록");
    expect(await snapshot()).toEqual(before);
    await pg.query("DELETE FROM basket_item WHERE problem_id = $1", [id]);
  });

  it("원장이나 어느 문장에서 끊겨도 처음 그대로다", async () => {
    const before = await snapshot();
    await expect(
      attempt(() => {
        throw new Error("원장을 못 썼다");
      }),
    ).rejects.toThrow("원장");
    expect(await snapshot()).toEqual(before);
    for (const at of [
      /UPDATE public\.problem SET difficulty/,
      /SET question_group_key/,
      /DELETE FROM public\.problem_metadata/,
      /INSERT INTO public\.problem \(/,
      /INSERT INTO public\.problem_metadata/,
    ]) {
      failOn = at;
      await expect(attempt(), String(at)).rejects.toThrow("끊김");
      failOn = null;
      expect(await snapshot(), String(at)).toEqual(before);
    }
  });

  it("쓰기 전이거나 승인이 끊기면 열리지 않는다", async () => {
    await expect(releaseType(host, manifest, type)).rejects.toThrow(
      "아직 쓰지 않은",
    );
    const locks = `SELECT id::text, direct_use_allowed, review_status::text FROM problem
      WHERE external_id LIKE 'engine-high:%' AND direct_use_allowed AND review_status = 'approved' ORDER BY id`;
    const before = await list(locks);
    await writeType(host, manifest, type, keep(type));
    expect(await list(locks)).toEqual(before);
    failOn = /SET direct_use_allowed = true/;
    await expect(releaseType(host, manifest, type)).rejects.toThrow("끊김");
    failOn = null;
    expect(await list(locks)).toEqual(before);
    // 쓴 뒤에 새 행이 바뀌어도 승인하지 않는다.
    const fresh = rowOf("insert").id;
    await tampered(
      `UPDATE problem SET answer = answer || ' ' WHERE id = '${fresh}'`,
      `UPDATE problem SET answer = left(answer, -1) WHERE id = '${fresh}'`,
      () => expect(releaseType(host, manifest, type)).rejects.toThrow("상태"),
    );
  });
});

describe("적재와 복구", () => {
  it("전 유형을 싣고 열며, 글과 잠긴 옛 행은 그대로고, 다시 돌려도 바뀌지 않는다", async () => {
    const retired = manifest.stored.filter(
      (s) => !manifest.rows.some((r) => r.id === s.id),
    );
    expect(retired).toHaveLength(418);
    const retiredWhere = `p.id = ANY('{${retired.map((r) => r.id).join(",")}}'::uuid[])`;
    const text = await texts();
    const locked = await snapshot(retiredWhere);
    for (const t of types) await writeType(host, manifest, t, keep(t));
    const total = { opened: 0, questions: 0 };
    for (const t of types) {
      const r = await releaseType(host, manifest, t);
      total.opened += r.opened;
      total.questions += r.questions;
    }
    // 잠긴 279행을 열고 새 427행을 승인한다. 처음부터 열려 있던 143행은 메타데이터만 바뀐다.
    expect(total).toEqual({ opened: 279 + 427, questions: 435 });
    expect(await texts()).toEqual(text);
    expect(await snapshot(retiredWhere)).toEqual(locked);
    expect([...ledgers.values()].flat().filter((b) => b.metadata)).not.toEqual(
      [],
    );

    const done = await snapshot();
    for (const t of types) {
      expect(await writeType(host, manifest, t, keep(t))).toEqual({
        recovered: 0,
        inserted: 0,
      });
      expect((await releaseType(host, manifest, t)).opened).toBe(0);
      expect(await inspectType(host, manifest, t)).toEqual({
        toRecover: 0,
        toInsert: 0,
        toOpen: 0,
      });
    }
    expect(await snapshot()).toEqual(done);
  }, 240_000);

  it("Prisma 판과 SQL 판이 같은 849행을 인정하고, 그 행들은 자체 지문이 맞는다", async () => {
    const { where, sql } = engineProvenanceWith(
      manifest.rows.map(allowlistEntry),
    );
    const eligible = questionPredicateSql(problemEligibleWhere());
    const ids = async (text: string, values: unknown[] = []) =>
      (
        await list<{ x: string }>(
          `SELECT p.external_id AS x FROM problem p WHERE ${text} ORDER BY p.external_id`,
          values,
        )
      ).map((r) => r.x);
    const expected = manifest.rows.map((r) => r.externalId).sort();
    const compiled = questionPredicateSql(where);
    expect((await ids(sql)).sort()).toEqual(expected);
    expect((await ids(compiled.text, compiled.values)).sort()).toEqual(
      expected,
    );
    // 출제 후보가 되는 행도 정확히 849행이다. 잠긴 옛 행은 없다.
    expect((await ids(eligible.text, eligible.values)).sort()).toEqual(
      expected,
    );
    // 운영 목록이 비어 있는 동안 교재는 한 행도 고르지 않는다.
    expect(await ids(ENGINE_PROBLEM_SQL)).toEqual([]);
    expect(await ids(TEXTBOOK_BANK_ROW_SQL)).toEqual([]);

    const rows = await list<
      Body & { groupKey: string | null; metadata: ProblemMetadata }
    >(`SELECT p.external_id AS "externalId", p.family_key AS "familyKey", p.unit_id::text AS "unitId",
        u.grade, u.section, p.difficulty::text AS difficulty, p.problem_type AS "problemType",
        p.question_type AS "questionType", p.content, p.answer, p.solution,
        p.figure_svg AS "figureSvg", p.question_group_key AS "groupKey",
        jsonb_build_object('schemaVersion', m.schema_version, 'contentDomain', m.content_domain,
          'abilityDomain', m.ability_domain, 'typeKey', m.type_key, 'provenance', m.provenance,
          'details', m.details) AS metadata
      FROM problem p JOIN unit u ON u.id = p.unit_id JOIN problem_metadata m ON m.problem_id = p.id
      WHERE ${sql}`);
    expect(
      rows.filter(
        (r) =>
          r.metadata.details.approvalKey !==
          approvalKeyOf(r, r.groupKey, r.metadata),
      ),
    ).toEqual([]);

    // 다섯 칸과 근거 메타데이터 가운데 하나만 달라도 두 판이 함께 자격을 거둔다.
    const id = manifest.rows.find((r) => r.action === "insert")!;
    for (const change of [
      "UPDATE problem SET difficulty = '연산' WHERE id = $1",
      "UPDATE problem SET family_key = family_key || 'x' WHERE id = $1",
      "UPDATE problem SET question_type = '서술형' WHERE id = $1",
      "UPDATE problem SET unit_id = (SELECT u.id FROM unit u WHERE u.id <> unit_id LIMIT 1) WHERE id = $1",
      "UPDATE problem_metadata SET provenance = 'ai' WHERE problem_id = $1",
      "UPDATE problem SET solution = solution || ' ' WHERE id = $1",
    ])
      await pg
        .transaction(async (tx) => {
          await tx.query(change, [id.id]);
          for (const [text, values] of [
            [sql, []],
            [compiled.text, compiled.values],
          ] as const) {
            const { rows: left } = await tx.query(
              `SELECT 1 FROM problem p WHERE p.external_id = '${id.externalId}' AND ${text}`,
              [...values],
            );
            expect(left, change).toEqual([]);
          }
          throw new Error("되돌린다");
        })
        .catch((e: Error) => expect(e.message).toBe("되돌린다"));
  }, 60_000);

  it("빼고 되돌리면 옛 840행이 처음과 같고, 새 행은 검수 대기로 남는다", async () => {
    for (const t of types) {
      await withdrawType(host, manifest, t);
      await revertType(host, manifest, t, ledgers.get(t) ?? []);
    }
    const left = await list<Record<string, unknown>>(
      `SELECT p.id::text AS id, p.external_id AS "externalId", p.unit_id::text AS "unitId",
         p.difficulty::text AS difficulty, p.direct_use_allowed AS allowed, p.question_group_key AS "groupKey"
       FROM problem p WHERE p.external_id LIKE 'engine-high:high-gap-20261222|%' ORDER BY p.external_id`,
    );
    expect(left).toEqual(
      [...manifest.stored]
        .sort((a, b) => (a.externalId < b.externalId ? -1 : 1))
        .map(({ id, externalId, unitId, difficulty, allowed, groupKey }) => ({
          id,
          externalId,
          unitId,
          difficulty,
          allowed,
          groupKey,
        })),
    );
    const [n] = await list<{ pending: number; meta: number }>(
      `SELECT count(*) FILTER (WHERE external_id LIKE '%high-gap-r2-%' AND review_status = 'pending')::int AS pending,
         (SELECT count(*)::int FROM problem_metadata) AS meta FROM problem`,
    );
    expect(n).toEqual({ pending: 427, meta: 840 + 427 });
    // 되돌린 뒤에도 다시 실을 수 있다.
    for (const t of types) await writeType(host, manifest, t, keep(t));
  }, 240_000);
});
