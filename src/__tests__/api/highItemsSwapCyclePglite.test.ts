// @vitest-environment node
/**
 * 교체 도구(`swap.ts`)의 한 바퀴를 14묶음 · 143문항 전부로 메모리 PostgreSQL에서 돌린다. 운영 DB는 부르지 않는다.
 *
 * 운영 명부(4594f7fd…)의 옛 행 143개만 넣어 공개한 운영을 세운다. 옛 행의 승인 지문은 원작 지문 다섯에 갈려 있다. 그 뒤:
 *   넣기 → 바꾸기(폴더 A) → 다른 폴더(B)로 다시 바꾸기 → B 로 되돌리기(멈춘다) → A 로 되돌리기
 *   → 사람이 옛 행 하나를 반려 → 다시 되돌리기(그 행은 열지 않는다) → 새 행을 검수 대기로 → 다시 바꾸기
 *   → 사람이 뺀 옛 행의 새 행은 열지 않는다 → 다시 되돌리기
 * 검토의 실험(«B 로 되돌리면 새 행 143개를 닫고 옛 행은 하나도 열지 않는다»)을 막는다.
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
import {
  entriesOf,
  replayBatch,
  type Batch,
  type ItemManifest,
} from "../../../scripts/qa/high-items/adoption/manifest";
import {
  publishedPath,
  readPublished,
} from "../../../scripts/qa/high-items/adoption/published";
import {
  assertNotReplacing,
  releaseBatch,
  writeBatch,
  type Host,
  type Tx,
} from "../../../scripts/qa/high-items/adoption/store";
import {
  addedOf,
  diffManifests,
  retiredRowsOf,
  swapCutover,
  swapReset,
  swapRevert,
  swapState,
  swapWrite,
  type Deployed,
  type SwapLine,
} from "../../../scripts/qa/high-items/adoption/swap";
import type { PendingAdoptionItem } from "@/lib/examStudy/storePendingAdoption";
import entries from "@/lib/problem/highItemEntries.json";
import { OPEN_MANIFESTS } from "@/lib/problem/engineApprovalManifests";
import { openHighCommon1World } from "../helpers/highCommon1World";
import { pglitePrisma } from "../helpers/pglitePrisma";
import type { Db } from "../helpers/textbookPglite";

/** 운영에 공개된 명부(옛 행이 든 판) */
const OLD = "4594f7fd97353cb841ef487897e51b6d774f82caaadc10b3737aff8b79dcce39";
/** 옛 행의 고치기 전 글(고정본)을 받아 둔 판 */
const FIXTURE = "a75dd82cfa304ec11afdffa3d0beab26301766edfd1b9c21867948fb4bcb4709";
/**
 * 운영의 승인 표에는 행마다 승인할 때의 지문이 남는다. 옛 행 143개를 원작 지문 다섯에 돌려 가며 승인해 둔다 —
 * 도구는 지문을 정해 두지 않고 행마다 표에서 읽어야 하고, 되돌린 뒤에도 행마다 처음 지문이 그대로여야 한다.
 */
const ORIGINALS = [
  "761acef9b88c8d1fdc0d5eefd8696daec36ab44c8a22a04556462cd0560a0dca",
  "b24267554061c2b7872c704ecd0fae4aa1d03b027c71444aaafaa3585c821046",
  "3f0406ce26cb9e651e1cc8572a75b2cf1e4fcdc20fa3ab7b4baa5aae0c26eab4",
  FIXTURE,
  OLD,
];
const EXPECT = 143;
// 교체 명부(4b3f061… — 운영에 낸 판). 지금 명부는 그 뒤에 첫 공개 차시를 더했으므로 보관한 판으로 본다.
const newJson = readPublished("4b3f061cc21a61910627cb39d3cf1373b9b219ada7a70a490e8bb1a8b5dc109f");
const oldJson = readPublished(OLD);
const fixture = JSON.parse(
  gunzipSync(
    readFileSync(publishedPath(FIXTURE).replace(/\.json\.gz$/, ".retired-items.json.gz")),
  ).toString("utf8"),
) as { oldSha: string; items: { batch: string; item: PendingAdoptionItem }[] };
const [oldManifest, newManifest] = [oldJson, newJson].map((j) => JSON.parse(j) as ItemManifest);
const swap = diffManifests(oldJson, newJson);
/** 운영에 배포된 코드: 지금의 OPEN_MANIFESTS 와 엔진 목록(새 행 포함) */
const DEPLOYED: Deployed = {
  commit: "test",
  manifests: OPEN_MANIFESTS.map((m) => m.sha256),
  listed: new Set(
    (entries.groups as { externalIds: string[] }[]).flatMap((g) => g.externalIds),
  ),
};

let pg: Db;
let client: PrismaClient;
let host: Host;
/** 처음 바꾼 폴더의 원장 */
const A: SwapLine[] = [];
/** 다른 폴더의 원장 */
const B: SwapLine[] = [];
const into = (l: SwapLine[]) => (lines: readonly SwapLine[]) => {
  l.push(...lines);
};

const rows = async <T>(sql: string, values: unknown[] = []) =>
  (await pg.query<T>(sql, values)).rows;
const ids = (bs: readonly Batch[]) => bs.flatMap((b) => b.rows.map((r) => r.externalId));
const added = () => swap.batches.map(addedOf);
const retired = () => swap.batches.map(retiredRowsOf);
const statusOf = async (bs: readonly Batch[]) =>
  (
    await rows<{ pending: number; approved: number; rejected: number; locked: number }>(
      `SELECT count(*) FILTER (WHERE review_status = 'pending')::int AS pending,
         count(*) FILTER (WHERE review_status = 'approved')::int AS approved,
         count(*) FILTER (WHERE review_status = 'rejected')::int AS rejected,
         count(*) FILTER (WHERE NOT direct_use_allowed)::int AS locked
       FROM problem WHERE external_id = ANY($1::text[])`,
      [ids(bs)],
    )
  )[0]!;
const snapshot = async () =>
  rows(
    `SELECT external_id, review_status::text, direct_use_allowed FROM problem
     WHERE external_id = ANY($1::text[]) ORDER BY external_id`,
    [[...ids(added()), ...ids(retired())]],
  );
const set = (externalId: string, sql: string) =>
  pg.query(`UPDATE problem SET ${sql} WHERE external_id = $1::text`, [externalId]);
const check = () => host.$transaction((tx) => swapState(tx as Tx, swap, A));
const sum = (list: readonly Record<string, unknown>[], key: string) =>
  list.reduce((n, d) => n + (d[key] as number), 0);
/** 옛 행마다 처음 승인한 지문 */
const firstSha = new Map<string, string>();
const approvalShas = async () =>
  new Map(
    (
      await rows<{ ext: string; sha: string }>(
        `SELECT p.external_id AS ext, a.manifest_sha::text AS sha
         FROM problem p JOIN problem_engine_approval a ON a.problem_id = p.id
         WHERE p.external_id = ANY($1::text[])`,
        [ids(retired())],
      )
    ).map((r) => [r.ext, r.sha]),
  );

beforeAll(async () => {
  expect(swap.batches).toHaveLength(14);
  expect(swap.batches.reduce((n, s) => n + s.added.length, 0)).toBe(EXPECT);
  const world = await openHighCommon1World(undefined, newManifest.batches);
  pg = world.pg;
  client = pglitePrisma(pg, "high-items-swap-cycle").client;
  state.client = client;
  host = client as unknown as Host;
  await pg.query(
    `INSERT INTO bank_read_revision (id, format_version) VALUES (1, $1::text)
     ON CONFLICT (id) DO UPDATE SET format_version = $1::text`,
    [newManifest.formatVersion],
  );
  // 운영: 옛 행 143개가 승인돼 출제 중이다. 승인 표의 지문은 원작 지문 다섯에 갈려 있다(한 묶음 안에서도).
  expect(ORIGINALS.every((s) => DEPLOYED.manifests.includes(s))).toBe(true);
  let turn = 0;
  const old = new Map(fixture.items.map((f) => [f.item.externalId, f.item]));
  for (const s of swap.batches) {
    const b = retiredRowsOf(s);
    await writeBatch(host, oldManifest, b, b.rows.map((r) => old.get(r.externalId)!), () => {});
    await releaseBatch(host, oldManifest, b, false);
    const live = new Map(
      (
        await rows<{ id: string; ext: string }>(
          "SELECT id::text AS id, external_id AS ext FROM problem WHERE external_id = ANY($1::text[])",
          [ids([b])],
        )
      ).map((r) => [r.ext, r.id]),
    );
    await client.$queryRaw(
      approvalInsertSql(
        entriesOf(b).map((e, i) => ({
          ...e,
          problemId: live.get(e.externalId)!,
          manifestSha: firstSha
            .set(e.externalId, ORIGINALS[turn++ % ORIGINALS.length]!)
            .get(e.externalId)!,
          rowDigest: b.rows[i]!.rowDigest,
        })),
      ),
    );
  }
  for (const s of swap.batches)
    await swapWrite(host, newManifest, swap, s, await replayBatch(s.next), into(A));
}, 1_200_000);
afterAll(async () => {
  await client?.$disconnect();
  await pg?.close();
});

it("바꾼다 — 143문항 모두 새 행이 열리고 옛 행이 닫힌다", async () => {
  // 옛 행의 승인 지문은 다섯으로, 한 묶음 안에서도 셋 이상으로 갈려 있다.
  expect(await approvalShas()).toEqual(firstSha);
  expect(new Set(firstSha.values()).size).toBe(ORIGINALS.length);
  const first = (await check()).batches.find((b) => b.retired.approvals && Object.keys(b.retired.approvals).length >= 3);
  expect(first).toBeDefined();
  expect(await statusOf(added())).toMatchObject({ pending: EXPECT });
  const done = await swapCutover(host, newManifest, swap, into(A), [...A], DEPLOYED);
  expect(sum(done, "withdrawn")).toBe(EXPECT);
  expect(done.flatMap((d) => d.held)).toEqual([]);
  expect(await statusOf(added())).toMatchObject({ approved: EXPECT });
  expect(await statusOf(retired())).toMatchObject({ rejected: EXPECT });
  const seen = await check();
  expect(seen.batches.every((b) => !b.bothLive && !b.bothDead)).toBe(true);
}, 600_000);

it("다른 폴더로 다시 바꾸면 «이미 바뀜»으로 끝나고 그 원장에는 아무것도 적지 않는다 — 그 원장으로는 되돌리지 않는다", async () => {
  const before = await snapshot();
  const done = await swapCutover(host, newManifest, swap, into(B), [], DEPLOYED);
  expect(sum(done, "elsewhere")).toBe(EXPECT);
  expect(sum(done, "withdrawn")).toBe(0);
  expect(B).toEqual([]);
  // 검토의 실험: 이 원장으로 되돌리면 새 행 143개를 닫고 옛 행은 하나도 열지 않았다.
  await expect(swapRevert(host, swap, into(B), [...B], DEPLOYED)).rejects.toThrow(
    `다시 열 수 있는지 모르는 옛 행 ${EXPECT}개 — 아무것도 바꾸지 않았다`,
  );
  expect(B).toEqual([]);
  expect(await snapshot()).toEqual(before);
  // 원장 없이 보면 짝은 «새 행 출제 · 옛 행 반려»라 실패가 아니다.
  const seen = await host.$transaction((tx) => swapState(tx as Tx, swap, []));
  expect(seen.batches.every((b) => !b.bothLive && !b.bothDead)).toBe(true);
}, 600_000);

it("처음 폴더로 되돌리면 한 거래에서 옛 행 143개가 다시 열리고 새 행은 반려로", async () => {
  const done = await swapRevert(host, swap, into(A), [...A], DEPLOYED);
  expect([sum(done, "closed"), sum(done, "reopened"), sum(done, "kept")]).toEqual([
    EXPECT,
    EXPECT,
    0,
  ]);
  expect(A.filter((l) => l.kind === "reopened")).toHaveLength(EXPECT);
  // 되돌린 옛 행은 행마다 처음 승인한 지문 그대로다(도구는 승인 표를 고치지 않는다).
  expect(await approvalShas()).toEqual(firstSha);
  expect(await statusOf(retired())).toMatchObject({ approved: EXPECT });
  expect(await statusOf(added())).toMatchObject({ rejected: EXPECT });
  const seen = await check();
  expect(seen.batches.every((b) => !b.bothLive && !b.bothDead)).toBe(true);
}, 600_000);

it("되돌린 뒤 사람이 반려한 옛 행은 다시 되돌려도 열지 않는다 — 그 수를 확인받는다", async () => {
  const x = swap.batches[3]!.retired[0]!.externalId;
  await set(x, "review_status = 'rejected'");
  const before = await snapshot();
  await expect(swapRevert(host, swap, into(A), [...A], DEPLOYED)).rejects.toThrow(
    "되돌리면 옛 것과 새 것이 모두 나오지 않게 되는 문항 1개",
  );
  expect(await snapshot()).toEqual(before);
  const done = await swapRevert(host, swap, into(A), [...A], DEPLOYED, { keepOut: 1 });
  expect([sum(done, "closed"), sum(done, "reopened"), sum(done, "kept")]).toEqual([0, 0, 1]);
  expect(await snapshot()).toEqual(before);
}, 600_000);

it("새 행을 검수 대기로 — 도구가 닫은 행만 돌리고 사람이 잠근 행은 그대로 목록에", async () => {
  const y = swap.batches[5]!.added[0]!.externalId;
  await set(y, "direct_use_allowed = false");
  const done = await swapReset(host, swap, into(A), [...A]);
  expect(sum(done, "pended")).toBe(EXPECT - 1);
  expect(done.flatMap((d) => d.untouched)).toEqual([y]);
  expect(await statusOf(added())).toMatchObject({ pending: EXPECT - 1, rejected: 1, locked: 1 });
  // 두 번 돌려도 같다.
  expect(sum(await swapReset(host, swap, into(A), [...A]), "pended")).toBe(0);
  // 사람이 잠근 새 행이 있으면 바꾸지 못한다 — 사람이 풀어 준다.
  await expect(
    swapCutover(host, newManifest, swap, into(A), [...A], DEPLOYED),
  ).rejects.toThrow(`열 수 없는 새 행 ${y}`);
  await set(y, "direct_use_allowed = true, review_status = 'pending'");
}, 600_000);

it("다시 바꾼다 — 사람이 뺀 옛 행의 새 행은 열지 않고 검수 대기로 두고 목록에 낸다", async () => {
  const s = swap.batches[3]!;
  const x = s.retired[0]!.externalId;
  const pair = s.pairs.find((p) => p.old.externalId === x)!;
  const done = await swapCutover(host, newManifest, swap, into(A), [...A], DEPLOYED);
  expect(sum(done, "withdrawn")).toBe(EXPECT - 1);
  expect(done.flatMap((d) => d.held)).toEqual([pair.next.externalId]);
  expect(await statusOf(added())).toMatchObject({ approved: EXPECT - 1, pending: 1 });
  const seen = await check();
  expect(seen.batches.every((b) => !b.bothLive && !b.bothDead)).toBe(true);
  expect(seen.batches.flatMap((b) => b.held)).toEqual([pair.next.externalId]);
  expect(seen.batches.flatMap((b) => b.keptOut)).toEqual([x]);
  // 같은 폴더로 다시 돌려도 늘지 않는다(검수 대기로 둔 줄도 다시 적지 않는다).
  const n = A.length;
  const again = await swapCutover(host, newManifest, swap, into(A), [...A], DEPLOYED);
  expect(sum(again, "withdrawn")).toBe(0);
  expect(A).toHaveLength(n);
}, 600_000);

it("일반 write · release 의 옛 행 검사: 잠긴 채 승인으로 남은 옛 행은 교체 기록이 있으면 지나가고 없으면 멈춘다", async () => {
  const s = swap.batches[0]!;
  const w = s.retired[0]!.externalId;
  await set(w, "review_status = 'approved', direct_use_allowed = false");
  const olds = s.retired.map((r) => r.externalId);
  const run = (recorded?: ReadonlySet<string>) =>
    host.$transaction((tx) => assertNotReplacing(tx as Tx, s.key, olds, recorded));
  // 원장을 받지 않으면 교체가 다룬 문항에서 멈춘다(검토 3 — 사람이 뺀 옛 행의 새 행을 말없이 열지 않는다).
  await expect(run()).rejects.toThrow("교체가 다룬 문항이다");
  await expect(run(new Set())).rejects.toThrow("교체 기록이 없다");
  await expect(run(new Set([w]))).resolves.toBeUndefined();
  // 출제 중인 옛 행은 기록이 있어도 멈춘다.
  await set(w, "direct_use_allowed = true");
  await expect(run(new Set([w]))).rejects.toThrow("아직 출제 중이다");
  await set(w, "review_status = 'rejected'");
}, 240_000);

it("swap-check 는 옛 행과 새 행이 둘 다 닫힌 짝을 실패로 센다", async () => {
  const s = swap.batches[1]!;
  const p = s.pairs[0]!;
  await set(p.next.externalId, "review_status = 'rejected'");
  const seen = await check();
  expect(seen.batches.find((b) => b.batch === s.key)!.bothDead).toBe(1);
  await set(p.next.externalId, "review_status = 'approved'");
  expect((await check()).batches.every((b) => !b.bothDead)).toBe(true);
}, 240_000);

it("마지막으로 되돌린다 — 사람이 뺀 옛 행 하나만 그대로", async () => {
  const done = await swapRevert(host, swap, into(A), [...A], DEPLOYED, { keepOut: 1 });
  expect([sum(done, "closed"), sum(done, "reopened"), sum(done, "kept")]).toEqual([
    EXPECT - 1,
    EXPECT - 1,
    1,
  ]);
  expect(await statusOf(retired())).toMatchObject({ approved: EXPECT - 1, rejected: 1 });
  expect(await approvalShas()).toEqual(firstSha);
  expect(await statusOf(added())).toMatchObject({ rejected: EXPECT - 1, pending: 1 });
}, 600_000);
