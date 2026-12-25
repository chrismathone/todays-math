/**
 * 지문 엔진의 둘째 바퀴 — 여섯 묶음을 다 짓고 센 뒤(2026-12-25) 모자란 것을 채우는 배정. 첫 여섯 묶음은 이미 지어 은행에 있으므로 그
 * 배정은 한 글자도 바꾸지 않는다.
 *
 * `data/unmet.json` 은 첫 바퀴의 글 1,222편에 한 번도 안 나온 익힐 낱말 · 숙어다(고2 628 · 고3 588 …). 영국식 철자와 잘못 잘린 꼴은 뺐다.
 */
import unmet from "./data/unmet.json";
import type { UnitSlot } from "./plan";
import type { PassageGrade } from "./types";

/** 처음 배정대로 지은 묶음의 수 */
export const FIRST_ROUND = 6;
export const UNMET: Record<
  PassageGrade,
  { words: readonly string[]; phrases: readonly string[] }
> = unmet;

/** 둘째 바퀴 한 번에 짓는 글의 수를 어림한 값 — 여섯 묶음 */
const UNITS = 200;
/** 한 말이 한 바퀴에 후보로 가는 수 — 후보의 절반이 안 쓰인다 */
const TIMES = 5;
/**
 * 글 하나에 건넬 안 나온 말의 수. 많은 학년은 후보의 셋에 둘까지만 — 나머지는 한 번 나온 말을 다시 만나게 한다.
 */
export const freshCount = (list: readonly string[], most: number) =>
  Math.min(most, Math.max(2, Math.ceil((list.length * TIMES) / UNITS)));

/**
 * `nth` 번째 글 앞까지 건넨 안 나온 말의 수. 모두 다섯 번씩 가면 그만 건넨다 — 안 나온 말이 열 개뿐인 중3 은 같은 열 개를 묶음마다 일곱
 * 번씩 받아 골프 글이 한 묶음에 일곱 편이었다(12-25).
 */
export const freshBefore = (
  list: readonly string[],
  most: number,
  nth: number,
) => Math.min(nth * freshCount(list, most), list.length * TIMES);

/** 그 글의 후보 가운데 아직 안 나온 말 — 배정표에 칸을 더하지 않고 목록에서 바로 낸다 */
export function freshIn({
  grade,
  batch,
  targetWords,
  targetPhrases,
}: Pick<UnitSlot, "grade" | "batch" | "targetWords" | "targetPhrases">) {
  if (batch <= FIRST_ROUND) return { words: [], phrases: [] };
  const { words, phrases } = UNMET[grade];
  return {
    words: targetWords.filter((word) => words.includes(word)),
    phrases: targetPhrases.filter((phrase) => phrases.includes(phrase)),
  };
}
