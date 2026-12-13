// @vitest-environment node
import { createHash, randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { GET as getDays } from "@/app/api/integrations/eywa/v2/concept-blank-records/route";
import { GET as getDay } from "@/app/api/integrations/eywa/v2/concept-blank-records/[date]/route";
import {
  eywaConceptBlankRecordDaySchema,
  eywaConceptBlankRecordsDaysSchema,
} from "@/contracts/eywaConceptBlankRecords.contract";
import type { ScanSnapshot } from "@/contracts/conceptBlankScan.contract";
import { FIXTURE_BANK } from "@/lib/concept-blank/fixture";
import { createScanSnapshot } from "@/lib/concept-blank/scan/snapshot";
import { settleErrorLogWrites } from "@/lib/errorLog/withErrorLog";
import { signedHeaders, type BindingConfig } from "@/lib/eywa/sync-contract";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import { scanWorld } from "../helpers/conceptBlankScanFixture";
import { assignmentWorld } from "../helpers/conceptBlankAssignment";
import { beginScanSubmission } from "@/lib/concept-blank/scan/submission";

const { refresh, recordErrorLog } = vi.hoisted(() => ({
  refresh: vi.fn(),
  recordErrorLog: vi.fn(async () => undefined),
}));
vi.mock("@/lib/eywa/managedAccounts", () => ({
  refreshManagedBinding: refresh,
}));
vi.mock("@/lib/errorLog/record", () => ({ recordErrorLog }));
vi.mock("@/lib/concept-blank/bank/runtime", async () => {
  const { FIXTURE_BANK } = await import("@/lib/concept-blank/fixture");
  return { getConceptBlankBankForSections: () => FIXTURE_BANK };
});
vi.mock("@/lib/db", () => ({
  db: {
    $queryRawUnsafe: (sql: string, ...values: unknown[]) =>
      local.db.query(sql, values),
    eywaBinding: {
      async findUnique({ where }: { where: { id: string } }) {
        const [row] = await local.db.query(
          `SELECT id,tenant_id AS "tenantId",target_branch_id AS "targetBranchId",
                  enabled,healthy,mode,retired_at AS "retiredAt",lease_expires_at AS "leaseExpiresAt"
             FROM eywa_binding WHERE id=$1::uuid`,
          [where.id],
        );
        return row ?? null;
      },
    },
  },
}));

let local: Awaited<ReturnType<typeof openScanTestDb>>;
type World = Awaited<ReturnType<typeof scanWorld>>;
beforeAll(async () => {
  local = await openScanTestDb();
}, 60_000);
afterAll(async () => local?.pg.close());
afterEach(async () => {
  await settleErrorLogWrites();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

const date = "2026-12-07";
const midnight = "2026-12-06T15:00:00.000Z";
const publishedAt = "2026-12-08T05:30:00.000Z";
const path = "/api/integrations/eywa/v2/concept-blank-records";

async function binding(branchId: string) {
  const config: BindingConfig = {
    bindingId: randomUUID(),
    tenantId: randomUUID(),
    targetBranchId: branchId,
    sourceBaseUrl: "https://eywa.example.test",
    targetBaseUrl: "https://math.example.test",
    keyId: "fixture",
    controlSecret: "c".repeat(32),
    webhookSecret: "w".repeat(32),
    ssoSecret: "s".repeat(32),
  };
  const epoch = randomUUID();
  await local.db.query(
    `INSERT INTO eywa_binding (id,tenant_id,target_branch_id,source_epoch,mode,enabled,healthy,lease_expires_at,updated_at)
     VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,'active',true,true,now()+interval '1 day',now())`,
    [config.bindingId, config.tenantId, branchId, epoch],
  );
  vi.stubEnv("EYWA_SYNC_BINDINGS_JSON", JSON.stringify([config]));
  vi.stubEnv("EYWA_SYNC_AUTO_JSON", "");
  const request = (relative: string, signed = true) =>
    new Request(config.targetBaseUrl + relative, {
      headers: signed ? signedHeaders(config, "webhook", "GET", relative) : {},
    });
  const list = (from = date, to = date) =>
    getDays(
      request(`${path}?bindingId=${config.bindingId}&from=${from}&to=${to}`),
    );
  const day = (requestedDate = date) =>
    getDay(request(`${path}/${requestedDate}?bindingId=${config.bindingId}`), {
      params: Promise.resolve({ date: requestedDate }),
    });
  return { config, epoch, request, list, day };
}
type Binding = Awaited<ReturnType<typeof binding>>;

async function student(world: World, link: Binding, isTest = false) {
  const id = randomUUID();
  const sourceId = randomUUID();
  await local.db.query(
    `INSERT INTO student(id,class_id,name,branch_id,eywa_binding_id,eywa_student_id,is_test,updated_at)
     VALUES ($1::uuid,$2::uuid,'fixture-student-name',$3::uuid,$4::uuid,$5::uuid,$6::boolean,now())`,
    [id, world.classA, world.branchId, link.config.bindingId, sourceId, isTest],
  );
  return { id, sourceId };
}
type Student = { id: string; sourceId: string };

async function submission(
  world: World,
  pupil: Student,
  {
    createdAt = midnight,
    sheetId = world.issued.id,
  }: { createdAt?: string; sheetId?: string } = {},
) {
  const id = randomUUID();
  await local.db.query(
    `INSERT INTO concept_blank_scan_submission
      (id,printed_sheet_id,student_id,captured_teacher_id,request_id,state,created_at)
     VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,'checking',$6::timestamptz)`,
    [id, sheetId, pupil.id, world.userA, randomUUID(), createdAt],
  );
  return id;
}

async function publish(
  world: World,
  id: string,
  pupil: Student,
  link: Binding,
  {
    basis = "recorded",
    sourceId = pupil.sourceId,
    sourceClassId = null,
    epoch = link.epoch,
    isTest = null,
    published = true,
    assigned = false,
  }: {
    basis?: "recorded" | "legacy-unknown" | "missing";
    sourceId?: string;
    sourceClassId?: string | null;
    epoch?: string;
    isTest?: boolean | null;
    published?: boolean;
    assigned?: boolean;
  } = {},
) {
  if (published)
    await local.db.query(
      `UPDATE concept_blank_scan_submission SET state='graded',graded_at=$2::timestamptz WHERE id=$1::uuid`,
      [id, publishedAt],
    );
  if (basis === "missing") return;
  await local.db.query(
    `INSERT INTO concept_blank_scan_submission_context
      (submission_id,student_id,student_link_method,context_basis,eywa_binding_id,eywa_source_epoch,
       eywa_student_id,is_test,class_basis,class_id,class_name,eywa_class_id)
     VALUES ($1::uuid,$2::uuid,$12::text,$3::text,$4::uuid,$5::uuid,$6::uuid,$7::boolean,
       $8::text,$9::uuid,$10::text,$11::uuid)`,
    [
      id,
      pupil.id,
      basis,
      basis === "recorded" ? link.config.bindingId : null,
      basis === "recorded" ? epoch : null,
      basis === "recorded" ? sourceId : null,
      isTest,
      basis === "legacy-unknown" ? basis : sourceClassId ? "single" : "none",
      sourceClassId ? world.classA : null,
      sourceClassId ? "fixture-class-name" : null,
      sourceClassId,
      assigned ? "assigned-qr" : "teacher-selected",
    ],
  );
}

async function grade(
  id: string,
  targetId: string,
  {
    label = "correct",
    teacherId = null as string | null,
    reason = "fixture-verdict-reason",
  } = {},
) {
  await local.db.query(
    `INSERT INTO concept_blank_scan_grade
      (id,submission_id,target_id,sequence,label,reason,directly_entered,evidence,origin,teacher_id,created_at)
     VALUES ($1::uuid,$2::uuid,$3::text,$4::int,$5::text,$6::text,false,
             '{"readIds":[],"correctionIds":[]}'::jsonb,$7::text,$8::uuid,$9::timestamptz)`,
    [
      randomUUID(),
      id,
      targetId,
      teacherId ? 2 : 1,
      label,
      reason,
      teacherId ? "teacher" : "rule",
      teacherId,
      teacherId ? "2026-12-09T03:00:00.000Z" : publishedAt,
    ],
  );
}

async function withSnapshot(
  world: World,
  snapshot: ScanSnapshot,
  branchId = world.branchId,
) {
  const id = randomUUID();
  await local.db.query(
    `INSERT INTO concept_blank_printed_sheet
      (id,user_id,created_by,branch_id,request_id,sheet_code,snapshot,layout,render_artifact,artifact_sha256)
     SELECT $2::uuid,user_id,created_by,$3::uuid,$2::uuid,$4::text,$5::jsonb,layout,render_artifact,artifact_sha256
       FROM concept_blank_printed_sheet WHERE id=$1::uuid`,
    [
      world.issued.id,
      id,
      branchId,
      snapshot.sheetCode,
      JSON.stringify(snapshot),
    ],
  );
  return id;
}

it("배정된 제출만 에이와에 연결 방식을 싣는다. 부별 참조와 인쇄 이름은 보내지 않는다", async () => {
  const world = await assignmentWorld(local);
  const link = await binding(world.branchId);
  const { id } = await beginScanSubmission(
    world.teacher,
    {
      printedSheetId: world.sheet,
      assignmentId: world.assigned,
      requestId: randomUUID(),
    },
    local.db,
  );
  const pupil = { id: world.studentA, sourceId: randomUUID() };
  await local.db.query(
    `UPDATE student SET branch_id=$2::uuid,eywa_binding_id=$3::uuid,eywa_student_id=$4::uuid WHERE id=$1::uuid`,
    [pupil.id, world.branchId, link.config.bindingId, pupil.sourceId],
  );
  await local.db.query(
    "UPDATE concept_blank_scan_submission SET state='checking',created_at=$2::timestamptz WHERE id=$1::uuid",
    [id, midnight],
  );
  await grade(id, world.snapshot.pages[0].targets[0].id);
  await publish(world, id, pupil, link, {
    assigned: true,
    sourceClassId: randomUUID(),
  });
  const report = await (await link.day()).json();
  const list = await (await link.list(date, date)).json();
  expect(eywaConceptBlankRecordDaySchema.parse(report).rows).toMatchObject([
    { submissionId: id, studentLinkMethod: "assigned-qr" },
  ]);
  expect(list.days[0].sha256).toBe(report.sha256);
  for (const token of [world.assigned, world.batch, "강하린", "솔빛반"])
    expect(JSON.stringify(report)).not.toContain(token);
});
it("enumerates KST submission dates including empty days and hashes the exact projected rows", async () => {
  const world = await scanWorld(local);
  // Use a sheet issued before the target level writer.
  const snapshot = structuredClone(world.snapshot);
  delete snapshot.pages[0].targets[0].level;
  const sheetId = await withSnapshot(world, snapshot);
  const link = await binding(world.branchId);
  const pupil = await student(world, link);
  const early = await student(world, link);
  const id = await submission(world, pupil, { sheetId });
  const prior = await submission(world, early, {
    sheetId,
    createdAt: "2026-12-06T14:59:59.999Z",
  });
  const target = world.snapshot.pages[0].targets[0];
  const sourceClassId = randomUUID();
  await grade(id, target.id);
  await grade(prior, target.id);
  await publish(world, id, pupil, link, { sourceClassId });
  await publish(world, prior, early, link);
  const response = await link.list("2026-12-06", "2026-12-08");
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const list = eywaConceptBlankRecordsDaysSchema.parse(await response.json());
  expect(list.days.map(({ date, count }) => [date, count])).toEqual([
    ["2026-12-06", 1],
    [date, 1],
    ["2026-12-08", 0],
  ]);
  for (const item of list.days) {
    const body = await (await link.day(item.date)).json();
    const { schemaVersion, bindingId, rows } =
      eywaConceptBlankRecordDaySchema.parse(body);
    expect(body).toMatchObject(item);
    expect(rows).toHaveLength(item.count);
    expect(item.sha256).toBe(
      createHash("sha256")
        .update(
          JSON.stringify({
            schemaVersion,
            bindingId,
            date: item.date,
            rows: body.rows,
          }),
        )
        .digest("hex"),
    );
  }
  const report = await (await link.day()).json();
  expect(report.rows).toEqual([
    {
      submissionId: id,
      sourceStudentId: pupil.sourceId,
      sourceClassId,
      classBasis: "single",
      submittedAt: midnight,
      firstPublishedAt: publishedAt,
      sheetCode: world.snapshot.sheetCode,
      targets: [
        {
          targetId: target.id,
          page: 1,
          questionNumber: 1,
          form: "term",
          targetKind: "concept",
          section: target.classification?.section,
          conceptId: target.classification?.conceptId,
          classificationBasis: "frozen",
          level: null,
          levelBasis: "unknown",
          label: "correct",
          origin: "rule",
          sequence: 1,
          gradedAt: publishedAt,
          reviewCause: [],
        },
      ],
    },
  ]);
  expect(JSON.stringify(report)).not.toMatch(/fixture-(student|class|verdict)/);
});

it("requires current scope and recorded identity, and withholds a class from an old epoch", async () => {
  const world = await scanWorld(local);
  const other = await scanWorld(local);
  const otherLink = await binding(other.branchId);
  const link = await binding(world.branchId);
  const pupil = await student(world, link);
  const id = await submission(world, pupil);
  await publish(world, id, pupil, link, {
    epoch: randomUUID(),
    sourceClassId: randomUUID(),
  });

  const otherSheet = await withSnapshot(world, world.snapshot, other.branchId);
  const crossBranch = await submission(world, pupil, { sheetId: otherSheet });
  await publish(world, crossBranch, pupil, link);
  const wrongStudentBranch = await student(other, link);
  const wrongStudentBinding = await student(world, otherLink);
  const currentTest = await student(world, link, true);
  for (const [candidate, recordedLink, options] of [
    [wrongStudentBranch, link, {}],
    [wrongStudentBinding, link, {}],
    [currentTest, link, {}],
    [await student(world, link), link, { isTest: true }],
    [await student(world, link), link, { basis: "legacy-unknown" }],
    [await student(world, link), link, { basis: "missing" }],
    [await student(world, link), link, { sourceId: randomUUID() }],
    [await student(world, link), otherLink, {}],
    [await student(world, link), link, { published: false }],
  ] as const) {
    await publish(
      world,
      await submission(world, candidate),
      candidate,
      recordedLink,
      options,
    );
  }
  const body = eywaConceptBlankRecordDaySchema.parse(
    await (await link.day()).json(),
  );
  expect(body.rows).toHaveLength(1);
  expect(body.rows[0]).toMatchObject({
    submissionId: id,
    classBasis: "single",
    sourceClassId: null,
  });
  await local.db.query(
    `UPDATE student SET eywa_student_id=NULL WHERE id=$1::uuid`,
    [pupil.id],
  );
  expect(await (await link.list()).json()).toMatchObject({
    days: [{ date, count: 0 }],
  });
});

it("sends slot-number review codes and changes the submission day's hash on teacher correction", async () => {
  const world = await scanWorld(local);
  const link = await binding(world.branchId);
  const pupil = await student(world, link);
  const snapshot = createScanSnapshot(
    {
      sections: [FIXTURE_BANK.ox[0].section],
      forms: [
        {
          form: "term",
          counts: { 하: 0, 중: 0, 상: 0 },
          extras: { 하: 0, 중: 1, 상: 0 },
        },
      ],
    },
    FIXTURE_BANK,
  );
  const id = await submission(world, pupil, {
    sheetId: await withSnapshot(world, snapshot),
  });
  const target = snapshot.pages[0].targets[0];
  const photoId = randomUUID();
  await local.db.query(
    `INSERT INTO concept_blank_scan_photo
       (id,submission_id,page_number,version,is_current,bucket,object_key,content_sha256,mime_type,width,height,registration,expires_at)
     VALUES ($1::uuid,$2::uuid,1,1,true,'fixture-bucket','fixture-photo-key',repeat('a',64),'image/png',90,100,
             '{"status":"uncertain"}'::jsonb,now()+interval '1 day')`,
    [photoId, id],
  );
  const reads = [randomUUID(), randomUUID()];
  for (const [i, slotId] of target.slotIds.entries()) {
    await local.db.query(
      `INSERT INTO concept_blank_scan_read (id,submission_id,photo_id,slot_id,status,text,prompt_version,requested_model)
       VALUES ($1::uuid,$2::uuid,$3::uuid,$4::text,'uncertain','fixture-private-answer','fixture-prompt','fixture-model')`,
      [reads[i], id, photoId, slotId],
    );
  }
  for (const [sequence, resolution, answer] of [
    [1, "text", "fixture-typed-answer"],
    [2, "review", ""],
  ] as const) {
    await local.db.query(
      `INSERT INTO concept_blank_scan_correction
        (id,submission_id,read_id,slot_id,resolution,text,directly_entered,teacher_actor_id,sequence)
       VALUES ($1::uuid,$2::uuid,$3::uuid,$4::text,$5::text,$6::text,true,$7::uuid,$8::int)`,
      [
        randomUUID(),
        id,
        reads[1],
        target.slotIds[1],
        resolution,
        answer,
        world.userA,
        sequence,
      ],
    );
  }
  await grade(id, target.id, { label: "review" });
  await publish(world, id, pupil, link);
  const before = await (await link.day()).json();
  expect(before.rows[0].targets[0].reviewCause).toEqual([
    { code: "read-uncertain", slotNumbers: [1] },
    { code: "marked-unsure", slotNumbers: [2] },
  ]);
  expect(JSON.stringify(before)).not.toMatch(
    /fixture-(photo|bucket|private|typed|model|prompt|verdict)/,
  );

  await grade(id, target.id, { label: "review", teacherId: world.userA });
  await local.db.query(
    `UPDATE concept_blank_scan_submission SET state='teacher-corrected' WHERE id=$1::uuid`,
    [id],
  );
  const after = await (await link.day()).json();
  expect(after.sha256).not.toBe(before.sha256);
  expect(after.rows[0].firstPublishedAt).toBe(publishedAt);
  expect(after.rows[0].targets).toEqual([
    expect.objectContaining({
      sequence: 2,
      gradedAt: "2026-12-09T03:00:00.000Z",
      origin: "teacher",
      reviewCause: [{ code: "teacher", slotNumbers: [1, 2] }],
    }),
  ]);
  expect(await (await link.list()).json()).toMatchObject({
    days: [{ date, count: 1, sha256: after.sha256 }],
  });
});

// 원장님 2026-12-07 «? 이유 저장도 진행해» — 피드의 까닭 코드도 그때 적은 값을 따른다. 교사 확인 문항(manual)은 흐린 칸에
// 가려지지 않고, «판정 응답 없음»은 채점 때 적은 값으로(그 칸이 서기 전 판정만 글로) 가른다. 읽기 표지는 계약에 없어 내보내지 않는다.
it("keeps a teacher-check code beside a blurred box and trusts the stored «unanswered» flag, without sending reader marks", async () => {
  const world = await scanWorld(local, ["recall", "term", "cloze"]);
  const link = await binding(world.branchId);
  const pupil = await student(world, link);
  const id = await submission(world, pupil);
  const pages = world.snapshot.pages;
  const numbers = new Map(
    pages.flatMap((page) => page.slots).map((slot, i) => [slot.id, i + 1]),
  );
  const at = (form: string) =>
    pages.find((page) => page.form === form)!.targets[0];
  const recall = at("recall"),
    term = at("term"),
    cloze = at("cloze");
  for (const page of pages) {
    const photoId = randomUUID();
    await local.db.query(
      `INSERT INTO concept_blank_scan_photo
         (id,submission_id,page_number,version,is_current,bucket,object_key,content_sha256,mime_type,width,height,registration,expires_at)
       VALUES ($1::uuid,$2::uuid,$3::int,1,true,'fixture-bucket',$4::text,repeat('b',64),'image/png',90,100,
               '{"status":"uncertain"}'::jsonb,now()+interval '1 day')`,
      [photoId, id, page.number, `fixture-photo-key-${photoId}`],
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
          slot.id === recall.slotIds[0] ? "uncertain" : "read",
          slot.id === recall.slotIds[0] ? '["faint"]' : "[]",
        ],
      );
  }
  const verdict = (
    targetId: string,
    origin: "rule" | "model",
    reason: string,
    missing: boolean | null,
  ) =>
    local.db.query(
      `INSERT INTO concept_blank_scan_grade
        (id,submission_id,target_id,sequence,label,reason,directly_entered,evidence,origin,prompt_version,requested_model,model_row_missing,created_at)
       VALUES ($1::uuid,$2::uuid,$3::text,1,'review',$4::text,false,'{"readIds":[],"correctionIds":[]}'::jsonb,$5::text,
               CASE WHEN $5::text='model' THEN 'fixture-prompt' END,CASE WHEN $5::text='model' THEN 'fixture-model' END,
               $6::boolean,$7::timestamptz)`,
      [randomUUID(), id, targetId, reason, origin, missing, publishedAt],
    );
  await verdict(
    recall.id,
    "rule",
    "자유 서술은 교사가 확인해야 합니다.",
    false,
  );
  await verdict(term.id, "model", "채점 응답을 확인해야 합니다.", null);
  await verdict(cloze.id, "model", "채점 응답을 확인해야 합니다.", false);
  await publish(world, id, pupil, link);
  const day = await (await link.day()).json();
  const causes = new Map(
    day.rows[0].targets.map((t: { targetId: string; reviewCause: unknown }) => [
      t.targetId,
      t.reviewCause,
    ]),
  );
  expect(causes.get(recall.id)).toEqual([
    { code: "manual", slotNumbers: recall.slotIds.map((s) => numbers.get(s)) },
    { code: "read-uncertain", slotNumbers: [numbers.get(recall.slotIds[0])] },
  ]);
  expect(causes.get(term.id)).toEqual([
    {
      code: "no-model-row",
      slotNumbers: term.slotIds.map((s) => numbers.get(s)),
    },
  ]);
  expect(causes.get(cloze.id)).toEqual([
    { code: "model", slotNumbers: cloze.slotIds.map((s) => numbers.get(s)) },
  ]);
  expect(JSON.stringify(day)).not.toMatch(
    /marks|faint|fixture-(private|prompt|model)/,
  );
  expect(eywaConceptBlankRecordDaySchema.parse(day)).toEqual(day);
});

it("reads frozen levels, exact picks and old classifications without filling levels from today's bank", async () => {
  const world = await scanWorld(local);
  const link = await binding(world.branchId);
  const [concept] = FIXTURE_BANK.concepts;
  const [figure] = FIXTURE_BANK.figures;
  const selection = {
    title: "fixture-private-title",
    sections: [concept.section, figure.section],
    forms: [
      {
        form: "recall" as const,
        counts: { 하: 1, 중: 0, 상: 0 },
        extras: { 하: 0, 중: 0, 상: 0 },
      },
      {
        form: "figure" as const,
        counts: { 하: 1, 중: 0, 상: 0 },
        extras: { 하: 0, 중: 0, 상: 0 },
      },
    ],
    pick: [
      {
        form: "recall" as const,
        blankSectionKey: concept.section,
        entryId: concept.id,
        entryKind: "concept" as const,
        level: "하" as const,
      },
      {
        form: "figure" as const,
        blankSectionKey: figure.section,
        entryId: figure.id,
        entryKind: "figure" as const,
        level: "하" as const,
      },
    ],
  };
  const snapshot = createScanSnapshot(selection, FIXTURE_BANK);
  const [recall, image] = snapshot.pages;
  delete recall.targets[0].classification;
  delete recall.targets[0].level;
  for (const target of image.targets) delete target.level;
  image.targets[0].level = figure.level;
  const pupil = await student(world, link);
  const id = await submission(world, pupil, {
    sheetId: await withSnapshot(world, snapshot),
  });
  for (const target of [...image.targets].reverse()) await grade(id, target.id);
  await grade(id, recall.targets[0].id);
  await publish(world, id, pupil, link);

  const legacySnapshot = createScanSnapshot(
    {
      sections: selection.sections,
      forms: [...world.selection.forms, selection.forms[1]],
    },
    FIXTURE_BANK,
  );
  const [legacyPage, legacyImage] = legacySnapshot.pages;
  delete legacyPage.targets[0].classification;
  delete legacyPage.targets[0].level;
  legacyPage.questions[0].sourceId = "no-longer-in-bank";
  delete legacyImage.targets[0].level;
  const other = await student(world, link);
  const otherId = await submission(world, other, {
    sheetId: await withSnapshot(world, legacySnapshot),
  });
  await grade(otherId, legacyPage.targets[0].id);
  await grade(otherId, legacyImage.targets[0].id);
  await publish(world, otherId, other, link);
  const body = eywaConceptBlankRecordDaySchema.parse(
    await (await link.day()).json(),
  );
  expect(body.rows.map((row) => row.submissionId)).toEqual(
    [id, otherId].sort(),
  );
  const issue = body.rows.find((row) => row.submissionId === id);
  expect(issue).toMatchObject({
    sheetCode: null,
    targets: [
      {
        form: "recall",
        level: "하",
        levelBasis: "picked",
        classificationBasis: "legacy-bank",
        conceptId: concept.id,
      },
      ...[...image.targets]
        .sort((a, b) => (a.id < b.id ? -1 : 1))
        .map((target) => ({
          targetId: target.id,
          form: "figure",
          level: figure.level,
          levelBasis: target.level ? "frozen" : "picked",
          conceptId: null,
        })),
    ],
  });
  expect(
    body.rows.find((row) => row.submissionId === otherId)?.targets,
  ).toMatchObject([
    {
      section: null,
      conceptId: null,
      classificationBasis: "unconfirmed",
      level: null,
      levelBasis: "unknown",
    },
    {
      targetId: legacyImage.targets[0].id,
      level: figure.level,
      levelBasis: "frozen",
    },
  ]);
  expect(JSON.stringify(body)).not.toContain("fixture-private-title");
});

it("returns errors for inactive bindings, failed confirmation, bad signatures and invalid windows", async () => {
  const world = await scanWorld(local);
  const link = await binding(world.branchId);
  const url = `${path}?bindingId=${link.config.bindingId}&from=${date}&to=${date}`;
  const max = await link.list("2026-01-01", "2026-04-30");
  expect((await max.json()).days).toHaveLength(120);
  for (const [response, code] of [
    [await link.list("2026-01-01", "2026-05-01"), "invalid_window"],
    [await link.list("2026-12-08", date), "invalid_window"],
    [await link.day("2026-02-30"), "invalid_date"],
    [await getDays(link.request(url, false)), "invalid_or_conflicting_request"],
    [
      await getDays(
        link.request(url.replace(link.config.bindingId, randomUUID())),
      ),
      "binding_mismatch",
    ],
  ] as const) {
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: { code } });
  }
  await local.db.query(
    `UPDATE eywa_binding SET enabled=false WHERE id=$1::uuid`,
    [link.config.bindingId],
  );
  for (const response of [await link.list(), await link.day()]) {
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: { code: "binding_inactive" },
    });
  }
  await local.db.query(
    `UPDATE eywa_binding SET enabled=true,lease_expires_at=NULL WHERE id=$1::uuid`,
    [link.config.bindingId],
  );
  const { EywaAccessError } = await import("@/lib/eywa/managedPolicy");
  refresh.mockRejectedValueOnce(new EywaAccessError("source_unavailable"));
  const failed = await link.list();
  expect(failed.status).toBe(503);
  expect(await failed.json()).toEqual({
    error: { code: "source_unavailable" },
  });
});
