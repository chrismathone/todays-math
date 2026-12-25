import { memo, type CSSProperties } from "react";
import { MathText, SolutionText } from "@/components/math/MathText";
import { solutionWithoutRubric, splitSolutionSteps } from "@/lib/solutionSteps";
import { fractionViewFor } from "../fractionDisplay";
import {
  columnContentWidth,
  printPagePadding,
  scaledItemStyle,
} from "./geometry";
import { PieceClip } from "./PieceClip";
import { A4_DIM } from "./tokens";
import { BodyContainer } from "./templates/BodyContainer";
import { ArithmeticRoundLabel } from "./templates/ProblemMeta";
import { EnglishAnswerPage } from "./EnglishAnswerPage";
import { EnglishExtractAnswerSlot } from "./EnglishPrintRenderer";
import type { PrintOptions, PrintTemplateProps, ProblemReview } from "./types";
import {
  solutionGap,
  type AnswerKeyRow,
  type AnswerPageLayout,
  type AnswerSpan,
  type SolutionPiece,
} from "./answerKeyLayout";
import s from "./AnswerPage.module.css";

export interface AnswerPageProps extends PrintTemplateProps {
  layout?: AnswerPageLayout;
}

const AnswerValue = memo(function AnswerValue({
  problem,
}: {
  problem: ProblemReview["variant"];
}) {
  // 오늘 영어 «문제 추출» 문항은 영어 렌더러가 글자 그대로(KaTeX 를 타지 않는다 — 서술형 영어 답안의 `$` 를 수식으로 읽는다)
  if (problem.englishExtract)
    return (
      <EnglishExtractAnswerSlot content={problem.englishExtract} part="value" />
    );
  return (
    <MathText
      text={fractionViewFor(problem)(problem.answer || "정답 미입력")}
    />
  );
});

export function QuickAnswerCell({
  problem,
  number,
  span = 1,
  style,
  measureKey,
  natural,
  scale,
}: {
  problem: ProblemReview["variant"];
  number: number;
  span?: AnswerSpan;
  style?: CSSProperties;
  measureKey?: string;
  natural?: boolean;
  /** Below 1 only for a five-cell answer measured wider than the grid. */
  scale?: number;
}) {
  return (
    <div
      role="cell"
      aria-colspan={span}
      className={`${s.keyCell} ${natural ? s.natural : ""}`}
      data-answer-number={number}
      data-answer-span={span}
      data-answer-candidate={measureKey}
      data-measure-idx={measureKey ? undefined : number - 1}
      style={{ gridColumn: `span ${span}`, ...style }}
    >
      <strong className={s.keyNumber}>{number}</strong>
      <div className={s.keyAnswer} data-answer-value>
        {scale !== undefined && scale < 1 ? (
          // em sizing shrinks KaTeX with the text, so the drawn width follows.
          <span data-answer-scale={scale} style={{ fontSize: `${scale}em` }}>
            <AnswerValue problem={problem} />
          </span>
        ) : (
          <AnswerValue problem={problem} />
        )}
      </div>
    </div>
  );
}

/** 해설지에 그리는 문장들 — 재는 쪽과 그리는 쪽이 같은 것을 센다. */
export const solutionSteps = (problem: ProblemReview["variant"]) =>
  splitSolutionSteps(
    fractionViewFor(problem)(solutionWithoutRubric(problem.solution ?? "")),
  );

export function AnswerSolution({
  problem,
  number,
  options,
  scale = 1,
  measureIndex,
  piece,
}: {
  problem: ProblemReview["variant"];
  number: number;
  options: PrintOptions;
  scale?: number;
  measureIndex?: number;
  /** 단을 넘겨 이어 실을 때 이 단의 몫. 없으면 전부. */
  piece?: SolutionPiece;
}) {
  const extract = problem.englishExtract;
  if (piece?.px)
    return (
      <PieceClip
        piece={{ from: piece.from, to: piece.to!, scale }}
        width={columnContentWidth(
          "jeongtong",
          options.columns,
          options.marginPreset,
          "off",
        )}
      >
        <AnswerSolution problem={problem} number={number} options={options} />
      </PieceClip>
    );
  return (
    <section
      className={s.solution}
      data-answer-solution={number}
      data-measure-idx={measureIndex}
      style={scaledItemStyle({ ...options, template: "jeongtong" }, scale)}
    >
      {/* 영어 «문제 추출» — 묶음 첫 문항 앞에 같이 쓰는 머리의 해석 · 어휘를 한 번(시중 해설지의 장문 꼴) */}
      {extract ? (
        <EnglishExtractAnswerSlot content={extract} part="heads" />
      ) : null}
      {piece?.from ? null : (
        <div className={s.solutionAnswer} data-solution-number>
          <strong style={{ color: options.color }}>{number}.</strong>
          <AnswerValue problem={problem} />
        </div>
      )}
      {extract ? (
        <EnglishExtractAnswerSlot content={extract} part="body" />
      ) : problem.solution ? (
        <div data-solution-body>
          <SolutionText
            text={solutionSteps(problem)
              .slice(piece?.from, piece?.to)
              .join("\n")}
          />
        </div>
      ) : null}
    </section>
  );
}

export function AnswerSolutionHeading() {
  return <h3 className={s.solutionHeading}>정답과 해설</h3>;
}

function QuickAnswerTable({
  rows,
  problems,
  startingNumber,
}: {
  rows: AnswerKeyRow[];
  problems: ProblemReview[];
  startingNumber: number;
}) {
  return (
    <div
      role="table"
      aria-label="빠른 채점표"
      className={s.keyTable}
      data-answer-key
    >
      {rows.map((row, index) => {
        const used = row.cells.reduce((sum, cell) => sum + cell.span, 0);
        return (
          <div role="row" key={index} className={s.keyRow}>
            {row.cells.map((cell) => (
              <QuickAnswerCell
                key={problems[cell.index].id}
                problem={problems[cell.index].variant}
                number={
                  problems[cell.index].variant.arithmetic?.number ??
                  problems[cell.index].number ??
                  startingNumber + cell.index
                }
                span={cell.span}
                scale={cell.scale}
              />
            ))}
            {used < 5 ? (
              <div
                aria-hidden="true"
                className={s.emptyCell}
                style={{ gridColumn: `span ${5 - used}` }}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

/** One component is used by previews, the export DOM, and measurement probes. */
export function AnswerPage(props: AnswerPageProps) {
  const {
    page,
    round,
    totalPages,
    problems,
    startingNumber,
    options,
    meta,
    measure,
    layout,
  } = props;
  // English owns structured answer/evidence rendering; keep its existing path.
  if (problems.some((problem) => problem.variant.english))
    return <EnglishAnswerPage {...props} />;
  const allIndices = problems.map((_, index) => index);
  const fallbackRows: AnswerKeyRow[] = [];
  for (let i = 0; i < problems.length; i += 5)
    fallbackRows.push({
      height: 0,
      cells: allIndices.slice(i, i + 5).map((index) => ({ index, span: 1 })),
    });
  const rows = layout?.keyRows ?? fallbackRows;
  const solutionIndices = options.quickAnswerOnly
    ? []
    : (layout?.solutionIndices ?? allIndices);
  const solutions = solutionIndices.map((index, offset) => (
    <AnswerSolution
      key={`${problems[index].id}:${layout?.pieces?.[offset]?.from ?? 0}`}
      problem={problems[index].variant}
      number={
        problems[index].variant.arithmetic?.number ??
        problems[index].number ??
        startingNumber + index
      }
      options={options}
      scale={layout?.scales[offset] ?? props.itemScales?.[offset]}
      measureIndex={measure ? index : undefined}
      piece={layout?.pieces?.[offset]}
    />
  ));
  // Compatibility for the solution renderer's existing direct measurement calls.
  if (measure)
    return <div style={{ width: measure.columnWidthPx }}>{solutions}</div>;
  return (
    <div
      className={s.page}
      data-answer-page
      style={
        {
          width: A4_DIM.width,
          height: A4_DIM.height,
          padding: printPagePadding(options.marginPreset),
          "--answer-accent": options.color,
        } as CSSProperties
      }
    >
      <header className={s.header}>
        <div className={s.headerTop}>
          <h2>
            {meta.title} ·{" "}
            {options.quickAnswerOnly ? "빠른 정답" : "정답과 해설"}
          </h2>
          <ArithmeticRoundLabel
            round={round}
            style={{
              border: `1px solid ${options.color}`,
              padding: "4px 12px",
            }}
          />
        </div>
        <div className={s.headerLabel}>
          {rows.length || !solutions.length ? "빠른 채점표" : "정답과 해설"}
        </div>
      </header>
      <div className={s.content} data-answer-body>
        {rows.length ? (
          <QuickAnswerTable
            rows={rows}
            problems={problems}
            startingNumber={startingNumber}
          />
        ) : null}
        {rows.length && solutions.length ? <AnswerSolutionHeading /> : null}
        {solutions.length ? (
          <BodyContainer
            columns={options.columns}
            gap={solutionGap(options.spacing)}
            columnGap={26}
            columnRule={options.columnDivider ? "#D4D4D8" : null}
            splitIndex={layout?.splitIndex ?? props.splitIndex}
          >
            {solutions}
          </BodyContainer>
        ) : null}
      </div>
      <footer className={s.footer}>
        <span>{meta.subject}</span>
        <span>
          {page} / {totalPages}
        </span>
      </footer>
    </div>
  );
}
