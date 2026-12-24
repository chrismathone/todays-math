// @vitest-environment node
/**
 * 교체 도구가 원장을 적은 뒤 거래가 되돌아간 경우(끊김 · 시간 초과)와, 셋째 검토의 차례 «다» · «라» · «마» · «사»를
 * 14묶음 · 143문항 전부로 메모리 PostgreSQL에서 돈다. 운영 DB는 부르지 않는다.
 * 어느 차례의 끝에서도 «성공을 알렸는데 옛 것과 새 것이 모두 나오지 않는 문항»이 없음을 `silentDead` 하나로 본다.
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
  only,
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
  client = pglitePrisma(pg, "high-items-swap-interrupt").client;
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

/** 옛 것과 새 것이 모두 출제되지 않는 문항(옛 외부 ID). 원장을 보지 않고 DB 만 본다. */
const deadPairs = async () => {
  const live = new Set(
    (
      await rows<{ ext: string }>(
        `SELECT external_id AS ext FROM problem
         WHERE external_id = ANY($1::text[]) AND review_status = 'approved' AND direct_use_allowed`,
        [[...ids(added()), ...ids(retired())]],
      )
    ).map((r) => r.ext),
  );
  return swap.batches
    .flatMap((s) => s.pairs)
    .filter((p) => !live.has(p.old.externalId) && !live.has(p.next.externalId))
    .map((p) => p.old.externalId)
    .sort();
};
/** 성공한 명령 뒤에: 둘 다 빠진 문항은 사람이 뺀 것(`kept`)뿐이고, 확인 명령도 같은 수를 사람이 뺀 것으로 센다. */
const silentDead = async (ledger: readonly SwapLine[], kept: readonly string[] = []) => {
  expect(await deadPairs()).toEqual([...kept].sort());
  const seen = await host.$transaction((tx) => swapState(tx as Tx, swap, ledger));
  // `?? []`: 고치기 전 코드로 돌려 빨강을 볼 때도 DB 의 사실로만 갈리게 한다.
  expect(seen.unsettled ?? []).toEqual([]);
  expect(seen.batches.flatMap((b) => b.dead ?? []).sort()).toEqual([...kept].sort());
  expect(seen.batches.flatMap((b) => b.keptOut).sort()).toEqual([...kept].sort());
  expect(seen.batches.every((b) => !b.bothLive && !b.bothDead)).toBe(true);
};
/**
 * 원장에 적은 뒤 거래가 되돌아가게 한다: 줄을 원장(`to`)에 넣고 나서 던진다. `when` 이 참인 첫 쓰기에서 한 번만.
 * 도구는 원장을 거래 안에서 적으므로 이것이 «원장을 적은 뒤 커밋 전에 끊김 · 시간 초과»와 같다.
 */
const cutting = (to: SwapLine[], when: (lines: readonly SwapLine[]) => boolean) => {
  let done = false;
  return (lines: readonly SwapLine[]) => {
    to.push(...lines);
    if (!done && when(lines)) {
      done = true;
      throw new Error("끊김");
    }
  };
};
const rowLine = (lines: readonly SwapLine[]) => lines.some((l) => l.kind !== "finished");

it("바꾸기가 한 묶음의 원장을 적은 뒤 되돌아가면, 다시 돌려 143문항이 모두 바뀐다", async () => {
  const at = swap.batches[3]!.key;
  await expect(
    swapCutover(
      host,
      newManifest,
      swap,
      cutting(A, (ls) => ls.some((l) => l.kind === "withdrawn" && l.batch === at)),
      [...A],
      DEPLOYED,
    ),
  ).rejects.toThrow("끊김");
  // 앞 세 묶음은 바뀌었고 넷째 묶음은 그대로다. 넷째 묶음의 줄은 «끝남» 없이 원장에 남았다.
  const fourth = swap.batches[3]!;
  expect(await statusOf([retiredRowsOf(fourth)])).toMatchObject({ approved: fourth.retired.length });
  expect(A.filter((l) => l.kind === "withdrawn" && l.batch === at)).toHaveLength(fourth.retired.length);
  await silentDead(A);
  const done = await swapCutover(host, newManifest, swap, into(A), [...A], DEPLOYED);
  const before = swap.batches.slice(0, 3).reduce((n, s) => n + s.retired.length, 0);
  expect(sum(done, "withdrawn")).toBe(EXPECT - before);
  expect(await statusOf(added())).toMatchObject({ approved: EXPECT });
  expect(await statusOf(retired())).toMatchObject({ rejected: EXPECT });
  await silentDead(A);
}, 900_000);

it("«다»: 사람이 새 행 하나를 반려한 뒤 빈 폴더로 바꾸면 적지 않고 멈춘다 · 확인 명령은 그 문항을 늘 보인다", async () => {
  const p = swap.batches[2]!.pairs[0]!;
  await set(p.next.externalId, "review_status = 'rejected'");
  const before = await snapshot();
  await expect(swapCutover(host, newManifest, swap, into(B), [], DEPLOYED)).rejects.toThrow(
    "옛 것과 새 것이 모두 출제되지 않는 문항 1개를 가를 수 없다",
  );
  expect(B).toEqual([]);
  expect(await snapshot()).toEqual(before);
  // 어느 원장으로 보든 그 문항이 보인다. 근거 없이 빠졌으므로 실패다.
  for (const ledger of [A, []]) {
    const seen = await host.$transaction((tx) => swapState(tx as Tx, swap, ledger));
    expect(seen.batches.flatMap((b) => b.dead)).toEqual([p.old.externalId]);
    expect(seen.batches.reduce((n, b) => n + b.bothDead, 0)).toBe(1);
  }
  await set(p.next.externalId, "review_status = 'approved'");
  await silentDead(A);
}, 900_000);

it("«라» · «마»: 되돌리기가 원장을 적은 뒤 끊기면(시간 초과도 같다) 다시 돌려 143문항이 되돌아간다 — --keep-out 을 권하지 않는다", async () => {
  const before = await snapshot();
  await expect(
    swapRevert(host, swap, cutting(A, rowLine), [...A], DEPLOYED),
  ).rejects.toThrow("끊김");
  expect(await snapshot()).toEqual(before);
  expect(A.filter((l) => l.kind === "reopened")).toHaveLength(EXPECT);
  await silentDead(A);
  const done = await swapRevert(host, swap, into(A), [...A], DEPLOYED);
  expect([sum(done, "closed"), sum(done, "reopened"), sum(done, "kept")]).toEqual([EXPECT, EXPECT, 0]);
  expect(await approvalShas()).toEqual(firstSha);
  expect(await statusOf(retired())).toMatchObject({ approved: EXPECT });
  expect(await statusOf(added())).toMatchObject({ rejected: EXPECT });
  await silentDead(A);
}, 900_000);

it("다시 대기로 돌리기가 원장을 적은 뒤 끊기면, 다시 돌려 143문항의 새 행이 검수 대기로", async () => {
  await expect(swapReset(host, swap, cutting(A, rowLine), [...A])).rejects.toThrow("끊김");
  expect(await statusOf(added())).toMatchObject({ rejected: EXPECT });
  const done = await swapReset(host, swap, into(A), [...A]);
  expect(sum(done, "pended")).toBe(EXPECT);
  expect(done.flatMap((d) => d.untouched)).toEqual([]);
  expect(await statusOf(added())).toMatchObject({ pending: EXPECT });
  await silentDead(A);
}, 900_000);

it("«사»: A 로 되돌림 → A 로 다시 대기 → 다른 폴더 C 로 바꿈 → A 로 되돌리기는 143문항을 모두 되돌린다", async () => {
  const C: SwapLine[] = [];
  const done = await swapCutover(host, newManifest, swap, into(C), [], DEPLOYED);
  expect(sum(done, "withdrawn")).toBe(EXPECT);
  await silentDead(C);
  const back = await swapRevert(host, swap, into(A), [...A], DEPLOYED);
  expect([sum(back, "closed"), sum(back, "reopened"), sum(back, "kept")]).toEqual([EXPECT, EXPECT, 0]);
  await silentDead(A);
  await silentDead(C);
  expect(await approvalShas()).toEqual(firstSha);
}, 900_000);

it("끝났는지 가를 수 없는 작업(끝남 없는 줄의 일부만 DB 와 같다)이 있으면 아무것도 바꾸지 않고 멈춘다", async () => {
  // A 로 다시 바꾸다 끊긴 뒤, 사람이 그 묶음의 옛 행 하나만 반려했다.
  await swapReset(host, swap, into(A), [...A]);
  const s = swap.batches.find((b) => b.retired.length >= 2)!;
  await expect(
    swapCutover(
      host,
      newManifest,
      swap,
      cutting(A, (ls) => ls.some((l) => l.kind === "withdrawn" && l.batch === s.key)),
      [...A],
      DEPLOYED,
    ),
  ).rejects.toThrow("끊김");
  await set(s.retired[0]!.externalId, "review_status = 'rejected'");
  const before = await snapshot();
  await expect(swapCutover(host, newManifest, swap, into(A), [...A], DEPLOYED)).rejects.toThrow(
    "끝났는지 모르는 작업 1개",
  );
  await expect(swapRevert(host, swap, into(A), [...A], DEPLOYED)).rejects.toThrow("끝났는지 모르는 작업 1개");
  expect(await snapshot()).toEqual(before);
  const seen = await host.$transaction((tx) => swapState(tx as Tx, swap, A));
  expect(seen.unsettled).toHaveLength(1);
  await set(s.retired[0]!.externalId, "review_status = 'approved'");
}, 900_000);

/** 원장이 없는 폴더(`B`)에서 넣기부터 다시 돈다. 넣기는 멈추고 아무것도 적지 않으며, 그 폴더로는 되돌리지 못한다. */
const writeElsewhere = async (n: number) => {
  const B: SwapLine[] = [];
  for (const s of swap.batches)
    await expect(
      swapWrite(host, newManifest, swap, s, await replayBatch(s.next), into(B), [...B]),
    ).rejects.toThrow(`이 원장에 기록이 없는데 이미 출제 중인 새 행 ${n}개`);
  expect(B).toEqual([]);
  const before = await snapshot();
  for (const keepOut of [0, n])
    await expect(swapRevert(host, swap, into(B), [...B], DEPLOYED, { keepOut })).rejects.toThrow(
      "다시 열 수 있는지 모르는 옛 행",
    );
  expect(B).toEqual([]);
  expect(await snapshot()).toEqual(before);
  // B 로 보면 원장이 없어도 둘 다 빠진 문항이 없다(다 바뀌었거나 그대로다).
  const seen = await host.$transaction((tx) => swapState(tx as Tx, swap, B));
  expect(seen.batches.flatMap((b) => b.dead)).toEqual([]);
};

it("넷째 검토 «다섯 묶음만 바꾼 뒤»: 원장이 없는 폴더에서 넣기를 이으면 적지 않고 멈춘다 · 그 폴더로 되돌리지 못한다", async () => {
  const five = swap.batches.slice(0, 5);
  const part = five.reduce((n, s) => n + s.retired.length, 0);
  // 앞 시험의 끊긴 바꾸기가 끊긴 묶음 앞의 묶음은 이미 바꾸어 두었다 — 지금 출제 중인 새 행은 그만큼이다.
  const already = (await statusOf(added())).approved;
  const done = await swapCutover(
    host,
    newManifest,
    only(swap, five.map((s) => s.key)),
    into(A),
    [...A],
    DEPLOYED,
  );
  expect(sum(done, "withdrawn")).toBe(part - already);
  expect(await statusOf(added())).toMatchObject({ approved: part });
  await writeElsewhere(part);
  // 처음 폴더로 이어 바꾸면 남은 묶음을 바꾼다.
  const rest = await swapCutover(host, newManifest, swap, into(A), [...A], DEPLOYED);
  expect(sum(rest, "withdrawn")).toBe(EXPECT - part);
  await silentDead(A);
}, 900_000);

it("넷째 검토 «전부 바꾼 뒤»: 원장이 없는 폴더에서 넣기를 돌리면 적지 않고 멈춘다 · --keep-out 143 을 권하지 않는다", async () => {
  expect(await statusOf(added())).toMatchObject({ approved: EXPECT });
  await writeElsewhere(EXPECT);
  // 처음 폴더로 되돌리면 143문항이 모두 돌아온다.
  const back = await swapRevert(host, swap, into(A), [...A], DEPLOYED);
  expect([sum(back, "closed"), sum(back, "reopened"), sum(back, "kept")]).toEqual([EXPECT, EXPECT, 0]);
  await silentDead(A);
}, 900_000);
