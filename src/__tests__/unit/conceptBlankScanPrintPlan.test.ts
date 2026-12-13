// @vitest-environment node
import { it, expect } from "vitest";
import {
  printBank,
  printSelection,
  printAll,
} from "../helpers/conceptBlankPrintPaper";
import {
  buildPrintPlan,
  printPlanDigest,
  printedQuestions,
} from "@/lib/concept-blank/printPlan";
import { conceptBlankPrintInputSchema } from "@/contracts/conceptBlankPrint.contract";
import { randomUUID } from "node:crypto";
const options = { studentCount: 4, spareCount: 1, variants: false };
it("같은 문제 네 명과 여분 한 부는 문제 묶음 하나, 학생지 10쪽과 채점표 1쪽이다", () => {
  const plan = buildPrintPlan(printSelection, printBank, options);
  expect(plan.versions.length).toBe(1);
  expect(plan).toMatchObject({ studentPages: 10, keyPages: 1 });
});
it("다르게는 순서만 바뀐 문제를 제외하고 난이도와 문항 수를 지킨다. 여분은 첫 묶음, 채점표는 묶음마다 한 부다", async () => {
  const args = { ...options, variants: true, spareCount: 2, studentCount: 16 };
  const plan = buildPrintPlan(printSelection, printBank, args);
  expect(plan.versions).toHaveLength(16);
  expect(
    new Set(plan.versions.map((v) => printedQuestions(v.sheets))).size,
  ).toBe(16);
  for (const { sheets } of plan.versions) {
    expect(sheets[0].form).toBe("term");
    if (sheets[0].form === "term")
      expect(sheets[0].terms.map((x) => x.level)).toEqual([
        "하",
        "하",
        "하",
        "하",
        "하",
        "중",
        "중",
        "상",
      ]);
  }
  expect(plan.studentPages).toBe(
    plan.versions.reduce(
      (s, v) => s + v.studentPages,
      2 * plan.versions[0].studentPages,
    ),
  );
  expect(plan.keyPages).toBe(plan.versions.reduce((s, v) => s + v.keyPages, 0));
  expect(await printPlanDigest(plan)).toBe(
    await printPlanDigest(buildPrintPlan(printSelection, printBank, args)),
  );
  expect(await printPlanDigest(plan)).not.toBe(
    await printPlanDigest(buildPrintPlan(printAll, printBank, args)),
  );
});
it("직접 고른 문항 또는 다른 문제가 부족한 완전 백지는 공통 설정으로 안내한다", () => {
  const opt = { ...options, variants: true };
  expect(() =>
    buildPrintPlan({ ...printSelection, pick: [] }, printBank, opt),
  ).toThrow(/직접/);
  expect(() =>
    buildPrintPlan(
      { ...printSelection, forms: [printAll.forms[0]] },
      printBank,
      opt,
    ),
  ).toThrow(/서로 다른 문제/);
});
it("같은 학생을 두 번, 등록되지 않은 설정, 반과 이름을 본문에 넣은 요청을 거절한다", () => {
  const id = randomUUID(),
    base = {
      requestId: randomUUID(),
      classId: randomUUID(),
      rosterDigest: "a".repeat(64),
      previewDigest: "b".repeat(64),
      studentIds: [id],
      all: false,
      selection: printSelection,
      spareCount: 1,
      printName: true,
      variants: false,
    };
  expect(conceptBlankPrintInputSchema.safeParse(base).success).toBe(true);
  for (const next of [
    { studentIds: [id, id] },
    { studentIds: [] },
    { spareCount: 100 },
    { className: "가짜 반" },
    { studentName: "가짜 학생" },
    { variants: "on" },
  ])
    expect(
      conceptBlankPrintInputSchema.safeParse({ ...base, ...next }).success,
    ).toBe(false);
});
