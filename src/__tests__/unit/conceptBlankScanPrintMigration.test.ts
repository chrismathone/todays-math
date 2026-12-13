// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import {
  runPrintAssignmentMigration,
  type MigrationTransaction,
} from "../../../scripts/qa/cb-per-student/apply-print-assignment-migration";

const name = "20261213120000_concept_blank_print_assignment";

it("격리 DB에서 학생별 인쇄 드라이런을 되돌리고 한 번만 적용한 뒤 재실행을 멈춘다", async () => {
  if (process.env.DATABASE_URL !== undefined)
    throw new Error("DATABASE_URL이 설정돼 있어 격리 시험을 중단합니다.");

  const { openScanTestDb } = await import("../helpers/conceptBlankScanDb");
  const { seedWorld } = await import("../helpers/textbookPglite");
  const { pg, db } = await openScanTestDb({ before: name });
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  try {
    // 이전 실제 마이그레이션 위에 이력 표와 네 표의 구판 예시를 한 행씩 둔다.
    await pg.exec(`CREATE TABLE "_prisma_migrations" (
      id varchar(36) PRIMARY KEY, checksum varchar(64) NOT NULL,
      finished_at timestamptz, migration_name varchar(255) NOT NULL, logs text,
      rolled_back_at timestamptz, started_at timestamptz NOT NULL DEFAULT now(),
      applied_steps_count integer NOT NULL DEFAULT 0
    )`);
    const { userA, studentA } = await seedWorld(pg);
    await db.query(
      `INSERT INTO concept_blank_printed_sheet
      (id,user_id,created_by,request_id,snapshot,layout,render_artifact,artifact_sha256)
      VALUES(gen_random_uuid(),$1::uuid,$1::uuid,gen_random_uuid(),
        '{"version":1,"pages":[],"pageCount":1,"bankFingerprint":"예시"}',
        '{"version":1,"pages":[]}', '{"version":1}',repeat('a',64))`,
      [userA],
    );
    await db.query(
      `INSERT INTO concept_blank_scan_submission
      (id,printed_sheet_id,student_id,captured_teacher_id,request_id,name_match_method)
      SELECT gen_random_uuid(),id,$1::uuid,created_by,gen_random_uuid(),'teacher-picked'
      FROM concept_blank_printed_sheet`,
      [studentA],
    );
    await pg.exec(`
      INSERT INTO concept_blank_scan_name_capture
        (id,printed_sheet_id,teacher_id,request_id,photo,submission_id)
        SELECT gen_random_uuid(),printed_sheet_id,captured_teacher_id,gen_random_uuid(),'{}',id
        FROM concept_blank_scan_submission;
      INSERT INTO concept_blank_scan_submission_context
        (submission_id,student_id,student_link_method,context_basis,class_basis)
        SELECT id,student_id,'teacher-picked','legacy-unknown','legacy-unknown'
        FROM concept_blank_scan_submission;`);

    const state = () =>
      db.query(`SELECT
      (SELECT count(*)::int FROM pg_tables WHERE schemaname=current_schema()
        AND tablename IN ('concept_blank_print_batch','concept_blank_print_assignment',
          'concept_blank_scan_start_request','concept_blank_scan_photo_attempt')) AS tables,
      (SELECT count(*)::int FROM "_prisma_migrations") AS history,
      (SELECT count(*)::int FROM pg_constraint WHERE conname IN
        ('concept_blank_scan_submission_name_match_method_check',
         'concept_blank_scan_submission_context_student_link_method_check')) AS old_checks,
      (SELECT count(*)::int FROM information_schema.columns WHERE table_schema=current_schema()
        AND table_name LIKE 'concept_blank_%'
        AND column_name IN ('print_batch_id','print_version','assignment_id')) AS columns`);
    const before = [{ tables: 0, history: 0, old_checks: 2, columns: 0 }];
    expect(await state()).toEqual(before);
    const transaction: MigrationTransaction = (work) =>
      db.transaction((tx) =>
        work({
          query: tx.query,
          execute: tx.query,
        }),
      );
    const run = (...args: string[]) =>
      runPrintAssignmentMigration(transaction, args);

    vi.stubEnv("ALLOW_SHARED_IMPORT", undefined);
    await expect(run("--apply")).rejects.toThrow("ALLOW_SHARED_IMPORT");
    expect(await state()).toEqual(before);

    vi.stubEnv("ALLOW_SHARED_IMPORT", "1");
    expect(await run()).toBe("dry-run");
    expect(await state()).toEqual(before);
    const lines = log.mock.calls.flat().join("\n");
    for (const result of [
      "문장 33개",
      "cb_sheet_batch_pair",
      "cb_submission_link_method",
      "cb_print_sheet_match",
      "ROLLBACK",
    ])
      expect(lines).toContain(result);

    await pg.exec("CREATE TABLE concept_blank_scan_photo_attempt(id uuid)");
    await expect(run("--apply")).rejects.toThrow(/이미 있/);
    await pg.exec("DROP TABLE concept_blank_scan_photo_attempt");
    expect(await state()).toEqual(before);

    const original = "concept_blank_scan_submission_name_match_method_check";
    await pg.exec(
      `ALTER TABLE concept_blank_scan_submission RENAME CONSTRAINT ${original} TO probe_old`,
    );
    await expect(run("--apply")).rejects.toThrow(original);
    await pg.exec(
      `ALTER TABLE concept_blank_scan_submission RENAME CONSTRAINT probe_old TO ${original}`,
    );
    expect(await state()).toEqual(before);

    // 다른 제약이 먼저 거절하면 잘못된 사유로 판정해 DDL과 이력까지 되돌려야 한다.
    await pg.exec(`ALTER TABLE concept_blank_scan_submission
      ADD CONSTRAINT aa_probe_first CHECK (name_match_method <> 'unknown')`);
    await expect(run("--apply")).rejects.toThrow(/cb_submission_link_method/);
    expect(await state()).toEqual(before);
    await pg.exec(
      "ALTER TABLE concept_blank_scan_submission DROP CONSTRAINT aa_probe_first",
    );

    expect(await run("--apply")).toBe("applied");
    const after = [{ tables: 4, history: 1, old_checks: 0, columns: 5 }];
    expect(await state()).toEqual(after);
    const checksum = createHash("sha256")
      .update(
        readFileSync(
          `prisma/migrations/${name}/migration.sql`,
          "utf8",
        ).replaceAll("\r", ""),
      )
      .digest("hex");
    const history = () =>
      db.query(
        `SELECT id,checksum,migration_name,started_at,finished_at,rolled_back_at,logs,applied_steps_count FROM "_prisma_migrations"`,
      );
    const saved = await history();
    expect(saved).toEqual([
      {
        id: expect.any(String),
        checksum,
        migration_name: name,
        started_at: expect.any(Date),
        finished_at: expect.any(Date),
        rolled_back_at: null,
        logs: null,
        applied_steps_count: 1,
      },
    ]);
    expect(
      await db.query(`SELECT p.print_batch_id,p.print_version,s.assignment_id,
      s.print_batch_id AS submission_batch,n.assignment_id AS name_assignment,c.student_link_method
      FROM concept_blank_printed_sheet p JOIN concept_blank_scan_submission s ON s.printed_sheet_id=p.id
      JOIN concept_blank_scan_name_capture n ON n.submission_id=s.id
      JOIN concept_blank_scan_submission_context c ON c.submission_id=s.id`),
    ).toEqual([
      {
        print_batch_id: null,
        print_version: null,
        assignment_id: null,
        submission_batch: null,
        name_assignment: null,
        student_link_method: "teacher-picked",
      },
    ]);
    expect(await run("--apply")).toBe("already-applied");
    expect(await state()).toEqual(after);
    expect(await history()).toEqual(saved);
    // 일반 조회·쓰기 외의 권한이 다른 역할에서 상속돼도 멈춰야 한다.
    await pg.exec(`CREATE ROLE cb_probe NOLOGIN;
      GRANT MAINTAIN ON concept_blank_scan_photo_attempt TO cb_probe;
      GRANT cb_probe TO authenticated;`);
    await expect(run("--apply")).rejects.toThrow(/권한/);
    await pg.exec("REVOKE cb_probe FROM authenticated");
    await pg.exec(`UPDATE "_prisma_migrations" SET checksum=repeat('0',64)`);
    await expect(run("--apply")).rejects.toThrow(/이력/);
    expect(await state()).toEqual(after);
  } finally {
    vi.unstubAllEnvs();
    log.mockRestore();
    await pg.close();
  }
}, 60000);
