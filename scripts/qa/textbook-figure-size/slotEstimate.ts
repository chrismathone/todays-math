/**
 * 교재 칸 판의 **문항 높이 어림 · 빠짐 판정** — `measure-slot.ts` · `measure-unit.ts` 가 같이 쓴다.
 *
 * 자리 `textbookFigurePlace` · 뺄 문항 `textbookFigureExclusion` 은 제품 함수다. 높이만 어림이다 —
 * 머리 줄 + 발문 줄 + 보기 줄 + 그림(① 보기 오른쪽이면 보기와 나란히 · 아니면 아래에 쌓는다). 줄 수는 표시 폭 × 한 칸 폭(보기 어림과 같은 2.27mm) ÷ 글 폭.
 * 칸 판은 브라우저로 잰 높이로 다시 판다.
 */
import { displayWidth } from "../../../src/lib/math/displayWidth";
import {
  FIGURE_LABEL_CAP_MM,
  FIGURE_LABEL_EM_MM,
  FIGURE_UNIT_FLOOR_MM,
  figureSvgLabelWidthMm,
} from "../../../src/lib/figurePrintSize";
import { figureSvgViewBox } from "../../../src/lib/figure/figureSvgFrame";
import { textbookSvgFigureWidthMm } from "../../../src/lib/textbook/render/figureWidth";
import {
  TEXTBOOK_CHOICE_UNIT_MM,
  TEXTBOOK_FIGURE_GAP_MM,
  splitTextbookChoiceLines,
  textbookChoiceLineWidthMm,
  textbookFigureExclusion,
  textbookFigurePlace,
  type TextbookFigurePlace,
} from "../../../src/lib/textbook/render/figurePlacement";

/** 교재 본문 줄 높이(mm) — 표본 실측(`samples.ts`)의 글 줄 간격 */
export const LINE_MM = 6.4;
/** 문항 머리(번호 줄) + 위아래 여백(mm) */
export const HEAD_MM = 9;

export type CensusRow = {
  problemCode: string;
  layer: string;
  questionType: string;
  content: string;
  figureSvg?: string;
};

function lines(text: string, widthMm: number): number {
  let n = 0;
  for (const para of text.split("\n")) {
    if (para.trim() === "") continue;
    n += Math.max(
      1,
      Math.ceil((displayWidth(para) * TEXTBOOK_CHOICE_UNIT_MM) / widthMm),
    );
  }
  return n;
}

export function estimateSlot(
  row: CensusRow,
  width: number,
  height: number,
  textMm: number,
) {
  const mc = row.questionType === "객관식";
  const split = mc ? splitTextbookChoiceLines(row.content) : null;
  const place: TextbookFigurePlace = textbookFigurePlace({
    multipleChoice: mc,
    figureWidthMm: width,
    longestChoiceMm: split
      ? Math.max(...split.choices.map(textbookChoiceLineWidthMm))
      : null,
    textWidthMm: textMm,
  });
  let heightMm: number;
  if (place === "choices-right" && split) {
    const choices =
      lines(split.choices.join("\n"), textMm - TEXTBOOK_FIGURE_GAP_MM - width) *
      LINE_MM;
    heightMm =
      HEAD_MM +
      lines(split.prompt, textMm) * LINE_MM +
      Math.max(choices, height);
  } else heightMm = HEAD_MM + lines(row.content, textMm) * LINE_MM + 4 + height;
  const exclusion = textbookFigureExclusion({
    figureWidthMm: width,
    problemHeightMm: heightMm,
    textWidthMm: textMm,
  });
  return { place, heightMm, exclusion };
}

/**
 * 기준 대문자 높이 `capMm` 에서의 교재 그림 폭. `capMm = FIGURE_LABEL_CAP_MM` 이면 제품 함수(`textbookSvgFigureWidthMm`) 그대로다.
 * 다른 기준(견줌용 2.21)에서는 라벨 · 기본 폭만 비례하고, 반복 단위 하한은 글자와 무관해 그대로 둔다.
 */
export function figureWidthAtCap(svg: string, capMm: number): number | null {
  const product = textbookSvgFigureWidthMm(svg);
  if (product === null) return null;
  if (capMm === FIGURE_LABEL_CAP_MM) return product;
  const label = figureSvgLabelWidthMm(svg)!;
  const box = figureSvgViewBox(svg)!;
  const k = capMm / FIGURE_LABEL_CAP_MM;
  const byEm = ((box.width * FIGURE_LABEL_EM_MM) / label.emUnits) * k;
  if (label.basis === "label" || !label.unit) return byEm;
  return Math.max(
    byEm,
    (box.width * FIGURE_UNIT_FLOOR_MM[label.unit.kind]) / label.unit.unit,
  );
}
