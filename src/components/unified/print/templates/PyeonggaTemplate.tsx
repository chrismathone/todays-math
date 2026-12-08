import { PrintHeader } from "../PrintHeader";
import { printPagePadding, scaledItemStyle } from "../geometry";
import { clipToPiece } from "../PieceClip";
// PyeonggaTemplate.tsx (T1) — 평가원 정밀형 (수능·모의평가 클론)
// design_handoff 의 동명 파일 그대로 + import path 조정 + ProblemBody placeholder
// → 실제 import 로 교체.

import type { ProblemReview } from "../types";
import { bodyFontSize } from "../geometry";
import { PAPER_COLORS, A4_DIM } from "../tokens";
import { BodyContainer } from "./BodyContainer";
import { ProblemHeader } from "./ProblemMeta";
import { ProblemBody } from "./ProblemBody";
import type { PrintTemplateProps } from "../types";

export function PyeonggaTemplate({
  page,
  totalProblems,
  round,
  firstPage,
  meta,
  columns,
  problems,
  startingNumber,
  options,
  splitIndex,
  itemScales,
  itemPieces,
  itemWhitespace,
  measure,
}: PrintTemplateProps) {
  const fs = bodyFontSize("pyeongga", columns);
  const gap = Math.max(0, options.spacing);

  const renderItem = (p: ProblemReview, i: number) => {
    const num = p.number ?? startingNumber + i;
    return (
      <div
        key={p.id}
        data-measure-idx={i}
        style={{
          ...scaledItemStyle(options, itemScales?.[i]),
          breakInside: "avoid",
          paddingBottom: 4,
        }}
      >
        {/* Native r2 points belong beside the question number. */}
        <ProblemHeader
          sectionHeading={p.sectionHeading}
          sectionInstruction={p.sectionInstruction}
          num={num}
          problem={p.variant}
          options={options}
          accent={options.color}
        />
        <ProblemBody problem={p.variant} fontSize={fs} options={options} />
      </div>
    );
  };

  // 영어 «문제 이어 싣기» — 단 끝에서 잘려 이어지는 문항은 이 단의 몫만 보이게 감싼다(몫이 없으면 그대로).
  const renderPiece = (p: ProblemReview, i: number) =>
    clipToPiece(renderItem(p, i), itemPieces?.[i], `${p.id}:${i}`, options);

  // 측정 모드 — 본문만 1단 flow, 타겟 컬럼 폭 (BodyContainer "0 56px" 패딩은
  // columnWidthPx 가 이미 반영 — 측정 래퍼엔 패딩 없음).
  if (measure) {
    return (
      <div
        style={{
          width: measure.columnWidthPx,
          fontFamily: "var(--paper-font-serif)",
          fontSize: fs,
          lineHeight: 1.75,
        }}
      >
        <BodyContainer columns={1} gap={gap}>
          {problems.map(renderPiece)}
        </BodyContainer>
      </div>
    );
  }

  return (
    <div
      data-template-t2={options.template}
      style={{
        width: A4_DIM.width,
        height: A4_DIM.height,
        background: PAPER_COLORS.paper,
        padding: printPagePadding(options.marginPreset),
        boxSizing: "border-box",
        position: "relative",
        overflow: "visible",
        fontFamily: "var(--paper-font-serif)",
        color: PAPER_COLORS.ink,
        fontSize: 13,
        lineHeight: 1.6,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <PrintHeader
        page={page}
        round={round}
        firstPage={firstPage}
        totalProblems={totalProblems}
        meta={meta}
        options={options}
      />

      <BodyContainer
        solvingArea={options.solvingArea}
        omitSolvingArea={problems.map((p) => !!p.variant.nativeDescriptive)}
        columns={columns}
        gap={gap}
        columnRule={options.columnDivider ? PAPER_COLORS.ink15 : null}
        splitIndex={splitIndex}
        itemWhitespace={itemWhitespace}
        distribute={options.layoutMode === "count"}
        style={{ padding: "0 0 16px", fontSize: fs, lineHeight: 1.75 }}
      >
        {problems.map(renderPiece)}
      </BodyContainer>

      {/* 푸터 */}
      <div
        style={{
          margin: "0",
          paddingTop: 6,
          borderTop: `1px solid ${PAPER_COLORS.ink}`,
          display: "flex",
          justifyContent: "space-between",
          fontSize: 11,
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        <span>{meta.subject} 영역</span>
        <span style={{ fontFamily: "var(--paper-font-mono)" }}>{page}</span>
      </div>
    </div>
  );
}
