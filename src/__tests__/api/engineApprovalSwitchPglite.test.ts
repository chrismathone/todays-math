// @vitest-environment node
/**
 * 지금 승인된 고등 엔진 문항을 승인 표로 옮겨, 옛 정확 목록과 새 표가 같은 문항을 고르는지 전수로 견준다.
 * 회복 849행과 원작 명부 전체를 실제 채택 도구로 넣은 메모리 PostgreSQL이다. 운영 DB는 부르지 않는다.
 */
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/db", () => ({
  get db() {
    return state.client;
  },
}));

import { compare } from "../../../scripts/qa/engine-approval/compare";
import {
  approve,
  plan,
  wantedOf,
  type Host as ApprovalHost,
} from "../../../scripts/qa/engine-approval/rows";
import {
  releaseType,
  typesOf,
  writeType,
} from "../../../scripts/qa/high-gap-audit/adoption/store";
import { readItemManifest } from "../../../scripts/qa/high-items/adoption/entries";
import { retiredOf } from "../../../scripts/qa/high-items/adoption/published";
import {
  replayBatch,
  type ItemManifest,
} from "../../../scripts/qa/high-items/adoption/manifest";
import {
  releaseBatch,
  revertBatch,
  writeBatch,
  type Absent,
  type Host,
} from "../../../scripts/qa/high-items/adoption/store";
import { bankScopePredicateVersion } from "@/lib/bankScopeCounts";
import { OPEN_MANIFESTS } from "@/lib/problem/engineApprovalManifests";
import highItemEntries from "@/lib/problem/highItemEntries.json";
import {
  engineProvenanceFromApprovals,
  engineProvenanceWith,
  LIVE_HIGH_ENGINE_ENTRIES,
} from "@/lib/problem/engineProvenance";
import {
  openHighCommon1World,
  recoveryManifest,
} from "../helpers/highCommon1World";
import { pglitePrisma } from "../helpers/pglitePrisma";
import type { Db } from "../helpers/textbookPglite";

const itemsJson = readItemManifest();
const manifest = JSON.parse(itemsJson) as ItemManifest;
const { batches } = manifest;
/** 명부가 커져도 시험 하나의 제한 시간에 걸리지 않게 차시마다 나누어 돈다. */
const lessons = [...new Set(batches.map((b) => b.lesson))];
const batchesOf = (lesson: string) =>
  batches.filter((b) => b.lesson === lesson);
const recovery = wantedOf(
  "recovery",
  gunzipSync(
    readFileSync("scripts/qa/reports/high-common1-recovery/manifest.json.gz"),
  ).toString("utf8"),
);
const items = wantedOf("items", itemsJson);
const wanted = [...recovery, ...items];
/**
 * 목록의 길이. 고쳐 바꾼 문항의 옛 행도 목록에 있다(되돌릴 때 엔진 문항으로 다시 열린다). 늘린 판(x1)의 올린 묶음도
 * 목록에 있다(`entries.ts --with x1`). 이 DB 에는 두 가지 행이 다 없다 — 늘린 판의 한 바퀴는 `highItemsX1Pglite`.
 */
const X1_LISTED = (
  (highItemEntries.source as { editions?: readonly { rows: number }[] }).editions ?? []
).reduce((n, e) => n + e.rows, 0);
const LISTED = wanted.length + retiredOf(itemsJson).size + X1_LISTED;
const [RECOVERY_SHA, ITEMS_SHA] = [
  recovery[0]!.manifestSha,
  items[0]!.manifestSha,
];
const table = engineProvenanceFromApprovals();
const ledger: Absent[] = [];

let pg: Db;
let client: PrismaClient;
let host: ApprovalHost;

const rows = async <T>(sql: string, values: unknown[] = []) =>
  (await pg.query<T>(sql, values)).rows;
const count = async (from: string) =>
  (await rows<{ n: number }>(`SELECT count(*)::int AS n FROM ${from}`))[0]!.n;

beforeAll(async () => {
  const world = await openHighCommon1World(undefined, batches);
  pg = world.pg;
  client = pglitePrisma(pg, "engine-approval-switch").client;
  state.client = client;
  // 채우는 도구도 운영에서처럼 Prisma 엔진을 지난다.
  host = client as unknown as ApprovalHost;
  for (const type of typesOf(recoveryManifest)) {
    await writeType(world.host, recoveryManifest, type, () => {});
    await releaseType(world.host, recoveryManifest, type);
  }
  await pg.query(
    `INSERT INTO bank_read_revision (id, format_version) VALUES (1, $1)
     ON CONFLICT (id) DO UPDATE SET format_version = $1`,
    [manifest.formatVersion],
  );
}, 240_000);
afterAll(async () => {
  await client?.$disconnect();
  await pg?.close();
});

it.each(lessons)(
  "%s: 명부의 묶음이 검수 대기로 들어간다",
  async (lesson) => {
    for (const b of batchesOf(lesson))
      expect(
        await writeBatch(
          client as unknown as Host,
          manifest,
          b,
          await replayBatch(b),
          (l) => {
            ledger.push(...l);
          },
        ),
      ).toEqual({ created: b.rows.length, existing: 0 });
  },
  120_000,
);

it("승인 전에는 표가 아무 고등 문항도 내지 않고, 차이를 전부 짚는다", async () => {
  const report = await compare(host);
  expect(report).toMatchObject({
    same: false,
    high: wanted.length,
    listed: LISTED,
  });
  expect(report.differences).toHaveLength(wanted.length);
  await expect(
    releaseBatch(client as unknown as Host, manifest, batches[0]!, true),
  ).rejects.toThrow("교재 자격 0/50");
});

it("명부와 다른 행은 까닭과 함께 빠지고, 계획 뒤에 바뀐 행이 있으면 그 거래는 넣지 않는다", async () => {
  const [old, fresh] = [recovery[3]!.externalId, items[10]!.externalId];
  await pg.exec("BEGIN");
  await pg.query(
    "UPDATE problem SET solution = solution || ' ' WHERE external_id = ANY($1)",
    [[old, fresh]],
  );
  await pg.query("DELETE FROM problem WHERE external_id = $1", [
    items[11]!.externalId,
  ]);
  const seen = await plan(host, wanted);
  await pg.exec("ROLLBACK");
  expect(seen.faults.map((f) => f.externalId)).toEqual([old, fresh]);
  expect(seen.faults.every((f) => f.why.length > 0)).toBe(true);
  expect(seen.missing).toEqual([items[11]!.externalId]);
  expect(seen.ready).toHaveLength(wanted.length - 3);

  const { ready } = await plan(host, recovery.slice(0, 20));
  expect(ready).toHaveLength(20);
  const id = ready[7]!.problemId;
  await pg.query("CREATE TEMP TABLE kept_problem AS SELECT * FROM problem");
  await pg.query(
    "CREATE TEMP TABLE kept_metadata AS SELECT * FROM problem_metadata",
  );
  await pg.query("UPDATE problem SET answer = answer || ' ' WHERE id = $1", [
    id,
  ]);
  await expect(approve(host, ready)).rejects.toThrow("바뀐 문항이 있다");
  expect(await count("problem_engine_approval")).toBe(0);
  // 글을 되돌리면 트리거가 묶음 열쇠와 형식 칸과 메타데이터를 비운다. 그 칸을 차례로 다시 채운다.
  for (const columns of [
    ["answer"],
    ["question_group_key"],
    ["actual_format", "actual_format_version", "actual_format_digest"],
  ])
    await pg.query(
      `UPDATE problem p SET ${columns.map((c) => `${c} = k.${c}`).join(", ")}
       FROM kept_problem k WHERE k.id = p.id AND p.id = $1`,
      [id],
    );
  await pg.query(
    `INSERT INTO problem_metadata SELECT * FROM kept_metadata WHERE problem_id = $1`,
    [id],
  );
  await pg.exec("DROP TABLE kept_problem, kept_metadata");
}, 240_000);

it("그림이 있는 문항은 그림이나 그림 출처가 바뀌면 빠진다", async () => {
  const [drawn] = await rows<{ externalId: string }>(
    `SELECT external_id AS "externalId" FROM problem
     WHERE figure_svg IS NOT NULL AND external_id = ANY($1) ORDER BY external_id LIMIT 1`,
    [items.map((w) => w.externalId)],
  );
  const want = items.filter((w) => w.externalId === drawn!.externalId);
  expect(want).toHaveLength(1);
  expect((await plan(host, want)).ready).toHaveLength(1);
  for (const change of [
    "figure_source = NULL",
    "figure_svg = figure_svg || ' '",
  ]) {
    await pg.exec("BEGIN");
    await pg.query(`UPDATE problem SET ${change} WHERE external_id = $1`, [
      drawn!.externalId,
    ]);
    const seen = await plan(host, want);
    await pg.exec("ROLLBACK");
    expect(seen.ready).toEqual([]);
    expect(seen.faults).toHaveLength(1);
  }
}, 240_000);

it("명부의 모든 행을 채우고, 다시 돌리면 0행이며, 목록과 표가 고르는 문항이 같다", async () => {
  const before = await rows(
    "SELECT md5(string_agg(p::text, '' ORDER BY p.id)) AS hash FROM problem p",
  );
  const first = await plan(host, wanted);
  expect({ ...first, ready: first.ready.length }).toEqual({
    existing: 0,
    ready: wanted.length,
    missing: [],
    faults: [],
  });
  const done: string[] = [];
  expect(
    await approve(host, first.ready, (made) => {
      done.push(...made.map((m) => m.externalId));
    }),
  ).toBe(wanted.length);
  expect(new Set(done).size).toBe(wanted.length);
  // 옛 계획을 그대로 다시 넣어도, 새로 계획해도 늘지 않는다.
  expect(await approve(host, first.ready)).toBe(0);
  const again = await plan(host, wanted);
  expect(again).toMatchObject({
    existing: wanted.length,
    ready: [],
    faults: [],
  });
  expect(await count("problem_engine_approval")).toBe(wanted.length);
  expect(
    await rows(
      "SELECT md5(string_agg(p::text, '' ORDER BY p.id)) AS hash FROM problem p",
    ),
  ).toEqual(before);

  const report = await compare(host);
  expect(report).toMatchObject({
    same: true,
    high: wanted.length,
    listed: LISTED,
    closed: [],
    differences: [],
  });
  expect(LIVE_HIGH_ENGINE_ENTRIES).toHaveLength(LISTED);
  // Prisma 엔진이 실제로 만든 문장도 같은 문항을 고른다.
  const picked = async (where: object) =>
    (
      await client.problem.findMany({
        where,
        select: { id: true },
        orderBy: { id: "asc" },
      })
    ).map((r) => r.id);
  const viaTable = await picked(table.where);
  expect(viaTable).toHaveLength(report.selected.tableSql!);
  expect(viaTable).toEqual(
    await picked(engineProvenanceWith(LIVE_HIGH_ENGINE_ENTRIES).where),
  );
}, 600_000);

it("원작 명부가 커져 지문이 바뀌어도, 먼저 승인된 행은 옛 지문으로 남고 다시 넣지 않는다", async () => {
  const grown = items.map((w) => ({ ...w, manifestSha: "c".repeat(64) }));
  expect(await plan(host, grown)).toMatchObject({
    existing: items.length,
    ready: [],
  });
}, 240_000);

it("표에 있어도 지문을 배포하지 않은 명부의 문항은 출제되지 않는다", async () => {
  const onlyRecovery = await compare(host, undefined, [RECOVERY_SHA]);
  expect(onlyRecovery.same).toBe(false);
  expect(onlyRecovery.closed).toEqual([{ sha: ITEMS_SHA, rows: items.length }]);
  expect(onlyRecovery.differences).toHaveLength(items.length);
  const none = engineProvenanceFromApprovals([]);
  expect(await count(`problem p WHERE ${none.sql}`)).toBe(
    await count(`problem p WHERE ${engineProvenanceWith([]).sql}`),
  );
  expect(await client.problem.count({ where: none.where })).toBe(
    await client.problem.count({ where: engineProvenanceWith([]).where }),
  );
}, 240_000);

it("채운 뒤에는 표의 자격으로 공개되고, 쓰이지 않은 검수 대기 묶음은 승인과 함께 되돌려진다", async () => {
  const h = client as unknown as Host;
  expect(await releaseBatch(h, manifest, batches[0]!, true)).toEqual({
    opened: 50,
    rows: 50,
  });
  expect(await revertBatch(h, batches[1]!, ledger)).toEqual({
    removed: 50,
    kept: 0,
  });
  expect(await count("problem_engine_approval")).toBe(wanted.length - 50);
}, 240_000);

it("미리 센 범위 수가 승인 표를 보는 조건을 받아들이고, 다른 칸은 거절한다", () => {
  expect(bankScopePredicateVersion(table.where)).toMatch(/^v1:/);
  expect(bankScopePredicateVersion(table.where)).not.toBe(
    bankScopePredicateVersion(engineProvenanceWith([]).where),
  );
  expect(() =>
    bankScopePredicateVersion({ engineApproval: { rowDigest: "x" } }),
  ).toThrow();
});

it("지금 목록의 두 명부가 공개 지문에 모두 들어 있다", () => {
  const open = OPEN_MANIFESTS.map((m) => m.sha256);
  expect(new Set(open).size).toBe(open.length);
  expect(open).toEqual(expect.arrayContaining([RECOVERY_SHA, ITEMS_SHA]));
});
