/**
 * HC20116 «원의 접선의 방정식(1)»의 공용 도구. 원의 글 · 다시 읽기 · 앞 차시가 쓴 원은 HC20115 `kit.ts` 를 가져다 쓴다(그 파일은
 * 고치지 않는다). 낱말 거름은 이 파일의 `scrub` — «접선» · «접점»은 이 차시의 낱말이고, 평행이동(뒤 차시)과 원 밖의 점에서 그은 접선 ·
 * 접선의 길이(HC20117)는 쓰지 않는다(총괄 HC20116 지시 1).
 */
import type { HighCase } from "../../spec";
import { usedBefore as usedTo114, poly } from "../HC20115/kit";

export {
  dist2,
  distText,
  ft,
  gcd,
  general,
  lineText,
  pick,
  poly,
  pt,
  readEq,
  readLine,
  rootText,
  span,
  standard,
  tail,
} from "../HC20115/kit";

/**
 * HC20115 가 쓴 원(2026-12-26 `fdb60e6de` 의 86문항 글에서 표준형을 읽어 모은 61개). 열쇠는 «|h| · |k|(작은 것 먼저) · r²».
 * HC20115 는 검토 뒤 닫힌다 — 그때 이 목록을 다시 뽑는다.
 */
const USED_IN_HC20115 = new Set(
  (
    "0|2|5 0|3|5 0|3|8 0|3|10 0|3|20 0|3|21 0|4|18 0|4|20 1|1|5 1|1|17 1|2|2 1|2|5 1|2|14 1|2|21 1|2|26 1|2|27 1|2|28 " +
    "1|2|29 1|2|30 1|3|2 1|3|13 1|3|18 1|3|37 1|4|2 1|4|5 1|4|17 2|2|1 2|2|6 2|2|10 2|2|18 2|2|20 2|2|25 2|3|8 2|3|10 " +
    "2|3|20 2|3|21 2|3|26 2|3|41 2|4|8 2|4|9 2|4|12 2|4|20 2|4|27 2|4|36 2|5|53 3|3|2 3|3|8 3|3|18 3|3|22 3|3|36 3|4|2 " +
    "3|4|16 3|4|25 3|4|27 3|4|45 3|6|62 4|4|4 4|4|5 4|4|18 4|4|42 5|5|41 " +
    // 재검토 반영 61aea4ab6 에서 새로 들어온 원
    "1|3|22"
  ).split(" "),
);
const shape = (h: number, k: number, r2: number) => {
  const [u, v] = [Math.abs(h), Math.abs(k)].sort((a, b) => a - b);
  return `${u}|${v}|${r2}`;
};
/** HC20110 ~ HC20115 에서 이미 쓴 원인가 */
export const usedBefore = (h: number, k: number, r2: number) =>
  usedTo114(h, k, r2) || USED_IN_HC20115.has(shape(h, k, r2));

export const gcd2 = (a: number, b: number): number =>
  b === 0 ? Math.abs(a) : gcd2(b, a % b);

/** √N = s√t (t 는 제곱 인수가 없는 수) */
export function splitRoot(N: number): [number, number] {
  let s = 1;
  let t = N;
  for (let f = 2; f * f <= t; f++)
    while (t % (f * f) === 0) {
      t /= f * f;
      s *= f;
    }
  return [s, t];
}

/** (a/b)·√N 의 값과 글. 부호는 a 가 진다. */
export function surd(a: number, b: number, N: number) {
  const [s, t] = splitRoot(N);
  let num = a * s;
  let den = b;
  if (den < 0) [num, den] = [-num, -den];
  const g = gcd2(Math.abs(num), den) || 1;
  num /= g;
  den /= g;
  const sign = num < 0 ? "-" : "";
  const n = Math.abs(num);
  const root = t === 1 ? "" : `\\sqrt{${t}}`;
  const top = t === 1 ? `${n}` : n === 1 ? root : `${n}${root}`;
  const text =
    num === 0
      ? "0"
      : den === 1
        ? `${sign}${top}`
        : `${sign}\\dfrac{${top}}{${den}}`;
  return { value: (num / den) * Math.sqrt(t), text, rational: t === 1 };
}

/** 기울기 p/q 의 글(계수 자리: 1 이면 비우고, −1 이면 «−») */
export function slopeText(p: number, q: number, coefficient = false) {
  const g = gcd2(Math.abs(p), Math.abs(q)) || 1;
  let [a, b] = [p / g, q / g];
  if (b < 0) [a, b] = [-a, -b];
  const sign = a < 0 ? "-" : "";
  const n = Math.abs(a);
  if (b === 1) return coefficient && n === 1 ? sign : `${sign}${n}`;
  return `${sign}\\dfrac{${n}}{${b}}`;
}

/** 직선 y = (p/q)x + n 의 글. n 은 `surd` 의 글과 값. */
export function slopeLine(
  p: number,
  q: number,
  n: { text: string; value: number },
) {
  const m = p === 0 ? "" : `${slopeText(p, q, true)}x`;
  const tailText =
    Math.abs(n.value) < 1e-12
      ? ""
      : n.text.startsWith("-")
        ? n.text
        : m
          ? `+${n.text}`
          : n.text;
  return `y=${m}${tailText || (m ? "" : "0")}`;
}

/**
 * 기울기가 주어진 접선(16-1 · 16-3 · 16-4 · 16-8)이 함께 쓰는 열쇠: 반지름의 제곱과 기울기의 크기 |p|, |q|(작은 것 먼저 — x 와 y 를
 * 바꾸면 기울기가 역수가 된다). 기울기의 부호를 바꾼 짝 · 뒤집은 짝은 같은 문항.
 */
export const slopeKey = (R: number, p: number, q: number) => {
  const g = gcd2(Math.abs(p), Math.abs(q)) || 1;
  const [u, v] = [Math.abs(p) / g, Math.abs(q) / g].sort((x, y) => x - y);
  return `h2f16:slope:${R}|${u}|${v}`;
};
/**
 * 한 유형 안에서만 쓰는 열쇠: 반지름의 제곱을 제곱 인수를 지운 수로 적는다 — 반지름의 비가 유리수인 두 원(9 와 25)은 늘인 같은 문항이다
 * (첫 검토 1-3). 유형이 다르면 묻는 것이 달라 남긴다(첫 검토 2-3).
 */
export const slopeScaled = (type: string, R: number, p: number, q: number) =>
  slopeKey(splitRoot(R)[1], p, q).replace(
    "h2f16:slope:",
    `h2f16:slopeS:${type}:`,
  );

/** 중심에서 접점까지 (u, v) 와 r² 를 부호 · 맞바꿈으로 지운 꼴 «r²|작은|큰» */
export function pointShape(u: number, v: number, R: number) {
  const [a, b] = [Math.abs(u), Math.abs(v)].sort((x, y) => x - y);
  return `${R}|${a}|${b}`;
}

/**
 * 원 위의 점에서의 접선 · 넓이 · 접점 · 조건을 만족하는 점은 같은 원과 같은 접점의 모양을 함께 쓰지 않는다(첫 검토 2-3).
 * 고르는 차례가 앞인 유형(16-2 · 16-7)이 새로 고를 때, 뒤 유형(16-5 · 16-6 · 16-7 · 16-10)이 2026-12-26 첫 검토 판(`34dcebad1`)에서
 * 쓴 꼴을 피한다 — 앞 유형이 이기면 검토를 통과한 뒤 유형의 문항이 바뀌기 때문이다. 뒤 유형의 문항이 바뀌면 이 목록을 다시 뽑는다.
 */
export const LATER_SHAPES = {
  // 16-5 · 16-6 · 16-7 · 16-10 이 쓴 꼴 — 16-2 가 피한다. 16-2 가 남기는 문항의 꼴(45|3|6 · 5|1|2 — 검토가 짝으로 짚지 않았다)은 뺐다
  forPoint: new Set(
    (
      "29|2|5 50|1|7 41|4|5 18|3|3 25|3|4 37|1|6 26|1|5 34|3|5 " + // 16-5
      "20|2|4 50|5|5 17|1|4 13|2|3 " + // 16-6
      "40|2|6 " + // 16-7
      "40|2|6 20|2|4 13|2|3 25|3|4"
    ) // 16-10
      .split(" "),
  ),
  // 16-10 이 쓴 꼴 — 16-7 이 피한다. 16-7 이 남기는 40|2|6(검토가 남겨도 된다고 한 짝)은 뺐다
  forContact: new Set("45|3|6 20|2|4 13|2|3 25|3|4 5|1|2".split(" ")),
};
/**
 * 첫 검토로 빠진 16-2 · 16-7 문항이 쥐고 있던 꼴. 뒤 유형(16-5 · 16-10)은 그 열쇠에 막혀 지금 문항을 골랐으므로, 빠진 뒤에도 계속 피해
 * 검토를 통과한 문항이 바뀌지 않게 한다.
 */
export const RESERVED_SHAPES = {
  // 빠진 16-2 의 21 · 22 · 23 · 24 — 16-5 가 피한다(같은 열쇠 `onpt`)
  point: new Set("40|2|6 17|1|4 20|2|4 13|2|3".split(" ")),
  // 빠진 16-7 의 46 — 16-10 이 피한다(같은 열쇠 `tp`)
  contact: new Set(["45|3|6"]),
};
/** 한 유형 안에서만 쓰는 열쇠: 위의 꼴에서 배수까지 지운다(첫 검토 1-4 — 원 10 과 점 (3, 1) 은 원 40 과 점 (−6, 2) 를 줄인 것) */
export function pointScaled(type: string, u: number, v: number, R: number) {
  let [a, b] = [Math.abs(u), Math.abs(v)].sort((x, y) => x - y);
  let g = gcd2(a, b) || 1;
  while (g > 1 && (a % g !== 0 || b % g !== 0 || R % (g * g) !== 0)) g--;
  [a, b] = [a / g, b / g];
  return `h2f16:pshapeS:${type}:${R / (g * g)}|${a}|${b}`;
}

/** 3 : 4 : 5 닮음꼴의 기울기(총괄 HC20116 지시 5 — 유형마다 절반까지) */
export const is345 = (p: number, q: number) => {
  const [u, v] = [Math.abs(p), Math.abs(q)].sort((x, y) => x - y);
  const g = gcd2(u, v) || 1;
  return u / g === 3 && v / g === 4;
};

/** 직선 ax + by + c = 0 의 글 */
export const lineOf = (a: number, b: number, c: number) =>
  `${poly([
    [a, "x"],
    [b, "y"],
    [c, ""],
  ])}=0`;

/** 뒤 차시 · 교육과정 밖의 낱말. «접선» · «접점» · «접한다»는 이 차시의 낱말이다. */
const LATER =
  /평행이동|옮기|옮긴|대칭이동|원 밖의 점에서|접선의 길이|공통접선|공통현|아폴로니오스|포물선|외분|외접원|외심|수심|산술평균|기하평균/;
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
