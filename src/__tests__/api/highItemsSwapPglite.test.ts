// @vitest-environment node
/**
 * 공개한 문항을 한 문항씩 바꾸는 도구(`swap.ts`)를 메모리 PostgreSQL에서 돌린다. 운영 DB는 부르지 않는다.
 *
 * 옛 명부(`published/<옛>.json.gz`)의 묶음 셋을 먼저 공개한 운영을 세운다. 그대로인 행은 지금 코드로 다시 만들고,
 * 옛 행은 고치기 전에 받아 둔 고정본(`<옛>.retired-items.json.gz`)에서 넣는다 — 넣을 때 옛 명부의 지문과 견주므로
 * 고정본이 운영의 글 그대로인지도 여기서 본다. 순서가 틀릴 때 · 끊길 때 · 새 행이 빠질 때 · 되돌릴 때를 본다.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/db", () => ({
  get db() {
    return state.client;
  },
}));

import { approvalInsertSql } from "../../../scripts/qa/engine-approval/rows";
import { readItemManifest } from "../../../scripts/qa/high-items/adoption/entries";
import {
  entriesOf,
  replayBatch,
  type Batch,
  type ItemManifest,
} from "../../../scripts/qa/high-items/adoption/manifest";
import {
  publishedPath,
  readPublished,
  retiredOf,
} from "../../../scripts/qa/high-items/adoption/published";
import {
  inspect,
  releaseBatch,
  writeBatch,
  type Absent,
  type Host,
} from "../../../scripts/qa/high-items/adoption/store";
import {
  addedOf,
  diffManifests,
  retiredRowsOf,
  swapRelease,
  swapRevert,
  swapWithdraw,
  swapWrite,
  type Swap,
  type SwapLine,
} from "../../../scripts/qa/high-items/adoption/swap";
import type { PendingAdoptionItem } from "@/lib/examStudy/storePendingAdoption";
import { OPEN_MANIFESTS } from "@/lib/problem/engineApprovalManifests";
import { openHighCommon1World } from "../helpers/highCommon1World";
import { pglitePrisma } from "../helpers/pglitePrisma";
import type { Db } from "../helpers/textbookPglite";

/** 고쳐 바꾼 문항이 든 옛 명부. 지금 명부보다 앞서 공개한 판이다. */
const OLD = OPEN_MANIFESTS.find((m) => {
  try {
    return readFileSync(
      publishedPath(m.sha256).replace(/\.json\.gz$/, ".retired-items.json.gz"),
    );
  } catch {
    return false;
  }
})!.sha256;
const newJson = readItemManifest();
const oldJson = readPublished(OLD);
const fixture = JSON.parse(
  gunzipSync(
    readFileSync(
      publishedPath(OLD).replace(/\.json\.gz$/, ".retired-items.json.gz"),
    ),
  ).toString("utf8"),
) as { oldSha: string; items: { batch: string; item: PendingAdoptionItem }[] };
const [oldManifest, newManifest] = [oldJson, newJson].map(
  (j) => JSON.parse(j) as ItemManifest,
);
const full = diffManifests(oldJson, newJson);
/** 내용이 바뀐 행 · 해설만 바뀐 행(발문이 옛 행과 같다) · 서술형 채점 기준을 고친 행이 고루 든 묶음 */
const KEYS = ["HC10101/서술형", "HC10102/객관식", "HC10201/서술형"];
const swap: Swap = {
  ...full,
  batches: full.batches.filter((s) => KEYS.includes(s.key)),
};
const ADDED = swap.batches.reduce((n, s) => n + s.added.length, 0);
const RETIRED = swap.batches.reduce((n, s) => n + s.retired.length, 0);
const retired = retiredOf(newJson, [oldJson]);
const made = new Map<string, PendingAdoptionItem[]>();

let pg: Db;
let client: PrismaClient;
let host: Host;
const ledger: SwapLine[] = [];
const keep = (into: SwapLine[] = ledger) => (lines: readonly SwapLine[]) => {
  into.push(...lines);
};

const rows = async <T>(sql: string, values: unknown[] = []) =>
  (await pg.query<T>(sql, values)).rows;
const ids = (bs: readonly Batch[]) =>
  bs.flatMap((b) => b.rows.map((r) => r.externalId));
/** 묶음의 행을 상태별로 센다. */
const statusOf = async (bs: readonly Batch[]) =>
  (
    await rows<{ pending: number; approved: number; n: number }>(
      `SELECT count(*) FILTER (WHERE review_status = 'pending')::int AS pending,
         count(*) FILTER (WHERE review_status = 'approved')::int AS approved,
         count(*)::int AS n
       FROM problem WHERE external_id = ANY($1::text[])`,
      [ids(bs)],
    )
  )[0]!;
const addedBatches = () => swap.batches.map(addedOf);
const retiredBatches = () => swap.batches.map(retiredRowsOf);
/** 바꾸는 묶음 밖의 모든 문항 · 메타데이터 · 승인의 지문 */
const outside = async () =>
  (
    await rows<{ hash: string }>(
      `SELECT md5(string_agg(md5(p::text || coalesce(m::text, '') || coalesce(a::text, '')), '' ORDER BY p.id)) AS hash
       FROM problem p LEFT JOIN problem_metadata m ON m.problem_id = p.id
       LEFT JOIN problem_engine_approval a ON a.problem_id = p.id
       WHERE NOT p.external_id = ANY($1::text[])`,
      [[...ids(addedBatches()), ...ids(retiredBatches())]],
    )
  )[0]!.hash;
let untouched: string;

beforeAll(async () => {
  expect(fixture.oldSha).toBe(OLD);
  const world = await openHighCommon1World(undefined, newManifest.batches);
  pg = world.pg;
  client = pglitePrisma(pg, "high-items-swap").client;
  state.client = client;
  host = client as unknown as Host;
  await pg.query(
    `INSERT INTO bank_read_revision (id, format_version) VALUES (1, $1::text)
     ON CONFLICT (id) DO UPDATE SET format_version = $1::text`,
    [newManifest.formatVersion],
  );
  // 옛 명부로 공개한 운영: 묶음 셋을 넣고 승인한다.
  const old = new Map(fixture.items.map((f) => [f.item.externalId, f.item]));
  const none: Absent[] = [];
  for (const s of swap.batches) {
    const items = await replayBatch(s.next);
    made.set(s.key, items);
    const byId = new Map(items.map((i) => [i.externalId, i]));
    const before = s.old.rows.map(
      (r) => byId.get(r.externalId) ?? old.get(r.externalId)!,
    );
    await writeBatch(host, oldManifest, s.old, before, (l) => {
      none.push(...l);
    });
    await releaseBatch(host, oldManifest, s.old, false);
  }
  untouched = await outside();
}, 600_000);
afterAll(async () => {
  await client?.$disconnect();
  await pg?.close();
});

it("두 명부를 외부 ID로 견준다 — 그대로인 행은 지문까지 같고, 고친 행은 새 ID로만 있다", () => {
  expect(full.oldSha).toBe(OLD);
  expect(full.fresh).toEqual([]);
  const count = (m: ItemManifest) =>
    m.batches.reduce((n, b) => n + b.rows.length, 0);
  const added = full.batches.reduce((n, s) => n + s.added.length, 0);
  expect(full.kept + added).toBe(count(newManifest));
  expect(full.kept + full.batches.reduce((n, s) => n + s.retired.length, 0)).toBe(
    count(oldManifest),
  );
  // 고정본은 옛 행 전부이고 그 밖의 행은 없다.
  expect(fixture.items.map((f) => f.item.externalId).sort()).toEqual(
    full.batches.flatMap((s) => s.retired.map((r) => r.externalId)).sort(),
  );
  expect(swap.batches.map((s) => s.key)).toEqual(KEYS);
  // 같은 ID의 지문이 바뀌면(제자리에서 고친 것) 이 도구로는 바꾸지 않는다.
  const moved = JSON.parse(newJson) as ItemManifest;
  const kept = moved.batches[0]!.rows[0]!;
  kept.rowDigest = "0".repeat(64);
  expect(() => diffManifests(oldJson, JSON.stringify(moved))).toThrow(
    "같은 ID의 지문이 바뀌었다",
  );
});

it("새 명부로 겹침을 보면 «같은 유형의 옛 행»은 겹침이 아니다 — 다른 유형이면 여전히 겹침이다", async () => {
  const batches = swap.batches.map((s) => s.next);
  const plain = await inspect(client, newManifest, batches, new Map());
  // 해설만 고친 문항은 옛 행과 발문이 같다.
  expect(plain.conflicts.length).toBeGreaterThan(0);
  const excused = await inspect(
    client,
    newManifest,
    batches,
    new Map(),
    retired,
  );
  expect(excused.conflicts).toEqual([]);
  const other = new Map([...retired].map(([id]) => [id, "다른 유형"]));
  expect(
    (await inspect(client, newManifest, batches, new Map(), other)).conflicts,
  ).toEqual(plain.conflicts);
}, 240_000);

it("순서가 틀리면 멈추고 아무것도 바꾸지 않는다 — 넣기 전 승인 · 넣기 전 거두기", async () => {
  await expect(
    swapRelease(host, newManifest, swap.batches[0]!, retired, false),
  ).rejects.toThrow("아직 넣지 않은 행");
  await expect(swapWithdraw(host, swap, keep(), false)).rejects.toThrow(
    "새 행이 아직 없다",
  );
  expect(ledger).toEqual([]);
  expect(await statusOf(retiredBatches())).toEqual({
    pending: 0,
    approved: RETIRED,
    n: RETIRED,
  });
  expect(await statusOf(addedBatches())).toMatchObject({ n: 0 });
}, 240_000);

it("새 행만 넣고, 승인 표의 행도 같은 거래에서 넣는다 — 승인을 못 넣으면 문항도 들어가지 않는다", async () => {
  const s = swap.batches[0]!;
  await pg.exec(`
    CREATE FUNCTION pg_temp.refuse() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN RAISE EXCEPTION '승인 거절'; END $$;
    CREATE TRIGGER refuse BEFORE INSERT ON problem_engine_approval
      FOR EACH ROW EXECUTE FUNCTION pg_temp.refuse();`);
  const lines: SwapLine[] = [];
  await expect(
    swapWrite(host, newManifest, swap, s, made.get(s.key)!, keep(lines), retired),
  ).rejects.toThrow();
  await pg.exec("DROP TRIGGER refuse ON problem_engine_approval");
  // 원장은 쓰기 전에 적혔지만 문항은 하나도 남지 않았다. 다시 돌리면 그대로 넣는다.
  expect(lines).toHaveLength(s.added.length);
  expect(await statusOf([addedOf(s)])).toMatchObject({ n: 0 });
}, 240_000);

it("끊긴 뒤 다시 돌리면 남은 묶음만 넣고, 두 번 돌려도 늘지 않는다", async () => {
  let calls = 0;
  const failing = (lines: readonly SwapLine[]) => {
    if (++calls === 2) throw new Error("끊김");
    ledger.push(...lines);
  };
  const [first, second] = swap.batches;
  expect(
    await swapWrite(host, newManifest, swap, first!, made.get(first!.key)!, failing, retired),
  ).toEqual({ created: first!.added.length, existing: 0, approved: first!.added.length });
  await expect(
    swapWrite(host, newManifest, swap, second!, made.get(second!.key)!, failing, retired),
  ).rejects.toThrow("끊김");
  expect(await statusOf([addedOf(second!)])).toMatchObject({ n: 0 });
  for (const s of swap.batches)
    await swapWrite(host, newManifest, swap, s, made.get(s.key)!, keep(), retired);
  for (const s of swap.batches)
    expect(
      await swapWrite(host, newManifest, swap, s, made.get(s.key)!, keep(), retired),
    ).toEqual({ created: 0, existing: s.added.length, approved: 0 });
  const added = ledger.filter((l) => l.kind === "added");
  expect(new Set(added.map((l) => l.externalId)).size).toBe(ADDED);
  expect(added).toHaveLength(ADDED);
  expect(await statusOf(addedBatches())).toEqual({
    pending: ADDED,
    approved: 0,
    n: ADDED,
  });
  expect(await statusOf(retiredBatches())).toMatchObject({ approved: RETIRED });
  // 새 행의 승인은 새 명부의 지문으로 들어갔다.
  expect(
    await rows(
      `SELECT DISTINCT a.manifest_sha::text AS sha, count(*) OVER ()::int AS n
       FROM problem_engine_approval a JOIN problem p ON p.id = a.problem_id
       WHERE p.external_id = ANY($1::text[])`,
      [ids(addedBatches())],
    ),
  ).toEqual([{ sha: swap.newSha, n: ADDED }]);
  expect(await outside()).toBe(untouched);
}, 600_000);

it("새 행이 하나라도 승인되지 않았거나 빠졌으면 옛 행을 하나도 거두지 않는다", async () => {
  const [first, , last] = swap.batches;
  await swapRelease(host, newManifest, first!, retired, false);
  await expect(swapWithdraw(host, swap, keep(), false)).rejects.toThrow(
    "승인되지 않은 새 행",
  );
  for (const s of swap.batches.slice(1))
    await swapRelease(host, newManifest, s, retired, false);
  // 새 행 하나가 빠지면(쓰이지 않은 검수 대기 행을 누가 지웠다) 승인도 거두기도 멈춘다.
  const gone = last!.added[0]!.externalId;
  await pg.query(
    "UPDATE problem SET review_status = 'pending' WHERE external_id = $1::text",
    [gone],
  );
  await pg.query(
    "DELETE FROM problem_metadata WHERE problem_id = (SELECT id FROM problem WHERE external_id = $1::text)",
    [gone],
  );
  await pg.query("DELETE FROM problem WHERE external_id = $1::text", [gone]);
  await expect(swapWithdraw(host, swap, keep(), false)).rejects.toThrow(
    "새 행이 아직 없다",
  );
  await expect(
    swapRelease(host, newManifest, last!, retired, false),
  ).rejects.toThrow("아직 넣지 않은 행");
  expect(ledger.filter((l) => l.kind === "withdrawn")).toEqual([]);
  expect(await statusOf(retiredBatches())).toMatchObject({ approved: RETIRED });
  expect(
    await swapWrite(host, newManifest, swap, last!, made.get(last!.key)!, keep(), retired),
  ).toMatchObject({ created: 1, existing: last!.added.length - 1, approved: 1 });
  await swapRelease(host, newManifest, last!, retired, false);
  expect(await statusOf(addedBatches())).toEqual({
    pending: 0,
    approved: ADDED,
    n: ADDED,
  });
}, 600_000);

it("새 행이 모두 승인된 뒤에만 옛 행을 거둔다 — 끊겨도 다시 돌리면 남은 것만, 옛 행은 지우지 않는다", async () => {
  let calls = 0;
  const failing = (lines: readonly SwapLine[]) => {
    if (++calls === 2) throw new Error("끊김");
    ledger.push(...lines);
  };
  await expect(swapWithdraw(host, swap, failing, false)).rejects.toThrow("끊김");
  const [first, ...rest] = swap.batches;
  expect(await statusOf([retiredRowsOf(first!)])).toMatchObject({
    approved: 0,
  });
  expect(await statusOf(rest.map(retiredRowsOf))).toMatchObject({
    pending: 0,
  });
  expect(await swapWithdraw(host, swap, keep(), false)).toEqual(
    swap.batches.map((s, i) => ({
      batch: s.key,
      withdrawn: i === 0 ? 0 : s.retired.length,
    })),
  );
  expect(await swapWithdraw(host, swap, keep(), false)).toEqual(
    swap.batches.map((s) => ({ batch: s.key, withdrawn: 0 })),
  );
  const withdrawn = ledger.filter((l) => l.kind === "withdrawn");
  expect(withdrawn).toHaveLength(RETIRED);
  // 옛 행은 글 그대로 남아 있다(시험지 · 교재가 가리킨다). 출제에서만 빠졌다.
  expect(await statusOf(retiredBatches())).toEqual({
    pending: RETIRED,
    approved: 0,
    n: RETIRED,
  });
  expect(await statusOf(addedBatches())).toMatchObject({ approved: ADDED });
  expect(await outside()).toBe(untouched);
}, 600_000);

it("되돌리면 거둔 옛 행이 다시 열리고 새 행은 검수 대기로 — 두 번 돌려도 같다", async () => {
  expect(await swapRevert(host, swap, ledger, false)).toEqual(
    swap.batches.map((s) => ({
      batch: s.key,
      closed: s.added.length,
      reopened: s.retired.length,
    })),
  );
  expect(await swapRevert(host, swap, ledger, false)).toEqual(
    swap.batches.map((s) => ({ batch: s.key, closed: 0, reopened: 0 })),
  );
  expect(await statusOf(retiredBatches())).toMatchObject({
    approved: RETIRED,
  });
  expect(await statusOf(addedBatches())).toMatchObject({
    pending: ADDED,
    approved: 0,
  });
  // 원장에 없는 옛 행(이 도구가 거두지 않은 행)은 되살리지 않는다.
  const [s] = swap.batches;
  const stray = s!.retired[0]!.externalId;
  await pg.query(
    "UPDATE problem SET review_status = 'pending' WHERE external_id = $1::text",
    [stray],
  );
  expect(
    await swapRevert(
      host,
      swap,
      ledger.filter((l) => l.externalId !== stray),
      false,
    ),
  ).toEqual(swap.batches.map((x) => ({ batch: x.key, closed: 0, reopened: 0 })));
  await pg.query(
    "UPDATE problem SET review_status = 'approved' WHERE external_id = $1::text",
    [stray],
  );
  expect(await outside()).toBe(untouched);
}, 600_000);

it("승인 표로 출제할 때도 같은 차례로 바꾸고 되돌린다", async () => {
  // 옛 행은 옛 명부의 지문으로 승인돼 있다(그대로인 행과 함께 운영에 먼저 채운 것).
  const old = retiredBatches();
  const live = new Map(
    (
      await rows<{ id: string; ext: string }>(
        "SELECT id::text AS id, external_id AS ext FROM problem WHERE external_id = ANY($1::text[])",
        [ids(old)],
      )
    ).map((r) => [r.ext, r.id]),
  );
  await client.$queryRaw(
    approvalInsertSql(
      old.flatMap((b) =>
        entriesOf(b).map((e, i) => ({
          ...e,
          problemId: live.get(e.externalId)!,
          manifestSha: OLD,
          rowDigest: b.rows[i]!.rowDigest,
        })),
      ),
    ),
  );
  for (const s of swap.batches)
    await swapRelease(host, newManifest, s, retired, true);
  expect(await swapWithdraw(host, swap, keep(), true)).toEqual(
    swap.batches.map((s) => ({ batch: s.key, withdrawn: s.retired.length })),
  );
  expect(await statusOf(retiredBatches())).toMatchObject({ approved: 0 });
  expect(await swapRevert(host, swap, ledger, true)).toEqual(
    swap.batches.map((s) => ({
      batch: s.key,
      closed: s.added.length,
      reopened: s.retired.length,
    })),
  );
  // 옛 명부의 지문을 배포하지 않았으면(승인 표가 옛 행을 엔진 문항으로 보지 않으면) 되살리지 않는다.
  await swapRelease(host, newManifest, swap.batches[0]!, retired, true);
  await swapWithdraw(
    host,
    { ...swap, batches: [swap.batches[0]!] },
    keep(),
    true,
  );
  await pg.query(
    "DELETE FROM problem_engine_approval WHERE problem_id = ANY($1::uuid[])",
    [swap.batches[0]!.retired.map((r) => live.get(r.externalId)!)],
  );
  await expect(
    swapRevert(host, { ...swap, batches: [swap.batches[0]!] }, ledger, true),
  ).rejects.toThrow("되살릴 옛 행의 자격");
  expect(await statusOf([retiredRowsOf(swap.batches[0]!)])).toMatchObject({
    approved: 0,
  });
}, 600_000);
