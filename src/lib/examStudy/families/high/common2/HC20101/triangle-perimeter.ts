/**
 * 1-6 세 꼭짓점이 주어진 삼각형의 둘레의 길이 (기본 · 단답형 · 그림 ○ 삼각형). 설계 §1 #6.
 *
 * 판단: 세 변의 길이를 거리의 공식으로 구해 더하고, 근호를 정리하여 같은 근호끼리 묶는다.
 * 갈래: 축에 나란한 변이 있다(그 변은 좌표의 차) / 비스듬한 변만 있고 정수이거나 같은 근호로 묶이는 항이 있다 / 묶이는 항이 없다.
 *
 * 같은 수: 세 꼭짓점의 이름 · 차례 · 평행이동 · 대칭 · 회전 · 배수를 지운 삼각형의 열쇠(`triKey`). 삼각형을 주는 다른
 * 유형(모양 판정 · 세 점에서 같은 거리)과 같은 열쇠를 써서 같은 삼각형에 묻는 것만 바꾼 문항을 고르지 않는다.
 */
import { E, need, plus, res, type Sum } from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  P,
  clear,
  d2,
  drawnOf,
  figure,
  pick,
  rootParts,
  rootSum,
  rt,
  triKey,
  wr,
} from "./kit";

const KEY = "triangle-perimeter";
type Args = [ax: number, ay: number, bx: number, by: number, cx: number, cy: number];
const R = [-6, -4, -2, 2, 4, 6, -5, -3, 3, 5];
/**
 * 세 꼭짓점. 발문에 좌표를 적지 않고 그림에서 읽게 하므로(검토 12) 이름은 왼쪽부터 A, B, C 로 붙인다 — 검산이 그림의
 * 점만으로 이름까지 다시 세운다.
 */
const ptsOf = (...a: Args): [Pt, Pt, Pt] => {
  const ps: Pt[] = [
    [a[0], a[1]],
    [a[2], a[3]],
    [a[4], a[5]],
  ];
  ps.sort((p, q) => p[0] - q[0]);
  return [ps[0]!, ps[1]!, ps[2]!];
};
const area2 = ([a, b, c]: readonly Pt[]) =>
  (b![0] - a![0]) * (c![1] - a![1]) - (b![1] - a![1]) * (c![0] - a![0]);
const sides = (ps: readonly [Pt, Pt, Pt]) =>
  [d2(ps[0], ps[1]), d2(ps[1], ps[2]), d2(ps[2], ps[0])] as const;
const BRANCH = [
  "축에 나란한 변이 있다",
  "비스듬한 변만 있고 묶이는 항이 있다",
  "비스듬한 변만 있고 묶이는 항이 없다",
];
function branchOf(...a: Args) {
  const ps = ptsOf(...a);
  const pairs = [
    [ps[0], ps[1]],
    [ps[1], ps[2]],
    [ps[2], ps[0]],
  ] as const;
  if (pairs.some(([p, q]) => p[0] === q[0] || p[1] === q[1])) return 0;
  const rs = sides(ps).map((v) => rootParts(v)[1]);
  return new Set(rs).size < 3 || rs.includes(1) ? 1 : 2;
}

export const trianglePerimeter = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "세 꼭짓점이 주어진 삼각형의 둘레의 길이",
  ability: "calculation",
  plan: "세 변의 길이를 두 점 사이의 거리의 공식으로 각각 구해 더하고, 근호를 정리하여 같은 근호끼리 묶는다.",
  why: "두 점 사이의 거리의 공식을 세 번 쓰고 근호를 정리한다. 경우를 나누는 판단은 없다.",
  concepts: [2],
  pre: [],
  figure: { only: "세 꼭짓점 A, B, C 의 좌표" },
  prompt: `그림과 같이 좌표평면 위에 세 점 $${P("A")}$, $${P("B")}$, $${P("C")}$가 있다. 삼각형 $${P("ABC")}$의 둘레의 길이를 구하시오.`,
  args: [],
  more: {
    domain: "꼭짓점의 좌표는 절댓값 2 ~ 6 의 정수",
    when: "세 점이 한 직선 위에 있지 않다. 그림의 좌표 이름표가 이웃한 점선이나 축의 수에 붙지 않는다.",
    branch: BRANCH.join(" / "),
    load: "변의 길이의 제곱은 100 이하, 근호 안의 수는 정리한 뒤 30 이하",
    each: () => {
      const out: Args[] = [];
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
                  // 그림의 점선이 겹치지 않게(x좌표 · y좌표가 모두 다른 세 점) · 변의 길이를 먼저 거른다
                  if (new Set(ps.map((p) => p[0])).size < 3 || new Set(ps.map((p) => p[1])).size < 3) continue;
                  if (sides(ps as [Pt, Pt, Pt]).some((v) => v > 100 || rootParts(v)[1] > 30)) continue;
                  out.push([ax, ay, bx, by, cx, cy]);
                }
      return pick(out, KEY);
    },
    test: (...a) => {
      const ps = ptsOf(...a);
      const s = sides(ps);
      // 검토 3: 두 좌표 모두 차 대신 합을 써서 구한 둘레
      const sumSides = [0, 1, 2].map((i) => {
        const [p, q] = [ps[i]!, ps[(i + 1) % 3]!];
        return (p[0] + q[0]) ** 2 + (p[1] + q[1]) ** 2;
      });
      return (
        (new Set(ps.map((p) => p[0])).size < 3 && "x좌표가 같은 꼭짓점이 있다(이름을 왼쪽부터 붙인다)") ||
        (s.some((v) => v > 100) && "변이 길다") ||
        (s.some((v) => rootParts(v)[1] > 30) && "근호 안의 수가 크다") ||
        (rootSum(sumSides) === rootSum(s) && "좌표의 차 대신 합을 써도 같은 둘레이다")
      );
    },
    twin: (...a) => triKey(ptsOf(...a)),
    same: (...a) => [triKey(ptsOf(...a))],
    count: 10,
  },
  make(...a) {
    const ps = ptsOf(...a);
    const [A, B, C] = ps;
    const s = sides(ps);
    const line = (p: Pt, q: Pt, name: string, v: number) => {
      // 축에 나란한 변은 다른 좌표의 차의 절댓값이다.
      if (p[0] === q[0] || p[1] === q[1]) {
        const [s, t] = p[0] === q[0] ? [p[1], q[1]] : [p[0], q[0]];
        return `$\\overline{${P(name)}}=|${t}-${wr(s)}|=${Math.abs(t - s)}$`;
      }
      const raw = `\\sqrt{${wr(q[0] - p[0])}^2+${wr(q[1] - p[1])}^2}`;
      const tidy = rt(v);
      return `$\\overline{${P(name)}}=${raw}=${tidy === `\\sqrt{${v}}` ? tidy : `\\sqrt{${v}}=${tidy}`}$`;
    };
    const total = rootSum(s);
    return {
      branch: BRANCH[branchOf(...a)]!,
      slots: [],
      answer: `$${total}$`,
      steps: [
        `세 변의 길이를 두 점 사이의 거리의 공식으로 구한다.`,
        `${line(A, B, "AB", s[0])}, ${line(B, C, "BC", s[1])}, ${line(C, A, "CA", s[2])}`,
        `따라서 둘레의 길이는 $${s.map(rt).join("+")}${s.map(rt).join("+") === total ? "" : `=${total}`}$이다.`,
      ],
      figure: figure({
        dots: [
          { at: A, name: "A" },
          { at: B, name: "B" },
          { at: C, name: "C" },
        ],
        polygons: [[A, B, C]],
      }),
    };
  },
  check(_slots, _form, _choices, g) {
    // 발문에 좌표가 없다: 그림에서 두 좌표를 다 읽을 수 있는 점 셋을 왼쪽부터 A, B, C 로 읽는다.
    need(
      ["A", "B", "C"].every((n) => g.names.includes(n)) && g.marks.length === 3,
      "그림에서 세 꼭짓점의 좌표를 읽을 수 없습니다.",
    );
    const ps: Pt[] = g.marks.map(([x, y]) => [x, y] as const);
    need(new Set(ps.map((p) => p[0])).size === 3, "x좌표가 같은 꼭짓점이 있습니다.");
    need(!!area2(ps), "세 점이 한 직선 위에 있습니다.");
    // 다른 길: 변마다 √(Δx²+Δy²) 를 그대로 더한다(정리는 검산의 파서가 한다).
    let sum: Sum = new Map();
    for (let i = 0; i < 3; i++) {
      const [p, q] = [ps[i]!, ps[(i + 1) % 3]!];
      sum = plus(sum, E(`\\sqrt{${(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2}}`));
    }
    return withGraph(
      res(sum),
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
