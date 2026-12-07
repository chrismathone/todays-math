/**
 * 블로그용 총평지의 캡션 글 — 수식 평문화 · 난이도 표기 한글화(mathlab `section-blocks.ts` 의 두 함수 그대로).
 *
 * 클라이언트 번들에 들어간다 — 순수 함수만. 서버 섹션 PNG(satori) · 차트 주소로 엮던 V3 HTML 복사는
 * 켜진 화면 길이 부르지 않아 걷었다(리드 2026-12-07).
 */

/** 이미지용 수식 평문화 — satori는 KaTeX 불가. 간단 $...$ 만 처리(드묾). */
export function stripMathForImage(text: string): string {
  if (!text) return "";
  return text
    .replace(/\$\$?([^$]*)\$\$?/g, "$1")
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "$1/$2")
    .replace(/\\times/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\leq/g, "≤")
    .replace(/\\geq/g, "≥")
    .replace(/\\neq/g, "≠")
    .replace(/\^\{?2\}?/g, "²")
    .replace(/\^\{?3\}?/g, "³")
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** 이미지/요약 텍스트 정규화: 수식 평문화 + 난이도 영문(Lv3) → 한글(3단계) */
export function koImg(text: string): string {
  return stripMathForImage(text)
    .replace(/\bLv\.?\s*([1-5])(?![\d.])/gi, "$1단계")
    .replace(/\bLevel\s+([1-5])(?![\d.])/gi, "$1단계");
}
