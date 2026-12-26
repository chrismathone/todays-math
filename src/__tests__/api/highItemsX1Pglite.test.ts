// @vitest-environment node
/**
 * 늘린 판(x1)의 차시를 운영에 올리는 길을 메모리 PostgreSQL에서 한 바퀴 돈다. 운영 DB는 부르지 않는다.
 * 확장 판 HC10104 · HC10105 · HC10106 만 쓴다(다른 가지의 차시를 끌어오지 않는다).
 *
 * 공개한 판의 같은 차시 9묶음이 승인 표로 열린 운영 위에서:
 *   넣기(검수 대기 · 공개 판과 발문 겹침 검사) → 지문이 열리기 전에는 공개 못 함 → 승인 표 채우기(올린 묶음만 ·
 *   다시 돌리면 0) → 공개 → 목록과 표가 같은 문항을 고르는가 → 시험지 한 장에 공개 판과 늘린 판의 같은 유형이
 *   함께 나오지 않는가 → 거두기(공개 판은 그대로)
 * 운영의 `OPEN_MANIFESTS` 와 엔진 목록(`highItemEntries.json`)에는 이 시험이 만든 x1 명부의 지문과 묶음을 더한다
 * (`entries.ts --with x1` 이 쓰는 것과 같은 함수). 저장소의 파일은 바꾸지 않는다.
 */
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => {
  // 고등 문항의 자격을 승인 표로 읽는다(운영의 `ENGINE_APPROVAL_TABLE=on`).
  process.env.ENGINE_APPROVAL_TABLE = "on";
  return {
    client: null as unknown,
    entries: null as unknown,
    extra: [] as { sha256: string; note: string }[],
  };
});
vi.mock("@/lib/db", () => ({
  get db() {
    return state.client;
  },
}));
vi.mock("@/lib/problem/highItemEntries.json", async (real) => ({
  default: state.entries ?? ((await real()) as { default: unknown }).default,
}));
vi.mock("@/lib/problem/engineApprovalManifests", async (real) => {
  const m = (await real()) as {
    OPEN_MANIFESTS: readonly { sha256: string; note: string }[];
  };
  return { ...m, OPEN_MANIFESTS: [...m.OPEN_MANIFESTS, ...state.extra] };
});

import type { HighItemFamily } from "@/lib/examStudy/families/high/family";
import type {
  Batch,
  ItemManifest,
} from "../../../scripts/qa/high-items/adoption/manifest";
import type { Host } from "../../../scripts/qa/high-items/adoption/store";
import type { Db } from "../helpers/textbookPglite";

const LESSONS = ["HC10104", "HC10105", "HC10106"];
type Mods = {
  store: typeof import("../../../scripts/qa/high-items/adoption/store");
  manifest: typeof import("../../../scripts/qa/high-items/adoption/manifest");
  entries: typeof import("../../../scripts/qa/high-items/adoption/entries");
  rows: typeof import("../../../scripts/qa/engine-approval/rows");
  compare: typeof import("../../../scripts/qa/engine-approval/compare");
  provenance: typeof import("@/lib/problem/engineProvenance");
  opened: typeof import("@/lib/problem/engineApprovalManifests");
  bank: typeof import("@/lib/unifiedBankSelection");
  family: typeof import("@/lib/generator/familyKey");
};
let M: Mods;
let pg: Db;
let client: PrismaClient;
let host: Host;
let pubJson: string;
let pub: ItemManifest;
let pubBatches: Batch[];
let x1Json: string;
let x1: ItemManifest;
let X1_SHA: string;
let families: readonly HighItemFamily[];

const rows = async <T>(sql: string, values: unknown[] = []) =>
  (await pg.query<T>(sql, values)).rows;
const idsOf = (bs: readonly Batch[]) =>
  bs.flatMap((b) => b.rows.map((r) => r.externalId));
const statusOf = async (bs: readonly Batch[]) =>
  (
    await rows<{ pending: number; approved: number; n: number }>(
      `SELECT count(*)::int AS n,
         count(*) FILTER (WHERE review_status = 'pending')::int AS pending,
         count(*) FILTER (WHERE review_status = 'approved')::int AS approved
       FROM problem WHERE external_id = ANY($1::text[])`,
      [idsOf(bs)],
    )
  )[0]!;
type Chosen = {
  id: string;
  unitId: string;
  familyKey: string;
  external: string;
};
const rowsOf = (ids: readonly string[]) =>
  rows<Chosen>(
    `SELECT id::text, unit_id::text AS "unitId", family_key AS "familyKey", external_id AS external
     FROM problem WHERE id = ANY($1::uuid[])`,
    [ids],
  );
/** 세 차시에서 형식마다 `n` 문항씩, 엔진 문항만 */
const sheet = async (n: number) => {
  const units = [...new Set(pubBatches.map((b) => b.unitId))];
  const { problems } = await M.bank.composeUnifiedBankProblems(
    {
      identity: "question",
      allocations: units.map((unitId) => ({ unitId, count: 3 * n })),
      filters: "sourceGroup=engine",
      formats: { 객관식: 3 * n, 단답형: 3 * n, 서술형: 3 * n },
    } as Parameters<typeof M.bank.composeUnifiedBankProblems>[0],
    { recentProblemIds: async () => [] },
    true,
  );
  return rowsOf(problems.map((p) => p.id));
};

beforeAll(async () => {
  const { buildManifest, unitsOf } =
    await import("../../../scripts/qa/high-items/adoption/build");
  const entries =
    await import("../../../scripts/qa/high-items/adoption/entries");
  const { sha256 } = await import("../../../scripts/db/problem-actual-format");
  pubJson = entries.readItemManifest();
  pub = JSON.parse(pubJson) as ItemManifest;
  pubBatches = pub.batches.filter((b) => LESSONS.includes(b.lesson));
  x1 = await buildManifest(unitsOf(pub), "x1", new Set(LESSONS));
  x1Json = JSON.stringify(x1, null, 1) + "\n";
  X1_SHA = sha256(x1Json);
  // 운영에 올릴 때: 얼린 묶음을 목록에 더하고(`entries.ts --with x1`) x1 명부의 지문을 연다.
  state.entries = entries.withRetired(
    entries.buildItemEntries(pubJson, {
      json: x1Json,
      batches: x1.batches.map((b) => b.key),
    }),
    pubJson,
  );
  state.extra = [{ sha256: X1_SHA, note: "시험의 x1 명부" }];
  vi.resetModules();
  M = {
    store: await import("../../../scripts/qa/high-items/adoption/store"),
    manifest: await import("../../../scripts/qa/high-items/adoption/manifest"),
    entries: await import("../../../scripts/qa/high-items/adoption/entries"),
    rows: await import("../../../scripts/qa/engine-approval/rows"),
    compare: await import("../../../scripts/qa/engine-approval/compare"),
    provenance: await import("@/lib/problem/engineProvenance"),
    opened: await import("@/lib/problem/engineApprovalManifests"),
    bank: await import("@/lib/unifiedBankSelection"),
    family: await import("@/lib/generator/familyKey"),
  };
  families = (
    await import("@/lib/examStudy/families/high/expansion")
  ).x1Families();
  const { openHighCommon1World, recoveryManifest } =
    await import("../helpers/highCommon1World");
  const recovery =
    await import("../../../scripts/qa/high-gap-audit/adoption/store");
  const { pglitePrisma } = await import("../helpers/pglitePrisma");
  const world = await openHighCommon1World(undefined, pub.batches);
  pg = world.pg;
  client = pglitePrisma(pg, "high-items-x1").client;
  state.client = client;
  host = client as unknown as Host;
  await pg.query(
    `INSERT INTO bank_read_revision (id, format_version) VALUES (1, $1::text)
     ON CONFLICT (id) DO UPDATE SET format_version = $1::text`,
    [pub.formatVersion],
  );
  // 운영: 되살린 849문항이 먼저 승인 표로 열려 있다. 이것을 빼면 엔진 목록에만 있는 옛 행이 남아
  // 목록과 표를 전수로 견줄 때 늘린 판과 상관없는 차이가 난다.
  for (const type of recovery.typesOf(recoveryManifest))
    await recovery.writeType(world.host, recoveryManifest, type, () => {});
  const restored = M.rows.readWanted("recovery");
  const old = await M.rows.plan(client as never, restored);
  expect({ ...old, ready: old.ready.length }).toEqual({
    existing: 0,
    ready: restored.length,
    missing: [],
    faults: [],
  });
  await M.rows.approve(client as never, old.ready);
  for (const type of recovery.typesOf(recoveryManifest))
    await recovery.releaseType(world.host, recoveryManifest, type);
  // 운영: 공개한 판의 같은 차시 9묶음이 승인 표로 열려 있다.
  for (const b of pubBatches)
    await M.store.writeBatch(
      host,
      pub,
      b,
      await M.manifest.replayBatch(b),
      () => {},
    );
  const wanted = M.rows.wantedOf(
    "items",
    pubJson,
    pubBatches.map((b) => b.key),
  );
  const { ready } = await M.rows.plan(client as never, wanted);
  expect(ready).toHaveLength(wanted.length);
  await M.rows.approve(client as never, ready);
  for (const b of pubBatches) await M.store.releaseBatch(host, pub, b, true);
  expect(await statusOf(pubBatches)).toMatchObject({ n: 450, approved: 450 });
}, 1_800_000);
afterAll(async () => {
  await client?.$disconnect();
  await pg?.close();
});

it("명부: 세 차시의 늘린 판 묶음은 판 · 유형 · 발문이 맞고 공개 판과 외부 ID · 발문이 겹치지 않는다", () => {
  expect(M.manifest.manifestFaults(x1)).toEqual([]);
  expect(new Set(x1.batches.map((b) => b.lesson))).toEqual(new Set(LESSONS));
  expect(x1.batches.every((b) => b.edition === "x1")).toBe(true);
  const pubIds = new Set(idsOf(pub.batches));
  const pubText = new Set(
    pub.batches.flatMap((b) => b.rows.map((r) => r.textDigest)),
  );
  expect(idsOf(x1.batches).filter((id) => pubIds.has(id))).toEqual([]);
  expect(
    x1.batches.flatMap((b) => b.rows).filter((r) => pubText.has(r.textDigest)),
  ).toEqual([]);
  // 운영의 지문 목록에 공개 판과 이 시험의 x1 명부가 함께 있다.
  const open = M.opened.OPEN_MANIFESTS.map((m) => m.sha256);
  expect(open).toContain(X1_SHA);
  expect(open).toContain(
    M.rows.wantedOf("items", pubJson, [pubBatches[0]!.key])[0]!.manifestSha,
  );
});

it("넣기: 늘린 판 묶음이 검수 대기로 들어가고, 다시 넣으면 0행이다", async () => {
  for (const b of x1.batches) {
    const items = await M.manifest.replayBatch(b, families);
    expect(await M.store.writeBatch(host, x1, b, items, () => {})).toEqual({
      created: b.rows.length,
      existing: 0,
    });
    expect(await M.store.writeBatch(host, x1, b, items, () => {})).toEqual({
      created: 0,
      existing: b.rows.length,
    });
  }
  expect(await statusOf(x1.batches)).toMatchObject({
    pending: idsOf(x1.batches).length,
  });
}, 1_200_000);

it("넣기: 운영에 같은 발문이 있으면 멈춘다(공개 판 문항의 글을 늘린 문항 하나에 덮어 본다)", async () => {
  const b = x1.batches[0]!;
  const [twin] = await rows<{ content: string }>(
    "SELECT content FROM problem WHERE external_id = $1::text",
    [pubBatches[0]!.rows[0]!.externalId],
  );
  const target = b.rows[0]!;
  // 명부의 발문 지문을 공개 판 문항의 것으로 바꾼 묶음 — 다른 행은 그대로다.
  const forged: Batch = {
    ...b,
    rows: b.rows.map((r) =>
      r === target
        ? { ...r, textDigest: M.manifest.textDigest(twin!.content) }
        : r,
    ),
  };
  await expect(
    M.store.assertNoTwin(client as never, x1, forged),
  ).rejects.toThrow("운영에 같은 발문이 있다");
  await expect(
    M.store.assertNoTwin(client as never, x1, b),
  ).resolves.toBeUndefined();
});

it("공개 전: 승인 표에 넣기 전에는 공개하지 못한다", async () => {
  for (const b of x1.batches)
    await expect(M.store.releaseBatch(host, x1, b, true)).rejects.toThrow(
      "교재 자격 0/",
    );
  expect(await statusOf(x1.batches)).toMatchObject({
    pending: idsOf(x1.batches).length,
  });
});

it("채우기: 올린 묶음만 승인 표에 넣고, 다시 돌리면 0행이다 · 없는 묶음은 멈춘다", async () => {
  expect(() => M.rows.wantedOf("x1", x1Json, ["HC10199/객관식"])).toThrow(
    "명부에 없는 묶음",
  );
  const keys = x1.batches.map((b) => b.key);
  const wanted = M.rows.wantedOf("x1", x1Json, keys);
  expect(wanted).toHaveLength(idsOf(x1.batches).length);
  expect(new Set(wanted.map((w) => w.manifestSha))).toEqual(new Set([X1_SHA]));
  const first = await M.rows.plan(client as never, wanted);
  expect({ ...first, ready: first.ready.length }).toEqual({
    existing: 0,
    ready: wanted.length,
    missing: [],
    faults: [],
  });
  expect(await M.rows.approve(client as never, first.ready)).toBe(
    wanted.length,
  );
  expect(await M.rows.approve(client as never, first.ready)).toBe(0);
  expect(await M.rows.plan(client as never, wanted)).toMatchObject({
    existing: wanted.length,
    ready: [],
    faults: [],
  });
  // 승인 표에 있어도 x1 명부의 지문을 열지 않은 코드(지금 운영의 OPEN_MANIFESTS)로는 공개하지 못한다.
  const closed = M.opened.OPEN_MANIFESTS.map((m) => m.sha256).filter(
    (s) => s !== X1_SHA,
  );
  for (const b of x1.batches)
    await expect(
      host.$transaction((tx) =>
        M.store.releaseIn(tx as never, x1, b, {
          approvalTable: true,
          manifests: closed,
        }),
      ),
    ).rejects.toThrow("교재 자격 0/");
  expect(await statusOf(x1.batches)).toMatchObject({
    pending: idsOf(x1.batches).length,
  });
}, 600_000);

it("공개: 늘린 판 묶음이 열리고, 엔진 목록과 승인 표가 같은 문항을 고른다", async () => {
  for (const b of x1.batches)
    expect(await M.store.releaseBatch(host, x1, b, true)).toEqual({
      opened: b.rows.length,
      rows: b.rows.length,
    });
  const listed = new Set(
    M.provenance.LIVE_HIGH_ENGINE_ENTRIES.map((e) => e.externalId),
  );
  expect(idsOf(x1.batches).filter((id) => !listed.has(id))).toEqual([]);
  const report = await M.compare.compare(client as never);
  expect(report).toMatchObject({ same: true, closed: [], differences: [] });
}, 600_000);

it("시험지 한 장: 늘린 유형은 원래 유형과 같은 유형으로 세어 함께 나오지 않는다", async () => {
  const all = await rowsOf(
    (
      await rows<{ id: string }>(
        "SELECT id::text FROM problem WHERE external_id = ANY($1::text[])",
        [[...idsOf(pubBatches), ...idsOf(x1.batches)]],
      )
    ).map((r) => r.id),
  );
  const byExt = new Map(all.map((r) => [r.external, r]));
  const fid = M.family.familyIdOf;
  // 늘린 유형마다 원래 유형의 문항과 단원 · 유형 열쇠가 같다.
  const byFamily = new Map(families.map((f) => [f.id, f]));
  const pubOf = new Map(
    pubBatches.flatMap((b) =>
      b.rows.map((r) => [r.familyId, r.externalId] as const),
    ),
  );
  let widened = 0;
  for (const b of x1.batches)
    for (const r of b.rows) {
      const base = byFamily.get(r.familyId)!.high.base;
      if (!base) continue;
      widened++;
      expect(fid(byExt.get(r.externalId)!), r.externalId).toBe(
        fid(byExt.get(pubOf.get(base)!)!),
      );
    }
  expect(widened).toBeGreaterThan(0);
  // 제품의 시험지 구성으로 여러 번 뽑는다. 한 장에 같은 유형은 하나뿐이고, 늘린 판 문항도 나온다.
  const x1Ids = new Set(idsOf(x1.batches));
  let fromX1 = 0;
  for (const n of [1, 2, 3]) {
    const chosen = await sheet(n);
    expect(chosen).toHaveLength(9 * n);
    expect(new Set(chosen.map(fid)).size).toBe(chosen.length);
    fromX1 += chosen.filter((r) => x1Ids.has(r.external)).length;
  }
  expect(fromX1).toBeGreaterThan(0);
}, 600_000);

it("거두기: 늘린 판 묶음을 거두면 출제에서 빠지고 공개 판은 그대로다", async () => {
  for (const b of x1.batches)
    expect(await M.store.withdrawBatch(host, b)).toEqual({
      withdrawn: b.rows.length,
    });
  expect(await statusOf(x1.batches)).toMatchObject({
    pending: idsOf(x1.batches).length,
  });
  expect(await statusOf(pubBatches)).toMatchObject({ approved: 450 });
  expect(await M.compare.compare(client as never)).toMatchObject({
    same: true,
    differences: [],
  });
  const x1Ids = new Set(idsOf(x1.batches));
  const chosen = await sheet(2);
  expect(chosen.filter((r) => x1Ids.has(r.external))).toEqual([]);
}, 600_000);

it("엔진 목록: 늘린 판은 올린(얼린) 묶음만 든다 · 명부에 없는 묶음은 멈춘다", () => {
  const one = x1.batches[0]!;
  const made = M.entries.buildItemEntries(pubJson, {
    json: x1Json,
    batches: [one.key],
  });
  const ids = made.groups.flatMap((g) => g.externalIds);
  expect(ids).toHaveLength(idsOf(pub.batches).length + one.rows.length);
  expect(ids.filter((id) => idsOf(x1.batches).includes(id)).sort()).toEqual(
    one.rows.map((r) => r.externalId).sort(),
  );
  expect(() =>
    M.entries.buildItemEntries(pubJson, {
      json: x1Json,
      batches: ["HC10199/객관식"],
    }),
  ).toThrow("명부에 없는 묶음");
});
