/**
 * 공통수학2 HC20101 ~ HC20104 의 **겹침 열쇠**. 평행이동 · 축 대칭 · x↔y 맞바꿈 · 90° 회전(정사각형의 대칭 여덟)과,
 * 거리의 비만 묻는 유형의 배수를 지운 «표준 꼴» 을 만든다. 네 차시 전체에서 견주려고 열쇠에는 차시를 넣지 않고
 * «결정적인 판단» 의 이름(묶음)과 묻는 것을 넣는다 — 다른 차시에서 같은 배치 · 같은 물음이 나오면 겹침이다.
 *
 * 좌표축 · 원점이 문항에 뜻이 있으면(축 위의 점 · 원점까지의 거리 · 사분면) 평행이동은 지우지 않는다(`translate: false`).
 * 사분면을 묻는 유형은 대칭도 지우지 않는다(`turn: false`) — 제1사분면과 제2사분면은 답이 다르다.
 * 공용 틀에 기대지 않는다.
 */
import { gcd, type P } from "./geom";

/** 점 묶음. `ordered: false` 면 묶음 안의 차례를 지운다(꼭짓점의 이름을 바꾸어도 같은 문항). */
export type Group = { readonly pts: readonly P[]; readonly ordered?: boolean };
export type KeyOpts = {
  /** 평행이동을 지운다(기본 true) */
  translate?: boolean;
  /** 대칭 · 회전 여덟을 지운다(기본 true) */
  turn?: boolean;
  /** 배수를 지운다 — 거리의 비만 묻는 유형(기본 false) */
  scale?: boolean;
};

type T = (p: P) => P;
const D4: readonly T[] = [
  ([x, y]) => [x, y],
  ([x, y]) => [-x, y],
  ([x, y]) => [x, -y],
  ([x, y]) => [-x, -y],
  ([x, y]) => [y, x],
  ([x, y]) => [-y, x],
  ([x, y]) => [y, -x],
  ([x, y]) => [-y, -x],
];
const fix = (v: number) => {
  const r = Math.round(v * 1e6) / 1e6;
  return Object.is(r, -0) ? 0 : r;
};
const txt = (p: P) => `${fix(p[0])},${fix(p[1])}`;

/** 점 배치의 표준 꼴 */
export function layoutKey(groups: readonly Group[], opts: KeyOpts = {}): string {
  const { translate = true, turn = true, scale = false } = opts;
  const all = groups.flatMap((g) => g.pts);
  if (!all.length) return "";
  let best: string | undefined;
  for (const t of turn ? D4 : D4.slice(0, 1)) {
    let gs = groups.map((g) => ({ ...g, pts: g.pts.map(t) }));
    if (translate) {
      const flat = gs.flatMap((g) => g.pts);
      const [mx, my] = [Math.min(...flat.map((p) => p[0])), Math.min(...flat.map((p) => p[1]))];
      gs = gs.map((g) => ({ ...g, pts: g.pts.map(([x, y]) => [x - mx, y - my] as const) }));
    }
    if (scale) {
      const vs = gs.flatMap((g) => g.pts.flat());
      if (!vs.every((v) => Number.isInteger(fix(v)))) throw new Error("layoutKey: 배수를 지우려면 정수 좌표여야 한다");
      const k = vs.reduce((a, v) => gcd(a, fix(v)), 0) || 1;
      gs = gs.map((g) => ({ ...g, pts: g.pts.map(([x, y]) => [x / k, y / k] as const) }));
    }
    const s = gs
      .map((g) => {
        const ps = g.pts.map(txt);
        return (g.ordered === false ? [...ps].sort() : ps).join(" ");
      })
      .join(" | ");
    if (best === undefined || s < best) best = s;
  }
  return best!;
}

/**
 * 문항의 겹침 열쇠: 결정적인 판단(묶음) · 묻는 것 · 점 배치의 표준 꼴 · 배치 밖의 수(비 · 거리 · 범위).
 * 같은 문항을 다르게 적는 길(예: A 와 B 를 바꾸면 m:n 이 n:m)은 `variants` 로 함께 주면 그 가운데 가장 작은 것을 쓴다.
 */
export function itemKey(
  bundle: string,
  ask: string,
  variants: readonly { groups: readonly Group[]; extra?: readonly (number | string)[] }[],
  opts: KeyOpts = {},
): string {
  const ks = variants.map(({ groups, extra = [] }) => `${layoutKey(groups, opts)} # ${extra.map(String).join(",")}`);
  return `${bundle}/${ask}: ${ks.sort()[0]}`;
}

/** 비 m:n 의 표준 꼴(배수를 지운다) */
export const ratio = (m: number, n: number): string => {
  const g = gcd(m, n) || 1;
  return `${m / g}:${n / g}`;
};

/** 같은 열쇠가 둘 이상의 유형(또는 문항)에 걸린 것 — 네 차시 전체 목록을 넣는다. */
export function clashes(entries: readonly { id: string; key: string }[]): { key: string; ids: string[] }[] {
  const by = new Map<string, string[]>();
  for (const { id, key } of entries) by.set(key, [...(by.get(key) ?? []), id]);
  return [...by].filter(([, ids]) => ids.length > 1).map(([key, ids]) => ({ key, ids }));
}
