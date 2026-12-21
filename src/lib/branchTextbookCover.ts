import "server-only";
import {
  type BranchTextbookCover,
  type BranchTextbookCoverUpdate,
  normalizeAcademyLatin,
  normalizeAcademyName,
} from "@/contracts/textbookAcademy.contract";
import { auditData } from "@/lib/audit";
import { db } from "@/lib/db";
import { isPrismaErrorCode } from "@/lib/prismaErrors";
import { branchTextbookAcademy } from "@/lib/textbook/academy";
import { missingTextbookGlyphs } from "@/lib/textbook/binding/glyphs.server";

/**
 * 지점관리 → 교재 표지(2026-12-21 · Wire B · Hi-fi H3). 지점 원장만 읽고 쓴다(라우트가 가른다).
 *
 * 저장은 «화면이 받은 값»(`expected`)과 지금 값을 Serializable 트랜잭션 안에서 견준다 — 다르면 CONFLICT(409).
 * 감사 기록 `branch.textbook_cover_changed` 를 같은 트랜잭션에서 남긴다(`branchOwnerMenus.ts` 와 같은 방식).
 * 이 칸은 «다음에 만드는 교재»만 정한다 — 만든 초안 · 발행본은 판본 설정에 얼린 이름 그대로다.
 *
 * 🔴 새 칸(`textbook_academy_*`)은 손으로 쓴 SQL 로만 읽고 쓴다 — 칸을 아는 Prisma 클라이언트가 없어도 돈다.
 *    DB 먼저(`20261221120000_branch_textbook_academy`) · 코드 나중.
 */
type Row = {
  name: string;
  textbookAcademyName: string | null;
  textbookAcademyLatin: string | null;
};
type Client = Pick<typeof db, "$queryRaw" | "$transaction">;
type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

export type SaveBranchTextbookCoverResult =
  | { ok: true; changed: boolean; data: BranchTextbookCover }
  | { ok: false; code: "NOT_FOUND" | "CONFLICT" }
  | { ok: false; code: "GLYPH"; message: string };

async function readRow(
  client: Pick<Client, "$queryRaw">,
  branchId: string,
  lock = false,
): Promise<Row | null> {
  const rows = lock
    ? await client.$queryRaw<Row[]>`
        SELECT "name", "textbook_academy_name" AS "textbookAcademyName", "textbook_academy_latin" AS "textbookAcademyLatin"
          FROM "branch" WHERE "id" = ${branchId}::uuid FOR UPDATE`
    : await client.$queryRaw<Row[]>`
        SELECT "name", "textbook_academy_name" AS "textbookAcademyName", "textbook_academy_latin" AS "textbookAcademyLatin"
          FROM "branch" WHERE "id" = ${branchId}::uuid`;
  return rows[0] ?? null;
}

function view(row: Row): BranchTextbookCover {
  const academy = branchTextbookAcademy(row);
  return {
    branchName: row.name,
    name: academy.name,
    latin: academy.latin,
    saved: row.textbookAcademyName !== null,
  };
}

export async function readBranchTextbookCover(
  branchId: string,
  client: Pick<Client, "$queryRaw"> = db,
): Promise<BranchTextbookCover | null> {
  const row = await readRow(client, branchId);
  return row ? view(row) : null;
}

export async function saveBranchTextbookCover(
  branchId: string,
  input: BranchTextbookCoverUpdate,
  actor: { userId: string; name: string },
  client: Client = db,
): Promise<SaveBranchTextbookCoverResult> {
  const missing = await missingTextbookGlyphs([input.name, input.latin ?? ""]);
  if (missing.length)
    return {
      ok: false,
      code: "GLYPH",
      message: `교재 글꼴에 없는 글자가 있습니다: ${missing.join(" ")} — 다른 글자로 바꿔 주세요.`,
    };
  const expected = {
    name: normalizeAcademyName(input.expected.name),
    latin:
      input.expected.latin === null
        ? null
        : normalizeAcademyLatin(input.expected.latin),
  };
  try {
    return await client.$transaction(
      async (tx: Tx): Promise<SaveBranchTextbookCoverResult> => {
        const row = await readRow(tx, branchId, true);
        if (!row) return { ok: false, code: "NOT_FOUND" };
        const before = view(row);
        if (before.name !== expected.name || before.latin !== expected.latin)
          return { ok: false, code: "CONFLICT" };
        if (
          row.textbookAcademyName === input.name &&
          row.textbookAcademyLatin === input.latin
        )
          return { ok: true, changed: false, data: before };
        await tx.$executeRaw`
          UPDATE "branch"
             SET "textbook_academy_name" = ${input.name}::text,
                 "textbook_academy_latin" = ${input.latin}::text
           WHERE "id" = ${branchId}::uuid`;
        const after = view({
          ...row,
          textbookAcademyName: input.name,
          textbookAcademyLatin: input.latin,
        });
        await tx.accountAuditLog.create({
          data: auditData({
            userId: actor.userId,
            actorId: actor.userId,
            action: "branch.textbook_cover_changed",
            outcome: "success",
            details: {
              branchId,
              branchName: row.name,
              source: "today",
              actorName: actor.name,
              previousName: before.name,
              previousLatin: before.latin,
              previousSaved: before.saved,
              name: after.name,
              latin: after.latin,
            },
          }),
        });
        return { ok: true, changed: true, data: after };
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    if (isPrismaErrorCode(error, "P2034"))
      return { ok: false, code: "CONFLICT" };
    throw error;
  }
}
