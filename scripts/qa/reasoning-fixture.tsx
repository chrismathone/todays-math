import { useState } from "react";
import { createRoot } from "react-dom/client";
import type { ExamStudyItem } from "@/contracts/examStudy.contract";
import { ExamPracticeWorkspace } from "@/components/exam-practice/ExamPracticeWorkspace";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { WorksheetPrint } from "@/components/unified/print/WorksheetPrint";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type PrintOptions,
} from "@/components/unified/print/types";
import "@/app/globals.css";
import "katex/dist/katex.min.css";

declare global {
  interface Window {
    showReasoningPaper: (
      questions: ExamStudyItem[],
      settings: Partial<PrintOptions>,
      title: string,
    ) => void;
  }
}

function Paper({
  questions,
  settings,
  title,
}: {
  questions: ExamStudyItem[];
  settings: Partial<PrintOptions>;
  title: string;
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
const root = createRoot(document.getElementById("root")!);
let sequence = 0;
window.showReasoningPaper = (questions, settings, title) =>
  root.render(
    <Paper
      key={++sequence}
      questions={questions}
      settings={settings}
      title={title}
    />,
  );
root.render(<ExamPracticeWorkspace allowedMenus={["bank"]} />);
