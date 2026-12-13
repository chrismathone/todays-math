// @vitest-environment node
import { randomUUID } from "node:crypto";
import { expect, it, vi } from "vitest";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import { scanWorld } from "../helpers/conceptBlankScanFixture";
import { renderDraft } from "../helpers/conceptBlankPrintDraft";
import { getConceptBlankGradeBank } from "@/lib/concept-blank/bank/runtime";
import {
  buildPrintPlan,
  printedQuestions,
  printPlanDigest,
} from "@/lib/concept-blank/printPlan";
import {
  issuePrintBatch,
  readPrintRoster,
} from "@/lib/concept-blank/scan/printBatch";
import type { ConceptBlankSelection } from "@/contracts/conceptBlank.contract";
import type { ScanSnapshot } from "@/contracts/conceptBlankScan.contract";
import { conceptSupportsForm, termPrompt } from "@/lib/concept-blank/questions";

const bank = getConceptBlankGradeBank("초5");
const section = bank.concepts.find((c) =>
  c.section.split("::")[2].startsWith("1-4-3 "),
)!.section;
const terms = bank.concepts.filter(
  (c) =>
    c.section === section && c.level === "하" && conceptSupportsForm(c, "term"),
);
const selection: ConceptBlankSelection = {
  sections: [section],
  forms: [
    {
      form: "term",
      counts: { 하: 5, 중: 0, 상: 0 },
      extras: { 하: 0, 중: 0, 상: 0 },
    },
  ],
};
const options = (studentCount: number) => ({
  studentCount,
  spareCount: 1,
  variants: true,
});
const problemIds = (studentCount: number) =>
  buildPrintPlan(selection, bank, options(studentCount)).versions.map((v) =>
    printedQuestions(v.sheets),
  );
it("초5 1-4-3 통분 B 하 5문항 · 세 명과 여섯 명은 서로 다른 문제로 정확히 채운다", () => {
  expect(section).toContain("통분");
  expect(new Set(terms.map(termPrompt)).size).toBe(6);
  const three = problemIds(3);
  expect(new Set(three).size).toBe(3);
  const all = problemIds(6);
  expect(new Set(all).size).toBe(6);
  expect(three).toEqual(all.slice(0, 3));
  expect(all).toEqual(problemIds(6));
});
it("통분 여섯 조합으로 일곱 명을 채우려고 순서만 바꾼 문제는 거절한다", () => {
  expect(() => problemIds(7)).toThrow(/서로 다른 문제/);
});
it("같은 발문을 다른 은행 번호로 넣어도 다르게로 세지 않는다", () => {
  const repeated = terms.map((c) => ({ ...terms[0], id: c.id }));
  expect(() =>
    buildPrintPlan(selection, { ...bank, concepts: repeated }, options(2)),
  ).toThrow(/서로 다른 문제/);
});
it("큰 후보에서 초기값을 분산해도 겹치면 결정적 대체 조합으로 채운다", () => {
  const items = Array.from({ length: 32 }, (_, i) => ({
    ...terms[i === 1 ? 1 : 0],
    id: "통분-" + i,
  }));
  const input: ConceptBlankSelection = {
    ...selection,
    forms: [{ ...selection.forms[0], counts: { 하: 1, 중: 0, 상: 0 } }],
  };
  const plans = () =>
    buildPrintPlan(input, { ...bank, concepts: items }, options(2)).versions;
  const first = plans();
  expect(first[1].order).toHaveProperty("priority");
  expect(first.map((v) => printedQuestions(v.sheets))).toEqual(
    plans().map((v) => printedQuestions(v.sheets)),
  );
  expect(new Set(first.map((v) => printedQuestions(v.sheets))).size).toBe(2);
});
it("B·D에 같은 후보 세 개를 쓸 때 서로 만족하는 첫 한 개·두 개 조합 여섯 가지를 모두 찾는다", () => {
  const input: ConceptBlankSelection = {
    ...selection,
    forms: [
      { ...selection.forms[0], counts: { 하: 1, 중: 0, 상: 0 } },
      { ...selection.forms[0], form: "map", counts: { 하: 2, 중: 0, 상: 0 } },
    ],
  };
  const limited = { ...bank, concepts: terms.slice(0, 3) };
  const { versions } = buildPrintPlan(input, limited, options(6));
  expect(new Set(versions.map((v) => printedQuestions(v.sheets))).size).toBe(6);
  expect(() => buildPrintPlan(input, limited, options(7))).toThrow(
    /서로 다른 문제/,
  );
});
it("초5 통분 세 명의 미리보기와 서버 발행 문항·순서가 일치하고 여분은 첫 묶음이다", async () => {
  const local = await openScanTestDb();
  try {
    vi.stubEnv("CONCEPT_BLANK_ASSIGNED_PRINT", "on");
    const { db } = local,
      w = await scanWorld(local);
    await db.query(
      `INSERT INTO student (id,class_id,name,updated_at) VALUES($1::uuid,$3::uuid,'강하린',now()),($2::uuid,$3::uuid,'이가온',now())`,
      [randomUUID(), randomUUID(), w.classA],
    );
    const roster = await readPrintRoster(w.teacher, w.classA, db);
    const plan = buildPrintPlan(selection, bank, options(3));
    const preview = plan.versions.map((v) =>
      v.sheets.flatMap((s) =>
        s.form === "term" ? s.terms.map((t) => [t.id, termPrompt(t)]) : [],
      ),
    );
    expect(preview.every((v) => v.length === 5)).toBe(true);
    const result = await issuePrintBatch(
      w.teacher,
      {
        requestId: randomUUID(),
        selection,
        all: true,
        printName: true,
        variants: true,
        spareCount: 1,
        classId: w.classA,
        studentIds: roster.students.map((s) => s.id),
        rosterDigest: roster.rosterDigest,
        previewDigest: await printPlanDigest(plan),
      },
      { db, bank: () => bank, render: renderDraft },
    );
    const copies = await db.query<{ snapshot: ScanSnapshot }>(
      `SELECT p.snapshot FROM concept_blank_print_assignment a JOIN concept_blank_printed_sheet p ON a.printed_sheet_id=p.id WHERE a.batch_id=$1::uuid ORDER BY a.ordinal`,
      [result.id],
    );
    const actual = copies.map((c) =>
      c.snapshot.pages.flatMap((p) =>
        p.questions.map((q) => [q.sourceId, q.prompt]),
      ),
    );
    expect(actual).toEqual([...preview, preview[0]]);
  } finally {
    vi.unstubAllEnvs();
    await local.pg.close();
  }
}, 30000);
