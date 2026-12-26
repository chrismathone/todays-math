import { randomUUID } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";

import { ACTUAL_FORMAT_VERSION, actualFormatDigest } from "./actualFormat";
import { classifyFormat, type FormatInput } from "./provenance";
import { questionFormatWithoutContent } from "./questionFormat";

type Input = FormatInput & { questionGroupKey?: string | null };

export function classifyFact(row: Input, version = ACTUAL_FORMAT_VERSION) {
  const actualFormat = classifyFormat(row);
  const proof = questionFormatWithoutContent(row);
  if (proof !== null && proof !== actualFormat)
    throw new Error("FORMAT_EVIDENCE_MISMATCH");
  return {
    actualFormat,
    actualFormatVersion: version,
    actualFormatDigest: actualFormatDigest(row),
  };
}

/** INSERT 직전에만 부른다. problem_code_assign의 btrim과 solo 키를
 * 미리 확정해야 저장될 family_key까지 지문에 들어간다. */
export function withActualFormat<
  T extends Omit<Input, "familyKey"> & { familyKey?: string | null },
>(data: T) {
  const familyKey =
    data.familyKey?.replace(/^ +| +$/g, "") || `solo:${randomUUID()}`;
  const row: Omit<T, "familyKey"> & { familyKey: string } = {
    ...data,
    familyKey,
  };
  return { ...row, ...classifyFact(row) };
}

type Transaction =
  | Pick<Prisma.TransactionClient, "$queryRawUnsafe">
  | Pick<Prisma.TransactionClient, "$queryRaw">
  | { query<T extends object>(sql: string, params: string[]): Promise<T[]> };
type Saved = Input & { id: string };

/** 같은 거래 안에서 마지막 글·묶음 키 UPDATE가 끝난 뒤 부른다.
 * BEFORE 트리거가 묶음 키와 형식 칸을 함께 지울 수 있으므로 저장된 입력으로 다시 판정한다.
 * updated_at 등 업무 값은 건드리지 않는다. 누락되면 전체 거래를 되돌린다. */
export async function refreshActualFormats(
  tx: Transaction,
  ids: readonly string[],
) {
  const query = <T extends object>(sql: Prisma.Sql) => {
    if ("query" in tx) return tx.query<T>(sql.text, sql.values.map(String));
    if ("$queryRaw" in tx) return tx.$queryRaw<T[]>(sql);
    return tx.$queryRawUnsafe<T[]>(sql.text, ...sql.values);
  };
  const unique = [...new Set(ids)];
  for (let i = 0; i < unique.length; i += 500) {
    const batch = unique.slice(i, i + 500);
    const rows =
      await query<Saved>(Prisma.sql`SELECT p.id::text AS id, p.content, p.answer,
      p.question_type AS "questionType", p.problem_type AS "problemType",
      p.family_key AS "familyKey", p.question_group_key AS "questionGroupKey"
      FROM public.problem p WHERE p.id IN (SELECT id FROM jsonb_populate_recordset(NULL::public.problem,${JSON.stringify(batch.map((id) => ({ id })))}::jsonb))
      ORDER BY p.id FOR UPDATE`);
    if (rows.length !== batch.length) throw new Error("FORMAT_ROW_MISSING");
    const facts = rows.map((row) => {
      const fact = classifyFact(row);
      return {
        id: row.id,
        actual_format: fact.actualFormat,
        actual_format_version: fact.actualFormatVersion,
        actual_format_digest: fact.actualFormatDigest,
      };
    });
    const saved = await query<{
      id: string;
    }>(Prisma.sql`UPDATE public.problem p SET actual_format=f.actual_format,
        actual_format_version=f.actual_format_version, actual_format_digest=f.actual_format_digest
      FROM jsonb_populate_recordset(NULL::public.problem,${JSON.stringify(facts)}::jsonb) f
      WHERE p.id=f.id RETURNING p.id::text AS id`);
    if (saved.length !== batch.length) throw new Error("FORMAT_WRITE_MISMATCH");
  }
}

/** 별도 거래가 없는 단건 보정 도구의 적용·되돌림. */
export function updateProblemWithFormat(
  db: PrismaClient,
  args: Pick<Prisma.ProblemUpdateArgs, "where" | "data">,
) {
  return db.$transaction(async (tx) => {
    const row = await tx.problem.update({
      where: args.where,
      data: args.data,
      select: { id: true },
    });
    await refreshActualFormats(tx, [row.id]);
  });
}

export function updateProblemsWithFormat(
  db: Pick<PrismaClient, "$transaction">,
  args: Prisma.ProblemUpdateManyArgs,
) {
  return db.$transaction(async (tx) => {
    const rows = await tx.problem.updateManyAndReturn({
      ...args,
      select: { id: true },
    });
    await refreshActualFormats(
      tx,
      rows.map((row) => row.id),
    );
    return { count: rows.length };
  });
}
