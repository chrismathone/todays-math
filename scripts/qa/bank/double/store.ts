/**
 * 묶음 하나를 싣는다: 충돌 검사 → pending 으로 넣기 → 되읽어 전수 대조 → approved.
 * 기존 행은 어떤 경로로도 UPDATE · DELETE 하지 않는다. 승인 UPDATE 는 이 묶음이 넣은 id 에만, pending 일 때만 건다.
 * 같은 묶음을 몇 번 돌려도 결과가 같다 — id 가 문항에서 정해지고, 이미 같은 행이 있으면 넣지 않는다.
 */
import { classifyFact } from "../../../../src/lib/problem/writeActualFormat";
import { Prisma } from "@prisma/client";
import { storeProblemMetadata } from "../../../../src/lib/problem/metadata/store";
import { ACTUAL_FORMAT_VERSION } from "../../../../src/lib/problem/actualFormat";
import { TEXTBOOK_BANK_ROW_SQL } from "../../../../src/lib/textbook/server/bankSource";
import type { BatchRow } from "./prepare";
import { payloadSha256, sha } from "./keys";

type Tx = Pick<Prisma.TransactionClient, "$queryRaw" | "$executeRaw">;
export type Host = Tx & {
  $transaction<T>(
    work: (tx: Tx) => Promise<T>,
    options?: { timeout?: number; maxWait?: number },
  ): Promise<T>;
};
export class BatchConflict extends Error {}

/** 파일의 바이트와 행마다의 지문을 다시 센다. 하나라도 다르면 이 묶음은 싣지 않는다. */
export function parseBatch(text: string, expectedSha256: string): BatchRow[] {
  if (sha(text) !== expectedSha256)
    throw new BatchConflict("묶음 파일이 목록의 지문과 다르다");
  const rows = text
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as BatchRow);
  for (const row of rows)
    if (payloadSha256(row) !== row.payloadSha256)
      throw new BatchConflict(`행의 지문이 다르다: ${row.externalId}`);
  return rows;
}

type Seen = {
  id: string;
  externalId: string | null;
  same: boolean;
  status: string;
};
const incoming = (rows: readonly BatchRow[]) => Prisma.sql`
  jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS c(
    id uuid, "externalId" text, "unitId" uuid, "familyKey" text, difficulty text,
    "problemType" text, "questionType" text, content text, answer text, solution text,
    "figureSvg" text, "actualFormat" text, "actualFormatDigest" text)`;

const SAME = Prisma.sql`(
  p.id = c.id AND p.external_id = c."externalId" AND p.unit_id = c."unitId"
  AND p.family_key = c."familyKey" AND p.difficulty::text = c.difficulty
  AND p.problem_type = c."problemType" AND p.question_type = c."questionType"
  AND p.content = c.content AND p.answer = c.answer AND p.solution = c.solution
  AND p.figure_svg IS NOT DISTINCT FROM c."figureSvg"
  AND p.figure_source IS NOT DISTINCT FROM CASE WHEN c."figureSvg" IS NOT NULL THEN 'engine' END
  AND p.actual_format = c."actualFormat" AND p.actual_format_digest = c."actualFormatDigest"
  AND p.actual_format_version = ${ACTUAL_FORMAT_VERSION}
  AND p.source = 'manual' AND p.solution_source = 'original' AND p.pool = 'shared'
  AND p.direct_use_allowed AND p.user_id IS NULL AND p.origin_problem_id IS NULL
  AND p.source_material_id IS NULL AND p.source_file IS NULL AND p.exam_id IS NULL
  AND p.question_group_key IS NULL AND cardinality(p.figure_urls) = 0)`;

/** 이 묶음의 행이거나, 같은 단원에 본문 · 정답 · 그림이 같은 다른 행. 뒤엣것이 있으면 묶음 전체를 멈춘다. */
async function look(tx: Tx, rows: readonly BatchRow[]) {
  return tx.$queryRaw<Seen[]>(Prisma.sql`
    WITH c AS MATERIALIZED (SELECT * FROM ${incoming(rows)})
    SELECT p.id::text AS id, p.external_id AS "externalId", ${SAME} AS same,
      p.review_status::text AS status
    FROM c JOIN public.problem p ON p.id = c.id
    UNION
    SELECT p.id::text, p.external_id, ${SAME}, p.review_status::text
    FROM c JOIN public.problem p ON p.external_id = c."externalId"
    UNION
    SELECT p.id::text, p.external_id, ${SAME}, p.review_status::text
    FROM c JOIN public.problem p ON p.unit_id = c."unitId" AND p.content = c.content
      AND p.answer = c.answer AND p.figure_svg IS NOT DISTINCT FROM c."figureSvg"`);
}
function assertOnlyOurs(rows: readonly BatchRow[], seen: readonly Seen[]) {
  const ours = new Set(rows.map((r) => r.id));
  const bad = seen.filter(
    (s) =>
      !ours.has(s.id) ||
      !s.same ||
      (s.status !== "pending" && s.status !== "approved"),
  );
  if (bad.length)
    throw new BatchConflict(
      `기존 문항과 겹치거나 달라진 행 ${bad.length}건: ${bad
        .slice(0, 3)
        .map((s) => s.externalId ?? s.id)
        .join(" / ")}`,
    );
}

/** 읽기만 — 넣을 수 있는지와 이미 들어간 수. */
export async function inspectBatch(host: Tx, rows: readonly BatchRow[]) {
  const units = await host.$queryRaw<{ n: number }[]>(Prisma.sql`
    SELECT count(DISTINCT u.id)::int AS n FROM public.unit u
    JOIN ${incoming(rows)} ON c."unitId" = u.id WHERE u.problem_code_prefix IS NOT NULL`);
  if (units[0]!.n !== new Set(rows.map((r) => r.unitId)).size)
    throw new BatchConflict("없는 단원이 들어 있다");
  const seen = await look(host, rows);
  assertOnlyOurs(rows, seen);
  return {
    toInsert: rows.length - seen.length,
    pending: seen.filter((s) => s.status === "pending").length,
    approved: seen.filter((s) => s.status === "approved").length,
  };
}

/** 넣기(pending)까지 한 거래. 되읽은 것이 하나라도 다르면 전부 되돌아간다. */
export async function insertPending(host: Host, rows: readonly BatchRow[]) {
  return host.$transaction(
    async (tx) => {
      await tx.$executeRaw`SET LOCAL lock_timeout = '5s'`;
      const before = await look(tx, rows);
      assertOnlyOurs(rows, before);
      const have = new Set(before.map((s) => s.id));
      const fresh = rows
        .filter((r) => !have.has(r.id))
        .map((row) => {
          const fact = classifyFact(row);
          if (
            fact.actualFormat !== row.actualFormat ||
            fact.actualFormatDigest !== row.actualFormatDigest
          )
            throw new BatchConflict(`형식 지문이 다르다: ${row.externalId}`);
          return row;
        });
      if (fresh.length) {
        // exam-wiring: 기출아님 — 자체 엔진이 낸 자작 문항을 검수 대기로 넣는다.
        await tx.$executeRaw(Prisma.sql`
          INSERT INTO public.problem (
            id, unit_id, external_id, family_key, source, difficulty, problem_type,
            question_type, content, answer, solution, solution_source, figure_svg,
            figure_source, actual_format, actual_format_version, actual_format_digest,
            pool, review_status, direct_use_allowed, updated_at)
          SELECT c.id, c."unitId", c."externalId", c."familyKey", 'manual',
            c.difficulty::difficulty, c."problemType", c."questionType", c.content,
            c.answer, c.solution, 'original', c."figureSvg",
            CASE WHEN c."figureSvg" IS NOT NULL THEN 'engine' END, c."actualFormat",
            ${ACTUAL_FORMAT_VERSION}, c."actualFormatDigest", 'shared', 'pending', true,
            now() AT TIME ZONE 'UTC'
          FROM ${incoming(fresh)} ORDER BY c."unitId", c."familyKey", c."externalId"`);
        await storeProblemMetadata(
          tx,
          fresh.map((r) => ({ problemId: r.id, metadata: r.metadata })),
        );
      }
      const after = await look(tx, rows);
      assertOnlyOurs(rows, after);
      if (after.length !== rows.length)
        throw new BatchConflict(`되읽은 행 ${after.length}/${rows.length}`);
      return { inserted: fresh.length };
    },
    { timeout: 120_000, maxWait: 15_000 },
  );
}

/** 넣기와 따로 — 저장된 값, 문항 코드, 부가 정보, 새 교재가 보는 «엔진» 조건까지 맞는 묶음만 승인한다. */
export async function approveVerified(host: Host, rows: readonly BatchRow[]) {
  return host.$transaction(
    async (tx) => {
      await tx.$executeRaw`SET LOCAL lock_timeout = '5s'`;
      const seen = await look(tx, rows);
      assertOnlyOurs(rows, seen);
      const ids = rows.map((r) => r.id);
      const [check] = await tx.$queryRaw<
        { n: number; codes: number }[]
      >(Prisma.sql`
        SELECT count(*)::int AS n, count(DISTINCT p.problem_code)::int AS codes
        FROM public.problem p JOIN public.problem_metadata m ON m.problem_id = p.id
        WHERE p.id = ANY(${ids}::uuid[]) AND m.provenance = 'engine'
          AND m.content_domain IS NOT NULL AND m.type_key IS NOT NULL
          AND m.details -> 'generation' ->> 'engine' IS NOT NULL
          AND ${Prisma.raw(TEXTBOOK_BANK_ROW_SQL)}`);
      if (
        seen.length !== rows.length ||
        check?.n !== rows.length ||
        check.codes !== rows.length
      )
        throw new BatchConflict(
          `검증 ${check?.n ?? 0}/${rows.length} — 승인하지 않는다`,
        );
      const approved = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        UPDATE public.problem SET review_status = 'approved', updated_at = now() AT TIME ZONE 'UTC'
        WHERE id = ANY(${ids}::uuid[]) AND review_status = 'pending'
        RETURNING id::text AS id`);
      const already = seen.filter((s) => s.status === "approved").length;
      if (approved.length + already !== rows.length)
        throw new BatchConflict("승인한 수가 맞지 않는다");
      return { approved: approved.length, already };
    },
    { timeout: 120_000, maxWait: 15_000 },
  );
}

/** 사고가 났을 때: 이 묶음의 행만 검수 대기로 되돌려 출제에서 뺀다. 지우지 않는다. */
export async function withdrawBatch(host: Host, rows: readonly BatchRow[]) {
  const ids = rows.map((r) => r.id);
  const out = await host.$queryRaw<{ id: string }[]>(Prisma.sql`
    UPDATE public.problem SET review_status = 'pending', updated_at = now() AT TIME ZONE 'UTC'
    WHERE id = ANY(${ids}::uuid[]) AND review_status = 'approved' RETURNING id::text AS id`);
  return out.length;
}
