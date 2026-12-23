import UnifiedProblem from "../../UnifiedProblem";
import { DescriptiveAnswerArea } from "@/components/print/DescriptiveAnswerArea";
import { useEnglishPrintRenderer } from "../EnglishPrintRenderer";
import type { PrintOptions, ProblemReview } from "../types";

function EnglishQuestion({
  content,
}: {
  content: NonNullable<ProblemReview["variant"]["english"]>;
}) {
  const { Question } = useEnglishPrintRenderer();
  return <Question content={content} />;
}

/**
 * 오늘 영어 «문제 추출» 문항(글 모드) — 영어 글은 수학 파서(`UnifiedProblem` · KaTeX)를 타지 않는다.
 * 보기 번호 배치 · 배점 숨기기는 수학 문항과 같은 시험지 설정을 넘긴다(2026-12-08).
 */
function EnglishExtractQuestion({
  content,
  options,
}: {
  content: NonNullable<ProblemReview["variant"]["englishExtract"]>;
  options: PrintOptions;
}) {
  const { ExtractQuestion } = useEnglishPrintRenderer();
  return (
    <ExtractQuestion
      content={content}
      choiceLayout={options.choiceLayout}
      hideScores={options.hideScores !== false}
    />
  );
}

/** Keep the unified math/figure renderer and its display-only elementary fractions. */
export function ProblemBody({
  problem,
  fontSize = 13,
  compact,
  options,
}: {
  problem: ProblemReview["variant"];
  fontSize?: number;
  compact?: boolean;
  options: PrintOptions;
}) {
  return (
    <div
      data-problem-body
      data-arithmetic={problem.arithmetic ? "" : undefined}
      style={{
        fontSize,
        lineHeight: compact ? 1.5 : 1.85,
        overflowWrap: "anywhere",
      }}
    >
      {problem.english ? (
        <EnglishQuestion content={problem.english} />
      ) : problem.englishExtract?.mode === "text" ? (
        <EnglishExtractQuestion
          content={problem.englishExtract}
          options={options}
        />
      ) : (
        <UnifiedProblem
          problem={problem}
          print
          hideScores={
            !!problem.nativeDescriptive || options.hideScores !== false
          }
          // 보기 번호 배치 — 여섯 템플릿이 전부 이 한 부품을 거친다(2026-09-20).
          choiceLayout={options.choiceLayout}
        />
      )}
      {problem.nativeDescriptive && options.template !== "pyeongga" && (
        <DescriptiveAnswerArea data={problem.nativeDescriptive} />
      )}
    </div>
  );
}
