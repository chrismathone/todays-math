/**
 * 공통수학1 회복 직전의 운영을 PGlite 에 세운다: 옛 840행을 엔진으로 다시 만들어 운영의 ID · 잠금 · 묶음 열쇠와
 * 함께 넣고, 트리거가 전부 선 상태로 돌려준다. 회복 시험과 출제 연결 시험이 같이 쓴다.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Prisma } from "@prisma/client";

import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import {
  bodyDigest,
  metadataDigest,
  type Manifest,
} from "../../../scripts/qa/high-gap-audit/adoption/manifest";
import { replayStored } from "../../../scripts/qa/high-gap-audit/adoption/stored";
import type { Host } from "../../../scripts/qa/high-gap-audit/adoption/store";
import { parseHighExternalId } from "@/lib/high/loadKey";
import { classifyFormat } from "@/lib/problem/provenance";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { bindPrismaPglite } from "./prismaPglite";
import { type Db, openTextbookDb } from "./textbookPglite";
import { insertTeacher } from "./textbookServerWorld";

export const recoveryManifest = JSON.parse(
  gunzipSync(
    readFileSync("scripts/qa/reports/high-common1-recovery/manifest.json.gz"),
  ).toString("utf8"),
) as Manifest;
const manifest = recoveryManifest;

/** `failOn()` 이 맞는 문장에서 끊는다. */
export async function openHighCommon1World(
  failOn: () => RegExp | null = () => null,
  /** 회복 명부에 없는 차시의 운영 단원 ID */
  extraUnits: readonly { section: string; unitId: string }[] = [],
) {
  function adapter(client: Pick<Db, "query">) {
    const query = (text: string, values: readonly unknown[]) => {
      if (failOn()?.test(text)) throw new Error("끊김");
      return bindPrismaPglite(client).query(text, values);
    };
    const run = (
      q: Prisma.Sql | TemplateStringsArray,
      ...values: unknown[]
    ) => {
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
  const pg = await openTextbookDb();
  await pg.exec(
    readFileSync(
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "utf8",
    ),
  );
  const teacher = await insertTeacher(pg);
  const unitIds = new Map(
    [...manifest.stored, ...manifest.rows].map((r) => [
      parseHighExternalId(r.externalId)!.typeKey.split("|")[1]!,
      r.unitId,
    ]),
  );
  for (const { section, unitId } of extraUnits) {
    if ((unitIds.get(section) ?? unitId) !== unitId)
      throw new Error(`두 명부의 단원이 다르다: ${section}`);
    unitIds.set(section, unitId);
  }
  const seeded = buildUnitCodePrefixes(CURRICULUM_UNITS)
    .filter((u) => u.grade === "공통수학1")
    .map((u) => ({ ...u, id: unitIds.get(u.section) ?? null }));
  await pg.query(
    `INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix)
     SELECT coalesce(id, gen_random_uuid()), grade, chapter, section, "orderIndex", prefix
     FROM jsonb_to_recordset($1::jsonb) AS u(id uuid, grade text, chapter text, section text, "orderIndex" int, prefix text)`,
    [JSON.stringify(seeded)],
  );
  const { rows: units } = await pg.query<{
    id: string;
    chapter: string;
    section: string;
  }>("SELECT id::text, chapter, section FROM unit");
  const old = await replayStored(
    manifest.stored.map((s) => s.externalId),
    units,
  );
  await pg.query(
    `INSERT INTO problem (id, unit_id, external_id, family_key, source, difficulty,
       problem_type, question_type, content, answer, solution, solution_source,
       figure_svg, figure_source, question_group_key, review_status,
       direct_use_allowed, actual_format, actual_format_version, actual_format_digest, updated_at)
     SELECT c.id, c."unitId", c."externalId", c."familyKey", 'manual',
       c.difficulty::difficulty, c."problemType", c."questionType", c.content, c.answer,
       c.solution, 'original', c."figureSvg",
       CASE WHEN c."figureSvg" IS NOT NULL THEN 'engine' END, c."groupKey", 'approved',
       c.allowed, c.format, c."formatVersion", c."formatDigest", now()
     FROM jsonb_to_recordset($1::jsonb) AS c(id uuid, "unitId" uuid, "externalId" text,
       "familyKey" text, difficulty text, "problemType" text, "questionType" text,
       content text, answer text, solution text, "figureSvg" text, "groupKey" text, allowed bool,
       format text, "formatVersion" text, "formatDigest" text)`,
    [
      JSON.stringify(
        manifest.stored.map((s) => {
          const row = { ...old.get(s.externalId)!, ...s };
          // 운영의 옛 행은 실제 형식이 모두 채워져 있다(2026-12-23 읽기 전용 실측).
          return {
            ...row,
            format: classifyFormat({
              ...row,
              questionGroupKey: s.groupKey,
            } as Parameters<typeof classifyFormat>[0]),
            formatVersion: manifest.formatVersion,
          };
        }),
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
  const host = {
    ...adapter(pg),
    $transaction: (work: (tx: never) => Promise<unknown>) =>
      pg.transaction((tx) => work(adapter(tx) as never)),
  } as unknown as Host;
  return { pg, host, teacher };
}
