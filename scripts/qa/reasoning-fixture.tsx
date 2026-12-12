import { useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type { ExamStudyItem } from "@/contracts/examStudy.contract";
import { ExamPracticeWorkspace } from "@/components/exam-practice/ExamPracticeWorkspace";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { MathText } from "@/components/math/MathText";
import { TestPrint } from "@/components/print/TestPrint";
import { PastPaperPrint } from "@/components/print/PastPaperPrint";
import { WorksheetPrint } from "@/components/unified/print/WorksheetPrint";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type PrintOptions,
} from "@/components/unified/print/types";
import "@/app/globals.css";
import "katex/dist/katex.min.css";

export type Edition = "worksheet" | "test" | "past";

declare global {
  interface Window {
    showReasoningPaper: (
      questions: ExamStudyItem[],
      settings: Partial<PrintOptions>,
      title: string,
      edition?: Edition,
    ) => void;
    reasoningReference: typeof reasoningReference;
    readReasoningPrint: typeof readReasoningPrint;
  }
}

function Paper({
  questions,
  settings,
  title,
  edition,
}: {
  questions: ExamStudyItem[];
  settings: Partial<PrintOptions>;
  title: string;
  edition: Edition;
}) {
  const [ready, onReady] = useState(false);
  const [selected] = useState(() => questions.map(studyProblem));
  const [options] = useState(() => ({ ...DEFAULT_PRINT_OPTIONS, ...settings }));
  const [meta] = useState(() => ({
    ...DEFAULT_PRINT_META,
    title,
    schoolName: "오늘의 수학",
    grade: questions[0].course,
  }));
  if (edition !== "worksheet") {
    const problems = selected.map((problem, orderIndex) => ({
      ...problem,
      orderIndex,
      questionType: "서술형",
    }));
    return edition === "test" ? (
      <TestPrint
        initialMode="answers"
        data={{
          testId: null,
          testType: "daily",
          testDate: "",
          className: "시연",
          section: title,
          todayGoal: "",
          conceptNote: "",
          problems,
        }}
      />
    ) : (
      <PastPaperPrint
        audience="teacher"
        problems={problems}
        meta={{ title, academyName: "오늘 수학", subtitle: "" }}
      />
    );
  }
  return (
    <div data-fixture-ready={ready}>
      <WorksheetPrint
        selected={selected}
        title={title}
        options={options}
        printMeta={meta}
        onReady={onReady}
      />
    </div>
  );
}

function ink(el: Element) {
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll(".katex-mathml").forEach((node) => node.remove());
  return copy.textContent?.replace(/\s+/g, " ").trim() ?? "";
}

/** Independently typeset each source string, never the rubric component or a
 * serialized solution. This reference stays detached from both editions. */
function reasoningReference(questions: ExamStudyItem[]) {
  const host = document.createElement("div");
  const reference = createRoot(host);
  const cache = new Map<string, string>();
  function text(raw: string) {
    if (!cache.has(raw)) {
      flushSync(() => reference.render(<MathText text={raw} />));
      cache.set(raw, ink(host));
    }
    return cache.get(raw)!;
  }
  const source = questions.map((q, index) => {
    const number = index + 1;
    if (q.rubric?.revision !== 2)
      throw Error("Expected a structured r2 rubric");
    const { totalPoints, criteria } = q.rubric;
    return {
      number,
      answers: ["정답 " + text(q.answer)],
      scores: ["[" + totalPoints + "점]"],
      paragraphs: q.solution
        .split(/\r?\n/)
        .filter((p) => p.trim())
        .map(text),
      criteria: criteria.map((c) => {
        const marks = [
          { points: c.points, condition: c.scoring.full },
          ...c.scoring.partial,
          { points: 0, condition: c.scoring.zero },
        ];
        return {
          id: c.criterionId,
          role: c.role === "answer" ? "결론" : "과정",
          lines: marks.map((m) => m.points + "점 " + text(m.condition)),
          notes: [
            "인정 " + text(c.alternatives.join(" / ")),
            "주의 " + text(c.errors.join(" / ")),
          ],
          boxes: marks.map((m) => "□ " + m.points),
        };
      }),
      carry: [
        ...new Set(
          criteria
            .filter((c) => c.carryForward.fromFactKeys.length)
            .map(
              (c) =>
                text(c.carryForward.condition) +
                " 앞의 계산 오류를 다시 감점하지 않는다.",
            ),
        ),
      ],
      totals: ["문 " + number + " 서술형 합계 ______ / " + totalPoints + "점"],
    };
  });
  reference.unmount();
  return source;
}

/** Read the printed text in page order. Do not count element ids as proof
 * that the corresponding scores, alternatives or paragraphs were printed. */
function readReasoningPrint(root: Element) {
  const contents: ReturnType<typeof reasoningReference> = [];
  const issues: string[] = [];
  const coverage: number[] = [];
  const distribution = [];
  const sections = root.querySelectorAll<HTMLElement>(
    "[data-reasoning-rubric]",
  );
  for (const part of sections) {
    const number = Number(part.dataset.reasoningRubric);
    const continuing = contents.at(-1)?.number === number;
    if (!continuing)
      contents.push({
        number,
        answers: [],
        scores: [],
        paragraphs: [],
        criteria: [],
        carry: [],
        totals: [],
      });
    const entry = contents.at(-1)!;
    const all = (selector: string) =>
      Array.from(part.querySelectorAll(selector));
    const paragraphs = all("[data-reasoning-paragraph]");
    const rows = all("[data-criterion]");
    const title = continuing
      ? paragraphs.length
        ? "풀이 계속"
        : "채점표 계속"
      : "서술형";
    if (
      part.hasAttribute("data-reasoning-continuation") !== continuing ||
      !ink(part.querySelector("h3")!).startsWith("문 " + number + " · " + title)
    )
      issues.push("문항 번호 또는 계속 표지 " + number);
    if (
      (!paragraphs.length && !rows.length) ||
      (entry.criteria.length && paragraphs.length)
    )
      issues.push("빈 조각 또는 순서 오류 " + number);
    if (
      all("ol, li").length ||
      paragraphs.some((p) =>
        /[?？]|^(?:\(?\d+\)|\d+\.\s|[①-⑳⑴-⒇]|\d+단계(?=\s|$))/.test(ink(p)),
      )
    )
      issues.push("질문 또는 번호 문단 " + number);
    if (rows.length && all("thead th").length !== 4)
      issues.push("머리행 누락 " + number);
    entry.answers.push(...all("[data-reasoning-answer]").map(ink));
    entry.scores.push(...all("[data-descriptive-score]").map(ink));
    entry.paragraphs.push(...paragraphs.map(ink));
    entry.carry.push(...all("[data-reasoning-carry]").map(ink));
    entry.totals.push(...all("[data-reasoning-total]").map(ink));
    for (const row of rows) {
      const [lines, notes, boxes] = row.querySelectorAll("td");
      const bounds = row.getBoundingClientRect();
      for (const line of [
        ...lines.children,
        ...notes.children,
        ...boxes.querySelectorAll("span"),
      ]) {
        const rect = line.getBoundingClientRect();
        const style = getComputedStyle(line);
        if (
          rect.height < 1 ||
          rect.width < 1 ||
          rect.top < bounds.top - 1 ||
          rect.bottom > bounds.bottom + 1 ||
          rect.left < bounds.left - 1 ||
          rect.right > bounds.right + 1 ||
          style.visibility !== "visible" ||
          Number(style.opacity) === 0 ||
          parseFloat(style.fontSize) < 10.5
        )
          issues.push("채점 내용 잘림 " + ink(line).slice(0, 40));
      }
      entry.criteria.push({
        id: row.getAttribute("data-criterion")!,
        role: ink(row.querySelector("th")!),
        lines: Array.from(lines.children, ink),
        notes: Array.from(notes.children, ink),
        boxes: Array.from(boxes.querySelectorAll("span"), ink),
      });
    }
  }
  for (const body of root.querySelectorAll("[data-descriptive-rubrics]")) {
    const page = body.closest("[data-print-page]")!;
    distribution.push({
      page: Number(page.getAttribute("data-page-number")),
      parts: Array.from(
        body.querySelectorAll("[data-reasoning-rubric]"),
        (part) => ({
          heading: ink(part.querySelector("h3")!),
          paragraphs: part.querySelectorAll("[data-reasoning-paragraph]")
            .length,
          criteria: Array.from(part.querySelectorAll("[data-criterion]"), (r) =>
            r.getAttribute("data-criterion"),
          ),
        }),
      ),
    });
    const top = body.getBoundingClientRect().top;
    const bottom = page.querySelector("footer")!.getBoundingClientRect().top;
    const last = body.lastElementChild?.getBoundingClientRect().bottom ?? top;
    const fill = Math.round(((last - top) / (bottom - top)) * 100);
    coverage.push(fill);
    if (
      !body.querySelector("[data-reasoning-paragraph], [data-criterion]") ||
      fill < 30
    )
      issues.push(
        "빈 쪽 또는 과도한 여백 " + page.getAttribute("data-page-number"),
      );
    let lastBottom = top;
    for (const block of body.querySelectorAll<HTMLElement>(
      "h3, [data-reasoning-answer], [data-reasoning-paragraph], [data-criterion], [data-reasoning-carry], [data-reasoning-total]",
    )) {
      const rect = block.getBoundingClientRect();
      const style = getComputedStyle(block);
      if (
        rect.height < 1 ||
        rect.width < 1 ||
        rect.top < lastBottom - 1 ||
        rect.bottom > bottom + 1 ||
        style.visibility !== "visible" ||
        Number(style.opacity) === 0 ||
        parseFloat(style.fontSize) < 10.5
      )
        issues.push("내용 잘림 또는 겹침 " + ink(block).slice(0, 40));
      lastBottom = rect.bottom;
    }
  }
  return {
    contents,
    questionInk: Array.from(
      root.querySelectorAll(
        '[data-unified-paper]:not([data-page-kind="descriptive-rubric"])',
      ),
      ink,
    ).join(" "),
    coverage,
    distribution,
    issues,
    continuations: root.querySelectorAll("[data-reasoning-continuation]")
      .length,
    tables: root.querySelectorAll("[data-reasoning-table]").length,
  };
}

const root = createRoot(document.getElementById("root")!);
let sequence = 0;
window.reasoningReference = reasoningReference;
window.readReasoningPrint = readReasoningPrint;
window.showReasoningPaper = (
  questions,
  settings,
  title,
  edition = "worksheet",
) =>
  root.render(
    <Paper
      key={++sequence}
      questions={questions}
      settings={settings}
      title={title}
      edition={edition}
    />,
  );
root.render(<ExamPracticeWorkspace allowedMenus={["bank"]} />);
