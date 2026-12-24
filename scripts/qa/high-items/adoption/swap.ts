/**
 * 공개한 문항을 한 문항씩 바꾼다. 앞서 공개한 명부(옛)와 지금 명부(새)를 외부 ID로 견주어
 *
 *   그대로   두 명부에 같은 ID · 같은 행 지문으로 있다. 어느 명령도 건드리지 않는다.
 *   새 행    새 명부에만 있다. 고친 문항이다(`family.ts`의 `revisions`가 ID에 판을 넣는다).
 *   옛 행    옛 명부에만 있다. 새 행이 승인된 뒤에 출제에서 뺀다.
 *
 * 로 나눈다. 같은 ID인데 지문이 다르면 멈춘다(그 문항은 제자리에서 바뀐 것이라 이 도구로는 바꿀 수 없다).
 *
 *   swapWrite     새 행만 검수 대기로 넣는다. 승인 표가 있으면 같은 거래에서 승인 행도 넣는다.
 *   swapRelease   새 행만 묶음마다 한 거래에서 승인한다(`releaseBatch`).
 *   swapWithdraw  모든 묶음의 새 행이 승인 · 자격까지 갖춘 것을 먼저 본 뒤에만, 옛 행을 검수 대기로 돌린다.
 *                 옛 행은 지우지 않는다. 시험지 · 교재에 이미 담긴 문항은 그대로 보이고 인쇄된다.
 *   swapRevert    원장에 «거두었다»고 적힌 옛 행을 다시 승인하고, 새 행을 검수 대기로 돌린다(한 거래).
 *
 * 원장은 쓰기 전에 적는다. 끊긴 뒤 같은 명령을 다시 돌리면 남은 것만 하고, 두 번 돌려도 결과가 같다.
 */
import { Prisma } from "@prisma/client";
import {
  storePendingAdoption,
  type PendingAdoptionItem,
} from "@/lib/examStudy/storePendingAdoption";
import {
  ENGINE_APPROVAL_TABLE,
  engineProvenanceFromApprovals,
  engineProvenanceWith,
} from "@/lib/problem/engineProvenance";
import { sha256 } from "../../../db/problem-actual-format";
import { approvalInsertSql, tableExists } from "../../engine-approval/rows";
import {
  entriesOf,
  type Batch,
  type ItemManifest,
  type ItemRow,
} from "./manifest";
import { idsOf, parseManifest as parse } from "./published";
import {
  assertFormat,
  assertNoTwin,
  begin,
  look,
  OPTIONS,
  releaseBatch,
  stop,
  type Host,
  type Retired,
  type Tx,
} from "./store";

export type SwapBatch = {
  key: string;
  /** 옛 명부의 묶음(옛 행의 지문을 본다) */
  old: Batch;
  /** 새 명부의 묶음 */
  next: Batch;
  added: ItemRow[];
  retired: ItemRow[];
};
export type Swap = {
  oldSha: string;
  newSha: string;
  /** 바뀐 행이 있는 묶음만 */
  batches: SwapBatch[];
  kept: number;
  /** 새 명부에만 있는 묶음. 이 도구가 아니라 `write` · `release`가 다룬다. */
  fresh: string[];
};
export const addedOf = (s: SwapBatch): Batch => ({ ...s.next, rows: s.added });
export const retiredRowsOf = (s: SwapBatch): Batch => ({
  ...s.old,
  rows: s.retired,
});

export function diffManifests(oldJson: string, newJson: string): Swap {
  const [old, next] = [parse(oldJson), parse(newJson)];
  if (old.version !== next.version || old.course !== next.course)
    stop("두 명부의 판이 다르다");
  const olds = new Map(old.batches.map((b) => [b.key, b]));
  const nexts = new Map(next.batches.map((b) => [b.key, b]));
  for (const key of olds.keys())
    if (!nexts.has(key)) stop(`새 명부에 없는 묶음: ${key}`);
  const oldIds = idsOf(old);
  const batches: SwapBatch[] = [];
  const fresh: string[] = [];
  let kept = 0;
  for (const b of next.batches) {
    const o = olds.get(b.key);
    if (!o) {
      for (const r of b.rows)
        if (oldIds.has(r.externalId)) stop(`묶음을 옮긴 행: ${r.externalId}`);
      fresh.push(b.key);
      continue;
    }
    if (
      o.unitId !== b.unitId ||
      o.format !== b.format ||
      (o.edition ?? null) !== (b.edition ?? null)
    )
      stop(`${b.key}: 단원이나 형식이 다르다`);
    const was = new Map(o.rows.map((r) => [r.externalId, r]));
    const now = new Set(b.rows.map((r) => r.externalId));
    const added: ItemRow[] = [];
    for (const r of b.rows) {
      const before = was.get(r.externalId);
      if (!before) {
        if (oldIds.has(r.externalId)) stop(`묶음을 옮긴 행: ${r.externalId}`);
        added.push(r);
      } else if (before.rowDigest !== r.rowDigest)
        stop(`같은 ID의 지문이 바뀌었다: ${r.externalId}`);
      else kept++;
    }
    const retired = o.rows.filter((r) => !now.has(r.externalId));
    if (added.length || retired.length)
      batches.push({ key: b.key, old: o, next: b, added, retired });
  }
  return {
    oldSha: sha256(oldJson),
    newSha: sha256(newJson),
    batches,
    kept,
    fresh,
  };
}

/** 원장 한 줄. 쓰기 전에 적는다. */
export type SwapLine =
  /** 넣기 직전에 이 새 행이 DB에 없었다 */
  | { kind: "added"; batch: string; externalId: string; rowDigest: string }
  /** 거두기 직전에 이 옛 행이 승인돼 있었다 */
  | {
      kind: "withdrawn";
      batch: string;
      externalId: string;
      rowDigest: string;
      problemId: string;
    };
export type SwapLedger = (lines: readonly SwapLine[]) => void;

/** 승인 표에 이 문항의 행이 없으면 넣는다. 문항을 넣은 거래 안에서 부른다. */
async function approveRows(
  tx: Pick<Prisma.TransactionClient, "$queryRaw">,
  b: Batch,
  manifestSha: string,
  stored: readonly { externalId: string; problemId: string }[],
) {
  if (!(await tableExists(tx))) return 0;
  const have = new Set(
    (
      await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        SELECT problem_id::text AS id FROM public.problem_engine_approval
        WHERE problem_id = ANY(${stored.map((s) => s.problemId)}::uuid[])`)
    ).map((r) => r.id),
  );
  const entries = new Map(entriesOf(b).map((e) => [e.externalId, e]));
  const digests = new Map(b.rows.map((r) => [r.externalId, r.rowDigest]));
  const rows = stored
    .filter((s) => !have.has(s.problemId))
    .map((s) => ({
      ...entries.get(s.externalId)!,
      problemId: s.problemId,
      manifestSha,
      rowDigest: digests.get(s.externalId)!,
    }));
  if (!rows.length) return 0;
  const made = await tx.$queryRaw<{ id: string }[]>(approvalInsertSql(rows));
  if (made.length !== rows.length) stop("넣은 승인의 수가 다르다");
  return made.length;
}

/**
 * 묶음의 새 행만 검수 대기로 넣는다. `items`는 새 명부의 묶음을 다시 만든 것 전부(`replayBatch`)다. 옛 행은
 * 옛 명부의 지문 그대로 DB에 있어야 한다.
 */
export async function swapWrite(
  host: Host,
  m: ItemManifest,
  swap: Swap,
  s: SwapBatch,
  items: readonly PendingAdoptionItem[],
  ledger: SwapLedger,
  retired: Retired,
) {
  const want = new Set(s.added.map((r) => r.externalId));
  const mine = items.filter((i) => want.has(i.externalId));
  if (mine.length !== want.size) stop(`${s.key}: 새 행을 다시 만들지 못했다`);
  const added = addedOf(s);
  let approved = 0;
  const { created, existing } = await storePendingAdoption(
    null,
    mine,
    async (tx) => {
      await begin(tx);
      await assertFormat(tx, m);
      await assertNoTwin(tx, m, added, retired);
      const old = await look(tx as Tx, retiredRowsOf(s));
      if (old.missing.length) stop(`${s.key}: 옛 행이 DB에 없다 ${old.missing[0]}`);
      const { missing } = await look(tx as Tx, added);
      if (missing.length)
        ledger(
          s.added
            .filter((r) => missing.includes(r.externalId))
            .map(({ externalId, rowDigest }) => ({
              kind: "added" as const,
              batch: s.key,
              externalId,
              rowDigest,
            })),
        );
    },
    async (tx, stored) => {
      approved = await approveRows(tx, added, swap.newSha, stored);
    },
  );
  const after = await host.$transaction((tx) => look(tx, added), OPTIONS);
  if (after.missing.length) stop(`${s.key}: 되읽은 새 행이 모자라다`);
  return { created, existing, approved };
}

/** 새 행만 승인한다. 그대로인 행과 옛 행은 건드리지 않는다. */
export const swapRelease = (
  host: Host,
  m: ItemManifest,
  s: SwapBatch,
  retired: Retired,
  approvalTable = ENGINE_APPROVAL_TABLE,
) => releaseBatch(host, m, addedOf(s), approvalTable, retired);

/** 묶음의 새 행이 모두 DB에 있고, 승인됐고, 교재가 쓰는 자격 식을 지나는가. 아니면 멈춘다. */
async function assertLive(
  tx: Tx,
  s: SwapBatch,
  approvalTable: boolean,
  lock: boolean,
) {
  const added = addedOf(s);
  const { rows, missing } = await look(tx, added, lock);
  if (missing.length) stop(`${s.key}: 새 행이 아직 없다 ${missing[0]}`);
  const waiting = [...rows.values()].find((r) => r.status !== "approved");
  if (waiting) stop(`${s.key}: 승인되지 않은 새 행 ${waiting.externalId}`);
  const ids = [...rows.values()].map((r) => r.id);
  const { sql } = approvalTable
    ? engineProvenanceFromApprovals()
    : engineProvenanceWith(entriesOf(added));
  const [ok] = await tx.$queryRaw<{ n: number }[]>(Prisma.sql`
    SELECT count(*)::int AS n FROM public.problem p
    WHERE p.id = ANY(${ids}::uuid[]) AND ${Prisma.raw(sql)}`);
  if (ok?.n !== ids.length) stop(`${s.key}: 새 행의 자격 ${ok?.n ?? 0}/${ids.length}`);
}

/**
 * 옛 행을 출제에서 뺀다. 모든 묶음의 새 행이 승인된 것을 먼저 보고, 하나라도 아니면 아무것도 거두지 않는다.
 * 묶음마다 한 거래에서 그 묶음의 새 행을 다시 잡아 보고 나서 거둔다.
 */
export async function swapWithdraw(
  host: Host,
  swap: Swap,
  ledger: SwapLedger,
  approvalTable = ENGINE_APPROVAL_TABLE,
) {
  await host.$transaction(async (tx) => {
    for (const s of swap.batches) await assertLive(tx, s, approvalTable, false);
  }, OPTIONS);
  const done: { batch: string; withdrawn: number }[] = [];
  for (const s of swap.batches) {
    const withdrawn = await host.$transaction(async (tx) => {
      await begin(tx);
      await assertLive(tx, s, approvalTable, true);
      const { rows, missing } = await look(tx, retiredRowsOf(s));
      if (missing.length) stop(`${s.key}: 옛 행이 DB에 없다 ${missing[0]}`);
      const open = s.retired.flatMap((r) => {
        const row = rows.get(r.externalId)!;
        return row.status === "approved" ? [{ r, id: row.id }] : [];
      });
      if (!open.length) return 0;
      ledger(
        open.map(({ r, id }) => ({
          kind: "withdrawn" as const,
          batch: s.key,
          externalId: r.externalId,
          rowDigest: r.rowDigest,
          problemId: id,
        })),
      );
      const closed = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        UPDATE public.problem SET review_status = 'pending',
          updated_at = now() AT TIME ZONE 'UTC'
        WHERE id = ANY(${open.map((o) => o.id)}::uuid[])
          AND review_status = 'approved' RETURNING id::text AS id`);
      if (closed.length !== open.length) stop(`${s.key}: 거둔 행의 수가 다르다`);
      return closed.length;
    }, OPTIONS);
    done.push({ batch: s.key, withdrawn });
  }
  return done;
}

/**
 * 되돌린다. 한 묶음을 한 거래에서: 새 행을 검수 대기로 돌리고, 원장에 «거두었다»고 적힌 옛 행 가운데 지문이
 * 그대로이고 검수 대기인 것만 다시 승인한다. 새 행은 지우지 않는다.
 */
export async function swapRevert(
  host: Host,
  swap: Swap,
  ledger: readonly SwapLine[],
  approvalTable = ENGINE_APPROVAL_TABLE,
) {
  const withdrawn = new Set(
    ledger
      .filter((l) => l.kind === "withdrawn")
      .map((l) => `${l.batch}\n${l.externalId}\n${l.rowDigest}`),
  );
  const done: { batch: string; closed: number; reopened: number }[] = [];
  for (const s of swap.batches) {
    const result = await host.$transaction(async (tx) => {
      await begin(tx);
      const old = retiredRowsOf(s);
      const { rows } = await look(tx, old);
      const back = s.retired.flatMap((r) => {
        const row = rows.get(r.externalId);
        return row &&
          row.status === "pending" &&
          withdrawn.has(`${s.key}\n${r.externalId}\n${r.rowDigest}`)
          ? [row.id]
          : [];
      });
      if (back.length) {
        const { sql } = approvalTable
          ? engineProvenanceFromApprovals()
          : engineProvenanceWith(entriesOf(old));
        const [ok] = await tx.$queryRaw<{ n: number }[]>(Prisma.sql`
          SELECT count(*)::int AS n FROM public.problem p
          WHERE p.id = ANY(${back}::uuid[]) AND ${Prisma.raw(sql)}`);
        if (ok?.n !== back.length)
          stop(`${s.key}: 되살릴 옛 행의 자격 ${ok?.n ?? 0}/${back.length}`);
      }
      const added = await look(tx, addedOf(s));
      const closed = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        UPDATE public.problem SET review_status = 'pending',
          updated_at = now() AT TIME ZONE 'UTC'
        WHERE id = ANY(${[...added.rows.values()].map((r) => r.id)}::uuid[])
          AND review_status = 'approved' RETURNING id::text AS id`);
      const reopened = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        UPDATE public.problem SET review_status = 'approved',
          updated_at = now() AT TIME ZONE 'UTC'
        WHERE id = ANY(${back}::uuid[]) AND review_status = 'pending'
        RETURNING id::text AS id`);
      if (reopened.length !== back.length) stop(`${s.key}: 되살린 행의 수가 다르다`);
      return { closed: closed.length, reopened: reopened.length };
    }, OPTIONS);
    done.push({ batch: s.key, ...result });
  }
  return done;
}

/** 읽기만. 묶음마다 새 행과 옛 행의 상태를 센다. */
export async function swapState(tx: Tx, swap: Swap) {
  const count = async (b: Batch) => {
    const { rows, missing } = await look(tx, b, false);
    const list = [...rows.values()];
    return {
      missing: missing.length,
      pending: list.filter((r) => r.status === "pending").length,
      approved: list.filter((r) => r.status === "approved").length,
    };
  };
  const batches = [];
  for (const s of swap.batches)
    batches.push({
      batch: s.key,
      added: await count(addedOf(s)),
      retired: await count(retiredRowsOf(s)),
    });
  return batches;
}
