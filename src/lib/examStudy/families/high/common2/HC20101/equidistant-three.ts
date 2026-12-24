/**
 * 1-10 세 점에서 같은 거리에 있는 점의 좌표 (응용 · 객관식 · 그림 ○ 삼각형, 구하는 점은 그리지 않는다). 설계 §1 #10.
 *
 * 묶음 «세 점에서 같은 거리». 판단: PA=PB, PA=PC 를 거리의 제곱으로 바꾸어 전개하면 이차항이 지워진 일차방정식 둘이 되고,
 * 이를 연립하여 푼다.
 * 갈래: 세 각이 모두 예각(점이 삼각형 안) / 직각삼각형(빗변의 중점) / 둔각삼각형(점이 삼각형 밖).
 *
 * 같은 수: 삼각형의 열쇠(`triKey`)를 삼각형을 주는 다른 유형과 함께 쓴다.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { aim, seat } from "../../more";
import { spec, type Wrong } from "../../spec";
import { P, clear, d2, drawnOf, figure, gcd, pick, triKey, xy } from "./kit";

const KEY = "equidistant-three";
export type Tri = [ax: number, ay: number, bx: number, by: number, cx: number, cy: number];
const R = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
export const ptsOf = (...a: Tri): Pt[] => [
  [a[0], a[1]],
  [a[2], a[3]],
  [a[4], a[5]],
];
export const area2 = ([a, b, c]: readonly Pt[]) =>
  (b![0] - a![0]) * (c![1] - a![1]) - (b![1] - a![1]) * (c![0] - a![0]);
/** 점 A 를 기준으로 PA²=PQ² 를 정리한 일차식의 계수 [x 의 계수, y 의 계수, 상수항(우변)] */
export const lineOf = (a: Pt, q: Pt) =>
  [2 * (q[0] - a[0]), 2 * (q[1] - a[1]), q[0] ** 2 + q[1] ** 2 - a[0] ** 2 - a[1] ** 2] as const;
/** 일차식 둘의 해(크라메르). 해가 하나가 아니면 undefined */
export function meet(
  [a1, b1, c1]: readonly number[],
  [a2, b2, c2]: readonly number[],
): Pt | undefined {
  const det = a1! * b2! - a2! * b1!;
  if (!det) return undefined;
  return [(c1! * b2! - c2! * b1!) / det, (a1! * c2! - a2! * c1!) / det];
}
export const centerOf = (ps: readonly Pt[]) =>
  meet(lineOf(ps[0]!, ps[1]!), lineOf(ps[0]!, ps[2]!));
/** 가장 긴 변의 제곱과 나머지 두 제곱의 합으로 가른 갈래(0 예각 · 1 직각 · 2 둔각) */
export function kindOf(ps: readonly Pt[]) {
  const s = [0, 1, 2].map((i) => d2(ps[(i + 1) % 3]!, ps[(i + 2) % 3]!)).sort((x, y) => x - y);
  const t = s[0]! + s[1]!;
  return s[2]! < t ? 0 : s[2]! === t ? 1 : 2;
}
export const KIND = ["세 각이 모두 예각", "직각삼각형", "둔각삼각형"];
/** ax+by=c 의 글(공약수로 나눈 꼴) */
export function eqText(a: number, b: number, c: number) {
  // 공약수로 나누고 첫 계수를 양수로 둔다.
  const g = (gcd(gcd(a, b), c) || 1) * ((a || b) < 0 ? -1 : 1);
  const [u, v, w] = [a / g, b / g, c / g];
  const term = (k: number, x: string, first: boolean) =>
    k === 0 ? "" : `${k < 0 ? "-" : first ? "" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${x}`;
  return `${term(u, "x", true)}${term(v, "y", u === 0)}=${w}`;
}
const NAMES = ["A", "B", "C"];
const SIDES: readonly [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 0],
];
const segName = (i: number, j: number) => [NAMES[i]!, NAMES[j]!].sort().join("");

/** 오답마다 값 · 까닭 · 다른 길로 같은 잘못을 따라간 값 */
function slips(...a: Tri) {
  const ps = ptsOf(...a);
  const c = centerOf(ps)!;
  const out: { v: Pt; why: string; again: Pt }[] = [];
  // 두 일차식의 x, y 의 계수에서 2 를 빠뜨림
  const [l1, l2] = [lineOf(ps[0]!, ps[1]!), lineOf(ps[0]!, ps[2]!)];
  const half = meet([l1[0] / 2, l1[1] / 2, l1[2]], [l2[0] / 2, l2[1] / 2, l2[2]])!;
  out.push({
    v: half,
    why: "거리의 제곱을 전개할 때 $x$, $y$의 계수의 $2$를 빠뜨려 두 일차방정식을 세웠다.",
    again: [2 * c[0], 2 * c[1]],
  });
  for (const [i, j] of SIDES) {
    const m: Pt = [(ps[i]![0] + ps[j]![0]) / 2, (ps[i]![1] + ps[j]![1]) / 2];
    out.push({
      v: m,
      why: `$\\overline{${P("PA")}}=\\overline{${P("PB")}}=\\overline{${P("PC")}}$ 가운데 점 $${P(NAMES[i]!)}$, $${P(NAMES[j]!)}$까지의 거리만 보고 선분 $${P(segName(i, j))}$의 중점을 답했다.`,
      again: [ps[i]![0] + (ps[j]![0] - ps[i]![0]) / 2, ps[i]![1] + (ps[j]![1] - ps[i]![1]) / 2],
    });
  }
  out.push({
    v: [c[1], c[0]],
    why: "연립방정식의 해 $x$, $y$를 바꾸어 적었다.",
    again: [c[1], c[0]],
  });
  return out;
}
const isInt = (p: Pt) => Number.isInteger(p[0]) && Number.isInteger(p[1]);
function distinct(...a: Tri) {
  const c = centerOf(ptsOf(...a))!;
  // 정답과 부호만 다른 보기는 쓰지 않는다(보기 규칙 나).
  const seen = new Set<string>([`${c[0]},${c[1]}`, `${-c[0]},${-c[1]}`]);
  return slips(...a).filter((s) => {
    const t = `${s.v[0]},${s.v[1]}`;
    return isInt(s.v) && !seen.has(t) && !!seen.add(t);
  });
}
/** 삼각형 후보(격자점 · 이름표가 붙지 않음 · 점 P 가 0 이 아닌 정수 좌표) */
export function triangles(salt: string, slanted = false): Tri[] {
  const out: Tri[] = [];
  for (const ax of R)
    for (const ay of R)
      for (const bx of R)
        for (const by of R)
          for (const cx of R)
            for (const cy of R) {
              const ps: Pt[] = [
                [ax, ay],
                [bx, by],
                [cx, cy],
              ];
              if (!area2(ps) || !clear(ps)) continue;
              // 축에 나란한 변이 없는 삼각형만(서술형 — 두 식을 모두 전개하게)
              if (slanted && ps.some((p, i) => {
                const q = ps[(i + 1) % 3]!;
                return p[0] === q[0] || p[1] === q[1];
              }))
                continue;
              const c = centerOf(ps);
              if (!c || !isInt(c)) continue;
              out.push([ax, ay, bx, by, cx, cy]);
            }
  return pick(out, salt);
}
/** 풀이 줄(1-10 과 1-15 가 함께 쓴다) */
export function solveLines(...a: Tri) {
  const ps = ptsOf(...a);
  const [l1, l2] = [lineOf(ps[0]!, ps[1]!), lineOf(ps[0]!, ps[2]!)];
  const c = centerOf(ps)!;
  const sq = (q: Pt, x: string, y: string) =>
    `(${x}${q[0] < 0 ? "+" : "-"}${Math.abs(q[0])})^2+(${y}${q[1] < 0 ? "+" : "-"}${Math.abs(q[1])})^2`;
  return {
    c,
    l1,
    l2,
    ab: `$\\overline{${P("PA")}}^2=\\overline{${P("PB")}}^2$에서 $${sq(ps[0]!, "x", "y")}=${sq(ps[1]!, "x", "y")}$이고, 전개하면 $x^2$, $y^2$이 지워져 $${eqText(...l1)}$이다.`,
    ac: `$\\overline{${P("PA")}}^2=\\overline{${P("PC")}}^2$에서 $${sq(ps[0]!, "x", "y")}=${sq(ps[2]!, "x", "y")}$이고, 전개하면 $${eqText(...l2)}$이다.`,
    both: `두 일차방정식 $${eqText(...l1)}$, $${eqText(...l2)}$를 연립하여 풀면 $x=${c[0]}$, $y=${c[1]}$이다.`,
  };
}

export const equidistantThree = spec<Tri>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "세 점에서 같은 거리에 있는 점의 좌표",
  ability: "calculation",
  plan: "구하는 점을 (x, y)로 놓고 PA²=PB², PA²=PC² 를 전개하여 얻은 두 일차방정식을 연립하여 푼다.",
  why: "같은 거리의 조건 둘을 이차항이 지워진 일차방정식 둘로 바꾸고 연립한다. 판단이 두 단계로 이어진다.",
  concepts: [3],
  pre: [],
  bundle: "세 점에서 같은 거리",
  figure: { both: "세 점 A, B, C 의 좌표" },
  prompt: `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$에서 같은 거리에 있는 점 $${P("P")}$의 좌표는?`,
  args: [],
  more: {
    domain: "세 점의 좌표는 절댓값 2 ~ 6 의 정수",
    when: "세 점이 한 직선 위에 있지 않고, 구하는 점의 좌표가 0 이 아닌 정수이다. 정수인 서로 다른 오답 넷 이상.",
    branch: KIND.join(" / "),
    load: "구하는 점의 좌표의 절댓값 9 이하, 변의 길이의 제곱 100 이하",
    each: () => triangles(KEY),
    test: (...a) => {
      const ps = ptsOf(...a);
      const c = centerOf(ps)!;
      const flat = [0, 1, 2].filter((i) => {
        const [p, q] = [ps[i]!, ps[(i + 1) % 3]!];
        return p[0] === q[0] || p[1] === q[1];
      }).length;
      return (
        (flat >= 2 && "축에 나란한 두 변으로 직각이 보인다") ||
        ((c[0] === 0 || c[1] === 0) && "구하는 점이 좌표축 위에 있다") ||
        ((Math.abs(c[0]) > 9 || Math.abs(c[1]) > 9) && "구하는 점이 멀다") ||
        ([0, 1, 2].some((i) => d2(ps[i]!, ps[(i + 1) % 3]!) > 100) && "변이 길다") ||
        (distinct(...a).length < 4 && "서로 다른 오답이 넷이 안 된다")
      );
    },
    twin: (...a) => triKey(ptsOf(...a)),
    same: (...a) => [triKey(ptsOf(...a))],
    count: 10,
    audit: (...a) => {
      const ps = ptsOf(...a);
      const c = centerOf(ps)!;
      // 정답을 다른 길로: 세 점까지의 거리의 제곱이 같은가
      if (new Set(ps.map((p) => d2(p, c))).size !== 1) return "정답에서 세 점까지의 거리가 같지 않다";
      for (const s of slips(...a))
        if (s.v[0] !== s.again[0] || s.v[1] !== s.again[1])
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
      return false;
    },
  },
  make(...a) {
    const ps = ptsOf(...a);
    const L = solveLines(...a);
    const wrong: Wrong[] = distinct(...a).map((s) => [`$${xy(s.v[0], s.v[1])}$`, s.why]);
    return aim(
      {
        branch: KIND[kindOf(ps)]!,
        slots: [...a],
        answer: `$${xy(L.c[0], L.c[1])}$`,
        steps: [
          `점 $${P("P")}$의 좌표를 $(x, y)$라 하면 $\\overline{${P("PA")}}=\\overline{${P("PB")}}=\\overline{${P("PC")}}$이므로 거리의 제곱이 같다.`,
          L.ab,
          L.ac,
          L.both,
          `따라서 점 $${P("P")}$의 좌표는 $${xy(L.c[0], L.c[1])}$이다.`,
        ],
        wrong,
        figure: figure({
          dots: [
            { at: ps[0]!, name: "A" },
            { at: ps[1]!, name: "B" },
            { at: ps[2]!, name: "C" },
          ],
          polygons: [ps],
        }),
      },
      seat([...a]),
    );
  },
  check(slots, _form, _choices, g) {
    const v = slots.map(int);
    const ps: Pt[] = [
      [v[0]!, v[1]!],
      [v[2]!, v[3]!],
      [v[4]!, v[5]!],
    ];
    need(
      ["A", "B", "C"].every((n) => g.names.includes(n)) && g.marks.length === 3,
      "그림에 세 점이 없습니다.",
    );
    // 다른 길: 격자점을 차례로 넣어 세 점까지의 거리의 제곱이 모두 같은 점을 찾는다.
    const hits: Pt[] = [];
    for (let x = -30; x <= 30; x++)
      for (let y = -30; y <= 30; y++) {
        const q: Pt = [x, y];
        const s = ps.map((p) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2);
        if (s[0] === s[1] && s[1] === s[2]) hits.push(q);
      }
    need(hits.length === 1, "세 점에서 같은 거리에 있는 격자점이 하나가 아닙니다.");
    const [x, y] = hits[0]!;
    return withGraph(
      res(`$(${x}, ${y})$`, [x, y]),
      drawnOf({
        dots: [
          { at: ps[0]!, name: "A" },
          { at: ps[1]!, name: "B" },
          { at: ps[2]!, name: "C" },
        ],
        polygons: [ps],
      }),
    );
  },
});
