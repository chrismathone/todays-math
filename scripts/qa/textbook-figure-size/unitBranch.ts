/**
 * 라벨 없는 엔진 그림의 **보고용 갈래** — 단원 코드 + 찾은 반복 단위 꼴(`svgRepeatedUnit`).
 * 제품 규칙이 아니다(제품은 단위 꼴 `solid` · `grid` · `cells` 만 안다). `measure-unit.ts` · `samples.ts` 가 같이 쓴다.
 * 단원 묶음은 2026-12-17 라벨 없는 3,504장을 단원마다 그려 보고 정했다.
 * 수직선 · 그래프는 라벨 없는 그림에 0장이다 — 눈금 수가 라벨이라 라벨 규칙을 탄다.
 */
import type { SvgRepeatedUnit } from "../../../src/lib/figure/figureUnitSize";

/** 전개도 — 정육면체(E51105) · 각기둥(E60203) · 원기둥(E61202 · J10703 · J10704) */
const NETS = new Set(["E51105", "E60203", "E61202", "J10703", "J10704"]);
/** 입체 — 직육면체 · 정육면체(E51102 · E60601) · 각기둥(E60201 · E60202) · 각뿔(E60204 · E60205) */
const SOLIDS = new Set([
  "E51102",
  "E60601",
  "E60201",
  "E60202",
  "E60204",
  "E60205",
]);

export const BRANCHES = [
  "쌓기나무",
  "입체",
  "전개도",
  "모눈",
  "무늬",
  "분수 띠",
  "원 · 원뿔 · 구",
  "한 도형 · 선",
] as const;
export type Branch = (typeof BRANCHES)[number];

export function branchOf(
  code: string,
  svg: string,
  unit: SvgRepeatedUnit | null,
): Branch {
  const u = code.slice(0, 6);
  if (u.startsWith("E609")) return "쌓기나무";
  if (NETS.has(u)) return "전개도";
  if (SOLIDS.has(u)) return "입체";
  if (unit?.kind === "grid") return "모눈";
  // 같은 조각이 되풀이되는데 모눈이 아니면 — 삼각형 · 사각형 조각(<polygon>)은 무늬, 직사각형 칸(<rect>)뿐이면 분수 띠
  if (unit) return /<polygon\b/.test(svg) ? "무늬" : "분수 띠";
  if (/<(circle|ellipse)\b/.test(svg) || /^E61(1|2)|^J1070/.test(u))
    return "원 · 원뿔 · 구";
  return "한 도형 · 선";
}
