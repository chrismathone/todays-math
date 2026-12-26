/**
 * 회복 명부를 유형 하나씩 DB 에 옮긴다.
 *
 *   write    거래 1: 옛 행의 메타데이터 · 난도를 고치고 새 행을 검수 대기로 넣는다. 잠금은 그대로다.
 *   release  거래 2: 전부 되읽어 맞을 때만 옛 행의 잠금을 풀고 새 행을 승인한다.
 *   withdraw 다시 잠그고 검수 대기로 돌린다.  revert 옛 행을 원장의 값으로 되돌린다.
 *
 * 어느 거래도 저장된 행의 본문 · 정답 · 해설 · 그림을 쓰지 않는다. 행마다 «전» 또는 «후»의 정확한 상태만 받고,
 * 그 밖의 상태가 하나라도 있으면 그 유형 전체를 멈춘다. 그래서 끊긴 뒤 같은 명령을 다시 돌려도 된다.
 */
import {
  classifyFact,
  fillMissingActualFormats,
} from "../../../../src/lib/problem/writeActualFormat";
import { Prisma } from "@prisma/client";
import type { ProblemMetadata } from "../../../../src/contracts/problemMetadata.contract";
import { actualFormatDigest } from "../../../../src/lib/problem/actualFormat";
import { engineProvenanceWith } from "../../../../src/lib/problem/engineProvenance";
import { storeProblemMetadata } from "../../../../src/lib/problem/metadata/store";
import {
  discoverReferences,
  referenceCounts,
} from "../../../import/protected-question-maintenance";
import {
  allowlistEntry,
  bodyDigest,
  face,
  metadataDigest,
  questionId,
  rowFaults,
  stem,
  type Body,
  type Manifest,
  type RecoveryRow,
  type StoredRow,
} from "./manifest";

type Tx = Pick<
  Prisma.TransactionClient,
  "$queryRaw" | "$executeRaw" | "$queryRawUnsafe"
>;
export type Host = Tx & {
  $transaction<T>(
    work: (tx: Tx) => Promise<T>,
    options?: { timeout?: number; maxWait?: number },
  ): Promise<T>;
};
export class RecoveryConflict extends Error {}
const stop = (why: string): never => {
  throw new RecoveryConflict(why);
};

type Row = Body & {
  id: string;
  allowed: boolean;
  status: string;
  groupKey: string | null;
  format: string | null;
  formatVersion: string | null;
  formatDigest: string | null;
  figureSource: string | null;
  plain: boolean;
  metadata: ProblemMetadata | null;
};
/** 쓰기 전에 남기는 한 줄 — 되돌리는 데 필요한 값이 전부 들어 있다. */
export type Before = Pick<
  Row,
  | "id"
  | "externalId"
  | "difficulty"
  | "allowed"
  | "groupKey"
  | "format"
  | "formatVersion"
  | "formatDigest"
  | "metadata"
> & { rowDigest: string };
export type Ledger = (rows: readonly Before[]) => void;

async function read(
  tx: Tx,
  ids: readonly string[],
  lock = true,
): Promise<Row[]> {
  // 문항 행을 잡으면 이 문항을 가리키는 새 시험지 · 답안(외래키)도 거래가 끝날 때까지 기다린다.
  if (lock) {
    await tx.$queryRaw(Prisma.sql`
      SELECT p.id FROM public.problem p
      WHERE p.id = ANY(${[...ids]}::uuid[]) ORDER BY p.id FOR UPDATE`);
    await tx.$queryRaw(Prisma.sql`
      SELECT m.problem_id FROM public.problem_metadata m
      WHERE m.problem_id = ANY(${[...ids]}::uuid[]) ORDER BY m.problem_id FOR UPDATE`);
  }
  return tx.$queryRaw<Row[]>(Prisma.sql`
    SELECT p.id::text AS id, p.external_id AS "externalId", p.family_key AS "familyKey",
      p.unit_id::text AS "unitId", u.grade, u.section, p.difficulty::text AS difficulty,
      p.problem_type AS "problemType", p.question_type AS "questionType",
      p.content, p.answer, p.solution, p.figure_svg AS "figureSvg",
      p.direct_use_allowed AS allowed, p.review_status::text AS status,
      p.question_group_key AS "groupKey", p.actual_format AS format,
      p.actual_format_version AS "formatVersion", p.actual_format_digest AS "formatDigest",
      p.figure_source AS "figureSource",
      (p.source = 'manual' AND p.pool = 'shared' AND p.user_id IS NULL
        AND p.origin_problem_id IS NULL AND p.source_material_id IS NULL
        AND p.source_file IS NULL AND p.exam_id IS NULL
        AND cardinality(p.figure_urls) = 0
        AND cardinality(p.choice_figure_index) = 0) AS plain,
      CASE WHEN m.problem_id IS NOT NULL THEN jsonb_build_object(
        'schemaVersion', m.schema_version, 'contentDomain', m.content_domain,
        'abilityDomain', m.ability_domain, 'typeKey', m.type_key,
        'provenance', m.provenance, 'details', m.details) END AS metadata
    FROM public.problem p JOIN public.unit u ON u.id = p.unit_id
    LEFT JOIN public.problem_metadata m ON m.problem_id = p.id
    WHERE p.id = ANY(${[...ids]}::uuid[]) ORDER BY p.id`);
}

const formatIntact = (r: Row, digest: string) =>
  r.format === null || r.formatDigest === digest;
/** 처음 적재한 그대로인가. 잠금 상태도 명부를 뜬 때와 같아야 한다. */
const isBefore = (r: Row, s: StoredRow) =>
  r.externalId === s.externalId &&
  r.unitId === s.unitId &&
  r.difficulty === s.difficulty &&
  r.groupKey === s.groupKey &&
  r.allowed === s.allowed &&
  r.status === "approved" &&
  r.plain &&
  bodyDigest(r) === s.rowDigest &&
  actualFormatDigest({ ...r, questionGroupKey: r.groupKey }) ===
    s.formatDigest &&
  formatIntact(r, s.formatDigest) &&
  r.metadata !== null &&
  metadataDigest(r.metadata) === s.metadataDigest;
/** 회복을 마친 값인가. 잠금과 승인은 따로 본다. */
const isAfter = (r: Row, want: RecoveryRow) =>
  r.id === want.id &&
  r.groupKey === want.groupKey &&
  r.plain &&
  r.figureSource === (r.figureSvg === null ? null : "engine") &&
  (want.action !== "insert"
    ? r.status === "approved" && formatIntact(r, want.actualFormatDigest)
    : r.allowed &&
      (r.status === "pending" || r.status === "approved") &&
      r.format === want.actualFormat &&
      r.formatDigest === want.actualFormatDigest) &&
  r.metadata !== null &&
  metadataDigest(r.metadata) === metadataDigest(want.metadata) &&
  rowFaults(want, r).length === 0;

type State = {
  rows: Map<string, Row>;
  before: RecoveryRow[];
  missing: RecoveryRow[];
};

/** 유형 하나의 행 · 대신할 옛 행 · 겹치는 발문을 잠그고 읽는다. 모르는 상태가 있으면 멈춘다. */
async function look(
  tx: Tx,
  m: Manifest,
  type: string,
  lock = true,
): Promise<State> {
  const wanted = m.rows.filter((r) => r.type === type);
  if (!wanted.length) stop(`명부에 없는 유형: ${type}`);
  const stored = new Map(m.stored.map((s) => [s.externalId, s]));
  const retired = [...new Set(wanted.flatMap((r) => r.replaces))].map(
    (id) => stored.get(id) ?? stop(`명부에 없는 옛 행: ${id}`),
  );
  const got = await read(
    tx,
    [...wanted, ...retired].map((r) => r.id),
    lock,
  );
  const rows = new Map(got.map((r) => [r.id, r]));
  for (const s of retired) {
    const r = rows.get(s.id);
    if (!r || r.allowed || !isBefore(r, s))
      stop(`대신할 옛 행이 잠긴 처음 상태가 아니다: ${s.externalId}`);
  }
  const before: RecoveryRow[] = [];
  const missing: RecoveryRow[] = [];
  for (const want of wanted) {
    const r = rows.get(want.id);
    if (!r) {
      if (want.action !== "insert") stop(`옛 행이 없다: ${want.externalId}`);
      missing.push(want);
    } else if (!isAfter(r, want)) {
      const s = stored.get(want.externalId);
      if (!s || !isBefore(r, s))
        stop(`명부와 다른 상태의 행: ${want.externalId}`);
      before.push(want);
    } else if (stored.get(want.externalId)?.allowed && !r.allowed)
      stop(`명부를 뜬 뒤에 누가 잠근 행: ${want.externalId}`);
  }
  // 외부 ID 가 같은 다른 행, 같은 과목에서 발문이 같은 다른 행. 명부가 짝으로 적은 옛 행만 예외다.
  const known = new Set([...wanted, ...retired].map((r) => r.id));
  const stems = [
    ...new Set(
      wanted.map((r) => stem(r.body?.content ?? rows.get(r.id)!.content)),
    ),
  ];
  const clash = await tx.$queryRaw<
    Pick<Row, "id" | "externalId" | "content" | "figureSvg">[]
  >(
    Prisma.sql`
    SELECT p.id::text AS id, p.external_id AS "externalId", p.content,
      p.figure_svg AS "figureSvg" FROM public.problem p
    WHERE p.external_id = ANY(${wanted.map((r) => r.externalId)}::text[])
    UNION
    SELECT p.id::text, p.external_id, p.content, p.figure_svg FROM public.problem p
    JOIN public.unit u ON u.id = p.unit_id
    WHERE u.grade = '공통수학1'
      AND split_part(p.content, E'\\n①', 1) = ANY(${stems}::text[])`,
  );
  // 명부의 행끼리는 그림까지 같아야 겹침이다. 명부 밖의 행은 발문만 같아도 멈춘다.
  const listed = new Set([...m.stored, ...m.rows].map((r) => r.id));
  const faces = new Set(wanted.map((r) => face(r.body ?? rows.get(r.id)!)));
  const bad = clash.find(
    (c) => !known.has(c.id) && (!listed.has(c.id) || faces.has(face(c))),
  );
  if (bad) stop(`명부 밖의 겹치는 문항: ${bad.externalId ?? bad.id}`);
  return { rows, before, missing };
}

const begin = (tx: Tx) => tx.$executeRaw`SET LOCAL lock_timeout = '5s'`;
const OPTIONS = { timeout: 60_000, maxWait: 15_000 };

/** 난도를 바꾸면 트리거가 묶음 열쇠 · 형식 · 메타데이터를 지운다. 묶음 열쇠를 복원한다. */
async function setDifficulty(
  tx: Tx,
  id: string,
  from: string,
  to: string,
  keep: Pick<Row, "groupKey">,
) {
  const done = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
    UPDATE public.problem SET difficulty = ${to}::difficulty,
      updated_at = now() AT TIME ZONE 'UTC'
    WHERE id = ${id}::uuid AND difficulty = ${from}::difficulty RETURNING id`);
  if (done.length !== 1) stop(`난도를 고치지 못했다: ${id}`);
  await tx.$executeRaw(Prisma.sql`
    UPDATE public.problem SET question_group_key = ${keep.groupKey}::text
    WHERE id = ${id}::uuid`);
  // 옛 형식은 도로 쓰지 않는다. 명부 검증은 빈 칸을 허용하며, 커밋 뒤 최종 입력으로 채운다.
}
async function setMetadata(tx: Tx, id: string, metadata: ProblemMetadata) {
  // 이 거래가 잠그고 지문을 확인한 메타데이터만 새 값으로 바꾼다.
  await tx.$executeRaw(Prisma.sql`
    DELETE FROM public.problem_metadata WHERE problem_id = ${id}::uuid`);
  await storeProblemMetadata(tx, [{ problemId: id, metadata }]);
}
const beforeOf = (r: Row): Before => ({
  id: r.id,
  externalId: r.externalId,
  difficulty: r.difficulty,
  allowed: r.allowed,
  groupKey: r.groupKey,
  format: r.format,
  formatVersion: r.formatVersion,
  formatDigest: r.formatDigest,
  metadata: r.metadata,
  rowDigest: bodyDigest(r),
});

/** 난도는 옛 시험지 · 성적의 화면이 지금 값을 읽는다. 쓰인 적이 있는 행의 난도는 고치지 않는다. */
async function assertUnused(tx: Tx, ids: readonly string[]) {
  if (!ids.length) return;
  const refs = (
    await discoverReferences(tx as Prisma.TransactionClient)
  ).filter(
    // 메타데이터와 승인은 문항에 딸린 기록이다. 쓰인 기록이 아니다.
    (r) => !["problem_metadata", "problem_engine_approval"].includes(r.table),
  );
  const counts = await referenceCounts(
    tx as Prisma.TransactionClient,
    refs,
    ids,
  );
  const used = Object.entries(counts).find(([, c]) =>
    Object.values(c).some((n) => n > 0),
  );
  if (used)
    stop(`쓰인 기록이 있어 난도를 바꾸지 않는다: ${JSON.stringify(used)}`);
}

/** 자체 엔진의 새 행을 넣는다. 묶음 열쇠 · 형식 · 메타데이터까지 한 거래에서 채운다. */
export async function insertRows(
  tx: Tx,
  rows: readonly {
    id: string;
    groupKey: string | null;
    actualFormat: string;
    actualFormatDigest: string;
    body: Body;
    metadata: ProblemMetadata;
  }[],
  formatVersion: string,
  reviewStatus: "pending" | "approved",
) {
  for (const row of rows) {
    const fact = classifyFact({ ...row.body, questionGroupKey: row.groupKey });
    if (
      fact.actualFormat !== row.actualFormat ||
      fact.actualFormatDigest !== row.actualFormatDigest ||
      fact.actualFormatVersion !== formatVersion
    )
      stop(`형식 지문이 다르다: ${row.id}`);
  }
  const fresh = rows.map((r) => ({
    ...r.body,
    id: r.id,
    groupKey: r.groupKey,
    format: r.actualFormat,
    formatDigest: r.actualFormatDigest,
  }));
  // exam-wiring: 기출아님 — 자체 엔진이 낸 문항을 넣는다.
  await tx.$executeRaw(Prisma.sql`
    INSERT INTO public.problem (id, unit_id, external_id, family_key, source,
      difficulty, problem_type, question_type, content, answer, solution,
      solution_source, figure_svg, figure_source, question_group_key,
      actual_format, actual_format_version, actual_format_digest, pool,
      review_status, direct_use_allowed, updated_at)
    SELECT c.id, c."unitId", c."externalId", c."familyKey", 'manual',
      c.difficulty::difficulty, c."problemType", c."questionType", c.content,
      c.answer, c.solution, 'original', c."figureSvg",
      CASE WHEN c."figureSvg" IS NOT NULL THEN 'engine' END, c."groupKey",
      c.format, ${formatVersion}::text, c."formatDigest", 'shared',
      ${reviewStatus}::review_status, true, now() AT TIME ZONE 'UTC'
    FROM jsonb_to_recordset(${JSON.stringify(fresh)}::jsonb) AS c(
      id uuid, "unitId" uuid, "externalId" text, "familyKey" text,
      difficulty text, "problemType" text, "questionType" text, content text,
      answer text, solution text, "figureSvg" text, "groupKey" text,
      format text, "formatDigest" text)
    ORDER BY c."externalId"`);
  await storeProblemMetadata(
    tx,
    rows.map((r) => ({ problemId: r.id, metadata: r.metadata })),
  );
}

/** 거래 1. 원장을 먼저 쓰고, 원장이 실패하면 DB 도 그대로다. */
export async function writeType(
  host: Host,
  m: Manifest,
  type: string,
  ledger: Ledger,
) {
  const result = await host.$transaction(async (tx) => {
    await begin(tx);
    const { rows, before, missing } = await look(tx, m, type);
    const tier = before.filter((r) => r.action === "difficulty");
    await assertUnused(
      tx,
      tier.map((r) => r.id),
    );
    if (before.length) ledger(before.map((r) => beforeOf(rows.get(r.id)!)));
    for (const want of before) {
      const old = rows.get(want.id)!;
      if (want.action === "difficulty")
        await setDifficulty(tx, want.id, old.difficulty, want.difficulty, old);
      await setMetadata(tx, want.id, want.metadata);
    }
    if (missing.length) {
      await insertRows(
        tx,
        missing.map((r) => ({
          ...r,
          body: r.body ?? stop(`글이 없는 새 행: ${r.externalId}`),
        })),
        m.formatVersion,
        "pending",
      );
    }
    const after = await look(tx, m, type);
    if (after.before.length || after.missing.length)
      stop(`되읽은 행이 명부와 다르다: ${type}`);
    return { recovered: before.length, inserted: missing.length };
  }, OPTIONS);
  await fillMissingActualFormats(
    host,
    m.rows
      .filter((r) => r.type === type && r.action === "difficulty")
      .map((r) => r.id),
  );
  return result;
}

/** 거래 2. 한 유형의 옛 행과 새 행이 함께 열린다. 하나라도 어긋나면 아무것도 열리지 않는다. */
export async function releaseType(host: Host, m: Manifest, type: string) {
  return host.$transaction(async (tx) => {
    await begin(tx);
    const { before, missing } = await look(tx, m, type);
    if (before.length || missing.length)
      stop(`아직 쓰지 않은 행이 있다: ${type}`);
    const wanted = m.rows.filter((r) => r.type === type);
    const ids = wanted.map((r) => r.id);
    // 교재가 쓰는 자격 식 그대로, 이 유형의 행만 올린 목록으로 센다.
    const { sql } = engineProvenanceWith(wanted.map(allowlistEntry));
    const [ok] = await tx.$queryRaw<{ n: number; codes: number }[]>(Prisma.sql`
      SELECT count(*)::int AS n, count(DISTINCT p.problem_code)::int AS codes
      FROM public.problem p WHERE p.id = ANY(${ids}::uuid[])
        AND ${Prisma.raw(sql)}`);
    if (ok?.n !== ids.length || ok.codes !== ids.length)
      stop(`교재 자격 ${ok?.n ?? 0}/${ids.length}: ${type}`);
    const opened = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
      UPDATE public.problem SET direct_use_allowed = true, review_status = 'approved',
        updated_at = now() AT TIME ZONE 'UTC'
      WHERE id = ANY(${ids}::uuid[])
        AND (NOT direct_use_allowed OR review_status = 'pending')
      RETURNING id::text AS id`);
    const { rows } = await look(tx, m, type);
    // 같은 발문이 두 문항으로 세어지면 한 시험에 둘 다 나간다.
    const question = new Map<string, string>();
    for (const want of wanted) {
      const r = rows.get(want.id)!;
      if (!r.allowed || r.status !== "approved")
        stop(`열리지 않은 행: ${want.externalId}`);
      const id = questionId({ id: r.id, groupKey: r.groupKey });
      const seen = question.get(face(r));
      if (seen !== undefined && seen !== id)
        stop(`같은 발문이 두 문항이다: ${want.externalId}`);
      question.set(face(r), id);
    }
    return { opened: opened.length, questions: question.size };
  }, OPTIONS);
}

/** 유형 하나를 출제에서 뺀다. 처음부터 열려 있던 옛 행은 그대로 둔다. */
export async function withdrawType(host: Host, m: Manifest, type: string) {
  return host.$transaction(async (tx) => {
    await begin(tx);
    await look(tx, m, type);
    const stored = new Map(m.stored.map((s) => [s.id, s]));
    const wanted = m.rows.filter((r) => r.type === type);
    const close = wanted
      .filter((r) => r.action !== "insert" && !stored.get(r.id)!.allowed)
      .map((r) => r.id);
    const fresh = wanted.filter((r) => r.action === "insert").map((r) => r.id);
    const out = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
      UPDATE public.problem SET
        direct_use_allowed = (id = ANY(${fresh}::uuid[])),
        review_status = CASE WHEN id = ANY(${fresh}::uuid[])
          THEN 'pending'::review_status ELSE review_status END,
        updated_at = now() AT TIME ZONE 'UTC'
      WHERE (id = ANY(${close}::uuid[]) AND direct_use_allowed)
         OR (id = ANY(${fresh}::uuid[]) AND review_status = 'approved')
      RETURNING id::text AS id`);
    return out.length;
  }, OPTIONS);
}

/** 옛 행을 원장의 값으로 되돌린다. 회복을 마친 값이면서 아직(또는 다시) 잠긴 행에만 쓴다. */
export async function revertType(
  host: Host,
  m: Manifest,
  type: string,
  ledger: readonly Before[],
) {
  const result = await host.$transaction(async (tx) => {
    await begin(tx);
    const { rows, before } = await look(tx, m, type);
    const done = new Set(before.map((r) => r.id));
    const wanted = new Map(
      m.rows
        .filter((r) => r.type === type && r.action !== "insert")
        .map((r) => [r.id, r]),
    );
    const stored = new Map(m.stored.map((s) => [s.id, s]));
    const targets = ledger.filter((b) => wanted.has(b.id) && !done.has(b.id));
    await assertUnused(
      tx,
      targets
        .filter((b) => wanted.get(b.id)!.action === "difficulty")
        .map((b) => b.id),
    );
    for (const old of targets) {
      const now = rows.get(old.id)!;
      if (now.allowed !== old.allowed)
        stop(`먼저 다시 잠가야 한다: ${old.externalId}`);
      if (now.difficulty !== old.difficulty)
        await setDifficulty(tx, old.id, now.difficulty, old.difficulty, old);
      await setMetadata(
        tx,
        old.id,
        old.metadata ?? stop(`원장에 메타데이터가 없다: ${old.externalId}`),
      );
    }
    for (const r of await read(
      tx,
      targets.map((b) => b.id),
    ))
      if (!isBefore(r, stored.get(r.id)!))
        stop(`되돌린 값이 처음과 다르다: ${r.externalId}`);
    return targets.length;
  }, OPTIONS);
  await fillMissingActualFormats(
    host,
    m.rows
      .filter((r) => r.type === type && r.action === "difficulty")
      .map((r) => r.id),
  );
  return result;
}

/** 읽기만. 유형마다 남은 일을 센다. */
export async function inspectType(host: Tx, m: Manifest, type: string) {
  const { rows, before, missing } = await look(host, m, type, false);
  const wanted = m.rows.filter((r) => r.type === type);
  return {
    toRecover: before.length,
    toInsert: missing.length,
    toOpen: wanted.filter((r) => {
      const row = rows.get(r.id);
      return !row?.allowed || row.status !== "approved";
    }).length,
  };
}

export const typesOf = (m: Manifest) =>
  [...new Set(m.rows.map((r) => r.type))].sort();
