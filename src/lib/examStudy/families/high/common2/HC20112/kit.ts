/**
 * HC20112 «자취의 방정식»의 공용 도구. 원의 글 · 다시 읽기는 HC20110 `kit.ts`, 앞 차시가 쓴 원은 HC20111 `kit.ts` 를 가져다 쓴다
 * (그 파일들은 고치지 않는다). 낱말 거름은 이 파일의 `scrub` — «자취»는 이 차시의 낱말이다.
 */
import type { HighCase } from "../../spec";
import { usedBefore as usedIn110 } from "../HC20111/kit";

export {
  ft,
  gcd,
  general,
  pick,
  poly,
  pt,
  readCircle,
  span,
  sqText,
  standard,
  tail,
} from "../HC20110/kit";
export { P, seg } from "../HC20108/kit";

/**
 * HC20111 이 쓴 원(2026-12-26 `575587aee` 의 96문항 글에서 표준형을 읽어 모은 50개). 열쇠는 «|h| · |k|(작은 것 먼저) · r²».
 * HC20111 은 검토 뒤 닫힌다 — 그때 이 목록을 다시 뽑는다.
 */
const USED_IN_HC20111 = new Set(
  (
    "1|1|1 1|2|1 1|4|1 1|5|1 1|5|25 1|7|49 2|4|16 2|4|20 2|5|4 2|5|25 2|6|4 2|6|36 2|7|4 2|7|49 2|13|169 " +
    "3|4|25 3|6|45 3|7|9 4|5|25 4|6|16 4|6|52 4|7|49 5|5|25 5|6|25 5|6|36 5|7|25 5|8|25 5|11|25 5|13|194 " +
    "6|6|36 7|7|49 8|8|64 8|17|353 8|25|625 9|9|81 11|13|169 12|12|144 12|13|313 13|13|169 13|19|169 " +
    "14|25|625 15|17|514 17|17|289 18|25|625 20|29|1241 21|29|1282 22|25|625 25|25|625 29|29|841 37|37|1369"
  ).split(" "),
);
const shape = (h: number, k: number, r2: number) => {
  const [u, v] = [Math.abs(h), Math.abs(k)].sort((a, b) => a - b);
  return `${u}|${v}|${r2}`;
};
/** HC20110 · HC20111 에서 이미 쓴 원인가 */
export const usedBefore = (h: number, k: number, r2: number) =>
  usedIn110(h, k, r2) || USED_IN_HC20111.has(shape(h, k, r2));
/** 같은 원 열쇠(이 차시 안 — 유형 사이에 함께 쓴다) */
export const circleKey = (h: number, k: number, r2: number) =>
  `h2f12:circle:${shape(h, k, r2)}`;

/** 정수 벡터 (u, v) 의 돌리기(90° 의 배수) · 뒤집기 · 맞바꿈을 지운 꼴 «큰 것|작은 것» */
export const dihedral = (u: number, v: number) => {
  const [a, b] = [Math.abs(u), Math.abs(v)].sort((x, y) => y - x);
  return `${a}|${b}`;
};

/**
 * 두 점의 방향과 비, 묻는 것의 열쇠(첫 검토 fix-112a 1 — 12-1 · 12-8 · 12-10 이 함께 쓴다). 방향 B − A 는 공약수로 나눠
 * 돌리기 · 뒤집기 · 맞바꿈을 지우고, 비는 큰 것 먼저(비를 거꾸로 하면 두 점을 맞바꾼 것과 같다). 묻는 것이 같으면 같은 문항이다.
 */
export const dirRatioKey = (
  dx: number,
  dy: number,
  m: number,
  k: number,
  ask: "area" | "centre" | "tri",
) => {
  const gcdOf = (a: number, b: number): number => (b ? gcdOf(b, a % b) : a);
  const g = gcdOf(Math.abs(dx), Math.abs(dy)) || 1;
  return `h2f12:dirratio:${dihedral(dx / g, dy / g)}|${Math.max(m, k)}:${Math.min(m, k)}|${ask}`;
};

/** 뒤 차시 · 교육과정 밖의 낱말. «자취»는 이 차시의 낱말이다. */
const LATER =
  /접선|직선에 접|직선과 접|공통현|판별식|평행이동|대칭이동|아폴로니오스|포물선|외분|외접원|외심|수심/;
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
