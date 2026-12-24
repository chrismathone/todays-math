// @vitest-environment node
/**
 * 새 판의 행을 넣고 승인하는 길을 메모리 PostgreSQL 에서 끝까지 돈다. 기하만 쓴다(과목 하나가 한 거래이다).
 * 운영 DB 는 부르지 않는다.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  approve,
  plan,
  wantedOf,
  type Host as ApprovalHost,
} from "../../../scripts/qa/engine-approval/rows";
import {
  insertRows,
  type Host,
} from "../../../scripts/qa/high-gap-audit/adoption/store";
import { insertPlan } from "../../../scripts/qa/high-gap-audit/five/insert";
import {
  FIVE_PATH,
  type FiveManifest,
  isNew,
} from "../../../scripts/qa/high-gap-audit/five/manifest";
import { openHighCommon1World } from "../helpers/highCommon1World";
import { pglitePrisma } from "../helpers/pglitePrisma";
import type { Db } from "../helpers/textbookPglite";

const all = JSON.parse(
  gunzipSync(readFileSync(FIVE_PATH)).toString("utf8"),
) as FiveManifest;
const GRADE = "기하";
/** 저장된 행이 없는 묶음만 쓴다. 저장된 짝에 붙는 행은 따로 본다. */
const pairs = new Map<string, number>();
for (const r of all.rows)
  if (isNew(r) && r.groupKey)
    pairs.set(r.groupKey, (pairs.get(r.groupKey) ?? 0) + 1);
const rows = all.rows
  .filter(isNew)
  .filter(
    (r) => r.grade === GRADE && (!r.groupKey || pairs.get(r.groupKey) === 2),
  );
const manifest: FiveManifest = { ...all, rows };

let pg: Db;
let client: PrismaClient;
let host: Host;

beforeAll(async () => {
  const world = await openHighCommon1World();
  pg = world.pg;
  client = pglitePrisma(pg, "high-gap-five").client;
  host = client as unknown as Host;
  const units = [
    ...new Map(
      rows.map((r) => [
        r.unitId,
        { id: r.unitId, chapter: r.body.chapter, section: r.body.section },
      ]),
    ).values(),
  ];
  await pg.query(
    `INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix)
     SELECT id, $2, chapter, section, 9000 + row_number() over (), 'HGE' || (9000 + row_number() over ())::text
     FROM jsonb_to_recordset($1::jsonb) AS u(id uuid, chapter text, section text)`,
    [JSON.stringify(units), GRADE],
  );
}, 120_000);
afterAll(async () => {
  await client?.$disconnect();
  await pg?.close();
});

it("새 행을 넣고 승인하면 명부의 지문과 같고, 다시 돌리면 0행이다", async () => {
  expect(rows.length).toBeGreaterThan(20);
  const before = await insertPlan(host, manifest, GRADE);
  expect(before.faults).toEqual([]);
  expect(before.missing).toHaveLength(rows.length);

  await host.$transaction(
    (tx) => insertRows(tx, before.missing, all.formatVersion, "approved"),
    { timeout: 60_000 },
  );
  const after = await insertPlan(host, manifest, GRADE);
  expect(after).toEqual({
    existing: rows.length,
    missing: [],
    faults: [],
  });

  // DB 에서 되읽은 글 · 그림 · 형식 · 메타데이터 · 묶음 열쇠로 지문을 다시 센다.
  const wanted = wantedOf("five", JSON.stringify(manifest));
  const found = await plan(host, wanted);
  expect(found.faults).toEqual([]);
  expect(found.ready).toHaveLength(rows.length);
  expect(await approve(client as unknown as ApprovalHost, found.ready)).toBe(
    rows.length,
  );
  expect((await plan(host, wanted)).existing).toBe(rows.length);
}, 120_000);

it("짝을 못 찾는 묶음 열쇠와 차시가 다른 행은 넣지 않는다", async () => {
  const [a] = rows;
  const faultsOf = async (row: typeof a) =>
    (await insertPlan(host, { ...manifest, rows: [row!] }, GRADE)).faults;
  expect(await faultsOf({ ...a!, groupKey: "q:v1:없는묶음" })).not.toEqual([]);
  expect(
    await faultsOf({
      ...a!,
      groupKey: null,
      body: { ...a!.body, section: "다른 차시" },
    }),
  ).not.toEqual([]);
  expect(
    await faultsOf({
      ...a!,
      groupKey: null,
      id: "00000000-0000-4000-8000-000000000009",
    }),
  ).not.toEqual([]);
});
