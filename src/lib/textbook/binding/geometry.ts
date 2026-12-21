import { BINDING_SPEC, type BindingPaperGsm } from "./spec";

/** 0.1mm 로 — 부동소수 찌꺼기를 남기지 않는다(10.600000000000001 + 0.5 → 11.1) */
const tenth = (mm: number) => Math.round(mm * 10) / 10;

function assertCount(value: number, name: string) {
  if (!Number.isInteger(value) || value < 0)
    throw new Error(`${name}는 0 이상의 정수여야 합니다.`);
}

/** 발행 PDF 의 쪽 수에서 본문 쪽 수 — 첫 쪽이 앞표지면 뺀다(표지는 표지 펼침에 따로 들어간다) */
export function bodyPageCount(
  pdfPageCount: number,
  coverIsFirstPage: boolean,
): number {
  assertCount(pdfPageCount, "쪽 수");
  return Math.max(0, pdfPageCount - (coverIsFirstPage ? 1 : 0));
}

/** 장 수 — 한 장에 앞뒤 두 쪽 */
export function leafCount(bodyPages: number): number {
  assertCount(bodyPages, "본문 쪽 수");
  return Math.ceil(bodyPages / 2);
}

/** 책등(mm) ≈ ⌈본문 쪽 수 ÷ 2⌉ × 한 장 두께 + 책등 여유 — 0.1mm 로 반올림(원장님 공식 2026-12-21) */
export function spineWidthMm(
  bodyPages: number,
  paper: BindingPaperGsm,
): number {
  return tenth(
    leafCount(bodyPages) * BINDING_SPEC.sheetThicknessMm[paper] +
      BINDING_SPEC.coverAllowanceMm,
  );
}

export const spineCarriesText = (spineMm: number): boolean =>
  spineMm >= BINDING_SPEC.minSpineTextMm;

export const spineNeedsBinderyCheck = (spineMm: number): boolean =>
  spineMm < BINDING_SPEC.askBinderyBelowMm;

export interface SpreadGeometry {
  /** 재단 여백 포함 */
  widthMm: number;
  heightMm: number;
  /** 재단 뒤 */
  trimmedWidthMm: number;
  trimmedHeightMm: number;
  backLeftMm: number;
  spineLeftMm: number;
  frontLeftMm: number;
  /** 세 판(뒷표지 · 책등 · 앞표지)의 윗변 — 재단 여백 안쪽 */
  panelTopMm: number;
  spineMm: number;
}

/** 표지 펼침 — 뒷표지 | 책등 | 앞표지, 둘레에 재단 여백 */
export function spreadGeometry(spineMm: number): SpreadGeometry {
  if (!(spineMm > 0)) throw new Error("책등 두께가 올바르지 않습니다.");
  const { bleedMm: b, trimWidthMm: w, trimHeightMm: h } = BINDING_SPEC;
  return {
    widthMm: tenth(w + spineMm + w + 2 * b),
    heightMm: tenth(h + 2 * b),
    trimmedWidthMm: tenth(w + spineMm + w),
    trimmedHeightMm: h,
    backLeftMm: b,
    spineLeftMm: b + w,
    frontLeftMm: tenth(b + w + spineMm),
    panelTopMm: b,
    spineMm,
  };
}
