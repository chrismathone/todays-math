import { gcd2, pick } from "../HC20119/kit";

export {
  minusText,
  par,
  plusText,
  poly,
  pt,
  span,
  scrub,
  lineOf,
  readLine,
  rootText,
} from "../HC20119/kit";

/** 좌표평면을 함께 옮기고 뒤집거나 늘여도 같은 방향이다. HC20103의 end 열쇠와 같은 꼴. */
export function direction(x: number, y: number) {
  const g = gcd2(x, y);
  return [Math.abs(x) / g, Math.abs(y) / g].sort((a, b) => a - b).join(":");
}

/** 각 갈래 안에서도 묻는 것과 조건을 번갈아 낸다. */
export function interleave<T>(key: string, groups: T[][]) {
  const lanes = groups.map((g, i) => pick(g, `${key}:${i}`, 30));
  const out: T[] = [];
  for (let i = 0; lanes.some((row) => i < row.length); i++)
    for (const row of lanes) if (i < row.length) out.push(row[i]!);
  return out;
}
