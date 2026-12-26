/**
 * 채택 명부를 묶음(한 차시 · 한 형식) 하나씩 DB에 옮긴다.
 *
 *   write     다시 만든 문항을 `storePendingAdoption`으로 검수 대기에 넣고 되읽는다.
 *   release   묶음의 모든 행이 지문과 자격까지 맞을 때만 한 거래에서 승인한다.
 *   withdraw  승인한 행을 검수 대기로 돌린다.
 *   revert    원장에 «없었다»고 적힌 행 가운데 검수 대기이고 쓰인 기록이 없는 것만 지운다.
 *
 * 명부에 없는 행은 어느 거래도 쓰지 않는다. 명부의 행이 하나라도 모르는 상태(고친 글, 잠금, 반려)면
 * 그 묶음 전체를 멈춘다. 그래서 끊긴 뒤 같은 명령을 다시 돌려도 된다.
 */
import { Prisma } from "@prisma/client";
import {
  storePendingAdoption,
  type PendingAdoptionItem,
} from "@/lib/examStudy/storePendingAdoption";
import { ACTUAL_FORMAT_VERSION } from "@/lib/problem/actualFormat";
import {
  engineProvenanceFromApprovals,
  engineProvenanceWith,
} from "@/lib/problem/engineProvenance";
import { formatRuleVersion } from "../../../db/problem-actual-format";
import { tableExists } from "../../engine-approval/rows";
import {
  discoverReferences,
  referenceCounts,
} from "../../../import/protected-question-maintenance";
import { renamed } from "../shape";
import {
  COURSE,
  entriesOf,
  rowDigest,
  textDigest,
  versionOf,
  type Batch,
  type ItemManifest,
  type Stored,
} from "./manifest";

export type Read = Pick<Prisma.TransactionClient, "$queryRaw">;
export type Tx = Read & Pick<Prisma.TransactionClient, "$queryRawUnsafe">;
export type Host = Tx & {
  $transaction<T>(
    work: (tx: Tx) => Promise<T>,
    options?: { timeout?: number; maxWait?: number },
  ): Promise<T>;
};
export class ItemConflict extends Error {}
export const stop = (why: string): never => {
  throw new ItemConflict(why);
};
export const OPTIONS = { timeout: 60_000, maxWait: 15_000 };

/**
 * `plain` = 명부가 넣은 그대로이고 잠기지 않았다(`shape` 이고 `direct`). `shape` 은 잠금(`direct_use_allowed`)만 빼고
 * 같은 것을 본다 — 잠긴 옛 행을 «이미 출제되지 않는 행»으로 가르는 데 쓴다(`swap.ts`).
 */
export type Row = Stored & {
  id: string;
  status: string;
  plain: boolean;
  shape: boolean;
  direct: boolean;
};
/** 넣기 직전에 적는 한 줄. 이 외부 ID의 행이 그때 DB에 없었다는 뜻이다. */
export type Absent = { batch: string; externalId: string; rowDigest: string };
export type Ledger = (rows: readonly Absent[]) => void;

/** 명부 · 상수 · 지금 코드 · DB의 형식 판이 모두 같은가. */
export async function formatState(tx: Read, m: ItemManifest) {
  const [live] = await tx.$queryRaw<{ v: string }[]>(
    Prisma.sql`SELECT format_version AS v FROM public.bank_read_revision WHERE id = 1`,
  );
  const seen = {
    manifest: m.formatVersion,
    constant: ACTUAL_FORMAT_VERSION,
    code: formatRuleVersion(),
    database: live?.v ?? null,
  };
  return { ok: new Set(Object.values(seen)).size === 1, ...seen };
}
export async function assertFormat(tx: Read, m: ItemManifest) {
  const seen = await formatState(tx, m);
  if (!seen.ok) stop(`형식 판이 다르다: ${JSON.stringify(seen)}`);
}
export const begin = (tx: Read) =>
  tx.$queryRaw(Prisma.sql`SELECT set_config('lock_timeout', '5s', true)`);

async function read(tx: Tx, b: Batch, lock: boolean): Promise<Row[]> {
  const ids = b.rows.map((r) => r.externalId);
  // 문항 행을 잡으면 이 문항을 가리키는 새 시험지 · 답안(외래키)도 거래가 끝날 때까지 기다린다.
  if (lock) {
    await tx.$queryRaw(Prisma.sql`
      SELECT p.id FROM public.problem p
      WHERE p.external_id = ANY(${ids}::text[]) ORDER BY p.id FOR UPDATE`);
    await tx.$queryRaw(Prisma.sql`
      SELECT m.problem_id FROM public.problem_metadata m
      JOIN public.problem p ON p.id = m.problem_id
      WHERE p.external_id = ANY(${ids}::text[]) ORDER BY m.problem_id FOR UPDATE OF m`);
  }
  const rows = await tx.$queryRaw<
    (Omit<Row, "plain" | "figureUrls" | "choiceFigureIndex"> & {
      figureUrls: string[];
      choiceFigureIndex: number[];
    })[]
  >(Prisma.sql`
    SELECT p.id::text AS id, p.external_id AS "externalId", p.family_key AS "familyKey",
      u.grade, u.chapter, u.section, p.difficulty::text AS difficulty,
      p.problem_type AS "problemType", p.question_type AS "questionType",
      p.content, p.answer, p.solution, p.figure_svg AS "figureSvg",
      p.figure_urls AS "figureUrls", p.choice_figure_index AS "choiceFigureIndex",
      p.actual_format AS "actualFormat", p.actual_format_digest AS "actualFormatDigest",
      p.review_status::text AS status, p.direct_use_allowed AS direct,
      (p.unit_id = ${b.unitId}::uuid
        AND p.source = 'manual' AND p.pool = 'shared' AND p.solution_source = 'original'
        AND p.actual_format_version = ${ACTUAL_FORMAT_VERSION}
        AND p.origin_problem_id IS NULL AND p.source_material_id IS NULL
        AND p.source_file IS NULL AND p.exam_id IS NULL
        AND p.figure_source IS NOT DISTINCT FROM
          CASE WHEN p.figure_svg IS NOT NULL OR cardinality(p.figure_urls) > 0 THEN 'engine' END
        AND ((cardinality(p.figure_urls) = 0
          AND cardinality(p.choice_figure_index) = 0)
          -- 보기마다 그림인 객관식: 발문 그림 없이 보기 그림과 그 짝만
          OR (p.figure_svg IS NULL AND cardinality(p.figure_urls) > 0
            AND cardinality(p.choice_figure_index) = cardinality(p.figure_urls)))) AS shape,
      CASE WHEN m.problem_id IS NOT NULL THEN jsonb_build_object(
        'schemaVersion', m.schema_version, 'contentDomain', m.content_domain,
        'abilityDomain', m.ability_domain, 'typeKey', m.type_key,
        'provenance', m.provenance, 'details', m.details) END AS metadata
    FROM public.problem p JOIN public.unit u ON u.id = p.unit_id
    LEFT JOIN public.problem_metadata m ON m.problem_id = p.id
    WHERE p.external_id = ANY(${ids}::text[]) ORDER BY p.id`);
  // 보기 그림의 두 칸은 있는 행에만 둔다 — 없는 행은 전과 같은 꼴이라 행 지문이 그대로다.
  return rows.map(({ figureUrls, choiceFigureIndex, ...r }) => ({
    ...r,
    ...(figureUrls.length ? { figureUrls, choiceFigureIndex } : {}),
    plain: r.shape && r.direct,
  }));
}

/** 행 하나를 명부와 견준 상태. `look` 과 달리 멈추지 않는다. */
export type Seen =
  | { kind: "missing"; externalId: string }
  /** 지문이 다르거나 명부가 넣은 꼴이 아니다(글 고침 · 단원 옮김 …) */
  | { kind: "changed"; externalId: string; row: Row }
  | { kind: "ok"; externalId: string; row: Row };
/** 묶음의 행을 읽어 하나씩 견준다. 반려 · 잠금 · 검수 대기도 멈추지 않고 그대로 돌려준다. */
export async function survey(tx: Tx, b: Batch, lock = true): Promise<Seen[]> {
  const rows = new Map((await read(tx, b, lock)).map((r) => [r.externalId, r]));
  return b.rows.map((want) => {
    const row = rows.get(want.externalId);
    if (!row) return { kind: "missing", externalId: want.externalId };
    const same = row.shape && rowDigest(row, versionOf(b)) === want.rowDigest;
    return { kind: same ? "ok" : "changed", externalId: want.externalId, row };
  });
}

/**
 * 교체 대상 행을 일반 `write` · `release` 로 열지 않는다. 짝이 되는 옛 행(`olds`)이 아직 승인돼 있으면 멈춘다 —
 * 새 행을 열면 옛 행과 함께 출제된다. 교체는 `swap-*` 로 한다.
 * 옛 행이 이미 출제되지 않으면(교체가 거두었거나 사람이 뺐다) 교체 원장(`--swap-out`)을 받아야 지나간다 — 원장 없이는
 * 사람이 뺀 옛 행의 새 행(`held`)을 가를 수 없어, 열면 사람의 결정을 덮는다. `recorded` 가 없으면 원장을 받지 않은 것이다.
 */
export async function assertNotReplacing(
  tx: Read,
  key: string,
  olds: readonly string[],
  /** 교체 원장(`swap.ndjson`)에 줄이 있는 옛 행. 없으면(`undefined`) 원장을 받지 않았다. */
  recorded?: ReadonlySet<string>,
) {
  if (!olds.length) return;
  const [n] = await tx.$queryRaw<{ live: number; locked: string[]; closed: string[] }[]>(Prisma.sql`
    SELECT count(*) FILTER (WHERE review_status = 'approved' AND direct_use_allowed)::int AS live,
      coalesce(array_agg(external_id) FILTER (WHERE review_status = 'approved' AND NOT direct_use_allowed), '{}') AS locked,
      coalesce(array_agg(external_id) FILTER (WHERE review_status <> 'approved'), '{}') AS closed
    FROM public.problem
    WHERE external_id = ANY(${olds}::text[])`);
  if (n?.live)
    stop(`${key}: 고쳐 바꾼 문항의 옛 행 ${n.live}개가 아직 출제 중이다 — swap 명령으로 바꾼다`);
  if (!recorded) {
    const done = [...(n?.locked ?? []), ...(n?.closed ?? [])];
    if (done.length)
      stop(`${key}: 교체가 다룬 문항이다(옛 행 ${done.length}개가 출제되지 않는다) — 교체 원장 폴더(--swap-out)를 준다`);
    return;
  }
  // 잠긴 옛 행은 출제되지 않는다. 교체가 그 행을 보고 적었으면 지나가고, 기록이 없으면 사람이 무엇을 할지 모르므로 멈춘다.
  const unknown = (n?.locked ?? []).filter((id) => !recorded.has(id));
  if (unknown.length)
    stop(`${key}: 잠긴 채 승인으로 남은 옛 행 ${unknown.length}개의 교체 기록이 없다 — 교체 원장 폴더(--swap-out)를 준다`);
}

/** 묶음의 행을 읽는다. 명부의 지문과 다르거나 모르는 상태인 행이 있으면 멈춘다. */
export async function look(tx: Tx, b: Batch, lock = true) {
  const rows = new Map((await read(tx, b, lock)).map((r) => [r.externalId, r]));
  const missing: string[] = [];
  for (const want of b.rows) {
    const r = rows.get(want.externalId);
    if (!r) missing.push(want.externalId);
    else if (
      !r.plain ||
      (r.status !== "pending" && r.status !== "approved") ||
      rowDigest(r, versionOf(b)) !== want.rowDigest
    )
      stop(`명부와 다른 상태의 행: ${want.externalId}`);
  }
  return { rows, missing };
}

type Other = {
  id: string;
  code: string | null;
  content: string;
  externalId: string | null;
  familyKey: string | null;
};
/**
 * 앞선 명부에만 있던 행(`swap.ts`의 `retiredOf`) → 그 행의 유형 열쇠. 한 문항을 고쳐 바꾸면 해설이나 오답의
 * 까닭만 고친 새 행은 옛 행과 발문이 같다. 같은 유형의 옛 행과 발문이 같은 것은 겹침으로 세지 않는다.
 */
export type Retired = ReadonlyMap<string, string>;
const NONE: Retired = new Map();
const excused = (o: Other, familyKey: string, retired: Retired) =>
  o.externalId !== null && retired.get(o.externalId) === familyKey;
/**
 * 같은 과목에서 명부 밖의 행을 모두 읽어 발문을 견준다. DB의 글자 비교는 `x^{2}`와 `x^2`를 다른
 * 문항으로 보므로 표기를 모은 열쇠를 쓴다.
 */
const others = (tx: Read, m: ItemManifest) =>
  tx.$queryRaw<Other[]>(Prisma.sql`
    SELECT p.id::text AS id, p.problem_code AS code, p.content,
      p.external_id AS "externalId", p.family_key AS "familyKey"
    FROM public.problem p JOIN public.unit u ON u.id = p.unit_id
    WHERE u.grade = ${m.course ?? COURSE} AND (p.external_id IS NULL OR NOT p.external_id = ANY(
      ${m.batches.flatMap((b) => b.rows.map((r) => r.externalId))}::text[]))`);
export async function assertNoTwin(
  tx: Read,
  m: ItemManifest,
  b: Pick<Batch, "rows">,
  retired: Retired = NONE,
) {
  const mine = new Map(b.rows.map((r) => [r.textDigest, r]));
  const twin = (await others(tx, m)).find((o) => {
    const r = mine.get(textDigest(o.content));
    return r && !excused(o, r.familyKey, retired);
  });
  if (twin)
    stop(
      `운영에 같은 발문이 있다: ${mine.get(textDigest(twin.content))!.externalId} = ${twin.code ?? twin.id}`,
    );
}

/** 검수 대기로 넣는다. 다시 만든 문항(`replayBatch`)만 받는다. */
export async function writeBatch(
  host: Host,
  m: ItemManifest,
  b: Batch,
  items: readonly PendingAdoptionItem[],
  ledger: Ledger,
  retired: Retired = NONE,
  /** 이 묶음의 새 행과 짝인 옛 행(`swap.ts`). 하나라도 아직 승인돼 있으면 멈춘다. */
  replacing: readonly string[] = [],
  /** 교체 원장에 줄이 있는 옛 행(`assertNotReplacing`). 없으면 원장을 받지 않았다. */
  recorded?: ReadonlySet<string>,
) {
  if (items.length !== b.rows.length) stop(`${b.key}: 문항 수가 다르다`);
  const { created, existing } = await storePendingAdoption(
    null,
    items,
    async (tx) => {
      await begin(tx);
      await assertFormat(tx, m);
      await assertNotReplacing(tx, b.key, replacing, recorded);
      await assertNoTwin(tx, m, b, retired);
      const { missing } = await look(tx as Tx, b);
      const absent = new Set(missing);
      // 원장이 먼저다. 원장을 못 쓰면 거래가 끊겨 DB도 그대로다.
      if (absent.size)
        ledger(
          b.rows
            .filter((r) => absent.has(r.externalId))
            .map(({ externalId, rowDigest }) => ({
              batch: b.key,
              externalId,
              rowDigest,
            })),
        );
    },
  );
  const after = await host.$transaction((tx) => look(tx, b), OPTIONS);
  if (after.missing.length) stop(`${b.key}: 되읽은 행이 모자라다`);
  return { created, existing };
}

/** 묶음 하나를 한 거래에서 승인한다. */
export async function releaseBatch(
  host: Host,
  m: ItemManifest,
  b: Batch,
  /** 없으면 DB에 승인 표가 있는지로 정한다(환경 변수 `ENGINE_APPROVAL_TABLE` 와 상관없다). */
  approvalTable?: boolean,
  retired: Retired = NONE,
  replacing: readonly string[] = [],
  recorded?: ReadonlySet<string>,
) {
  return host.$transaction(
    (tx) => releaseIn(tx, m, b, { approvalTable, retired, replacing, recorded }),
    OPTIONS,
  );
}
export type ReleaseOptions = {
  approvalTable?: boolean;
  retired?: Retired;
  replacing?: readonly string[];
  /** 교체 원장에 줄이 있는 옛 행 */
  recorded?: ReadonlySet<string>;
  /** 승인 표로 볼 때 열린 명부 지문. 없으면 이 코드의 `OPEN_MANIFESTS`. */
  manifests?: readonly string[];
};
/** 승인 표로 판정하는가. 표가 DB에 있으면 늘 표로 본다. */
export const approvalMode = async (tx: Read, given?: boolean) =>
  given ?? (await tableExists(tx));
/** `releaseBatch` 의 거래 안쪽. 교체 도구가 같은 거래에서 옛 행을 거두려고 따로 부른다. */
export async function releaseIn(
  tx: Tx,
  m: ItemManifest,
  b: Batch,
  { approvalTable, retired = NONE, replacing = [], recorded, manifests }: ReleaseOptions = {},
) {
  {
    await begin(tx);
    await assertFormat(tx, m);
    await assertNotReplacing(tx, b.key, replacing, recorded);
    const { rows, missing } = await look(tx, b);
    if (missing.length) stop(`${b.key}: 아직 넣지 않은 행 ${missing.length}개`);
    await assertNoTwin(tx, m, b, retired);
    const ids = [...rows.values()].map((r) => r.id);
    // 교재가 쓰는 자격 식 그대로 센다. 승인 표로 바꾼 뒤에는 표에 넣고 지문까지 공개한 묶음만 지나간다.
    const { sql } = (await approvalMode(tx, approvalTable))
      ? engineProvenanceFromApprovals(manifests)
      : engineProvenanceWith(entriesOf(b));
    const [ok] = await tx.$queryRaw<{ n: number; codes: number }[]>(Prisma.sql`
      SELECT count(*)::int AS n, count(DISTINCT p.problem_code)::int AS codes
      FROM public.problem p WHERE p.id = ANY(${ids}::uuid[]) AND ${Prisma.raw(sql)}`);
    if (ok?.n !== ids.length || ok.codes !== ids.length)
      stop(`${b.key}: 교재 자격 ${ok?.n ?? 0}/${ids.length}`);
    const opened = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
      UPDATE public.problem SET review_status = 'approved',
        updated_at = now() AT TIME ZONE 'UTC'
      WHERE id = ANY(${ids}::uuid[]) AND review_status = 'pending'
      RETURNING id::text AS id`);
    const after = await look(tx, b);
    if ([...after.rows.values()].some((r) => r.status !== "approved"))
      stop(`${b.key}: 열리지 않은 행`);
    return { opened: opened.length, rows: ids.length };
  }
}

/** 묶음 하나를 출제에서 뺀다. 이미 만든 교재 · 시험지는 그대로다. */
export async function withdrawBatch(host: Host, b: Batch) {
  return host.$transaction(async (tx) => {
    await begin(tx);
    const { rows } = await look(tx, b);
    const closed = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
      UPDATE public.problem SET review_status = 'pending',
        updated_at = now() AT TIME ZONE 'UTC'
      WHERE id = ANY(${[...rows.values()].map((r) => r.id)}::uuid[])
        AND review_status = 'approved' RETURNING id::text AS id`);
    return { withdrawn: closed.length };
  }, OPTIONS);
}

/** 이 도구가 넣은 행을 지운다. 승인됐거나 한 번이라도 쓰인 행이 있으면 아무것도 지우지 않는다. */
export async function revertBatch(
  host: Host,
  b: Batch,
  ledger: readonly Absent[],
) {
  const ours = new Map(ledger.map((l) => [l.externalId, l.rowDigest]));
  return host.$transaction(async (tx) => {
    await begin(tx);
    const { rows } = await look(tx, b);
    const targets = b.rows.flatMap((want) => {
      const r = rows.get(want.externalId);
      return r && ours.get(want.externalId) === want.rowDigest ? [r] : [];
    });
    if (targets.some((r) => r.status !== "pending"))
      stop(`${b.key}: 먼저 withdraw 로 검수 대기에 돌려야 한다`);
    const ids = targets.map((r) => r.id);
    if (!ids.length) return { removed: 0, kept: rows.size };
    const refs = (
      await discoverReferences(tx as Prisma.TransactionClient)
    ).filter(
      // 메타데이터와 승인은 문항에 딸린 기록이라 문항과 함께 지운다. 쓰인 기록이 아니다.
      (r) => !["problem_metadata", "problem_engine_approval"].includes(r.table),
    );
    const used = Object.entries(
      await referenceCounts(tx as Prisma.TransactionClient, refs, ids),
    ).find(([, c]) => Object.values(c).some((n) => n > 0));
    if (used) stop(`${b.key}: 쓰인 기록이 있는 문항 ${JSON.stringify(used)}`);
    await tx.$queryRaw(Prisma.sql`
      DELETE FROM public.problem_metadata WHERE problem_id = ANY(${ids}::uuid[])
      RETURNING problem_id::text`);
    const gone = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
      DELETE FROM public.problem WHERE id = ANY(${ids}::uuid[])
        AND review_status = 'pending' RETURNING id::text AS id`);
    if (gone.length !== ids.length) stop(`${b.key}: 지운 행의 수가 다르다`);
    return { removed: gone.length, kept: rows.size - gone.length };
  }, OPTIONS);
}

/** 읽기만. 묶음마다 남은 일과 겹침을 모은다. */
export async function inspect(
  tx: Tx,
  m: ItemManifest,
  batches: readonly Batch[],
  contents: ReadonlyMap<string, string>,
  retired: Retired = NONE,
) {
  const conflicts: string[] = [];
  const total = { missing: 0, pending: 0, approved: 0 };
  for (const b of batches)
    try {
      const { rows, missing } = await look(tx, b, false);
      total.missing += missing.length;
      for (const r of rows.values())
        total[r.status === "approved" ? "approved" : "pending"]++;
    } catch (e) {
      if (!(e instanceof ItemConflict)) throw e;
      conflicts.push(`${b.key}: ${e.message}`);
    }
  const outside = await others(tx, m);
  const texts = Map.groupBy(outside, (o) => textDigest(o.content));
  const shapes = Map.groupBy(outside, (o) => renamed(o.content));
  /** 수와 문자만 바꾼 것은 멈추지 않고 알린다. 사람이 두 문항을 나란히 읽는다. */
  const sameShape: string[] = [];
  for (const b of batches)
    for (const r of b.rows) {
      const real = (list: Other[] | undefined) =>
        list?.find((o) => !excused(o, r.familyKey, retired));
      const twin = real(texts.get(r.textDigest));
      if (twin)
        conflicts.push(`같은 발문: ${r.externalId} = ${twin.code ?? twin.id}`);
      const content = contents.get(r.externalId);
      const near = content && real(shapes.get(renamed(content)));
      if (near) sameShape.push(`${r.externalId} ~ ${near.code ?? near.id}`);
    }
  return {
    ...total,
    outsideRows: outside.length,
    conflicts,
    sameShape,
    format: await formatState(tx, m),
  };
}
