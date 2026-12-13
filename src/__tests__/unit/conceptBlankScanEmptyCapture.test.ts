// @vitest-environment node
import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, expect, it, vi } from "vitest";
import QRCode from "qrcode";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import {
  assignmentWorld,
  saveTestScanPhoto,
} from "../helpers/conceptBlankAssignment";
import {
  beginScanSubmission,
  loadScanSubmission,
  getScanSubmission,
  cancelEmptyAssignedSubmission,
} from "@/lib/concept-blank/scan/submission";
import {
  startScanNameCapture,
  runScanNameCapture,
  chooseScanNameStudent,
  getScanNameCapture,
} from "@/lib/concept-blank/scan/nameCapture";
import { scanConfig, type ScanModel } from "@/lib/concept-blank/scan/model";
import type { ScanPhotoStorage } from "@/lib/concept-blank/scan/storage.server";
import { scanDestination } from "@/lib/concept-blank/scan/navigation";
vi.mock("@/lib/concept-blank/scan/flatten.server", async (original) =>
  (await import("../helpers/scanMatchedPrepare")).matchedPrepare(
    await original(),
  ),
);
let local: Awaited<ReturnType<typeof openScanTestDb>>;
beforeAll(async () => {
  local = await openScanTestDb();
}, 30000);
afterAll(async () => local.pg.close());
const busyCapture = {
  status: 409,
  message: "다른 화면에서 이 학생의 답안을 찍고 있습니다.",
};
async function lastActivity(id: string, minutes = 16) {
  await local.db.query(
    "UPDATE concept_blank_scan_submission SET updated_at=clock_timestamp() - ($2::int * interval '1 minute') WHERE id=$1::uuid",
    [id, minutes],
  );
}
async function example() {
  const w = await assignmentWorld(local);
  const start = (
    id = w.assigned,
    actor: typeof w.teacher | typeof w.student = w.teacher,
  ) =>
    beginScanSubmission(
      actor,
      { printedSheetId: w.sheet, assignmentId: id, requestId: randomUUID() },
      local.db,
    );
  const rows = () =>
    local.db.query(
      `SELECT id,assignment_id AS copy,student_id AS student FROM concept_blank_scan_submission WHERE print_batch_id=$1::uuid`,
      [w.batch],
    );
  return { ...w, rows, start };
}
it("같은 교사의 같은 배정지에서만 사진 없는 촬영을 취소한다", async () => {
  const w = await example(),
    { id } = await w.start();
  const cancel = (teacher = w.teacher.id, assignment = w.assigned) =>
    cancelEmptyAssignedSubmission(
      { kind: "teacher", id: teacher },
      id,
      assignment,
      local.db,
    );
  await local.db.query(
    "UPDATE \"user\" SET is_admin=true,branch_role='manager' WHERE id=$1::uuid",
    [w.userB],
  );
  const manager = await loadScanSubmission(
    { kind: "teacher", id: w.userB },
    id,
    local.db,
  );
  expect(manager.row.id).toBe(id);
  await expect(cancel(w.userB)).rejects.toMatchObject({ status: 403 });
  await expect(cancel(w.userA, w.spare)).rejects.toMatchObject({ status: 403 });
  await expect(
    cancelEmptyAssignedSubmission(w.student, id, w.assigned, local.db),
  ).rejects.toMatchObject({ status: 403 });
  expect(await w.rows()).toHaveLength(1);
  expect(await cancel()).toEqual({ id });
  expect(await w.rows()).toEqual([]);
  expect((await w.start()).id).not.toBe(id);
});
it("같은 부는 만료 시각이 지나도 요청자나 번호가 달라지면 원래 제출과 촬영자를 유지한다", async () => {
  const w = await example();
  const request = {
    printedSheetId: w.sheet,
    assignmentId: w.assigned,
    requestId: randomUUID(),
  };
  const original = await beginScanSubmission(w.teacher, request, local.db);
  expect(await beginScanSubmission(w.teacher, request, local.db)).toEqual(
    original,
  );
  await lastActivity(original.id);
  const next = await w.start(w.assigned, w.student);
  expect(next.id).toBe(original.id);
  expect(
    (await loadScanSubmission(w.teacher, next.id, local.db)).row
      .captured_teacher_id,
  ).toBe(w.teacher.id);
  await expect(w.start(w.spare, w.student)).rejects.toMatchObject(busyCapture);
  expect(await w.rows()).toEqual([
    { id: next.id, copy: w.assigned, student: w.studentA },
  ]);
  expect(
    await cancelEmptyAssignedSubmission(
      w.teacher,
      next.id,
      w.assigned,
      local.db,
    ),
  ).toEqual(original);
});
it("배정지의 마지막 활동이 15분 넘게 지난 뒤에만 여분을 새로 연다", async () => {
  const w = await example(),
    first = await w.start();
  await lastActivity(first.id, 14);
  await expect(w.start(w.spare, w.student)).rejects.toMatchObject(busyCapture);
  await lastActivity(first.id);
  expect((await getScanSubmission(w.teacher, first.id, local.db)).id).toBe(
    first.id,
  );
  await expect(w.start(w.spare, w.student)).rejects.toMatchObject(busyCapture);
  await lastActivity(first.id);
  const spare = await w.start(w.spare, w.student);
  expect(spare.id).not.toBe(first.id);
  expect(await w.rows()).toEqual([
    { id: spare.id, copy: w.spare, student: w.studentA },
  ]);
  await expect(
    w.start(w.spare, { kind: "student", id: w.other }),
  ).rejects.toMatchObject(busyCapture);
  expect(await w.rows()).toEqual([
    { id: spare.id, copy: w.spare, student: w.studentA },
  ]);
});
it("학생 본인이 연 빈 제출을 교사가 명시적으로 지우지 못한다", async () => {
  const w = await example(),
    { id } = await w.start(w.assigned, w.student);
  await expect(
    cancelEmptyAssignedSubmission(w.teacher, id, w.assigned, local.db),
  ).rejects.toMatchObject({ status: 403 });
  expect(await w.rows()).toHaveLength(1);
});
it.each([true, false])(
  "현재 사진과 교체된 사진을 모두 보존한다 · 현재 표시 %s",
  async (current) => {
    const w = await example(),
      first = await w.start();
    await saveTestScanPhoto(local.db, first.id, current);
    await lastActivity(first.id);
    await expect(w.start(w.spare, w.student)).rejects.toMatchObject(
      busyCapture,
    );
    await expect(
      cancelEmptyAssignedSubmission(w.teacher, first.id, w.assigned, local.db),
    ).rejects.toMatchObject({ status: 409 });
    expect(await w.rows()).toEqual([
      { id: first.id, copy: w.assigned, student: w.studentA },
    ]);
    expect(await w.start()).toEqual(first);
  },
);
it.each([
  "만료 후 일치",
  "만료 후 직접 선택",
  "진행 중 일치",
  "진행 중 직접 선택",
  "기존 사진",
])("여분을 이름으로 읽어 새로 받는다 · %s", async (mode) => {
  const w = await example(),
    first = await w.start();
  if (mode === "기존 사진") await saveTestScanPhoto(local.db, first.id);
  if (!mode.startsWith("진행 중")) await lastActivity(first.id);
  const origin = "https://example.test";
  const imageDataUrl = await QRCode.toDataURL(
    origin + scanDestination({ a: w.spare, page: 1, part: "student" }),
    { width: 700 },
  );
  const data = new Map<string, Buffer>();
  const storage: ScanPhotoStorage = {
    bucket: "test",
    upload: async (k, b) => {
      data.set(k, Buffer.from(b));
    },
    read: async (k) => data.get(k)!,
    remove: async (k) => {
      data.delete(k);
    },
    signedUrl: async () => "https://example.test/photo",
  };
  const model: ScanModel = async (r) =>
    JSON.stringify({
      written_name: mode.endsWith("직접 선택")
        ? { text: "", status: "blank" }
        : { text: "강하린", status: "read" },
      slots: JSON.parse(r.prompt.split("\n").at(-1)!).slots.map(
        (s: { id: string }) => ({ id: s.id, text: "", status: "blank" }),
      ),
    });
  const job = await startScanNameCapture(
    w.teacher,
    {
      printedSheetId: w.sheet,
      assignmentId: w.spare,
      requestId: randomUUID(),
      imageDataUrl,
    },
    { db: local.db, storage, origin },
  );
  await runScanNameCapture(
    { id: job.id, jobId: job.jobId! },
    { db: local.db, storage, config: scanConfig({}), model: () => model },
  );
  const capture = await getScanNameCapture(w.teacher, job.id, local.db);
  if (mode.startsWith("진행 중")) {
    expect(capture.submissionId).toBeNull();
    expect(capture.writtenName).not.toBeNull();
    if (mode.endsWith("일치"))
      expect(capture.lastError).toBe(busyCapture.message);
    await expect(
      chooseScanNameStudent(w.teacher, job.id, w.studentA, local.db),
    ).rejects.toMatchObject(busyCapture);
    expect(await w.rows()).toEqual([
      { id: first.id, copy: w.assigned, student: w.studentA },
    ]);
    await lastActivity(first.id);
    expect(
      await chooseScanNameStudent(w.teacher, job.id, w.studentA, local.db),
    ).toEqual({ id: job.id });
    expect(await w.rows()).toEqual([
      { id: job.id, copy: w.spare, student: w.studentA },
    ]);
    return;
  }
  if (mode === "기존 사진") {
    expect(capture.lastError).toBe(busyCapture.message);
    expect(capture.submissionId).toBeNull();
    await expect(
      chooseScanNameStudent(w.teacher, job.id, w.studentA, local.db),
    ).rejects.toMatchObject(busyCapture);
    expect(await w.rows()).toEqual([
      { id: first.id, copy: w.assigned, student: w.studentA },
    ]);
    return;
  }
  expect(capture.lastError).toBeNull();
  if (mode.endsWith("직접 선택")) {
    expect(capture.submissionId).toBeNull();
    await chooseScanNameStudent(w.teacher, job.id, w.studentA, local.db);
  } else expect(capture.submissionId).toBe(job.id);
  expect(await w.rows()).toEqual([
    { id: job.id, copy: w.spare, student: w.studentA },
  ]);
  expect(
    await local.db.query(
      "SELECT 1 FROM concept_blank_scan_photo WHERE submission_id=$1::uuid",
      [job.id],
    ),
  ).toHaveLength(1);
});

it("취소한 요청 번호를 옛 지면이나 이름 촬영에 다시 사용해도 제출을 만들지 않는다", async () => {
  const w = await example(),
    requestId = randomUUID();
  const start = await beginScanSubmission(
    w.teacher,
    { printedSheetId: w.sheet, assignmentId: w.assigned, requestId },
    local.db,
  );
  await cancelEmptyAssignedSubmission(
    w.teacher,
    start.id,
    w.assigned,
    local.db,
  );
  const args = { printedSheetId: w.issued.id, requestId };
  await expect(
    beginScanSubmission(w.student, args, local.db),
  ).rejects.toMatchObject({ status: 409 });
  const unreachable = async () => {
    throw Error("저장소 접근 금지");
  };
  const origin = "https://example.test";
  const imageDataUrl = await QRCode.toDataURL(
    origin + scanDestination({ p: w.issued.id, page: 1, part: "student" }),
    { width: 700 },
  );
  const storage = {
    bucket: "test",
    upload: unreachable,
    read: unreachable,
    remove: unreachable,
    signedUrl: unreachable,
  };
  for (const page of [
    args,
    { printedSheetId: w.sheet, assignmentId: w.spare, requestId },
  ]) {
    await expect(
      startScanNameCapture(
        w.teacher,
        { ...page, imageDataUrl },
        { db: local.db, storage, origin },
      ),
    ).rejects.toMatchObject({ status: 409 });
  }
  expect(await w.rows()).toEqual([]);
});
