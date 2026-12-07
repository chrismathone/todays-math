/**
 * 개념 백지 «처음 공개할 때의 맥락» 표가 서기 전에 공개된 답안을 legacy-unknown 으로 한 번 채운다(원장님 2026-12-07).
 *
 *   npx tsx scripts/qa/cb-scan-ship/backfill-submission-context.ts            # 드라이런 — 다 해 보고 ROLLBACK
 *   ALLOW_SHARED_IMPORT=1 npx tsx scripts/qa/cb-scan-ship/backfill-submission-context.ts --apply
 *
 * 그때 반은 모른다 — 지금 반으로 채우지 않는다(Codex 협의 (마) «수강 날짜는 그때 그 반에서 채점했다는 증거가 아니다»).
 * 연결 방식만 제출 행에서 읽는다. 다시 돌려도 된다(이미 있는 답안은 건너뛴다) — 맥락을 쓰는 코드가 나간 뒤에 돌린다.
 */
import { PrismaClient } from "@prisma/client";

const APPLY = process.argv.includes("--apply");
if (APPLY && process.env.ALLOW_SHARED_IMPORT !== "1") {
  console.error(
    "공유 DB 쓰기가 막혀 있다. ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 필요하다.",
  );
  process.exit(1);
}
const prisma = new PrismaClient();
class DryRun extends Error {}

async function main() {
  await prisma
    .$transaction(
      async (tx) => {
        const [{ published, missing }] = (await tx.$queryRawUnsafe(
          `SELECT count(*)::int AS published,
                  count(*) FILTER (WHERE c.submission_id IS NULL)::int AS missing
             FROM concept_blank_scan_submission s
             LEFT JOIN concept_blank_scan_submission_context c ON c.submission_id=s.id
            WHERE s.state IN ('graded','teacher-corrected')`,
        )) as Array<{ published: number; missing: number }>;
        console.log(`공개된 답안 ${published} · 맥락 없는 답안 ${missing}`);
        const inserted = await tx.$executeRawUnsafe(
          `INSERT INTO concept_blank_scan_submission_context
             (submission_id,student_id,student_link_method,context_basis,class_basis)
           SELECT s.id,s.student_id,
                  CASE WHEN s.name_match_method IN ('name-exact','teacher-picked','teacher-selected','student-account')
                         THEN s.name_match_method
                       WHEN s.captured_student_id IS NOT NULL THEN 'student-account'
                       ELSE 'teacher-selected' END,
                  'legacy-unknown','legacy-unknown'
             FROM concept_blank_scan_submission s
            WHERE s.state IN ('graded','teacher-corrected')
              AND NOT EXISTS (SELECT 1 FROM concept_blank_scan_submission_context c WHERE c.submission_id=s.id)
           ON CONFLICT (submission_id) DO NOTHING`,
        );
        const [{ left }] = (await tx.$queryRawUnsafe(
          `SELECT count(*)::int AS left FROM concept_blank_scan_submission s
            WHERE s.state IN ('graded','teacher-corrected')
              AND NOT EXISTS (SELECT 1 FROM concept_blank_scan_submission_context c WHERE c.submission_id=s.id)`,
        )) as Array<{ left: number }>;
        console.log(`legacy-unknown 으로 채움 ${inserted} · 남은 것 ${left}`);
        if (inserted !== missing || left !== 0)
          throw new Error("채운 수가 맥락 없는 답안 수와 다르다");
        if (!APPLY) throw new DryRun();
      },
      { timeout: 60_000, maxWait: 30_000 },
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
