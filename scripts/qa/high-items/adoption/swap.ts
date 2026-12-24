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

/**
 * 묶음의 행마다 자리(유형 · 씨앗). 씨앗마다 유형 하나에 문항 하나다(`manifest.ts`의 `recipes`). 씨앗 안의 문항
 * 차례는 유형 차례와 다를 수 있어(생성이 유형을 섞는다) 유형은 행의 것(`familyId`)을 쓴다.
 */
function slotsOf(b: Batch): Map<string, string> {
  const out = new Map<string, string>();
  const family = new Map(b.rows.map((r) => [r.externalId, r.familyId]));
  for (const r of b.recipes) {
    const families = r.familyIds ?? b.familyIds;
    // 이번 공개에서 뺀 문항(`withheld`)은 행이 없다 — 그 유형의 자리는 비어 있다.
    if (families.length !== r.externalIds.length + (r.withheld?.length ?? 0))
      stop(`${b.key}: 씨앗 ${r.seed}의 유형과 문항 수가 다르다`);
    const seen = new Set<string>();
    for (const id of r.externalIds) {
      const f = family.get(id);
      if (!f || !families.includes(f) || seen.has(f))
        stop(`${b.key}: 씨앗 ${r.seed}의 문항과 유형이 맞지 않다 ${id}`);
      seen.add(f!);
      const slot = `${f}\n${r.seed}`;
      if (out.has(id)) stop(`${b.key}: 한 행이 두 자리에 있다 ${id}`);
      out.set(id, slot);
    }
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

/**
 * 원장 한 줄. 쓰기 전에 적는다. 한 거래에서 적은 줄은 같은 작업 번호(`op`)를 갖고, 거래가 끝나면 그 번호의 «끝남»
 * (`finished`) 줄을 적는다. 끝남이 없는 작업의 줄은 거래가 되돌아갔을 수 있으므로, 읽을 때 DB 와 견주어 정한다
 * (`settle`) — 줄이 뜻하는 상태가 DB 에 모두 있으면 끝난 것, 하나도 없으면 되돌아간 것(줄을 버린다), 섞였으면 «모른다».
 */
type LineBase = { batch: string; externalId: string; rowDigest: string; op?: string };
export type SwapLine =
  /** 넣기 직전에 이 새 행이 DB에 없었다 */
  | ({ kind: "added" } & LineBase)
  /** 거두기 직전에 이 옛 행이 승인돼 있었다. 반려로 돌린다. 되돌리면 다시 승인한다. */
  | ({ kind: "withdrawn"; problemId: string } & LineBase)
  /**
   * 넣을 때나 거두기 직전에 이 옛 행은 이미 출제되지 않았다(사람이 뺐다 — 반려 · 잠금 · 검수 대기). 되돌려도 승인하지
   * 않는다.
   */
  | ({ kind: "out"; problemId: string; status: string; locked: boolean } & LineBase)
  /** 되돌리기 직전에 이 새 행이 승인돼 있었다. 반려로 돌린다. */
  | ({ kind: "closed"; problemId: string } & LineBase)
  /** 되돌리며 이 옛 행을 다시 승인했다. 그 뒤의 반려 · 잠금은 사람이 한 것이다. */
  | ({ kind: "reopened"; problemId: string } & LineBase)
  /**
   * 짝인 옛 행이 이미 출제되지 않아(사람이 뺐다 — `out`) 이 새 행을 열지 않고 검수 대기로 두었다. 사람이 읽고 정한다.
   */
  | ({ kind: "held"; problemId: string; old: string } & LineBase)
  /** 다시 바꾸려고 이 도구가 닫았던(`closed`) 새 행을 검수 대기로 돌렸다(`swapReset`). */
  | ({ kind: "pended"; problemId: string } & LineBase)
  /**
   * 작업 번호 `op` 의 거래가 끝났다. `command` 가 `DROPPED` 이면 그 작업은 되돌아간 것으로 정해졌다(뒤 명령이
   * `settle` 로 정해 적었다 — 그 줄은 버린다). `KEPT` 이면 끝났다고 정해졌다.
   */
  | { kind: "finished"; op: string; command: string; batch: string };
/** 끝남이 없던 작업을 뒤 명령이 정한 결과(`settle`). 한 번 정하면 DB 가 뒤에 바뀌어도 다시 견주지 않는다. */
export const DROPPED = "settle:되돌아감";
export const KEPT = "settle:끝남";
export type RowLine = Exclude<SwapLine, { kind: "finished" }>;
export type SwapLedger = (lines: readonly SwapLine[]) => void;
const lineKey = (batch: string, externalId: string, rowDigest: string) =>
  `${batch}\n${externalId}\n${rowDigest}`;
const rowLines = (ledger: readonly SwapLine[]) =>
  ledger.filter((l): l is RowLine => l.kind !== "finished");
const linesOf = (ledger: readonly SwapLine[], kind: SwapLine["kind"]) =>
  new Set(
    rowLines(ledger)
      .filter((l) => l.kind === kind)
      .map((l) => lineKey(l.batch, l.externalId, l.rowDigest)),
  );
/**
 * 행마다 원장의 마지막 줄(끝난 작업의 줄만 — 먼저 `settle` 을 거친다). 사람의 결정인지 가를 때 쓴다. 행의 상태는
 * DB 의 두 행으로 먼저 정한다.
 */
export const lastLines = (ledger: readonly SwapLine[]) => {
  const out = new Map<string, RowLine>();
  for (const l of rowLines(ledger))
    if (l.kind !== "added") out.set(lineKey(l.batch, l.externalId, l.rowDigest), l);
  return out;
};
/** 줄이 뜻하는 DB 의 상태. 없으면 DB 를 바꾸지 않는 줄이다(`added` · `out` · `held`). */
const effectOf: Partial<Record<RowLine["kind"], string>> = {
  withdrawn: "rejected",
  closed: "rejected",
  reopened: "approved",
  pended: "pending",
};
/** 새 작업 번호. 거래 하나 · 묶음 하나에 하나. */
export const newOp = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export const finishedLines = (command: string, ops: readonly { op: string; batch: string }[]) =>
  ops.map(({ op, batch }) => ({ kind: "finished" as const, op, command, batch }));
/**
 * 끝남 줄이 없는 작업을 DB 와 견주어 정한다. 끝난 작업의 줄과, 끝남이 없지만 DB 가 그 줄대로인 작업의 줄을 남기고,
 * DB 가 하나도 그 줄대로가 아닌 작업(거래가 되돌아갔다)의 줄은 버린다. 섞인 작업은 `unsettled` 로 낸다 — 거래가
 * 끝난 뒤 사람이 그 행을 바꾸었거나 원장이 다른 DB 의 것이다.
 */
export async function settle(tx: Read, ledger: readonly SwapLine[]) {
  const ends = ledger.filter((l) => l.kind === "finished");
  const finished = new Set(ends.map((l) => l.op));
  // 앞서 «되돌아감» 으로 정해 적은 작업
  const gone = new Set(ends.filter((l) => l.command === DROPPED).map((l) => l.op));
  const open = new Map<string, RowLine[]>();
  for (const l of rowLines(ledger))
    if (l.op && !finished.has(l.op)) open.set(l.op, [...(open.get(l.op) ?? []), l]);
  const without = (drop: ReadonlySet<string>) =>
    ledger.filter((l) => l.kind === "finished" || !l.op || !drop.has(l.op));
  const decided: SwapLine[] = [];
  if (!open.size) {
    const lines = without(gone);
    return { lines, unsettled: [] as string[], dropped: ledger.length - lines.length, decided };
  }
  const ids = [...open.values()].flatMap((ls) =>
    ls.flatMap((l) => (effectOf[l.kind] && "problemId" in l ? [l.problemId] : [])),
  );
  const status = new Map(
    (
      await tx.$queryRaw<{ id: string; status: string }[]>(Prisma.sql`
        SELECT id::text AS id, review_status::text AS status FROM public.problem
        WHERE id = ANY(${ids}::uuid[])`)
    ).map((r) => [r.id, r.status]),
  );
  const drop = new Set(gone);
  const unsettled: string[] = [];
  for (const [op, ls] of open) {
    const effects = ls.filter((l) => effectOf[l.kind]);
    const hits = effects.filter(
      (l) => "problemId" in l && status.get(l.problemId) === effectOf[l.kind],
    ).length;
    const end = (command: string) =>
      decided.push({ kind: "finished", op, command, batch: ls[0]!.batch });
    if (!effects.length || hits === effects.length) end(KEPT);
    else if (hits === 0) {
      drop.add(op);
      end(DROPPED);
    } else
      unsettled.push(
        `작업 ${op}(${ls[0]!.batch} · ${effects.length}줄 가운데 ${hits}줄만 DB 와 같다)`,
      );
  }
  const lines = without(drop);
  return { lines, unsettled, dropped: ledger.length - lines.length, decided };
}
/**
 * `settle` 하고, 섞인 작업이 있으면 멈춘다. 정한 것(끝남 · 되돌아감)은 원장에 적는다(`record`) — DB 는 뒤에 바뀌므로
 * 다음 명령이 같은 작업을 다시 견주면 «섞임» 으로 읽힐 수 있다. 정한 줄은 이번 거래와 상관없는 지난 사실이라 이번
 * 거래가 되돌아가도 맞다.
 */
async function settled(tx: Read, ledger: readonly SwapLine[], record: SwapLedger) {
  const s = await settle(tx, ledger);
  if (s.unsettled.length)
    stop(
      `끝났는지 모르는 작업 ${s.unsettled.length}개 — 아무것도 바꾸지 않았다. swap-check 로 그 묶음의 두 행을 보고 사람이 정한다: ${s.unsettled.join(", ")}`,
    );
  if (s.decided.length) record(s.decided);
  return [...s.lines, ...s.decided];
}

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
/**
 * 배포된 커밋을 git 으로 읽는다. 커밋이 없거나 `origin/main` 에 들어 있지 않으면 멈춘다(가지의 커밋을 잘못 주면
 * 운영이 모르는 지문으로 바꾸게 된다). 운영이 실제로 그 커밋을 내는지는 사람이 배포 상태로 본다(보고서 §4).
 */
export function deployedAt(commit: string, show = git): Deployed {
  if (!/^[0-9a-f]{7,40}$/.test(commit)) stop(`커밋이 아니다: ${commit}`);
  const full = show("rev-parse", "--verify", `${commit}^{commit}`).trim();
  try {
    show("merge-base", "--is-ancestor", full, "origin/main");
  } catch {
    stop(`커밋 ${full.slice(0, 9)}이 origin/main 에 없다 — 운영에 배포된 main 의 커밋을 준다(git fetch origin 뒤 다시)`);
  }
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
/**
 * 새 명부의 지문과 새 행의 엔진 목록이 배포됐는가. 승인 표로 판정해도 목록을 함께 본다 — 표를 끄고 되돌릴 때
 * 목록이 새 행을 모르면 그 문항이 둘 다 빠진다.
 */
function assertDeployed(swap: Swap, deployed: Deployed, table: boolean) {
  if (table && !deployed.manifests.includes(swap.newSha))
    stop(`배포된 커밋 ${deployed.commit.slice(0, 9)}의 OPEN_MANIFESTS 에 새 명부가 없다`);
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
const isLive = (r: Row) => r.status === "approved" && r.direct;
/** 고른 새 행만 담은 묶음 */
const addedOnly = (s: SwapBatch, ids: ReadonlySet<string>): Batch => ({
  ...s.next,
  rows: s.added.filter((r) => ids.has(r.externalId)),
});

/**
 * 바꾸기 앞에서 짝 하나의 갈래. DB 의 두 행을 먼저 보고, 원장(끝난 작업의 줄 — `settle`)은 «누가 했나»를 가를 때만 쓴다.
 *   swap       옛 행이 출제 중이다. 새 행을 열고 옛 행을 거둔다.
 *   done       이 원장으로 이미 바꾸었다(옛 행의 마지막 줄이 `withdrawn` 이고 반려 그대로).
 *   recorded   이 원장에 «옛 행이 이미 빠져 있어 새 행을 열지 않았다»(`out` · `held`)가 있다.
 *   elsewhere  옛 행은 닫혀 있고 새 행은 출제 중이다 — 다른 폴더로 이미 바꾸었다. 아무것도 적지 않는다.
 *   out        옛 행을 사람이 뺐고(되돌린 뒤의 반려 · 거둔 뒤의 잠금 · 원장에 줄이 없는 닫힘) 새 행은 검수 대기다.
 *              새 행을 열지 않고 `out` · `held` 로 적는다.
 *   stuck      둘 다 출제되지 않는데 위의 어느 것으로도 가를 수 없다(새 행이 반려 · 잠금, 또는 같은 실행에 다른
 *              폴더로 바꾼 짝이 있는데 원장에 줄이 없다). 아무것도 적지 않고 멈춘다.
 */
type PairKind = "swap" | "done" | "recorded" | "elsewhere" | "out" | "stuck";
type PairPlan = { pair: SwapPair; old: Row; next: Row; kind: PairKind; why?: string };
async function classify(
  tx: Tx,
  s: SwapBatch,
  lines: readonly SwapLine[],
  lock: boolean,
  /** 같은 실행의 다른 짝이 `elsewhere` 다 — 원장에 줄이 없는 닫힌 옛 행을 «사람이 뺐다»로 적지 않는다. */
  elsewhereSeen = false,
): Promise<PairPlan[]> {
  const last = lastLines(lines);
  const olds = new Map(
    rowsOf(await survey(tx, retiredRowsOf(s), lock), s.key, "옛 행").map((r) => [r.externalId, r]),
  );
  const nexts = new Map(
    rowsOf(await survey(tx, addedOf(s), lock), s.key, "새 행").map((r) => [r.externalId, r]),
  );
  return s.pairs.map((pair) => {
    const old = olds.get(pair.old.externalId)!;
    const next = nexts.get(pair.next.externalId)!;
    const lo = last.get(lineKey(s.key, pair.old.externalId, pair.old.rowDigest));
    const ln = last.get(lineKey(s.key, pair.next.externalId, pair.next.rowDigest));
    const plan = (kind: PairKind, why?: string): PairPlan => ({ pair, old, next, kind, why });
    if (isLive(old)) return plan("swap");
    if (lo?.kind === "withdrawn" && old.status === "rejected" && old.direct) return plan("done");
    if (lo?.kind === "out" || ln?.kind === "held") return plan("recorded");
    if (isLive(next)) return plan("elsewhere");
    // 둘 다 출제되지 않는다.
    const now = (r: Row) => (r.direct ? r.status : "잠금");
    if (next.status !== "pending" || !next.direct)
      return plan("stuck", `옛 행 ${now(old)} · 새 행 ${now(next)}`);
    if (lo?.kind === "reopened" || lo?.kind === "withdrawn") return plan("out");
    if (elsewhereSeen)
      return plan("stuck", `원장에 줄이 없는 닫힌 옛 행(${now(old)}) — 같은 실행에 다른 폴더로 바꾼 짝이 있다`);
    return plan("out");
  });
}
/** `changed` 는 묶음의 거래 안에서 멈출 때, 앞 거래에서 이미 바뀐 묶음의 수(사전 확인에서 멈추면 없다). */
function assertNotStuck(key: string, plans: readonly PairPlan[], changed?: number) {
  const stuck = plans.filter((p) => p.kind === "stuck");
  if (stuck.length)
    stop(
      `${key}: 옛 것과 새 것이 모두 출제되지 않는 문항 ${stuck.length}개를 가를 수 없다 — ` +
        (changed === undefined
          ? "아무것도 바꾸지 않았다. "
          : `이 묶음은 바꾸지 않았다(앞 묶음 ${changed}개는 이미 바뀌었다). `) +
        `처음 바꾼 폴더(--out)로 다시 돌리거나, swap-check 로 보고 사람이 정한다: ` +
        stuck.slice(0, 5).map((p) => `${p.pair.old.externalId} (${p.why})`).join(", "),
    );
}

/** 새 행(`ids`)이 승인됐고, 승인 표가 새 명부와 맞고, 배포된 코드의 자격 식을 지나는가. 아니면 멈춘다. */
async function assertLive(
  tx: Tx,
  swap: Swap,
  s: SwapBatch,
  deployed: Deployed,
  table: boolean,
  ids: ReadonlySet<string>,
  lock: boolean,
) {
  if (!ids.size) return;
  const added = addedOnly(s, ids);
  const rows = rowsOf(await survey(tx, added, lock), s.key, "새 행");
  const waiting = rows.find((r) => !isLive(r));
  if (waiting) stop(`${s.key}: 승인되지 않은 새 행 ${waiting.externalId}`);
  const pids = rows.map((r) => r.id);
  if (table) {
    const approvals = await approvalsOf(tx, pids);
    const digests = new Map(s.added.map((r) => [r.externalId, r.rowDigest]));
    const bad = rows.find((r) => {
      const a = approvals.get(r.id);
      return !a || a.sha !== swap.newSha || a.digest !== digests.get(r.externalId);
    });
    if (bad) stop(`${s.key}: 새 행의 승인이 새 명부와 맞지 않는다 ${bad.externalId}`);
  }
  const n = await countEligible(tx, pids, eligibility(added, deployed, table));
  if (n !== pids.length) stop(`${s.key}: 새 행의 자격 ${n}/${pids.length}`);
}

/* ── 명령 ─────────────────────────────────────────────────────────────── */

/**
 * 묶음의 새 행만 검수 대기로 넣는다. `items`는 새 명부의 묶음을 다시 만든 것 전부(`replayBatch`)다. 옛 행은
 * 옛 명부의 지문 그대로 DB에 있어야 한다(반려 · 잠금도 된다). 넣을 때 이미 출제되지 않는 옛 행(사람이 뺐다)은
 * `out` · `held` 로 적어 둔다 — 바꾸기와 되돌리기가 «처음부터 빠져 있던 옛 행»을 원장으로 가른다.
 */
export async function swapWrite(
  host: Host,
  m: ItemManifest,
  swap: Swap,
  s: SwapBatch,
  items: readonly PendingAdoptionItem[],
  ledger: SwapLedger,
  past: readonly SwapLine[] = [],
) {
  const want = new Set(s.added.map((r) => r.externalId));
  const mine = items.filter((i) => want.has(i.externalId));
  if (mine.length !== want.size) stop(`${s.key}: 새 행을 다시 만들지 못했다`);
  const added = addedOf(s);
  const op = newOp();
  let approved = 0;
  let wrote = false;
  const { created, existing } = await storePendingAdoption(
    null,
    mine,
    async (tx) => {
      await begin(tx);
      await assertFormat(tx, m);
      await assertNoTwin(tx, m, added, retiredMapOf([s]));
      const last = lastLines(await settled(tx, past, ledger));
      const olds = new Map(
        rowsOf(await survey(tx as Tx, retiredRowsOf(s)), s.key, "옛 행").map((r) => [r.externalId, r]),
      );
      const { missing, rows } = await look(tx as Tx, added);
      // 넷째 검토 1: 원장(이 폴더)에 줄이 없는데 새 행이 이미 출제 중인 짝이 이 교체에 하나라도 있으면 다른 폴더로 이미
      // 넣고 바꾼 것이다. 이 폴더에 «처음부터 빠져 있던 옛 행»을 적으면 되돌리기가 거둔 옛 행을 사람이 뺀 것으로 읽는다.
      const live: string[] = [];
      for (const b of swap.batches) {
        const seen = b.key === s.key ? rows : (await look(tx as Tx, addedOf(b), false)).rows;
        for (const { old: o, next: n } of b.pairs) {
          const r = seen.get(n.externalId);
          if (
            r &&
            isLive(r) &&
            !last.has(lineKey(b.key, o.externalId, o.rowDigest)) &&
            !last.has(lineKey(b.key, n.externalId, n.rowDigest))
          )
            live.push(n.externalId);
        }
      }
      if (live.length)
        stop(
          `${s.key}: 이 원장에 기록이 없는데 이미 출제 중인 새 행 ${live.length}개 — 다른 폴더로 넣고 바꾼 것이다. ` +
            `아무것도 적지 않았다. 처음 바꾼 폴더(--out)를 준다: ${live.slice(0, 5).join(", ")}`,
        );
      const lines: SwapLine[] = s.added
        .filter((r) => missing.includes(r.externalId))
        .map(({ externalId, rowDigest }) => ({
          kind: "added" as const,
          batch: s.key,
          externalId,
          rowDigest,
          op,
        }));
      for (const { old: o, next: n } of s.pairs) {
        const row = olds.get(o.externalId)!;
        const nextRow = rows.get(n.externalId);
        // 짝인 새 행이 이미 출제 중이면 옛 행은 사람이 뺀 것이 아니라 바꾸기가 거둔 것이다.
        if (
          isLive(row) ||
          (nextRow && isLive(nextRow)) ||
          last.has(lineKey(s.key, o.externalId, o.rowDigest))
        )
          continue;
        lines.push(
          {
            kind: "out",
            batch: s.key,
            externalId: o.externalId,
            rowDigest: o.rowDigest,
            problemId: row.id,
            status: row.status,
            locked: !row.direct,
            op,
          },
          {
            kind: "held",
            batch: s.key,
            externalId: n.externalId,
            rowDigest: n.rowDigest,
            // 처음 넣는 새 행은 아직 번호가 없다. `held` 는 DB 를 바꾸지 않는 줄이라 번호를 읽지 않는다.
            problemId: nextRow?.id ?? "",
            old: o.externalId,
            op,
          },
        );
      }
      if (lines.length) {
        ledger(lines);
        wrote = true;
      }
    },
    async (tx, stored) => {
      approved = await approveRows(tx, added, swap.newSha, stored);
    },
    replacingOf(s),
  );
  if (wrote) ledger(finishedLines("swap-write", [{ op, batch: s.key }]));
  const after = await host.$transaction((tx) => look(tx, added), OPTIONS);
  if (after.missing.length) stop(`${s.key}: 되읽은 새 행이 모자라다`);
  return { created, existing, approved };
}

/**
 * 모든 묶음을 먼저 본다(읽기만): 새 행은 넣었고, 열 새 행은 열 수 있으며(거두기만 할 때는 이미 승인됐고), 옛 행은
 * 지문 그대로이고, 가를 수 없는 짝(`stuck`)이 없다. 다른 폴더로 이미 바꾼 짝이 있는지(`elsewhere`)를 돌려준다.
 */
async function precheck(
  host: Host,
  swap: Swap,
  lines: readonly SwapLine[],
  deployed: Deployed | null,
  approved: boolean,
) {
  return host.$transaction(async (tx) => {
    const table = await approvalMode(tx);
    if (deployed) assertDeployed(swap, deployed, table);
    const all = [];
    for (const s of swap.batches) all.push({ s, plans: await classify(tx, s, lines, false) });
    const elsewhere = all.some(({ plans }) => plans.some((p) => p.kind === "elsewhere"));
    for (const { s } of all) {
      const plans = await classify(tx, s, lines, false, elsewhere);
      assertNotStuck(s.key, plans);
      const opening = plans.filter((p) => p.kind === "swap");
      const bad = opening.find((p) =>
        approved ? !isLive(p.next) : p.next.status === "rejected" || !p.next.direct,
      );
      if (bad)
        stop(`${s.key}: ${approved ? "승인되지 않은" : "열 수 없는"} 새 행 ${bad.pair.next.externalId}`);
      if (deployed && approved)
        await assertLive(tx, swap, s, deployed, table, new Set(opening.map((p) => p.pair.next.externalId)), false);
    }
    return { table, elsewhere };
  }, OPTIONS);
}

/**
 * 새 행만 승인한다. 옛 행은 그대로라 이때부터 거둘 때까지 둘이 함께 출제된다. 운영에서는 `swapCutover`를 쓴다.
 * 사람이 뺀 옛 행(`out`)의 새 행은 열지 않는다.
 */
export async function swapRelease(
  host: Host,
  m: ItemManifest,
  swap: Swap,
  past: readonly SwapLine[] = [],
) {
  // 이 명령은 원장을 받지 않는다 — 정한 것은 적지 않고 이번에만 쓴다.
  const lines = await host.$transaction((tx) => settled(tx, past, () => {}), OPTIONS);
  const { elsewhere } = await precheck(host, swap, lines, null, false);
  const done: { batch: string; opened: number; rows: number }[] = [];
  for (const s of swap.batches)
    done.push({
      batch: s.key,
      ...(await host.$transaction(async (tx) => {
        const plans = await classify(tx, s, lines, true, elsewhere);
        assertNotStuck(s.key, plans);
        const ids = new Set(plans.filter((p) => p.kind === "swap").map((p) => p.pair.next.externalId));
        if (!ids.size) return { opened: 0, rows: 0 };
        return releaseIn(tx, m, addedOnly(s, ids), { retired: retiredMapOf([s]) });
      }, OPTIONS)),
    });
  return done;
}

export type SwitchOptions = {
  /** 시험만: 묶음의 거래를 열기 직전에 부른다(사전 확인과 거래 사이에 바뀐 것을 흉내 낸다). */
  between?: (key: string) => Promise<void>;
};
export type SwitchDone = {
  batch: string;
  withdrawn: number;
  /** 옛 행이 이미 빠져 있어 열지 않고 검수 대기로 둔 새 행 — 사람이 읽고 정한다 */
  held: string[];
  /** 다른 폴더로 이미 바꾼 짝(이 원장에 줄이 없다). 아무것도 적지 않는다. */
  elsewhere: number;
};
/** 한 묶음의 거래 안쪽: (승인하고) 새 행을 다시 확인한 뒤 옛 행을 거둔다. */
async function switchIn(
  tx: Tx,
  m: ItemManifest,
  swap: Swap,
  s: SwapBatch,
  ledger: SwapLedger,
  lines: readonly SwapLine[],
  deployed: Deployed,
  release: boolean,
  elsewhereSeen: boolean,
  op: string,
  changed: number,
): Promise<SwitchDone> {
  await begin(tx);
  const table = await approvalMode(tx);
  const plans = await classify(tx, s, lines, true, elsewhereSeen);
  assertNotStuck(s.key, plans, changed);
  const swapping = plans.filter((p) => p.kind === "swap");
  const opening = new Set(swapping.map((p) => p.pair.next.externalId));
  if (release && opening.size)
    await releaseIn(tx, m, addedOnly(s, opening), {
      approvalTable: table,
      retired: retiredMapOf([s]),
      manifests: deployed.manifests,
    });
  const done = plans.filter((p) => p.kind === "done").map((p) => p.pair.next.externalId);
  await assertLive(tx, swap, s, deployed, table, new Set([...opening, ...done]), true);
  const out = plans.filter((p) => p.kind === "out");
  const written: SwapLine[] = [
    ...swapping.map(({ pair, old }) => ({
      kind: "withdrawn" as const,
      batch: s.key,
      externalId: pair.old.externalId,
      rowDigest: pair.old.rowDigest,
      problemId: old.id,
      op,
    })),
    ...out.flatMap(({ pair, old, next }) => [
      {
        kind: "out" as const,
        batch: s.key,
        externalId: pair.old.externalId,
        rowDigest: pair.old.rowDigest,
        problemId: old.id,
        status: old.status,
        locked: !old.direct,
        op,
      },
      {
        kind: "held" as const,
        batch: s.key,
        externalId: pair.next.externalId,
        rowDigest: pair.next.rowDigest,
        problemId: next.id,
        old: pair.old.externalId,
        op,
      },
    ]),
  ];
  if (written.length) ledger(written);
  const result = {
    batch: s.key,
    withdrawn: 0,
    // 사람이 뺀 옛 행의 새 행 가운데 아직 검수 대기인 것(이번에 적은 것과 원장에 있던 것)
    held: plans
      .filter((p) => (p.kind === "out" || p.kind === "recorded") && !isLive(p.next))
      .map((p) => p.pair.next.externalId),
    elsewhere: plans.filter((p) => p.kind === "elsewhere").length,
  };
  if (!swapping.length) return result;
  const closed = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
    UPDATE public.problem SET review_status = 'rejected',
      updated_at = now() AT TIME ZONE 'UTC'
    WHERE id = ANY(${swapping.map((o) => o.old.id)}::uuid[])
      AND review_status = 'approved' RETURNING id::text AS id`);
  if (closed.length !== swapping.length) stop(`${s.key}: 거둔 행의 수가 다르다`);
  return { ...result, withdrawn: closed.length };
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
  const command = release ? "swap-cutover" : "swap-withdraw";
  const lines = await host.$transaction((tx) => settled(tx, past, ledger), OPTIONS);
  const { elsewhere } = await precheck(host, swap, lines, deployed, !release);
  const seen = [...lines];
  const keep: SwapLedger = (l) => {
    ledger(l);
    seen.push(...l);
  };
  const done: SwitchDone[] = [];
  for (const s of swap.batches) {
    await between?.(s.key);
    const op = newOp();
    const before = seen.length;
    done.push(
      await host.$transaction(
        (tx) =>
          switchIn(
            tx,
            m,
            swap,
            s,
            keep,
            seen,
            deployed,
            release,
            elsewhere,
            op,
            done.filter((d) => d.withdrawn > 0).length,
          ),
        OPTIONS,
      ),
    );
    // 이 거래에서 적은 줄이 있으면 끝났다고 적는다.
    if (seen.length > before) keep(finishedLines(command, [{ op, batch: s.key }]));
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

/**
 * 묶음마다 한 거래에서 새 행을 승인하고 옛 행을 거둔다. 옛 행과 새 행이 함께 출제되는 때가 없다. 사람이 뺀 옛 행의
 * 새 행은 열지 않고(`held`), 다른 폴더로 이미 바꾼 짝은 건드리지도 적지도 않는다(`elsewhere`).
 */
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
 * 되돌릴 때 옛 행 하나의 갈래. DB 의 두 행을 먼저 본다. 원장(끝난 작업의 줄)은 «이 도구가 거두었나 · 사람이 뺐나»를
 * 가를 때만 쓴다.
 *   live     옛 행이 이미 출제 중이다.
 *   reopen   이 도구가 거둔 옛 행(원장에 `withdrawn` 이 있다)이 반려 그대로다. 다시 승인한다 — 새 행이 아직 출제 중이면
 *            되돌리기가 끝나지 않은 것이므로 원장의 뒤 줄(`reopened` · `closed`)과 상관없이 연다.
 *   kept     사람이 뺀 근거가 있다: 바꾸기 전부터 빠져 있었다(`out`), 거둔 뒤 잠그거나 검수 대기로 돌렸다, 되돌린 뒤
 *            (새 행이 닫힌 뒤) 반려했다. 다시 승인하지 않는다.
 *   unknown  원장에 이 도구가 거둔 기록이 없는데 닫혀 있다.
 */
type BackKind = "reopen" | "live" | "kept" | "unknown";
function backKind(
  old: Row,
  next: Row | undefined,
  line: RowLine | undefined,
  withdrawnEver: boolean,
): { kind: BackKind; why: string } {
  const now = old.direct ? old.status : "잠금";
  if (isLive(old)) return { kind: "live", why: "" };
  const toolState = old.status === "rejected" && old.direct;
  if (withdrawnEver) {
    if (!toolState) return { kind: "kept", why: `거둔 뒤 사람이 ${now}` };
    // 되돌린 뒤 사람이 반려했고, 다시 바꿀 때 «이미 빠져 있던 옛 행» 으로 적혔다.
    if (line?.kind === "out")
      return { kind: "kept", why: `다시 바꾸기 전부터 ${line.locked ? "잠금" : line.status}` };
    if (next && isLive(next)) return { kind: "reopen", why: "" };
    if (line?.kind === "reopened") return { kind: "kept", why: "되돌린 뒤 사람이 반려" };
    return { kind: "reopen", why: "" };
  }
  if (line?.kind === "out")
    return { kind: "kept", why: `바꾸기 전부터 ${line.locked ? "잠금" : line.status}` };
  return { kind: "unknown", why: `원장에 이 도구가 거둔 기록이 없는데 ${now}` };
}

/**
 * 되돌린다. 고른 묶음 전체를 한 거래에서(운영에서는 `--batches` 로 나누어 거래를 짧게 한다). 새 행을 닫기 전에 옛 행마다
 * 다시 열 수 있는지를 정한다(`backKind`). 하나라도 «모른다»면 멈춘다. 사람이 뺀 옛 행(`kept`)은 열지 않으므로 그 문항은
 * 옛 것과 새 것이 모두 나오지 않게 된다 — 그 수를 실행 전에 알리고 `keepOut` 과 다르면 멈춘다. 멈출 때는 아무것도
 * 바꾸지 않고 행마다 까닭과 다음에 할 일을 낸다. 새 행은 지우지 않고 반려로 둔다. 거래가 끝난 뒤 «끝남» 줄을 적는다.
 */
export async function swapRevert(
  host: Host,
  swap: Swap,
  ledger: SwapLedger,
  past: readonly SwapLine[],
  deployed: Deployed,
  { keepOut = 0 }: { keepOut?: number } = {},
) {
  const ops = swap.batches.map((s) => ({ op: newOp(), batch: s.key }));
  const result = await host.$transaction(async (tx) => {
    await begin(tx);
    const lines = await settled(tx, past, ledger);
    const last = lastLines(lines);
    const withdrawn = linesOf(lines, "withdrawn");
    const table = await approvalMode(tx);
    const plan = [];
    const unknown: string[] = [];
    const kept: string[] = [];
    for (const s of swap.batches) {
      const olds = rowsOf(await survey(tx, retiredRowsOf(s), true), s.key, "옛 행");
      const nexts = new Map(
        (await survey(tx, addedOf(s), true)).flatMap((x) => {
          if (x.kind === "changed") stop(`${s.key}: 명부와 지문이 다른 새 행 ${x.externalId}`);
          return x.kind === "ok" ? [[x.externalId, x.row] as const] : [];
        }),
      );
      const nextOf = new Map(s.pairs.map((p) => [p.old.externalId, p.next.externalId]));
      const sorts = olds.map((row, i) => {
        const r = s.retired[i]!;
        const key = lineKey(s.key, r.externalId, r.rowDigest);
        const b = backKind(row, nexts.get(nextOf.get(r.externalId)!), last.get(key), withdrawn.has(key));
        if (b.kind === "unknown") unknown.push(`${r.externalId} (${b.why})`);
        if (b.kind === "kept") kept.push(`${r.externalId} (${b.why})`);
        return { r, row, ...b };
      });
      plan.push({
        s,
        back: sorts.filter((o) => o.kind === "reopen"),
        close: [...nexts.values()].filter((r) => r.status === "approved"),
      });
    }
    if (unknown.length)
      stop(
        `다시 열 수 있는지 모르는 옛 행 ${unknown.length}개 — 아무것도 바꾸지 않았다. 처음 바꾼 폴더(--out)를 주거나, ` +
          `폴더 둘로 나누어 바꾸었으면 폴더마다 그 폴더의 묶음만 --batches 로 되돌린다: ${unknown.slice(0, 5).join(", ")}`,
      );
    // 되돌린 뒤 옛 것과 새 것이 모두 나오지 않게 되는 문항 = 사람이 뺀 근거가 있는 옛 행
    if (kept.length !== keepOut)
      stop(
        `되돌리면 옛 것과 새 것이 모두 나오지 않게 되는 문항 ${kept.length}개(사람이 뺀 옛 행 — 다시 열지 않는다) — ` +
          `아무것도 바꾸지 않았다. 사람의 결정이 맞으면 --keep-out ${kept.length}: ${kept.slice(0, 5).join(", ")}`,
      );
    for (const { s, back } of plan) {
      if (!back.length) continue;
      const ids = back.map((o) => o.row.id);
      const n = await countEligible(tx, ids, eligibility(retiredRowsOf(s), deployed, table));
      if (n !== ids.length) stop(`${s.key}: 되살릴 옛 행의 자격 ${n}/${ids.length}`);
    }
    const opOf = new Map(ops.map((o) => [o.batch, o.op]));
    const written: SwapLine[] = plan.flatMap(({ s, back, close }) => [
      ...close.map((r) => ({
        kind: "closed" as const,
        batch: s.key,
        externalId: r.externalId,
        rowDigest: s.added.find((a) => a.externalId === r.externalId)!.rowDigest,
        problemId: r.id,
        op: opOf.get(s.key)!,
      })),
      ...back.map((o) => ({
        kind: "reopened" as const,
        batch: s.key,
        externalId: o.r.externalId,
        rowDigest: o.r.rowDigest,
        problemId: o.row.id,
        op: opOf.get(s.key)!,
      })),
    ]);
    if (written.length) ledger(written);
    const done: { batch: string; closed: number; reopened: number; kept: number }[] = [];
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
      // 끝난 뒤 옛 행은 사람이 뺀 것 말고는 모두 출제 중이다.
      const after = rowsOf(await survey(tx, retiredRowsOf(s), false), s.key, "옛 행");
      const left = after.filter(
        (r) => !isLive(r) && !kept.some((k) => k.startsWith(`${r.externalId} `)),
      );
      if (left.length) stop(`${s.key}: 다시 열리지 않은 옛 행 ${left.length}개`);
      done.push({
        batch: s.key,
        closed: closed.length,
        reopened: reopened.length,
        kept: after.length - after.filter(isLive).length,
      });
    }
    return { done, wrote: written.length > 0 };
  }, OPTIONS);
  if (result.wrote) ledger(finishedLines("swap-revert", ops));
  return result.done;
}

/**
 * 되돌린 뒤 다시 바꾸려고 새 행을 검수 대기로 돌린다. 이 도구가 닫은 행(끝난 작업의 마지막 줄 `closed` · 반려 · 잠기지
 * 않음)만 돌리고, 사람이 반려하거나 잠근 새 행은 건드리지 않고 목록으로 낸다. 한 거래이고, 끝난 뒤 «끝남» 줄을 적는다
 * — 끊기면 그 `pended` 줄은 DB 와 견주어 버려지고, 다시 돌리면 같은 행을 돌린다.
 */
export async function swapReset(
  host: Host,
  swap: Swap,
  ledger: SwapLedger,
  past: readonly SwapLine[],
) {
  const ops = swap.batches.map((s) => ({ op: newOp(), batch: s.key }));
  const result = await host.$transaction(async (tx) => {
    await begin(tx);
    const last = lastLines(await settled(tx, past, ledger));
    const plan = [];
    for (const s of swap.batches) {
      const rows = rowsOf(await survey(tx, addedOf(s), true), s.key, "새 행");
      const mine = rows.filter((r, i) => {
        const a = s.added[i]!;
        return (
          last.get(lineKey(s.key, a.externalId, a.rowDigest))?.kind === "closed" &&
          r.status === "rejected" &&
          r.direct
        );
      });
      const untouched = rows
        .filter((r) => !mine.includes(r) && (r.status === "rejected" || !r.direct))
        .map((r) => r.externalId);
      plan.push({ s, mine, untouched });
    }
    const opOf = new Map(ops.map((o) => [o.batch, o.op]));
    const written: SwapLine[] = plan.flatMap(({ s, mine }) =>
      mine.map((r) => ({
        kind: "pended" as const,
        batch: s.key,
        externalId: r.externalId,
        rowDigest: s.added.find((a) => a.externalId === r.externalId)!.rowDigest,
        problemId: r.id,
        op: opOf.get(s.key)!,
      })),
    );
    if (written.length) ledger(written);
    const done: { batch: string; pended: number; untouched: string[] }[] = [];
    for (const { s, mine, untouched } of plan) {
      const pended = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        UPDATE public.problem SET review_status = 'pending',
          updated_at = now() AT TIME ZONE 'UTC'
        WHERE id = ANY(${mine.map((r) => r.id)}::uuid[]) AND review_status = 'rejected'
        RETURNING id::text AS id`);
      if (pended.length !== mine.length) stop(`${s.key}: 돌린 행의 수가 다르다`);
      done.push({ batch: s.key, pended: pended.length, untouched });
    }
    return { done, wrote: written.length > 0 };
  }, OPTIONS);
  if (result.wrote) ledger(finishedLines("swap-reset", ops));
  return result.done;
}

/**
 * 읽기만. 묶음마다 새 행과 옛 행의 상태와 승인을 센다.
 *   bothLive  같은 문항의 옛 판과 새 판이 함께 출제 중이다.
 *   dead      옛 판과 새 판이 모두 출제되지 않는 문항 — 원장이 무엇이라 하든 늘 외부 ID 로 보인다.
 *   keptOut   그 가운데 사람이 뺀 근거가 있는 것(바꾸기 전부터 · 거둔 뒤 잠금 · 되돌린 뒤 반려). 정상으로 보되 따로 센다.
 *   bothDead  dead 가운데 사람이 뺀 근거가 없는 것.
 *   held      옛 행을 사람이 빼서 열지 않고 검수 대기로 둔 새 행. 사람이 정한다.
 *   unsettled 끝났는지 모르는 작업(`settle`).
 * `bothLive` · `bothDead` · `unsettled` 가 0이 아니면 실패다.
 */
export async function swapState(tx: Tx, swap: Swap, ledger: readonly SwapLine[] = []) {
  const table = await tableExists(tx);
  const { lines, unsettled } = await settle(tx, ledger);
  const withdrawnLines = linesOf(lines, "withdrawn");
  const last = lastLines(lines);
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
    const live = (r?: Row) => !!r && isLive(r);
    let bothLive = 0;
    let reapproved = 0;
    const dead: string[] = [];
    const bothDead: string[] = [];
    const held: string[] = [];
    const keptOut: string[] = [];
    for (const p of s.pairs) {
      const [n, o] = [row(added.seen, p.next.externalId), row(retired.seen, p.old.externalId)];
      const key = lineKey(s.key, p.old.externalId, p.old.rowDigest);
      if (live(n) && live(o)) {
        bothLive++;
        // 그 가운데 이 도구가 거두었던 옛 행(검수 화면 등에서 다시 승인됐다)
        if (withdrawnLines.has(key)) reapproved++;
      }
      if (live(o) || live(n)) continue;
      dead.push(p.old.externalId);
      const b = o ? backKind(o, n, last.get(key), withdrawnLines.has(key)) : { kind: "unknown" };
      if (b.kind === "kept") {
        keptOut.push(p.old.externalId);
        if (n && n.status === "pending" && n.direct) held.push(p.next.externalId);
      } else bothDead.push(p.old.externalId);
    }
    batches.push({
      batch: s.key,
      added: added.counts,
      retired: retired.counts,
      bothLive,
      reapproved,
      dead,
      bothDead: bothDead.length,
      bothDeadIds: bothDead,
      held,
      keptOut,
    });
  }
  return { mode: table ? "승인 표" : "목록", unsettled, batches };
}
