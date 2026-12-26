// @vitest-environment node
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Prisma, type PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  readWanted,
  SOURCES,
  approve,
  plan,
  type Host,
} from "../../../scripts/qa/engine-approval/rows";
import { replayStored } from "../../../scripts/qa/high-gap-audit/adoption/stored";
import {
  common1Survey,
  fillCommon1,
} from "../../../scripts/qa/high-gap-audit/common1/format";
import { loadedCommon1 } from "../../../scripts/qa/high-gap-audit/common1/manifest";
import type { OpenManifest } from "../../../scripts/qa/high-gap-audit/open/manifest";
import { parseHighExternalId } from "@/lib/high/loadKey";
import { pairedRows } from "../../../scripts/qa/high-gap-audit/common1/pairs";
import { OPEN_MANIFESTS } from "@/lib/problem/engineApprovalManifests";
import { engineProvenanceFromApprovals } from "@/lib/problem/engineProvenance";
import { openHighCommon1World } from "../helpers/highCommon1World";
import { pglitePrisma } from "../helpers/pglitePrisma";
import type { Db } from "../helpers/textbookPglite";

const manifest = JSON.parse(
  gunzipSync(readFileSync(SOURCES.gap1)).toString("utf8"),
) as OpenManifest;
const wanted = readWanted("gap1");
const ids = loadedCommon1();
const sha = wanted[0]!.manifestSha;
const version = manifest.formatVersion;
let pg: Db;
let client: PrismaClient;
let host: Host;
const log: unknown[] = [];
const fill = () =>
  client.$transaction(
    (tx) => fillCommon1(tx, wanted, version, (entry) => log.push(entry)),
    { timeout: 60000 },
  );

beforeAll(async () => {
  const world = await openHighCommon1World(
    undefined,
    wanted.map((w) => ({
      section: parseHighExternalId(w.externalId)!.typeKey.split("|")[1]!,
      unitId: w.unitId,
    })),
  );
  pg = world.pg;
  client = pglitePrisma(pg, "high-gap-common1").client;
  host = client as unknown as Host;
  const { rows: units } = await pg.query<{
    id: string;
    chapter: string;
    section: string;
  }>("SELECT id::text, chapter, section FROM unit");
  const made = await replayStored([...ids.keys()], units);
  const data = pairedRows(made, ids).map((r) => ({ ...r, ...r.metadata }));
  await pg.query(
    `INSERT INTO problem (id, unit_id, external_id, family_key, source, difficulty,
      problem_type, question_type, content, answer, solution, solution_source,
      figure_svg, figure_source, question_group_key, review_status, direct_use_allowed, updated_at)
     SELECT c.id, c."unitId", c."externalId", c."familyKey", 'manual',
       c.difficulty::difficulty, c."problemType", c."questionType", c.content, c.answer,
       c.solution, 'none', c."figureSvg",
       CASE WHEN c."figureSvg" IS NOT NULL THEN 'engine' END, c."groupKey", 'approved' , true, now()
     FROM jsonb_to_recordset($1::jsonb) AS c(id uuid, "unitId" uuid, "externalId" text,
       "familyKey" text, difficulty text, "problemType" text, "questionType" text,
       content text, answer text, solution text, "figureSvg" text, "groupKey" text)`,
    [JSON.stringify(data)],
  );
  await pg.query(
    `INSERT INTO problem_metadata (problem_id, content_domain, ability_domain, type_key, provenance, details)
     SELECT id, "contentDomain", "abilityDomain", "typeKey", provenance, details
     FROM jsonb_to_recordset($1::jsonb) AS c(id uuid, "contentDomain" text,
       "abilityDomain" text, "typeKey" text, provenance text, details jsonb)`,
    [JSON.stringify(data)],
  );
}, 120000);

afterAll(async () => {
  await client?.$disconnect();
  await pg?.close();
});

it("해설만 바뀌거나 형식 세 칸에 다른 값이 있으면 전부 멈춘다", async () => {
  const id = ids.get(wanted[0]!.externalId);
  const attempt = (change: Prisma.Sql) =>
    client.$transaction(async (tx) => {
      await tx.$executeRaw(change);
      return fillCommon1(tx, wanted, version, (entry) => log.push(entry));
    });
  await expect(
    attempt(
      Prisma.sql`UPDATE problem SET solution = solution || ' ' WHERE id = ${id}::uuid`,
    ),
  ).rejects.toThrow("행 지문");
  await expect(
    attempt(
      Prisma.sql`UPDATE problem SET actual_format_version = '다른 판', actual_format = 'multiple_choice', actual_format_digest = repeat('0',64) WHERE id = ${id}::uuid`,
    ),
  ).rejects.toThrow("이미 값");
  expect(log).toHaveLength(0);
});

it("형식 채우기와 승인 표 넣기를 두 번씩 돌려도 각각 260행만 쓰고 지문을 공개하면 엔진 문항이 된다", async () => {
  const count = async (shas?: string[]) => {
    const predicate = engineProvenanceFromApprovals(shas);
    const { rows } = await pg.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM problem p WHERE p.id = ANY($1::uuid[]) AND ${predicate.sql}`,
      [[...ids.values()]],
    );
    return rows[0]!.n;
  };
  const before = await common1Survey(client, wanted, version);
  expect(before.faults.slice(0, 2)).toEqual([]);
  expect(before.todo).toHaveLength(260);
  expect(await fill()).toBe(260);
  expect(await fill()).toBe(0);
  // 200행씩 나누어 쓰므로 기록은 두 줄이다. 260행이 한 번씩만 적힌다.
  const logged = (log as { entries: { id: string }[] }[]).map((l) => l.entries);
  expect(logged.map((e) => e.length)).toEqual([200, 60]);
  expect(new Set(logged.flat().map((e) => e.id)).size).toBe(260);
  expect(await count()).toBe(0);
  const now = await plan(host, wanted);
  expect(now.faults).toEqual([]);
  expect(now.ready).toHaveLength(260);
  expect(await approve(host, now.ready)).toBe(260);
  const again = await plan(host, wanted);
  expect(again.existing).toBe(260);
  expect(await approve(host, again.ready)).toBe(0);
  expect(
    await count(OPEN_MANIFESTS.map((m) => m.sha256).filter((s) => s !== sha)),
  ).toBe(0);
  expect(await count()).toBe(260);
}, 120000);
