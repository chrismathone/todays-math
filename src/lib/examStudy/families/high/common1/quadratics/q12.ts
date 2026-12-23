/**
 * HC10212 이차함수의 최대·최소(1). 제한된 범위에서의 최댓값과 최솟값을 다룬다.
 *
 * 이차부등식은 뒤 차시에서 배우므로 범위를 정할 때 쓰지 않는다. 실생활과 도형의 활용은 HC10213에 둔다.
 */
import {
  E,
  coef,
  eq,
  int,
  minus,
  n,
  need,
  only,
  plus,
  power,
  put,
  q,
  range,
  rat,
  res,
  same,
  scale,
  solve,
  times,
  total,
  val,
  type Sum,
} from "../../check";
import { withGraph } from "../../graph";
import { P, sgn, wrap } from "../../mp";
import { plot } from "../../plot";
import { spec, type HighLessonSpecs } from "../../spec";
import { isReal, quadRoots } from "../equations/check";
import { ratio } from "../equations/kit";
import { tail } from "../kit";
import { cf } from "../linear";
import {
  X,
  axis,
  extremes,
  lineThrough,
  low,
  num,
  readings,
  size,
  span,
} from "./check";
import {
  at,
  boxed,
  branchOf,
  compare,
  ends,
  factorT,
  got,
  lead,
  lineAt,
  lineT,
  meeting,
  opens,
  peak,
  quadT,
  scored,
  split,
  squared,
  top,
  valueT,
  vertexT,
  type Tri,
} from "./kit";

const VERTEX = "m3-04-01-c15";
const AXIS = "m3-04-01-c12";
const Y_CUT = "m3-04-02-c2";
const POINT = "m3-04-02-c7";
const EXTREME = "m3-04-03-c3";
const MINIMUM = "m3-04-03-c5";
const NONE = "m3-04-03-c4";
const INEQUALITY = "m2-02-02-c3";
const SPREAD = "m2-02-01-c10";
const SYSTEM = "m2-03-02-c3";
const SQUARES = "m3-03-01-c7";
const IDENTITY = "h1-01-07-c1";
const GROUP = "h1-01-12-c1";
const FOUR = "h1-01-12-c3";
const EVEN = "h1-01-12-c4";
const CONJ = "h1-02-03-c4";
const DISCRIMINANT = "h1-02-08-c1";
const VIETA = "h1-02-09-c1";
const MEET_X = "h1-02-11-c1";
const MEET_LINE = "h1-02-11-c2";

/** `3a+b`. 계수가 0이면 문자를 쓰지 않는다. */
const two = (u: number, a: string, b: string) => (u ? `${cf(u)}${a}+${b}` : b);
/** `k+5`. 0은 쓰지 않는다. */
const plusK = (v: number) => `k${sgn(v)}`;
const both = (max: number, min: number) =>
  `최댓값은 $${max}$, 최솟값은 $${min}$`;
/** 검산 쪽의 최댓값과 최솟값 */
const pair = (f: Sum, lo: number, hi: number, letter = "x") => {
  const e = extremes(f, lo, hi, letter);
  return [val(e.max.y), val(e.min.y)] as const;
};
const bothOf = (f: Sum, lo: number, hi: number, letter = "x") => {
  const [M, m] = pair(f, lo, hi, letter);
  return both(int(rat(M)), int(rat(m)));
};
const listOf = (values: readonly number[]) =>
  [...values]
    .sort((a, b) => a - b)
    .map((v) => `$${v}$`)
    .join(", ");

/* ── 축이 움직이는 이차함수에 대한 명제 ───────────────────────────────────── */

/** 이차항의 계수가 s(1 또는 -1)이고 축이 x=a인 함수와 그 범위 */
type Moving = { s: number; lo: number; hi: number };
/** `$a$가 음수`, `$a$가 $3$보다 작` */
const below = (v: number) => (v ? `$a$가 $${v}$보다 작으면` : "$a$가 음수이면");
const above = (v: number) => (v ? `$a$가 $${v}$보다 크면` : "$a$가 양수이면");
/** 축이 움직이는 함수에 대한 명제. 참과 거짓, 까닭, 잘못 판단하는 생각 */
const claimsOf = ({
  s,
  lo,
  hi,
}: Moving): readonly (readonly [string, boolean, string, string])[] => {
  const up = s > 0;
  const [mid, L] = [(lo + hi) / 2, hi - lo];
  const gap = (L / 2) ** 2;
  // 꼭짓점 쪽의 값과 그 반대쪽의 값
  const [near, far] = up ? ["최솟값", "최댓값"] : ["최댓값", "최솟값"];
  const less = up ? "작지" : "크지";
  const plusB = (v: number) => `b${sgn(v)}`;
  /** x에서의 함숫값. a를 문자로 두거나 수로 넣는다. */
  const inA = (x: number) =>
    `b${x ? lead(-2 * s * x) + "a" : ""}${sgn(s * x * x)}`;
  const inB = (x: number, a: number) => plusB(s * (x * x - 2 * a * x));
  const far1 = hi + 1;
  const off = mid + 1;
  return [
    [
      `${below(lo)} $f(x)$의 ${near}은 $${inA(lo)}$이다.`,
      true,
      `축 $x=a$가 범위의 왼쪽에 있으므로 $x$의 값이 커지면 $f(x)$의 값은 ${up ? "커진다" : "작아진다"}. 따라서 ${near}은 $f(${lo})=${inA(lo)}$이다.`,
      `축이 범위의 왼쪽에 있을 때 ${near}을 가지는 곳을 잘못 정했다.`,
    ],
    [
      `$a=${mid}$이면 $f(x)$의 최댓값과 최솟값의 차는 $${gap}$이다.`,
      true,
      `$f(x)=${vertexT(s, mid, 0)}+${plusB(-s * mid * mid)}$이므로 ${near}은 $f(${mid})=${inB(mid, mid)}$이고, ${far}은 $f(${lo})=f(${hi})=${inB(lo, mid)}$이다. 두 값의 차는 $${gap}$이다.`,
      "축이 범위의 한가운데에 있을 때의 두 끝 값을 잘못 구했다.",
    ],
    [
      `$f(x)$의 ${far}은 $f(${lo})$와 $f(${hi})$ 가운데 ${less} 않은 것이다.`,
      true,
      `그래프가 ${opens(s)}하므로 범위의 안쪽에서는 ${far}을 가지지 않는다. 따라서 ${far}은 두 끝 값 가운데 ${less} 않은 것이다.`,
      `${opens(s)}한 그래프의 ${far}이 꼭짓점에서 나온다고 생각했다.`,
    ],
    [
      `$f(x)$의 ${near}은 항상 $b${up ? "-" : "+"}a^2$이다.`,
      false,
      `$a=${far1}$이면 축이 범위에 속하지 않으므로 ${near}은 $f(${hi})=${inB(hi, far1)}$이고, 이 값은 $b${up ? "-" : "+"}a^2=${plusB(-s * far1 * far1)}$와 다르다.`,
      "꼭짓점이 범위에 속하는지 확인하지 않았다.",
    ],
    [
      `${above(mid)} $f(x)$의 ${far}은 $f(${hi})$이다.`,
      false,
      `$a=${off}$이면 $f(${lo})=${inB(lo, off)}$, $f(${hi})=${inB(hi, off)}$이므로 ${far}은 $f(${lo})$이다.`,
      `축에서 더 먼 끝에서 ${far}을 가진다는 것을 거꾸로 적용했다.`,
    ],
    [
      `$a$가 $${hi}$ 이상이면 $f(x)$의 ${near}은 $${inA(hi)}$이다.`,
      true,
      `축 $x=a$가 범위의 오른쪽 끝이거나 그보다 오른쪽에 있으므로 $x$의 값이 커지면 $f(x)$의 값은 ${up ? "작아진다" : "커진다"}. 따라서 ${near}은 $f(${hi})=${inA(hi)}$이다.`,
      `축이 범위의 오른쪽에 있을 때 ${near}을 가지는 곳을 잘못 정했다.`,
    ],
    [
      "$f(x)$의 최댓값과 최솟값의 차는 $a$의 값에 관계없이 일정하다.",
      false,
      `$a=${mid}$이면 축이 범위의 한가운데에 있어 두 값의 차가 $${gap}$이고, $a=${lo}$이면 축이 왼쪽 끝에 있어 두 값의 차가 $${L * L}$이다.`,
      "축의 위치가 바뀌면 두 값의 차도 바뀐다는 것을 놓쳤다.",
    ],
    [
      "$b$의 값만 바꾸면 $f(x)$의 최댓값과 최솟값의 차는 변하지 않는다.",
      true,
      "$b$의 값이 바뀌면 모든 함숫값이 같은 수만큼 바뀐다. 최댓값과 최솟값도 같은 수만큼 바뀌므로 두 값의 차는 변하지 않는다.",
      "상수항이 두 값에 똑같이 더해진다는 것을 놓쳤다.",
    ],
    [
      `${below(mid)} $f(x)$의 ${far}은 $f(${hi})$이다.`,
      true,
      `축 $x=a$가 범위의 한가운데인 $x=${mid}$보다 왼쪽에 있으므로 축에서 더 먼 끝은 $x=${hi}$이다. 그래프가 ${opens(s)}하여 축에서 멀수록 함숫값이 ${up ? "크므로" : "작으므로"} ${far}은 $f(${hi})$이다.`,
      `축에서 더 먼 끝에서 ${far}을 가진다는 것을 놓쳤다.`,
    ],
    [
      `$f(x)$의 최댓값과 최솟값의 차는 항상 $${gap}$ 이상이다.`,
      true,
      `축이 범위에 속하면 축에서 더 먼 끝까지의 거리가 $${L / 2}$ 이상이므로 두 값의 차는 $${L / 2}^2=${gap}$ 이상이다. 축이 범위 밖에 있으면 두 값의 차는 두 끝 값의 차이고, 이 값은 축이 범위의 끝에 있을 때의 차 $${L * L}$보다 크다.`,
      "축이 범위의 한가운데에 있을 때 두 값의 차가 가장 작다는 것을 놓쳤다.",
    ],
    [
      `${above(hi)} $f(x)$의 최댓값과 최솟값의 차는 $${L * L}$보다 크다.`,
      true,
      `축이 범위의 오른쪽에 있으므로 두 값의 차는 두 끝 값의 차인 $${lineT(2 * L, lo * lo - hi * hi, "a")}$이다. $a$가 $${hi}$일 때 이 값이 $${L * L}$이므로 ${above(hi)} $${L * L}$보다 크다.`,
      "축이 범위 밖에 있을 때 두 끝 값의 차를 잘못 구했다.",
    ],
  ];
};
const movings: readonly (Moving & {
  picks: readonly number[];
  place: number;
})[] = [
  { s: 1, lo: 0, hi: 2, picks: [3, 1, 4], place: 1 },
  { s: -1, lo: 0, hi: 4, picks: [0, 2, 6], place: 2 },
  { s: 1, lo: -1, hi: 3, picks: [5, 4, 9], place: 3 },
  { s: -1, lo: -2, hi: 2, picks: [3, 8, 1], place: 4 },
  { s: 1, lo: 1, hi: 3, picks: [0, 7, 10], place: 5 },
];
/** 범위를 잘게 나누어 실제 함숫값에서 가장 큰 값과 작은 값을 찾는다. */
const scan = ({ s, lo, hi }: Moving, a: number, b: number) => {
  const f = (x: number) => s * (x * x - 2 * a * x) + b;
  const values = range(8 * lo, 8 * hi).map((i) => f(i / 8));
  const [max, min] = [Math.max(...values), Math.min(...values)];
  const [near, far] = s > 0 ? [min, max] : [max, min];
  return { near, far, gap: max - min, f };
};
const holds: readonly ((m: Moving, a: number, b: number) => boolean)[] = [
  (m, a, b) => a >= m.lo || scan(m, a, b).near === scan(m, a, b).f(m.lo),
  (m, _, b) => 4 * scan(m, (m.lo + m.hi) / 2, b).gap === (m.hi - m.lo) ** 2,
  (m, a, b) => {
    const { f, far } = scan(m, a, b);
    return far === m.s * Math.max(m.s * f(m.lo), m.s * f(m.hi));
  },
  (m, a, b) => scan(m, a, b).near === b - m.s * a * a,
  (m, a, b) =>
    2 * a <= m.lo + m.hi || scan(m, a, b).far === scan(m, a, b).f(m.hi),
  (m, a, b) => a < m.hi || scan(m, a, b).near === scan(m, a, b).f(m.hi),
  (m, a, b) => scan(m, a, b).gap === scan(m, 0, b).gap,
  (m, a, b) => scan(m, a, b).gap === scan(m, a, 0).gap,
  (m, a, b) =>
    2 * a >= m.lo + m.hi || scan(m, a, b).far === scan(m, a, b).f(m.hi),
  (m, a, b) => 4 * scan(m, a, b).gap >= (m.hi - m.lo) ** 2,
  (m, a, b) => a <= m.hi || scan(m, a, b).gap > (m.hi - m.lo) ** 2,
];

export const q12: HighLessonSpecs = {
  lesson: "HC10212",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "sum-of-extremes",
      format: "객관식",
      difficulty: "기본",
      title: "제한된 범위에서 최댓값과 최솟값의 합",
      ability: "calculation",
      plan: "이차함수를 완전제곱식으로 고쳐 꼭짓점과 양 끝의 함숫값을 견준다.",
      why: "완전제곱식으로 고친 뒤 함숫값 세 개를 견주면 된다.",
      concepts: [1],
      pre: [MINIMUM, VERTEX],
      prompt: `실수 $x$의 값의 범위가 $@\\le x\\le @$일 때, 이차함수 $f(x)=@$가 가지는 가장 큰 값과 가장 작은 값을 더한 값은?`,
      args: [
        [1, 2, -3, 0, 5, 0],
        [-1, 1, 4, -2, 2, 2],
        [2, -1, 1, 0, 2, 4],
        [1, -3, -2, -5, 0, 2],
        [-2, 2, 7, 0, 3, 2],
      ] as [
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        under: number,
      ][],
      make(
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        under: number,
      ) {
        const f = peak(a, h, k);
        const e = ends(f, lo, hi);
        const v = e.max + e.min;
        return {
          branch: branchOf(e),
          slots: [lo, hi, quadT(f)],
          answer: `$${v}$`,
          steps: [
            `완전제곱식으로 고치면 $f(x)=${squared(f)}$이다.`,
            ...compare(f, lo, hi),
            `따라서 최댓값과 최솟값의 합은 $${e.max}+${wrap(e.min)}=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [
                at(f, lo) + at(f, hi),
                "꼭짓점을 살피지 않고 양 끝의 함숫값만 더했다.",
              ],
              [k + at(f, lo), "왼쪽 끝과 꼭짓점의 함숫값만 더했다."],
              [k + at(f, hi), "오른쪽 끝과 꼭짓점의 함숫값만 더했다."],
              [e.max - e.min, "두 값의 합이 아니라 차를 구했다."],
              [e.min, "가장 작은 값만 구하고 더하지 않았다."],
              [e.max, "가장 큰 값만 구하고 더하지 않았다."],
            ],
            under,
          ),
        };
      },
      check([lo, hi, f]) {
        const [a, b] = [int(lo), int(hi)];
        const [M, m] = pair(E(f), a, b);
        return res(rat(M.add(m)), readings(E(f), a, b));
      },
    }),
    spec({
      key: "range-read-from-graph",
      format: "객관식",
      difficulty: "기본",
      title: "그래프에서 읽은 범위와 최댓값과 최솟값의 차",
      ability: "understanding",
      plan: "그래프가 그려진 범위의 양 끝을 읽고 그 범위에 꼭짓점이 드는지 살핀다.",
      why: "그림에서 범위를 읽고 함숫값을 두세 번 구하면 된다.",
      concepts: [1],
      pre: [VERTEX, EXTREME],
      figure: { only: "x의 값의 범위의 양 끝" },
      prompt: `이차함수 $f(x)=@$의 그래프 가운데 $x$의 값의 범위를 제한한 부분이 그림과 같이 주어져 있다. 이 범위에서 $f(x)$의 최댓값과 최솟값의 차는?`,
      args: [
        [1, 1, -4, -2, 4, 4],
        [-1, 2, 5, -2, 3, 0],
        [1, -1, 2, 1, 3, 1],
        [-2, -2, 5, -4, -1, 3],
        [2, 3, -5, 1, 6, 2],
      ] as [
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        under: number,
      ][],
      make(
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        under: number,
      ) {
        const f = peak(a, h, k);
        const e = ends(f, lo, hi);
        const v = e.max - e.min;
        return {
          branch: branchOf(e),
          slots: [quadT(f)],
          answer: `$${v}$`,
          figure: plot({
            curves: [{ c: f, on: [lo, hi], name: "y=f(x)" }],
            x: [lo, hi],
            dots: [
              { at: [lo, at(f, lo)], guide: "x" },
              { at: [hi, at(f, hi)], guide: "x" },
            ],
          }),
          steps: [
            `그림에서 그래프는 $x=${lo}$인 점부터 $x=${hi}$인 점까지 그려져 있으므로 $x$의 값의 범위는 $${lo}\\le x\\le ${hi}$이다.`,
            `완전제곱식으로 고치면 $f(x)=${squared(f)}$이다.`,
            ...compare(f, lo, hi),
            `따라서 최댓값과 최솟값의 차는 $${e.max}-${wrap(e.min)}=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [Math.abs(at(f, hi) - at(f, lo)), "양 끝의 함숫값만 견주었다."],
              [
                Math.min(...[lo, hi].map((x) => Math.abs(at(f, x) - k))),
                "꼭짓점과 가까운 끝의 함숫값을 썼다.",
              ],
              [
                Math.max(...[lo, hi].map((x) => Math.abs(at(f, x) - k))),
                "꼭짓점이 범위에 드는지 살피지 않고 꼭짓점의 함숫값을 썼다.",
              ],
              [Math.abs(e.max + e.min), "두 값의 차가 아니라 합을 구했다."],
              [e.max, "최댓값만 구했다."],
              [hi - lo, "함숫값이 아니라 범위의 양 끝의 차를 구했다."],
              [Math.abs(e.max) + Math.abs(e.min), "두 값의 절댓값을 더했다."],
              [Math.abs(e.max * e.min), "두 값의 차가 아니라 곱을 구했다."],
            ],
            under,
            0,
          ),
        };
      },
      check([f], _form, _choices, g) {
        const [lo, hi] = g.x;
        need(g.x.length === 2);
        const [M, m] = pair(E(f), lo, hi);
        return withGraph(
          res(
            rat(M.sub(m)),
            [eq("x", lo), eq("x", hi)],
            readings(E(f), lo, hi),
          ),
          {
            curves: [{ f: E(f), on: [lo, hi], name: "y=f(x)" }],
            x: g.x,
            dots: [lo, hi].map((x) => ({
              at: [x, put(E(f), "x", x)] as const,
            })),
          },
        );
      },
    }),
    spec({
      key: "difference-when-axis-outside",
      format: "단답형",
      difficulty: "기본",
      title: "축이 범위 밖에 있을 때의 최댓값과 최솟값",
      ability: "calculation",
      plan: "축이 범위의 어느 쪽에 있는지 보고 함숫값이 커지는지 작아지는지 정한다.",
      why: "축의 위치만 확인하면 양 끝의 함숫값이 곧 최댓값과 최솟값이다.",
      concepts: [1, 2],
      pre: [AXIS, MINIMUM],
      prompt: `$@\\le x\\le @$에서 이차함수 $f(x)=@$의 최댓값을 $M$, 최솟값을 $m$이라 할 때, $M-m$의 값을 구하시오.`,
      args: [
        [1, -1, 2, 1, 4],
        [1, 5, -3, 0, 3],
        [-1, -2, 8, -1, 2],
        [-2, 4, 5, 1, 3],
        [2, 1, -6, 2, 5],
      ] as [a: number, h: number, k: number, lo: number, hi: number][],
      make(a: number, h: number, k: number, lo: number, hi: number) {
        const f = peak(a, h, k);
        const e = ends(f, lo, hi);
        return {
          branch:
            h < lo ? "축이 범위의 왼쪽에 있음" : "축이 범위의 오른쪽에 있음",
          slots: [lo, hi, quadT(f)],
          answer: `$${e.max - e.min}$`,
          steps: [
            `완전제곱식으로 고치면 $f(x)=${squared(f)}$이다.`,
            ...compare(f, lo, hi),
            `$M=${e.max}$, $m=${e.min}$이므로 $M-m=${e.max - e.min}$이다.`,
          ],
        };
      },
      check([lo, hi, f]) {
        const [a, b] = [int(lo), int(hi)];
        const [M, m] = pair(E(f), a, b);
        const h = size(axis(E(f)));
        need(h < a || h > b, "축이 범위 안에 있습니다.");
        return res(
          rat(M.sub(m)),
          [eq("M", M), eq("m", m), eq("x", axis(E(f)))],
          readings(E(f), a, b),
        );
      },
    }),
    spec({
      key: "minimum-from-given-maximum",
      format: "단답형",
      difficulty: "기본",
      title: "최댓값으로 정하는 상수항과 최솟값",
      ability: "understanding",
      plan: "최댓값을 가지는 곳의 함숫값을 상수항으로 나타내어 상수항을 먼저 정한다.",
      why: "최댓값을 가지는 자리를 정하면 일차방정식 하나로 상수항이 나온다.",
      concepts: [1],
      pre: [MINIMUM, EXTREME],
      prompt: `$@\\le x\\le @$에서 이차함수 $f(x)=@+k$의 최댓값이 $@$일 때, 이 범위에서 $f(x)$의 최솟값을 구하시오. (단, $k$는 상수이다.)`,
      args: [
        [1, 1, -1, 4, 3],
        [-1, 2, 0, 5, 6],
        [1, -2, -3, 1, -4],
        [-1, -1, -2, 2, 5],
        [2, 2, 0, 3, -2],
      ] as [a: number, h: number, lo: number, hi: number, k: number][],
      make(a: number, h: number, lo: number, hi: number, k: number) {
        const base: Tri = [a, -2 * a * h || 0, 0];
        const e = ends(base, lo, hi);
        const f: Tri = [base[0], base[1], k];
        const up = a > 0;
        return {
          branch: up
            ? "양 끝 가운데 하나에서 최댓값을 가짐"
            : "꼭짓점에서 최댓값을 가짐",
          slots: [lo, hi, quadT(base), e.max + k],
          answer: `$${e.min + k}$`,
          steps: [
            `$f(x)=${vertexT(a, h, 0)}+k${sgn(-a * h * h)}$이므로 그래프의 축은 $x=${h}$이고 ${opens(a)}하다.`,
            `꼭짓점과 양 끝에서의 함숫값은 $f(${h})=${plusK(at(base, h))}$, $f(${lo})=${plusK(at(base, lo))}$, $f(${hi})=${plusK(at(base, hi))}$이다.`,
            `이 가운데 가장 큰 것은 $${plusK(e.max)}$이므로 ${e.max ? `$${plusK(e.max)}=${e.max + k}$에서 ` : ""}$k=${k}$이다.`,
            `가장 작은 것은 $${plusK(e.min)}$이므로 최솟값은 $f(${e.minAt})=${at(f, e.minAt)}$이다.`,
          ],
        };
      },
      check([lo, hi, f, M]) {
        const [a, b] = [int(lo), int(hi)];
        const { max, min } = extremes(E(f), a, b);
        const k = minus(E(M), max.y);
        return res(
          plus(min.y, k),
          eq("k", k),
          readings(plus(E(f), E("k")), a, b),
        );
      },
    }),
    spec({
      key: "extremes-with-positions",
      format: "서술형",
      difficulty: "기본",
      title: "최댓값과 최솟값 및 그때의 x의 값",
      ability: "calculation",
      plan: "완전제곱식에서 축의 위치를 확인하고 함숫값을 견주어 두 값과 그 자리를 함께 적는다.",
      why: "축이 범위에 드는지에 따라 견줄 함숫값이 정해지고 계산은 간단하다.",
      concepts: [1, 2],
      pre: [MINIMUM, AXIS],
      prompt: `$@\\le x\\le @$에서 이차함수 $f(x)=@$의 최댓값과 최솟값을 구하고, 각 값을 가지는 $x$의 값도 구하시오. 그 과정을 서술하시오.`,
      args: [
        [1, 3, -5, 1, 6],
        [-1, 1, 7, 2, 5],
        [2, -1, -3, -2, 1],
        [-1, -3, 4, -4, 0],
        [1, 6, 1, 2, 5],
      ] as [a: number, h: number, k: number, lo: number, hi: number][],
      make(a: number, h: number, k: number, lo: number, hi: number) {
        const f = peak(a, h, k);
        const e = ends(f, lo, hi);
        const [where, row] = scored(
          f,
          lo,
          hi,
          "축에서 두 끝까지의 거리를 견주어 함숫값의 크기를 정해도 된다.",
        );
        return {
          branch: branchOf(e),
          slots: [lo, hi, quadT(f)],
          answer: `$x=${e.maxAt}$에서 최댓값 $${e.max}$, $x=${e.minAt}$에서 최솟값 $${e.min}$`,
          steps: [
            [
              `완전제곱식으로 고치면 $f(x)=${squared(f)}$이다. 따라서 그래프의 축은 $x=${h}$이고 ${opens(a)}하다.`,
              `완전제곱식으로 고쳤으나 축과 볼록한 방향을 밝히지 않았다.`,
              `축의 방정식을 $x=-\\dfrac{b}{2a}$로 구해도 된다.`,
              `완전제곱식으로 고칠 때 상수항을 보정하지 않았다.`,
            ],
            where,
            row,
            `$x=${e.maxAt}$에서 최댓값 $${e.max}$를 가지고, $x=${e.minAt}$에서 최솟값 $${e.min}$을 가진다.`,
            `두 $x$의 값 $${e.maxAt}$, $${e.minAt}$은 모두 주어진 범위에 속한다.`,
          ],
        };
      },
      check([lo, hi, f]) {
        const [a, b] = [int(lo), int(hi)];
        const { max, min } = extremes(E(f), a, b);
        need(!same(put(E(f), "x", a), put(E(f), "x", b)));
        return res(
          `$x=${int(max.x)}$에서 최댓값 $${int(max.y)}$, $x=${int(min.x)}$에서 최솟값 $${int(min.y)}$`,
          [eq("x", axis(E(f)))],
          readings(E(f), a, b),
        );
      },
    }),
    spec({
      key: "open-endpoint-extremes",
      format: "서술형",
      difficulty: "기본",
      title: "끝점의 포함 여부와 최댓값과 최솟값의 존재",
      ability: "reasoning",
      plan: "그래프의 끝점이 채워진 점인지 빈 점인지 읽고 그 값을 실제로 가지는지 따진다.",
      why: "함숫값을 읽는 것은 쉽지만 빈 점에서 값이 없는 까닭을 설명해야 한다.",
      concepts: [1],
      pre: [NONE, VERTEX],
      figure: {
        only: "꼭짓점과 양 끝의 좌표, 양 끝의 포함 여부",
      },
      prompt: `이차항의 계수가 $@$인 이차함수의 그래프 가운데 $x$의 값의 범위를 제한한 함수 $y=f(x)$의 그래프가 그림과 같이 주어져 있다. $f(x)$의 최댓값과 최솟값이 있는지 조사하여 있으면 그 값을 구하고, 그 과정을 서술하시오. (단, 속이 빈 점은 그래프에 속하지 않는다.)`,
      args: [
        [1, 1, 1, -1, 4, "hi"],
        [-1, 2, 7, 1, 4, "lo"],
        [2, -1, 1, -2, 1, "lo"],
        [-2, -2, 9, -4, -1, "lo"],
        [3, 2, 2, 1, 4, "hi"],
      ] as [
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        open: "lo" | "hi",
      ][],
      make(
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        open: "lo" | "hi",
      ) {
        const f = peak(a, h, k);
        const up = a > 0;
        const [yl, yh] = [at(f, lo), at(f, hi)];
        // 축에서 더 먼 끝의 함숫값이 꼭짓점의 반대쪽 끝 값이다.
        const far = up === yl > yh ? lo : hi;
        const gone = (open === "lo" ? lo : hi) === far;
        const name = up ? "최댓값" : "최솟값";
        const other = up ? "최솟값" : "최댓값";
        const v = at(f, far);
        const answer = gone
          ? `${other}은 $${k}$이고, ${name}은 없다.`
          : `${other}은 $${k}$이고, ${name}은 $${v}$이다.`;
        return {
          branch: gone ? "빈 점 때문에 한 값이 없음" : "두 값이 모두 있음",
          slots: [a],
          answer,
          figure: plot({
            curves: [{ c: f, on: [lo, hi], name: "y=f(x)" }],
            x: [lo, h, hi],
            y: [k, yl, yh],
            dots: [
              { at: [lo, yl], open: open === "lo", guide: "xy" },
              { at: [h, k], guide: "xy" },
              { at: [hi, yh], open: open === "hi", guide: "xy" },
            ],
          }),
          steps: [
            `그림에서 꼭짓점의 좌표는 $(${h}, ${k})$이고, 그래프의 양 끝은 두 점 $(${lo}, ${yl})$, $(${hi}, ${yh})$이다. 이차항의 계수가 $${a}$이므로 $f(x)=${vertexT(a, h, k)}$이다.`,
            [
              `꼭짓점은 그래프에 속하고 그래프가 ${opens(a)}하므로 ${other}은 $f(${h})=${k}$이다.`,
              `${other}은 구했으나 꼭짓점이 그래프에 속한다는 것이나 볼록한 방향을 밝히지 않았다.`,
              `완전제곱식에서 제곱의 값이 $0$ 이상임을 이용해도 된다.`,
              `그래프의 끝점에서 ${other}을 가진다고 생각했다.`,
            ],
            `두 끝점의 $y$좌표 가운데 꼭짓점에서 더 먼 것은 점 $(${far}, ${v})$의 $${v}$이다.`,
            gone
              ? [
                  `그런데 점 $(${far}, ${v})$는 속이 빈 점이므로 그래프에 속하지 않는다. $x$의 값이 $${far}$에 가까워지면 $f(x)$의 값은 $${v}$에 얼마든지 가까워지지만 $${v}$가 되지는 않으므로 ${name}은 없다.`,
                  `${name}이 없다고 답했으나 함숫값이 $${v}$에 가까워질 뿐 $${v}$가 되지 않는다는 까닭을 밝히지 않았다.`,
                  `어떤 함숫값을 고르더라도 그보다 $${v}$에 더 가까운 함숫값이 있음을 보여도 된다.`,
                  `빈 점의 $y$좌표를 그대로 ${name}으로 답했다.`,
                ]
              : [
                  `점 $(${far}, ${v})$는 채워진 점이므로 그래프에 속하고, ${name}은 $f(${far})=${v}$이다. 다른 끝점은 속이 비어 있지만 그 $y$좌표는 $${k}$와 $${v}$ 사이의 값이므로 ${name}에 영향을 주지 않는다.`,
                  `${name}은 구했으나 그 점이 채워진 점이어서 그래프에 속한다는 것을 밝히지 않았다.`,
                  `두 끝점의 $y$좌표를 견준 뒤 포함 여부를 따져도 된다.`,
                  `끝점 하나가 비어 있으므로 ${name}이 없다고 답했다.`,
                ],
            `따라서 ${other}은 $${k}$이고, ${name}은 ${gone ? "없다" : `$${v}$이다`}.`,
          ],
        };
      },
      check([a], _form, _choices, g) {
        need(g.marks.length === 3 && g.x.length === 3);
        const on = ([h, k]: readonly [number, number]) =>
          plus(times(E(a), power(minus(X, n(h)), 2)), n(k));
        // 식이 다른 두 점을 모두 지나는 점이 꼭짓점이다.
        const [h, k] = only(
          g.marks.filter((m) =>
            g.marks.every(([x, y]) => same(put(on(m), "x", x), n(y))),
          ),
        );
        const f = on([h, k]);
        const [lo, , hi] = g.marks;
        need(lo[0] < h && h < hi[0], "꼭짓점이 끝에 있습니다.");
        const up = size(E(a)) > 0;
        const far = up === lo[1] > hi[1] ? lo : hi;
        const open = (m: readonly [number, number]) =>
          g.hollow.some(([x]) => x === m[0]);
        need(!open([h, k]) && g.hollow.length === 1);
        const [name, other] = up ? ["최댓값", "최솟값"] : ["최솟값", "최댓값"];
        return withGraph(
          res(
            open(far)
              ? `${other}은 $${k}$이고, ${name}은 없다.`
              : `${other}은 $${k}$이고, ${name}은 $${far[1]}$이다.`,
            [eq(`f(${h})`, k)],
            open(far) ? [n(far[1]), n(far[0])] : [eq(`f(${far[0]})`, far[1])],
          ),
          {
            curves: [{ f, on: [lo[0], hi[0]], name: "y=f(x)" }],
            x: g.x,
            y: g.y,
            dots: g.marks.map((m) => ({ at: m, open: open(m) })),
          },
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "coefficients-from-two-extremes",
      format: "객관식",
      difficulty: "응용",
      title: "최댓값과 최솟값으로 정하는 두 계수",
      ability: "understanding",
      plan: "축을 먼저 구하고 최댓값과 최솟값을 가지는 곳의 함숫값으로 연립방정식을 세운다.",
      why: "이차항의 계수의 부호에 맞추어 두 값의 자리를 정하고 연립방정식을 풀어야 한다.",
      concepts: [1],
      pre: [AXIS, SYSTEM, EXTREME],
      prompt: [
        `$@\\le x\\le @$에서 이차함수 $f(x)=ax^2@ax+b$의 최댓값이 $@$, 최솟값이 $@$이다. $a$가 양수일 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값은?`,
        `$@\\le x\\le @$에서 이차함수 $f(x)=ax^2@ax+b$의 최댓값이 $@$, 최솟값이 $@$이다. $a$가 음수일 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값은?`,
      ],
      args: [
        [2, 1, 3, -1, 2, 0],
        [-1, 2, 1, 0, 3, 1],
        [1, -2, -4, -3, 1, 2],
        [-2, -1, 6, -3, 0, 2],
        [3, 2, 5, 3, 4, 4],
      ] as [
        a: number,
        h: number,
        b: number,
        lo: number,
        hi: number,
        under: number,
      ][],
      make(
        a: number,
        h: number,
        b: number,
        lo: number,
        hi: number,
        under: number,
      ) {
        const f: Tri = [a, -2 * a * h, b];
        const e = ends(f, lo, hi);
        const unit: Tri = [1, -2 * h, 0];
        const u = [lo, hi, ...(e.inside ? [h] : [])].map(
          (x) => [x, at(unit, x)] as const,
        );
        const [least, most] = [...u]
          .sort((s, t) => s[1] - t[1])
          .filter((_, i, all) => i === 0 || i === all.length - 1);
        const v = a + b;
        const up = a > 0;
        const [M, m] = up ? [most, least] : [least, most];
        return {
          branch: up ? "이차항의 계수가 양수" : "이차항의 계수가 음수",
          form: up ? 0 : 1,
          slots: [lo, hi, sgn(-2 * h), e.max, e.min],
          answer: `$${v}$`,
          steps: [
            `$f(x)=a(x${sgn(-h)})^2+b-${h * h === 1 ? "" : h * h}a$이므로 그래프의 축은 $x=${h}$이다.`,
            `견줄 함숫값은 ${u.map(([x, c]) => `$f(${x})=${two(c, "a", "b")}$`).join(", ")}이다.`,
            `$a$가 ${up ? "양수" : "음수"}이므로 이 가운데 가장 큰 것은 $${two(M[1], "a", "b")}$, 가장 작은 것은 $${two(m[1], "a", "b")}$이다.`,
            `$${two(M[1], "a", "b")}=${e.max}$, $${two(m[1], "a", "b")}=${e.min}$을 변끼리 빼면 $${cf(M[1] - m[1])}a=${e.max - e.min}$이므로 $a=${a}$, $b=${b}$이다.`,
            `이때 $a$의 부호가 조건에 맞고, $a+b=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [a - b, "두 상수의 합이 아니라 차를 구했다."],
              [-a + e.max + e.min - b, "최댓값과 최솟값의 자리를 바꾸었다."],
              [b, "이차항의 계수를 더하지 않았다."],
              [a + e.min, "최솟값을 상수항으로 보았다."],
              [a + e.max, "최댓값을 상수항으로 보았다."],
              [a * b, "두 상수의 합이 아니라 곱을 구했다."],
              [e.max + e.min, "주어진 최댓값과 최솟값을 더했다."],
            ],
            under,
          ),
        };
      },
      check([lo, hi, s, M, m], form) {
        const unit = total(E("x^2"), times(E(s), X));
        const { max, min } = extremes(unit, int(lo), int(hi));
        const f = plus(times(E("a"), unit), E("b"));
        const [top1, low1] = form ? [min, max] : [max, min];
        const [a, b] = solve(
          [minus(put(f, "x", top1.x), E(M)), minus(put(f, "x", low1.x), E(m))],
          ["a", "b"],
        );
        need(size(a) > 0 === !form, "계수의 부호가 다릅니다.");
        const list = [n(int(lo)), n(int(hi)), max.x, min.x];
        return res(
          rat(a.add(b)),
          [eq("a", a), eq("b", b), eq("x", axis(unit))],
          list.map((x) => eq(`f(${int(x)})`, put(f, "x", x))),
        );
      },
    }),
    spec({
      key: "sum-on-range-from-graph",
      format: "객관식",
      difficulty: "응용",
      title: "그래프로 식을 정한 뒤 제한된 범위에서 구하는 두 값",
      ability: "problem_solving",
      plan: "꼭짓점과 y절편으로 식을 세우고 주어진 범위의 양 끝과 꼭짓점을 견준다.",
      why: "그림에서 식을 세우는 단계와 범위에서 두 값을 고르는 단계를 이어야 한다.",
      concepts: [1],
      pre: [POINT, Y_CUT, EXTREME],
      figure: { only: "꼭짓점의 좌표와 y절편" },
      prompt: `꼭짓점이 표시된 이차함수 $y=f(x)$의 그래프가 그림과 같이 주어져 있다. $@\\le x\\le @$에서 $f(x)$의 최댓값과 최솟값의 합은?`,
      args: [
        [1, 3, -3, 1, 6, 1],
        [-1, 3, 5, -1, 2, 0],
        [2, -1, -4, -2, 1, 0],
        [-1, -2, 7, -3, 1, 2],
        [1, -3, 2, -2, 0, 4],
      ] as [
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        under: number,
      ][],
      make(
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        under: number,
      ) {
        const f = peak(a, h, k);
        const c = f[2];
        const e = ends(f, lo, hi);
        const v = e.max + e.min;
        return {
          branch: branchOf(e),
          slots: [lo, hi],
          answer: `$${v}$`,
          figure: plot({
            curves: [{ c: f, name: "y=f(x)" }],
            x: [h],
            y: [k, c],
            dots: [{ at: [h, k], guide: "xy" }],
            reach: [[2 * h, c]],
          }),
          steps: [
            `그림에서 꼭짓점의 좌표가 $(${h}, ${k})$이므로 $f(x)=a(x${sgn(-h)})^2${sgn(k)}$로 놓을 수 있다.`,
            `$y$절편이 $${c}$이므로 $f(0)=${h * h === 1 ? "" : h * h}a${sgn(k)}=${c}$에서 $a=${a}$이고, $f(x)=${vertexT(a, h, k)}=${quadT(f)}$이다.`,
            ...compare(f, lo, hi),
            `따라서 두 값의 합은 $${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [at(f, lo) + at(f, hi), "꼭짓점이 범위에 드는지 살피지 않았다."],
              [k + e.max, "꼭짓점의 함숫값이 항상 최솟값이라고 생각했다."],
              [k + e.min, "꼭짓점의 함숫값이 항상 최댓값이라고 생각했다."],
              [e.max - e.min, "두 값의 합이 아니라 차를 구했다."],
              [k + c, "그림에 적힌 두 함숫값을 더했다."],
              [e.max, "최댓값만 구했다."],
              [e.min, "최솟값만 구했다."],
              [
                at(peak(a, -h, k), lo) + at(peak(a, -h, k), hi),
                "꼭짓점의 부호를 식에 그대로 옮겼다.",
              ],
            ],
            under,
          ),
        };
      },
      check([lo, hi], _form, _choices, g) {
        const [h, k] = only(g.marks.filter(([x]) => x !== 0));
        const c = only(g.y.filter((y) => y !== k));
        const f = plus(
          times(num(q(c - k, h * h)), power(minus(X, n(h)), 2)),
          n(k),
        );
        const [a, b] = [int(lo), int(hi)];
        const [M, m] = pair(f, a, b);
        return withGraph(
          res(rat(M.add(m)), eq("a", coef(f, "x", 2)), readings(f, a, b)),
          {
            curves: [{ f, name: "y=f(x)" }],
            x: g.x,
            y: g.y,
            dots: [{ at: [h, k] }],
          },
        );
      },
    }),
    spec({
      key: "even-quartic-on-range",
      format: "단답형",
      difficulty: "응용",
      title: "짝수 차수의 항만 있는 사차식의 최댓값과 최솟값",
      ability: "calculation",
      plan: "x의 제곱을 한 문자로 놓고 그 문자가 가질 수 있는 값의 범위를 먼저 구한다.",
      why: "새 문자의 범위를 바르게 정해야 하고 범위에 0이 드는지도 살펴야 한다.",
      concepts: [1, 3],
      pre: [EVEN, SPREAD],
      prompt: `$@\\le x\\le @$에서 함수 $y=x^4@x^2@$의 최댓값과 최솟값의 합을 구하시오.`,
      args: [
        [-1, 3, -4, 1],
        [1, 2, -6, 10],
        [-2, 1, -2, -5],
        [-3, -1, -10, 7],
        [-1, 2, 2, -3],
      ] as [lo: number, hi: number, p: number, q: number][],
      make(lo: number, hi: number, p: number, q0: number) {
        const zero = lo < 0 && hi > 0;
        const ts = [lo * lo, hi * hi];
        const [tl, th] = [zero ? 0 : Math.min(...ts), Math.max(...ts)];
        const G: Tri = [1, p, q0];
        const e = ends(G, tl, th);
        return {
          branch: zero ? "범위에 0이 속함" : "범위에 0이 속하지 않음",
          slots: [lo, hi, sgn(p), sgn(q0)],
          answer: `$${e.max + e.min}$`,
          steps: [
            `$x^2=t$로 놓으면 양 끝에서 $${wrap(lo)}^2=${lo * lo}$, $${wrap(hi)}^2=${hi * hi}$이고, ${zero ? "범위에 $0$이 속하므로" : "범위에 $0$이 속하지 않으므로"} $${tl}\\le t\\le ${th}$이다.`,
            `주어진 식을 $g(t)$라 하면 $g(t)=${squared(G, "t")}$이다.`,
            ...compare(G, tl, th, "g", "t"),
            `따라서 최댓값과 최솟값의 합은 $${e.max}+${wrap(e.min)}=${e.max + e.min}$이다.`,
          ],
        };
      },
      check([lo, hi, p, c]) {
        const [a, b] = [int(lo), int(hi)];
        need(a < b);
        const G = total(E("t^2"), times(E(p), E("t")), E(c));
        const [u, v] = [a * a, b * b];
        const tl = a <= 0 && b >= 0 ? 0 : Math.min(u, v);
        const th = Math.max(u, v);
        const [M, m] = pair(G, tl, th, "t");
        const sq = (s: number) => (s < 0 ? `(${s})^2` : `${s}^2`);
        return res(
          rat(M.add(m)),
          [eq(sq(a), u), eq(sq(b), v)],
          readings(G, tl, th, "g", "t"),
        );
      },
    }),
    spec({
      key: "largest-gap-between-graphs",
      format: "단답형",
      difficulty: "응용",
      title: "두 교점 사이에서 함숫값의 차의 최댓값",
      ability: "problem_solving",
      plan: "두 함수의 차를 두 교점에서 0이 되는 이차식으로 쓰고 그 꼭짓점을 찾는다.",
      why: "두 식을 따로 구하지 않고 차를 하나의 이차함수로 보아야 한다.",
      concepts: [1],
      pre: [MEET_LINE, VERTEX, EXTREME],
      figure: { only: "두 교점의 좌표" },
      prompt: [
        `이차항의 계수가 $@$인 이차함수 $y=f(x)$의 그래프와 직선 $y=g(x)$가 그림과 같이 두 점에서 만난다. 두 교점의 $x$좌표를 양 끝으로 하는 범위에서 $g(x)-f(x)$의 최댓값을 구하시오.`,
        `이차항의 계수가 $@$인 이차함수 $y=f(x)$의 그래프와 직선 $y=g(x)$가 그림과 같이 두 점에서 만난다. 두 교점의 $x$좌표를 양 끝으로 하는 범위에서 $f(x)-g(x)$의 최댓값을 구하시오.`,
      ],
      args: [
        [1, -1, 5, 1, 3],
        [-1, -2, 4, -1, 6],
        [2, 1, 3, 2, 1],
        [-2, -3, 1, 1, 5],
        [3, -1, 3, -1, 5],
      ] as [a: number, p: number, r: number, m: number, k: number][],
      make(a: number, p: number, r: number, m: number, k: number) {
        const up = a > 0;
        const d = meeting(-Math.abs(a), p, r);
        const [h, v] = top(d);
        const [y1, y2] = [m * p + k, m * r + k];
        const name = up ? "g(x)-f(x)" : "f(x)-g(x)";
        return {
          branch: up ? "직선이 위에 있음" : "이차함수의 그래프가 위에 있음",
          form: up ? 0 : 1,
          slots: [a],
          answer: `$${v}$`,
          figure: plot({
            curves: [
              { c: meeting(a, p, r, m, k), name: "y=f(x)" },
              { c: [m, k], name: "y=g(x)" },
            ],
            x: [p, r],
            y: [y1, y2],
            dots: [
              { at: [p, y1], guide: "xy" },
              { at: [r, y2], guide: "xy" },
            ],
          }),
          steps: [
            `그림에서 두 교점의 $x$좌표가 $${p}$, $${r}$이므로 $x=${p}$와 $x=${r}$에서 두 함숫값의 차가 $0$이다.`,
            `$${name}$는 이차항의 계수가 $${d[0]}$인 이차식이므로 $${name}=${factorT(d[0], p, r)}=${quadT(d)}$이다.`,
            `완전제곱식으로 고치면 $${vertexT(d[0], h, v)}$이고, 축 $x=${h}$는 두 교점의 $x$좌표 사이에 있다.`,
            `그래프가 위로 볼록하므로 $x=${h}$에서 최댓값 $${v}$를 가진다.`,
          ],
        };
      },
      check([a], form, _choices, g) {
        const [s, t] = g.marks;
        need(g.marks.length === 2);
        const line = lineThrough(s, t);
        const f = plus(span(E(a), s[0], t[0]), line);
        const gap = form ? minus(f, line) : minus(line, f);
        need(size(coef(gap, "x", 2)) < 0, "위에 있는 그래프가 다릅니다.");
        const { max } = extremes(gap, s[0], t[0]);
        return withGraph(
          res(max.y, [
            eq(form ? "f(x)-g(x)" : "g(x)-f(x)", gap),
            eq("x", max.x),
          ]),
          {
            curves: [
              { f, name: "y=f(x)" },
              { f: line, name: "y=g(x)" },
            ],
            x: g.x,
            y: g.y,
            dots: [{ at: s }, { at: t }],
          },
        );
      },
    }),
    spec({
      key: "vertex-condition-then-range",
      format: "서술형",
      difficulty: "응용",
      title: "전체에서의 최대 또는 최소 조건과 제한된 범위",
      ability: "understanding",
      plan: "실수 전체에서 최대나 최소가 되는 조건으로 식을 정한 뒤 범위를 다시 살핀다.",
      why: "전체에서의 조건과 제한된 범위에서의 값을 구별하여 두 단계로 풀어야 한다.",
      concepts: [1],
      pre: [VERTEX, MINIMUM],
      prompt: [
        `실수 전체에서 정의된 이차함수 $f(x)=@x^2+ax+b$가 $x=@$에서 최솟값 $@$를 가진다. $@\\le x\\le @$에서 $f(x)$의 최댓값과 최솟값을 각각 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 상수이다.)`,
        `실수 전체에서 정의된 이차함수 $f(x)=@x^2+ax+b$가 $x=@$에서 최댓값 $@$를 가진다. $@\\le x\\le @$에서 $f(x)$의 최댓값과 최솟값을 각각 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 상수이다.)`,
      ],
      args: [
        [1, 2, -5, 3, 6],
        [-1, 1, 6, -2, 2],
        [2, -2, 3, -3, 0],
        [-1, 4, 9, 0, 3],
        [1, -1, 4, 0, 3],
      ] as [a: number, h: number, k: number, lo: number, hi: number][],
      make(c: number, h: number, k: number, lo: number, hi: number) {
        const f = peak(c, h, k);
        const e = ends(f, lo, hi);
        const [where, row] = scored(
          f,
          lo,
          hi,
          "그래프를 그려 범위에 해당하는 부분만 살펴도 된다.",
        );
        return {
          branch: branchOf(e),
          form: c > 0 ? 0 : 1,
          slots: [c, h, k, lo, hi],
          answer: both(e.max, e.min),
          steps: [
            [
              `$x=${h}$에서 ${c > 0 ? "최솟값" : "최댓값"} $${k}$를 가지므로 꼭짓점의 좌표는 $(${h}, ${k})$이고, $f(x)=${vertexT(c, h, k)}$이다.`,
              `꼭짓점의 좌표는 밝혔으나 $f(x)$의 식을 세우지 못했다.`,
              `축의 방정식으로 $a$를 구한 뒤 $f(${h})=${k}$에서 $b$를 구해도 된다.`,
              `꼭짓점의 $x$좌표의 부호를 반대로 썼다.`,
            ],
            `전개하면 $f(x)=${quadT(f)}$이므로 $a=${f[1]}$, $b=${f[2]}$이다.`,
            where,
            row,
            `따라서 주어진 범위에서 ${both(e.max, e.min)}이다.`,
          ],
        };
      },
      check([c, h, k, lo, hi], form) {
        need(size(E(c)) > 0 === !form, "최대와 최소가 바뀌었습니다.");
        const f0 = total(times(E(c), E("x^2")), times(E("a"), X), E("b"));
        // 축과 함숫값의 두 조건을 연립한다.
        const [a, b] = solve(
          [
            plus(E("a"), times(scale(E(c), 2), E(h))),
            minus(put(f0, "x", E(h)), E(k)),
          ],
          ["a", "b"],
        );
        const f = put(put(f0, "a", rat(a)), "b", rat(b));
        const [u, v] = [int(lo), int(hi)];
        return res(bothOf(f, u, v), [eq("f(x)", f)], readings(f, u, v));
      },
    }),
    spec({
      key: "constant-below-difference",
      format: "서술형",
      difficulty: "응용",
      title: "범위의 모든 수에서 성립하는 부등식의 상수",
      ability: "reasoning",
      plan: "양변의 차를 하나의 이차함수로 놓고 모든 함숫값이 상수 이상이 되는 조건을 최솟값으로 바꾼다.",
      why: "모든 수에서 성립한다는 조건을 최솟값이나 최댓값 하나에 대한 조건으로 옮겨야 한다.",
      concepts: [1],
      pre: [MINIMUM, INEQUALITY],
      prompt: [
        `$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@\\ge @x+k$가 성립하도록 하는 실수 $k$의 최댓값을 구하고, 그 과정을 서술하시오.`,
        `$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@\\le @x+k$가 성립하도록 하는 실수 $k$의 최솟값을 구하고, 그 과정을 서술하시오.`,
      ],
      args: [
        [1, 3, -2, 0, 4, 2],
        [-1, 2, 5, -1, 3, 3],
        [1, -2, 4, 1, 3, -3],
        [-1, -1, 6, 1, 3, 4],
        [2, 1, -7, -1, 2, -2],
      ] as [
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        m: number,
      ][],
      make(
        a: number,
        h: number,
        k0: number,
        lo: number,
        hi: number,
        m: number,
      ) {
        const g = peak(a, h, k0);
        const f: Tri = [a, g[1] + m, g[2]];
        const e = ends(g, lo, hi);
        const up = a > 0;
        const v = up ? e.min : e.max;
        const [where, values] = compare(g, lo, hi, "g");
        const name = up ? "최솟값" : "최댓값";
        const side = up ? "이상" : "이하";
        return {
          branch: `${name}을 이용, ${branchOf(e)}`,
          form: up ? 0 : 1,
          slots: [lo, hi, quadT(f), m],
          answer: `$${v}$`,
          steps: [
            [
              `$${cf(m)}x$를 이항하고 $g(x)=${quadT(f)}${lead(-m)}x=${quadT(g)}$라 하면 주어진 조건은 범위의 모든 $x$에서 $g(x)$의 값이 $k$ ${up ? "이상이라는" : "이하라는"} 것이다.`,
              `일차항을 이항하여 한쪽을 이차함수로 놓았으나 범위의 모든 $x$에 대한 조건으로 옮기지 않았다.`,
              `이차함수의 그래프가 직선보다 ${up ? "아래로 내려가지" : "위로 올라가지"} 않는 조건으로 생각해도 된다.`,
              `일차항을 이항할 때 부호를 바꾸지 않았다.`,
            ],
            `모든 함숫값이 $k$ ${side}이려면 $g(x)$의 ${name}이 $k$ ${side}이면 된다. 완전제곱식으로 고치면 $g(x)=${vertexT(a, h, k0)}$이다.`,
            where,
            [
              `${values} 이 범위에서 $g(x)$의 ${name}은 $${v}$이다.`,
              `견줄 함숫값은 구했으나 $g(x)$의 ${name}을 잘못 골랐다.`,
              `꼭짓점과 양 끝의 함숫값을 표로 만들어 견주어도 된다.`,
              // 꼭짓점이 범위 안이면 실수 전체에서 구해도 답이 같으므로 오류가 되지 않는다.
              e.inside
                ? `꼭짓점을 살피지 않고 양 끝의 함숫값 가운데 ${up ? "작은" : "큰"} 것을 ${name}으로 썼다.`
                : `범위를 살피지 않고 실수 전체에서의 ${name}을 썼다.`,
            ],
            `따라서 $k\\${up ? "le" : "ge"} ${v}$이고, 구하는 $k$의 ${up ? "최댓값" : "최솟값"}은 $${v}$이다.`,
          ],
        };
      },
      check([lo, hi, f, m], form) {
        const g = minus(E(f), times(E(m), X));
        const [a, b] = [int(lo), int(hi)];
        const { max, min } = extremes(g, a, b);
        return res(
          form ? max.y : min.y,
          [eq("g(x)", g)],
          [a, b].map((x) => eq(`g(${x})`, put(g, "x", x))),
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "statements-on-moving-axis",
      format: "객관식",
      difficulty: "심화하",
      title: "축이 움직일 때의 최댓값과 최솟값에 대한 명제",
      ability: "reasoning",
      plan: "축이 범위의 왼쪽, 안, 오른쪽에 있을 때를 나누어 명제를 확인하고 거짓은 반례로 보인다.",
      why: "문자로 주어진 축의 위치를 나누어 일반적으로 따지고 거짓인 것은 반례를 찾아야 한다.",
      concepts: [2],
      pre: [AXIS, EXTREME],
      prompt: movings.map(
        (m) =>
          `두 실수 $a$, $b$에 대하여 $${m.lo}\\le x\\le ${m.hi}$에서 정의된 함수 $f(x)=${m.s > 0 ? "x^2-2ax+b" : "-x^2+2ax+b"}$가 있다. <보기>의 설명 가운데 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\n${m.picks.map((k, i) => `${"ㄱㄴㄷ"[i]}. ${claimsOf(m)[k][0]}`).join("\n")}`,
      ),
      args: [[0], [1], [2], [3], [4]] as [form: number][],
      make(form: number) {
        const m = movings[form];
        const three = m.picks.map((k) => claimsOf(m)[k]);
        const ok = three.map((c) => c[1]);
        const { answer, wrong } = boxed(three, m.place);
        return {
          branch: ok.every(Boolean)
            ? "모두 일반적으로 보임"
            : "반례로 거짓을 보임",
          form,
          slots: [],
          answer,
          steps: [
            ...three.map(
              (c, i) =>
                `${"ㄱㄴㄷ"[i]}. ${c[2]} 그러므로 ${"ㄱㄴㄷ"[i]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
            ),
            `옳은 것은 ${answer}이다.`,
          ],
          wrong,
        };
      },
      check(_, form) {
        // 축을 8분의 1 단위로 옮겨 가며 실제 함숫값으로 확인한다.
        const as = range(-40, 40).map((v) => v / 8);
        const m = movings[form];
        const ok = m.picks.map((k) =>
          as.every((a) => range(-3, 3).every((b) => holds[k](m, a, b))),
        );
        return res(["ㄱ", "ㄴ", "ㄷ"].filter((_c, i) => ok[i]).join(", "));
      },
    }),
    spec({
      key: "square-of-function-from-graph",
      format: "객관식",
      difficulty: "심화하",
      title: "그래프로 주어진 함수의 이차식의 최댓값과 최솟값",
      ability: "problem_solving",
      plan: "그래프에서 식을 정하고 함숫값의 범위를 구한 뒤 그 범위에서 새 이차함수를 살핀다.",
      why: "그림 읽기, 함숫값의 범위, 새 이차함수의 최대와 최소를 차례로 이어야 한다.",
      concepts: [1, 3],
      pre: [POINT, SPREAD, GROUP],
      figure: { only: "꼭짓점의 좌표와 y절편" },
      prompt: `이차함수 $y=f(x)$의 그래프와 그 꼭짓점이 그림과 같이 주어져 있다. $@\\le x\\le @$에서 $\\{f(x)\\}^2@f(x)@$의 최댓값과 최솟값의 합은?`,
      args: [
        [1, 1, -2, -1, 2, -2, 5, 4],
        [-1, 2, 3, 0, 3, 2, -4, 2],
        [1, -1, 1, -2, 1, -6, 3, 0],
        [-1, -1, 4, 0, 2, -4, 1, 1],
        [2, 1, -3, -1, 2, 4, 6, 3],
      ] as [
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        p: number,
        q: number,
        under: number,
      ][],
      make(
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        p: number,
        q0: number,
        under: number,
      ) {
        const f = peak(a, h, k);
        const c = f[2];
        const s = ends(f, lo, hi);
        const G: Tri = [1, p, q0];
        const e = ends(G, s.min, s.max);
        const v = e.max + e.min;
        const [where, values] = compare(f, lo, hi);
        return {
          branch: e.inside
            ? "새 문자의 꼭짓점이 범위 안에 있음"
            : "새 문자의 꼭짓점이 범위 안에 없음",
          slots: [lo, hi, sgn(p), sgn(q0)],
          answer: `$${v}$`,
          figure: plot({
            curves: [{ c: f, name: "y=f(x)" }],
            x: [h],
            y: [k, c],
            dots: [{ at: [h, k], guide: "xy" }],
            reach: [[2 * h, c]],
          }),
          steps: [
            `그림에서 꼭짓점의 좌표가 $(${h}, ${k})$이고 $y$절편이 $${c}$이므로 $f(x)=a(x${sgn(-h)})^2${sgn(k)}$에 $x=0$을 넣어 풀면 $a=${a}$이다. 따라서 $f(x)=${quadT(f)}$이다.`,
            `${where} ${values}`,
            `$f(x)=t$로 놓으면 $${s.min}\\le t\\le ${s.max}$이고, 주어진 식을 $g(t)$라 하면 $g(t)=${squared(G, "t")}$이다.`,
            compare(G, s.min, s.max, "g", "t").join(" "),
            `따라서 최댓값과 최솟값의 합은 $${e.max}+${wrap(e.min)}=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [
                at(G, s.min) + at(G, s.max),
                "새 문자의 범위에서 꼭짓점을 살피지 않았다.",
              ],
              [
                at(G, at(f, lo)) + at(G, at(f, hi)),
                "함숫값의 범위 대신 양 끝의 함숫값만 넣었다.",
              ],
              [top(G)[1] + e.max, "새 문자의 범위를 생각하지 않았다."],
              [s.min + s.max, "f(x)의 최댓값과 최솟값의 합을 답했다."],
              [e.max - e.min, "두 값의 합이 아니라 차를 구했다."],
              [e.max, "최댓값만 구했다."],
              [e.min, "최솟값만 구했다."],
            ],
            under,
          ),
        };
      },
      check([lo, hi, p, c0], _form, _choices, g) {
        const [h, k] = only(g.marks.filter(([x]) => x !== 0));
        const c = only(g.y.filter((y) => y !== k));
        const f = plus(
          times(num(q(c - k, h * h)), power(minus(X, n(h)), 2)),
          n(k),
        );
        const [a, b] = [int(lo), int(hi)];
        const [tM, tm] = pair(f, a, b).map((v) => int(rat(v)));
        const G = total(E("t^2"), times(E(p), E("t")), E(c0));
        const [M, m] = pair(G, tm, tM, "t");
        return withGraph(
          res(
            rat(M.add(m)),
            eq("a", coef(f, "x", 2)),
            readings(f, a, b),
            readings(G, tm, tM, "g", "t"),
          ),
          {
            curves: [{ f, name: "y=f(x)" }],
            x: g.x,
            y: g.y,
            dots: [{ at: [h, k] }],
          },
        );
      },
    }),
    spec({
      key: "square-sum-of-real-roots",
      format: "단답형",
      difficulty: "심화하",
      title: "실근을 가지는 조건과 두 근의 제곱의 합의 최솟값",
      ability: "problem_solving",
      plan: "실근을 가질 조건에서 문자의 범위를 구하고 두 근의 제곱의 합을 그 문자의 이차함수로 쓴다.",
      why: "판별식으로 정한 범위를 놓치면 꼭짓점의 값을 그대로 답하게 된다.",
      concepts: [1, 2],
      pre: [DISCRIMINANT, VIETA, INEQUALITY],
      prompt: `$x$에 대한 이차방정식 $x^2-2kx+@=0$이 실근을 가질 때, 두 근의 제곱의 합의 최솟값을 구하시오. (단, $k$는 실수이고, 중근은 같은 두 근으로 본다.)`,
      args: [
        [-2, 4],
        [-2, -6],
        [2, 2],
        [4, -12],
        [-4, 12],
      ] as [p: number, q: number][],
      make(p: number, q0: number) {
        const c: Tri = [1, p, q0];
        const S: Tri = [2, -2 * p, -2 * q0];
        const h = p / 2;
        const bound = -q0 / p || 0;
        const right = p < 0;
        const inside = right ? h >= bound : h <= bound;
        const x = inside ? h : bound;
        const name = "\\alpha^2+\\beta^2";
        return {
          branch: inside
            ? "꼭짓점이 실근의 조건에 맞음"
            : "꼭짓점이 실근의 조건에 맞지 않음",
          slots: [quadT(c, "k")],
          answer: `$${at(S, x)}$`,
          steps: [
            `판별식을 $D$라 하면 $\\dfrac{D}{4}=k^2-(${quadT(c, "k")})=${lineT(-p, -q0, "k")}$이다. 실근을 가지려면 이 값이 $0$ 이상이어야 하므로 $k\\${right ? "ge" : "le"} ${bound}$이다.`,
            `두 근을 $\\alpha$, $\\beta$라 하면 $\\alpha+\\beta=2k$, $\\alpha\\beta=${quadT(c, "k")}$이므로 $${name}=(\\alpha+\\beta)^2-2\\alpha\\beta=${quadT(S, "k")}$이다.`,
            `완전제곱식으로 고치면 $${vertexT(2, ...top(S), "k")}$이고, 축은 $k=${h}$이다.`,
            inside
              ? `$k=${h}$는 실근을 가질 조건에 맞으므로 $k=${h}$에서 최솟값 $${at(S, x)}$를 가진다.`
              : `$k=${h}$는 실근을 가질 조건에 맞지 않는다. $k\\${right ? "ge" : "le"} ${bound}$에서 축에 가장 가까운 값은 $k=${bound}$이므로 최솟값은 $${valueT(S, bound)}$이다.`,
          ],
        };
      },
      check([c]) {
        // x에 대한 식의 축에서의 함숫값이 0 이하이면 실근을 가진다.
        const f = total(E("x^2"), E("-2kx"), E(c));
        const D = scale(low(f), -1);
        const [b] = solve([D], ["k"]);
        const S = minus(E("4k^2"), scale(E(c), 2));
        const h = axis(S, "k");
        const ok = size(put(D, "k", h)) >= 0;
        const v = ok ? h : rat(b);
        return res(put(S, "k", v), [
          eq("\\dfrac{D}{4}", D),
          eq("\\alpha^2+\\beta^2", S),
          eq("k", h),
          rat(b),
        ]);
      },
    }),
    spec({
      key: "maximum-of-the-minimum",
      format: "단답형",
      difficulty: "심화하",
      title: "문자로 나타낸 최솟값의 최댓값",
      ability: "understanding",
      plan: "최솟값을 문자 k의 식으로 나타낸 뒤 그 식을 k의 이차함수로 보고 다시 최댓값을 구한다.",
      why: "변수가 x인 단계와 k인 단계를 구별하여 완전제곱식을 두 번 써야 한다.",
      concepts: [1],
      pre: [MINIMUM, VERTEX],
      prompt: `실수 $k$에 대하여 이차함수 $f(x)=x^2-2kx@$의 최솟값을 $g(k)$라 하자. $@\\le k\\le @$에서 $g(k)$의 최댓값을 구하시오.`,
      args: [
        [0, 6, -2, 1, 5],
        [-1, 4, 3, 2, 4],
        [2, -2, 5, -1, 4],
        [0, -4, 7, -5, 0],
        [-1, -8, 1, 0, 3],
      ] as [u: number, p: number, q: number, lo: number, hi: number][],
      make(u: number, p: number, q0: number, lo: number, hi: number) {
        const c = P.coef([u, p, q0], "k");
        const G: Tri = [u - 1, p, q0];
        const e = ends(G, lo, hi);
        return {
          branch: branchOf(e),
          slots: [tail(c), lo, hi],
          answer: `$${e.max}$`,
          steps: [
            `$f(x)=(x-k)^2-k^2${tail(c)}$이므로 $x=k$에서 최솟값을 가진다. 따라서 $g(k)=${squared(G, "k")}$이다.`,
            `이제 $g(k)$를 $k$에 대한 이차함수로 보고 $${lo}\\le k\\le ${hi}$에서 살핀다.`,
            ...compare(G, lo, hi, "g", "k"),
            `따라서 $g(k)$의 최댓값은 $${e.max}$이다.`,
          ],
        };
      },
      check([c, lo, hi]) {
        const f = plus(E("x^2-2kx"), E(c));
        const G = low(f);
        const [a, b] = [int(lo), int(hi)];
        return res(
          extremes(G, a, b, "k").max.y,
          eq("g(k)", G),
          readings(G, a, b, "g", "k"),
        );
      },
    }),
    spec({
      key: "absolute-value-on-range",
      format: "서술형",
      difficulty: "심화하",
      title: "절댓값을 포함한 이차식의 최댓값과 최솟값",
      ability: "reasoning",
      plan: "제곱과 절댓값의 관계로 식을 절댓값에 대한 이차식으로 바꾸고 절댓값의 범위를 구한다.",
      why: "절댓값의 범위가 0부터 시작함을 이끌어 내야 하고 두 끝의 부호가 다르다.",
      concepts: [1, 3],
      pre: [SPREAD, MINIMUM],
      prompt: `$@\\le x\\le @$에서 함수 $y=x^2@|x|@$의 최댓값과 최솟값을 각각 구하고, 그 과정을 서술하시오.`,
      args: [
        [-2, 5, -6, 4],
        [-4, 1, -2, -3],
        [-3, 2, -4, 7],
        [-1, 3, 2, -5],
        [-2, 1, -8, 3],
      ] as [lo: number, hi: number, p: number, q: number][],
      make(lo: number, hi: number, p: number, q0: number) {
        const T = Math.max(-lo, hi);
        const G: Tri = [1, p, q0];
        const e = ends(G, 0, T);
        const [where, row] = scored(
          G,
          0,
          T,
          "그래프가 $y$축에 대하여 대칭임을 이용하여 $x$가 $0$ 이상인 부분만 그려도 된다.",
          "g",
          "t",
        );
        return {
          branch: branchOf(e),
          slots: [lo, hi, sgn(p), sgn(q0)],
          answer: both(e.max, e.min),
          steps: [
            [
              `$x^2=|x|^2$이므로 $|x|=t$로 놓을 수 있다. 양 끝에서 $|${lo}|=${-lo}$, $|${hi}|=${hi}$이고 범위에 $0$이 속하므로 $0\\le t\\le ${T}$이다.`,
              `식을 절댓값에 대한 이차식으로 바꾸었으나 새 문자의 범위를 밝히지 않았다.`,
              `$x$가 $0$ 이상일 때와 $0$보다 작을 때로 나누어 두 이차함수를 살펴도 된다.`,
              `새 문자의 범위를 $x$의 범위와 같게 두었다.`,
            ],
            `주어진 식을 $g(t)$라 하면 $g(t)=${squared(G, "t")}$이다.`,
            where,
            row,
            `따라서 ${both(e.max, e.min)}이다.`,
          ],
        };
      },
      check([lo, hi, p, c]) {
        // 부호로 나눈 두 이차함수에서 따로 구한 값을 견준다.
        const [a, b] = [int(lo), int(hi)];
        need(a < 0 && b > 0);
        const side = (s: number) =>
          total(E("x^2"), scale(times(E(p), X), s), E(c));
        const [r, l] = [extremes(side(1), 0, b), extremes(side(-1), a, 0)];
        const M = Math.max(int(r.max.y), int(l.max.y));
        const m = Math.min(int(r.min.y), int(l.min.y));
        const T = Math.max(-a, b);
        const G = total(E("t^2"), times(E(p), E("t")), E(c));
        return res(
          both(M, m),
          [eq(`|${a}|`, -a), eq(`|${b}|`, b)],
          readings(G, 0, T, "g", "t"),
        );
      },
    }),
    spec({
      key: "possible-right-ends",
      format: "서술형",
      difficulty: "심화하",
      title: "최댓값과 최솟값이 정해진 범위의 오른쪽 끝",
      ability: "reasoning",
      plan: "꼭짓점이 범위에 들어야 할 조건과 함숫값이 왼쪽 끝의 값을 넘지 않을 조건을 함께 따진다.",
      why: "오른쪽 끝이 너무 작을 때와 너무 클 때를 나누어 두 방향의 조건을 모두 찾아야 한다.",
      concepts: [1, 2],
      pre: [AXIS, SQUARES],
      prompt: `$@\\le x\\le a$에서 이차함수 $f(x)=@$의 최댓값이 $@$, 최솟값이 $@$이다. 이를 만족하는 실수 $a$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, -1, 2, -4],
        [-1, 0, 3, 7],
        [2, -3, -1, 1],
        [-1, 1, 5, 9],
        [1, -2, 1, 3],
      ] as [c: number, lo: number, h: number, k: number][],
      make(c: number, lo: number, h: number, k: number) {
        const f = peak(c, h, k);
        const v = at(f, lo);
        const end = 2 * h - lo;
        const up = c > 0;
        const [M, m] = up ? [v, k] : [k, v];
        const [near, far] = up ? ["최솟값", "최댓값"] : ["최댓값", "최솟값"];
        return {
          branch: opens(c),
          slots: [lo, quadT(f), M, m],
          answer: `$${h}\\le a\\le ${end}$`,
          steps: [
            `완전제곱식으로 고치면 $f(x)=${squared(f)}$이고, 왼쪽 끝에서의 함숫값은 $${got(f, lo)}$이다.`,
            [
              `주어진 ${near} $${k}$는 꼭짓점의 함숫값 $f(${h})=${k}$와 같고, 이 값은 $x=${h}$에서만 나온다. 따라서 $x=${h}$가 범위에 속해야 하므로 $a\\ge ${h}$이다.`,
              `$a\\ge ${h}$를 구했으나 ${near}이 꼭짓점에서만 나온다는 까닭을 밝히지 않았다.`,
              `$a$가 $${h}$보다 작을 때의 ${near}이 $${k}$가 아님을 보여도 된다.`,
              `꼭짓점이 범위에 속해야 한다는 조건을 빠뜨렸다.`,
            ],
            [
              `축에 대하여 대칭이므로 함숫값이 $${v}$가 되는 다른 점은 $f(${end})=${v}$에서 $x=${end}$이다. $a$가 $${end}$보다 크면 $f(a)$의 값이 $${v}$보다 ${up ? "커져" : "작아져"} ${far}이 $${v}$가 되지 않으므로 $a\\le ${end}$이다.`,
              `함숫값이 $${v}$인 다른 점은 찾았으나 $a$가 그보다 클 때 ${far}이 달라진다는 까닭을 밝히지 않았다.`,
              `이차방정식 $f(x)=${v}$를 풀어 두 근을 구해도 된다.`,
              `오른쪽 끝이 커질 때 ${far}이 바뀔 수 있음을 놓쳤다.`,
            ],
            `두 조건을 함께 나타내면 $${h}\\le a\\le ${end}$이다.`,
            `이 범위의 $a$에 대해서는 $x=${lo}$에서 ${far} $${v}$, $x=${h}$에서 ${near} $${k}$를 가지므로 조건을 만족한다.`,
          ],
        };
      },
      check([lo, f, M, m]) {
        const F = E(f);
        const a = int(lo);
        const h = axis(F);
        const v = put(F, "x", a);
        const up = size(coef(F, "x", 2)) > 0;
        need(size(h) > a, "꼭짓점이 왼쪽 끝보다 왼쪽에 있습니다.");
        need(
          same(up ? v : low(F), E(M)) && same(up ? low(F) : v, E(m)),
          "두 값이 함께 나올 수 없습니다.",
        );
        const end = only(quadRoots(minus(F, v)).filter((z) => !same(z, n(a))));
        // 두 끝에서는 되고 조금 벗어나면 안 되는지 확인한다.
        const ok = (t: Sum) => {
          const e = extremes(F, a, t);
          return same(e.max.y, E(M)) && same(e.min.y, E(m));
        };
        const step = n(1, 7);
        need(ok(h) && ok(end) && !ok(minus(h, step)) && !ok(plus(end, step)));
        return res(
          `$${int(h)}\\le a\\le ${int(end)}$`,
          [eq(`f(${int(h)})`, low(F))],
          [eq(`f(${int(end)})`, v)],
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "count-integers-two-roots",
      format: "객관식",
      difficulty: "심화중",
      title: "제한된 범위에서 두 실근을 가지는 정수의 개수",
      ability: "reasoning",
      plan: "방정식의 실근을 그래프와 가로로 놓인 직선의 교점으로 보고 직선의 높이의 범위를 찾는다.",
      why: "꼭짓점의 값은 빼고 끝점의 값은 넣는 까닭을 구별해야 개수가 맞는다.",
      concepts: [1],
      pre: [MEET_LINE, MEET_X],
      prompt: `$@\\le x\\le @$에서 이차방정식 $@=k$가 서로 다른 두 실근을 가지도록 하는 정수 $k$의 개수는?`,
      args: [
        [1, 2, -3, 0, 5, 1],
        [-1, 1, 7, -2, 5, 3],
        [2, -1, -5, -2, 2, 1],
        [-1, -3, 6, -7, 2, 2],
        [3, 2, -4, 1, 4, 0],
      ] as [
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        under: number,
      ][],
      make(
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        under: number,
      ) {
        const f = peak(a, h, k);
        const up = a > 0;
        const [yl, yh] = [at(f, lo), at(f, hi)];
        // 꼭짓점의 함숫값에 가까운 끝 값과 먼 끝 값
        const [near, far] = [yl, yh].sort((s, t) => (up ? s - t : t - s));
        const v = Math.abs(near - k);
        return {
          branch: opens(a),
          slots: [lo, hi, quadT(f)],
          answer: `$${v}$`,
          steps: [
            `$f(x)=${squared(f)}$라 하면 주어진 방정식의 실근은 함수 $y=f(x)$의 그래프와 직선 $y=k$의 교점의 $x$좌표이다.`,
            `꼭짓점과 양 끝에서의 함숫값은 $f(${h})=${k}$, $${got(f, lo)}$, $${got(f, hi)}$이다.`,
            `직선 $y=k$가 꼭짓점을 지나면 실근이 하나뿐이다. 따라서 직선이 축의 양쪽에서 그래프와 한 번씩 만나려면 $k$의 값이 꼭짓점의 함숫값 $${k}$보다 ${up ? "크고" : "작고"}, 두 끝 값 가운데 ${up ? "작은" : "큰"} $${near}$ ${up ? "이하" : "이상"}이어야 한다.`,
            up
              ? `곧 $${k}<k\\le ${near}$이고, 이를 만족하는 정수 $k$는 $${k + 1}$부터 $${near}$까지 $${v}$개이다.`
              : `곧 $${near}\\le k<${k}$이고, 이를 만족하는 정수 $k$는 $${near}$부터 $${k - 1}$까지 $${v}$개이다.`,
          ],
          wrong: split(
            v,
            [
              [v + 1, "직선이 꼭짓점을 지나는 경우를 넣어 세었다."],
              [v - 1, "직선이 끝점을 지나는 경우를 빼고 세었다."],
              [
                Math.abs(far - k),
                "두 끝 값 가운데 꼭짓점에서 먼 값까지 세었다.",
              ],
              [Math.abs(far - near), "한 점에서만 만나는 경우를 세었다."],
              [
                Math.abs(far - k) + 1,
                "직선이 꼭짓점을 지나는 경우와 한 점에서만 만나는 경우까지 모두 세었다.",
              ],
              [Math.abs(near), "끝점의 함숫값을 개수로 답했다."],
            ],
            under,
            1,
          ),
        };
      },
      check([lo, hi, f]) {
        const F = E(f);
        const [a, b] = [int(lo), int(hi)];
        const [M, m] = pair(F, a, b).map((v) => size(v));
        const good = range(Math.floor(m) - 1, Math.ceil(M) + 1).filter((k) => {
          const [z, w] = quadRoots(minus(F, n(k)));
          return (
            isReal(z) &&
            !same(z, w) &&
            [z, w].every((r) => size(r) >= a - 1e-9 && size(r) <= b + 1e-9)
          );
        });
        return res(good.length, readings(F, a, b), [
          n(good[0]),
          n(good[good.length - 1]),
        ]);
      },
    }),
    spec({
      key: "nested-square-on-range",
      format: "객관식",
      difficulty: "심화중",
      title: "공통부분을 치환한 식의 최댓값과 최솟값의 합",
      ability: "calculation",
      plan: "공통부분의 값의 범위를 먼저 구하고 그 범위에서 새 이차함수의 두 값을 구한다.",
      why: "이차함수의 최대와 최소를 두 번 구하며 두 번째 범위는 스스로 정해야 한다.",
      concepts: [3],
      pre: [GROUP, SPREAD, MINIMUM],
      prompt: `$@\\le x\\le @$에서 함수 $y=(@)^2@(@)@$의 최댓값과 최솟값의 합은?`,
      args: [
        [1, -1, 2, -4, 6, 4],
        [-1, -3, 0, 6, -2, 0],
        [2, 0, 5, 2, 9, 4],
        [-2, -3, 1, -8, 5, 4],
        [3, 1, 6, 4, -7, 2],
      ] as [
        h: number,
        lo: number,
        hi: number,
        p: number,
        q: number,
        under: number,
      ][],
      make(
        h: number,
        lo: number,
        hi: number,
        p: number,
        q0: number,
        under: number,
      ) {
        const u: Tri = [1, -2 * h, 0];
        const s = ends(u, lo, hi);
        const G: Tri = [1, p, q0];
        const e = ends(G, s.min, s.max);
        const v = e.max + e.min;
        return {
          branch: e.inside
            ? "새 문자의 꼭짓점이 범위 안에 있음"
            : "새 문자의 꼭짓점이 범위 안에 없음",
          slots: [lo, hi, quadT(u), sgn(p), quadT(u), sgn(q0)],
          answer: `$${v}$`,
          steps: [
            `$u(x)=${squared(u)}$라 하고 먼저 $u(x)$의 값의 범위를 구한다.`,
            compare(u, lo, hi, "u").join(" "),
            `$u(x)=t$로 놓으면 $${s.min}\\le t\\le ${s.max}$이고, 주어진 식은 $g(t)=${squared(G, "t")}$이다.`,
            compare(G, s.min, s.max, "g", "t").join(" "),
            `따라서 최댓값과 최솟값의 합은 $${e.max}+${wrap(e.min)}=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [
                at(G, at(u, lo)) + at(G, at(u, hi)),
                "공통부분의 값의 범위를 양 끝의 함숫값만으로 정했다.",
              ],
              [
                at(G, s.min) + at(G, s.max),
                "새 문자의 범위에서 꼭짓점을 살피지 않았다.",
              ],
              [
                at(G, lo) + at(G, hi),
                "새 문자의 범위를 x의 범위와 같게 두었다.",
              ],
              [
                top(G)[1] + e.max,
                "새 문자의 꼭짓점이 범위에 드는지 확인하지 않았다.",
              ],
              [e.max - e.min, "두 값의 합이 아니라 차를 구했다."],
              [s.max + s.min, "공통부분의 최댓값과 최솟값의 합을 답했다."],
              [e.max, "최댓값만 구했다."],
              [e.min, "최솟값만 구했다."],
            ],
            under,
          ),
        };
      },
      check([lo, hi, u, p, w, c]) {
        need(same(E(u), E(w)), "공통부분이 다릅니다.");
        const [a, b] = [int(lo), int(hi)];
        const [tM, tm] = pair(E(u), a, b).map((v) => int(rat(v)));
        const G = total(E("t^2"), times(E(p), E("t")), E(c));
        const [M, m] = pair(G, tm, tM, "t");
        return res(
          rat(M.add(m)),
          readings(E(u), a, b, "u"),
          readings(G, tm, tM, "g", "t"),
        );
      },
    }),
    spec({
      key: "every-pair-inequality",
      format: "단답형",
      difficulty: "심화중",
      title: "두 범위의 모든 수에 대하여 성립하는 부등식",
      ability: "reasoning",
      plan: "서로 다른 두 변수가 따로 움직이므로 한쪽의 최솟값과 다른 쪽의 최댓값을 견준다.",
      why: "두 변수가 서로 관계없이 움직인다는 점을 알아채고 두 값을 따로 구해야 한다.",
      concepts: [1],
      pre: [MINIMUM, INEQUALITY],
      prompt: `$@\\le s\\le @$인 모든 실수 $s$와 $@\\le t\\le @$인 모든 실수 $t$에 대하여 부등식 $@\\ge @+k$가 성립하도록 하는 실수 $k$의 최댓값을 구하시오.`,
      args: [
        [1, 2, 3, 0, 5, -1, 2, 0, 5],
        [2, 1, -4, 2, 4, -1, -2, -1, 2],
        [1, -3, 6, -4, 0, -2, 1, -1, 2],
        [1, 4, 2, 0, 3, -1, 3, 1, 6],
        [3, -1, 1, 0, 2, -1, -1, -3, 1],
      ] as [
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        a2: number,
        h2: number,
        lo2: number,
        hi2: number,
      ][],
      make(
        a: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        a2: number,
        h2: number,
        lo2: number,
        hi2: number,
      ) {
        const f = peak(a, h, k);
        const g: Tri = [a2, -2 * a2 * h2, 0];
        const [e1, e2] = [ends(f, lo, hi), ends(g, lo2, hi2)];
        const v = e1.min - e2.max;
        return {
          branch: e1.inside
            ? "왼쪽 식의 꼭짓점이 범위 안에 있음"
            : "왼쪽 식의 꼭짓점이 범위 안에 없음",
          slots: [lo, hi, lo2, hi2, quadT(f, "s"), quadT(g, "t")],
          answer: `$${v}$`,
          steps: [
            `$f(s)=${squared(f, "s")}$, $g(t)=${squared(g, "t")}$라 하면 조건은 모든 $s$, $t$에 대하여 $f(s)-g(t)$의 값이 $k$ 이상이라는 것이다.`,
            `$s$와 $t$는 서로 관계없이 값을 가지므로 $f(s)-g(t)$의 최솟값은 $f(s)$의 최솟값에서 $g(t)$의 최댓값을 뺀 것이다.`,
            `${compare(f, lo, hi, "f", "s").join(" ")} 그러므로 $f(s)$의 최솟값은 $${e1.min}$이다.`,
            `${compare(g, lo2, hi2, "g", "t").join(" ")} 그러므로 $g(t)$의 최댓값은 $${e2.max}$이다.`,
            `따라서 $k\\le ${e1.min}-${wrap(e2.max)}=${v}$이고, $k$의 최댓값은 $${v}$이다.`,
          ],
        };
      },
      check([lo, hi, lo2, hi2, f, g]) {
        const [a, b, c, d] = [lo, hi, lo2, hi2].map((s) => int(s));
        const [, m] = pair(E(f), a, b, "s");
        const [M] = pair(E(g), c, d, "t");
        return res(
          rat(m.sub(M)),
          readings(E(f), a, b, "f", "s"),
          readings(E(g), c, d, "g", "t"),
        );
      },
    }),
    spec({
      key: "function-from-difference-identity",
      format: "단답형",
      difficulty: "심화중",
      title: "항등식으로 정한 이차함수의 최댓값과 최솟값의 곱",
      ability: "problem_solving",
      plan: "이웃한 두 함숫값의 차에 대한 항등식에서 계수를 정한 뒤 범위 안의 두 값을 구한다.",
      why: "식을 전개하여 항등식의 계수를 비교하는 단계가 먼저 필요하다.",
      concepts: [1],
      pre: [IDENTITY, MINIMUM],
      prompt: `이차함수 $f(x)$가 모든 실수 $x$에 대하여 $f(x+1)-f(x)=@$를 만족하고 $f(0)=@$이다. $@\\le x\\le @$에서 $f(x)$의 최댓값과 최솟값의 곱을 구하시오.`,
      args: [
        [1, 2, 1, 0, 5],
        [-1, 1, 2, -1, 2],
        [2, 1, 5, 2, 3],
        [1, -2, 7, -1, 1],
        [-1, -2, 3, -4, 0],
      ] as [a: number, h: number, c: number, lo: number, hi: number][],
      make(a: number, h: number, c: number, lo: number, hi: number) {
        const f: Tri = [a, -2 * a * h, c];
        const e = ends(f, lo, hi);
        const step = lineT(2 * a, a + f[1]);
        return {
          branch: branchOf(e),
          slots: [step, c, lo, hi],
          answer: `$${e.max * e.min}$`,
          steps: [
            `$f(0)=${c}$이므로 $f(x)=ax^2+bx${sgn(c)}$로 놓으면 $f(x+1)-f(x)=2ax+a+b$이다.`,
            `$2ax+a+b=${step}$가 $x$에 대한 항등식이므로 $2a=${2 * a}$, $a+b=${a + f[1]}$이다. 따라서 $a=${a}$, $b=${f[1]}$이다.`,
            `그러므로 $f(x)=${squared(f)}$이다.`,
            ...compare(f, lo, hi),
            `따라서 두 값의 곱은 $${wrap(e.max)}\\times ${wrap(e.min)}=${e.max * e.min}$이다.`,
          ],
        };
      },
      check([d, c, lo, hi]) {
        const f0 = plus(E("ax^2+bx"), E(c));
        const gap = minus(minus(put(f0, "x", E("x+1")), f0), E(d));
        const [a, b] = solve(
          [coef(gap, "x", 1), coef(gap, "x", 0)],
          ["a", "b"],
        );
        const f = put(put(f0, "a", rat(a)), "b", rat(b));
        const [u, v] = [int(lo), int(hi)];
        const [M, m] = pair(f, u, v);
        return res(rat(M.mul(m)), [eq("a", a), eq("b", b)], readings(f, u, v));
      },
    }),
    spec({
      key: "product-of-four-factors",
      format: "서술형",
      difficulty: "심화중",
      title: "네 일차식의 곱으로 된 함수의 최댓값과 최솟값",
      ability: "problem_solving",
      plan: "상수항의 합이 같은 것끼리 짝지어 공통부분을 만들고 그 값의 범위에서 두 값을 구한다.",
      why: "짝을 스스로 찾아야 하고 공통부분의 범위와 새 함수의 두 값을 차례로 구해야 한다.",
      concepts: [3],
      pre: [FOUR, SPREAD, MINIMUM],
      prompt: `$@\\le x\\le @$에서 함수 $y=(x@)(x@)(x@)(x@)$의 최댓값과 최솟값을 각각 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, 3, -1, 5, 0, 5],
        [2, 4, -2, 8, 1, 7],
        [-2, 4, -4, 6, -1, 3],
        [-3, 1, -5, 3, -5, 2],
        [-5, 1, -7, 3, -1, 2],
      ] as [
        r1: number,
        r2: number,
        r3: number,
        r4: number,
        lo: number,
        hi: number,
      ][],
      make(
        r1: number,
        r2: number,
        r3: number,
        r4: number,
        lo: number,
        hi: number,
      ) {
        const s = r1 + r2;
        const [A, B] = [r1 * r2, r3 * r4];
        const u: Tri = [1, -s || 0, 0];
        const w = ends(u, lo, hi);
        const G: Tri = [1, A + B, A * B];
        const e = ends(G, w.min, w.max);
        const one = (r: number) => `(x${sgn(-r)})`;
        const [where, values] = compare(G, w.min, w.max, "g", "t");
        return {
          branch: e.inside
            ? "새 문자의 꼭짓점이 범위 안에 있음"
            : "새 문자의 꼭짓점이 범위 안에 없음",
          // 짝이 되는 두 식이 이웃하지 않게 놓는다.
          slots: [lo, hi, ...[r1, r3, r2, r4].map((r) => sgn(-r))],
          answer: both(e.max, e.min),
          steps: [
            [
              `$${one(r1)}${one(r2)}=${quadT(u)}${sgn(A)}$, $${one(r3)}${one(r4)}=${quadT(u)}${sgn(B)}$이므로 두 곱에 공통으로 $${quadT(u)}$가 나온다. 이 식을 $u(x)$로 쓰면 $y=\\{u(x)${sgn(A)}\\}\\{u(x)${sgn(B)}\\}$이다.`,
              `두 식씩 알맞게 짝지었으나 한 곱을 잘못 전개했다.`,
              `전체를 전개한 사차식에서 공통부분을 찾아도 된다.`,
              `이웃한 차례대로 짝지어 공통부분이 나오지 않았다.`,
            ],
            [
              `${compare(u, lo, hi, "u").join(" ")} 따라서 $u(x)=t$로 놓으면 $${w.min}\\le t\\le ${w.max}$이다.`,
              `공통부분의 최댓값과 최솟값 가운데 하나만 바르게 구했다.`,
              `$u(x)$의 그래프를 그려 범위에 해당하는 함숫값을 읽어도 된다.`,
              w.inside
                ? `양 끝의 함숫값만으로 새 문자의 범위를 정했다.`
                : `꼭짓점이 범위 밖에 있는데도 꼭짓점의 함숫값을 최솟값으로 썼다.`,
            ],
            `주어진 식은 $g(t)=(t${sgn(A)})(t${sgn(B)})=${squared(G, "t")}$이다.`,
            [
              `${where} ${values}`,
              `새 문자의 범위에서 최댓값과 최솟값 가운데 하나만 바르게 구했다.`,
              `인수분해된 식에서 두 근의 한가운데를 축으로 써도 된다.`,
              e.inside
                ? `꼭짓점을 살피지 않고 양 끝의 함숫값 가운데 작은 것을 최솟값으로 썼다.`
                : `축이 새 문자의 범위에 속하지 않는데도 꼭짓점의 함숫값을 최솟값으로 썼다.`,
            ],
            `따라서 ${both(e.max, e.min)}이다.`,
          ],
        };
      },
      check([lo, hi, ...cs]) {
        const f = cs.map((c) => plus(X, E(c))).reduce(times);
        // x⁴의 식을 (x²-sx)²+P(x²-sx)+Q로 맞춘다.
        const [c0, c1, c2, c3] = [0, 1, 2, 3].map((e) => val(coef(f, "x", e)));
        const s = c3.div(q(-2));
        const p1 = c2.sub(s.mul(s));
        need(same(rat(c1), rat(p1.mul(s).neg())), "공통부분이 없습니다.");
        const u = minus(E("x^2"), times(rat(s), X));
        const G = total(E("t^2"), times(rat(p1), E("t")), rat(c0));
        need(same(put(G, "t", u), f));
        const [a, b] = [int(lo), int(hi)];
        const [tM, tm] = pair(u, a, b).map((v) => int(rat(v)));
        return res(
          bothOf(G, tm, tM, "t"),
          [u],
          readings(u, a, b, "u"),
          readings(G, tm, tM, "g", "t"),
        );
      },
    }),
    spec({
      key: "axis-cases-minimum",
      format: "서술형",
      difficulty: "심화중",
      title: "최솟값이 주어진 이차함수의 축을 정하는 세 경우",
      ability: "reasoning",
      plan: "축이 범위의 왼쪽, 안, 오른쪽에 있을 때로 나누어 최솟값의 식을 세우고 경우에 맞는 것만 남긴다.",
      why: "세 경우의 식을 모두 풀고 구한 값이 그 경우의 조건에 맞는지 따져야 한다.",
      concepts: [2],
      pre: [AXIS, MINIMUM, SQUARES],
      prompt: `$@\\le x\\le @$에서 이차함수 $f(x)=x^2-2ax@$의 최솟값이 $@$가 되도록 하는 실수 $a$의 값을 모두 구하고, 그 과정을 서술하시오.`,
      args: [
        [-1, 4, 2, 9],
        [-2, 5, 1, 16],
        [1, 2, 3, 16],
        [1, 3, -1, 4],
        [-1, 1, 4, 9],
      ] as [lo: number, hi: number, c: number, d: number][],
      make(lo: number, hi: number, c: number, d: number) {
        const m = c - d;
        const root = Math.sqrt(d);
        const left = [lo * lo + d, 2 * lo] as const;
        const right = [hi * hi + d, 2 * hi] as const;
        const mids = [-root, root];
        const ok = {
          left: left[0] / left[1] < lo,
          mid: mids.filter((v) => v >= lo && v <= hi),
          right: right[0] / right[1] > hi,
        };
        const found = [
          ...(ok.left ? [left[0] / left[1]] : []),
          ...ok.mid,
          ...(ok.right ? [right[0] / right[1]] : []),
        ];
        const edge = (
          x: number,
          r: readonly [number, number],
          good: boolean,
          when: string,
        ) =>
          `최솟값은 $f(${x})=${P.coef([-2 * x, x * x + c], "a").tex}$이다. 이 값이 $${m}$이 되는 것은 $a=${ratio(r[0], r[1])}$일 때이고, 이 값은 $${when}$를 만족${good ? "한다" : "하지 않으므로 버린다"}.`;
        return {
          branch:
            found.length > 1 ? "조건에 맞는 값이 둘" : "조건에 맞는 값이 하나",
          slots: [lo, hi, sgn(c), m],
          answer: listOf(found),
          steps: [
            `$f(x)=(x-a)^2-a^2${sgn(c)}$이므로 그래프는 아래로 볼록하고 축은 $x=a$이다. 축이 범위의 왼쪽, 안, 오른쪽에 있을 때로 나누어 살핀다.`,
            [
              `$a<${lo}$이면 이 범위에서 $x$의 값이 커질 때 함숫값도 커지므로 ${edge(lo, left, ok.left, `a<${lo}`)}`,
              `축이 범위의 왼쪽에 있을 때의 식을 바르게 풀었으나 구한 값이 $a<${lo}$를 만족하는지 확인하지 않았다.`,
              `$a$의 값에 따른 최솟값을 그래프로 나타내어 살펴도 된다.`,
              `축이 범위의 왼쪽에 있는데도 꼭짓점의 함숫값을 최솟값으로 썼다.`,
            ],
            [
              `$${lo}\\le a\\le ${hi}$이면 최솟값은 $f(a)=-a^2${sgn(c)}$이다. 이 값이 $${m}$이 되는 것은 $a^2=${d}$일 때이므로 $a=${-root}$ 또는 $a=${root}$이다. ${ok.mid.length ? `이 가운데 $${lo}\\le a\\le ${hi}$를 만족하는 것은 $a=${ok.mid[0]}$이다` : `두 값은 모두 $${lo}\\le a\\le ${hi}$를 만족하지 않으므로 이 경우에는 알맞은 $a$의 값이 없다`}.`,
              ok.mid.length
                ? `$a^2=${d}$에서 두 값을 구했으나 범위 안에 있는 것을 고르지 않았다.`
                : `$a^2=${d}$에서 두 값을 구했으나 두 값이 모두 범위 밖에 있음을 밝히지 않았다.`,
              `꼭짓점의 $y$좌표를 공식으로 구하여 식을 세워도 된다.`,
              ok.mid.length
                ? `$a^2=${d}$에서 양수인 값과 음수인 값을 모두 답으로 남겼다.`
                : `범위 밖에 있는 $a=${root}$를 답에 넣었다.`,
            ],
            [
              `$a>${hi}$이면 이 범위에서 $x$의 값이 커질 때 함숫값은 작아지므로 ${edge(hi, right, ok.right, `a>${hi}`)}`,
              `축이 범위의 오른쪽에 있을 때의 식을 바르게 풀었으나 구한 값이 $a>${hi}$를 만족하는지 확인하지 않았다.`,
              `$a$의 값이 커질수록 $f(${hi})$의 값이 작아짐을 이용해도 된다.`,
              `축이 범위의 오른쪽에 있는 경우를 빠뜨렸다.`,
            ],
            `따라서 구하는 $a$의 값은 ${listOf(found)}이다.`,
          ],
        };
      },
      check([lo, hi, c, m]) {
        const f = plus(E("x^2-2ax"), E(c));
        const [u, v] = [int(lo), int(hi)];
        const at0 = (x: Sum) => minus(put(f, "x", x), E(m));
        const spotsOf = [
          rat(solve([at0(n(u))], ["a"])[0]),
          rat(solve([at0(n(v))], ["a"])[0]),
          ...quadRoots(at0(E("a")), "a").filter(isReal),
        ];
        // 어느 경우에서 나왔든 실제 최솟값이 주어진 값인 것만 남긴다.
        const good = spotsOf.filter((a) =>
          same(extremes(put(f, "a", a), u, v).min.y, E(m)),
        );
        const once = good.filter(
          (a, i) => good.findIndex((b) => same(a, b)) === i,
        );
        return res(
          listOf(once.map((a) => int(a))),
          [eq(`f(${u})`, put(f, "x", u))],
          [eq("f(a)", put(f, "x", E("a")))],
          [eq(`f(${v})`, put(f, "x", v))],
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "peak-of-piecewise-extreme",
      format: "객관식",
      difficulty: "심화상",
      title: "축이 움직일 때 최솟값과 최댓값이 이루는 새 함수",
      ability: "reasoning",
      plan: "축의 위치에 따라 나눈 세 구간에서 새 함수의 식을 구하고 구간마다 커지고 작아지는 모습을 살핀다.",
      why: "세 구간에서 식이 다른 함수를 만들고 전체에서 가장 큰 값이나 작은 값을 찾아야 한다.",
      concepts: [2],
      pre: [AXIS, MINIMUM, SPREAD],
      prompt: [
        `실수 $t$에 대하여 $@\\le x\\le @$에서 이차함수 $f(x)=x^2-2tx@$의 최솟값을 $g(t)$라 할 때, $g(t)$의 최댓값은?`,
        `실수 $t$에 대하여 $@\\le x\\le @$에서 이차함수 $f(x)=-x^2+2tx@$의 최댓값을 $g(t)$라 할 때, $g(t)$의 최솟값은?`,
      ],
      args: [
        [1, 0, 3, 4, 1, 4],
        [-1, -1, 2, -2, 5, 0],
        [1, -2, 1, -2, 6, 3],
        [-1, 1, 4, -6, 2, 0],
        [1, 1, 3, 6, -6, 3],
      ] as [
        s: number,
        lo: number,
        hi: number,
        p: number,
        q: number,
        under: number,
      ][],
      make(
        s: number,
        lo: number,
        hi: number,
        p: number,
        q0: number,
        under: number,
      ) {
        const up = s > 0;
        const c = P.coef([p, q0], "t");
        // t에 대한 식: 끝에서의 함숫값과 꼭짓점에서의 함숫값
        const edge = (x: number) =>
          [p - 2 * s * x, s * x * x + q0] as [number, number];
        const mid: Tri = [-s, p, q0];
        const [h, v] = top(mid);
        const line = (x: number) => {
          const [a, b] = edge(x);
          return a ? lineT(a, b, "t") : `${b}`;
        };
        const move = (when: string, x: number) => {
          const slope = edge(x)[0];
          return slope
            ? `$${when}$이면 $g(t)=f(${x})=${line(x)}$이고, 이 구간에서 $t$의 값이 커지면 $g(t)$의 값은 ${slope > 0 ? "커진다" : "작아진다"}.`
            : `$${when}$이면 $g(t)=f(${x})=${line(x)}$로 일정하다.`;
        };
        const [L, R] = [edge(lo)[0], edge(hi)[0]];
        const name = up ? "최댓값" : "최솟값";
        return {
          branch:
            L && R ? "양쪽 구간에서 값이 바뀜" : "한쪽 구간에서 값이 일정함",
          form: up ? 0 : 1,
          slots: [lo, hi, tail(c)],
          answer: `$${v}$`,
          steps: [
            `$f(x)=${up ? "" : "-"}(x-t)^2${up ? "-" : "+"}t^2${tail(c)}$이므로 그래프의 축은 $x=t$이다.`,
            move(`t<${lo}`, lo),
            `$${lo}\\le t\\le ${hi}$이면 $g(t)=f(t)=${squared(mid, "t")}$이고, $t=${h}$는 이 구간에 속한다.`,
            move(`t>${hi}`, hi),
            `세 구간의 식은 경계에서 값이 이어지므로 $g(t)$의 ${name}은 $g(${h})=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [q0, "상수항을 그대로 답했다."],
              [at(mid, lo), "왼쪽 경계에서의 값을 답했다."],
              [at(mid, hi), "오른쪽 경계에서의 값을 답했다."],
              [2 * q0 - v, "완전제곱식으로 고칠 때 상수항의 부호를 잘못 썼다."],
              [
                h,
                `${up ? "최댓값" : "최솟값"}이 아니라 그 값을 가지는 t의 값을 답했다.`,
              ],
              [
                q0 + s * p * p,
                "완전제곱식으로 고칠 때 일차항의 계수를 반으로 나누지 않고 제곱했다.",
              ],
              [
                q0 + (s * p * p) / 2,
                "완전제곱식으로 고칠 때 일차항의 계수를 제곱한 뒤 반으로 나누었다.",
              ],
            ],
            under,
          ),
        };
      },
      check([lo, hi, c], form) {
        const f = plus(E(form ? "-x^2+2tx" : "x^2-2tx"), E(c));
        const [u, v] = [int(lo), int(hi)];
        // t를 2분의 1씩 옮기며 실제로 구한 값 가운데 가장 큰 것과 작은 것을 찾는다.
        const values = range(-24, 24).map((i) => {
          const e = extremes(put(f, "t", n(i, 2)), u, v);
          return form ? e.max.y : e.min.y;
        });
        const best = values.reduce((a, b) =>
          size(b) > size(a) === !form && size(a) !== size(b) ? b : a,
        );
        const outer = [values[0], values[values.length - 1]];
        need(
          outer.every((w) =>
            form ? size(w) >= size(best) : size(w) <= size(best),
          ),
        );
        return res(best, [
          eq(`f(${u})`, put(f, "x", u)),
          eq(`f(${v})`, put(f, "x", v)),
          eq("f(t)", put(f, "x", E("t"))),
        ]);
      },
    }),
    spec({
      key: "larger-of-two-functions",
      format: "객관식",
      difficulty: "심화상",
      title: "두 함수 가운데 작지 않은 값으로 만든 함수",
      ability: "understanding",
      plan: "두 교점을 경계로 어느 함수의 값이 더 큰지 나누고 각 부분의 끝과 꼭짓점을 견준다.",
      why: "그림에서 식을 세우고 범위를 세 부분으로 나누어 부분마다 다른 함수를 살펴야 한다.",
      concepts: [1],
      pre: [MEET_LINE, EXTREME],
      figure: { only: "두 교점의 좌표" },
      prompt: `이차항의 계수가 $@$인 이차함수 $y=f(x)$의 그래프와 직선 $y=g(x)$가 그림과 같이 두 점에서 만난다. $f(x)$와 $g(x)$ 가운데 작지 않은 값을 $h(x)$라 할 때, $@\\le x\\le @$에서 $h(x)$의 최댓값과 최솟값의 합은?`,
      args: [
        [1, 1, 3, 2, 1, -1, 4, 4],
        [-1, -1, 3, 2, 3, -2, 4, 0],
        [1, -3, 1, 4, 5, -6, 2, 3],
        [-1, -2, 2, 2, 5, -3, 4, 2],
        [2, -1, 2, -2, 6, -2, 3, 4],
      ] as [
        a: number,
        p: number,
        r: number,
        m: number,
        k: number,
        lo: number,
        hi: number,
        under: number,
      ][],
      make(
        a: number,
        p: number,
        r: number,
        m: number,
        k: number,
        lo: number,
        hi: number,
        under: number,
      ) {
        const f = meeting(a, p, r, m, k);
        const g = (x: number) => m * x + k;
        const [y1, y2] = [g(p), g(r)];
        const h = (x: number) => Math.max(at(f, x), g(x));
        const [x0, y0] = top(f);
        const up = a > 0;
        // 꼭짓점이 h(x)의 그래프에 있고 범위에 드는가
        const seen =
          x0 > lo && x0 < hi && (up ? x0 < p || x0 > r : x0 > p && x0 < r);
        const spots = [lo, p, r, hi, ...(seen ? [x0] : [])];
        const values = spots.map(h);
        const [M, m0] = [Math.max(...values), Math.min(...values)];
        const v = M + m0;
        const end = (x: number) =>
          at(f, x) > g(x)
            ? `$h(${x})=${got(f, x)}$`
            : `$h(${x})=g(${x})=${lineAt(m, k, x)}$`;
        return {
          branch: seen
            ? "꼭짓점이 새 함수의 그래프에 있음"
            : "꼭짓점이 새 함수의 그래프에 없음",
          slots: [a, lo, hi],
          answer: `$${v}$`,
          figure: plot({
            curves: [
              { c: f, name: "y=f(x)" },
              { c: [m, k], name: "y=g(x)" },
            ],
            x: [p, r],
            y: [y1, y2],
            dots: [
              { at: [p, y1], guide: "xy" },
              { at: [r, y2], guide: "xy" },
            ],
          }),
          steps: [
            `그림에서 두 교점은 $(${p}, ${y1})$, $(${r}, ${y2})$이므로 $g(x)=${lineT(m, k)}$이고, $f(x)=${factorT(a, p, r)}+(${lineT(m, k)})=${quadT(f)}$이다.`,
            `그래프에서 $${p}\\le x\\le ${r}$이면 $h(x)=${up ? "g(x)" : "f(x)"}$이고, 그 밖에서는 $h(x)=${up ? "f(x)" : "g(x)"}$이다.`,
            `각 부분의 양 끝에서의 값은 ${end(lo)}, $h(${p})=${y1}$, $h(${r})=${y2}$, ${end(hi)}이다.`,
            seen
              ? `이차함수의 꼭짓점의 $x$좌표 $${x0}$은 $h(x)=f(x)$인 부분에 속하고, 이때의 값은 $h(${x0})=${y0}$이다.`
              : `이차함수의 축은 $x=${x0}$이고, $h(x)=f(x)$인 부분의 안쪽에는 꼭짓점이 없다. 따라서 각 부분의 양 끝만 견주면 된다.`,
            `이 가운데 가장 큰 값은 $${M}$, 가장 작은 값은 $${m0}$이므로 합은 $${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [h(lo) + h(hi), "주어진 범위의 양 끝 값만 더했다."],
              [y1 + y2, "두 교점의 y좌표를 더했다."],
              [M + y0, "꼭짓점이 새 함수의 그래프에 있는지 확인하지 않았다."],
              [
                Math.min(at(f, lo), g(lo)) + Math.max(at(f, hi), g(hi)),
                "두 함숫값 가운데 작은 값을 섞어 썼다.",
              ],
              [M - m0, "두 값의 합이 아니라 차를 구했다."],
              [
                M + Math.min(y1, y2),
                "두 교점의 y좌표 가운데 작은 것을 최솟값으로 보았다.",
              ],
              [M, "최댓값만 구했다."],
              [m0, "최솟값만 구했다."],
            ],
            under,
          ),
        };
      },
      check([a, lo, hi], _form, _choices, gr) {
        const [s, t] = gr.marks;
        need(gr.marks.length === 2);
        const line = lineThrough(s, t);
        const f = plus(span(E(a), s[0], t[0]), line);
        const [u, v] = [int(lo), int(hi)];
        need(u < s[0] && t[0] < v);
        const big = (x: Sum) => {
          const [y, z] = [put(f, "x", x), put(line, "x", x)];
          return size(y) >= size(z) ? y : z;
        };
        const x0 = axis(f);
        const list = [u, s[0], t[0], v].map((x) => [n(x), big(n(x))] as const);
        if (
          size(x0) > u &&
          size(x0) < v &&
          size(put(f, "x", x0)) > size(put(line, "x", x0))
        )
          list.push([x0, big(x0)]);
        const order = [...list].sort((p, r) => size(p[1]) - size(r[1]));
        return withGraph(
          res(
            plus(order[0][1], order[order.length - 1][1]),
            [eq("f(x)", f), eq("g(x)", line)],
            list.map(([x, y]) => eq(`h(${int(x)})`, y)),
          ),
          {
            curves: [
              { f, name: "y=f(x)" },
              { f: line, name: "y=g(x)" },
            ],
            x: gr.x,
            y: gr.y,
            dots: [{ at: s }, { at: t }],
          },
        );
      },
    }),
    spec({
      key: "gap-of-extremes-fixed",
      format: "단답형",
      difficulty: "심화상",
      title: "최댓값과 최솟값의 차가 정해진 이차함수의 축",
      ability: "problem_solving",
      plan: "축이 범위의 한가운데보다 왼쪽인 경우와 오른쪽인 경우로 나누고 꼭짓점이 드는지도 살핀다.",
      why: "최댓값과 최솟값을 가지는 곳이 함께 바뀌므로 네 경우를 견주어야 한다.",
      concepts: [2],
      pre: [AXIS, SQUARES, MINIMUM],
      prompt: `$@\\le x\\le @$에서 이차함수 $f(x)=x^2-2ax$의 최댓값과 최솟값의 차가 $@$가 되도록 하는 모든 실수 $a$의 값의 곱을 구하시오.`,
      args: [
        [0, 4, 9],
        [-1, 3, 24],
        [1, 7, 16],
        [-2, 4, 48],
        [-4, 2, 25],
      ] as [lo: number, hi: number, d: number][],
      make(lo: number, hi: number, d: number) {
        const L = hi - lo;
        const mid = (lo + hi) / 2;
        const outside = d >= L * L;
        const s = outside ? d / (2 * L) : 0;
        const r = Math.sqrt(d);
        const [a1, a2] = outside ? [mid - s, mid + s] : [hi - r, lo + r];
        return {
          branch: outside ? "축이 범위 밖에 있음" : "축이 범위 안에 있음",
          slots: [lo, hi, d],
          answer: `$${a1 * a2}$`,
          steps: [
            `$f(x)=(x-a)^2-a^2$이므로 그래프의 축은 $x=a$이다. 범위의 한가운데는 $x=${mid}$이다.`,
            outside
              ? `축이 범위 안에 있으면 축에서 범위의 양 끝까지의 거리가 $${L}$ 이하이므로 두 값의 차는 $${L}^2=${L * L}$ 이하이다. 주어진 차가 $${d}$이므로 축은 범위 밖에 있거나 끝에 있다.`
              : `축이 범위 밖에 있으면 두 값의 차는 양 끝의 함숫값의 차이고, 이 값은 $${L}^2=${L * L}$보다 크다. 주어진 차가 $${d}$이므로 축은 범위 안에 있다.`,
            outside
              ? `$a$가 $${lo}$ 이하이면 차는 $f(${hi})-f(${lo})=${P.coef([-2 * L, hi * hi - lo * lo], "a").tex}$이므로 이 값이 $${d}$일 때 $a=${a1}$이다.`
              : `$a$가 $${mid}$ 이하이면 최댓값은 $f(${hi})$, 최솟값은 $f(a)$이므로 차는 $(${hi}-a)^2$이다. $(${hi}-a)^2=${d}$에서 $a=${a1}$ 또는 $a=${hi + r}$인데, $${hi + r}$은 $${mid}$보다 커서 이 경우에 맞지 않으므로 $a=${a1}$이다.`,
            outside
              ? `$a$가 $${hi}$ 이상이면 차는 $f(${lo})-f(${hi})=${P.coef([2 * L, lo * lo - hi * hi], "a").tex}$이므로 이 값이 $${d}$일 때 $a=${a2}$이다.`
              : `$a$가 $${mid}$보다 크면 최댓값은 $f(${lo})$, 최솟값은 $f(a)$이므로 차는 $${lo ? `(a${sgn(-lo)})` : "a"}^2$이다. $${lo ? `(a${sgn(-lo)})` : "a"}^2=${d}$에서 $a=${lo - r}$ 또는 $a=${a2}$인데, $${lo - r}$은 $${mid}$보다 작아서 이 경우에 맞지 않으므로 $a=${a2}$이다.`,
            `따라서 모든 $a$의 값의 곱은 $${wrap(a1)}\\times ${wrap(a2)}=${a1 * a2}$이다.`,
          ],
        };
      },
      check([lo, hi, d]) {
        const f = E("x^2-2ax");
        const [u, v] = [int(lo), int(hi)];
        const [fu, fv, fa] = [n(u), n(v), E("a")].map((x) => put(f, "x", x));
        const D = E(d);
        const linear = [minus(fv, fu), minus(fu, fv)].map((g) =>
          rat(solve([minus(g, D)], ["a"])[0]),
        );
        const square = [fu, fv].flatMap((g) => {
          const roots = quadRoots(minus(minus(g, fa), D), "a");
          return roots.filter(isReal);
        });
        const good = [...linear, ...square].filter((a) => {
          const e = extremes(put(f, "a", a), u, v);
          return same(minus(e.max.y, e.min.y), D);
        });
        const once = good.filter(
          (a, i) => good.findIndex((b) => same(a, b)) === i,
        );
        need(once.length === 2);
        return res(
          times(once[0], once[1]),
          once.map((a) => eq("a", a)),
          n((v - u) ** 2),
        );
      },
    }),
    spec({
      key: "complex-root-coefficients",
      format: "단답형",
      difficulty: "심화상",
      title: "허근의 두 실수 부분이 만드는 계수의 합의 최댓값과 최솟값",
      ability: "problem_solving",
      plan: "켤레복소수도 근임을 이용하여 두 계수를 한 문자로 나타내고, 계수의 범위를 그 문자의 범위로 옮긴다.",
      why: "두 계수를 어느 한 문자로 나타낼지와 주어진 계수의 범위를 그 문자의 범위로 옮기는 것을 스스로 정해야 한다.",
      concepts: [1],
      pre: [CONJ, VIETA, INEQUALITY, MINIMUM],
      prompt: `두 실수 $p$, $q$는 $p-q=@$를 만족하고, 두 실수 $a$, $b$에 대하여 이차방정식 $x^2+ax+b=0$의 한 근이 @ $p+qi$이다. $@\\le a\\le @$일 때, $a+b$의 최댓값과 최솟값의 합을 구하시오. (단, $i=\\sqrt{-1}$)`,
      args: [
        [5, 1, 4],
        [-3, -2, 2],
        [3, -2, 1],
        [7, 2, 6],
        [-5, -1, 2],
      ] as [d: number, lo: number, hi: number][],
      make(d: number, lo: number, hi: number) {
        const S: Tri = [2, -(2 * d + 2), d * d];
        const e = ends(S, lo, hi);
        const back = `(p${sgn(-d)})`;
        return {
          branch: branchOf(e),
          slots: [d, "허수", -2 * hi || 0, -2 * lo || 0],
          answer: `$${e.max + e.min}$`,
          steps: [
            `$p+qi$가 허수이므로 $q$는 $0$이 아니다. 계수가 모두 실수이므로 켤레복소수 $p-qi$도 근이다. 두 근의 합은 $2p$, 곱은 $p^2+q^2$이므로 $a=-2p$, $b=p^2+q^2$이다.`,
            `$a=-2p$에서 $p=-\\dfrac{a}{2}$이므로 $${-2 * hi || 0}\\le a\\le ${-2 * lo || 0}$이면 $${lo}\\le p\\le ${hi}$이다. 이 범위의 모든 $p$에서 $q=p${sgn(-d)}$는 $0$이 아니므로 조건에 맞는다.`,
            `$S(p)=a+b$라 하면 $S(p)=-2p+p^2+${back}^2=${squared(S, "p")}$이다.`,
            ...compare(S, lo, hi, "S", "p"),
            `따라서 최댓값과 최솟값의 합은 $${e.max}+${wrap(e.min)}=${e.max + e.min}$이다.`,
          ],
        };
      },
      check([d, kind, a0, a1]) {
        const w = int(d);
        // a+b를 해설과 달리 a의 식으로 나타내어 두 값을 구한다.
        const [low0, high0] = [int(a0), int(a1)];
        const re = times(E("a"), n(-1, 2));
        const im0 = minus(re, E(d));
        const A = total(E("a"), times(re, re), times(im0, im0));
        const [M, m] = pair(A, low0, high0, "a");
        const [u, v] = [-high0 / 2, -low0 / 2];
        need(Number.isInteger(u) && Number.isInteger(v));
        // q=0인 경우. 근이 허수라고 적혀 있지 않으면 p=d가 한 실근이고 다른 근은 아무 실수나 된다.
        // 그때 b=-d^2-ad이므로 a+b는 a의 일차식이고, 이 값까지 넣어도 답이 같아야 한다.
        if (kind !== "허수") {
          const line = minus(E("a"), times(E(d), plus(E(d), E("a"))));
          for (const a of [low0, high0]) {
            const s = size(put(line, "a", a));
            need(
              size(m) <= s && s <= size(M),
              "근이 실수인 경우에 최댓값이나 최솟값이 달라집니다.",
            );
          }
        }
        // 근이 허수이면 p=d가 빠진다. 범위에 들어 있으면 두 값을 실제로 가지는지 다시 따져야 한다.
        need(w < u || w > v, "q가 0이 되는 p가 범위에 있습니다.");
        const im = minus(E("p"), E(d));
        const S = total(E("-2p"), E("p^2"), times(im, im));
        return res(
          rat(M.add(m)),
          eq("S(p)", S),
          eq("q", im),
          readings(S, u, v, "S", "p"),
        );
      },
    }),
    spec({
      key: "moving-range-fixed-maximum",
      format: "서술형",
      difficulty: "심화상",
      title: "폭이 일정한 범위가 움직일 때 최댓값이 정해진 경우",
      ability: "reasoning",
      plan: "움직이는 범위와 축의 위치 관계로 최댓값을 가지는 끝을 정하고 경우마다 방정식을 푼다.",
      why: "범위가 움직이므로 최댓값을 가지는 끝이 바뀌고 구한 값이 경우에 맞는지 확인해야 한다.",
      concepts: [2],
      pre: [AXIS, SQUARES, EXTREME],
      prompt: `$a\\le x\\le a+@$에서 이차함수 $f(x)=@$의 최댓값이 $@$가 되도록 하는 실수 $a$의 값을 모두 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, 2, -3, 2, 3],
        [-1, 1, 5, 3, 2],
        [2, -1, 1, 4, 3],
        [-2, -2, 7, 2, 1],
        [1, 4, -6, 5, 4],
      ] as [c: number, h: number, k: number, w: number, s: number][],
      make(c: number, h: number, k: number, w: number, s: number) {
        const f = peak(c, h, k);
        const M = k + c * s * s;
        const up = c > 0;
        const [x1, x2] = [h - s, h + s];
        const found = up ? [x1, x2 - w] : [x1 - w, x2];
        const same2 = `$f(x)=${M}$을 풀면 $x=${x1}$ 또는 $x=${x2}$이다`;
        return {
          branch: up
            ? "양 끝 가운데 먼 쪽에서 최대"
            : "축에 가까운 끝에서 최대",
          slots: [w, quadT(f), M],
          answer: listOf(found),
          steps: [
            `완전제곱식으로 고치면 $f(x)=${squared(f)}$이므로 축은 $x=${h}$이고 그래프는 ${opens(c)}하다.`,
            up
              ? `아래로 볼록하므로 최댓값은 양 끝 가운데 축에서 더 먼 쪽에서 가진다. 또 ${same2}.`
              : `축이 범위에 속하면 최댓값이 $${k}$가 되어 $${M}$이 아니다. 따라서 범위는 축의 왼쪽이나 오른쪽에 있다. 또 ${same2}.`,
            up
              ? [
                  `왼쪽 끝이 축에서 더 멀거나 두 끝까지의 거리가 같으면 $f(a)=${M}$이고 $a$는 $${h}$보다 작으므로, $f(${x1})=${M}$에서 $a=${x1}$이다. 이때 오른쪽 끝 $${x1 + w}$는 축에서 $${Math.abs(x1 + w - h)}$만큼 떨어져 있어 왼쪽 끝의 거리 $${s}$보다 멀지 않다.`,
                  `$a=${x1}$을 구했으나 오른쪽 끝이 축에서 더 멀지 않은지 확인하지 않았다.`,
                  `$f(a)$와 $f(a+${w})$의 크기를 견주는 부등식으로 경우를 나누어도 된다.`,
                  `왼쪽 끝에서 구한 두 근을 모두 답으로 썼다.`,
                ]
              : [
                  `범위가 축의 오른쪽에 있으면 함숫값이 계속 작아지므로 $f(a)=${M}$이고 $a$는 $${h}$보다 크다. $f(${x2})=${M}$에서 $a=${x2}$이다.`,
                  `$f(a)=${M}$의 두 근을 구했으나 $${h}$보다 큰 것을 골라야 한다는 것을 밝히지 않았다.`,
                  `그래프와 직선 $y=${M}$의 교점으로 왼쪽 끝을 찾아도 된다.`,
                  `범위가 축의 오른쪽에 있는데도 오른쪽 끝에서 최댓값을 가진다고 생각했다.`,
                ],
            up
              ? [
                  `오른쪽 끝이 축에서 더 멀면 $f(a+${w})=${M}$이고 $a+${w}$는 $${h}$보다 크므로, $f(${x2})=${M}$에서 $a+${w}=${x2}$, 곧 $a=${x2 - w}$이다. 이때 왼쪽 끝은 축에서 $${Math.abs(x2 - w - h)}$만큼 떨어져 있어 오른쪽 끝보다 가깝다.`,
                  `$a=${x2 - w}$를 구했으나 왼쪽 끝이 축에서 더 가까운지 확인하지 않았다.`,
                  `그래프의 대칭을 이용하여 첫째 경우에서 바로 구해도 된다.`,
                  `오른쪽 끝의 $x$좌표를 $a$의 값으로 답했다.`,
                ]
              : [
                  `범위가 축의 왼쪽에 있으면 함숫값이 계속 커지므로 $f(a+${w})=${M}$이고 $a+${w}$는 $${h}$보다 작다. $f(${x1})=${M}$에서 $a+${w}=${x1}$, 곧 $a=${x1 - w}$이다.`,
                  `$a+${w}=${x1}$까지 구했으나 $a$의 값을 잘못 구했다.`,
                  `그래프의 대칭을 이용하여 첫째 경우에서 바로 구해도 된다.`,
                  `범위가 축의 왼쪽에 있는 경우를 빠뜨렸다.`,
                ],
            `따라서 구하는 $a$의 값은 ${listOf(found)}이다.`,
          ],
        };
      },
      check([w, f, M]) {
        const F = E(f);
        const [z, r] = quadRoots(minus(F, E(M))).sort(
          (s, t) => size(s) - size(t),
        );
        need(isReal(z) && !same(z, r));
        const W = E(w);
        const good = [z, r, minus(z, W), minus(r, W)].filter((a) =>
          same(extremes(F, a, plus(a, W)).max.y, E(M)),
        );
        need(good.length === 2);
        const up = size(coef(F, "x", 2)) > 0;
        const [first, second] = up ? [z, r] : [r, z];
        return res(
          listOf(good.map((a) => int(a))),
          [eq(`f(${int(first)})`, E(M)), eq("a", first)],
          [eq(`f(${int(second)})`, E(M)), eq("a", minus(second, W))],
        );
      },
    }),
    spec({
      key: "symmetric-function-both-signs",
      format: "서술형",
      difficulty: "심화상",
      title: "대칭 조건과 두 값으로 정하는 이차함수의 두 식",
      ability: "understanding",
      plan: "대칭 조건에서 축을 찾고 이차항의 계수의 부호에 따라 최댓값과 최솟값의 자리를 바꾸어 푼다.",
      why: "식으로 주어진 대칭을 축으로 옮기고 부호가 다른 두 경우를 모두 구해야 한다.",
      concepts: [1, 2],
      pre: [AXIS, SYSTEM, IDENTITY],
      prompt: `이차함수 $f(x)$가 모든 실수 $x$에 대하여 $f(@-x)=f(x)$를 만족하고, $@\\le x\\le @$에서 최댓값 $@$, 최솟값 $@$를 가진다. 이를 만족하는 $f(x)$를 모두 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, -1, 2, 1, 5],
        [2, -1, 3, 1, -4],
        [-1, 0, 2, 1, 1],
        [-2, -4, 1, 1, -3],
        [3, 1, 2, 2, 4],
      ] as [h: number, lo: number, hi: number, a: number, m: number][],
      make(h: number, lo: number, hi: number, a: number, m: number) {
        const d = [lo, hi].map((x) => (x - h) ** 2);
        const inside = lo < h && h < hi;
        const [least, most] = [inside ? 0 : Math.min(...d), Math.max(...d)];
        const M = m + a * (most - least);
        const plusF = peak(a, h, m - a * least);
        const minusF = peak(-a, h, M + a * least);
        const at0 = (u: number) => two(u, "a", "k");
        return {
          branch: inside ? "축이 범위 안에 있음" : "축이 범위 밖에 있음",
          slots: [2 * h, lo, hi, M, m],
          answer: `$f(x)=${quadT(plusF)}$, $f(x)=${quadT(minusF)}$`,
          steps: [
            [
              `$f(${2 * h}-x)=f(x)$에서 $x$와 $${2 * h}-x$의 한가운데는 항상 $${h}$이므로 그래프는 직선 $x=${h}$에 대하여 대칭이다. 따라서 $f(x)=a(x${sgn(-h)})^2+k$로 놓을 수 있고, 양 끝에서의 함숫값은 $f(${lo})=${at0(d[0])}$, $f(${hi})=${at0(d[1])}$이다.`,
              `대칭축은 찾았으나 양 끝의 함숫값을 $a$와 $k$로 나타내지 않았다.`,
              `$f(x)=ax^2+bx+c$를 대입하여 항등식으로 $b$를 구해도 된다.`,
              `$x=${2 * h}$를 축으로 잘못 보았다.`,
            ],
            inside
              ? `축 $x=${h}$가 범위 안에 있으므로 꼭짓점의 함숫값 $f(${h})=k$도 함께 견준다. 세 값 가운데 $a$의 계수가 가장 큰 $${at0(most)}$와 가장 작은 $${at0(least)}$가 최댓값과 최솟값이다.`
              : `축 $x=${h}$가 범위 밖에 있으므로 양 끝에서의 두 함숫값이 최댓값과 최솟값이다.`,
            [
              `$a$가 양수이면 최댓값은 $${at0(most)}=${M}$, 최솟값은 $${at0(least)}=${m}$이다. 두 식을 연립하면 $a=${a}$, $k=${m - a * least}$이다.`,
              `$a$가 양수일 때의 두 식은 바르게 세웠으나 $a$와 $k$ 가운데 하나를 잘못 구했다.`,
              `축에서 더 먼 끝에서 최댓값을 가짐을 이용해도 된다.`,
              `최댓값과 최솟값을 가지는 곳을 바꾸어 썼다.`,
            ],
            [
              `$a$가 음수이면 최댓값은 $${at0(least)}=${M}$, 최솟값은 $${at0(most)}=${m}$이다. 두 식을 연립하면 $a=${-a}$, $k=${M + a * least}$이다.`,
              `$a$가 음수일 때의 두 식은 바르게 세웠으나 $a$와 $k$ 가운데 하나를 잘못 구했다.`,
              `첫째 경우의 그래프를 뒤집어 옮긴 것으로 구해도 된다.`,
              `이차항의 계수가 음수인 경우를 빠뜨렸다.`,
            ],
            `두 경우의 식을 전개하면 $f(x)=${quadT(plusF)}$, $f(x)=${quadT(minusF)}$이다.`,
          ],
        };
      },
      check([s, lo, hi, M, m]) {
        const h = rat(val(E(s)).div(q(2)));
        const unit = power(minus(X, h), 2);
        const [u, v] = [int(lo), int(hi)];
        const { max, min } = extremes(unit, u, v);
        const f = plus(times(E("a"), unit), E("k"));
        const fit = (hiAt: Sum, loAt: Sum) =>
          solve(
            [minus(put(f, "x", hiAt), E(M)), minus(put(f, "x", loAt), E(m))],
            ["a", "k"],
          );
        const [p1, p2] = [fit(max.x, min.x), fit(min.x, max.x)];
        need(size(p1[0]) > 0 && size(p2[0]) < 0);
        const text = ([a, k]: typeof p1) => {
          const g = put(put(f, "a", rat(a)), "k", rat(k));
          const [c0, c1, c2] = [0, 1, 2].map((e) => int(coef(g, "x", e)));
          return `$f(x)=(${c2})x^2+(${c1})x+(${c0})$`;
        };
        return res(
          `${text(p1)}, ${text(p2)}`,
          [eq("x", h), ...[u, v].map((x) => eq(`f(${x})`, put(f, "x", x)))],
          [eq("a", p1[0]), eq("k", p1[1])],
          [eq("a", p2[0]), eq("k", p2[1])],
        );
      },
    }),
  ],
};
