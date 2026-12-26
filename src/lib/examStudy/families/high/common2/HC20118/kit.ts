/**
 * HC20118 «평행이동»의 공용 도구. 원의 글 · 다시 읽기 · 근호는 HC20117 `kit.ts`(→ HC20116 · HC20115)를 가져다 쓴다(그 파일들은 고치지 않는다).
 * 앞 차시가 쓴 원은 HC20117 의 목록에 HC20117 이 쓴 원을 더한다. 낱말 거름은 이 파일의 `scrub` — «평행이동» · «옮기다»는 이 차시의 낱말이고,
 * 대칭이동(HC20119 ~) · 벡터와 화살표 표기(총괄 HC20118 지시 10)는 쓰지 않는다.
 */
import type { HighCase } from "../../spec";
import { usedBefore as usedTo116 } from "../HC20117/kit";

export {
  circleText,
  gcd2,
  is345,
  lineOf,
  pick,
  poly,
  pt,
  readEq,
  readLine,
  rootText,
  span,
  standard,
  surd,
} from "../HC20117/kit";
export { distText, general, tail } from "../HC20116/kit";

/**
 * HC20117 이 쓴 원(2026-12-26 `eccf9a407` 의 70문항 발문에서 표준형 · 일반형을 읽어 모은 46개에, 발문이 상수로 둔 원 넷 —
 * 17-4 원의 상수의 답 · 17-8 반지름의 상수의 답). 열쇠는 «|h| · |k|(작은 것 먼저) · r²».
 */
const USED_IN_HC20117 = new Set(
  (
    "0|0|4 0|0|7 0|0|14 0|0|18 0|0|19 0|0|21 0|0|22 0|0|24 0|0|28 0|0|30 0|0|34 0|0|35 0|0|36 0|0|39 0|1|1 0|1|6 0|1|10 " +
    "0|1|13 0|1|14 0|1|20 0|1|25 0|2|4 0|2|18 0|2|26 0|3|14 0|3|15 0|3|16 0|3|17 0|3|27 0|3|36 1|1|2 1|2|3 1|2|24 1|3|3 " +
    "1|3|6 2|2|15 2|2|27 2|2|28 2|3|7 2|3|19 2|3|27 2|3|28 2|3|30 3|3|10 3|3|16 3|3|27 " +
    "2|2|21 0|3|4 0|2|13 2|3|30"
  ).split(" "),
);
const shape = (h: number, k: number, r2: number) => {
  const [u, v] = [Math.abs(h), Math.abs(k)].sort((a, b) => a - b);
  return `${u}|${v}|${r2}`;
};
/** HC20110 ~ HC20117 에서 이미 쓴 원인가 */
export const usedBefore = (h: number, k: number, r2: number) =>
  usedTo116(h, k, r2) || USED_IN_HC20117.has(shape(h, k, r2));

/** 음수를 괄호로 */
export const par = (n: number) => (n < 0 ? `(${n})` : `${n}`);
/** v + m 의 글(m 이 음수면 뺄셈) — m 은 0 이 아니다 */
export const plusText = (v: string | number, m: number) =>
  m < 0 ? `${v}-${-m}` : `${v}+${m}`;
/** v − m 의 글(m 이 음수면 덧셈) — m 은 0 이 아니다 */
export const minusText = (v: string | number, m: number) =>
  m < 0 ? `${v}+${-m}` : `${v}-${m}`;

/** «x축의 방향으로 m만큼, y축의 방향으로 n만큼» — 한 성분이 0 이면 그 축만 */
export function moveText(m: number, n: number) {
  const x = `$x$축의 방향으로 $${m}$만큼`;
  const y = `$y$축의 방향으로 $${n}$만큼`;
  if (n === 0) return x;
  if (m === 0) return y;
  return `${x}, ${y}`;
}

/**
 * 같은 문항 열쇠의 옮김 꼴: 부호 뒤집기(x 쪽 · y 쪽 따로) · x, y 맞바꿈을 지운 (|m|, |n|)(작은 것 먼저). 옮김에 함께 걸린 다른 수도
 * 같은 변환으로 지워야 하면 `pairs` 에 (x 쪽, y 쪽) 짝으로 넣는다.
 */
export function moveKey(m: number, n: number, ...pairs: [number, number][]) {
  const flip = (a: number, s: number) => (s < 0 ? -a : a);
  const sx = Math.sign(m) || 1;
  const sy = Math.sign(n) || 1;
  const xs = [Math.abs(m), ...pairs.map((p) => flip(p[0], sx))];
  const ys = [Math.abs(n), ...pairs.map((p) => flip(p[1], sy))];
  const a = xs.join(",");
  const b = ys.join(",");
  return a <= b ? `${a}|${b}` : `${b}|${a}`;
}

/** 뒤 차시 · 교육과정 밖의 낱말과 표기 */
const LATER =
  /대칭이동|벡터|\\to\b|\\rightarrow|\\overrightarrow|\\mapsto|공통접선|공통현|아폴로니오스|외분|외접원|외심|수심|산술평균|기하평균|삼각비|sin|cos|tan/;
export function scrub(item: HighCase, stem = ""): HighCase {
  const texts = [
    stem,
    item.answer,
    ...item.steps.flatMap((s) => (typeof s === "string" ? [s] : s.slice(0, 4))),
    ...(item.wrong ?? []).map((w) => w[1]),
  ].filter((t): t is string => typeof t === "string");
  for (const t of texts) {
    const hit = LATER.exec(t);
    if (hit) throw Error(`뒤 차시의 낱말 «${hit[0]}»: ${t.slice(0, 40)}`);
  }
  return item;
}
