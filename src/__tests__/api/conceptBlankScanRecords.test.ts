// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import {
  scanRecordChoicesSchema,
  scanRecordsPageSchema,
  scanRecordsQuerySchema,
  scanRecordSummarySchema,
} from "@/contracts/conceptBlankScanRecords.contract";
import { kstRelationshipDay } from "@/lib/eywa/relationPolicy";
import {
  listScanRecords,
  scanRecordChoices,
  scanRecordSummary,
  latestScanTargetResults,
} from "@/lib/concept-blank/scan/records";
import {
  getScanSubmission,
  scanViewForClient,
} from "@/lib/concept-blank/scan/submission";
import {
  SCAN_REVIEW_BASIS_HEADER,
  scanSubmissionViewSchema,
} from "@/contracts/conceptBlankScanApi.contract";
import { scanReviewWhy } from "@/components/concept-blank/scan/view";
import {
  SCAN_NO_MODEL_ROW_REASON,
  scanModelRowMissingSql,
} from "@/lib/concept-blank/scan/reviewCause";
import { recordScanSubmissionContext } from "@/lib/concept-blank/scan/submissionContext";
import {
  readIssuedScanArtifact,
  scanSubmissionAccess,
} from "@/lib/concept-blank/scan/issuance";
import { nextScanSheet, scanWorld } from "../helpers/conceptBlankScanFixture";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import { GET as submissionsGet } from "@/app/api/concept-blank/scan/submissions/route";
import { GET as submissionGet } from "@/app/api/concept-blank/scan/submissions/[id]/route";
import { GET as photoGet } from "@/app/api/concept-blank/scan/submissions/[id]/photos/[photoId]/route";
import { GET as choicesGet } from "@/app/api/concept-blank/scan/records/choices/route";
import { GET as summaryGet } from "@/app/api/concept-blank/scan/submissions/[id]/summary/route";
import { settleErrorLogWrites } from "@/lib/errorLog/withErrorLog";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  runtime: vi.fn(),
  log: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/errorLog/record", () => ({ recordErrorLog: mocks.log }));
vi.mock("@/lib/concept-blank/scan/runtime.server", () => ({
  scanRuntime: mocks.runtime,
}));
vi.mock("@/lib/concept-blank/bank/runtime", async () => {
  const { FIXTURE_BANK } = await import("@/lib/concept-blank/fixture");
  return { getConceptBlankBankForSections: () => FIXTURE_BANK };
});

let local: Awaited<ReturnType<typeof openScanTestDb>>;
type World = Awaited<ReturnType<typeof scanWorld>>;
beforeAll(async () => {
  local = await openScanTestDb();
}, 60_000);
afterAll(async () => {
  await local?.pg.close();
});
afterEach(() => vi.unstubAllEnvs());

const day = { from: "2030-12-04", to: "2030-12-04" };
const midnight = "2030-12-03T15:00:00.000Z";
const teacher = (id: string) => ({ kind: "teacher" as const, id });
const studentQuery = (studentId: string, extra = {}) =>
  scanRecordsQuerySchema.parse({ by: "student", studentId, ...day, ...extra });
const sheetQuery = (printedSheetId: string, extra = {}) =>
  scanRecordsQuerySchema.parse({
    by: "sheet",
    printedSheetId,
    ...day,
    ...extra,
  });
const allQuery = (extra = {}) =>
  scanRecordsQuerySchema.parse({ by: "all", ...day, ...extra });
const empty = { items: [], nextCursor: null };
const pick = (
  kind: "class" | "student" | "sheet",
  classId?: string,
  q = "",
) => ({ kind, classId, q });

async function insertSubmission(
  world: World,
  {
    studentId = world.studentA,
    createdAt = midnight,
    id = randomUUID(),
  }: {
    studentId?: string;
    createdAt?: string;
    id?: string;
  } = {},
) {
  await local.db.query(
    `INSERT INTO concept_blank_scan_submission
      (id,printed_sheet_id,student_id,captured_teacher_id,request_id,created_at)
      VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::timestamptz)`,
    [id, world.issued.id, studentId, world.teacher.id, randomUUID(), createdAt],
  );
  return id;
}

async function addClass(
  world: World,
  name: string,
  owner = world.userA,
  branch: string | null = world.branchId,
) {
  const id = randomUUID();
  await local.db.query(
    `INSERT INTO "class"(id,user_id,name,grade,difficulty_ratio,branch_id,updated_at)
     VALUES ($1::uuid,$2::uuid,$3::text,'초5','{}'::jsonb,$4::uuid,now())`,
    [id, owner, name, branch],
  );
  return id;
}

async function publishSubmission(id: string) {
  await local.db.transaction(async (tx) => {
    await tx.query(
      `UPDATE concept_blank_scan_submission SET state='graded',graded_at=now() WHERE id=$1::uuid`,
      [id],
    );
    await recordScanSubmissionContext(tx, id);
  });
}

it("반 선택에서 비활성·종강을 제외하고 예정일이 남은 운영 반을 보여 준다", async () => {
  const world = await scanWorld(local);
  const closed = await addClass(world, "합성 종강", world.userA);
  const disabled = await addClass(world, "합성 비활성", world.userA);
  const scheduled = await addClass(world, "합성 예정", world.userA);
  await local.db.query(
    `UPDATE "class" SET active=id<>$2::uuid,
       closed_at=CASE WHEN id=$1::uuid THEN now()-interval '1 day' WHEN id=$3::uuid THEN now()+interval '1 day' END
     WHERE id IN ($1::uuid,$2::uuid,$3::uuid)`,
    [closed, disabled, scheduled],
  );
  const { items } = await scanRecordChoices(
    world.teacher,
    pick("class"),
    local.db,
  );
  expect(items.map((c) => c.id).sort()).toEqual(
    [world.classA, scheduled].sort(),
  );
  const id = await insertSubmission(world);
  await local.db.query('UPDATE "class" SET active=false WHERE id=$1::uuid', [
    world.classA,
  ]);
  const after = await scanRecordChoices(world.teacher, pick("class"), local.db);
  expect(after.items.map((c) => c.id)).toEqual([scheduled]);
  await expect(
    listScanRecords(world.teacher, sheetQuery(world.issued.id), local.db),
  ).resolves.toMatchObject({ items: [{ submissionId: id }] });
});

it("uses the current sheet and class fences for lists and all picker kinds", async () => {
  const own = await scanWorld(local),
    other = await scanWorld(local);
  const id = await insertSubmission(own);
  await insertSubmission(other);
  const secondClass = await addClass(own, "합성 강사 반", own.userB);
  const peer = teacher(own.userB);
  const issuedId = own.issued.id;
  const query = sheetQuery(issuedId);
  await expect(
    listScanRecords(own.teacher, query, local.db),
  ).resolves.toMatchObject({ items: [{ submissionId: id }] });
  await expect(listScanRecords(peer, query, local.db)).resolves.toEqual(empty);
  await expect(
    listScanRecords(own.teacher, sheetQuery(other.issued.id), local.db),
  ).resolves.toEqual(empty);
  await expect(
    listScanRecords(own.teacher, sheetQuery(randomUUID()), local.db),
  ).resolves.toEqual(empty);
  for (const role of ["owner", "manager"]) {
    await local.db.query(
      `UPDATE "user" SET is_admin=true,branch_role=$2::branch_role WHERE id=$1::uuid`,
      [peer.id, role],
    );
    await expect(listScanRecords(peer, query, local.db)).resolves.toMatchObject(
      { items: [{ submissionId: id }] },
    );
    await expect(
      listScanRecords(peer, sheetQuery(other.issued.id), local.db),
    ).resolves.toEqual(empty);
    await expect(
      scanSubmissionAccess(peer, own.issued.id, own.studentA, local.db),
    ).resolves.toMatchObject({ student: { classId: own.classA } });
  }
  await expect(
    listScanRecords(
      peer,
      sheetQuery(own.issued.id, { classId: secondClass }),
      local.db,
    ),
  ).resolves.toEqual(empty);
  await expect(
    listScanRecords(
      peer,
      sheetQuery(own.issued.id, { classId: other.classA }),
      local.db,
    ),
  ).resolves.toEqual(empty);
  expect(
    (
      await scanRecordChoices(peer, pick("class", undefined, "합성"), local.db)
    ).items.map((r) => r.id),
  ).toContain(secondClass);
  expect(
    (await scanRecordChoices(peer, pick("class", other.classA), local.db))
      .items,
  ).toEqual([]);
  expect(
    (
      await scanRecordChoices(
        peer,
        pick("student", own.classA, "중2A"),
        local.db,
      )
    ).items.map((r) => r.id),
  ).toEqual([own.studentA]);
  expect(
    (await scanRecordChoices(peer, pick("student", other.classA), local.db))
      .items,
  ).toEqual([]);
  const unused = await nextScanSheet(local, own);
  expect(
    (
      await scanRecordChoices(
        peer,
        pick("sheet", own.classA, "개념 백지"),
        local.db,
      )
    ).items.map((r) => r.id),
  ).toContain(unused.id);
  expect(
    (await scanRecordChoices(peer, pick("sheet", secondClass), local.db)).items,
  ).toEqual([]);
  expect(
    (await scanRecordChoices(peer, pick("sheet", other.classA), local.db))
      .items,
  ).toEqual([]);

  await local.db.query(
    `UPDATE "user" SET is_super_admin=true WHERE id=$1::uuid`,
    [peer.id],
  );
  await expect(
    listScanRecords(peer, sheetQuery(other.issued.id), local.db),
  ).resolves.toMatchObject({ items: [{ printedSheetId: other.issued.id }] });
  await local.db.query(
    `UPDATE "user" SET disabled_menus=ARRAY['conceptBlank'] WHERE id=$1::uuid`,
    [own.userA],
  );
  await expect(listScanRecords(peer, query, local.db)).resolves.toEqual(empty);
  expect(
    (await scanRecordChoices(peer, pick("student", own.classA), local.db))
      .items,
  ).toEqual([]);
  expect(
    (await scanRecordChoices(peer, pick("sheet", own.classA), local.db)).items,
  ).toEqual([]);
  await expect(
    scanSubmissionAccess(peer, issuedId, own.studentA, local.db),
  ).rejects.toMatchObject({ status: 403 });
  await local.db.query(
    `UPDATE "user" SET branch_id=$2::uuid,disabled_menus=ARRAY[]::text[] WHERE id=$1::uuid`,
    [own.userA, other.branchId],
  );
  await expect(listScanRecords(peer, query, local.db)).resolves.toEqual(empty);
  await local.db.query(
    `UPDATE "user" SET suspended_at=now() WHERE id=$1::uuid`,
    [peer.id],
  );
  await expect(
    scanRecordChoices(peer, pick("class"), local.db),
  ).rejects.toMatchObject({ status: 403 });
});

it("lists everything the viewer may see by default, and narrows by student and sheet together (원장님 2026-12-04)", async () => {
  vi.stubEnv("AUTH_SECRET", randomUUID());
  const own = await scanWorld(local),
    other = await scanWorld(local);
  const studentB = randomUUID();
  await local.db.query(
    `INSERT INTO "student"(id,class_id,name,updated_at) VALUES ($1::uuid,$2::uuid,'학생 둘',now())`,
    [studentB, own.classA],
  );
  const a = await insertSubmission(own);
  const firstSheet = own.issued.id;
  await nextScanSheet(local, own); // own.issued 가 새 지면으로 바뀐다
  const b = await insertSubmission(own, {
    studentId: studentB,
    createdAt: "2030-12-04T01:00:00.000Z",
  });
  const foreign = await insertSubmission(other);
  const ids = async (
    actor: { kind: "teacher"; id: string },
    query = allQuery(),
  ) =>
    (await listScanRecords(actor, query, local.db)).items.map(
      (row) => row.submissionId,
    );

  // 기본 — 고르지 않아도 범위 안 전체, 최신순. 다른 지점 · 다른 강사의 것은 없다.
  expect(await ids(own.teacher)).toEqual([b, a]);
  expect(await ids(teacher(own.userB))).toEqual([]);
  expect(await ids(other.teacher)).toEqual([foreign]);
  // 거르기는 겹쳐진다.
  expect(await ids(own.teacher, allQuery({ studentId: studentB }))).toEqual([
    b,
  ]);
  expect(
    await ids(own.teacher, allQuery({ printedSheetId: firstSheet })),
  ).toEqual([a]);
  expect(
    await ids(
      own.teacher,
      allQuery({ studentId: studentB, printedSheetId: firstSheet }),
    ),
  ).toEqual([]);
  // 다른 지점의 학생 · 지면을 넣어도 새지 않는다.
  expect(
    await ids(own.teacher, allQuery({ studentId: other.studentA })),
  ).toEqual([]);
  expect(
    await ids(own.teacher, allQuery({ printedSheetId: other.issued.id })),
  ).toEqual([]);
  expect(await ids(own.teacher, allQuery({ classId: other.classA }))).toEqual(
    [],
  );
  // 같은 지점 원장은 지점 전체를 본다 — 그래도 다른 지점은 아니다.
  await local.db.query(
    `UPDATE "user" SET is_admin=true,branch_role='owner'::branch_role WHERE id=$1::uuid`,
    [own.userB],
  );
  expect(await ids(teacher(own.userB))).toEqual([b, a]);
  // 커서는 거르기 묶음에 묶인다.
  const page = await listScanRecords(
    own.teacher,
    allQuery({ limit: 1 }),
    local.db,
  );
  expect(page.items.map((row) => row.submissionId)).toEqual([b]);
  const cursor = page.nextCursor!;
  expect(await ids(own.teacher, allQuery({ limit: 1, cursor }))).toEqual([a]);
  for (const changed of [
    allQuery({ limit: 1, cursor, studentId: studentB }),
    allQuery({ limit: 1, cursor, printedSheetId: firstSheet }),
    studentQuery(own.studentA, { limit: 1, cursor }),
  ])
    await expect(
      listScanRecords(own.teacher, changed, local.db),
    ).rejects.toMatchObject({ status: 400 });
});

it("enforces the same current enrollment row and exclusive transfer day", async () => {
  const world = await scanWorld(local);
  const peer = teacher(world.userB);
  const secondClass = await addClass(world, "합성 타 강사 반", peer.id);
  const firstOwnedClass = await addClass(
    world,
    "합성 첫 반",
    world.userA,
    null,
  );
  const secondOwnedClass = await addClass(
    world,
    "합성 두 번째 반",
    world.userA,
    null,
  );
  const binding = randomUUID();
  const today = kstRelationshipDay();
  await local.db.query(
    `INSERT INTO eywa_binding(id,tenant_id,target_branch_id,source_epoch,mode,enabled,healthy,security_revision,tenant_revocation_generation,lease_expires_at,updated_at)
     VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,'active',true,true,1,1,now() + interval '1 day',now())`,
    [binding, randomUUID(), world.branchId, randomUUID()],
  );
  await local.db.query(
    `UPDATE student SET eywa_binding_id=$1::uuid,class_id=$2::uuid WHERE id=$3::uuid`,
    [binding, secondClass, world.studentA],
  );
  const firstEnrollment = randomUUID(),
    secondEnrollment = randomUUID();
  for (const [id, classId] of [
    [firstEnrollment, firstOwnedClass],
    [secondEnrollment, secondOwnedClass],
    [randomUUID(), secondClass],
  ]) {
    await local.db.query(
      `INSERT INTO student_enrollment(id,binding_id,source_id,student_id,class_id,starts_on,ends_on)
       VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,DATE '2026-01-01',$6::date)`,
      [id, binding, randomUUID(), world.studentA, classId, today],
    );
  }
  const id = await insertSubmission(world);
  const query = sheetQuery(world.issued.id);
  expect(
    (await listScanRecords(world.teacher, query, local.db)).items.map(
      (row) => row.submissionId,
    ),
  ).toEqual([id]);
  expect(
    (
      await listScanRecords(
        world.teacher,
        sheetQuery(world.issued.id, { classId: secondOwnedClass }),
        local.db,
      )
    ).items[0]?.student.className,
  ).toBe("합성 두 번째 반");
  // 이 지면의 발행자가 보는 반과 요청자가 보는 반이 각각 있어도 공통 반이 필요하다.
  await local.db.query(
    `UPDATE "user" SET is_admin=true,branch_role='manager' WHERE id=$1::uuid`,
    [peer.id],
  );
  await expect(
    readIssuedScanArtifact(peer, world.issued.id, "student", local.db),
  ).resolves.toBeDefined();
  await expect(listScanRecords(peer, query, local.db)).resolves.toEqual(empty);
  await expect(
    scanSubmissionAccess(peer, world.issued.id, world.studentA, local.db),
  ).rejects.toMatchObject({ status: 403 });
  expect(
    (await scanRecordChoices(peer, pick("student", secondClass), local.db))
      .items,
  ).toEqual([]);
  await expect(
    listScanRecords(world.teacher, query, local.db),
  ).resolves.toMatchObject({
    items: [{ submissionId: id }],
  });

  await local.db.query(
    `UPDATE student_enrollment SET is_transferred=true WHERE id=$1::uuid`,
    [firstEnrollment],
  );
  await local.db.query(
    `UPDATE student_enrollment SET ended_at=now() WHERE id=$1::uuid`,
    [secondEnrollment],
  );
  await expect(
    listScanRecords(world.teacher, query, local.db),
  ).resolves.toEqual(empty);
  expect(
    (
      await scanRecordChoices(
        world.teacher,
        pick("student", firstOwnedClass),
        local.db,
      )
    ).items,
  ).toEqual([]);
  await expect(
    getScanSubmission(world.teacher, id, local.db),
  ).rejects.toMatchObject({ status: 403 });
  await local.db.query(
    `UPDATE student_enrollment SET is_transferred=false WHERE id=$1::uuid`,
    [firstEnrollment],
  );
  await local.db.query(
    `UPDATE student SET eywa_withdrawn_at=now() WHERE id=$1::uuid`,
    [world.studentA],
  );
  await expect(
    listScanRecords(world.teacher, query, local.db),
  ).resolves.toEqual(empty);
});

it("applies KST midnights and pages authorized rows by timestamp and ID while fresh rows arrive", async () => {
  vi.stubEnv("AUTH_SECRET", randomUUID());
  const world = await scanWorld(local);
  const query = studentQuery(world.studentA, { limit: 1 });
  await insertSubmission(world, { createdAt: "2030-12-03T14:59:59.999Z" });
  await nextScanSheet(local, world);
  const tiebreaker = (last: number) =>
    `10000000-0000-4000-8000-${String(last).padStart(12, "0")}`;
  const trailing = await insertSubmission(world, { id: tiebreaker(1) });
  await nextScanSheet(local, world);
  const first = await insertSubmission(world, { id: tiebreaker(3) });
  await nextScanSheet(local, world);
  await insertSubmission(world, { createdAt: "2030-12-04T15:00:00.000Z" });
  const hidden = await scanWorld(local);
  await insertSubmission(hidden, {
    studentId: world.studentA,
    id: tiebreaker(2),
  });
  const page = await listScanRecords(world.teacher, query, local.db);
  expect(page.items.map((r) => r.submissionId)).toEqual([first]);
  expect(page.nextCursor).toBeTruthy();
  await nextScanSheet(local, world);
  await insertSubmission(world, { createdAt: "2030-12-04T14:59:59.999Z" });
  const cursor = page.nextCursor!;
  const more = await listScanRecords(
    world.teacher,
    { ...query, cursor },
    local.db,
  );
  expect(more.items.map((r) => r.submissionId)).toEqual([trailing]);
  expect(more.nextCursor).toBeNull();
  const tampered = (cursor.startsWith("A") ? "B" : "A") + cursor.slice(1);
  for (const changed of [
    { ...query, cursor: tampered },
    { ...query, cursor, classId: world.classA },
    { ...query, cursor, from: "2030-12-01" },
    studentQuery(randomUUID(), { cursor }),
    sheetQuery(world.issued.id, { cursor }),
  ]) {
    await expect(
      listScanRecords(world.teacher, changed, local.db),
    ).rejects.toMatchObject({ status: 400 });
  }
  await expect(
    listScanRecords(teacher(world.userB), { ...query, cursor }, local.db),
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    listScanRecords(
      world.teacher,
      studentQuery(world.studentA, { from: "2031-01-01", to: "2031-01-02" }),
      local.db,
    ),
  ).resolves.toEqual(empty);
});

it("moves a published record into the new teacher's list as a summary without opening detail or a photo", async () => {
  vi.stubEnv("AUTH_SECRET", randomUUID());
  const world = await scanWorld(local);
  const elsewhere = await scanWorld(local);
  const peer = teacher(world.userB);
  const principal = teacher(elsewhere.userB);
  const newClass = await addClass(world, "합성 새 반", peer.id);
  await local.db.query(
    `UPDATE "user" SET branch_id=$2::uuid,is_admin=true,branch_role='owner' WHERE id=$1::uuid`,
    [principal.id, world.branchId],
  );
  await local.db.query(
    `UPDATE student SET branch_id=$2::uuid,name='합성 이동 학생' WHERE id=$1::uuid`,
    [world.studentA, world.branchId],
  );
  const sheetId = world.issued.id;
  const id = await insertSubmission(world);
  const photoId = randomUUID();
  await local.db.query(
    `INSERT INTO concept_blank_scan_photo(id,submission_id,page_number,version,is_current,
       bucket,object_key,content_sha256,mime_type,width,height,registration,expires_at)
     VALUES ($1::uuid,$2::uuid,1,1,true,'fixture-bucket','private-photo-key',repeat('0',64),
       'image/jpeg',210,297,'{"version":1,"status":"uncertain","reason":"합성 자료"}'::jsonb,now() + interval '1 day')`,
    [photoId, id],
  );
  await local.db.query(
    `INSERT INTO concept_blank_scan_grade(id,submission_id,target_id,sequence,label,reason,directly_entered,evidence,origin)
     VALUES ($1::uuid,$2::uuid,$3::text,1,'review','합성 판정 사유',false,'{"readIds":[],"correctionIds":[]}'::jsonb,'rule')`,
    [randomUUID(), id, world.snapshot.pages[0].targets[0].id],
  );
  await publishSubmission(id);
  const query = sheetQuery(sheetId);
  const [before] = (await listScanRecords(world.teacher, query, local.db))
    .items;
  expect(before).toMatchObject({
    access: "full",
    pages: { saved: 1, viewable: 1 },
    student: { classAtTime: { basis: "local", name: "중2A" } },
    verdicts: { review: 1 },
  });
  const legacySheet = await nextScanSheet(local, world);
  const legacy = await insertSubmission(world, {
    createdAt: "2030-12-04T01:00:00Z",
  });
  await local.db.query(
    `INSERT INTO concept_blank_scan_submission_context(submission_id,student_id,student_link_method,context_basis,class_basis)
     VALUES ($1::uuid,$2::uuid,'teacher-selected','legacy-unknown','legacy-unknown')`,
    [legacy, world.studentA],
  );
  await expect(
    listScanRecords(world.teacher, sheetQuery(legacySheet.id), local.db),
  ).resolves.toMatchObject({
    items: [{ submissionId: legacy, access: "full" }],
  });
  await local.db.query(
    `UPDATE student SET class_id=$2::uuid WHERE id=$1::uuid`,
    [world.studentA, newClass],
  );
  for (const actor of [peer, principal]) {
    const { items } = await listScanRecords(actor, query, local.db);
    expect(items).toEqual([
      {
        ...before,
        access: "summary",
        pages: { ...before.pages, saved: 0, viewable: 0 },
        student: {
          ...before.student,
          className: "합성 새 반",
          // 그때 반은 같은 지점의 반이라 요약에도 남는다 — 학생이 옮겨도 기록이 그때 반을 잃지 않는다
          classAtTime: { basis: "local", name: "중2A" },
        },
      },
    ]);
    await expect(
      listScanRecords(actor, sheetQuery(legacySheet.id), local.db),
    ).resolves.toEqual(empty);
    await expect(
      listScanRecords(actor, { ...query, classId: world.classA }, local.db),
    ).resolves.toEqual(empty);
    await expect(
      scanRecordChoices(
        actor,
        pick("student", newClass, "합성 이동"),
        local.db,
      ),
    ).resolves.toEqual({
      items: [
        { id: world.studentA, label: "합성 이동 학생", detail: "합성 새 반" },
      ],
    });
    await expect(
      scanRecordChoices(
        actor,
        pick("student", world.classA, "합성 이동"),
        local.db,
      ),
    ).resolves.toEqual({ items: [] });
  }
  await expect(
    listScanRecords(world.teacher, query, local.db),
  ).resolves.toEqual(empty);
  await expect(
    scanRecordChoices(
      world.teacher,
      pick("student", undefined, "합성 이동"),
      local.db,
    ),
  ).resolves.toEqual({ items: [] });

  const peerWorld = { ...world, teacher: peer };
  await nextScanSheet(local, peerWorld);
  const full = await insertSubmission(peerWorld, {
    createdAt: "2030-12-04T02:00:00Z",
  });
  const paginated = studentQuery(world.studentA, {
    limit: 1,
    classId: newClass,
  });
  const page = await listScanRecords(peer, paginated, local.db);
  expect(page).toMatchObject({
    items: [{ submissionId: full, access: "full" }],
  });
  expect(page.nextCursor).toBeTruthy();
  await expect(
    listScanRecords(peer, { ...paginated, cursor: page.nextCursor! }, local.db),
  ).resolves.toEqual({
    items: [(await listScanRecords(peer, query, local.db)).items[0]],
    nextCursor: null,
  });

  const signedUrl = vi.fn();
  mocks.runtime.mockReturnValue({
    db: local.db,
    storage: () => ({ bucket: "fixture-bucket", signedUrl }),
  });
  mocks.log.mockResolvedValue(true);
  const url = "https://test.example/api/concept-blank/scan/submissions";
  for (const actor of [peer, principal]) {
    mocks.auth.mockResolvedValue({
      user: {
        id: actor.id,
        role: "director",
        approvalStatus: "approved",
        menus: ["conceptBlank"],
      },
    });
    const list = await submissionsGet(
      new Request(
        `${url}?by=sheet&printedSheetId=${sheetId}&${new URLSearchParams(day)}`,
      ),
    );
    expect(list.status).toBe(200);
    expect(
      scanRecordsPageSchema.parse((await list.json()).data).items,
    ).toMatchObject([{ submissionId: id, access: "summary" }]);
    const detail = await submissionGet(new Request(`${url}/${id}`), {
      params: Promise.resolve({ id }),
    });
    const photo = await photoGet(
      new Request(`${url}/${id}/photos/${photoId}`),
      {
        params: Promise.resolve({ id, photoId }),
      },
    );
    expect(detail.status).toBe(403);
    expect(photo.status).toBe(403);
  }
  expect(signedUrl).not.toHaveBeenCalled();

  await local.db.query(
    `UPDATE "user" SET is_super_admin=true WHERE id=$1::uuid`,
    [elsewhere.userA],
  );
  await expect(
    listScanRecords(elsewhere.teacher, query, local.db),
  ).resolves.toEqual(empty);
  // Seed the post-transfer state in PGlite. Ordinary roster edits cannot move a branch.
  await local.db.transaction(async (tx) => {
    await tx.query(
      "ALTER TABLE student DISABLE TRIGGER eywa_student_branch_guard",
    );
    await tx.query(
      `UPDATE student SET branch_id=$2::uuid,class_id=$3::uuid WHERE id=$1::uuid`,
      [world.studentA, elsewhere.branchId, elsewhere.classA],
    );
    await tx.query(
      "ALTER TABLE student ENABLE TRIGGER eywa_student_branch_guard",
    );
  });
  for (const actor of [world.teacher, peer, principal, elsewhere.teacher]) {
    await expect(listScanRecords(actor, query, local.db)).resolves.toEqual(
      empty,
    );
    await expect(
      listScanRecords(actor, { ...paginated, cursor: undefined }, local.db),
    ).resolves.toEqual(empty);
    await expect(
      scanRecordChoices(
        actor,
        pick("student", undefined, "합성 이동"),
        local.db,
      ),
    ).resolves.toEqual({ items: [] });
  }
  await expect(
    listScanRecords(peer, { ...paginated, cursor: page.nextCursor! }, local.db),
  ).resolves.toEqual(empty);
});

it("shows withdrawal and end-of-math summaries only to the current branch manager", async () => {
  const world = await scanWorld(local);
  const manager = teacher(world.userB);
  const binding = randomUUID();
  await local.db.query(
    `INSERT INTO eywa_binding(id,tenant_id,target_branch_id,source_epoch,mode,enabled,healthy,lease_expires_at,updated_at)
     VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,'active',true,true,now() + interval '1 day',now())`,
    [binding, randomUUID(), world.branchId, randomUUID()],
  );
  await local.db.query(
    `UPDATE student SET branch_id=$2::uuid,eywa_binding_id=$3::uuid,name='합성 수강 학생' WHERE id=$1::uuid`,
    [world.studentA, world.branchId, binding],
  );
  await local.db.query(
    `INSERT INTO student_enrollment(id,binding_id,source_id,student_id,class_id,starts_on)
     VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::date)`,
    [
      randomUUID(),
      binding,
      randomUUID(),
      world.studentA,
      world.classA,
      kstRelationshipDay(),
    ],
  );
  const id = await insertSubmission(world);
  await publishSubmission(id);
  await local.db.query(
    `UPDATE "user" SET is_admin=true,branch_role='manager' WHERE id=$1::uuid`,
    [manager.id],
  );
  const query = sheetQuery(world.issued.id);
  for (const [sourceStatus, label, rosterStatus] of [
    ["withdrawn", "퇴원", "withdrawn"],
    ["active", "수학 수강 종료", "math-ended"],
  ]) {
    await local.db.query(
      `UPDATE student SET source_status=$2::text,eywa_withdrawn_at=now() WHERE id=$1::uuid`,
      [world.studentA, sourceStatus],
    );
    await expect(
      listScanRecords(manager, query, local.db),
    ).resolves.toMatchObject({
      items: [
        {
          submissionId: id,
          access: "summary",
          student: { className: label, rosterStatus },
        },
      ],
      nextCursor: null,
    });
    await expect(
      scanRecordChoices(manager, pick("student", undefined, label), local.db),
    ).resolves.toEqual({
      items: [{ id: world.studentA, label: "합성 수강 학생", detail: label }],
    });
    await expect(
      listScanRecords(world.teacher, query, local.db),
    ).resolves.toEqual(empty);
    await expect(
      listScanRecords(manager, { ...query, classId: world.classA }, local.db),
    ).resolves.toEqual(empty);
    await expect(
      scanRecordChoices(
        manager,
        pick("student", world.classA, label),
        local.db,
      ),
    ).resolves.toEqual({ items: [] });
  }
  await local.db.query(`UPDATE "user" SET is_admin=false WHERE id=$1::uuid`, [
    manager.id,
  ]);
  await expect(listScanRecords(manager, query, local.db)).resolves.toEqual(
    empty,
  );
});

it("requires a live matching binding and rejects test students at publication or at read time", async () => {
  const world = await scanWorld(local);
  const peer = teacher(world.userB);
  const newClass = await addClass(world, "합성 에이와 반", peer.id);
  const binding = randomUUID();
  const epoch = randomUUID();
  const today = kstRelationshipDay();
  await local.db.query(
    `INSERT INTO eywa_binding(id,tenant_id,target_branch_id,source_epoch,mode,enabled,healthy,lease_expires_at,updated_at)
     VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,'active',true,true,now() + interval '1 day',now())`,
    [binding, randomUUID(), world.branchId, epoch],
  );
  await local.db.query(
    `UPDATE student SET branch_id=$2::uuid,eywa_binding_id=$3::uuid,name='합성 연결 학생',is_test=true WHERE id=$1::uuid`,
    [world.studentA, world.branchId, binding],
  );
  await local.db.query(
    `INSERT INTO student_enrollment(id,binding_id,source_id,student_id,class_id,starts_on,ends_on)
     VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::date,$6::date)`,
    [randomUUID(), binding, randomUUID(), world.studentA, world.classA, today],
  );
  const testSheet = world.issued.id;
  await publishSubmission(await insertSubmission(world));
  await local.db.query(`UPDATE student SET is_test=false WHERE id=$1::uuid`, [
    world.studentA,
  ]);
  await nextScanSheet(local, world);
  const id = await insertSubmission(world);
  await publishSubmission(id);
  const query = studentQuery(world.studentA);
  const candidates = pick("student", newClass, "합성 연결");
  await expect(listScanRecords(peer, query, local.db)).resolves.toEqual(empty);

  await local.db.query(
    `INSERT INTO student_enrollment(id,binding_id,source_id,student_id,class_id,starts_on,on_hold)
     VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::date,true)`,
    [randomUUID(), binding, randomUUID(), world.studentA, newClass, today],
  );
  await local.db.query(
    `UPDATE "user" SET is_admin=true,branch_role='manager' WHERE id=$1::uuid`,
    [peer.id],
  );
  await expect(
    listScanRecords(peer, sheetQuery(world.issued.id), local.db),
  ).resolves.toMatchObject({ items: [{ submissionId: id, access: "full" }] });
  await expect(
    listScanRecords(peer, { ...query, classId: newClass }, local.db),
  ).resolves.toEqual(empty);
  await expect(scanRecordChoices(peer, candidates, local.db)).resolves.toEqual({
    items: [],
  });
  await local.db.query(
    `UPDATE "user" SET is_admin=false,branch_role='teacher' WHERE id=$1::uuid`,
    [peer.id],
  );
  // 휴원도 현재 수강이고, 전출 종료일은 제외한다. 대표 class_id는 여전히 발행 교사 반이다.
  await local.db.query(
    `UPDATE student_enrollment SET is_transferred=true WHERE student_id=$1::uuid`,
    [world.studentA],
  );
  await expect(listScanRecords(peer, query, local.db)).resolves.toMatchObject({
    items: [
      {
        submissionId: id,
        access: "summary",
        student: { className: "합성 에이와 반" },
      },
    ],
    nextCursor: null,
  });
  await expect(
    listScanRecords(peer, sheetQuery(testSheet), local.db),
  ).resolves.toEqual(empty);
  await expect(
    listScanRecords(world.teacher, query, local.db),
  ).resolves.toEqual(empty);
  await expect(
    scanRecordChoices(peer, candidates, local.db),
  ).resolves.toMatchObject({
    items: [{ id: world.studentA, detail: "합성 에이와 반" }],
  });
  const expectHidden = async () => {
    await expect(listScanRecords(peer, query, local.db)).resolves.toEqual(
      empty,
    );
    await expect(
      scanRecordChoices(peer, candidates, local.db),
    ).resolves.toEqual({ items: [] });
  };

  await local.db.query(`UPDATE student SET is_test=true WHERE id=$1::uuid`, [
    world.studentA,
  ]);
  await expectHidden();
  await local.db.query(`UPDATE student SET is_test=false WHERE id=$1::uuid`, [
    world.studentA,
  ]);
  await local.db.query(
    `UPDATE eywa_binding SET source_epoch=$2::uuid WHERE id=$1::uuid`,
    [binding, randomUUID()],
  );
  await expectHidden();
  await local.db.query(
    `UPDATE eywa_binding SET source_epoch=$2::uuid,lease_expires_at=TIMESTAMP '2000-01-01' WHERE id=$1::uuid`,
    [binding, epoch],
  );
  await expectHidden();
  await local.db.query(
    `UPDATE eywa_binding SET lease_expires_at=now() + interval '1 day',retired_at=now() WHERE id=$1::uuid`,
    [binding],
  );
  await expectHidden();
  await local.db.query(
    `UPDATE eywa_binding SET retired_at=NULL WHERE id=$1::uuid`,
    [binding],
  );
  await local.db.query(
    `UPDATE student SET eywa_binding_id=NULL,class_id=$2::uuid WHERE id=$1::uuid`,
    [world.studentA, newClass],
  );
  await expectHidden();
});

it("counts published latest grades and keeps photo availability separate from stored pages", async () => {
  const world = await scanWorld(local, ["term", "cloze", "map", "recall"]);
  for (const page of world.snapshot.pages) {
    for (const target of page.targets) delete target.classification;
  }
  await nextScanSheet(local, world);
  const id = await insertSubmission(world);
  const targets = world.snapshot.pages.flatMap((p) => p.targets);
  const [target, reviewed] = targets;
  const query = sheetQuery(world.issued.id);
  const photo = async (
    page: number,
    version: number,
    current: boolean,
    days: number,
    requested: boolean,
    deleted: boolean,
  ) =>
    local.db.query(
      `INSERT INTO concept_blank_scan_photo(id,submission_id,page_number,version,is_current,
        bucket,object_key,content_sha256,mime_type,width,height,registration,created_at,expires_at,delete_requested_at,deleted_at)
       VALUES ($1::uuid,$2::uuid,$3::integer,$4::integer,$5::boolean,'fixture-bucket',$6::text,
        repeat('0',64),'image/jpeg',210,297,'{"version":1,"status":"uncertain","reason":"합성 자료"}'::jsonb,now() - interval '3 days',
        now() + $7::integer * interval '1 day',CASE WHEN $8::boolean THEN now() END,CASE WHEN $9::boolean THEN now() END)`,
      [
        randomUUID(),
        id,
        page,
        version,
        current,
        randomUUID(),
        days,
        requested,
        deleted,
      ],
    );
  await photo(1, 1, false, 1, false, false);
  await photo(1, 2, true, 1, false, false);
  await photo(2, 1, true, -1, false, false);
  await photo(3, 1, true, 1, true, false);
  await photo(4, 1, true, -1, true, true);
  const writeGrade = async (
    targetId: string,
    label: string,
    sequence: number,
    byTeacher = false,
    submissionId = id,
  ) => {
    const gradeId = randomUUID();
    await local.db.query(
      `INSERT INTO concept_blank_scan_grade(id,submission_id,target_id,sequence,label,reason,directly_entered,evidence,origin,teacher_id,created_at)
       VALUES ($1::uuid,$2::uuid,$3::text,$4::integer,$5::text,'합성 판정 사유',$6::boolean,
        '{"readIds":[],"correctionIds":[]}'::jsonb,$7::text,$8::uuid,$9::timestamptz)`,
      [
        gradeId,
        submissionId,
        targetId,
        sequence,
        label,
        byTeacher,
        byTeacher ? "teacher" : "rule",
        byTeacher ? world.userA : null,
        byTeacher ? "2030-12-04T11:00:00Z" : "2030-12-04T12:00:00Z",
      ],
    );
    return gradeId;
  };
  const setState = (state: string, published: boolean, submissionId = id) =>
    local.db.query(
      `UPDATE concept_blank_scan_submission SET state=$2::text,graded_at=CASE WHEN $3::boolean THEN $4::timestamptz END WHERE id=$1::uuid`,
      [submissionId, state, published, "2030-12-04T12:00:00Z"],
    );
  const studentPeriod = { studentId: world.studentA, ...day };
  await writeGrade(target.id, "correct", 1);
  await writeGrade(reviewed.id, "review", 1);
  for (const state of ["capturing", "read", "checking"]) {
    await setState(state, false);
    const page = scanRecordsPageSchema.parse(
      await listScanRecords(world.teacher, query, local.db),
    );
    expect(page.items[0]).toMatchObject({
      state,
      published: false,
      pages: { total: world.snapshot.pageCount, saved: 3, viewable: 1 },
      verdicts: { correct: 0, review: 0, ungraded: targets.length },
    });
    expect(JSON.stringify(page)).not.toMatch(
      /fixture-bucket|object_key|referenceAnswer|합성 판정 사유|photoId/,
    );
    await expect(
      latestScanTargetResults(world.teacher, studentPeriod, local.db),
    ).resolves.toEqual([]);
  }
  await setState("graded", true);
  expect(
    (await listScanRecords(world.teacher, query, local.db)).items[0]?.verdicts,
  ).toEqual({
    correct: 1,
    partial: 0,
    incorrect: 0,
    review: 1,
    ungraded: targets.length - 2,
  });
  // 그때 반 — 맥락 표가 서기 전에 공개된 답안은 «기록 없음»으로 채운다(지금 반으로 채우지 않는다 · 원장님 2026-12-07)
  expect(
    (await listScanRecords(world.teacher, query, local.db)).items[0]?.student
      .classAtTime,
  ).toBeNull();
  await local.db.query(
    `INSERT INTO concept_blank_scan_submission_context(submission_id,student_id,student_link_method,context_basis,class_basis)
     VALUES ($1::uuid,$2::uuid,'teacher-selected','legacy-unknown','legacy-unknown')`,
    [id, world.studentA],
  );
  expect(
    scanRecordsPageSchema.parse(
      await listScanRecords(world.teacher, query, local.db),
    ).items[0]?.student.classAtTime,
  ).toEqual({ basis: "legacy-unknown", name: null });
  const newest = await writeGrade(target.id, "incorrect", 2, true);
  await setState("teacher-corrected", true);
  expect(
    (await listScanRecords(world.teacher, query, local.db)).items[0]?.verdicts,
  ).toEqual({
    correct: 0,
    partial: 0,
    incorrect: 1,
    review: 1,
    ungraded: targets.length - 2,
  });
  const results = await latestScanTargetResults(
    world.teacher,
    studentPeriod,
    local.db,
  );
  expect(results).toHaveLength(2);
  const selected = results.find((r) => r.targetId === target.id);
  expect(selected).toMatchObject({
    classificationBasis: "legacy-bank",
    submissionId: id,
    gradeId: newest,
    sequence: 2,
    label: "incorrect",
    origin: "teacher",
    directlyEntered: true,
    at: "2030-12-04T11:00:00.000Z",
  });
  const detail = await getScanSubmission(world.teacher, id, local.db);
  expect(detail.grades).toHaveLength(3);
  const latest = detail.grades
    .filter((g) => g.targetId === target.id)
    .sort((a, b) => b.sequence - a.sequence)[0];
  expect(selected).toMatchObject({
    gradeId: latest.id,
    sequence: latest.sequence,
    label: latest.label,
  });

  const historical = structuredClone(world.snapshot);
  for (const page of historical.pages) {
    for (const question of page.questions) {
      if ([target.questionId, reviewed.questionId].includes(question.id))
        question.sourceId = "removed-bank-row";
    }
    for (const t of page.targets) {
      if (t.id === target.id) t.classification = selected!.classification!;
      if (t.id === reviewed.id) delete t.classification;
    }
  }
  world.snapshot = historical;
  const sheet = await nextScanSheet(local, world);
  const historicalId = await insertSubmission(world);
  await writeGrade(target.id, "partial", 1, false, historicalId);
  await writeGrade(reviewed.id, "review", 1, false, historicalId);
  await setState("graded", true, historicalId);
  const combined = await latestScanTargetResults(
    world.teacher,
    studentPeriod,
    local.db,
  );
  expect(combined).toHaveLength(4);
  expect(combined).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        printedSheetId: sheet.id,
        targetId: target.id,
        classificationBasis: "frozen",
        classification: selected!.classification,
        label: "partial",
      }),
      expect.objectContaining({
        printedSheetId: sheet.id,
        targetId: reviewed.id,
        classificationBasis: "unconfirmed",
        classification: null,
      }),
    ]),
  );
});

it("keeps the GET envelope private, rejects student or stale accounts, and omits searches from errors", async () => {
  const world = await scanWorld(local);
  await insertSubmission(world);
  const storage = vi.fn(() => {
    throw new Error("A records GET must not access storage");
  });
  mocks.runtime.mockReturnValue({ db: local.db, storage });
  mocks.log.mockResolvedValue(true);
  const base = "https://test.example/api/concept-blank/scan";
  const params = new URLSearchParams({
    by: "student",
    studentId: world.studentA,
    ...day,
  });
  const list = new Request(`${base}/submissions?${params}`);
  const choices = new Request(`${base}/records/choices?kind=student`);
  for (const [session, status] of [
    [null, 401],
    [{ student: { studentId: world.studentA } }, 403],
  ] as const) {
    mocks.auth.mockResolvedValue(session);
    for (const [handler, request] of [
      [submissionsGet, list],
      [choicesGet, choices],
    ] as const) {
      const response = await handler(request);
      expect(response.status).toBe(status);
      expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    }
  }
  mocks.auth.mockResolvedValue({
    user: {
      id: world.userA,
      role: "director",
      approvalStatus: "approved",
      menus: ["conceptBlank"],
    },
  });
  const response = await submissionsGet(list);
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  expect(
    scanRecordsPageSchema.parse((await response.json()).data).items,
  ).toHaveLength(1);
  const choiceResponse = await choicesGet(choices);
  expect(choiceResponse.headers.get("Cache-Control")).toBe("private, no-store");
  expect(
    scanRecordChoicesSchema
      .parse((await choiceResponse.json()).data)
      .items.some((s) => s.id === world.studentA),
  ).toBe(true);
  expect(storage).not.toHaveBeenCalled();
  const badSearch = "fixture-private-search";
  const bad = await choicesGet(
    new Request(
      `${base}/records/choices?kind=student&kind=sheet&q=${badSearch}`,
    ),
  );
  expect(bad.status).toBe(400);
  const badDate = await submissionsGet(
    new Request(
      `${base}/submissions?by=student&studentId=${world.studentA}&from=2030-12-32&to=2031-01-01`,
    ),
  );
  expect(badDate.status).toBe(400);
  await settleErrorLogWrites();
  expect(JSON.stringify(mocks.log.mock.calls)).not.toContain(badSearch);
  await local.db.query(
    `UPDATE "user" SET suspended_at=now() WHERE id=$1::uuid`,
    [world.userA],
  );
  expect((await submissionsGet(list)).status).toBe(403);
});

// 원장님 2026-12-07 «? 이유 저장도 진행해» — 요약 상세의 까닭도 그때 적은 값을 따른다: 읽는 모델의 표지,
// 교사 확인 문항의 까닭(흐린 칸에 가려지지 않는다), 채점 때 적은 «판정 응답 없음»(그 칸이 서기 전 판정만 글로 가른다).
it("names the reader's marks, keeps a teacher-check reason beside a blurred box, and trusts the stored «unanswered» flag (요약 상세 · ? 이유)", async () => {
  const world = await scanWorld(local, ["recall", "term", "cloze"]);
  const pages = world.snapshot.pages;
  const at = (form: string) => {
    const page = pages.find((p) => p.form === form)!;
    return { page, target: page.targets[0] };
  };
  const recall = at("recall"),
    term = at("term"),
    cloze = at("cloze");
  const id = await insertSubmission(world);
  for (const page of pages) {
    const photoId = randomUUID();
    await local.db.query(
      `INSERT INTO concept_blank_scan_photo(id,submission_id,page_number,version,is_current,
         bucket,object_key,content_sha256,mime_type,width,height,registration,expires_at)
       VALUES ($1::uuid,$2::uuid,$3::int,1,true,'fixture-bucket',$4::text,repeat('2',64),
         'image/jpeg',210,297,'{"version":1,"status":"uncertain","reason":"합성 자료"}'::jsonb,now() + interval '1 day')`,
      [photoId, id, page.number, `fixture-photo-${page.number}`],
    );
    for (const slot of page.slots)
      await local.db.query(
        `INSERT INTO concept_blank_scan_read (id,submission_id,photo_id,slot_id,status,text,prompt_version,requested_model,tags)
         VALUES ($1::uuid,$2::uuid,$3::uuid,$4::text,$5::text,'fixture-private-answer','fixture-prompt','fixture-model',$6::jsonb)`,
        [
          randomUUID(),
          id,
          photoId,
          slot.id,
          slot.id === recall.target.slotIds[0] ? "uncertain" : "read",
          slot.id === recall.target.slotIds[0]
            ? '["red-overlap","clear","faint"]'
            : '["clear"]',
        ],
      );
  }
  const grade = (
    targetId: string,
    label: string,
    origin: "rule" | "model",
    reason: string,
    missing: boolean | null,
  ) =>
    local.db.query(
      `INSERT INTO concept_blank_scan_grade
        (id,submission_id,target_id,sequence,label,reason,directly_entered,evidence,origin,prompt_version,requested_model,model_row_missing)
       VALUES ($1::uuid,$2::uuid,$3::text,1,$4::text,$5::text,false,'{"readIds":[],"correctionIds":[]}'::jsonb,$6::text,
               CASE WHEN $6::text='model' THEN 'fixture-prompt' END,
               CASE WHEN $6::text='model' THEN 'fixture-model' END,$7::boolean)`,
      [randomUUID(), id, targetId, label, reason, origin, missing],
    );
  await grade(
    recall.target.id,
    "review",
    "rule",
    "자유 서술은 교사가 확인해야 합니다.",
    false,
  );
  // 표지 칸이 서기 전의 판정 — 고정 문장으로만 «응답 없음»을 안다
  await grade(
    term.target.id,
    "review",
    "model",
    "채점 응답을 확인해야 합니다.",
    null,
  );
  // 채점 때 «응답 있음»으로 적은 판정 — 모델의 글이 우연히 그 문장과 같아도 «응답 없음»이 아니다
  await grade(
    cloze.target.id,
    "review",
    "model",
    "채점 응답을 확인해야 합니다.",
    false,
  );
  await publishSubmission(id);

  const summary = await scanRecordSummary(world.teacher, id, local.db);
  const causes = new Map(
    summary.targets.map((t) => [t.targetId, t.reviewCauses]),
  );
  const slots = pages.flatMap((p) => p.slots);
  const recallSlot = recall.target.slotIds[0];
  expect(causes.get(recall.target.id)).toEqual([
    { code: "manual", slot: null, marks: [] },
    {
      code: "read-uncertain",
      slot: {
        number: slots.findIndex((s) => s.id === recallSlot) + 1,
        label: slots.find((s) => s.id === recallSlot)!.label,
      },
      marks: ["faint", "red-overlap"],
    },
  ]);
  expect(causes.get(term.target.id)).toEqual([
    { code: "no-model-row", slot: null, marks: [] },
  ]);
  expect(causes.get(cloze.target.id)).toEqual([
    { code: "model", slot: null, marks: [] },
  ]);
  expect(JSON.stringify(summary)).not.toMatch(
    /fixture-(photo|private|prompt|model)/,
  );

  // 답안 화면도 같은 값을 받는다 — 표지 · 응답 없음 · 교사 확인
  const view = await getScanSubmission(world.teacher, id, local.db);
  const viewGrade = (targetId: string) =>
    view.grades.find((g) => g.targetId === targetId)!;
  expect(viewGrade(recall.target.id)).toMatchObject({
    manualReview: true,
    modelRowMissing: false,
  });
  expect(viewGrade(term.target.id)).toMatchObject({
    manualReview: false,
    modelRowMissing: true,
  });
  expect(viewGrade(cloze.target.id)).toMatchObject({
    manualReview: false,
    modelRowMissing: false,
  });
  expect(view.readings.find((r) => r.slotId === recallSlot)?.tags).toEqual([
    "clear",
    "faint",
    "red-overlap",
  ]);

  // 새 칸은 화면이 머리글로 물을 때만 — 그 전 판 화면(엄격한 계약)은 그 전 꼴을 받는다(배포 전에 열어 둔 탭 · Codex 검토)
  mocks.log.mockResolvedValue(true);
  mocks.runtime.mockReturnValue({ db: local.db });
  mocks.auth.mockResolvedValue({
    user: {
      id: world.teacher.id,
      role: "director",
      approvalStatus: "approved",
      menus: ["conceptBlank"],
    },
  });
  const url = `https://test.example/api/concept-blank/scan/submissions/${id}`;
  const params = { params: Promise.resolve({ id }) };
  const asked = { headers: { [SCAN_REVIEW_BASIS_HEADER]: "1" } };
  const body = async (response: Response) => {
    expect(response.status).toBe(200);
    return (await response.json()).data;
  };
  const askedView = await body(
    await submissionGet(new Request(url, asked), params),
  );
  const plainView = await body(await submissionGet(new Request(url), params));
  expect(askedView).toEqual(JSON.parse(JSON.stringify(view)));
  expect(plainView).toEqual(scanViewForClient(askedView, false));
  for (const g of plainView.grades) {
    expect(g).not.toHaveProperty("modelRowMissing");
    expect(g).not.toHaveProperty("manualReview");
  }
  for (const r of plainView.readings) expect(r).not.toHaveProperty("tags");
  const askedSummary = await body(
    await summaryGet(new Request(`${url}/summary`, asked), params),
  );
  const plainSummary = await body(
    await summaryGet(new Request(`${url}/summary`), params),
  );
  expect(askedSummary).toEqual(JSON.parse(JSON.stringify(summary)));
  const plainCauses = plainSummary.targets.flatMap(
    (t: { reviewCauses: object[] }) => t.reviewCauses,
  );
  expect(plainCauses.length).toBeGreaterThan(0);
  for (const cause of plainCauses) expect(cause).not.toHaveProperty("marks");

  // 되돌린 서버의 응답(새 칸 없음)도 새 화면이 읽는다 — 까닭은 그 전 규칙(판정 글 · 칸의 까닭만)으로
  const legacy = scanSubmissionViewSchema.parse(plainView);
  expect(scanRecordSummarySchema.parse(plainSummary).targets).toHaveLength(
    summary.targets.length,
  );
  const why = (targetId: string) =>
    scanReviewWhy(
      legacy,
      legacy.grades.find((g) => g.targetId === targetId)!,
    );
  expect(why(term.target.id)).toEqual([
    "자동 채점이 이 문항의 판정을 돌려주지 않았습니다.",
  ]);
  expect(why(recall.target.id)).toHaveLength(1);
  expect(why(recall.target.id)[0]).toMatch(
    /글씨를 확실히 읽지 못했습니다\. 읽은 글/,
  );
  // 새 응답이면 교사 확인 까닭이 앞에 서고, 표지가 괄호에 붙는다
  const fresh = scanSubmissionViewSchema.parse(askedView);
  const freshWhy = scanReviewWhy(
    fresh,
    fresh.grades.find((g) => g.targetId === recall.target.id)!,
  );
  expect(freshWhy).toHaveLength(2);
  expect(freshWhy[1]).toMatch(
    /읽지 못했습니다\(흐림 · 빨간 글씨와 겹침\)\. 읽은 글/,
  );
});

it("reads an old verdict as «unanswered» in SQL only for a model's «확인 필요» with the fixed reason (요약 상세 · 에이와 피드)", async () => {
  const rows = await local.db.query<{ name: string; missing: boolean }>(
    `SELECT g.name, ${scanModelRowMissingSql("g", "$1::text")} AS missing
       FROM (VALUES
         ('old model review', NULL::boolean, 'model', 'review', $1::text),
         ('old model correct', NULL::boolean, 'model', 'correct', $1::text),
         ('old rule review', NULL::boolean, 'rule', 'review', $1::text),
         ('stored false', false, 'model', 'review', $1::text),
         ('stored true', true, 'model', 'review', '다른 글')
       ) g(name, model_row_missing, origin, label, reason)`,
    [SCAN_NO_MODEL_ROW_REASON],
  );
  expect(Object.fromEntries(rows.map((r) => [r.name, r.missing]))).toEqual({
    "old model review": true,
    "old model correct": false,
    "old rule review": false,
    "stored false": false,
    "stored true": true,
  });
});

it("opens a listed record's per-question verdicts with the list's own fence and no photo, answer or written reason (요약 상세)", async () => {
  vi.stubEnv("AUTH_SECRET", randomUUID());
  // 쪽이 여럿인 지면 — 확인 번호가 지면 전체에서 이어지는지도 본다.
  const world = await scanWorld(local, ["term", "cloze", "map", "recall"]);
  const elsewhere = await scanWorld(local);
  const peer = teacher(world.userB);
  const principal = teacher(elsewhere.userB);
  const newClass = await addClass(world, "합성 새 반", peer.id);
  await local.db.query(
    `UPDATE "user" SET branch_id=$2::uuid,is_admin=true,branch_role='owner' WHERE id=$1::uuid`,
    [principal.id, world.branchId],
  );
  await local.db.query(
    `UPDATE student SET branch_id=$2::uuid WHERE id=$1::uuid`,
    [world.studentA, world.branchId],
  );
  const pages = world.snapshot.pages;
  const located = pages.flatMap((page) =>
    page.targets.map((target) => ({ page, target })),
  );
  const firstAt = located[0];
  // C 빈칸 하나 — 단위가 «빈칸»으로 바뀌는지, 확인 번호가 지면 전체에서 이어지는지.
  const secondAt = located.find(
    (item) => item.page.form === "cloze" && item.target.kind === "cloze",
  )!;
  expect(firstAt.page.form).toBe("term");
  expect(secondAt.page.number).toBeGreaterThan(1);
  const [first, second] = [firstAt.target, secondAt.target];
  const slots = pages.flatMap((page) => page.slots);
  // 확인 번호는 지면 전체에서 센다.
  const slotNumber = (slotId: string) =>
    slots.findIndex((slot) => slot.id === slotId) + 1;
  const slotLabel = (slotId: string) =>
    slots.find((slot) => slot.id === slotId)!.label;
  const id = await insertSubmission(world);
  const photoId = randomUUID();
  await local.db.query(
    `INSERT INTO concept_blank_scan_photo(id,submission_id,page_number,version,is_current,
       bucket,object_key,content_sha256,mime_type,width,height,registration,expires_at)
     VALUES ($1::uuid,$2::uuid,1,1,true,'fixture-bucket','fixture-photo-key',repeat('0',64),
       'image/jpeg',210,297,'{"version":1,"status":"uncertain","reason":"합성 자료"}'::jsonb,now() + interval '1 day')`,
    [photoId, id],
  );
  await local.db.query(
    `INSERT INTO concept_blank_scan_read (id,submission_id,photo_id,slot_id,status,text,prompt_version,requested_model)
     VALUES ($1::uuid,$2::uuid,$3::uuid,$4::text,'uncertain','fixture-private-answer','fixture-prompt','fixture-model')`,
    [randomUUID(), id, photoId, first.slotIds[0]],
  );
  const grade = (
    targetId: string,
    sequence: number,
    label: string,
    origin: "rule" | "model" | "teacher",
    at: string,
  ) =>
    local.db.query(
      `INSERT INTO concept_blank_scan_grade
        (id,submission_id,target_id,sequence,label,reason,directly_entered,evidence,origin,teacher_id,prompt_version,requested_model,created_at)
       VALUES ($1::uuid,$2::uuid,$3::text,$4::int,$5::text,'fixture-written-reason',false,
               '{"readIds":[],"correctionIds":[]}'::jsonb,$6::text,$7::uuid,
               CASE WHEN $6::text='model' THEN 'fixture-prompt' END,
               CASE WHEN $6::text='model' THEN 'fixture-model' END,$8::timestamptz)`,
      [
        randomUUID(),
        id,
        targetId,
        sequence,
        label,
        origin,
        origin === "teacher" ? world.userA : null,
        at,
      ],
    );
  // 학생이 직접 입력한 글과 손글씨 이름 — 요약 상세에는 어느 쪽도 나가지 않는다.
  const laterPhoto = randomUUID();
  await local.db.query(
    `INSERT INTO concept_blank_scan_photo(id,submission_id,page_number,version,is_current,
       bucket,object_key,content_sha256,mime_type,width,height,registration,expires_at)
     VALUES ($1::uuid,$2::uuid,$3::int,1,true,'fixture-bucket','fixture-photo-key-2',repeat('1',64),
       'image/jpeg',210,297,'{"version":1,"status":"uncertain","reason":"합성 자료"}'::jsonb,now() + interval '1 day')`,
    [laterPhoto, id, secondAt.page.number],
  );
  const typedRead = randomUUID();
  await local.db.query(
    `INSERT INTO concept_blank_scan_read (id,submission_id,photo_id,slot_id,status,text,prompt_version,requested_model)
     VALUES ($1::uuid,$2::uuid,$3::uuid,$4::text,'unreadable','','fixture-prompt','fixture-model')`,
    [typedRead, id, laterPhoto, second.slotIds[0]],
  );
  // 직접 입력은 «읽은 답 확인» 단계에서만 받는다.
  await local.db.query(
    `UPDATE concept_blank_scan_submission SET state='checking' WHERE id=$1::uuid`,
    [id],
  );
  await local.db.query(
    `INSERT INTO concept_blank_scan_correction
      (id,submission_id,read_id,slot_id,resolution,text,directly_entered,teacher_actor_id,sequence)
     VALUES ($1::uuid,$2::uuid,$3::uuid,$4::text,'text','fixture-typed-answer',true,$5::uuid,1)`,
    [randomUUID(), id, typedRead, second.slotIds[0], world.userA],
  );
  await local.db.query(
    `UPDATE concept_blank_scan_submission SET written_name='fixture-written-name',written_name_status='read'
      WHERE id=$1::uuid`,
    [id],
  );
  await grade(first.id, 1, "review", "rule", "2030-12-04T00:10:00Z");
  await grade(second.id, 1, "correct", "model", "2030-12-04T00:10:00Z");
  // Not yet published: the summary detail is closed for everyone, like the list's verdicts.
  await expect(
    scanRecordSummary(world.teacher, id, local.db),
  ).rejects.toMatchObject({ status: 404 });
  await publishSubmission(id);
  // A teacher's «확인 필요» replaces the model's verdict — the latest sequence wins even with an older clock.
  await grade(second.id, 2, "review", "teacher", "2030-12-04T00:05:00Z");
  await local.db.query(
    `UPDATE concept_blank_scan_submission SET state='teacher-corrected' WHERE id=$1::uuid`,
    [id],
  );

  const expected = [firstAt, secondAt].map(({ page, target }) => ({
    targetId: target.id,
    page: page.number,
    questionNumber: page.questions.find((q) => q.id === target.questionId)!
      .number,
    prompt: page.questions.find((q) => q.id === target.questionId)!.prompt,
    slotNumbers: target.slotIds.map(slotNumber),
  }));
  expect(expected[1].slotNumbers[0]).toBeGreaterThan(pages[0].slots.length);
  const targetsFor = () => [
    {
      ...expected[0],
      unit: "문항",
      label: "review",
      origin: "rule",
      gradedAt: "2030-12-04T00:10:00.000Z",
      reviewCauses: [
        {
          code: "read-uncertain",
          slot: {
            number: slotNumber(first.slotIds[0]),
            label: slotLabel(first.slotIds[0]),
          },
        },
      ],
    },
    {
      ...expected[1],
      unit: "빈칸",
      label: "review",
      origin: "teacher",
      gradedAt: "2030-12-04T00:05:00.000Z",
      reviewCauses: [{ code: "teacher", slot: null }],
    },
  ];
  const query = sheetQuery(world.issued.id);
  const [fullRow] = (await listScanRecords(world.teacher, query, local.db))
    .items;
  const full = await scanRecordSummary(world.teacher, id, local.db);
  expect(full.record).toEqual(fullRow);
  // 차례는 발행 스냅숏 그대로 — 판정이 없는 목표는 빠진다.
  expect(full.targets).toMatchObject(targetsFor());
  expect(full.targets).toHaveLength(2);

  await local.db.query(
    `UPDATE student SET class_id=$2::uuid WHERE id=$1::uuid`,
    [world.studentA, newClass],
  );
  for (const actor of [peer, principal]) {
    const [row] = (await listScanRecords(actor, query, local.db)).items;
    expect(row).toMatchObject({ submissionId: id, access: "summary" });
    const summary = await scanRecordSummary(actor, id, local.db);
    expect(summary.record).toEqual(row);
    expect(summary.targets).toMatchObject(targetsFor());
    expect(JSON.stringify(summary)).not.toMatch(
      /fixture-(photo|bucket|private|written|model|prompt|typed)/,
    );
    expect(
      scanRecordSummarySchema.parse(JSON.parse(JSON.stringify(summary))),
    ).toEqual(summary);
  }
  // A class filter narrows the summary detail exactly like the list: the current class opens it, the old class does not.
  await expect(
    scanRecordSummary(peer, id, local.db, { classId: newClass }),
  ).resolves.toMatchObject({
    record: { access: "summary", student: { className: "합성 새 반" } },
  });
  await expect(
    listScanRecords(peer, { ...query, classId: world.classA }, local.db),
  ).resolves.toEqual(empty);
  await expect(
    scanRecordSummary(peer, id, local.db, { classId: world.classA }),
  ).rejects.toMatchObject({ status: 404 });
  // The old teacher lost both the row and the summary detail. Unknown and malformed IDs look the same.
  for (const [actor, target] of [
    [world.teacher, id],
    [peer, randomUUID()],
    [peer, "not-a-uuid"],
    [elsewhere.teacher, id],
  ] as const)
    await expect(
      scanRecordSummary(actor, target, local.db),
    ).rejects.toMatchObject({ status: 404 });

  // legacy-unknown never opens through summary access.
  const legacySheet = await nextScanSheet(local, world);
  const legacy = await insertSubmission(world, {
    createdAt: "2030-12-04T01:00:00Z",
  });
  await local.db.query(
    `UPDATE concept_blank_scan_submission SET state='graded',graded_at=now() WHERE id=$1::uuid`,
    [legacy],
  );
  await local.db.query(
    `INSERT INTO concept_blank_scan_submission_context(submission_id,student_id,student_link_method,context_basis,class_basis)
     VALUES ($1::uuid,$2::uuid,'teacher-selected','legacy-unknown','legacy-unknown')`,
    [legacy, world.studentA],
  );
  expect(legacySheet.id).toBeTruthy();
  await expect(scanRecordSummary(peer, legacy, local.db)).rejects.toMatchObject(
    { status: 404 },
  );

  const signedUrl = vi.fn();
  mocks.runtime.mockReturnValue({
    db: local.db,
    storage: () => ({ bucket: "fixture-bucket", signedUrl }),
  });
  mocks.log.mockResolvedValue(true);
  const url = `https://test.example/api/concept-blank/scan/submissions/${id}/summary`;
  const call = () =>
    summaryGet(new Request(url), { params: Promise.resolve({ id }) });
  for (const [session, status] of [
    [null, 401],
    [{ student: { studentId: world.studentA } }, 403],
  ] as const) {
    mocks.auth.mockResolvedValue(session);
    const response = await call();
    expect(response.status).toBe(status);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  }
  mocks.auth.mockResolvedValue({
    user: {
      id: peer.id,
      role: "director",
      approvalStatus: "approved",
      menus: ["conceptBlank"],
    },
  });
  const response = await call();
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  const body = scanRecordSummarySchema.parse((await response.json()).data);
  expect(body.record).toMatchObject({ submissionId: id, access: "summary" });
  const filtered = await summaryGet(
    new Request(`${url}?classId=${world.classA}`),
    { params: Promise.resolve({ id }) },
  );
  expect(filtered.status).toBe(404);
  const malformed = await summaryGet(new Request(`${url}?classId=x`), {
    params: Promise.resolve({ id }),
  });
  expect(malformed.status).toBe(400);
  expect(signedUrl).not.toHaveBeenCalled();

  // Moving to another branch closes it on both sides, as the list does.
  await local.db.transaction(async (tx) => {
    await tx.query(
      "ALTER TABLE student DISABLE TRIGGER eywa_student_branch_guard",
    );
    await tx.query(
      `UPDATE student SET branch_id=$2::uuid,class_id=$3::uuid WHERE id=$1::uuid`,
      [world.studentA, elsewhere.branchId, elsewhere.classA],
    );
    await tx.query(
      "ALTER TABLE student ENABLE TRIGGER eywa_student_branch_guard",
    );
  });
  for (const actor of [world.teacher, peer, principal, elsewhere.teacher])
    await expect(scanRecordSummary(actor, id, local.db)).rejects.toMatchObject({
      status: 404,
    });
  expect((await call()).status).toBe(404);
});
