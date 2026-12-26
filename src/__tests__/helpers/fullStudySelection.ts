import { expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { isLaterStudyBook } from "./laterStudyBooks";

/** 옛 판의 기록과 별개로 학생이 지금 고를 수 있는 유형을 모두 섞어 인쇄한다. */
export async function checkFullSelection(
  course: string,
  section: string,
  practiceRequest: (body: unknown, print?: boolean) => Request,
) {
  const difficulty = "심화중";
  const format = "객관식";
  const catalog = await GET(
    new Request(
      `http://localhost/api/exam/practice?course=${encodeURIComponent(course)}`,
    ),
  );
  expect(catalog.status).toBe(200);
  const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
    await catalog.json();
  const familyIds = data.families
    .filter(
      (f) =>
        f.unitSections.includes(section) &&
        f.formats.includes(format) &&
        (!f.difficulties.length || f.difficulties.includes(difficulty)),
    )
    .map(({ id }) => id);
  expect(familyIds.some(isLaterStudyBook)).toBe(true);
  const response = await POST(
    practiceRequest({
      course,
      difficulty,
      format,
      familyIds,
      seed: 18,
      count: 10,
      maxPerFamily: 4,
      preferDistinctFamilies: true,
    }),
  );
  expect(response.status).toBe(200);
  const { data: sheet }: { data: ExamStudyGeneration } = await response.json();
  expect(sheet.status).toBe("complete");
  expect(sheet.questions).toHaveLength(10);
  expect(new Set(sheet.questions.map((item) => item.contentDigest)).size).toBe(
    10,
  );
  // 중등의 빈 난도 목록은 요청 후보에 넣고 실제 생성 난도로 거른다.
  // 네 단원 모두 이 난도로 뽑히는 옛 유형 셋과 보강 유형 하나가 열 자리를 나눈다.
  const selected = sheet.questions.map(({ familyId }) => familyId);
  const families = [...new Set(selected)];
  expect(families.filter(isLaterStudyBook)).toHaveLength(1);
  const counts = families.map(
    (id) => selected.filter((family) => family === id).length,
  );
  expect(counts.sort()).toEqual([2, 2, 3, 3]);
  const options = { ...DEFAULT_PRINT_OPTIONS, choiceLayout: "2x3" as const };
  for (const [index, item] of sheet.questions.entries()) {
    expect(familyIds).toContain(item.familyId);
    expect(item.difficulty).toBe(difficulty);
    expect(item.questionType).toBe(format);
    expect(item.unitSections).toContain(section);
    const problem = { ...studyProblem(item), topic: section };
    const question = renderToStaticMarkup(
      createElement(ProblemBody, { problem, options }),
    );
    const solution = renderToStaticMarkup(
      createElement(AnswerSolution, { problem, number: index + 1, options }),
    );
    expect(question).toContain('data-choice-layout="2x3"');
    for (const mark of CHOICE_MARKS) expect(question).toContain(mark);
    if (item.figureSpec) expect(question).toContain("data-figure-svg");
    expect(solution).toContain(`data-answer-solution="${index + 1}"`);
    expect(solution).toContain(item.answer);
  }
  const printed = await resolve(
    practiceRequest(
      { recipe: sheet.recipe, expectedDigest: sheet.digest },
      true,
    ),
  );
  expect(printed.status).toBe(200);
  expect(await printed.json()).toEqual({
    data: { digest: sheet.digest, deliveredCount: 10 },
  });
}
