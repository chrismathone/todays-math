// @vitest-environment node
import { randomUUID } from "node:crypto";
import QRCode from "qrcode";
import { scanDestination } from "@/lib/concept-blank/scan/navigation";
import * as photos from "@/lib/concept-blank/scan/photo.server";
import { createScanHttpHandlers } from "@/lib/concept-blank/scan/httpHandlers";
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/concept-blank/scan/flatten.server", async (original) =>
  (await import("../helpers/scanMatchedPrepare")).matchedPrepare(
    await original(),
  ),
);
import { setTimeout as delay } from "node:timers/promises";
import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
  vi,
} from "vitest";
import {
  beginScanSubmission,
  cancelEmptyAssignedSubmission,
  loadScanSubmission,
} from "@/lib/concept-blank/scan/submission";
import { saveTestScanPhoto } from "../helpers/conceptBlankAssignment";
import { openScanPostgres } from "../helpers/conceptBlankPostgres";
import { renderDraft } from "../helpers/conceptBlankPrintDraft";
import { managedRoster } from "../helpers/conceptBlankManagedRoster";
import { printBank, printSelection } from "../helpers/conceptBlankPrintPaper";
import { buildPrintPlan, printPlanDigest } from "@/lib/concept-blank/printPlan";
import {
  issuePrintBatch,
  readPrintRoster,
} from "@/lib/concept-blank/scan/printBatch";
import type { ScanSql, ScanDatabase } from "@/lib/concept-blank/scan/database";
import type { ConceptBlankPrintInput } from "@/contracts/conceptBlankPrint.contract";

const actor = { kind: "teacher" as const, id: randomUUID() };
const manager = { kind: "teacher" as const, id: randomUUID() };
const w = {
  userA: actor.id,
  branchId: randomUUID(),
  classA: randomUUID(),
  studentA: randomUUID(),
  other: randomUUID(),
};

async function seed(db: ScanSql) {
  await db.query("INSERT INTO branch (id,name) VALUES($1::uuid,'가람')", [
    w.branchId,
  ]);
  await db.query(
    `INSERT INTO "user"(id,email,name,approval_status,branch_id,branch_role,updated_at) VALUES($1::uuid,'local@example.test','한여울','approved',$2::uuid,'teacher',now())`,
    [actor.id, w.branchId],
  );
  await db.query(
    `INSERT INTO "class"(id,user_id,branch_id,name,grade,difficulty_ratio,updated_at) VALUES ($1::uuid,$2::uuid,$3::uuid,'솔빛반','초5','{}'::jsonb,now())`,
    [w.classA, actor.id, w.branchId],
  );
  await db.query(
    "INSERT INTO student(id,class_id,name,updated_at) VALUES($1::uuid,$3::uuid,'강하린',now()),($2::uuid,$3::uuid,'나도윤',now())",
    [w.studentA, w.other, w.classA],
  );
  await db.query(
    `INSERT INTO "user"(id,email,name,approval_status,is_admin,branch_id,branch_role,updated_at)
  VALUES ($1::uuid,'manager@example.test','강서온','approved',true,$2::uuid,'manager',now())`,
    [manager.id, w.branchId],
  );
  await managedRoster(db, w);
}
async function input(db: ScanSql): Promise<ConceptBlankPrintInput> {
  const roster = await readPrintRoster(actor, w.classA, db);
  expect(roster.students).toHaveLength(2);
  const plan = buildPrintPlan(printSelection, printBank, {
    studentCount: 2,
    spareCount: 1,
    variants: false,
  });
  return {
    requestId: randomUUID(),
    classId: w.classA,
    selection: printSelection,
    all: true,
    spareCount: 1,
    printName: true,
    variants: false,
    studentIds: roster.students.map((s) => s.id),
    rosterDigest: roster.rosterDigest,
    previewDigest: await printPlanDigest(plan),
  };
}
const issue = (db: ScanDatabase, data: ConceptBlankPrintInput) =>
  issuePrintBatch(actor, data, {
    db,
    bank: () => printBank,
    render: renderDraft,
  });
/** 시간을 추측하지 않고 이 연결에 실제로 막힌 상대가 있는지 확인한다. */
async function blocked(tx: ScanSql, finished: () => boolean) {
  const deadline = Date.now() + 5000;
  do {
    const [row] = await tx.query<{ waiting: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM pg_stat_activity a WHERE pg_backend_pid()=ANY(pg_blocking_pids(a.pid))) AS waiting`,
    );
    if (row.waiting) return true;
    if (finished()) return false;
    await delay(10);
  } while (Date.now() < deadline);
  throw new Error("두 연결의 잠금 대기를 확인하지 못했습니다.");
}
function beforeWrite(
  db: ScanDatabase,
  statement: string,
  run: (tx: ScanSql) => Promise<void>,
): ScanDatabase {
  return {
    ...db,
    transaction: (callback) =>
      db.transaction((tx) =>
        callback({
          query: async <T extends object>(
            sql: string,
            params?: readonly unknown[],
          ) => {
            if (sql.includes(statement)) await run(tx);
            return tx.query<T>(sql, params);
          },
        }),
      ),
  };
}
const counts = (db: ScanSql) =>
  db.query(`SELECT (SELECT count(*)::int FROM concept_blank_print_batch) AS batches,
 (SELECT count(*)::int FROM concept_blank_printed_sheet) AS sheets,
 (SELECT count(*)::int FROM concept_blank_print_assignment) AS copies`);

describe.runIf(process.env.CB_PRINT_POSTGRES_TEST === "1")(
  "인쇄 확정 시점 · 격리 PostgreSQL 두 연결",
  () => {
    let local: Awaited<ReturnType<typeof openScanPostgres>>;
    beforeAll(async () => {
      vi.stubEnv("CONCEPT_BLANK_ASSIGNED_PRINT", "on");
      local = await openScanPostgres();
      await seed(local.first);
    }, 60000);
    afterAll(async () => {
      vi.unstubAllEnvs();
      await local?.close();
    });
    beforeEach(async () => {
      await local.first.query('UPDATE "class" SET closed_at=NULL');
      await local.first.query("UPDATE student SET source_status=NULL");
      await local.first.query("UPDATE student_enrollment SET on_hold=false");
      await local.first.query("UPDATE class_membership SET revoked_at=NULL");
    });
    it("A · 요청 잠금을 기다리는 동안 종강한 반은 409로 전체 취소한다", async () => {
      const { first, second } = local;
      const data = await input(first);
      const old = await counts(first);
      let job: Promise<unknown> | undefined;
      await second.transaction(async (tx) => {
        await tx.query(
          "SELECT 1 FROM pg_advisory_xact_lock(hashtextextended($1::text,0))",
          ["cb-print:" + actor.id + ":" + data.requestId],
        );
        let done = false;
        job = issue(first, data)
          .catch((e: unknown) => e)
          .finally(() => {
            done = true;
          });
        expect(await blocked(tx, () => done)).toBe(true);
        await tx.query(
          `UPDATE "class" SET closed_at=clock_timestamp() AT TIME ZONE 'UTC' WHERE id=$1::uuid`,
          [w.classA],
        );
      });
      expect(await job).toMatchObject({ status: 409 });
      expect(await counts(first)).toEqual(old);
    });
    it.each([
      ["퇴원", "UPDATE student SET source_status='withdrawn'"],
      ["휴원", "UPDATE student_enrollment SET on_hold=true"],
      ["담당 해제", "UPDATE class_membership SET revoked_at=clock_timestamp()"],
    ])(
      "B · 마지막 명단 조회 뒤의 %s 처리는 발행 확정까지 기다린다",
      async (_, statement) => {
        const { first, second } = local;
        const data = await input(first);
        let changing: Promise<unknown> | undefined,
          waited = false,
          done = false;
        const intercepted = beforeWrite(
          first,
          "INSERT INTO concept_blank_print_batch",
          async (tx) => {
            changing = second.query(statement).finally(() => {
              done = true;
            });
            waited = await blocked(tx, () => done);
          },
        );
        const receipt = await issue(intercepted, data);
        await changing;
        expect(waited).toBe(true);
        expect(
          await first.query(
            "SELECT count(*)::int AS n FROM concept_blank_print_assignment WHERE batch_id=$1::uuid",
            [receipt.id],
          ),
        ).toEqual([{ n: 3 }]);
      },
    );
    it("퇴원이 먼저 잠그면 발행은 기다린 뒤 409이고 단 한 행도 늘지 않는다", async () => {
      const { first, second } = local;
      const data = await input(first),
        old = await counts(first);
      let job: Promise<unknown> | undefined,
        done = false;
      const waited = await second.transaction(async (tx) => {
        await tx.query(
          "UPDATE student SET source_status='withdrawn' WHERE id=$1::uuid",
          [w.studentA],
        );
        job = issue(first, data)
          .catch((e: unknown) => e)
          .finally(() => {
            done = true;
          });
        return await blocked(tx, () => done);
      });
      expect(await job).toMatchObject({ status: 409 });
      expect(waited).toBe(true);
      expect(await counts(first)).toEqual(old);
    });
    async function copies() {
      const { first } = local;
      const result = await issue(first, await input(first));
      const [assigned, , spare] = await first.query<{
        id: string;
        sheet: string;
        student: string;
      }>(
        "SELECT id,printed_sheet_id AS sheet,student_id AS student FROM concept_blank_print_assignment WHERE batch_id=$1::uuid ORDER BY ordinal",
        [result.id],
      );
      return {
        assigned,
        spare,
        student: { kind: "student" as const, id: assigned.student },
      };
    }
    function request(copy: { id: string; sheet: string }) {
      return {
        printedSheetId: copy.sheet,
        assignmentId: copy.id,
        requestId: randomUUID(),
      };
    }
    async function capturing() {
      const data = await copies(),
        start = request(data.assigned);
      const { id } = await beginScanSubmission(actor, start, local.first);
      return { ...data, id, start };
    }
    const busyCapture = {
      status: 409,
      message: "다른 화면에서 이 학생의 답안을 찍고 있습니다.",
    };
    it.each([
      ["교사 배정 → 관리자 배정", "교사", "관리자", false, false],
      ["교사 배정 → 학생 배정", "교사", "학생", false, false],
      ["학생 배정 → 교사 배정", "학생", "교사", false, false],
      ["학생 여분 → 교사 배정", "학생", "교사", true, false],
      ["교사 배정 → 학생 여분", "교사", "학생", false, true],
    ] as const)(
      "처음 촬영자의 빈 제출 보호 · %s",
      async (_case, by, other, oldSpare, newSpare) => {
        const { first, second } = local,
          { assigned, spare, student } = await copies();
        const people = { 교사: actor, 관리자: manager, 학생: student };
        const copy = oldSpare ? spare : assigned,
          next = newSpare ? spare : assigned;
        const original = await beginScanSubmission(
          people[by],
          request(copy),
          first,
        );
        await expect(
          cancelEmptyAssignedSubmission(
            people[other],
            original.id,
            copy.id,
            second,
          ),
        ).rejects.toMatchObject({ status: 403 });
        const open = beginScanSubmission(people[other], request(next), second);
        if (copy.id === next.id) expect(await open).toEqual(original);
        else await expect(open).rejects.toMatchObject(busyCapture);
        const { row } = await loadScanSubmission(
          people[by],
          original.id,
          first,
        );
        expect(row.assignment_id).toBe(copy.id);
        expect(row.captured_teacher_id ?? row.captured_student_id).toBe(
          people[by].id,
        );
      },
    );
    it("같은 부의 원래 시작 번호도 열람 권한을 확인한 뒤 같은 제출로 잇는다", async () => {
      const { first, second } = local,
        { id, start, student } = await capturing();
      expect(await beginScanSubmission(student, start, second)).toEqual({ id });
      expect(await beginScanSubmission(manager, start, second)).toEqual({ id });
      expect(
        (await loadScanSubmission(actor, id, first)).row.captured_teacher_id,
      ).toBe(actor.id);
    });
    it("같은 여분은 본인과 열람 권한이 있는 교사 모두 이어서 열되 교사가 빈 여분을 새로 시작하지 않는다", async () => {
      const { first, second } = local,
        { spare, student } = await copies();
      await expect(
        beginScanSubmission(actor, request(spare), first),
      ).rejects.toMatchObject({ status: 403 });
      const original = await beginScanSubmission(
        student,
        request(spare),
        first,
      );
      expect(
        await beginScanSubmission(student, request(spare), second),
      ).toEqual(original);
      expect(
        await beginScanSubmission(manager, request(spare), second),
      ).toEqual(original);
      expect(
        (await loadScanSubmission(student, original.id, first)).row
          .captured_student_id,
      ).toBe(student.id);
    });
    it.each(["직접 취소", "15분 만료"] as const)(
      "뒤늦은 재시도는 학생의 여분을 바꾸지 않는다 · %s",
      async (mode) => {
        const { first, second } = local,
          { id, start, assigned, spare, student } = await capturing();
        expect(await beginScanSubmission(actor, start, first)).toEqual({ id });
        if (mode === "직접 취소") {
          await cancelEmptyAssignedSubmission(actor, id, assigned.id, first);
          await expect(
            beginScanSubmission(actor, start, second),
          ).rejects.toMatchObject({ status: 409 });
        } else {
          await expect(
            beginScanSubmission(student, request(spare), second),
          ).rejects.toMatchObject(busyCapture);
          await first.query(
            "UPDATE concept_blank_scan_submission SET updated_at=clock_timestamp()-interval '16 minutes' WHERE id=$1::uuid",
            [id],
          );
        }
        const other = await beginScanSubmission(
          student,
          request(spare),
          second,
        );
        expect(other.id).not.toBe(id);
        // 여분마저 회수 가능한 시각에 옛 요청이 들어와도 새 제출을 되살리면 안 된다.
        await second.query(
          "UPDATE concept_blank_scan_submission SET updated_at=clock_timestamp()-interval '16 minutes' WHERE id=$1::uuid",
          [other.id],
        );
        await expect(
          beginScanSubmission(actor, start, first),
        ).rejects.toMatchObject({ status: 409 });
        expect(
          (await loadScanSubmission(student, other.id, second)).row
            .assignment_id,
        ).toBe(spare.id);
        await expect(
          loadScanSubmission(actor, id, first),
        ).rejects.toMatchObject({ status: 404 });
      },
    );
    it("같은 부를 재개한 별도 요청 번호도 취소 뒤에는 재사용할 수 없다", async () => {
      const { first, second } = local,
        { id, assigned, student } = await capturing();
      const alias = request(assigned);
      expect(await beginScanSubmission(student, alias, second)).toEqual({ id });
      await cancelEmptyAssignedSubmission(actor, id, assigned.id, first);
      await expect(
        beginScanSubmission(student, alias, second),
      ).rejects.toMatchObject({ status: 409 });
    });
    it("취소 잠금을 기다린 같은 요청이 커밋 뒤 새 제출을 만들 수 없다", async () => {
      const { first, second } = local,
        { id, start, assigned } = await capturing();
      let replay: Promise<unknown> | undefined,
        done = false,
        waited = false;
      const db = beforeWrite(
        first,
        "DELETE FROM concept_blank_scan_submission",
        async (tx) => {
          replay = beginScanSubmission(actor, start, second)
            .catch((e: unknown) => e)
            .finally(() => {
              done = true;
            });
          waited = await blocked(tx, () => done);
        },
      );
      await cancelEmptyAssignedSubmission(actor, id, assigned.id, db);
      expect(waited).toBe(true);
      expect(await replay).toMatchObject({ status: 409 });
      expect(
        await first.query(
          "SELECT id FROM concept_blank_scan_submission WHERE assignment_id=$1::uuid",
          [assigned.id],
        ),
      ).toEqual([]);
    });
    it("요청 조회와 행 잠금 사이에 같은 시작을 확정해도 먼저 만든 제출을 그대로 쓴다", async () => {
      const { first, second } = local,
        { assigned, id } = await capturing();
      const input = {
        printedSheetId: assigned.sheet,
        assignmentId: assigned.id,
        requestId: randomUUID(),
      };
      let won: string | undefined;
      const firstTab = beforeWrite(
        first,
        "FROM concept_blank_scan_submission WHERE print_batch_id=",
        async () => {
          won = (await beginScanSubmission(actor, input, second)).id;
        },
      );
      const retry = await beginScanSubmission(actor, input, firstTab);
      expect(won).toBeDefined();
      expect(retry.id === won).toBe(true);
      expect(retry.id).toBe(id);
      expect(
        await first.query(
          "SELECT id FROM concept_blank_scan_submission WHERE assignment_id=$1::uuid",
          [assigned.id],
        ),
      ).toHaveLength(1);
    });
    it("첫 사진 도착 직후 검사와 전송은 잠금 없이 진행하며 다른 탭의 취소·여분 전환을 막는다", async () => {
      const { first, second } = local,
        { id, assigned, spare, student } = await capturing();
      const origin = "https://math.example.test";
      const imageDataUrl = await QRCode.toDataURL(
        origin + scanDestination({ a: assigned.id, page: 1, part: "student" }),
        { width: 700 },
      );
      const context = { params: Promise.resolve({ id }) };
      const call = (value: unknown) =>
        new Request(
          origin + "/api/concept-blank/scan/submissions/" + id + "/photos",
          {
            method: "POST",
            headers: { origin, "content-type": "application/json" },
            body: JSON.stringify(value),
          },
        );
      const phases: string[] = [];
      const status: number[] = [];
      const probe = async () => {
        // 다른 연결에서 제출을 잠글 수 있어야 한다. 시각을 뒤로 밀어도 진행 표지가 먼저다.
        await second.transaction(async (tx) => {
          await tx.query(
            "SELECT id FROM concept_blank_scan_submission WHERE id=$1::uuid FOR UPDATE NOWAIT",
            [id],
          );
          await tx.query(
            "UPDATE concept_blank_scan_submission SET updated_at=clock_timestamp()-interval '16 minutes' WHERE id=$1::uuid",
            [id],
          );
        });
        const [marker] = await second.query<{ state: string }>(
          "SELECT state FROM concept_blank_scan_photo_attempt WHERE submission_id=$1::uuid AND changed_at IS NOT NULL",
          [id],
        );
        phases.push(marker?.state ?? "없음");
        const canceled = await cancelEmptyAssignedSubmission(
          actor,
          id,
          assigned.id,
          second,
        ).then(
          () => 200,
          (e) => e.status,
        );
        const spareOpened = await beginScanSubmission(
          student,
          request(spare),
          second,
        ).then(
          () => 201,
          (e) => e.status,
        );
        const resumed = await beginScanSubmission(
          manager,
          request(assigned),
          second,
        );
        status.push(canceled, spareOpened, resumed.id === id ? 200 : 404);
      };
      const unused = () => {
        throw new Error("판독기·저장소 읽기는 사용하지 않습니다.");
      };
      const handlers = createScanHttpHandlers({
        actor: async () => actor,
        schedule: unused,
        runtime: () => ({
          db: first,
          origin,
          config: unused,
          model: unused,
          onError: unused,
          storage: () => ({
            bucket: "test",
            upload: probe,
            read: unused,
            signedUrl: unused,
            remove: unused,
          }),
        }),
      });
      const inspect = photos.inspectScanPhoto;
      const spy = vi
        .spyOn(photos, "inspectScanPhoto")
        .mockImplementationOnce(async (...args) => {
          await probe();
          return inspect(...args);
        });
      try {
        const result = await handlers.photo(
          call({ revision: 0, imageDataUrl }),
          context,
        );
        expect(phases).toEqual(["checking", "uploading"]);
        expect(status).toEqual([409, 409, 200, 409, 409, 200]);
        expect(result.status).toBe(201);
        const detail = await handlers.get(
          new Request(origin + "/api/concept-blank/scan/submissions/" + id),
          context,
        );
        expect(detail.status).toBe(200);
        expect((await detail.json()).data.photos).toHaveLength(1);
        expect(
          await second.query(
            "SELECT id FROM concept_blank_scan_photo_attempt WHERE submission_id=$1::uuid",
            [id],
          ),
        ).toHaveLength(0);
        await expect(
          cancelEmptyAssignedSubmission(actor, id, assigned.id, second),
        ).rejects.toMatchObject({ status: 409 });
      } finally {
        spy.mockRestore();
      }
    });
    it.each(["취소", "여분 시작"])(
      "촬영 중인 첫 사진은 %s 요청이 기다린 뒤에도 그대로 남는다",
      async (mode) => {
        const { first, second } = local,
          { assigned, spare, id } = await capturing();
        let task: Promise<unknown> | undefined,
          finished = false;
        const waited = await second.transaction(async (tx) => {
          await loadScanSubmission(actor, id, tx, true);
          await saveTestScanPhoto(tx, id, false);
          task = (
            mode === "취소"
              ? cancelEmptyAssignedSubmission(actor, id, assigned.id, first)
              : beginScanSubmission(
                  { kind: "student", id: assigned.student },
                  {
                    assignmentId: spare.id,
                    printedSheetId: spare.sheet,
                    requestId: randomUUID(),
                  },
                  first,
                )
          )
            .catch((e: unknown) => e)
            .finally(() => {
              finished = true;
            });
          return await blocked(tx, () => finished);
        });
        expect(waited).toBe(true);
        expect(await task).toMatchObject({ status: 409 });
        expect(
          await first.query(
            "SELECT id FROM concept_blank_scan_photo WHERE submission_id=$1::uuid",
            [id],
          ),
        ).toHaveLength(1);
      },
    );
    it("빈 제출 취소가 먼저 잠그면 뒤늦은 첫 사진은 거둔 제출에 붙지 않는다", async () => {
      const { first, second } = local,
        { assigned, id } = await capturing();
      let task: Promise<unknown> | undefined,
        finished = false,
        waited = false;
      const db = beforeWrite(
        first,
        "DELETE FROM concept_blank_scan_submission",
        async (tx) => {
          task = second
            .transaction(async (writer) => {
              await loadScanSubmission(actor, id, writer, true);
              await saveTestScanPhoto(writer, id);
            })
            .catch((e: unknown) => e)
            .finally(() => {
              finished = true;
            });
          waited = await blocked(tx, () => finished);
        },
      );
      await cancelEmptyAssignedSubmission(actor, id, assigned.id, db);
      expect(waited).toBe(true);
      expect(await task).toMatchObject({ status: 404 });
      expect(
        await first.query(
          "SELECT id FROM concept_blank_scan_photo WHERE submission_id=$1::uuid",
          [id],
        ),
      ).toHaveLength(0);
    });
    it("같은 요청을 두 연결로 보내도 묶음과 부가 한 번만 생긴다", async () => {
      const { first, second } = local,
        data = await input(first);
      const [a, b] = await Promise.all([
        issue(first, data),
        issue(second, data),
      ]);
      expect(a).toEqual(b);
      expect(
        await first.query(
          "SELECT count(*)::int AS n FROM concept_blank_print_assignment WHERE batch_id=$1::uuid",
          [a.id],
        ),
      ).toEqual([{ n: 3 }]);
    });
  },
);
