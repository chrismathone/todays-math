/**
 * 공개한 문항을 한 문항씩 바꾼다. 앞서 공개한 명부(옛)와 지금 명부(새)를 외부 ID로 견주어
 *
 *   그대로   두 명부에 같은 ID · 같은 행 지문으로 있다. 어느 명령도 건드리지 않는다.
 *   새 행    새 명부에만 있다. 고친 문항이다(`family.ts`의 `revisions`가 ID에 판을 넣는다).
 *   옛 행    옛 명부에만 있다. 새 행이 승인된 뒤에 출제에서 뺀다.
 *
 * 로 나누고, 옛 행과 새 행을 유형과 자리(같은 씨앗)로 하나씩 짝짓는다. 짝이 없거나, 같은 ID인데 지문이 다르면
 * 멈춘다(그 문항은 제자리에서 바뀐 것이라 이 도구로는 바꿀 수 없다).
 *
 *   swapWrite     새 행만 검수 대기로 넣는다. 승인 표가 있으면 같은 거래에서 승인 행도 넣는다.
 *   swapRelease   새 행만 묶음마다 승인한다. 이때부터 옛 행과 새 행이 함께 출제된다 — `swapCutover`를 쓴다.
 *   swapWithdraw  모든 묶음의 새 행이 승인 · 자격 · 배포까지 갖춘 것을 먼저 본 뒤, 옛 행을 반려로 돌린다.
 *   swapCutover   묶음마다 한 거래에서 새 행을 승인하고 옛 행을 거둔다. 둘이 함께 출제되는 틈이 없다.
 *   swapRevert    한 거래에서: 원장에 «거두었다»고 적힌 옛 행을 다시 승인하고 새 행을 반려로 돌린다.
 *
 * 승인 표(`problem_engine_approval`)가 DB에 있으면 환경 변수와 상관없이 늘 표로 판정한다. 거두기 · 되돌리기는
 * 운영에 배포된 커밋(`Deployed`)을 받아, 그 커밋의 `OPEN_MANIFESTS`(표가 없으면 엔진 목록)로 자격을 본다.
 *
 * 거둔 옛 행은 지우지 않고 «반려»(`rejected`)로 둔다. 검수 대기 목록(«사람이 아직 안 봤다» — `review/queues.ts`)
 * 에 오르지 않고, 시험지 인쇄 · 반에 낸 시험 · 발행한 교재는 문항의 검수 상태를 보지 않거나 발행본을 읽으며,
 * 승인 표의 취소 트리거는 이 칸을 보지 않는다(보고서 §3).
 *
 * 원장은 쓰기 전에 적는다. 끊긴 뒤 같은 명령을 다시 돌리면 남은 것만 하고, 두 번 돌려도 결과가 같다.
 */
import { execFileSync } from "node:child_process";
import { Prisma } from "@prisma/client";
import {
  storePendingAdoption,
  type PendingAdoptionItem,
} from "@/lib/examStudy/storePendingAdoption";
import {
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
  approvalMode,
  assertFormat,
  assertNoTwin,
  begin,
  look,
  OPTIONS,
  releaseIn,
  stop,
  survey,
  type Host,
  type Read,
  type Retired,
  type Row,
  type Seen,
  type Tx,
} from "./store";

export type SwapPair = { old: ItemRow; next: ItemRow };
export type SwapBatch = {
  key: string;
  /** 옛 명부의 묶음(옛 행의 지문을 본다) */
  old: Batch;
  /** 새 명부의 묶음 */
  next: Batch;
  added: ItemRow[];
  retired: ItemRow[];
  /** 옛 행과 새 행의 짝(같은 유형 · 같은 씨앗) */
  pairs: SwapPair[];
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
/** 겹침 검사의 예외: 이 교체의 옛 행 → 유형 열쇠. 교체하지 않는 행은 들지 않는다. */
export const retiredMapOf = (batches: readonly SwapBatch[]): Retired =>
  new Map(
    batches.flatMap((s) => s.pairs.map((p) => [p.old.externalId, p.old.familyKey] as const)),
  );
/** 새 외부 ID → 그 문항이 대신하는 옛 외부 ID */
export const replacingOf = (s: SwapBatch) =>
  new Map(s.pairs.map((p) => [p.next.externalId, p.old.externalId]));

/** 묶음의 행마다 자리(유형 · 씨앗). 씨앗마다 유형 하나에 문항 하나다(`manifest.ts`의 `recipes`). */
function slotsOf(b: Batch): Map<string, string> {
  const out = new Map<string, string>();
  for (const r of b.recipes) {
    const families = r.familyIds ?? b.familyIds;
    if (families.length !== r.externalIds.length)
      stop(`${b.key}: 씨앗 ${r.seed}의 유형과 문항 수가 다르다`);
    r.externalIds.forEach((id, i) => {
      const slot = `${families[i]}\n${r.seed}`;
      if (out.has(id)) stop(`${b.key}: 한 행이 두 자리에 있다 ${id}`);
      out.set(id, slot);
    });
  }
  for (const r of b.rows)
    if (!out.has(r.externalId)) stop(`${b.key}: 자리를 모르는 행 ${r.externalId}`);
  return out;
}
/** 옛 행과 새 행을 유형과 자리로 하나씩 짝짓는다. 하나라도 짝이 없으면 멈춘다. */
function pairUp(
  key: string,
  o: Batch,
  b: Batch,
  added: readonly ItemRow[],
  retired: readonly ItemRow[],
): SwapPair[] {
  const [was, now] = [slotsOf(o), slotsOf(b)];
  const bySlot = new Map(added.map((r) => [now.get(r.externalId)!, r]));
  if (bySlot.size !== added.length) stop(`${key}: 한 자리에 새 행이 둘이다`);
  const pairs = retired.map((old) => {
    const slot = was.get(old.externalId)!;
    const next = bySlot.get(slot);
    if (!next) stop(`${key}: 옛 행의 짝이 없다 ${old.externalId}`);
    if (next!.familyId !== old.familyId || next!.familyKey !== old.familyKey)
      stop(`${key}: 짝의 유형이 다르다 ${old.externalId}`);
    bySlot.delete(slot);
    return { old, next: next! };
  });
  if (bySlot.size)
    stop(`${key}: 짝이 없는 새 행 ${[...bySlot.values()][0]!.externalId}`);
  return pairs;
}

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
      batches.push({
        key: b.key,
        old: o,
        next: b,
        added,
        retired,
        pairs: pairUp(b.key, o, b, added, retired),
      });
  }
  return {
    oldSha: sha256(oldJson),
    newSha: sha256(newJson),
    batches,
    kept,
    fresh,
  };
}

/**
 * 보관한 명부들(`published/`)과 지금 명부의 짝 전부. 일반 `write` · `release` 가 교체 대상 묶음을 알아보고
 * (`olds` — 묶음 → 짝의 옛 행), 겹침 검사가 그 짝의 옛 행에만 예외를 준다(`retired`).
 */
export function replacementsAgainst(json: string, published: readonly string[]) {
  const retired = new Map<string, string>();
  const olds = new Map<string, string[]>();
  for (const old of published) {
    if (sha256(old) === sha256(json)) continue;
    for (const s of diffManifests(old, json).batches)
      for (const p of s.pairs) {
        if (retired.has(p.old.externalId)) continue;
        retired.set(p.old.externalId, p.old.familyKey);
        olds.set(s.key, [...(olds.get(s.key) ?? []), p.old.externalId]);
      }
  }
  return { retired: retired as Retired, olds };
}

/** `--batches` 로 고른 묶음만. 없으면 전체. 모르는 묶음이면 멈춘다. */
export function only(swap: Swap, keys?: readonly string[]): Swap {
  if (!keys) return swap;
  const known = new Set(swap.batches.map((s) => s.key));
  for (const k of keys) if (!known.has(k)) stop(`바꿀 행이 없는 묶음: ${k}`);
  return { ...swap, batches: swap.batches.filter((s) => keys.includes(s.key)) };
}
/** 바꾸는 문항의 수가 사람이 확인한 수와 같은가(`--expect`). 명부 전체로 센다. */
export function assertExpected(swap: Swap, expected: number) {
  const added = swap.batches.reduce((n, s) => n + s.added.length, 0);
  const retired = swap.batches.reduce((n, s) => n + s.retired.length, 0);
  if (added !== expected || retired !== expected)
    stop(`바꾸는 문항이 ${expected}개가 아니다: 새 행 ${added} · 옛 행 ${retired}`);
}

/** 원장 한 줄. 쓰기 전에 적는다. */
export type SwapLine =
  /** 넣기 직전에 이 새 행이 DB에 없었다 */
  | { kind: "added"; batch: string; externalId: string; rowDigest: string }
  /** 거두기 직전에 이 옛 행이 승인돼 있었다. 반려로 돌린다. 되돌리면 다시 승인한다. */
  | {
      kind: "withdrawn";
      batch: string;
      externalId: string;
      rowDigest: string;
      problemId: string;
    }
  /** 거두기 직전에 이 옛 행은 이미 출제되지 않았다(반려 · 잠금 · 검수 대기). 되돌려도 승인하지 않는다. */
  | {
      kind: "out";
      batch: string;
      externalId: string;
      rowDigest: string;
      problemId: string;
      status: string;
      locked: boolean;
    }
  /** 되돌리기 직전에 이 새 행이 승인돼 있었다. 반려로 돌린다. */
  | {
      kind: "closed";
      batch: string;
      externalId: string;
      rowDigest: string;
      problemId: string;
    };
export type SwapLedger = (lines: readonly SwapLine[]) => void;
const lineKey = (batch: string, externalId: string, rowDigest: string) =>
  `${batch}\n${externalId}\n${rowDigest}`;
const linesOf = (ledger: readonly SwapLine[], kind: SwapLine["kind"]) =>
  new Set(
    ledger
      .filter((l) => l.kind === kind)
      .map((l) => lineKey(l.batch, l.externalId, l.rowDigest)),
  );

/* ── 배포 ─────────────────────────────────────────────────────────────── */

/** 운영에 배포된 코드가 엔진 문항으로 보는 것. 거두기 · 되돌리기는 이것으로 자격을 본다. */
export type Deployed = {
  commit: string;
  /** 그 커밋의 `OPEN_MANIFESTS` */
  manifests: readonly string[];
  /** 그 커밋의 고등 원작 목록(`highItemEntries.json`)의 외부 ID — 승인 표가 없는 DB에서 쓴다 */
  listed: ReadonlySet<string>;
};
const git = (...args: string[]) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28 });
/** 배포된 커밋을 git 으로 읽는다. 커밋이 없으면 멈춘다. */
export function deployedAt(commit: string, show = git): Deployed {
  if (!/^[0-9a-f]{7,40}$/.test(commit)) stop(`커밋이 아니다: ${commit}`);
  const full = show("rev-parse", "--verify", `${commit}^{commit}`).trim();
  const manifests = [
    ...show("show", `${full}:src/lib/problem/engineApprovalManifests.ts`).matchAll(
      /sha256:\s*"([0-9a-f]{64})"/g,
    ),
  ].map((m) => m[1]!);
  const entries = JSON.parse(
    show("show", `${full}:src/lib/problem/highItemEntries.json`),
  ) as { groups?: { externalIds: string[] }[] };
  return {
    commit: full,
    manifests,
    listed: new Set((entries.groups ?? []).flatMap((g) => g.externalIds)),
  };
}
/** 새 명부의 지문(표) 또는 새 행(목록)이 배포됐는가. */
function assertDeployed(swap: Swap, deployed: Deployed, table: boolean) {
  if (table) {
    if (!deployed.manifests.includes(swap.newSha))
      stop(`배포된 커밋 ${deployed.commit.slice(0, 9)}의 OPEN_MANIFESTS 에 새 명부가 없다`);
    return;
  }
  const absent = swap.batches.flatMap((s) =>
    s.added.filter((r) => !deployed.listed.has(r.externalId)),
  );
  if (absent.length)
    stop(`배포된 커밋 ${deployed.commit.slice(0, 9)}의 목록에 새 행이 없다 ${absent[0]!.externalId}`);
}
/** 배포된 코드의 자격 식. 목록이면 배포된 목록에 든 행만 받는다. */
function eligibility(b: Batch, deployed: Deployed, table: boolean) {
  if (table) return engineProvenanceFromApprovals(deployed.manifests).sql;
  const absent = b.rows.find((r) => !deployed.listed.has(r.externalId));
  if (absent) stop(`${b.key}: 배포된 목록에 없는 행 ${absent.externalId}`);
  return engineProvenanceWith(entriesOf(b)).sql;
}
async function countEligible(tx: Read, ids: readonly string[], sql: string) {
  const [ok] = await tx.$queryRaw<{ n: number }[]>(Prisma.sql`
    SELECT count(*)::int AS n FROM public.problem p
    WHERE p.id = ANY(${ids}::uuid[]) AND ${Prisma.raw(sql)}`);
  return ok?.n ?? 0;
}

/* ── 승인 표 ──────────────────────────────────────────────────────────── */

/** 승인 표에 이 문항의 행이 없으면 넣는다. 문항을 넣은 거래 안에서 부른다. */
async function approveRows(
  tx: Read,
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
type Approval = { id: string; sha: string; digest: string };
async function approvalsOf(tx: Read, ids: readonly string[]) {
  return new Map(
    (
      await tx.$queryRaw<Approval[]>(Prisma.sql`
        SELECT problem_id::text AS id, manifest_sha AS sha, row_digest AS digest
        FROM public.problem_engine_approval WHERE problem_id = ANY(${ids}::uuid[])`)
    ).map((a) => [a.id, a]),
  );
}

/* ── 행의 상태 ────────────────────────────────────────────────────────── */

const rowsOf = (seen: readonly Seen[], key: string, what: string) =>
  seen.map((s) => {
    if (s.kind === "missing") stop(`${key}: ${what}이 DB에 없다 ${s.externalId}`);
    if (s.kind === "changed") stop(`${key}: 명부와 지문이 다른 ${what} ${s.externalId}`);
    return (s as Extract<Seen, { kind: "ok" }>).row;
  });
/** 옛 행 하나가 지금 출제되는가(`live`), 이 도구가 거두었는가(`withdrawn`), 이미 출제되지 않는가(`out`). */
type OldState = "live" | "withdrawn" | "out";
function stateOf(row: Row, withdrawn: boolean): OldState {
  if (row.status === "approved" && row.direct) return "live";
  if (withdrawn && row.status === "rejected") return "withdrawn";
  return "out";
}

/** 묶음의 새 행이 모두 DB에 있고, 승인됐고, 배포된 코드의 자격 식을 지나는가. 아니면 멈춘다. */
async function assertLive(
  tx: Tx,
  swap: Swap,
  s: SwapBatch,
  deployed: Deployed,
  table: boolean,
  { lock, approved }: { lock: boolean; approved: boolean },
) {
  const added = addedOf(s);
  const rows = rowsOf(await survey(tx, added, lock), s.key, "새 행");
  const waiting = rows.find((r) =>
    approved ? r.status !== "approved" || !r.direct : r.status === "rejected" || !r.direct,
  );
  if (waiting)
    stop(`${s.key}: ${approved ? "승인되지 않은" : "열 수 없는"} 새 행 ${waiting.externalId}`);
  const ids = rows.map((r) => r.id);
  if (table) {
    const approvals = await approvalsOf(tx, ids);
    const digests = new Map(s.added.map((r) => [r.externalId, r.rowDigest]));
    const bad = rows.find((r) => {
      const a = approvals.get(r.id);
      return !a || a.sha !== swap.newSha || a.digest !== digests.get(r.externalId);
    });
    if (bad) stop(`${s.key}: 새 행의 승인이 새 명부와 맞지 않는다 ${bad.externalId}`);
  }
  const n = await countEligible(tx, ids, eligibility(added, deployed, table));
  if (n !== ids.length) stop(`${s.key}: 새 행의 자격 ${n}/${ids.length}`);
}
/** 옛 행을 읽어 상태를 가른다. 없거나 지문이 다르면 멈춘다. */
async function oldStates(
  tx: Tx,
  s: SwapBatch,
  ledger: readonly SwapLine[],
  lock: boolean,
) {
  const withdrawn = linesOf(ledger, "withdrawn");
  const rows = rowsOf(await survey(tx, retiredRowsOf(s), lock), s.key, "옛 행");
  return rows.map((row, i) => {
    const r = s.retired[i]!;
    return {
      r,
      row,
      state: stateOf(row, withdrawn.has(lineKey(s.key, r.externalId, r.rowDigest))),
    };
  });
}

/* ── 명령 ─────────────────────────────────────────────────────────────── */

/**
 * 묶음의 새 행만 검수 대기로 넣는다. `items`는 새 명부의 묶음을 다시 만든 것 전부(`replayBatch`)다. 옛 행은
 * 옛 명부의 지문 그대로 DB에 있어야 한다(반려 · 잠금도 된다).
 */
export async function swapWrite(
  host: Host,
  m: ItemManifest,
  swap: Swap,
  s: SwapBatch,
  items: readonly PendingAdoptionItem[],
  ledger: SwapLedger,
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
      await assertNoTwin(tx, m, added, retiredMapOf([s]));
      rowsOf(await survey(tx as Tx, retiredRowsOf(s)), s.key, "옛 행");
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
    replacingOf(s),
  );
  const after = await host.$transaction((tx) => look(tx, added), OPTIONS);
  if (after.missing.length) stop(`${s.key}: 되읽은 새 행이 모자라다`);
  return { created, existing, approved };
}

/** 모든 묶음을 먼저 본다(읽기만): 새 행은 넣었고 열 수 있으며, 옛 행은 지문 그대로다. */
async function precheck(
  host: Host,
  swap: Swap,
  ledger: readonly SwapLine[],
  deployed: Deployed | null,
  approved: boolean,
) {
  return host.$transaction(async (tx) => {
    const table = await approvalMode(tx);
    if (deployed) assertDeployed(swap, deployed, table);
    for (const s of swap.batches) {
      if (deployed) await assertLive(tx, swap, s, deployed, table, { lock: false, approved });
      else {
        const rows = rowsOf(await survey(tx, addedOf(s), false), s.key, "새 행");
        const bad = rows.find((r) => r.status === "rejected" || !r.direct);
        if (bad) stop(`${s.key}: 열 수 없는 새 행 ${bad.externalId}`);
      }
      await oldStates(tx, s, ledger, false);
    }
    return table;
  }, OPTIONS);
}

/**
 * 새 행만 승인한다. 옛 행은 그대로라 이때부터 거둘 때까지 둘이 함께 출제된다. 운영에서는 `swapCutover`를 쓴다.
 * 먼저 모든 묶음의 새 행과 옛 행을 본다.
 */
export async function swapRelease(
  host: Host,
  m: ItemManifest,
  swap: Swap,
  ledger: readonly SwapLine[] = [],
) {
  await precheck(host, swap, ledger, null, false);
  const done: { batch: string; opened: number; rows: number }[] = [];
  for (const s of swap.batches)
    done.push({
      batch: s.key,
      ...(await host.$transaction(
        (tx) => releaseIn(tx, m, addedOf(s), { retired: retiredMapOf([s]) }),
        OPTIONS,
      )),
    });
  return done;
}

export type SwitchOptions = {
  /** 시험만: 묶음의 거래를 열기 직전에 부른다(사전 확인과 거래 사이에 바뀐 것을 흉내 낸다). */
  between?: (key: string) => Promise<void>;
};
/** 한 묶음의 거래 안쪽: (승인하고) 새 행을 다시 확인한 뒤 옛 행을 거둔다. */
async function switchIn(
  tx: Tx,
  m: ItemManifest,
  swap: Swap,
  s: SwapBatch,
  ledger: SwapLedger,
  past: readonly SwapLine[],
  deployed: Deployed,
  release: boolean,
) {
  await begin(tx);
  const table = await approvalMode(tx);
  if (release)
    await releaseIn(tx, m, addedOf(s), {
      approvalTable: table,
      retired: retiredMapOf([s]),
      manifests: deployed.manifests,
    });
  await assertLive(tx, swap, s, deployed, table, { lock: true, approved: true });
  const olds = await oldStates(tx, s, past, true);
  const known = linesOf(past, "out");
  const live = olds.filter((o) => o.state === "live");
  const out = olds.filter(
    (o) =>
      o.state === "out" &&
      !known.has(lineKey(s.key, o.r.externalId, o.r.rowDigest)),
  );
  const lines: SwapLine[] = [
    ...live.map(({ r, row }) => ({
      kind: "withdrawn" as const,
      batch: s.key,
      externalId: r.externalId,
      rowDigest: r.rowDigest,
      problemId: row.id,
    })),
    ...out.map(({ r, row }) => ({
      kind: "out" as const,
      batch: s.key,
      externalId: r.externalId,
      rowDigest: r.rowDigest,
      problemId: row.id,
      status: row.status,
      locked: !row.direct,
    })),
  ];
  if (lines.length) ledger(lines);
  if (!live.length) return 0;
  const closed = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
    UPDATE public.problem SET review_status = 'rejected',
      updated_at = now() AT TIME ZONE 'UTC'
    WHERE id = ANY(${live.map((o) => o.row.id)}::uuid[])
      AND review_status = 'approved' RETURNING id::text AS id`);
  if (closed.length !== live.length) stop(`${s.key}: 거둔 행의 수가 다르다`);
  return closed.length;
}
async function switchAll(
  host: Host,
  m: ItemManifest,
  swap: Swap,
  ledger: SwapLedger,
  past: readonly SwapLine[],
  deployed: Deployed,
  release: boolean,
  { between }: SwitchOptions,
) {
  await precheck(host, swap, past, deployed, !release);
  const seen = [...past];
  const keep: SwapLedger = (lines) => {
    ledger(lines);
    seen.push(...lines);
  };
  const done: { batch: string; withdrawn: number }[] = [];
  for (const s of swap.batches) {
    await between?.(s.key);
    const withdrawn = await host.$transaction(
      (tx) => switchIn(tx, m, swap, s, keep, seen, deployed, release),
      OPTIONS,
    );
    done.push({ batch: s.key, withdrawn });
  }
  return done;
}

/**
 * 옛 행을 출제에서 뺀다. 모든 묶음의 새 행이 승인 · 자격 · 배포까지 갖춘 것을 먼저 보고, 하나라도 아니면 아무것도
 * 거두지 않는다. 묶음마다 한 거래에서 그 묶음의 새 행을 다시 잡아 보고 나서 거둔다.
 */
export const swapWithdraw = (
  host: Host,
  m: ItemManifest,
  swap: Swap,
  ledger: SwapLedger,
  past: readonly SwapLine[],
  deployed: Deployed,
  options: SwitchOptions = {},
) => switchAll(host, m, swap, ledger, past, deployed, false, options);

/** 묶음마다 한 거래에서 새 행을 승인하고 옛 행을 거둔다. 옛 행과 새 행이 함께 출제되는 때가 없다. */
export const swapCutover = (
  host: Host,
  m: ItemManifest,
  swap: Swap,
  ledger: SwapLedger,
  past: readonly SwapLine[],
  deployed: Deployed,
  options: SwitchOptions = {},
) => switchAll(host, m, swap, ledger, past, deployed, true, options);

/**
 * 되돌린다. 고른 묶음 전체를 한 거래에서: 옛 행마다 지금 승인돼 있거나, 원장에 «거두었다»(반려로 돌림) 또는
 * «이미 출제되지 않았다»가 적혀 있어야 한다. 아니면 아무것도 바꾸지 않고 모자란 수를 알린다. 거둔 옛 행을 다시
 * 승인하고 새 행을 반려로 돌린다. 새 행은 지우지 않는다.
 */
export async function swapRevert(
  host: Host,
  swap: Swap,
  ledger: SwapLedger,
  past: readonly SwapLine[],
  deployed: Deployed,
) {
  const out = linesOf(past, "out");
  return host.$transaction(async (tx) => {
    await begin(tx);
    const table = await approvalMode(tx);
    const plan = [];
    let unknown = 0;
    for (const s of swap.batches) {
      const olds = await oldStates(tx, s, past, true);
      const back = olds.filter((o) => o.state === "withdrawn");
      unknown += olds.filter(
        (o) =>
          o.state === "out" && !out.has(lineKey(s.key, o.r.externalId, o.r.rowDigest)),
      ).length;
      const added = (await survey(tx, addedOf(s), true)).flatMap((x) => {
        if (x.kind === "changed") stop(`${s.key}: 명부와 지문이 다른 새 행 ${x.externalId}`);
        return x.kind === "ok" ? [x.row] : [];
      });
      plan.push({ s, back, close: added.filter((r) => r.status === "approved") });
    }
    if (unknown)
      stop(`원장에 거둔 기록이 없는 옛 행 ${unknown}개 — 아무것도 바꾸지 않았다(거둘 때의 --out 폴더를 준다)`);
    for (const { s, back } of plan) {
      if (!back.length) continue;
      const ids = back.map((o) => o.row.id);
      const n = await countEligible(tx, ids, eligibility(retiredRowsOf(s), deployed, table));
      if (n !== ids.length) stop(`${s.key}: 되살릴 옛 행의 자격 ${n}/${ids.length}`);
    }
    const lines = plan.flatMap(({ s, close }) =>
      close.map((r) => ({
        kind: "closed" as const,
        batch: s.key,
        externalId: r.externalId,
        rowDigest: s.added.find((a) => a.externalId === r.externalId)!.rowDigest,
        problemId: r.id,
      })),
    );
    if (lines.length) ledger(lines);
    const done: { batch: string; closed: number; reopened: number }[] = [];
    for (const { s, back, close } of plan) {
      const closed = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        UPDATE public.problem SET review_status = 'rejected',
          updated_at = now() AT TIME ZONE 'UTC'
        WHERE id = ANY(${close.map((r) => r.id)}::uuid[])
          AND review_status = 'approved' RETURNING id::text AS id`);
      const reopened = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        UPDATE public.problem SET review_status = 'approved',
          updated_at = now() AT TIME ZONE 'UTC'
        WHERE id = ANY(${back.map((o) => o.row.id)}::uuid[]) AND review_status = 'rejected'
        RETURNING id::text AS id`);
      if (closed.length !== close.length || reopened.length !== back.length)
        stop(`${s.key}: 바꾼 행의 수가 다르다`);
      // 끝난 뒤 옛 행은 «이미 출제되지 않았다»고 적힌 것 말고는 모두 승인돼 있다.
      const after = await oldStates(tx, s, [], false);
      const left = after.filter(
        (o) => o.state !== "live" && !out.has(lineKey(s.key, o.r.externalId, o.r.rowDigest)),
      );
      if (left.length) stop(`${s.key}: 다시 열리지 않은 옛 행 ${left.length}개`);
      done.push({ batch: s.key, closed: closed.length, reopened: reopened.length });
    }
    return done;
  }, OPTIONS);
}

/** 읽기만. 묶음마다 새 행과 옛 행의 상태와 승인을 센다. `bothLive` 가 0이 아니면 운영에서 같은 문항이 둘이다. */
export async function swapState(tx: Tx, swap: Swap, ledger: readonly SwapLine[] = []) {
  const table = await tableExists(tx);
  const withdrawn = linesOf(ledger, "withdrawn");
  const count = async (b: Batch) => {
    const seen = await survey(tx, b, false);
    const rows = seen.flatMap((x) => (x.kind === "missing" ? [] : [x.row]));
    const approvals = table ? await approvalsOf(tx, rows.map((r) => r.id)) : new Map();
    const bySha: Record<string, number> = {};
    for (const a of approvals.values()) bySha[a.sha] = (bySha[a.sha] ?? 0) + 1;
    return {
      seen,
      counts: {
        missing: seen.filter((x) => x.kind === "missing").length,
        changed: seen.filter((x) => x.kind === "changed").length,
        pending: rows.filter((r) => r.status === "pending").length,
        approved: rows.filter((r) => r.status === "approved").length,
        rejected: rows.filter((r) => r.status === "rejected").length,
        locked: rows.filter((r) => !r.direct).length,
        ...(table && { approvals: bySha }),
      },
    };
  };
  const batches = [];
  for (const s of swap.batches) {
    const [added, retired] = [await count(addedOf(s)), await count(retiredRowsOf(s))];
    const row = (list: readonly Seen[], id: string) => {
      const x = list.find((y) => y.externalId === id);
      return x && x.kind !== "missing" ? x.row : undefined;
    };
    const live = (r?: Row) => r?.status === "approved" && r.direct;
    // 같은 문항의 옛 판과 새 판이 함께 출제 중인 짝. 새 행만 승인했거나, 거둔 옛 행을 누가 다시 승인했다.
    const bothLive = s.pairs.filter(
      (p) => live(row(added.seen, p.next.externalId)) && live(row(retired.seen, p.old.externalId)),
    ).length;
    // 그 가운데 이 도구가 거두었던 옛 행(검수 화면 등에서 다시 승인됐다)
    const reapproved = s.pairs.filter(
      (p) =>
        withdrawn.has(lineKey(s.key, p.old.externalId, p.old.rowDigest)) &&
        live(row(added.seen, p.next.externalId)) &&
        live(row(retired.seen, p.old.externalId)),
    ).length;
    batches.push({ batch: s.key, added: added.counts, retired: retired.counts, bothLive, reapproved });
  }
  return { mode: table ? "승인 표" : "목록", batches };
}
