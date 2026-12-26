/**
 * HC20113 «두 원의 교점을 지나는 도형의 방정식»의 공용 도구. 원의 글 · 다시 읽기는 HC20110 `kit.ts`, 앞 차시가 쓴 원은 HC20112 `kit.ts` 를
 * 가져다 쓴다(그 파일들은 고치지 않는다). 낱말 거름은 이 파일의 `scrub` — «공통현»은 이 차시의 낱말이다.
 */
import { E, coef, int, minus, need, put } from "../../check";
import type { HighCase } from "../../spec";
import { usedBefore as usedTo111 } from "../HC20112/kit";
import { pick, span } from "../HC20110/kit";

export {
  ft,
  gcd,
  general,
  pick,
  poly,
  pt,
  readCircle,
  rootText,
  span,
  sqText,
  standard,
  tail,
} from "../HC20110/kit";
export { P, seg } from "../HC20108/kit";
export { dihedral } from "../HC20112/kit";

/**
 * HC20112 가 쓴 원(2026-12-26 `4d847eb5f` 의 84문항 글에서 표준형을 읽어 모은 91개 + 첫 검토 고침 `3c8abaa6e` 에서 새로 생긴 7개). 열쇠는 «|h| · |k|(작은 것 먼저) · r²».
 * HC20112 는 검토 뒤 닫힌다 — 그때 이 목록을 다시 뽑는다.
 */
const USED_IN_HC20112 = new Set(
  (
    "0|0|8 0|1|2 0|1|4 0|1|5 0|1|12 0|1|17 0|1|19 0|1|27 0|2|29 0|3|6 0|3|9 0|3|18 0|3|72 0|4|2 0|4|26 0|5|18 0|8|36 " +
    "1|1|3 1|1|4 1|1|8 1|1|10 1|1|11 1|1|13 1|1|14 1|1|20 1|1|27 1|2|4 1|2|7 1|2|8 1|2|9 1|2|17 1|2|54 1|2|56 1|2|81 " +
    "1|3|8 1|3|12 1|3|16 1|3|27 1|3|36 1|3|60 1|3|64 1|4|3 1|4|4 1|4|13 1|5|4 1|5|9 1|6|4 1|6|8 1|10|64 " +
    "2|2|2 2|2|5 2|2|8 2|2|9 2|2|36 2|3|2 2|3|3 2|3|4 2|3|15 2|3|17 2|3|18 2|3|81 2|3|144 2|4|2 2|4|4 2|4|17 2|11|36 " +
    "3|3|4 3|3|5 3|3|20 3|3|45 3|3|75 3|3|76 3|4|9 3|7|52 3|8|72 3|10|144 3|12|68 4|6|4 4|6|9 4|10|18 5|5|4 6|6|4 " +
    "6|10|40 6|12|144 8|10|100 9|9|32 9|9|72 9|10|80 9|12|180 10|10|128 10|10|288 " +
    "0|3|2 2|2|3 2|4|10 2|7|4 2|13|104 4|12|45 5|6|9"
  ).split(" "),
);
const shape = (h: number, k: number, r2: number) => {
  const [u, v] = [Math.abs(h), Math.abs(k)].sort((a, b) => a - b);
  return `${u}|${v}|${r2}`;
};
/** HC20110 ~ HC20112 에서 이미 쓴 원인가 */
export const usedBefore = (h: number, k: number, r2: number) =>
  usedTo111(h, k, r2) || USED_IN_HC20112.has(shape(h, k, r2));

/**
 * 두 원의 짝 열쇠(차시 안 유형 사이에 함께 쓴다): 옮기기 · 돌리기 · 뒤집기 · 맞바꿈을 지운 꼴 —
 * 두 중심 사이의 거리의 제곱과 두 반지름의 제곱(작은 것 먼저).
 */
export const pairKey = (
  h1: number,
  k1: number,
  R1: number,
  h2: number,
  k2: number,
  R2: number,
) => {
  const d2 = (h1 - h2) ** 2 + (k1 - k2) ** 2;
  const [a, b] = [R1, R2].sort((x, y) => x - y);
  return `h2f13:pair:${d2}|${a}|${b}`;
};

/** 두 원이 서로 다른 두 점에서 만나는가(저작 쪽 확인 — 문항에서는 묻지 않는다) */
export const meetTwice = (
  h1: number,
  k1: number,
  R1: number,
  h2: number,
  k2: number,
  R2: number,
) => {
  const d = Math.hypot(h1 - h2, k1 - k2);
  const [r1, r2] = [Math.sqrt(R1), Math.sqrt(R2)];
  return d > Math.abs(r1 - r2) + 1e-9 && d < r1 + r2 - 1e-9;
};

type Pair = readonly [number, number, number, number, number, number];
/**
 * 공통현이 좌표축 자체인 짝(상수항이 같고 x 또는 y 의 계수도 같다): 두 교점이 x² + Ax + C = 0 (또는 y 의) 근이라 다른 쪽 계수가
 * 공통현의 길이 · 중점에 쓰이지 않는다(변조) — 길이를 다루는 유형은 뺀다.
 */
export const chordOnAxis = (
  h1: number,
  k1: number,
  R1: number,
  h2: number,
  k2: number,
  R2: number,
) =>
  h1 * h1 + k1 * k1 - R1 === h2 * h2 + k2 * k2 - R2 && (h1 === h2 || k1 === k2);

const CIRCLES: (readonly [number, number, number])[] = span(-4, 4).flatMap(
  (h) => span(-4, 4).flatMap((k) => span(2, 30).map((R) => [h, k, R] as const)),
);
/**
 * 중심 −4 ~ 4 의 정수 좌표 · 반지름의 제곱 `minR` ~ 30 인 두 원의 짝을 고른다: 앞 원 `first` 개를 섞어 고르고, 원마다 그 원과 중심이
 * 다르고 두 점에서 만나는 원 `second` 개를 섞어 고른다. 앞 차시가 쓴 원은 뺀다. (짝 전부 424만을 섞으면 유형마다 5초가 든다 —
 * 범위 시험의 시간.)
 */
export const samplePairs = (
  salt: string,
  first: number,
  second: number,
  minR = 2,
): Pair[] => {
  const list = pick(
    CIRCLES.filter(([h, k, R]) => R >= minR && !usedBefore(h, k, R)),
    `${salt}:a`,
    first,
  ).flatMap(([h1, k1, R1]) =>
    pick(
      CIRCLES.filter(
        ([h2, k2, R2]) =>
          (h1 !== h2 || k1 !== k2) &&
          R2 >= minR &&
          !usedBefore(h2, k2, R2) &&
          meetTwice(h1, k1, R1, h2, k2, R2),
      ),
      `${salt}:${h1}|${k1}|${R1}`,
      second,
    ).map(([h2, k2, R2]) => [h1, k1, R1, h2, k2, R2] as const),
  );
  // 한 원의 짝이 줄지어 나오지 않게 한 번 더 섞는다
  return pick(list, `${salt}:mix`, list.length);
};

/**
 * 인쇄된 원의 방정식(일반형 · 표준형 · 이차항의 계수가 1 이 아닌 꼴 «좌변=우변»)을 읽어 x² 의 계수로 나눈
 * x² + y² + Ax + By + C = 0 의 A, B, C 와 처음 이차항의 계수 `lead`, 중심과 반지름의 제곱을 돌려준다(검산 쪽에서 쓴다).
 */
export function readEq(text: string) {
  const [l, r = "0", ...rest] = text.split("=");
  need(!rest.length, "등호가 여럿입니다.");
  const S = minus(E(l!), E(r));
  const x2 = int(coef(coef(S, "x", 2), "y", 0));
  const y2 = int(coef(coef(S, "y", 2), "x", 0));
  need(x2 !== 0 && x2 === y2, "원의 방정식이 아닙니다.");
  need(int(coef(coef(S, "x", 1), "y", 1)) === 0, "xy 항이 있습니다.");
  const x1 = int(coef(coef(S, "x", 1), "y", 0));
  const y1 = int(coef(coef(S, "y", 1), "x", 0));
  const c0 = int(put(put(S, "x", 0), "y", 0));
  const [A, B, C] = [x1 / x2, y1 / x2, c0 / x2];
  const [h, k] = [-A / 2, -B / 2];
  const r2 = h * h + k * k - C;
  need(r2 > 0, "원이 아닙니다.");
  return { A, B, C, lead: x2, h, k, r2 };
}

/** 뒤 차시 · 교육과정 밖의 낱말. «공통현»은 이 차시의 낱말이다. */
const LATER =
  /접선|접한다|접하는|직선에 접|직선과 접|판별식|위치 관계|평행이동|대칭이동|아폴로니오스|포물선|외분|외접원|외심|수심/;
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
