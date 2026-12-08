import { PrintHeader } from "../PrintHeader";
import { printPagePadding, scaledItemStyle } from "../geometry";
import { clipToPiece } from "../PieceClip";
// WorkbookTemplate.tsx (T4) — 학원 워크북 (풀이공간 포함)
// design_handoff 카피 + import path 조정 + options.accentColor → options.color.

import type { ProblemReview } from "../types";
import { bodyFontSize } from "../geometry";
import { PAPER_COLORS, A4_DIM } from "../tokens";
import { BodyContainer } from "./BodyContainer";
import { ProblemHeader } from "./ProblemMeta";
import { ProblemBody } from "./ProblemBody";
import type { PrintTemplateProps } from "../types";

export function WorkbookTemplate({
  page,
  totalProblems,
  round,
  firstPage,
  columns,
  meta,
  problems,
  startingNumber,
  options,
  splitIndex,
  itemScales,
  itemPieces,
  itemWhitespace,
  measure,
}: PrintTemplateProps) {
  const accent = options.color || PAPER_COLORS.accentNavy;
  const fs = bodyFontSize("workbook", columns);
  const gap = Math.max(0, options.spacing);
  const embeddedSolvingArea =
    columns === 1 && (!options.solvingArea || options.solvingArea === "off");

  const renderItem = (p: ProblemReview, i: number) => {
    const num = p.number ?? startingNumber + i;
    const showEmbeddedSolvingArea =
      embeddedSolvingArea && !p.variant.nativeDescriptive;
    return (
      <div
        key={p.id}
        data-measure-idx={i}
        style={{
          ...scaledItemStyle(options, itemScales?.[i]),
          // 1단: 카드가 flex: 1 로 균등 stretch → 풀이공간 자동 확장
          flex: columns === 1 ? 1 : undefined,
          display: showEmbeddedSolvingArea ? "grid" : "block",
          gridTemplateColumns: "minmax(0, 40%) minmax(0, 1fr)",
          gap: 20,
          padding: 0,
          background: PAPER_COLORS.paper,
          breakInside: "avoid",
          minHeight: 0,
        }}
      >
        <div>
          <ProblemHeader
            sectionHeading={p.sectionHeading}
            sectionInstruction={p.sectionInstruction}
            num={num}
            problem={p.variant}
            options={options}
            accent={accent}
          />
          {/* Native r2 points belong beside the question number. */}
          <ProblemBody problem={p.variant} fontSize={fs} options={options} />
        </div>
        {/* 풀이공간 — 1단에서만 (카드 flex:1 → grid stretch → 자연 확장) */}
        {showEmbeddedSolvingArea && (
          <div
            data-writing-space="right"
            style={{
              borderLeft: "1px dashed #a7b0bf",
              padding: 0,
              minHeight: 180,
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 2,
                left: 8,
                background: PAPER_COLORS.paper,
                padding: 0,
                fontFamily: "var(--paper-font-sans)",
                fontSize: 10,
                fontWeight: 400,
                color: "#808997",
              }}
            >
              풀이
            </div>
          </div>
        )}
      </div>
    );
  };

  // 영어 «문제 이어 싣기» — 단 끝에서 잘려 이어지는 문항은 이 단의 몫만 보이게 감싼다(몫이 없으면 그대로).
  const renderPiece = (p: ProblemReview, i: number) =>
    clipToPiece(renderItem(p, i), itemPieces?.[i], `${p.id}:${i}`, options);

  // 측정 모드 — 본문만 1단 flow. (1단 stretch 는 printPack 개수패킹이라 높이 무시,
  // 2단 block 은 실측.)
  if (measure) {
    return (
      <div
        style={{
          width: measure.columnWidthPx,
          fontFamily: "var(--paper-font-serif)",
          fontSize: fs,
          lineHeight: 1.6,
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
        style={{ marginTop: 16 }}
      >
        {problems.map(renderPiece)}
      </BodyContainer>

      {/* 푸터 */}
      <div
        style={{
          marginTop: 10,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: "var(--paper-font-sans)",
          fontSize: 9.5,
          color: PAPER_COLORS.ink50,
          flexShrink: 0,
        }}
      >
        <span>
          {meta.academyName ?? "워크북"} · {meta.title}
        </span>
        <span style={{ fontWeight: 700 }}>page {page}</span>
      </div>
    </div>
  );
}
