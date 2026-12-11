/**
 * 한국어 안내 목소리에 넘길 글 — 문항 번호는 한자어 읽기를 한글로 적어 준다.
 * «13번»을 그대로 주면 합성기가 «열세 번»(세는 말)으로 읽은 일이 있었다(2026-12-10 하 세트 전사 검사).
 */
const SINO_DIGITS = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];

/** 0~9999 의 한자어 읽기(«20» → «이십», «15» → «십오»). 그 밖은 숫자 그대로. */
export function sinoKorean(value: number): string {
  if (!Number.isInteger(value) || value < 0 || value > 9999)
    return String(value);
  if (value === 0) return "영";
  const units = ["", "십", "백", "천"];
  const digits = String(value).split("").map(Number);
  let out = "";
  digits.forEach((digit, position) => {
    const unit = units[digits.length - 1 - position];
    if (digit === 0) return;
    out += (digit === 1 && unit ? "" : SINO_DIGITS[digit]) + unit;
  });
  return out;
}

/** «19번과 20번» → «십구 번과 이십 번». 번호 아닌 수(«2학년» 등)는 그대로 둔다. */
export function spokenItemNumbers(text: string): string {
  return text.replace(
    /(\d+)번/g,
    (_, digits: string) => `${sinoKorean(Number(digits))} 번`,
  );
}
