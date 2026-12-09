// @vitest-environment node
import { afterAll, beforeAll, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import { seedWorld } from "../helpers/textbookPglite";
import { scanWorld } from "../helpers/conceptBlankScanFixture";
import {
  matchWrittenScanName,
  scanNameDistance,
  similarScanName,
  scanNameCandidates,
  saveScanWrittenName,
  changeScanStudent,
} from "@/lib/concept-blank/scan/name";
import {
  readScanPageWithName,
  normalizeWrittenScanName,
} from "@/lib/concept-blank/scan/read";
import {
  beginScanSubmission,
  getScanSubmission,
} from "@/lib/concept-blank/scan/submission";
import { scanSubmissionAccess } from "@/lib/concept-blank/scan/issuance";
let local: Awaited<ReturnType<typeof openScanTestDb>>,
  world: Awaited<ReturnType<typeof scanWorld>>;
beforeAll(async () => {
  local = await openScanTestDb();
  world = await scanWorld(local);
}, 60_000);
afterAll(async () => {
  await local?.pg.close();
});
const name = (text: string, status = "read") =>
  normalizeWrittenScanName(JSON.stringify({ written_name: { text, status } }));
it("matches exactly one normalized name, never a similar name, and never chooses on uncertainty", () => {
  const students = [
    { id: "a", name: "홍길동" },
    { id: "b", name: "홍길돈" },
  ];
  expect(
    matchWrittenScanName(name("  홍 길동 ".normalize("NFD")), students),
  ).toMatchObject({ result: "matched", studentId: "a", candidateIds: ["a"] });
  expect(
    matchWrittenScanName(name("홍길동"), [
      ...students,
      { id: "c", name: "홍길동" },
    ]),
  ).toMatchObject({ result: "ambiguous", studentId: null });
  expect(matchWrittenScanName(name("홍길똥"), students)).toMatchObject({
    result: "none",
    studentId: null,
    candidateIds: [],
  });
  expect(
    matchWrittenScanName(name("홍길동", "uncertain"), students),
  ).toMatchObject({ result: "none", studentId: null, candidateIds: ["a"] });
  expect(
    matchWrittenScanName(name("", "blank"), students).studentId,
  ).toBeNull();
  expect(
    normalizeWrittenScanName('{"written_name":{"status":"read","text":""}}'),
  ).toEqual({ status: "unreadable", text: "" });
});
it("measures name closeness by jamo — one stroke-level slip is near, a different name is not", () => {
  expect(scanNameDistance("긴재윤", "김재윤")).toBe(1);
  expect(scanNameDistance("김재운", "김재윤")).toBe(1);
  expect(scanNameDistance("김재윤", "김재윤")).toBe(0);
  expect(similarScanName("긴재윤", "김재윤A")).toBe(true);
  expect(similarScanName("긴재윤", "김재윤")).toBe(true);
  expect(similarScanName("이민", "이빈")).toBe(true);
  // 두 글자 이름은 한 획만 · 같은 이름은 «비슷함»이 아니다 · 글자 수가 다르면 다른 이름.
  expect(similarScanName("이민", "이빔")).toBe(false);
  expect(similarScanName("김재윤", "김재윤")).toBe(false);
  expect(similarScanName("김재윤", "박서준")).toBe(false);
  expect(similarScanName("김재", "김재윤")).toBe(false);
});

it("extracts the page-one name separately; later pages cannot supply identity", async () => {
  const page = world.snapshot.pages[0];
  const model = async (r: { prompt: string }) => {
    expect(r.prompt).toContain("written_name");
    expect(r.prompt).not.toContain("이름·학생 신원은 읽지 마세요");
    return JSON.stringify({
      written_name: { status: "read", text: "홍길동" },
      slots: [],
    });
  };
  const result = await readScanPageWithName(
    { page, imageDataUrl: "data:image/png;base64,YQ==" },
    model,
  );
  expect(result.writtenName).toEqual({ status: "read", text: "홍길동" });
  expect(
    (
      await readScanPageWithName(
        {
          page: { ...page, number: 2 },
          imageDataUrl: "data:image/png;base64,YQ==",
        },
        model,
      )
    ).writtenName,
  ).toBeNull();
});
it("searches the whole authorized roster, excludes other owners/branches, and retains student account ownership on mismatch", async () => {
  await local.db.query("UPDATE student SET name=$2::text WHERE id=$1::uuid", [
    world.studentA,
    "홍길동",
  ]);
  const other = await seedWorld(local.pg);
  await local.db.query("UPDATE student SET name=$2::text WHERE id=$1::uuid", [
    other.studentA,
    "홍길동",
  ]);
  const candidates = await scanNameCandidates(
    world.teacher,
    world.issued.id,
    local.db,
  );
  expect(candidates.map((s) => s.id)).toContain(world.studentA);
  expect(candidates.map((s) => s.id)).not.toContain(other.studentA);
  const { id } = await beginScanSubmission(
    world.student,
    { printedSheetId: world.issued.id, requestId: randomUUID() },
    local.db,
  );
  await local.db.transaction((tx) =>
    saveScanWrittenName(world.student, id, name("김다른"), tx),
  );
  const view = await getScanSubmission(world.teacher, id, local.db);
  expect(view.student.id).toBe(world.studentA);
  expect(view.writtenName).toMatchObject({
    text: "김다른",
    result: "mismatch",
    method: "student-account",
  });
  await expect(
    changeScanStudent(
      world.teacher,
      id,
      { studentId: other.studentA, revision: view.revision },
      local.db,
    ),
  ).rejects.toThrow();
});

it("lists an eywa student by today's enrollment in the issuer's class, not by the representative class", async () => {
  // 운영 2026-12-03: 황혜린 · 서지원의 대표 반은 허주연 선생님 반이지만 에이와 기준으로 남정화 선생님 반(BS1D)에도
  // 지금 다닌다. 남정화 선생님이 뽑은 지면의 명단에서 빠졌다.
  const binding = randomUUID(),
    otherClass = randomUUID();
  await local.db.query(
    `INSERT INTO eywa_binding(id,tenant_id,target_branch_id,source_epoch,mode,enabled,healthy,security_revision,tenant_revocation_generation,lease_expires_at,updated_at)
     VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,'active',true,true,1,1,CURRENT_TIMESTAMP + interval '1 day',CURRENT_TIMESTAMP)`,
    [binding, randomUUID(), world.branchId, randomUUID()],
  );
  await local.db.query(
    `INSERT INTO "class"(id,user_id,name,grade,difficulty_ratio,branch_id,updated_at) VALUES($1::uuid,$2::uuid,'다른 선생님 반','중1','{}',$3::uuid,CURRENT_TIMESTAMP)`,
    [otherClass, world.userB, world.branchId],
  );
  const student = async (name: string) => {
    const id = randomUUID();
    await local.db.query(
      `INSERT INTO student(id,class_id,name,eywa_binding_id,updated_at) VALUES($1::uuid,$2::uuid,$3::text,$4::uuid,CURRENT_TIMESTAMP)`,
      [id, otherClass, name, binding],
    );
    return id;
  };
  const enroll = (studentId: string, classId: string, ended = false) =>
    local.db.query(
      `INSERT INTO student_enrollment(id,binding_id,source_id,student_id,class_id,starts_on,ends_on,is_transferred)
       VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,DATE '2026-01-01',$6::date,$7::boolean)`,
      [
        randomUUID(),
        binding,
        randomUUID(),
        studentId,
        classId,
        ended ? "2026-02-01" : null,
        ended,
      ],
    );
  const current = await student("황혜린"),
    former = await student("서가은");
  await enroll(current, otherClass);
  await enroll(current, world.classA);
  await enroll(former, otherClass);
  await enroll(former, world.classA, true);
  const ids = (
    await scanNameCandidates(world.teacher, world.issued.id, local.db)
  ).map((s) => s.id);
  expect(ids).toContain(current);
  expect(ids).not.toContain(former);
  const row = (
    await scanNameCandidates(world.teacher, world.issued.id, local.db)
  ).find((s) => s.id === current);
  expect(row?.classId).toBe(world.classA);
  // 고른 뒤 제출 권한도 같은 기준이다.
  await expect(
    scanSubmissionAccess(world.teacher, world.issued.id, current, local.db),
  ).resolves.toMatchObject({ student: { id: current } });
  await expect(
    scanSubmissionAccess(world.teacher, world.issued.id, former, local.db),
  ).rejects.toThrow();
});

it("does not decide uniqueness from the first fifty picker rows", async () => {
  for (let i = 0; i < 51; i++)
    await local.db.query(
      `INSERT INTO student(id,class_id,name,updated_at) VALUES($1::uuid,$2::uuid,$3::text,CURRENT_TIMESTAMP)`,
      [randomUUID(), world.classA, i === 50 ? "홍길동" : `가학생${i}`],
    );
  const all = await scanNameCandidates(
    world.teacher,
    world.issued.id,
    local.db,
  );
  expect(all.length).toBeGreaterThan(50);
  expect(matchWrittenScanName(name("홍길동"), all).result).toBe("ambiguous");
});
