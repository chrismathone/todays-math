import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import type {
  ConceptBlankBank,
  ConceptBlankSelection,
} from "@/contracts/conceptBlank.contract";
import {
  conceptBlankPrintInputSchema,
  printRosterSchema,
  printSetupSchema,
  type ConceptBlankPrintInput,
} from "@/contracts/conceptBlankPrint.contract";
import {
  scanSnapshotSchema,
  type ScanSnapshot,
} from "@/contracts/conceptBlankScan.contract";
import {
  scanPaperArtifactSchema,
  type ScanPaperArtifact,
  type ScanIssuedLayout,
} from "@/contracts/conceptBlankScanIssued.contract";
import type { PaperIdentity } from "@/components/concept-blank/paper/PaperParts";
import { withinOwnerScope } from "@/lib/ownerScope";
import { duplicateRosterNumbers } from "../printRosterNumbers";
import type { PrintOrder } from "../printVariants";
import { buildPrintPlan, printPlanDigest } from "../printPlan";
import {
  ScanAccessError,
  scanDatabaseError,
  type ScanDatabase,
  type ScanSql,
} from "./database";
import { scanTeacher, type ScanIdentity } from "./issuance";
import { matchScanLayout } from "./layout";
import {
  lockPrintRoster,
  printClasses,
  printRoster,
  type PrintStudent,
} from "./printAccess";

import { assignedPrintEnabled } from "./printGate";
export function requireAssignedPrint(teacherId: string) {
  if (!assignedPrintEnabled(teacherId))
    throw new ScanAccessError("학생별 인쇄가 열려 있지 않습니다.", 404);
}
function requireTeacher(actor: ScanIdentity) {
  if (actor.kind !== "teacher")
    throw new ScanAccessError("교사만 학생별 인쇄를 열 수 있습니다.");
}
const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

export async function printSetup(actor: ScanIdentity, sql: ScanSql) {
  requireTeacher(actor);
  // SQL 적용 전에도 구판 화면은 추가 표를 읽지 않는다.
  if (!assignedPrintEnabled(actor.id))
    return printSetupSchema.parse({ enabled: false });
  const viewer = await scanTeacher(sql, actor.id);
  return printSetupSchema.parse({
    enabled: true,
    classes: await printClasses(sql, viewer),
  });
}

export async function readPrintRoster(
  actor: ScanIdentity,
  id: string,
  sql: ScanSql,
) {
  requireTeacher(actor);
  requireAssignedPrint(actor.id);
  const viewer = await scanTeacher(sql, actor.id);
  const roster = await printRoster(sql, viewer, z.uuid().parse(id));
  return printRosterSchema.parse({
    group: roster.group,
    students: roster.students.map(({ id, name }) => ({ id, name })),
    rosterDigest: digest(roster),
  });
}

type Copy = {
  id: string;
  ordinal: number;
  student: PrintStudent | null;
  version: number;
  identity: PaperIdentity;
};
export type PrintDraft = {
  id: string;
  selection: ConceptBlankSelection;
  bank: ConceptBlankBank;
  variants: boolean;
  versions: { id: string; order: PrintOrder }[];
  copies: Copy[];
};
type FrozenIssue = {
  snapshot: ScanSnapshot;
  layout: ScanIssuedLayout;
  artifact: ScanPaperArtifact;
};
export type RenderedPrintBatch = {
  issues: FrozenIssue[];
  copies: ScanPaperArtifact["pages"][];
};

async function confirmRoster(
  actor: ScanIdentity,
  input: ConceptBlankPrintInput,
  sql: ScanSql,
  now?: Date,
) {
  const viewer = await scanTeacher(sql, actor.id);
  const roster = await printRoster(sql, viewer, input.classId, true, now);
  const selected = new Set(input.studentIds);
  const students = roster.students.filter((person) => selected.has(person.id));
  if (
    digest(roster) !== input.rosterDigest ||
    students.length !== selected.size ||
    (input.all && students.length !== roster.students.length) ||
    students.some((row, i) => row.id !== input.studentIds[i])
  )
    throw new ScanAccessError(
      "반 명단이 바뀌었습니다. 학생을 다시 골라 주세요.",
      409,
    );
  return {
    viewer,
    group: roster.group,
    students,
    rosterNumbers: duplicateRosterNumbers(roster.students),
  };
}

/** 저장 전 범위와 자료를 대조한다. QR과 이름은 서버가 만들며 미리보기 HTML을 받지 않는다. */
export async function issuePrintBatch(
  actor: ScanIdentity,
  raw: ConceptBlankPrintInput,
  deps: {
    db: ScanDatabase;
    bank: (selection: ConceptBlankSelection) => ConceptBlankBank;
    render: (draft: PrintDraft) => Promise<RenderedPrintBatch>;
  },
) {
  requireTeacher(actor);
  requireAssignedPrint(actor.id);
  const input = conceptBlankPrintInputSchema.parse(raw),
    hash = digest(input);
  const existing = async (sql: ScanSql) => {
    const [row] = await sql.query<{
      id: string;
      request_sha256: string;
      branch_id: string | null;
    }>(
      "SELECT id,request_sha256,branch_id FROM concept_blank_print_batch WHERE user_id=$1::uuid AND request_id=$2::uuid",
      [actor.id, input.requestId],
    );
    if (!row) return null;
    if (row.request_sha256 !== hash)
      throw new ScanAccessError(
        "같은 인쇄 요청에 다른 설정을 보낼 수 없습니다.",
        409,
      );
    await authorizedPrintBatch(actor, row.id, sql);
    return { id: row.id };
  };
  await scanTeacher(deps.db, actor.id);
  const already = await existing(deps.db);
  if (already) return already;
  const { viewer, group, students, rosterNumbers } = await confirmRoster(
    actor,
    input,
    deps.db,
  );
  const { selection, variants, printName, spareCount } = input;
  const bank = deps.bank(selection);
  const plan = buildPrintPlan(selection, bank, {
    variants,
    spareCount,
    studentCount: students.length,
  });
  if ((await printPlanDigest(plan)) !== input.previewDigest)
    throw new ScanAccessError(
      "미리보기와 인쇄 문항이 달라졌습니다. 새로고침 후 확인해 주세요.",
      409,
    );
  const draft: PrintDraft = {
    id: randomUUID(),
    selection,
    bank,
    variants,
    versions: plan.versions.map((v) => ({ id: randomUUID(), order: v.order })),
    copies: Array.from({ length: students.length + spareCount }, (_, i) => {
      const student = students[i] ?? null,
        version = student && variants ? i + 1 : 1;
      return {
        id: randomUUID(),
        ordinal: i + 1,
        student,
        version,
        identity: {
          spare: !student,
          spareCount,
          ordinal: student ? i + 1 : i + 1 - students.length,
          className: group.name,
          name: printName ? student?.name : undefined,
          version: variants ? version : undefined,
        },
      };
    }),
  };
  const result = await deps.render(draft);
  if (
    result.copies.length !== draft.copies.length ||
    result.issues.length !== draft.versions.length
  )
    throw new Error("발행 묶음의 부수가 맞지 않습니다.");
  // 순서가 달라질 수 있는 jsonb는 쓰기·읽기 모두 같은 계약을 거친 뒤 지문을 낸다.
  const sheets = result.issues.map((v, i) => {
    const snapshot = scanSnapshotSchema.parse(v.snapshot);
    const layout = matchScanLayout(snapshot, {
      ...v.layout,
      printBatchId: draft.id,
    });
    const artifact = scanPaperArtifactSchema.parse(v.artifact);
    const planned = plan.versions[i];
    if (
      JSON.stringify(selection) !== JSON.stringify(snapshot.selection) ||
      snapshot.pageCount !== planned.studentPages ||
      artifact.pages.length !== planned.studentPages + planned.keyPages ||
      artifact.pages.length !== layout.pages.length ||
      artifact.pages.some(
        (p, idx) =>
          p.part !== layout.pages[idx].part ||
          p.number !== layout.pages[idx].number,
      )
    )
      throw new Error("발행 문항과 인쇄 자료가 다릅니다.");
    return {
      id: draft.versions[i].id,
      request_id: randomUUID(),
      print_version: i + 1,
      sheet_code: snapshot.sheetCode,
      snapshot,
      layout,
      render_artifact: artifact,
      artifact_sha256: digest(artifact),
    };
  });
  const copies = draft.copies.map(({ id, version, ordinal, student }, i) => {
    const sheet = sheets[version - 1];
    const pages = scanPaperArtifactSchema.shape.pages.parse(result.copies[i]);
    if (
      pages.length !== sheet.snapshot.pageCount ||
      pages.some((p, n) => p.part !== "student" || p.number !== n + 1)
    )
      throw new Error("학생지의 쪽을 확인해야 합니다.");
    return {
      id,
      printed_sheet_id: sheet.id,
      ordinal,
      kind: student ? "assigned" : "spare",
      student_id: student?.id ?? null,
      student_name: student?.name ?? null,
      roster_ordinal: student ? (rosterNumbers.get(student.id) ?? null) : null,
      enrollment_id: student?.enrollmentId ?? null,
      student_pages: pages,
      pages_sha256: digest(pages),
    };
  });
  const storedSheets = JSON.stringify(sheets),
    storedCopies = JSON.stringify(copies);
  return deps.db
    .transaction(async (tx) => {
      // 조판과 글꼴 적재를 마친 다음에만 잠근다. void를 직접 반환하면 Prisma 6이 거절한다.
      await tx.query(
        "SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtextextended($1::text,0))",
        ["cb-print:" + actor.id + ":" + input.requestId],
      );
      requireAssignedPrint(actor.id);
      const prior = await existing(tx);
      if (prior) return prior;
      const now = await lockPrintRoster(
        tx,
        actor.id,
        input.classId,
        input.studentIds,
      );
      const current = await confirmRoster(actor, input, tx, now).catch(
        (error: unknown) => {
          if (error instanceof ScanAccessError && error.status === 403)
            throw new ScanAccessError(
              "운영 반이나 담당 권한이 바뀌었습니다. 다시 확인해 주세요.",
              409,
            );
          throw error;
        },
      );
      if (current.viewer.branchId !== viewer.branchId)
        throw new ScanAccessError(
          "소속 지점이 바뀌었습니다. 다시 확인해 주세요.",
          409,
        );
      await tx.query(
        `INSERT INTO concept_blank_print_batch(id,user_id,branch_id,class_id,class_name,request_id,request_sha256,student_count,spare_count,variants,print_name)
     VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::text,$6::uuid,$7::text,$8::int,$9::int,$10::boolean,$11::boolean)`,
        [
          draft.id,
          actor.id,
          viewer.branchId ?? null,
          group.id,
          group.name,
          input.requestId,
          hash,
          students.length,
          spareCount,
          variants,
          printName,
        ],
      );
      await tx.query(
        `INSERT INTO concept_blank_printed_sheet(id,user_id,created_by,branch_id,request_id,sheet_code,snapshot,layout,render_artifact,artifact_sha256,print_batch_id,print_version)
     SELECT x.id,$2::uuid,$2::uuid,$3::uuid,x.request_id,x.sheet_code,x.snapshot,x.layout,x.render_artifact,x.artifact_sha256,$1::uuid,x.print_version
     FROM jsonb_to_recordset($4::jsonb) AS x(id uuid,request_id uuid,sheet_code text,snapshot jsonb,layout jsonb,render_artifact jsonb,artifact_sha256 text,print_version integer)`,
        [draft.id, actor.id, viewer.branchId ?? null, storedSheets],
      );
      await tx.query(
        `INSERT INTO concept_blank_print_assignment(id,batch_id,printed_sheet_id,ordinal,kind,student_id,student_name,roster_ordinal,enrollment_id,student_pages,pages_sha256)
     SELECT x.id,$1::uuid,x.printed_sheet_id,x.ordinal,x.kind,x.student_id,x.student_name,x.roster_ordinal,x.enrollment_id,x.student_pages,x.pages_sha256
     FROM jsonb_to_recordset($2::jsonb) AS x(id uuid,printed_sheet_id uuid,ordinal integer,kind text,student_id uuid,student_name text,roster_ordinal integer,enrollment_id uuid,student_pages jsonb,pages_sha256 text)`,
        [draft.id, storedCopies],
      );
      return { id: draft.id };
    })
    .catch(scanDatabaseError);
}

type PrintBatchRow = {
  id: string;
  user_id: string;
  branch_id: string | null;
  class_id: string;
  class_name: string;
  student_count: number;
  spare_count: number;
  variants: boolean;
  print_name: boolean;
  created_at: Date;
};
export async function authorizedPrintBatch(
  actor: ScanIdentity,
  batchId: string,
  sql: ScanSql,
) {
  requireTeacher(actor);
  const viewer = await scanTeacher(sql, actor.id);
  const [batch] = await sql.query<PrintBatchRow>(
    `SELECT id,user_id,branch_id,class_id,class_name,student_count,spare_count,variants,print_name,created_at
    FROM concept_blank_print_batch WHERE id=$1::uuid`,
    [z.uuidv4().parse(batchId)],
  );
  if (!batch || !withinOwnerScope(viewer, batch.user_id, batch.branch_id))
    throw new ScanAccessError("인쇄 묶음을 열 권한이 없습니다.");
  const issuer =
    viewer.id === batch.user_id
      ? viewer
      : await scanTeacher(sql, batch.user_id);
  if (!withinOwnerScope(issuer, batch.user_id, batch.branch_id))
    throw new ScanAccessError("발행 교사의 지점을 확인해 주세요.");
  const current = await printRoster(sql, viewer, batch.class_id, false);
  const visible = new Set(current.students.map((s) => s.id));
  if (issuer.id !== viewer.id) {
    const roster = await printRoster(sql, issuer, batch.class_id, false);
    const allowed = new Set(roster.students.map((s) => s.id));
    for (const id of visible) if (!allowed.has(id)) visible.delete(id);
  }
  return { batch, visible };
}

/** 스위치와 오늘의 은행에 기대지 않고 당시 인쇄 자료를 그대로 다시 보낸다. */
export async function readPrintBatch(
  actor: ScanIdentity,
  batchId: string,
  part: "both" | "student" | "key",
  sql: ScanSql,
  ordinal?: number,
) {
  const { batch, visible } = await authorizedPrintBatch(actor, batchId, sql);
  const copies = await sql.query<{
    ordinal: number;
    student_id: string | null;
    student_pages: unknown;
    pages_sha256: string;
  }>(
    `
  SELECT ordinal,student_id,student_pages,pages_sha256 FROM concept_blank_print_assignment
  WHERE batch_id=$1::uuid AND ($2::int IS NULL OR ordinal=$2::int) ORDER BY ordinal`,
    [batch.id, ordinal ?? null],
  );
  if (
    copies.length !== (ordinal ? 1 : batch.student_count + batch.spare_count) ||
    copies.some((c) => c.student_id && !visible.has(c.student_id))
  )
    throw new ScanAccessError(
      "지금 담당하는 학생의 지면만 다시 인쇄할 수 있습니다.",
    );
  const sheets = await sql.query<{
    render_artifact: unknown;
    artifact_sha256: string;
  }>(
    `
  SELECT p.render_artifact,p.artifact_sha256 FROM concept_blank_printed_sheet p
  WHERE p.print_batch_id=$1::uuid AND ($2::int IS NULL OR EXISTS(
    SELECT 1 FROM concept_blank_print_assignment a WHERE a.printed_sheet_id=p.id AND a.ordinal=$2::int
  )) ORDER BY p.print_version`,
    [batch.id, ordinal ?? null],
  );
  if (sheets.length !== (batch.variants && !ordinal ? batch.student_count : 1))
    throw new ScanAccessError("저장한 문제 묶음을 확인해 주세요.", 409);
  const artifacts = sheets.map((row) => {
    const artifact = scanPaperArtifactSchema.parse(row.render_artifact);
    if (digest(artifact) !== row.artifact_sha256)
      throw new ScanAccessError("저장한 지면의 지문이 다릅니다.", 409);
    return artifact;
  });
  const student =
    part === "key"
      ? []
      : copies.flatMap((row) => {
          const pages = scanPaperArtifactSchema.shape.pages.parse(
            row.student_pages,
          );
          if (
            digest(pages) !== row.pages_sha256 ||
            pages.some((p) => p.part !== "student")
          )
            throw new ScanAccessError("저장한 학생지의 지문이 다릅니다.", 409);
          return pages;
        });
  const key =
    part === "student"
      ? []
      : artifacts.flatMap((a) => a.pages.filter((p) => p.part === "key"));
  return scanPaperArtifactSchema.parse({
    ...artifacts[0],
    pages: [...student, ...key],
  });
}
