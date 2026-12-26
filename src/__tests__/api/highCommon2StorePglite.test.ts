// @vitest-environment node
/**
 * 공통수학2 명부의 묶음을 메모리 PostgreSQL(PGlite)에 넣어 본다. 운영 DB 는 쓰지 않는다. «그림과 같이»뿐이고 수가
 * 그림에만 있는 문항이 한 유형에 여럿이라, 저장 함수가 글만 보면 두 번째 묶음에서 멈춘다(2026-12-26 운영 적재).
 *
 * 평소에는 글이 같은 문항이 든 묶음만 넣는다. `COMMON2_ALL=1/3` 처럼 주면 명부 전체를 셋으로 나눈 첫 몫을 모두 넣는다.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { Prisma } from "@prisma/client";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { bindPrismaPglite } from "../helpers/prismaPglite";
import { type Db, openTextbookDb } from "../helpers/textbookPglite";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

const local = vi.hoisted(() => ({ transaction: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: { $transaction: local.transaction } }));
vi.mock("@/lib/errorLog/record", () => ({ recordErrorLog: vi.fn() }));

import {
  PendingAdoptionConflict,
  storePendingAdoption,
} from "@/lib/examStudy/storePendingAdoption";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import {
  manifestPath,
  replayBatch,
  type Batch,
  type ItemManifest,
} from "../../../scripts/qa/high-items/adoption/manifest";
import { plan, readWanted } from "../../../scripts/qa/engine-approval/rows";

const manifest = JSON.parse(
  gunzipSync(readFileSync(manifestPath("common2"))).toString(),
) as ItemManifest;
const sameText = (b: Batch) =>
  new Set(b.rows.map((r) => r.textDigest)).size < b.rows.length;
const [part, parts] = (process.env.COMMON2_ALL ?? "").split("/").map(Number);
const batches = parts
  ? manifest.batches.filter((_, i) => i % parts === part! - 1)
  : manifest.batches.filter(sameText);

let pg: Db;
beforeAll(async () => {
  pg = await openTextbookDb();
  await pg.exec(
    readFileSync(
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "utf8",
    ),
  );
  const ids = new Map(manifest.batches.map((b) => [b.section, b.unitId]));
  await pg.query(
    `INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix)
    SELECT id, grade, chapter, section, "orderIndex", prefix
    FROM jsonb_to_recordset($1::jsonb) AS u(id uuid, grade text, chapter text, section text, "orderIndex" int, prefix text)`,
    [
      JSON.stringify(
        buildUnitCodePrefixes(CURRICULUM_UNITS)
          .filter((u) => u.grade === "공통수학2" && ids.has(u.section))
          .map((u) => ({ ...u, id: ids.get(u.section) })),
      ),
    ],
  );
  local.transaction.mockImplementation(
    (run: (tx: unknown) => Promise<unknown>) =>
      pg.transaction((tx) =>
        run({
          $queryRaw: (sql: Prisma.Sql) =>
            bindPrismaPglite(tx).query(sql.text, sql.values),
          $executeRaw: async (sql: Prisma.Sql) => {
            await bindPrismaPglite(tx).query(sql.text, sql.values);
          },
        }),
      ),
  );
}, 120_000);
afterAll(async () => {
  await pg?.close();
});

it("글이 같고 그림만 다른 문항이 든 묶음이 있다", () => {
  expect(manifest.batches.filter(sameText).length).toBeGreaterThan(0);
});

it.each(batches.map((b) => [b.key, b] as const))(
  "%s: 모두 검수 대기로 한 번씩 들어가고 다시 넣어도 그대로다",
  async (_key, batch) => {
    const items = await replayBatch(batch);
    expect(await storePendingAdoption(null, items)).toMatchObject({
      created: batch.rows.length,
      existing: 0,
    });
    expect(await storePendingAdoption(null, items)).toMatchObject({
      created: 0,
      existing: batch.rows.length,
    });
    if (parts) return;
    // 글과 그림이 모두 같으면 이름만 새로운 문항이라 여전히 막는다.
    const twin = items.find((i) => i.figureSvg || i.figureUrls)!;
    await expect(
      storePendingAdoption(null, [
        { ...twin, externalId: `high:${"0".repeat(64)}` },
      ]),
    ).rejects.toBeInstanceOf(PendingAdoptionConflict);
  },
  600_000,
);

it.runIf(!parts)(
  "승인 표 도구는 보기 그림까지 견주고, 그림의 차례가 바뀌면 거절한다",
  async () => {
    const tx = {
      $queryRaw: (sql: Prisma.Sql) =>
        bindPrismaPglite(pg).query(sql.text, sql.values),
    } as unknown as Parameters<typeof plan>[0];
    const wanted = readWanted(
      "common2",
      batches.map((b) => b.key),
    );
    const ids = wanted.map((w) => w.externalId);
    const { rows } = await pg.query<{ id: string }>(
      `SELECT external_id AS id FROM problem
       WHERE cardinality(figure_urls) > 0 AND external_id = ANY($1::text[])`,
      [ids],
    );
    expect(rows.length).toBeGreaterThan(0);
    const before = await plan(tx, wanted);
    expect(before.faults).toEqual([]);
    expect(before.ready).toHaveLength(wanted.length);
    await pg.query(
      `UPDATE problem SET figure_urls = figure_urls[2:5] || figure_urls[1:1] WHERE external_id = $1`,
      [rows[0]!.id],
    );
    expect((await plan(tx, wanted)).faults).toEqual([
      { externalId: rows[0]!.id, why: ["행 지문"] },
    ]);
  },
  120_000,
);
