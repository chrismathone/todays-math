// @vitest-environment node
import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, afterEach, it, expect, vi } from "vitest";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import { saveTestScanPhoto } from "../helpers/conceptBlankAssignment";
import { scanWorld } from "../helpers/conceptBlankScanFixture";
import { printBank, printSelection } from "../helpers/conceptBlankPrintPaper";
import { buildPrintPlan, printPlanDigest } from "@/lib/concept-blank/printPlan";
import {
  issuePrintBatch,
  printSetup,
  readPrintRoster,
  readPrintBatch,
} from "@/lib/concept-blank/scan/printBatch";
import { renderDraft as render } from "../helpers/conceptBlankPrintDraft";
import {
  listPrintHistory,
  readPrintRecords,
} from "@/lib/concept-blank/scan/printRecords";
import { getScanAssignmentView } from "@/lib/concept-blank/scan/issuance";
import { beginScanSubmission } from "@/lib/concept-blank/scan/submission";
import type { ConceptBlankPrintInput } from "@/contracts/conceptBlankPrint.contract";

let l: Awaited<ReturnType<typeof openScanTestDb>>;
let w: Awaited<ReturnType<typeof scanWorld>>;
const extra = randomUUID();
const switchName = "CONCEPT_BLANK_ASSIGNED_PRINT";
beforeAll(async () => {
  l = await openScanTestDb();
  w = await scanWorld(l);
  await l.db.query("UPDATE \"class\" SET name='솔빛반' WHERE id=$1::uuid", [
    w.classA,
  ]);
  await l.db.query("UPDATE student SET name='강하린' WHERE id=$1::uuid", [
    w.studentA,
  ]);
  await l.db.query(
    "INSERT INTO student(id,class_id,name,updated_at) VALUES($1::uuid,$2::uuid,'나도윤',CURRENT_TIMESTAMP)",
    [extra, w.classA],
  );
}, 60000);
afterEach(() => vi.unstubAllEnvs());
afterAll(async () => l?.pg.close());
async function input(
  variants = false,
  spareCount = 1,
): Promise<ConceptBlankPrintInput> {
  const roster = await readPrintRoster(w.teacher, w.classA, l.db);
  expect(roster.students.map((x) => x.name)).toEqual(["강하린", "나도윤"]);
  const plan = buildPrintPlan(printSelection, printBank, {
    studentCount: roster.students.length,
    spareCount,
    variants,
  });
  return {
    requestId: randomUUID(),
    classId: w.classA,
    selection: printSelection,
    studentIds: roster.students.map((x) => x.id),
    rosterDigest: roster.rosterDigest,
    all: true,
    previewDigest: await printPlanDigest(plan),
    variants,
    spareCount,
    printName: true,
  };
}
const deps = () => ({ db: l.db, bank: () => printBank, render });
const count = async () =>
  (
    await l.db.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM concept_blank_print_batch",
    )
  )[0].n;
it("설정이 없거나 on 이 아니면 쓰기·명단을 막고 기존 인쇄·촬영은 열어 둔다", async () => {
  const writer = vi.fn(render);
  for (const value of [undefined, "off", "ON", "true"]) {
    vi.stubEnv(switchName, value);
    expect(await printSetup(w.teacher, l.db)).toEqual({ enabled: false });
    await expect(
      issuePrintBatch(w.teacher, {} as ConceptBlankPrintInput, {
        ...deps(),
        render: writer,
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      readPrintRoster(w.teacher, w.classA, l.db),
    ).rejects.toMatchObject({ status: 404 });
  }
  expect(writer).not.toHaveBeenCalled();
});
it("확인한 학생·반·은행을 다시 검증하고 학생·타 교사·중복 요청을 거절한다", async () => {
  vi.stubEnv(switchName, "on");
  const data = await input();
  const writer = vi.fn(render);
  for (const change of [
    { rosterDigest: "d".repeat(64) },
    { previewDigest: "d".repeat(64) },
    { studentIds: [extra] },
    { studentIds: [w.studentA, randomUUID()] },
  ])
    await expect(
      issuePrintBatch(
        w.teacher,
        { ...data, ...change },
        { ...deps(), render: writer },
      ),
    ).rejects.toMatchObject({ status: 409 });
  for (const actor of [w.student, { kind: "teacher" as const, id: w.userB }]) {
    await expect(
      issuePrintBatch(actor, data, { ...deps(), render: writer }),
    ).rejects.toMatchObject({ status: 403 });
  }
  expect(writer).not.toHaveBeenCalled();
});
it("목록 안 교사만 한 번 발행하고 같은 QR은 목록을 닫아도 다시 인쇄한다", async () => {
  vi.stubEnv(switchName, w.userA);
  const initial = await count(),
    data = await input();
  const writer = vi.fn(render);
  const args = { ...deps(), render: writer };
  await expect(
    issuePrintBatch({ kind: "teacher", id: w.userB }, data, args),
  ).rejects.toMatchObject({ status: 404 });
  expect(writer).not.toHaveBeenCalled();
  const [receipt, second] = await Promise.all([
    issuePrintBatch(w.teacher, data, args),
    issuePrintBatch(w.teacher, data, args),
  ]);
  expect(receipt.id === second.id).toBe(true);
  expect(await count()).toBe(initial + 1);
  writer.mockClear();
  expect((await issuePrintBatch(w.teacher, data, args)).id === receipt.id).toBe(
    true,
  );
  expect(writer).not.toHaveBeenCalled();
  await expect(
    issuePrintBatch(w.teacher, { ...data, printName: false }, args),
  ).rejects.toMatchObject({ status: 409 });
  const history = await listPrintHistory(w.teacher, l.db, "솔빛", 0);
  expect(history.items.some((item) => item.id === receipt.id)).toBe(true);
  const overview = await readPrintRecords(w.teacher, receipt.id, l.db);
  expect(overview.rows).toHaveLength(2);
  expect(overview.rows.every((r) => !r.record)).toBe(true);
  const original = await readPrintBatch(w.teacher, receipt.id, "both", l.db);
  expect(original.pages.map((x) => x.part)).toEqual([
    ...Array(6).fill("student"),
    "key",
  ]);
  const urls = original.pages.flatMap(
    (x) => x.html.match(/data-url="[^"]+"/g) ?? [],
  );
  expect(new Set(urls).size).toBe(6);
  for (const url of urls)
    expect(
      !/강하린|나도윤|솔빛/.test(url) &&
        !url.includes(extra) &&
        !url.includes(w.studentA),
    ).toBe(true);
  vi.stubEnv(switchName, undefined);
  const reprint = await readPrintBatch(w.teacher, receipt.id, "both", l.db);
  expect(JSON.stringify(original) === JSON.stringify(reprint)).toBe(true);
  expect(
    (await readPrintBatch(w.teacher, receipt.id, "student", l.db, 2)).pages
      .length,
  ).toBe(2);
  for (const actor of [w.student, { kind: "teacher" as const, id: w.userB }])
    await expect(
      readPrintBatch(actor, receipt.id, "both", l.db),
    ).rejects.toMatchObject({ status: 403 });
}, 30000);
it("학생별 다른 두 문제와 첫 묶음의 여분을 저장하고 채점표에 학생 정보가 없다", async () => {
  vi.stubEnv(switchName, "on");
  const data = { ...(await input(true, 2)), printName: false };
  const { id } = await issuePrintBatch(w.teacher, data, deps());
  const rows = await l.db.query<{ id: string; v: number; sheet: string }>(
    `SELECT a.id,p.print_version AS v,p.id AS sheet FROM concept_blank_print_assignment a JOIN concept_blank_printed_sheet p ON p.id=a.printed_sheet_id WHERE a.batch_id=$1::uuid ORDER BY a.ordinal`,
    [id],
  );
  expect(rows.map((x) => x.v)).toEqual([1, 2, 1, 1]);
  const keys = await readPrintBatch(w.teacher, id, "key", l.db);
  expect(keys.pages.length).toBe(2);
  expect(
    keys.pages.every(
      (x) => !/data-cb-issued-qr|강하린|나도윤|솔빛반/.test(x.html),
    ),
  ).toBe(true);
  const pages = await readPrintBatch(w.teacher, id, "student", l.db);
  expect(pages.pages.every((x) => !/강하린|나도윤/.test(x.html))).toBe(true);
  expect(
    (await getScanAssignmentView(w.teacher, rows[1].id, l.db)).students[0]
      .id === extra,
  ).toBe(true);
  // 본인 지면을 제출하지 않았다면 첫 묶음 여분에 직접 다시 작성할 수 있다. 다른 문제로 바꾸어 채점하지 않는다.
  const student = { kind: "student" as const, id: extra };
  const started = await beginScanSubmission(
    student,
    {
      printedSheetId: rows[2].sheet,
      assignmentId: rows[2].id,
      requestId: randomUUID(),
    },
    l.db,
  );
  expect(!!started.id).toBe(true);
  await saveTestScanPhoto(l.db, started.id);
  const records = await readPrintRecords(w.teacher, id, l.db);
  expect(
    records.rows.map((r) => [r.name, r.ordinal, r.spare, !!r.record]),
  ).toEqual([
    ["강하린", 1, false, false],
    ["나도윤", 2, true, true],
  ]);
  expect(records.rows[1].record?.studentLinkMethod).toBeUndefined();
  expect(JSON.stringify(records).includes(rows[2].id)).toBe(false);
  await expect(
    beginScanSubmission(
      student,
      {
        printedSheetId: rows[1].sheet,
        assignmentId: rows[1].id,
        requestId: randomUUID(),
      },
      l.db,
    ),
  ).rejects.toMatchObject({ status: 409 });
}, 30000);
it("조판 중 명단이 달라지거나 마지막 배정 저장에 실패하면 묶음·발행·배정 모두 남기지 않는다", async () => {
  vi.stubEnv(switchName, "on");
  const initial = await count(),
    data = await input();
  await expect(
    issuePrintBatch(w.teacher, data, {
      ...deps(),
      render: async (draft) => {
        const product = await render(draft);
        await l.db.query(
          "UPDATE student SET name='바뀐 이름' WHERE id=$1::uuid",
          [extra],
        );
        return product;
      },
    }),
  ).rejects.toMatchObject({ status: 409 });
  await l.db.query("UPDATE student SET name='나도윤' WHERE id=$1::uuid", [
    extra,
  ]);
  expect(await count()).toBe(initial);
  await l.pg.exec(
    "CREATE FUNCTION refuse_spare() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.kind='spare' THEN RAISE EXCEPTION '시험용 중단'; END IF; RETURN NEW; END $$; CREATE TRIGGER stop_spare BEFORE INSERT ON concept_blank_print_assignment FOR EACH ROW EXECUTE FUNCTION refuse_spare();",
  );
  try {
    await expect(issuePrintBatch(w.teacher, data, deps())).rejects.toThrow(
      "시험용 중단",
    );
    expect(await count()).toBe(initial);
  } finally {
    await l.pg.exec(
      "DROP TRIGGER stop_spare ON concept_blank_print_assignment;DROP FUNCTION refuse_spare()",
    );
  }
}, 30000);
it("같은 반 동명이인을 일부만 골라도 배정 번호와 발행 당시 명단 순번을 각각 보존한다", async () => {
  vi.stubEnv(switchName, "on");
  const { teacher, classA } = await scanWorld(l);
  await l.db.query("UPDATE student SET name='가예진' WHERE class_id=$1::uuid", [
    classA,
  ]);
  await l.db.query(
    "INSERT INTO student(id,class_id,name,updated_at) VALUES($1::uuid,$3::uuid,'강하린',now()),($2::uuid,$3::uuid,'강하린',now())",
    [randomUUID(), randomUUID(), classA],
  );
  const roster = await readPrintRoster(teacher, classA, l.db);
  const names = roster.students.slice(1);
  expect(names.map((p) => p.name)).toEqual(["강하린", "강하린"]);
  const receipt = await issuePrintBatch(
    teacher,
    {
      ...(await input()),
      classId: classA,
      all: false,
      printName: false,
      studentIds: names.map((p) => p.id),
      rosterDigest: roster.rosterDigest,
    },
    deps(),
  );
  const rows = await l.db.query<{ id: string }>(
    `SELECT id FROM concept_blank_print_assignment WHERE batch_id=$1::uuid ORDER BY ordinal`,
    [receipt.id],
  );
  await l.db.query("UPDATE student SET name='하루' WHERE id=$1::uuid", [
    roster.students[0].id,
  ]);
  for (const [i, student] of names.entries()) {
    const issue = await getScanAssignmentView(teacher, rows[i].id, l.db);
    expect(issue.students[0].id).toBe(student.id);
    expect(issue.assignment).toMatchObject({
      ordinal: i + 1,
      rosterOrdinal: i + 2,
    });
    const own = await getScanAssignmentView(
      { kind: "student", id: student.id },
      rows[i].id,
      l.db,
    );
    expect(own.assignment).not.toHaveProperty("rosterOrdinal");
  }
  const spare = await getScanAssignmentView(teacher, rows[2].id, l.db);
  expect(spare.assignment).not.toHaveProperty("rosterOrdinal");
  const paper = await readPrintBatch(teacher, receipt.id, "student", l.db);
  expect(
    paper.pages.every(
      (p) => !p.html.includes("강하린") && !p.html.includes("명단 "),
    ),
  ).toBe(true);
}, 30000);
