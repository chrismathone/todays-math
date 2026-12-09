/**
 * 개념 백지 «처음 공개할 때의 학생 · 반 · 지점» 표(`20261207120000_concept_blank_scan_submission_context`).
 * 원장님 2026-12-07 «채점 기록이 학생에게 남을 수 있게 · 가능한 모든 팩터들로».
 *
 *   npx tsx scripts/qa/cb-scan-ship/apply-submission-context-migration.ts            # 드라이런 — 다 해 보고 ROLLBACK
 *   ALLOW_SHARED_IMPORT=1 npx tsx scripts/qa/cb-scan-ship/apply-submission-context-migration.ts --apply
 *
 * 새 표 하나를 만들 뿐 지금 있는 표 · 행은 만지지 않는다. 🔴 DB 먼저 · 코드 나중(이 표를 읽는 코드가 나가기 전에 적용한다).
 * 본뜬 것: `scripts/qa/apply-fading-quota-migration.ts` — 이 마이그레이션 하나만 적용하고 `_prisma_migrations` 에 같은 방식으로 기록한다.
 * 확인: ⑴ 앞 — 표가 없고 이력도 없다 ⑵ 뒤 — 표 · RLS 켜짐 · 브라우저 역할 권한 없음 · 행 0
 *   ⑶ 고치기 막힘(같은 거래의 저장점 안에서 행을 넣고 고쳐 본다 — 트리거의 글로 거절) · 차이 0.3mm 넘는 행은 CHECK 로 거절.
 * 되돌리기: 표를 지운다(`DROP TABLE` + 이력 행 삭제) — 읽는 코드가 이미 나갔다면 그 판을 먼저 되돌린다.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { PrismaClient } from "@prisma/client";

const MIGRATION_NAME = "20261207120000_concept_blank_scan_submission_context";
const MIGRATION_PATH = `prisma/migrations/${MIGRATION_NAME}/migration.sql`;
const TABLE = "concept_blank_scan_submission_context";

const APPLY = process.argv.includes("--apply");
if (APPLY && process.env.ALLOW_SHARED_IMPORT !== "1") {
  console.error(
    "공유 DB 쓰기가 막혀 있다. ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 필요하다.",
  );
  process.exit(1);
}

const prisma = new PrismaClient();
type Tx = Pick<PrismaClient, "$queryRawUnsafe" | "$executeRawUnsafe">;
class DryRun extends Error {}

const checksumOf = (text: string) =>
  createHash("sha256").update(text.replaceAll("\r", "")).digest("hex");

/** `-- statement` 줄로 가른다 — DO 블록 안의 «;» 를 자르지 않으려고. 주석 줄은 뺀다. */
function splitStatements(sql: string): string[] {
  return sql
    .split(/^-- statement$/m)
    .map((part) =>
      part
        .split("\n")
        .filter((line) => !line.trimStart().startsWith("--"))
        .join("\n")
        .trim()
        .replace(/;$/, ""),
    )
    .filter(Boolean);
}

async function present(tx: Tx) {
  const rows = (await tx.$queryRawUnsafe(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_name = $1`,
    TABLE,
  )) as Array<{ table_name: string }>;
  return rows.length === 1;
}

/** 거절의 글을 본다 — «막혔다»가 아니라 «그 규칙으로 막혔다». */
async function refusedWith(tx: Tx, sql: string, args: unknown[], text: string) {
  await tx.$executeRawUnsafe(`SAVEPOINT probe`);
  const refused = await tx.$executeRawUnsafe(sql, ...args).then(
    () => false,
    (error: unknown) =>
      String(error instanceof Error ? error.message : error).includes(text),
  );
  await tx.$executeRawUnsafe(`ROLLBACK TO SAVEPOINT probe`);
  return refused;
}

async function main() {
  const raw = readFileSync(MIGRATION_PATH, "utf8");
  const statements = splitStatements(raw);
  console.log(
    `${MIGRATION_PATH}\n  문장 ${statements.length}개 · 체크섬 ${checksumOf(raw)}`,
  );
  if (statements.length !== 7)
    throw new Error(`문장이 일곱이 아니다: ${statements.length}`);
  const history = (await prisma.$queryRawUnsafe(
    `SELECT checksum, finished_at, rolled_back_at FROM "_prisma_migrations" WHERE migration_name = $1`,
    MIGRATION_NAME,
  )) as Array<{
    checksum: string;
    finished_at: Date | null;
    rolled_back_at: Date | null;
  }>;
  if (history.length) {
    const ok =
      history.length === 1 &&
      history[0]!.finished_at !== null &&
      history[0]!.rolled_back_at === null &&
      history[0]!.checksum === checksumOf(raw) &&
      (await present(prisma));
    if (ok) return console.log("이미 적용돼 있다. 아무것도 하지 않는다.");
    throw new Error(
      "이 마이그레이션의 이력이 있는데 적용된 꼴과 다르다. 손대지 않고 멈춘다.",
    );
  }
  if (await present(prisma))
    throw new Error("표가 이미 있다 — 손대지 않고 멈춘다.");
  console.log("  ⑴ 앞 — 표 없음 · 이력 없음");
  await prisma
    .$transaction(
      async (tx) => {
        await tx.$executeRawUnsafe(`SET LOCAL lock_timeout = '10s'`);
        for (const stmt of statements) await tx.$executeRawUnsafe(stmt);
        await tx.$executeRawUnsafe(
          `INSERT INTO "_prisma_migrations"
             (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
           VALUES (gen_random_uuid()::text, $1, now(), $2, NULL, NULL, now(), 1)`,
          checksumOf(raw),
          MIGRATION_NAME,
        );
        if (!(await present(tx))) throw new Error("적용 뒤 표가 없다");
        const [{ n }] = (await tx.$queryRawUnsafe(
          `SELECT count(*)::int AS n FROM ${TABLE}`,
        )) as Array<{ n: number }>;
        const [{ rls }] = (await tx.$queryRawUnsafe(
          `SELECT relrowsecurity AS rls FROM pg_class WHERE relname = $1`,
          TABLE,
        )) as Array<{ rls: boolean }>;
        const grants = (await tx.$queryRawUnsafe(
          `SELECT grantee FROM information_schema.role_table_grants
            WHERE table_name = $1 AND grantee IN ('anon', 'authenticated', 'PUBLIC')`,
          TABLE,
        )) as Array<{ grantee: string }>;
        console.log(
          `  ⑵ 뒤 — 표 있음 · 행 ${n} · RLS ${rls ? "켜짐" : "🔴 꺼짐"} · 브라우저 역할 권한 ${grants.length}개`,
        );
        if (n !== 0 || !rls || grants.length)
          throw new Error("적용 뒤 꼴이 기대와 다르다");
        // ⑶ 제약이 실제로 막는가 — 있는 답안 하나로 저장점 안에서만 넣어 본다.
        const [sub] = (await tx.$queryRawUnsafe(
          `SELECT id::text, student_id::text FROM concept_blank_scan_submission ORDER BY created_at LIMIT 1`,
        )) as Array<{ id: string; student_id: string }>;
        if (sub) {
          const noClass = await refusedWith(
            tx,
            `INSERT INTO ${TABLE} (submission_id,student_id,student_link_method,context_basis,class_basis) VALUES ($1::uuid,$2::uuid,'teacher-selected','recorded','single')`,
            [sub.id, sub.student_id],
            "check constraint",
          );
          await tx.$executeRawUnsafe(`SAVEPOINT probe_row`);
          await tx.$executeRawUnsafe(
            `INSERT INTO ${TABLE} (submission_id,student_id,student_link_method,context_basis,class_basis) VALUES ($1::uuid,$2::uuid,'teacher-selected','legacy-unknown','legacy-unknown')`,
            sub.id,
            sub.student_id,
          );
          const frozen = await refusedWith(
            tx,
            `UPDATE ${TABLE} SET class_basis='none',context_basis='recorded' WHERE submission_id=$1::uuid`,
            [sub.id],
            "issued scan evidence is immutable",
          );
          await tx.$executeRawUnsafe(`ROLLBACK TO SAVEPOINT probe_row`);
          console.log(
            `  ⑶ 반 없는 single 은 ${noClass ? "CHECK 로 거절" : "🔴 들어감"} · 고치기는 ${frozen ? "트리거로 거절" : "🔴 됨"}`,
          );
          if (!noClass || !frozen) throw new Error("제약이 막지 않는다");
        }
        if (!APPLY) throw new DryRun();
      },
      { timeout: 120_000, maxWait: 30_000 },
    )
    .catch((error: unknown) => {
      if (error instanceof DryRun)
        return console.log("드라이런 — ROLLBACK 했다. 공유 DB 는 그대로다.");
      throw error;
    });
  if (APPLY) console.log("적용했다.");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
