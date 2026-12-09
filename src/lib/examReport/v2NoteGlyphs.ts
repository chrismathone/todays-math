/**
 * 성적표 v2 한마디 — 실은 글꼴의 글리프 범위. 글자가 어느 글꼴로 찍히는지(Pretendard · 기호 부분 집합) 또는 글리프가 없는지(null).
 * 범위는 `v2NoteGlyphs.data.ts`(만드는 도구 `scripts/fonts/report-symbols/build.py` 가 적는다)에 있고,
 * `v2NoteGlyphs.test.ts` 가 `public/fonts/` 의 두 글꼴 파일 cmap 과 글자 하나하나 대조한다.
 */
import {
  PRETENDARD_RANGES,
  SYMBOL_RANGES,
  SYMBOL_WIDE,
} from "./v2NoteGlyphs.data";

function parse(text: string) {
  const out: number[] = [];
  for (const part of text.split(",")) {
    const [a, b] = part.split("-");
    out.push(parseInt(a, 16), parseInt(b ?? a, 16));
  }
  return out;
}
const PRETENDARD = parse(PRETENDARD_RANGES);
const SYMBOLS = parse(SYMBOL_RANGES);

function inRanges(ranges: number[], code: number) {
  let lo = 0;
  let hi = ranges.length / 2 - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (code < ranges[mid * 2]) hi = mid - 1;
    else if (code > ranges[mid * 2 + 1]) lo = mid + 1;
    else return true;
  }
  return false;
}

/** 이 글자를 찍는 실은 글꼴 — 글꼴 차례(Pretendard → Report Symbols)대로. 받는 글자 규칙 안의 글자만 범위에 있다. */
export function noteGlyphFont(code: number): "pretendard" | "symbols" | null {
  if (inRanges(PRETENDARD, code)) return "pretendard";
  if (inRanges(SYMBOLS, code)) return "symbols";
  return null;
}

/** 기호 글꼴에서 1.5em 보다 넓은 글자의 폭(em) — 전진 폭을 0.01 올림 + 0.05. */
export const SYMBOL_WIDE_EM: Record<string, number> = Object.fromEntries(
  Object.entries(SYMBOL_WIDE).map(([hex, em]) => [
    String.fromCodePoint(parseInt(hex, 16)),
    em,
  ]),
);
