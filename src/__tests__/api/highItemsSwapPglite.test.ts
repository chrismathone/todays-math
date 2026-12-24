// @vitest-environment node
/**
 * 공개한 문항을 한 문항씩 바꾸는 도구(`swap.ts`)를 메모리 PostgreSQL에서 돌린다. 운영 DB는 부르지 않는다.
 *
 * 옛 명부(`published/a75dd82….json.gz`)의 묶음 셋을 먼저 공개한 운영을 세운다. 그대로인 행은 지금 코드로 다시
 * 만들고, 옛 행은 고치기 전에 받아 둔 고정본(`<옛>.retired-items.json.gz`)에서 넣는다 — 넣을 때 옛 명부의 지문과
 * 견주므로 고정본이 운영의 글 그대로인지도 여기서 본다. 운영처럼 승인 표가 있고, 옛 행의 승인은 묶음마다 다른
 * 옛 지문(b24267… · 3f0406… · a75dd82…)으로 들어가 있다. 이 세계에서는 모든 명령이 표로 판정한다.
 *
 * 순서가 틀릴 때(A · F · G) · 끊길 때 · 사전 확인 뒤에 바뀔 때(묶음마다 다시 보기) · 옛 행이 이미 빠져 있을 때(C)
 * · 원장이 모자랄 때(B) · 되돌릴 때를 본다.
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
  inspect,
  releaseBatch,
  writeBatch,
  type Absent,
  type Host,
  type Tx,
} from "../../../scripts/qa/high-items/adoption/store";
import {
  addedOf,
  assertExpected,
  deployedAt,
  diffManifests,
  only,
  replacementsAgainst,
  retiredRowsOf,
  swapCutover,
  swapRelease,
  swapReset,
  swapRevert,
  swapState,
  swapWithdraw,
  swapWrite,
  type Deployed,
  type Swap,
  type SwapLine,
} from "../../../scripts/qa/high-items/adoption/swap";
import type { PendingAdoptionItem } from "@/lib/examStudy/storePendingAdoption";
import entries from "@/lib/problem/highItemEntries.json";
import { OPEN_MANIFESTS } from "@/lib/problem/engineApprovalManifests";
import { openHighCommon1World } from "../helpers/highCommon1World";
import { pglitePrisma } from "../helpers/pglitePrisma";
import type { Db } from "../helpers/textbookPglite";

/** 운영에 나가 있는 명부. 이 판의 문항을 고쳐 바꾼다. */
const OLD = "4594f7fd97353cb841ef487897e51b6d774f82caaadc10b3737aff8b79dcce39";
/** 옛 행 143개의 고치기 전 글(고정본)은 이 판에서 받아 두었다. 옛 행의 글은 그 뒤 판에서도 같다. */
const FIXTURE = "a75dd82cfa304ec11afdffa3d0beab26301766edfd1b9c21867948fb4bcb4709";
/** 그보다 앞서 공개한 명부들. 운영의 승인 표에는 옛 행마다 그 행을 처음 실은 판의 지문이 있다. */
const EARLIER = [
  "b24267554061c2b7872c704ecd0fae4aa1d03b027c71444aaafaa3585c821046",
  "3f0406ce26cb9e651e1cc8572a75b2cf1e4fcdc20fa3ab7b4baa5aae0c26eab4",
  FIXTURE,
];
/** 이 교체로 바꾸는 문항 수(보고서 §1) */
const EXPECT = 143;
// 교체 명부(4b3f061… — 운영에 낸 판). 지금 명부는 그 뒤에 첫 공개 차시를 더했으므로 보관한 판으로 본다.
const newJson = readPublished("4b3f061cc21a61910627cb39d3cf1373b9b219ada7a70a490e8bb1a8b5dc109f");
const oldJson = readPublished(OLD);
const fixture = JSON.parse(
  gunzipSync(
    readFileSync(
      publishedPath(FIXTURE).replace(/\.json\.gz$/, ".retired-items.json.gz"),
    ),
  ).toString("utf8"),
) as { oldSha: string; items: { batch: string; item: PendingAdoptionItem }[] };
const [oldManifest, newManifest] = [oldJson, newJson].map(
  (j) => JSON.parse(j) as ItemManifest,
);
const full = diffManifests(oldJson, newJson);
/** 내용이 바뀐 행 · 해설만 바뀐 행(발문이 옛 행과 같다) · 서술형 채점 기준을 고친 행이 고루 든 묶음 */
const KEYS = ["HC10101/서술형", "HC10102/객관식", "HC10201/서술형"];
const swap: Swap = only(full, KEYS);
const ADDED = swap.batches.reduce((n, s) => n + s.added.length, 0);
const RETIRED = swap.batches.reduce((n, s) => n + s.retired.length, 0);
const { retired, olds } = replacementsAgainst(newJson, [oldJson]);
const made = new Map<string, PendingAdoptionItem[]>();
/** 운영에 배포된 코드: 지금의 OPEN_MANIFESTS(새 명부 포함)와 엔진 목록(새 행 포함) */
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
const ledger: SwapLine[] = [];
const keep = (into: SwapLine[] = ledger) => (lines: readonly SwapLine[]) => {
  into.push(...lines);
};

const rows = async <T>(sql: string, values: unknown[] = []) =>
  (await pg.query<T>(sql, values)).rows;
const ids = (bs: readonly Batch[]) =>
  bs.flatMap((b) => b.rows.map((r) => r.externalId));
/** 묶음의 행을 상태별로 센다. 잠금은 상태와 따로. */
const statusOf = async (bs: readonly Batch[]) =>
  (
    await rows<{
      pending: number;
      approved: number;
      rejected: number;
      locked: number;
      n: number;
    }>(
      `SELECT count(*) FILTER (WHERE review_status = 'pending')::int AS pending,
         count(*) FILTER (WHERE review_status = 'approved')::int AS approved,
         count(*) FILTER (WHERE review_status = 'rejected')::int AS rejected,
         count(*) FILTER (WHERE NOT direct_use_allowed)::int AS locked,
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
const idOf = async (externalId: string) =>
  (
    await rows<{ id: string }>(
      "SELECT id::text AS id FROM problem WHERE external_id = $1::text",
      [externalId],
    )
  )[0]!.id;
/** 묶음의 행마다 승인 표에 `sha` 로 넣는다(운영에 먼저 채운 것처럼). */
async function approveAs(b: Batch, sha: string, only?: readonly string[]) {
  const live = new Map(
    (
      await rows<{ id: string; ext: string }>(
        "SELECT id::text AS id, external_id AS ext FROM problem WHERE external_id = ANY($1::text[])",
        [ids([b])],
      )
    ).map((r) => [r.ext, r.id]),
  );
  const list = entriesOf(b)
    .map((e, i) => ({
      ...e,
      problemId: live.get(e.externalId)!,
      manifestSha: sha,
      rowDigest: b.rows[i]!.rowDigest,
    }))
    .filter((e) => !only || only.includes(e.externalId));
  await client.$queryRaw(approvalInsertSql(list));
}
const setStatus = (externalId: string, status: string) =>
  pg.query(
    "UPDATE problem SET review_status = $2::text::review_status WHERE external_id = $1::text",
    [externalId, status],
  );
/** 고른 행만 정한 상태로 두고 나머지는 그대로인지 보려는 스냅숏 */
const snapshot = async () =>
  rows<{ ext: string; status: string; direct: boolean; sha: string | null }>(
    `SELECT p.external_id AS ext, p.review_status::text AS status, p.direct_use_allowed AS direct,
       a.manifest_sha AS sha
     FROM problem p LEFT JOIN problem_engine_approval a ON a.problem_id = p.id
     WHERE p.external_id = ANY($1::text[]) ORDER BY p.external_id`,
    [[...ids(addedBatches()), ...ids(retiredBatches())]],
  );

beforeAll(async () => {
  expect(fixture.oldSha).toBe(FIXTURE);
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
  // 옛 명부로 공개한 운영: 묶음 셋을 넣고 승인한 뒤, 승인 표에 묶음마다 다른 옛 지문으로 채운다.
  const old = new Map(fixture.items.map((f) => [f.item.externalId, f.item]));
  const none: Absent[] = [];
  const shas = [...EARLIER, OLD];
  for (const [i, s] of swap.batches.entries()) {
    const items = await replayBatch(s.next);
    made.set(s.key, items);
    const byId = new Map(items.map((x) => [x.externalId, x]));
    const before = s.old.rows.map(
      (r) => byId.get(r.externalId) ?? old.get(r.externalId)!,
    );
    await writeBatch(host, oldManifest, s.old, before, (l) => {
      none.push(...l);
    });
    await releaseBatch(host, oldManifest, s.old, false);
    await approveAs(s.old, shas[i]!);
  }
  untouched = await outside();
}, 600_000);
afterAll(async () => {
  await client?.$disconnect();
  await pg?.close();
});

it("두 명부를 외부 ID로 견준다 — 그대로인 행은 지문까지 같고, 고친 행은 새 ID로만 있고 옛 행과 하나씩 짝을 이룬다", () => {
  expect(EARLIER.every((s) => OPEN_MANIFESTS.some((m) => m.sha256 === s))).toBe(true);
  expect(full.oldSha).toBe(OLD);
  expect(full.fresh).toEqual([]);
  const count = (m: ItemManifest) =>
    m.batches.reduce((n, b) => n + b.rows.length, 0);
  const added = full.batches.reduce((n, s) => n + s.added.length, 0);
  expect(count(newManifest)).toBe(7200);
  expect(added).toBe(EXPECT);
  expect(full.kept + added).toBe(count(newManifest));
  expect(full.kept + full.batches.reduce((n, s) => n + s.retired.length, 0)).toBe(
    count(oldManifest),
  );
  // 짝은 같은 유형 · 같은 씨앗이다.
  for (const s of full.batches) {
    expect(s.pairs).toHaveLength(s.retired.length);
    for (const p of s.pairs) expect(p.next.familyId).toBe(p.old.familyId);
  }
  // 고정본은 옛 행 전부이고 그 밖의 행은 없다.
  expect(fixture.items.map((f) => f.item.externalId).sort()).toEqual(
    full.batches.flatMap((s) => s.retired.map((r) => r.externalId)).sort(),
  );
  expect(swap.batches.map((s) => s.key)).toEqual(KEYS);
  // 같은 ID의 지문이 바뀌면(제자리에서 고친 것) 이 도구로는 바꾸지 않는다.
  const moved = JSON.parse(newJson) as ItemManifest;
  moved.batches[0]!.rows[0]!.rowDigest = "0".repeat(64);
  expect(() => diffManifests(oldJson, JSON.stringify(moved))).toThrow(
    "같은 ID의 지문이 바뀌었다",
  );
});

it("짝이 없으면 멈춘다 · 바꾸는 수가 확인한 수와 다르면 멈춘다 · --batches 는 고른 묶음만", () => {
  // 새 행의 씨앗을 바꾸면 옛 행과 같은 자리가 아니다.
  const s = full.batches.find((x) => x.key === "HC10102/객관식")!;
  const moved = JSON.parse(newJson) as ItemManifest;
  const b = moved.batches.find((x) => x.key === s.key)!;
  const recipe = b.recipes.find((r) => r.externalIds.includes(s.added[0]!.externalId))!;
  recipe.seed = 987_654_321;
  expect(() => diffManifests(oldJson, JSON.stringify(moved))).toThrow("짝이 없");
  expect(() => assertExpected(full, EXPECT)).not.toThrow();
  expect(() => assertExpected(full, 141)).toThrow("바꾸는 문항이 141개가 아니다");
  expect(only(full).batches).toHaveLength(full.batches.length);
  expect(only(full, []).batches).toEqual([]);
  expect(() => only(full, ["HC10301/객관식"])).toThrow("바꿀 행이 없는 묶음");
  // 일반 write · release 가 알아보는 짝: 바뀐 묶음마다 옛 행 전부
  expect([...olds.keys()].sort()).toEqual(full.batches.map((x) => x.key).sort());
  expect([...olds.values()].flat()).toHaveLength(EXPECT);
  expect(retired.size).toBe(EXPECT);
});

it("배포된 커밋을 git 으로 읽는다 — 커밋이 아니거나 origin/main 에 없으면 멈춘다", () => {
  const files: Record<string, string> = {
    "src/lib/problem/engineApprovalManifests.ts": `export const OPEN_MANIFESTS = [{ sha256: "${OLD}", note: "" }, { sha256:  "${swap.newSha}" }];`,
    "src/lib/problem/highItemEntries.json": JSON.stringify({
      groups: [{ externalIds: ["a", "b"] }, { externalIds: ["c"] }],
    }),
  };
  let onMain = true;
  const show = (...args: string[]) => {
    if (args[0] === "rev-parse") return "0123456789abcdef0123456789abcdef01234567\n";
    if (args[0] === "merge-base") {
      expect(args).toEqual(["merge-base", "--is-ancestor", "0123456789abcdef0123456789abcdef01234567", "origin/main"]);
      if (!onMain) throw new Error("exit 1");
      return "";
    }
    const [, file] = args[1]!.split(":");
    return files[file!]!;
  };
  const d = deployedAt("0123456", show);
  expect(d.commit).toBe("0123456789abcdef0123456789abcdef01234567");
  expect(d.manifests).toEqual([OLD, swap.newSha]);
  expect([...d.listed]).toEqual(["a", "b", "c"]);
  expect(() => deployedAt("HEAD; rm", show)).toThrow("커밋이 아니다");
  onMain = false;
  expect(() => deployedAt("0123456", show)).toThrow("origin/main 에 없다");
});

it("겹침 검사의 예외는 «바꾸는 옛 행»으로 넘긴 것뿐이다 — 없으면 예외가 없고, 다른 유형이면 여전히 겹침이다", async () => {
  const batches = swap.batches.map((s) => s.next);
  const plain = await inspect(client, newManifest, batches, new Map());
  // 해설만 고친 문항은 옛 행과 발문이 같다.
  expect(plain.conflicts.length).toBeGreaterThan(0);
  const excused = await inspect(client, newManifest, batches, new Map(), retired);
  expect(excused.conflicts).toEqual([]);
  const other = new Map([...retired].map(([id]) => [id, "다른 유형"]));
  expect(
    (await inspect(client, newManifest, batches, new Map(), other)).conflicts,
  ).toEqual(plain.conflicts);
}, 240_000);

it("순서가 틀리면 멈추고 아무것도 바꾸지 않는다 — 넣기 전 승인 · 넣기 전 거두기 · 배포 안 된 지문", async () => {
  const before = await snapshot();
  await expect(swapRelease(host, newManifest, swap)).rejects.toThrow("새 행이 DB에 없다");
  await expect(
    swapWithdraw(host, newManifest, swap, keep(), [], DEPLOYED),
  ).rejects.toThrow("새 행이 DB에 없다");
  await expect(
    swapCutover(host, newManifest, swap, keep(), [], DEPLOYED),
  ).rejects.toThrow("새 행이 DB에 없다");
  // 새 지문이 배포되지 않았다(배포된 커밋의 OPEN_MANIFESTS 에 없다).
  const stale: Deployed = { ...DEPLOYED, manifests: [...EARLIER, OLD] };
  await expect(
    swapCutover(host, newManifest, swap, keep(), [], stale),
  ).rejects.toThrow("OPEN_MANIFESTS 에 새 명부가 없다");
  await expect(
    swapWithdraw(host, newManifest, swap, keep(), [], stale),
  ).rejects.toThrow("OPEN_MANIFESTS 에 새 명부가 없다");
  // 승인 표로 판정해도 엔진 목록에 새 행이 없으면 멈춘다(표를 끄면 그 문항이 옛 판 · 새 판 둘 다 빠진다).
  const unlisted: Deployed = { ...DEPLOYED, listed: new Set() };
  await expect(
    swapCutover(host, newManifest, swap, keep(), [], unlisted),
  ).rejects.toThrow("목록에 새 행이 없다");
  // 빈 묶음 목록은 아무것도 하지 않는다.
  const empty = only(full, []);
  expect(await swapCutover(host, newManifest, empty, keep(), [], DEPLOYED)).toEqual([]);
  expect(await swapRevert(host, empty, keep(), [], DEPLOYED)).toEqual([]);
  expect(await swapRelease(host, newManifest, empty)).toEqual([]);
  expect(ledger).toEqual([]);
  expect(await snapshot()).toEqual(before);
}, 240_000);

it("일반 write 는 옛 행이 아직 출제 중인 교체 묶음을 넣지 않는다 — swap 으로 바꾼다", async () => {
  const s = swap.batches[0]!;
  await expect(
    writeBatch(host, newManifest, s.next, made.get(s.key)!, () => {}, retired, olds.get(s.key)),
  ).rejects.toThrow("swap 명령으로 바꾼다");
  expect(await statusOf([addedOf(s)])).toMatchObject({ n: 0 });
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
    swapWrite(host, newManifest, swap, s, made.get(s.key)!, keep(lines)),
  ).rejects.toThrow();
  await pg.exec("DROP TRIGGER refuse ON problem_engine_approval");
  // 원장은 쓰기 전에 적혔지만 문항은 하나도 남지 않았다. 다시 돌리면 그대로 넣는다.
  expect(lines).toHaveLength(s.added.length);
  expect(await statusOf([addedOf(s)])).toMatchObject({ n: 0 });
}, 240_000);

it("끊긴 뒤 다시 돌리면 남은 묶음만 넣고, 두 번 돌려도 늘지 않는다", async () => {
  let calls = 0;
  const failing = (lines: readonly SwapLine[]) => {
    if (++calls === 3) throw new Error("끊김"); // 첫 묶음은 줄과 «끝남» 두 번 적는다
    ledger.push(...lines);
  };
  const [first, second] = swap.batches;
  expect(
    await swapWrite(host, newManifest, swap, first!, made.get(first!.key)!, failing),
  ).toEqual({ created: first!.added.length, existing: 0, approved: first!.added.length });
  await expect(
    swapWrite(host, newManifest, swap, second!, made.get(second!.key)!, failing),
  ).rejects.toThrow("끊김");
  expect(await statusOf([addedOf(second!)])).toMatchObject({ n: 0 });
  for (const s of swap.batches)
    await swapWrite(host, newManifest, swap, s, made.get(s.key)!, keep());
  for (const s of swap.batches)
    expect(
      await swapWrite(host, newManifest, swap, s, made.get(s.key)!, keep()),
    ).toEqual({ created: 0, existing: s.added.length, approved: 0 });
  const added = ledger.filter((l) => l.kind === "added");
  expect(new Set(added.map((l) => l.externalId)).size).toBe(ADDED);
  expect(added).toHaveLength(ADDED);
  expect(await statusOf(addedBatches())).toMatchObject({ pending: ADDED, n: ADDED });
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

it("일반 release 도 옛 행이 출제 중이면 새 행을 열지 않는다", async () => {
  const s = swap.batches[0]!;
  await expect(
    releaseBatch(host, newManifest, addedOf(s), undefined, retired, olds.get(s.key)),
  ).rejects.toThrow("swap 명령으로 바꾼다");
  expect(await statusOf([addedOf(s)])).toMatchObject({ approved: 0 });
}, 240_000);

it("옛 행의 지문이 명부와 다르면 아무 묶음도 바꾸지 않는다", async () => {
  const before = await snapshot();
  // 운영의 옛 행이 명부를 만든 뒤에 바뀐 것과 같다(DB 를 고치면 트리거가 다른 칸까지 비워 되돌릴 수 없다).
  const odd: Swap = structuredClone(swap);
  const victim = odd.batches[2]!.retired[0]!;
  victim.rowDigest = "0".repeat(64);
  for (const run of [
    () => swapCutover(host, newManifest, odd, keep(), [], DEPLOYED),
    () => swapRelease(host, newManifest, odd),
    () => swapRevert(host, odd, keep(), [], DEPLOYED),
  ])
    await expect(run()).rejects.toThrow(`명부와 지문이 다른 옛 행 ${victim.externalId}`);
  expect(await snapshot()).toEqual(before);
  expect(ledger.filter((l) => l.kind !== "added" && l.kind !== "finished")).toEqual([]);
}, 240_000);

it("새 행만 승인하면 옛 행과 함께 출제된다 — swap-check 가 그 수를 센다", async () => {
  // 운영에서는 이 명령 대신 swap-cutover 를 쓴다. 여기서는 «함께 출제»를 세우려고 묶음 하나만 연다.
  const one = only(swap, [swap.batches[0]!.key]);
  await swapRelease(host, newManifest, one);
  const seen = await host.$transaction((tx) => swapState(tx as Tx, swap));
  expect(seen.mode).toBe("승인 표");
  expect(seen.batches.map((b) => b.bothLive)).toEqual([
    swap.batches[0]!.pairs.length,
    0,
    0,
  ]);
  expect(seen.batches[0]!.retired.approvals).toEqual({ [EARLIER[0]!]: swap.batches[0]!.retired.length });
}, 240_000);

it("묶음마다 한 거래에서 새 행을 승인하고 옛 행을 반려로 — 사전 확인 뒤에 바뀐 묶음에서는 멈춘다", async () => {
  const [first, second, third] = swap.batches;
  // 이미 출제되지 않던 옛 행: 누가 반려한 것 하나 · 잠근 것 하나(되돌려도 승인하지 않는다).
  const rejected = second!.retired[0]!.externalId;
  const locked = second!.retired[1]!.externalId;
  await setStatus(rejected, "rejected");
  await pg.query(
    "UPDATE problem SET direct_use_allowed = false WHERE external_id = $1::text",
    [locked],
  );
  await pg.query("DELETE FROM bank_scope_dirty_unit");
  // 사전 확인이 끝난 뒤, 셋째 묶음의 새 행 하나의 승인이 옛 지문으로 바뀐다(다른 도구가 다시 넣었다).
  const odd = third!.added[0]!.externalId;
  const between = async (key: string) => {
    if (key !== third!.key) return;
    await pg.query("DELETE FROM problem_engine_approval WHERE problem_id = $1::uuid", [
      await idOf(odd),
    ]);
    await approveAs(addedOf(third!), OLD, [odd]);
  };
  await expect(
    swapCutover(host, newManifest, swap, keep(), [...ledger], DEPLOYED, { between }),
  ).rejects.toThrow(`새 행의 승인이 새 명부와 맞지 않는다 ${odd}`);
  // 앞의 두 묶음은 바뀌었고 셋째 묶음은 그대로다(새 행도 승인되지 않았다). 사람이 뺀 옛 행 둘의 새 행은 열지 않고
  // 검수 대기로 두었다.
  expect(await statusOf([addedOf(first!), addedOf(second!)])).toMatchObject({
    approved: first!.added.length + second!.added.length - 2,
    pending: 2,
  });
  expect(await statusOf([retiredRowsOf(first!)])).toMatchObject({
    rejected: first!.retired.length,
  });
  expect(await statusOf([addedOf(third!)])).toMatchObject({ approved: 0 });
  expect(await statusOf([retiredRowsOf(third!)])).toMatchObject({
    approved: third!.retired.length,
  });
  // 바뀐 행의 단원은 범위 수를 다시 센다(트리거가 표시했다).
  const dirty = new Set(
    (await rows<{ u: string }>("SELECT DISTINCT unit_id::text AS u FROM bank_scope_dirty_unit")).map(
      (r) => r.u,
    ),
  );
  expect(dirty.has(first!.next.unitId) && dirty.has(second!.next.unitId)).toBe(true);
  // 고쳐 놓고 다시 돌리면 남은 것만 한다. 두 번 돌려도 같다. 검수 대기로 둔 새 행은 돌릴 때마다 다시 보인다(상태다).
  const pairOf = (old: string) => second!.pairs.find((p) => p.old.externalId === old)!.next.externalId;
  const kept = [pairOf(rejected), pairOf(locked)];
  await pg.query("DELETE FROM problem_engine_approval WHERE problem_id = $1::uuid", [
    await idOf(odd),
  ]);
  await approveAs(addedOf(third!), swap.newSha, [odd]);
  expect(
    await swapCutover(host, newManifest, swap, keep(), [...ledger], DEPLOYED),
  ).toEqual([
    { batch: first!.key, withdrawn: 0, held: [], elsewhere: 0 },
    { batch: second!.key, withdrawn: 0, held: kept, elsewhere: 0 },
    { batch: third!.key, withdrawn: third!.retired.length, held: [], elsewhere: 0 },
  ]);
  const n = ledger.length;
  expect(
    await swapCutover(host, newManifest, swap, keep(), [...ledger], DEPLOYED),
  ).toEqual(
    swap.batches.map((s) => ({
      batch: s.key,
      withdrawn: 0,
      held: s.key === second!.key ? kept : [],
      elsewhere: 0,
    })),
  );
  expect(ledger).toHaveLength(n);
  expect(ledger.filter((l) => l.kind === "held").map((l) => l.externalId)).toEqual([
    pairOf(rejected),
    pairOf(locked),
  ]);
  const withdrawn = ledger.filter((l) => l.kind === "withdrawn");
  expect(withdrawn).toHaveLength(RETIRED - 2);
  expect(
    ledger
      .filter((l) => l.kind === "out")
      .map((l) => [l.externalId, (l as { status: string }).status, (l as { locked: boolean }).locked]),
  ).toEqual([
    [rejected, "rejected", false],
    [locked, "approved", true],
  ]);
  // 옛 행은 글 그대로 남아 있다(시험지 · 교재가 가리킨다). 출제에서만 빠졌다.
  expect(await statusOf(retiredBatches())).toEqual({
    pending: 0,
    approved: 1,
    rejected: RETIRED - 1,
    locked: 1,
    n: RETIRED,
  });
  expect(await statusOf(addedBatches())).toMatchObject({ approved: ADDED - 2, pending: 2 });
  const seen = await host.$transaction((tx) => swapState(tx as Tx, swap, ledger));
  expect(seen.batches.every((b) => b.bothLive === 0 && b.bothDead === 0)).toBe(true);
  expect(seen.batches[1]!.held).toEqual([pairOf(rejected), pairOf(locked)]);
  expect(seen.batches[1]!.keptOut).toEqual([rejected, locked]);
  expect(await outside()).toBe(untouched);
}, 600_000);

it("되돌리기는 원장이 모자라면 아무것도 바꾸지 않는다 · 옛 행이 배포된 지문으로 승인돼 있지 않아도", async () => {
  const before = await snapshot();
  const missing = ledger.find((l) => l.kind === "withdrawn")!;
  await expect(
    swapRevert(
      host,
      swap,
      keep(),
      ledger.filter((l) => l !== missing),
      DEPLOYED,
    ),
  ).rejects.toThrow("다시 열 수 있는지 모르는 옛 행 1개 — 아무것도 바꾸지 않았다");
  // 사람이 뺀 옛 행 둘은 다시 열지 않는다 — 그 수를 확인받는다.
  await expect(swapRevert(host, swap, keep(), [...ledger], DEPLOYED)).rejects.toThrow(
    "되돌리면 옛 것과 새 것이 모두 나오지 않게 되는 문항 2개",
  );
  // 첫 묶음의 옛 행이 승인된 판(b24267…)이 배포된 코드에서 빠졌다.
  const narrow: Deployed = {
    ...DEPLOYED,
    manifests: DEPLOYED.manifests.filter((m) => m !== EARLIER[0]),
  };
  await expect(swapRevert(host, swap, keep(), [...ledger], narrow, { keepOut: 2 })).rejects.toThrow(
    "되살릴 옛 행의 자격",
  );
  expect(await snapshot()).toEqual(before);
  expect(ledger.filter((l) => l.kind === "closed")).toEqual([]);
}, 240_000);


it("되돌리면 한 거래에서 거둔 옛 행이 다시 열리고 새 행은 반려로 — 이미 빠져 있던 옛 행은 그대로 · 두 번 돌려도 같다", async () => {
  // 옛 행의 승인은 b24267… · 3f0406… · a75dd82… 로 갈려 있다.
  expect(await swapRevert(host, swap, keep(), [...ledger], DEPLOYED, { keepOut: 2 })).toEqual(
    swap.batches.map((s, i) => ({
      batch: s.key,
      closed: s.added.length - (i === 1 ? 2 : 0),
      reopened: s.retired.length - (i === 1 ? 2 : 0),
      kept: i === 1 ? 2 : 0,
    })),
  );
  expect(await swapRevert(host, swap, keep(), [...ledger], DEPLOYED, { keepOut: 2 })).toEqual(
    swap.batches.map((s, i) => ({ batch: s.key, closed: 0, reopened: 0, kept: i === 1 ? 2 : 0 })),
  );
  expect(await statusOf(retiredBatches())).toEqual({
    pending: 0,
    approved: RETIRED - 1,
    rejected: 1,
    locked: 1,
    n: RETIRED,
  });
  // 검수 대기로 둔 새 행 둘은 그대로다.
  expect(await statusOf(addedBatches())).toMatchObject({
    rejected: ADDED - 2,
    pending: 2,
    approved: 0,
  });
  // 되돌린 새 행은 다시 열지 않는다(사람이 정한다).
  await expect(
    swapCutover(host, newManifest, swap, keep(), [...ledger], DEPLOYED),
  ).rejects.toThrow("열 수 없는 새 행");
  expect(await outside()).toBe(untouched);
}, 600_000);

it("다시 바꾸려면 도구가 닫은 새 행을 검수 대기로 돌린다 — 거둔 옛 행은 검수 대기 목록에 오르지 않는다", async () => {
  const reset = await swapReset(host, swap, keep(), [...ledger]);
  expect(reset.map((r) => r.pended)).toEqual(
    swap.batches.map((s, i) => s.added.length - (i === 1 ? 2 : 0)),
  );
  expect(reset.flatMap((r) => r.untouched)).toEqual([]);
  await swapCutover(host, newManifest, swap, keep(), [...ledger], DEPLOYED);
  // 반려는 검수 대기가 아니다. 잠긴 옛 행 하나는 승인인 채로 출제되지 않는다.
  expect(await statusOf(retiredBatches())).toMatchObject({ pending: 0, approved: 1 });
  expect(await statusOf(addedBatches())).toMatchObject({ approved: ADDED - 2, pending: 2 });
  const seen = await host.$transaction((tx) => swapState(tx as Tx, swap, ledger));
  expect(seen.batches.every((b) => b.bothLive === 0 && b.bothDead === 0)).toBe(true);
  expect(await outside()).toBe(untouched);
}, 600_000);
