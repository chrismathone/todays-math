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
type Saved = Input & {
  id: string;
  format: string | null;
  version: string | null;
  digest: string | null;
};

/** 잠근 행의 최종 묶음 키로 판정한다. 등록과 묶음 검증은 기존 거래에서 호출할 수 있다. */
export async function refreshActualFormats(
  tx: Transaction,
  ids: readonly string[],
  mode: "verify" | "missing" = "verify",
) {
  const query = <T extends object>(sql: Prisma.Sql) => {
    if ("query" in tx) return tx.query<T>(sql.text, sql.values.map(String));
    if ("$queryRaw" in tx) return tx.$queryRaw<T[]>(sql);
    return tx.$queryRawUnsafe<T[]>(sql.text, ...sql.values);
  };
  const unique = [...new Set(ids)];
  for (let i = 0; i < unique.length; i += 200) {
    const batch = unique.slice(i, i + 200);
    const rows =
      await query<Saved>(Prisma.sql`SELECT p.id::text AS id, p.content, p.answer,
      p.question_type AS "questionType", p.problem_type AS "problemType",
      p.family_key AS "familyKey", p.question_group_key AS "questionGroupKey",
      p.actual_format AS format, p.actual_format_version AS version, p.actual_format_digest AS digest
      FROM public.problem p WHERE p.id IN (SELECT id FROM jsonb_populate_recordset(NULL::public.problem,${JSON.stringify(batch.map((id) => ({ id })))}::jsonb))
      ${mode === "missing" ? Prisma.sql`AND p.actual_format IS NULL` : Prisma.empty}
      ORDER BY p.id FOR UPDATE`);
    if (mode === "verify" && rows.length !== batch.length)
      throw new Error("FORMAT_ROW_MISSING");
    const facts = rows.flatMap((row) => {
      const fact = classifyFact(row);
      if (
        row.format === fact.actualFormat &&
        row.version === fact.actualFormatVersion &&
        row.digest === fact.actualFormatDigest
      )
        return [];
      return {
        id: row.id,
        actual_format: fact.actualFormat,
        actual_format_version: fact.actualFormatVersion,
        actual_format_digest: fact.actualFormatDigest,
      };
    });
    if (!facts.length) continue;
    const saved = await query<{
      id: string;
    }>(Prisma.sql`UPDATE public.problem p SET actual_format=f.actual_format,
        actual_format_version=f.actual_format_version, actual_format_digest=f.actual_format_digest
      FROM jsonb_populate_recordset(NULL::public.problem,${JSON.stringify(facts)}::jsonb) f
      WHERE p.id=f.id RETURNING p.id::text AS id`);
    if (saved.length !== facts.length) throw new Error("FORMAT_WRITE_MISMATCH");
  }
}

type Host =
  | {
      $transaction<T>(
        work: (tx: Pick<Prisma.TransactionClient, "$queryRaw">) => Promise<T>,
        options: { timeout: number; maxWait: number },
      ): Promise<T>;
    }
  | {
      transaction<T>(
        work: (tx: Extract<Transaction, { query: unknown }>) => Promise<T>,
        options: { timeout: number; maxWait: number },
      ): Promise<T>;
    };

/** 본 쓰기와 원장이 끝난 뒤 빈 행만 채운다. 실패한 묶음은 빈 칸 명령이 다시 맡는다. */
export async function fillMissingActualFormats(
  db: Host,
  ids: readonly string[],
) {
  const unique = [...new Set(ids)];
  for (let start = 0; start < unique.length; start += 200) {
    const batch = unique.slice(start, start + 200);
    const fill = (tx: Transaction) =>
      refreshActualFormats(tx, batch, "missing");
    const limits = { timeout: 20_000, maxWait: 5_000 };
    try {
      if ("transaction" in db) await db.transaction(fill, limits);
      else await db.$transaction(fill, limits);
    } catch {
      console.warn(
        `문항 저장 완료 · 형식 재확인 대상 ${batch.length}행 · scripts/db/backfill-problem-actual-format.ts --missing-only`,
      );
    }
  }
}
