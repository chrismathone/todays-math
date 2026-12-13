"use client";

import { useMemo } from "react";
import type { TestPrintProblem } from "./types";
import { packExamPaper } from "@/lib/print/packExamPaper";
import { paginateAnswerKey } from "@/lib/printLayout";
import {
  PastPaperTemplate,
  type PastPaperMeta,
} from "./templates/PastPaperTemplate";
import { DescriptiveAnswerSheet } from "./DescriptiveAnswerSheet";
import { DescriptiveRubricPage } from "./DescriptiveRubricPage";
import { PrintAnswerKeyPage } from "./PrintAnswerKeyPage";
import { isReasoningItem } from "./reasoningLayout";
import { useDescriptivePageReadiness } from "./useDescriptivePageReadiness";

/** Existing two-column question paper + separate r2 answer sheets (D-119 ⑹). */
export function PastPaperPrint({
  problems,
  meta,
  audience = "student",
}: {
  problems: TestPrintProblem[];
  meta: PastPaperMeta;
  audience?: "student" | "teacher";
}) {
  const numberOf = (problem: TestPrintProblem) => problems.indexOf(problem) + 1;
  const native = useMemo(
    () =>
      problems.flatMap((problem, index) =>
        problem.nativeDescriptive
          ? [{ number: index + 1, data: problem.nativeDescriptive }]
          : [],
      ),
    [problems],
  );
  const measure = audience === "teacher" && native.some(isReasoningItem);
  const { documentRef, rubricPages, ready, overflow } =
    useDescriptivePageReadiness(
      JSON.stringify([meta.title, native]),
      measure,
      true,
      native,
      true,
    );
  if (audience === "teacher") {
    const ordinary = problems.filter((problem) => !problem.nativeDescriptive);
    const pages = ordinary.length ? paginateAnswerKey(ordinary) : [];
    const answers = (
      <>
        {pages.map((page, i) => (
          <PrintAnswerKeyPage
            key={`key-${i}`}
            allProblems={ordinary}
            pageProblems={page.problems}
            page={i + 1}
            startingNumber={page.startingNumber}
            testTitle={meta.title}
            totalPages={pages.length + rubricPages.length}
            numberOf={numberOf}
          />
        ))}
        {rubricPages.map((items, i) => (
          <DescriptiveRubricPage
            key={i}
            items={items}
            title={meta.title}
            page={pages.length + i + 1}
          />
        ))}
      </>
    );
    if (!measure) return answers;
    return (
      <div
        ref={documentRef}
        style={{ display: "contents" }}
        data-answer-layout-ready={ready && !overflow}
      >
        {overflow && (
          <p role="alert">서술형 풀이 문단이나 채점표 행이 지면을 넘습니다.</p>
        )}
        {answers}
      </div>
    );
  }
  const packed = packExamPaper(problems);
  return (
    <>
      {packed.pages.map((page, i) => (
        <PastPaperTemplate
          key={`questions-${i}`}
          meta={meta}
          page={i + 1}
          columns={page.columns}
          numberOf={numberOf}
          scoreOf={(problem) => problem.score ?? null}
          tooTallIds={new Set(packed.tooTall.map((problem) => problem.id))}
        />
      ))}
      {native.map((item, i) => (
        <DescriptiveAnswerSheet
          key={item.number}
          items={[item]}
          title={meta.title}
          page={packed.pages.length + i + 1}
        />
      ))}
    </>
  );
}
