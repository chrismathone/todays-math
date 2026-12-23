/**
 * HC10213 이차함수의 최대·최소(2). 실생활과 도형의 활용, 조건이 있는 두 변수의 식을 다룬다.
 *
 * 도형의 그림에는 좌표축을 두지 않는다. 좌표평면에서 도형의 넓이를 구하는 문항은 D-100 ⑶에 따라 넣지 않는다.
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
  product,
  put,
  q,
  range,
  rat,
  res,
  same,
  scale,
  times,
  total,
  type Sum,
} from "../../check";
import { withGraph } from "../../graph";
import { P, sgn, wrap } from "../../mp";
import { plot, type Pt } from "../../plot";
import { sample, shape } from "../../shape";
import { spec, type HighLessonSpecs } from "../../spec";
import { quadRoots } from "../equations/check";
import { ratio } from "../equations/kit";
import { tail } from "../kit";
import { cf } from "../linear";
import {
  X,
  axis,
  extremes,
  inner,
  low,
  onEdge,
  readings,
  shown,
  size,
  wholeRoot,
} from "./check";
import {
  at,
  boxed,
  branchOf,
  change,
  compare,
  ends,
  got,
  lead,
  lineT,
  opens,
  peak,
  product2,
  quadT,
  split,
  squared,
  top,
  within,
  type Tri,
} from "./kit";

const MINIMUM = "m3-04-03-c5";
const USE = "m3-04-03-c6";
const MEANING = "m3-03-03-c2";
const HEIGHT = "m3-03-03-c4";
const AREA = "m3-03-03-c5";
const PROFIT = "m2-02-04-c5";
const INEQUALITY = "m2-02-02-c3";
const SIMILAR = "m2-06-02-c4";
const LINE = "m2-04-05-c3";
const SYSTEM = "m2-03-02-c3";
const FORMULA = "m3-02-01-c9";
const SQUARES = "m3-02-02-c5";
const CUBES = "h1-01-04-c2";
const REMAINDER = "h1-01-09-c1";
const CONJ = "h1-02-03-c1";
const DISCRIMINANT = "h1-02-08-c1";
const VIETA = "h1-02-09-c1";
const RANGE = "h1-02-12-c1";
const MOVING = "h1-02-12-c2";

const T = E("t");
const Y = E("y");
const both = (max: number, min: number) =>
  `최댓값은 $${max}$, 최솟값은 $${min}$`;
/** 가로 w, 세로 h인 직사각형의 꼭짓점. 왼쪽 아래부터 시계 반대 방향 */
const box = (w: number, h: number, x = 0, y = 0): Pt[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
/** 왼쪽 아래 꼭짓점에서 잰 가로와 세로의 길이 */
const sidesOf = (w: number, h: number): [Pt, Pt][] => [
  [
    [0, 0],
    [w, 0],
  ],
  [
    [0, 0],
    [0, h],
  ],
];
/** 검산 쪽에서 치수선이 있어야 하는 두 변 */
const rulers = (w: number, h: number) =>
  [
    [
      [0, 0],
      [w, 0],
    ],
    [
      [0, 0],
      [0, h],
    ],
  ] as const;
/** 검산 쪽의 직사각형. 저작 쪽의 `box`와 따로 둔다. */
const corners = (
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): readonly (readonly [number, number])[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
/** `S(x)=(12-x)(3+2x)=…=…` */
const chainS = (left: string, f: Tri, name = "S", letter = "x") =>
  `${name}(${letter})=${left}=${squared(f, letter)}`;
const kx = (k: number, letter = "x") => `${cf(k)}${letter}`;

/* ── 합이 일정한 두 실수에 대한 명제 ───────────────────────────────────────── */

/** 명제, 참인지, 까닭, 잘못 판단하는 생각. 한 명제는 한 문항에만 쓴다. */
const claims: readonly (readonly [string, boolean, string, string])[] = [
  [
    "$xy$의 최댓값은 $a^2$이다.",
    true,
    "$xy=x(2a-x)=-(x-a)^2+a^2$이므로 $x=y=a$일 때 최댓값 $a^2$을 가진다.",
    "두 수가 같을 때 곱이 가장 크다는 것을 확인하지 않았다.",
  ],
  [
    "$x^2+y^2$의 최솟값은 $2a^2$이다.",
    true,
    "$x^2+(2a-x)^2=2(x-a)^2+2a^2$이므로 $x=y=a$일 때 최솟값 $2a^2$을 가진다.",
    "한 문자를 없앤 뒤 완전제곱식으로 고치지 않았다.",
  ],
  [
    "$x^2+y^2$의 최댓값은 $4a^2$이다.",
    false,
    "$x=3a$, $y=-a$이면 $x^2+y^2=10a^2$이므로 $4a^2$보다 크다. 실수 전체에서는 최댓값이 없다.",
    "두 수가 음수일 수도 있음을 놓쳤다.",
  ],
  [
    "$x$, $y$가 모두 $0$ 이상이면 $x^2+y^2$의 최댓값은 $4a^2$이다.",
    true,
    "$x^2+y^2=x^2+(2a-x)^2=2(x-a)^2+2a^2$이고, $x$, $y$가 모두 $0$ 이상이므로 $0\\le x\\le 2a$이다. 이 값은 양 끝 $x=0$, $x=2a$일 때 가장 크고, 그때의 값은 $4a^2$이다.",
    "범위의 양 끝에서의 값을 구하지 않았다.",
  ],
  [
    "$x^2+2y^2$은 $x=y$일 때 최솟값을 가진다.",
    false,
    "$x=y=a$이면 $x^2+2y^2=3a^2$이다. 그런데 $x=\\dfrac{4a}{3}$, $y=\\dfrac{2a}{3}$이면 $x^2+2y^2=\\dfrac{8a^2}{3}$이므로 더 작다.",
    "계수가 다른 식에서도 두 수가 같을 때 최소라고 생각했다.",
  ],
  [
    "$x^3+y^3$의 최솟값은 $2a^3$이다.",
    true,
    "$x^3+y^3=(x+y)^3-3xy(x+y)=8a^3-6a\\times xy$이다. $a$가 양수이므로 $xy$가 최댓값 $a^2$일 때 최솟값 $2a^3$을 가진다.",
    "곱셈 공식을 변형하여 두 수의 곱에 대한 식으로 바꾸지 않았다.",
  ],
  [
    "$x$, $y$가 모두 $0$ 이상이면 $xy$의 최솟값은 없다.",
    false,
    "$x$, $y$가 모두 $0$ 이상이면 $xy$도 $0$ 이상이고, $x=0$, $y=2a$일 때 $xy=0$이므로 최솟값은 $0$이다.",
    "범위가 정해졌을 때의 끝값을 살피지 않았다.",
  ],
  [
    "$x$가 $a$보다 클 때 $x$의 값이 커지면 $xy$의 값은 작아진다.",
    true,
    "$xy=-(x-a)^2+a^2$이고 $x$가 $a$보다 크면 $(x-a)^2$의 값이 커지므로 $xy$의 값은 작아진다.",
    "그래프의 축을 기준으로 값이 커지고 작아지는 것을 살피지 않았다.",
  ],
  [
    "$(x+1)(y+1)$의 최댓값은 $a^2+1$이다.",
    false,
    "$(x+1)(y+1)=xy+x+y+1=xy+2a+1$이므로 최댓값은 $a^2+2a+1$이다.",
    "전개식에서 두 수의 합을 빠뜨렸다.",
  ],
  [
    "$0\\le x\\le a$이면 $xy$의 최솟값은 $0$이다.",
    true,
    "$xy=-(x-a)^2+a^2$이고 $0\\le x\\le a$에서는 $x$의 값이 커질수록 $xy$의 값도 커진다. 따라서 $x=0$, $y=2a$일 때 최솟값 $0$을 가진다.",
    "제한된 범위의 왼쪽 끝에서의 값을 구하지 않았다.",
  ],
  [
    "$x^2-y^2$의 최댓값은 $4a^2$이다.",
    false,
    "$x^2-y^2=(x+y)(x-y)=2a(2x-2a)=4a(x-a)$이므로 $x$에 대한 일차식이고 최댓값이 없다. 실제로 $x=3a$, $y=-a$이면 $x^2-y^2=8a^2$이다.",
    "$x$가 $2a$보다 클 수도 있음을 놓쳤다.",
  ],
  [
    "$(x-y)^2$의 값이 커지면 $xy$의 값은 작아진다.",
    true,
    "$(x-y)^2=(x+y)^2-4xy$이므로 $xy=a^2-\\dfrac{(x-y)^2}{4}$이다. 따라서 $(x-y)^2$의 값이 커지면 $xy$의 값은 작아진다.",
    "두 수의 차와 곱 사이의 관계를 식으로 나타내지 않았다.",
  ],
  [
    "$x^2+xy+y^2$의 최솟값은 $3a^2$이다.",
    true,
    "$x^2+xy+y^2=(x+y)^2-xy=4a^2-xy$이다. $xy=-(x-a)^2+a^2$의 최댓값이 $a^2$이므로 $x=y=a$일 때 최솟값 $3a^2$을 가진다.",
    "두 수의 곱이 가장 클 때 이 식의 값이 가장 작음을 놓쳤다.",
  ],
  [
    "$x$, $y$가 모두 양수이면 $x^2+y^2$의 최댓값은 $4a^2$이다.",
    false,
    "$x$, $y$가 모두 양수이면 $x^2+y^2=(x+y)^2-2xy=4a^2-2xy$는 항상 $4a^2$보다 작다. $x$가 $0$에 가까워질수록 $4a^2$에 가까워지지만 $4a^2$이 되지는 않으므로 최댓값은 없다.",
    "범위에 속하지 않는 끝에서의 값을 최댓값으로 답했다.",
  ],
  [
    "$2x^2+y^2$의 최솟값은 $\\dfrac{8a^2}{3}$이다.",
    true,
    "$2x^2+(2a-x)^2=3x^2-4ax+4a^2=3\\left(x-\\dfrac{2a}{3}\\right)^2+\\dfrac{8a^2}{3}$이므로 $x=\\dfrac{2a}{3}$일 때 최솟값 $\\dfrac{8a^2}{3}$을 가진다.",
    "두 수가 같을 때의 값과 견주어 잘못 판단했다.",
  ],
];
/** 문항마다의 명제 셋과 정답의 자리 */
const boxes: readonly (readonly [keys: readonly number[], place: number])[] = [
  [[2, 0, 10], 2],
  [[7, 4, 1], 3],
  [[8, 12, 3], 4],
  [[6, 13, 5], 1],
  [[11, 14, 9], 5],
];
/** 합이 2a인 두 수를 a의 24분의 1씩 옮기며 식의 값을 모두 구한다. a는 24의 배수로 넣는다. */
const walk = <V = number>(
  a: number,
  f: (x: number, y: number) => V,
  lo = -120,
  hi = 168,
) =>
  range(lo, hi).map((i) => {
    const x = (a / 24) * i;
    return f(x, 2 * a - x);
  });
const positive = [0, 48] as const;
const holds: readonly ((a: number) => boolean)[] = [
  (a) => Math.max(...walk(a, (x, y) => x * y)) === a * a,
  (a) => Math.min(...walk(a, (x, y) => x * x + y * y)) === 2 * a * a,
  (a) => Math.max(...walk(a, (x, y) => x * x + y * y)) === 4 * a * a,
  (a) =>
    Math.max(...walk(a, (x, y) => x * x + y * y, ...positive)) === 4 * a * a,
  (a) => Math.min(...walk(a, (x, y) => x * x + 2 * y * y)) === 3 * a * a,
  (a) => Math.min(...walk(a, (x, y) => x ** 3 + y ** 3)) === 2 * a ** 3,
  (a) => !walk(a, (x, y) => x * y, ...positive).some((v) => v === 0),
  (a) =>
    walk(a, (x, y) => x * y, 25).every((v, i, all) => !i || v < all[i - 1]),
  (a) => Math.max(...walk(a, (x, y) => (x + 1) * (y + 1))) === a * a + 1,
  (a) => Math.min(...walk(a, (x, y) => x * y, 0, 24)) === 0,
  (a) => Math.max(...walk(a, (x, y) => x * x - y * y)) === 4 * a * a,
  (a) => {
    const list = walk(a, (x, y) => [(x - y) ** 2, x * y] as const);
    return list.every(([d, p]) => list.every(([e, r]) => d >= e || p > r));
  },
  (a) => Math.min(...walk(a, (x, y) => x * x + x * y + y * y)) === 3 * a * a,
  (a) => Math.max(...walk(a, (x, y) => x * x + y * y, 1, 47)) === 4 * a * a,
  (a) => 3 * Math.min(...walk(a, (x, y) => 2 * x * x + y * y)) === 8 * a * a,
];

export const q13: HighLessonSpecs = {
  lesson: "HC10213",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "linear-condition-two-variables",
      format: "객관식",
      difficulty: "기본",
      title: "일차식의 조건이 있는 두 변수의 이차식",
      ability: "calculation",
      plan: "조건식으로 한 문자를 없애고 남은 문자의 이차함수로 바꾸어 꼭짓점을 구한다.",
      why: "한 문자를 없애면 익숙한 이차함수의 최대와 최소 문제가 된다.",
      concepts: [2],
      pre: [MINIMUM, SYSTEM],
      prompt: [
        `두 실수 $x$, $y$가 $x@y=@$를 만족할 때, $@$의 최솟값은?`,
        `두 실수 $x$, $y$가 $x@y=@$를 만족할 때, $@$의 최댓값은?`,
      ],
      args: [
        [1, 5, 1, 1, 2, 2],
        [2, 5, 1, 1, 0, 2],
        [-1, 4, 1, 2, -2, 3],
        [1, 4, -1, -1, 4, 4],
        [-1, 3, -1, -2, 0, 0],
      ] as [
        m: number,
        s: number,
        A: number,
        B: number,
        C: number,
        under: number,
      ][],
      make(
        m: number,
        s: number,
        A: number,
        B: number,
        C: number,
        under: number,
      ) {
        const g: Tri = [
          A * m * m + B,
          -2 * A * s * m - C * m || 0,
          A * s * s + C * s,
        ];
        const [h, k] = top(g);
        const up = g[0] > 0;
        const text = `${cf(A)}x^2${lead(B)}y^2${C ? `${sgn(C)}x` : ""}`;
        const sub = change(s, -m, "y");
        return {
          branch: up ? "최솟값을 구함" : "최댓값을 구함",
          form: up ? 0 : 1,
          slots: [sgn(m), s, text],
          answer: `$${k}$`,
          steps: [
            `$x${lead(m)}y=${s}$에서 $x=${sub}$이다. $y$는 모든 실수의 값을 가질 수 있다.`,
            `이것을 주어진 식에 대입하여 정리한 식을 $g(y)$라 하면 $g(y)=${squared(g, "y")}$이다.`,
            `그래프가 ${opens(g[0])}하므로 $y=${h}$에서 ${up ? "최솟값" : "최댓값"} $g(${h})=${k}$를 가진다.`,
            `이때 $x=${s - m * h}$이고, 두 수를 원래의 식에 넣은 값도 $${k}$이다.`,
          ],
          wrong: split(
            k,
            [
              [g[2], "한 문자의 값을 0으로 놓은 값을 답했다."],
              [
                2 * g[2] - k,
                "완전제곱식을 만들 때 더한 수를 빼지 않고 한 번 더 더했다.",
              ],
              [h, "식의 값이 아니라 문자의 값을 답했다."],
              [
                k - C * (s - m * h),
                "일차항을 빠뜨리고 두 제곱의 값만 더하거나 뺐다.",
              ],
              [s, "조건식의 값을 답했다."],
              [s - m * h, "식의 값이 아니라 다른 문자의 값을 답했다."],
              [-k, "완전제곱식으로 고칠 때 부호를 잘못 썼다."],
            ],
            under,
          ),
        };
      },
      check([m, s, f], form) {
        const x = minus(E(s), times(E(m), Y));
        const g = put(E(f), "x", x);
        need(size(coef(g, "y", 2)) > 0 === !form, "최대와 최소가 다릅니다.");
        const y = axis(g, "y");
        return res(low(g, "y"), [
          eq("g(y)", g),
          eq("y", y),
          eq("x", put(x, "y", y)),
        ]);
      },
    }),
    spec({
      key: "rectangle-with-changing-sides",
      format: "객관식",
      difficulty: "기본",
      title: "두 변의 길이를 함께 바꾼 직사각형의 넓이",
      ability: "understanding",
      plan: "그림에서 읽은 두 변의 길이로 새 직사각형의 넓이를 한 문자의 이차함수로 나타낸다.",
      why: "새 가로와 세로를 식으로 쓰고 한 번 완전제곱식으로 고치면 된다.",
      concepts: [1],
      pre: [AREA, USE],
      figure: { only: "처음 직사각형의 가로와 세로의 길이" },
      prompt: `그림과 같이 주어진 직사각형의 가로의 길이를 $@x$만큼 줄이고 세로의 길이를 $@x$만큼 늘여 새 직사각형을 만들 때, 새 직사각형의 넓이의 최댓값은? (단, $x$와 새 직사각형의 두 변의 길이는 모두 양수이다.)`,
      args: [
        [12, 2, 1, 1, 3],
        [9, 6, 1, 2, 2],
        [7, 3, 1, 3, 4],
        [14, 3, 2, 1, 3],
        [10, 3, 2, 3, 2],
      ] as [a: number, b: number, j: number, k: number, under: number][],
      make(a: number, b: number, j: number, k: number, under: number) {
        const f = product2(a, -j, b, k);
        const [h, v] = top(f);
        const [w, l] = [a - j * h, b + k * h];
        return {
          branch: j === k ? "두 변이 같은 만큼 바뀜" : "두 변이 다른 만큼 바뀜",
          slots: [j, k],
          answer: `$${v}$`,
          figure: shape({ polygons: [box(a, b)], lengths: sidesOf(a, b) }),
          steps: [
            `그림에서 처음 직사각형의 가로의 길이는 $${a}$, 세로의 길이는 $${b}$이므로 새 직사각형의 두 변의 길이는 $${change(a, -j)}$, $${change(b, k)}$이다. 두 길이가 모두 양수이므로 $0<x<${ratio(a, j)}$이다.`,
            `새 직사각형의 넓이를 $S(x)$라 하면 $${chainS(`(${change(a, -j)})(${change(b, k)})`, f)}$이다.`,
            within(f, `0<x<${ratio(a, j)}`),
            `이때 두 변의 길이는 $${w}$, $${l}$이고 $${w}\\times ${l}=${v}$이므로 넓이가 맞다.`,
          ],
          wrong: split(
            v,
            [
              [a * b, "처음 직사각형의 넓이를 답했다."],
              [w + l, "넓이가 아니라 두 변의 길이의 합을 구했다."],
              [
                (a - h) * (b + h),
                "두 변이 바뀌는 길이의 비를 생각하지 않았다.",
              ],
              [w * b, "세로의 길이가 늘어난 것을 빠뜨렸다."],
              [a * l, "가로의 길이가 줄어든 것을 빠뜨렸다."],
              [v - a * b, "넓이가 늘어난 만큼만 답했다."],
              [
                (a + j * h) * (b + k * h),
                "가로의 길이도 늘어난 것으로 계산했다.",
              ],
              [
                a * b + 4 * (v - a * b),
                "완전제곱식으로 고칠 때 일차항의 계수를 반으로 나누지 않고 제곱했다.",
              ],
            ],
            under,
            1,
          ),
        };
      },
      check([j, k], _form, _choices, g) {
        const [a, b] = g.sides;
        need(g.sides.length === 2);
        const w = minus(n(a), times(E(j), X));
        const l = plus(n(b), times(E(k), X));
        const f = times(w, l);
        const best = inner(f, 0, q(a, int(j)));
        return withGraph(
          res(best.y, [
            eq("S(x)", f),
            eq("x", best.x),
            put(w, "x", best.x),
            put(l, "x", best.x),
          ]),
          { polygons: [corners(0, 0, a, b)], lengths: rulers(a, b) },
        );
      },
    }),
    spec({
      key: "height-between-two-times",
      format: "단답형",
      difficulty: "기본",
      title: "정해진 시간 동안 공이 가장 높을 때와 낮을 때의 높이의 차",
      ability: "calculation",
      plan: "높이를 시간의 이차함수로 보고 주어진 시간의 양 끝과 꼭짓점에서의 높이를 견준다.",
      why: "식이 주어져 있으므로 시간의 범위에서 두 높이를 구하면 된다.",
      concepts: [1, 3],
      pre: [HEIGHT, RANGE],
      prompt: `위로 던져 올린 공의 $t$초 후의 지면으로부터의 높이는 $(@)\\,\\mathrm{m}$이다. 던진 지 $@$초 후부터 $@$초 후까지 이 공이 가장 높이 있을 때와 가장 낮게 있을 때의 높이의 차는 몇 $\\mathrm{m}$인지 구하시오.`,
      args: [
        [3, 55, 1, 4],
        [3, 50, 1, 2],
        [4, 85, 1, 5],
        [2, 85, 3, 5],
        [5, 140, 3, 7],
      ] as [h: number, k: number, lo: number, hi: number][],
      make(h: number, k: number, lo: number, hi: number) {
        const f = peak(-5, h, k);
        const e = ends(f, lo, hi);
        return {
          branch: e.inside
            ? "가장 높은 때가 주어진 시간에 속함"
            : "가장 높은 때가 주어진 시간에 속하지 않음",
          slots: [quadT(f, "t"), lo, hi],
          answer: `$${e.max - e.min}$`,
          steps: [
            `$t$초 후의 높이를 $f(t)$라 하면 $f(t)=${squared(f, "t")}$이다.`,
            `시간의 범위는 $${lo}\\le t\\le ${hi}$이다.`,
            ...compare(f, lo, hi, "f", "t"),
            `따라서 두 높이의 차는 $${e.max}-${e.min}=${e.max - e.min}$이다.`,
          ],
        };
      },
      check([f, lo, hi]) {
        const [a, b] = [int(lo), int(hi)];
        const { max, min } = extremes(E(f), a, b, "t");
        need(size(min.y) >= 0, "공이 지면 아래에 있습니다.");
        return res(minus(max.y, min.y), readings(E(f), a, b, "f", "t"));
      },
    }),
    spec({
      key: "price-for-largest-sales",
      format: "단답형",
      difficulty: "기본",
      title: "하루 판매 금액이 최대가 되는 가격",
      ability: "problem_solving",
      plan: "가격을 올린 횟수를 문자로 놓고 판매 금액을 가격과 판매량의 곱으로 나타낸다.",
      why: "가격과 판매량이 바뀌는 모습을 일차식 두 개로 옮기는 단계가 필요하다.",
      concepts: [1],
      pre: [MEANING, USE],
      prompt: [
        `한 개의 가격이 $@$원일 때 하루에 $@$개씩 팔리는 상품이 있다. 가격을 $@$원 올릴 때마다 하루 판매량이 $@$개씩 줄어든다고 할 때, 하루 판매 금액이 최대가 되도록 하는 한 개의 가격은 몇 원인지 구하시오.`,
        `한 개의 가격이 $@$원일 때 하루에 $@$개씩 팔리는 상품이 있다. 가격을 $@$원 내릴 때마다 하루 판매량이 $@$개씩 늘어난다고 할 때, 하루 판매 금액이 최대가 되도록 하는 한 개의 가격은 몇 원인지 구하시오.`,
      ],
      args: [
        [1200, 200, 100, 10, 1],
        [2400, 120, 100, 10, -1],
        [900, 140, 50, 5, 1],
        [1500, 88, 50, 4, -1],
        [600, 260, 50, 10, 1],
      ] as [p: number, c: number, d: number, e: number, way: 1 | -1][],
      make(p: number, c: number, d: number, e: number, way: 1 | -1) {
        const [price, count] = [change(p, way * d), change(c, -way * e)];
        const f = product2(p, way * d, c, -way * e);
        const [h, v] = top(f);
        const limit = `0\\le x\\le ${way > 0 ? ratio(c, e) : ratio(p, d)}`;
        return {
          branch: way > 0 ? "가격을 올릴 때" : "가격을 내릴 때",
          form: way > 0 ? 0 : 1,
          slots: [p, c, d, e],
          answer: `$${p + way * d * h}$`,
          steps: [
            `가격을 $${d}$원씩 $x$번 ${way > 0 ? "올리면" : "내리면"} 한 개의 가격은 $(${price})$원, 하루 판매량은 $(${count})$개이다. ${way > 0 ? "하루 판매량" : "가격"}은 음수가 될 수 없으므로 $${limit}$이다.`,
            `하루 판매 금액을 $S(x)$원이라 하면 $${chainS(`(${price})(${count})`, f)}$이다.`,
            within(f, limit),
            `따라서 구하는 가격은 $${p}${sgn(way * d)}\\times ${h}=${p + way * d * h}$이고, 이때 하루에 $${c - way * e * h}$개가 팔려 판매 금액은 $${v}$원이다.`,
          ],
        };
      },
      check([p, c, d, e], form) {
        const way = form ? -1 : 1;
        const price = plus(E(p), scale(times(E(d), X), way));
        const count = minus(E(c), scale(times(E(e), X), way));
        const f = times(price, count);
        const best = inner(f, 0, form ? q(int(p), int(d)) : q(int(c), int(e)));
        return res(put(price, "x", best.x), [
          eq("S(x)", f),
          eq("x", best.x),
          put(count, "x", best.x),
          best.y,
        ]);
      },
    }),
    spec({
      key: "wire-into-square-and-rectangle",
      format: "서술형",
      difficulty: "기본",
      title: "철사를 두 도막으로 잘라 만든 두 도형의 넓이의 합",
      ability: "problem_solving",
      plan: "직사각형의 세로의 길이를 문자로 놓고 남은 철사로 정사각형의 한 변을 나타낸다.",
      why: "두 도형의 둘레의 합이 일정하다는 조건으로 한 문자를 없애면 된다.",
      concepts: [1],
      pre: [AREA, MINIMUM],
      prompt: [
        `길이가 $@$인 철사를 두 도막으로 잘라 한 도막으로는 정사각형을 만들고, 다른 도막으로는 가로의 길이가 세로의 길이의 $@$배인 직사각형을 만들려고 한다. 두 도형의 넓이의 합의 최솟값을 구하고, 그 과정을 서술하시오. (단, 철사의 두께는 생각하지 않고 철사를 남김없이 쓴다.)`,
        `길이가 $@$인 철사를 세 도막으로 잘라 두 도막으로는 크기가 같은 정사각형을 하나씩 만들고, 나머지 도막으로는 가로의 길이가 세로의 길이의 $@$배인 직사각형을 만들려고 한다. 세 도형의 넓이의 합의 최솟값을 구하고, 그 과정을 서술하시오. (단, 철사의 두께는 생각하지 않고 철사를 남김없이 쓴다.)`,
      ],
      args: [
        [28, 3, 1],
        [56, 5, 1],
        [68, 2, 1],
        [40, 3, 2],
        [120, 7, 2],
      ] as [L: number, k: number, squares: 1 | 2][],
      make(L: number, k: number, m: 1 | 2) {
        // 정사각형 m개의 한 변은 (L-2(k+1)y)/(4m)
        const [s, d] = [L / (4 * m), (k + 1) / (2 * m)];
        const whole = Number.isInteger(d);
        const f: Tri = [m * d * d + k, -2 * m * s * d, m * s * s];
        const [h, v] = top(f);
        const all = m === 1 ? "두" : "세";
        const side = whole ? change(s, -d, "y") : `${s}-\\dfrac{${k + 1}}{2}y`;
        const den = whole ? 1 : 4;
        const lead2 = whole ? `${f[0]}` : ratio(f[0] * den, den);
        const middle = f[1];
        const range0 = `0<y<${ratio(L, 2 * (k + 1))}`;
        return {
          branch: m === 1 ? "정사각형이 하나" : "정사각형이 둘",
          form: m - 1,
          slots: [L, k],
          answer: `$${v}$`,
          steps: [
            [
              `직사각형의 세로의 길이를 $y$라 하면 가로의 길이는 $${k}y$이고 둘레의 길이는 $${2 * (k + 1)}y$이다. 남은 철사로 만든 정사각형${m === 1 ? "" : " 하나"}의 한 변의 길이는 $\\dfrac{${L}-${2 * (k + 1)}y}{${4 * m}}=${side}$이다.`,
              `직사각형의 둘레의 길이는 한 문자로 나타냈으나, 남은 철사로 만든 정사각형의 한 변의 길이를 나타내지 못했다.`,
              `정사각형의 한 변의 길이를 문자로 놓고 직사각형의 세로의 길이를 나타내도 된다.`,
              `철사의 길이를 ${m === 1 ? "두" : "세"} 도형의 넓이의 합으로 생각했다.`,
            ],
            `두 변의 길이가 모두 양수이므로 $${range0}$이다.`,
            [
              `${all} 도형의 넓이의 합을 $S(y)$라 하면 $S(y)=${cf(m)}\\left(${side}\\right)^2+${k}y^2=${lead2}y^2${sgn(middle)}y+${f[2]}=${lead2}(y-${h})^2+${v}$이다.`,
              `넓이의 합을 $y$에 대한 식으로 썼으나, 전개하거나 완전제곱식으로 고치는 계산이 틀렸다.`,
              `축의 방정식을 공식으로 구한 뒤 그 값을 식에 넣어도 된다.`,
              `이차항의 계수로 묶지 않고 완전제곱식을 만들었다.`,
            ],
            `그래프가 아래로 볼록하고 축 $y=${h}$가 $${range0}$에 속하므로 $y=${h}$에서 최솟값 $S(${h})=${v}$를 가진다.`,
            `이때 정사각형의 한 변의 길이는 $${s - d * h}$이고 직사각형의 두 변의 길이는 $${k * h}$, $${h}$이므로 넓이의 합은 $${m === 1 ? "" : `${m}\\times `}${(s - d * h) ** 2}+${k * h * h}=${v}$이다.`,
          ],
        };
      },
      check([L, k], form) {
        const count = form ? 2 : 1;
        const ring = scale(plus(E(k), n(1)), 2);
        const side = times(minus(E(L), times(ring, Y)), n(1, 4 * count));
        const f = plus(scale(power(side, 2), count), times(E(k), power(Y, 2)));
        const best = inner(f, 0, q(int(L), 2 * (int(k) + 1)), "y");
        return res(best.y, [times(ring, Y), side], [eq("S(y)", f)]);
      },
    }),
    spec({
      key: "fence-with-partitions",
      format: "서술형",
      difficulty: "기본",
      title: "칸막이가 있는 밭에 치는 울타리와 넓이의 최댓값",
      ability: "understanding",
      plan: "그림에서 세로 울타리의 수를 세고 전체 길이가 일정하다는 조건으로 가로를 나타낸다.",
      why: "세로로 놓이는 울타리가 몇 줄인지 그림에서 바르게 세면 식이 정해진다.",
      concepts: [1],
      pre: [AREA, USE],
      figure: { only: "안쪽 칸막이의 수" },
      prompt: `그림과 같이 직사각형 모양의 밭의 둘레와 안쪽의 칸막이에 울타리를 치려고 한다. 칸막이는 모두 세로로 나란히 놓이고, 울타리의 전체 길이는 $@\\,\\mathrm{m}$이다. 밭 전체의 넓이의 최댓값은 몇 $\\mathrm{m}^2$인지 구하고, 그 과정을 서술하시오. (단, 울타리의 두께는 생각하지 않는다.)`,
      args: [
        [24, 1],
        [40, 2],
        [60, 3],
        [48, 1],
        [56, 2],
      ] as [L: number, walls: number][],
      make(L: number, walls: number) {
        const m = walls + 2;
        const h = L / (2 * m);
        const w = L / 4;
        const v = w * h;
        const even = m % 2 === 0;
        const f: Tri = [-m / 2, L / 2, 0];
        const wide = even
          ? change(L / 2, -m / 2)
          : `${L / 2}-\\dfrac{${m}}{2}x`;
        const lead2 = even ? cf(-m / 2) : `-\\dfrac{${m}}{2}`;
        const range0 = `0<x<${ratio(L, m)}`;
        return {
          branch: `세로 울타리가 ${["셋", "넷", "다섯"][walls - 1]}`,
          slots: [L],
          answer: `$${v}$`,
          figure: plot({
            axes: false,
            polygons: [box(12, 7)],
            lines: Array.from({ length: walls }, (_, i) => {
              const x = (12 * (i + 1)) / (walls + 1);
              return [
                [x, 0],
                [x, 7],
              ] as [Pt, Pt];
            }),
          }),
          steps: [
            [
              `그림에서 세로로 놓인 울타리는 양쪽의 둘과 칸막이 $${walls}$개를 더하여 모두 $${m}$줄이고, 가로로 놓인 울타리는 두 줄이다. 밭의 세로의 길이를 $x$라 하면 가로의 길이는 $\\dfrac{${L}-${m}x}{2}=${wide}$이다.`,
              `세로로 놓인 울타리의 수는 바르게 세었으나, 가로의 길이를 한 문자로 나타내지 못했다.`,
              `가로의 길이를 문자로 놓고 세로의 길이를 나타내도 된다.`,
              `칸막이를 빼고 둘레의 길이만으로 식을 세웠다.`,
            ],
            `두 변의 길이가 모두 양수이므로 $${range0}$이다.`,
            [
              `밭 전체의 넓이를 $S(x)$라 하면 $S(x)=x\\left(${wide}\\right)=${lead2}x^2+${f[1]}x=${lead2}(x-${h})^2+${v}$이다.`,
              `넓이를 $x$에 대한 식으로 썼으나, 완전제곱식으로 고치는 계산이 틀렸다.`,
              `가로와 세로의 식에서 합이 일정한 두 수의 곱으로 바꾸어 구해도 된다.`,
              `이차항의 계수로 묶을 때 일차항의 계수를 잘못 나누었다.`,
            ],
            `그래프가 위로 볼록하고 축 $x=${h}$가 $${range0}$에 속하므로 $x=${h}$에서 최댓값 $S(${h})=${v}$를 가진다.`,
            `이때 가로의 길이는 $${w}$이고, 울타리의 길이의 합은 $2\\times ${w}+${m}\\times ${h}=${L}$이므로 조건에 맞다.`,
          ],
        };
      },
      check([L], _form, _choices, g) {
        const m = g.bars + 2;
        const w = times(minus(E(L), scale(X, m)), n(1, 2));
        const f = times(X, w);
        const best = inner(f, 0, q(int(L), m));
        return withGraph(res(best.y, [w, n(m)], [eq("S(x)", f)]), {
          polygons: [corners(0, 0, 12, 7)],
          lines: range(1, g.bars).map((i) => {
            const x = q(12 * i, g.bars + 1);
            return [
              [x, 0],
              [x, 7],
            ] as const;
          }),
        });
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "inner-quadrilateral-smallest-area",
      format: "객관식",
      difficulty: "응용",
      title: "직사각형의 네 변 위의 점을 이은 사각형의 넓이",
      ability: "problem_solving",
      plan: "전체 넓이에서 네 귀퉁이의 직각삼각형의 넓이를 빼어 이차함수로 나타낸다.",
      why: "네 삼각형의 두 변을 각각 식으로 쓰고 마주 보는 것끼리 묶어야 한다.",
      concepts: [1],
      pre: [AREA, MINIMUM],
      figure: { only: "직사각형의 가로와 세로의 길이" },
      prompt: [
        `그림과 같이 직사각형의 네 꼭짓점에서 변을 따라 시계 반대 방향으로 움직인 네 점을 이어 사각형을 만들었다. 가로로 놓인 두 변에서는 꼭짓점에서 $@x$만큼, 세로로 놓인 두 변에서는 꼭짓점에서 $@x$만큼 떨어진 점을 잡을 때, 안쪽 사각형의 넓이의 최솟값은? (단, $x$는 양수이고 네 점은 꼭짓점이 아니다. 그림에 적힌 수는 직사각형의 가로와 세로 전체의 길이이다.)`,
        `그림과 같이 직사각형의 네 꼭짓점에서 변을 따라 시계 반대 방향으로 각각 $@x$만큼 움직인 네 점을 이어 사각형을 만들었다. 안쪽 사각형의 넓이의 최솟값은? (단, $x$는 양수이고 네 점은 꼭짓점이 아니다. 그림에 적힌 수는 직사각형의 가로와 세로 전체의 길이이다.)`,
      ],
      args: [
        [10, 6, 1, 1, 2],
        [10, 12, 1, 2, 0],
        [5, 9, 1, 3, 1],
        [10, 11, 2, 1, 3],
        [10, 9, 2, 3, 2],
      ] as [a: number, b: number, j: number, k: number, under: number][],
      make(a: number, b: number, j: number, k: number, under: number) {
        const f: Tri = [2 * j * k, -(a * k + b * j), a * b];
        const [h, v] = top(f);
        const cap = Math.min(a / j, b / k);
        const limit = a / j <= b / k ? ratio(a, j) : ratio(b, k);
        const x0 = sample(0, cap, [h]);
        return {
          branch: a / j <= b / k ? "가로가 범위를 정함" : "세로가 범위를 정함",
          form: j === k ? 1 : 0,
          slots: j === k ? [j] : [j, k],
          answer: `$${v}$`,
          figure: shape({
            polygons: [
              box(a, b),
              [
                [j * x0, 0],
                [a, k * x0],
                [a - j * x0, b],
                [0, b - k * x0],
              ],
            ],
            lengths: sidesOf(a, b),
          }),
          steps: [
            `그림에서 직사각형의 가로의 길이는 $${a}$, 세로의 길이는 $${b}$이다. 네 점이 변의 안쪽에 있어야 하므로 $0<x<${limit}$이다.`,
            `아래쪽 오른쪽 귀퉁이와 위쪽 왼쪽 귀퉁이의 직각삼각형은 합동이고, 두 넓이의 합은 $${kx(k)}(${change(a, -j)})$이다.`,
            `나머지 두 귀퉁이의 직각삼각형도 합동이고, 두 넓이의 합은 $${kx(j)}(${change(b, -k)})$이다.`,
            `안쪽 사각형의 넓이를 $S(x)$라 하면 $S(x)=${a * b}-${kx(k)}(${change(a, -j)})-${kx(j)}(${change(b, -k)})=${squared(f)}$이다.`,
            within(f, `0<x<${limit}`),
          ],
          wrong: split(
            v,
            [
              [
                a * b - v,
                "안쪽 사각형이 아니라 잘려 나간 부분의 넓이를 구했다.",
              ],
              [(a * b) / 2, "안쪽 사각형의 넓이가 항상 절반이라고 생각했다."],
              [
                a * b - k * h * (a - j * h),
                "마주 보는 두 삼각형의 넓이만 뺐다.",
              ],
              [
                at(f, cap),
                "네 점 가운데 두 점이 꼭짓점에 닿을 때의 넓이를 답했다.",
              ],
              [
                a * b - 2 * (a * b - v),
                "직각삼각형의 넓이를 구할 때 절반으로 나누지 않았다.",
              ],
              [a * b, "바깥쪽 직사각형의 넓이를 답했다."],
              [
                (a - j * h) * (b - k * h),
                "안쪽 사각형을 두 변이 그만큼 줄어든 직사각형으로 보았다.",
              ],
              [h, "넓이가 아니라 최소가 되는 x의 값을 답했다."],
            ],
            under,
            1,
          ),
        };
      },
      check([j, k], form, _choices, g) {
        const [a, b] = g.sides;
        need(g.sides.length === 2);
        const [J, K] = [int(j), int(form ? j : k)];
        const [jx, ky] = [scale(X, J), scale(X, K)];
        // 네 삼각형의 넓이를 하나씩 구하여 뺀다.
        const tri = (u: Sum, v: Sum) => times(times(u, v), n(1, 2));
        const cuts = [
          tri(minus(n(a), jx), ky),
          tri(minus(n(b), ky), jx),
          tri(minus(n(a), jx), ky),
          tri(minus(n(b), ky), jx),
        ];
        const f = minus(n(a * b), total(...cuts));
        const cap = a * K <= b * J ? q(a, J) : q(b, K);
        const best = inner(f, 0, cap);
        const [low0] = onEdge(g.points, 0, 0, a);
        const x0 = shown(low0 / J, 0, cap, [best.x]);
        return withGraph(res(best.y, [eq("S(x)", f), eq("x", best.x)]), {
          lengths: rulers(a, b),
          polygons: [
            corners(0, 0, a, b),
            [
              [J * x0, 0],
              [a, K * x0],
              [a - J * x0, b],
              [0, b - K * x0],
            ],
          ],
        });
      },
    }),
    spec({
      key: "profit-with-price-limits",
      format: "객관식",
      difficulty: "응용",
      title: "가격의 범위가 정해진 상품의 하루 이익",
      ability: "problem_solving",
      plan: "가격을 내린 횟수로 이익을 나타내고 가격의 범위를 횟수의 범위로 바꾸어 견준다.",
      why: "이익의 식을 세우는 것과 가격의 범위를 문자의 범위로 옮기는 것이 모두 필요하다.",
      concepts: [1, 3],
      pre: [PROFIT, RANGE],
      prompt: `한 개의 원가가 $@$원인 상품을 $@$원에 팔면 하루에 $@$개가 팔리고, 가격을 $@$원 내릴 때마다 하루 판매량이 $@$개씩 늘어난다. 한 개의 가격을 $@$원 이상 $@$원 이하로 정할 때, 하루 이익의 최댓값은 몇 원인가?`,
      args: [
        [600, 1000, 40, 50, 10, 800, 1000, 3],
        [500, 900, 60, 20, 6, 840, 900, 1],
        [800, 1600, 50, 100, 25, 1100, 1400, 2],
        [300, 780, 24, 40, 4, 540, 620, 0],
        [1000, 2200, 20, 100, 5, 1600, 2200, 0],
      ] as [
        c: number,
        p: number,
        m: number,
        d: number,
        e: number,
        P1: number,
        P2: number,
        under: number,
      ][],
      make(
        c: number,
        p: number,
        m: number,
        d: number,
        e: number,
        P1: number,
        P2: number,
        under: number,
      ) {
        const f = product2(p - c, -d, m, e);
        const [lo, hi] = [(p - P2) / d, (p - P1) / d];
        const r = ends(f, lo, hi);
        return {
          branch: branchOf(r),
          slots: [c, p, m, d, e, P1, P2],
          answer: `$${r.max}$`,
          steps: [
            `가격을 $${d}$원씩 $x$번 내리면 한 개의 가격은 $(${change(p, -d)})$원이고, 한 개를 팔 때의 이익은 $(${change(p - c, -d)})$원, 하루 판매량은 $(${change(m, e)})$개이다.`,
            `$${P1}\\le ${change(p, -d)}\\le ${P2}$이므로 $${lo}\\le x\\le ${hi}$이다.`,
            `하루 이익을 $S(x)$원이라 하면 $${chainS(`(${change(p - c, -d)})(${change(m, e)})`, f)}$이다.`,
            ...compare(f, lo, hi, "S"),
            `따라서 한 개의 가격을 $${p - d * r.maxAt}$원으로 정할 때 하루 이익은 최대이고, 그 값은 $${r.max}$원이다.`,
          ],
          wrong: split(
            r.max,
            [
              [
                r.inside ? at(f, lo) : r.k,
                "가격의 범위를 횟수의 범위로 바꾸지 않았다.",
              ],
              [
                (p - d * r.maxAt) * (m + e * r.maxAt),
                "이익이 아니라 판매 금액을 구했다.",
              ],
              [r.min, "범위에서 이익의 최솟값을 구했다."],
              [(p - c) * m, "가격을 내리지 않았을 때의 이익을 답했다."],
              [
                (p - c) * (m + e * r.maxAt),
                "한 개를 팔 때의 이익이 줄어드는 것을 빠뜨렸다.",
              ],
              [
                (p - c - d * r.maxAt) * m,
                "하루 판매량이 늘어나는 것을 빠뜨렸다.",
              ],
              [
                p * (m + e * r.maxAt),
                "원가를 빼지 않고 처음 가격에 판매량을 곱했다.",
              ],
              [(P1 - c) * m, "가격을 가장 낮게 정하고 판매량은 그대로 두었다."],
              [
                (p - c) * (m + e * hi),
                "가장 많은 판매량에 처음의 한 개당 이익을 곱했다.",
              ],
            ],
            under,
          ),
        };
      },
      check([c, p, m, d, e, P1, P2]) {
        const [C, p0, M, D, G, u, v] = [c, p, m, d, e, P1, P2].map((s) =>
          int(s),
        );
        const price = minus(n(p0), scale(X, D));
        const f = times(minus(price, n(C)), plus(n(M), scale(X, G)));
        const [lo, hi] = [q(p0 - v, D), q(p0 - u, D)];
        const { max } = extremes(f, lo, hi);
        const readable = [rat(lo), rat(hi)].map((x) => put(f, "x", x));
        return res(max.y, [
          eq("S(x)", f),
          rat(lo),
          rat(hi),
          ...readable,
          put(price, "x", max.x),
        ]);
      },
    }),
    spec({
      key: "nonnegative-linear-condition",
      format: "단답형",
      difficulty: "응용",
      title: "음이 아닌 두 실수의 이차식의 최댓값과 최솟값",
      ability: "reasoning",
      plan: "두 문자가 모두 음이 아니라는 조건에서 남은 문자의 범위를 이끌어 낸다.",
      why: "없앤 문자가 음이 아니라는 조건까지 남은 문자의 범위에 넣어야 한다.",
      concepts: [2, 3],
      pre: [RANGE, INEQUALITY],
      prompt: `음이 아닌 두 실수 $x$, $y$가 $@x+y=@$를 만족할 때, $@$의 최댓값과 최솟값의 합을 구하시오.`,
      args: [
        [1, 6, 1, 2, 0],
        [2, 6, 1, 1, 4],
        [1, 4, 2, 1, -4],
        [3, 9, 1, 1, -6],
        [1, 5, -1, -1, 2],
      ] as [m: number, s: number, A: number, B: number, C: number][],
      make(m: number, s: number, A: number, B: number, C: number) {
        const g: Tri = [A + B * m * m, -2 * B * s * m + C, B * s * s];
        const hi = s / m;
        const e = ends(g, 0, hi);
        const text = `${cf(A)}x^2${lead(B)}y^2${C ? `${sgn(C)}x` : ""}`;
        return {
          branch: branchOf(e),
          slots: [m, s, text],
          answer: `$${e.max + e.min}$`,
          steps: [
            `$y=${change(s, -m)}$이고 $y$가 $0$ 이상이므로 $x\\le ${hi}$이다. $x$도 $0$ 이상이므로 $0\\le x\\le ${hi}$이다.`,
            `$y$를 없앤 식을 $g(x)$라 하면 $g(x)=${squared(g)}$이다.`,
            ...compare(g, 0, hi, "g"),
            `따라서 최댓값과 최솟값의 합은 $${e.max}+${wrap(e.min)}=${e.max + e.min}$이다.`,
          ],
        };
      },
      check([m, s, f]) {
        const y = minus(E(s), times(E(m), X));
        const g = put(E(f), "y", y);
        const hi = q(int(s), int(m));
        const { max, min } = extremes(g, 0, hi);
        return res(plus(max.y, min.y), [
          eq("g(x)", g),
          rat(hi),
          eq("g(0)", put(g, "x", 0)),
          max.y,
          min.y,
        ]);
      },
    }),
    spec({
      key: "rectangle-in-right-triangle",
      format: "단답형",
      difficulty: "응용",
      title: "직각삼각형 안의 직사각형과 가로의 길이의 제한",
      ability: "reasoning",
      plan: "닮은 직각삼각형으로 세로의 길이를 나타내고 제한된 범위에서 넓이를 살핀다.",
      why: "닮음으로 식을 세운 뒤 꼭짓점이 제한된 범위에 드는지 따져야 한다.",
      concepts: [1, 3],
      pre: [SIMILAR, RANGE],
      figure: { only: "직각을 낀 두 변의 길이" },
      prompt: `그림과 같이 직각삼각형의 직각을 낀 두 변 위에 두 변이 놓이고 한 꼭짓점이 빗변 위에 있는 직사각형이 있다. 직사각형의 가로의 길이가 $@$ 이하일 때, 직사각형의 넓이의 최댓값을 구하시오. (단, 그림에 적힌 수는 직각삼각형의 직각을 낀 두 변 전체의 길이이다.)`,
      args: [
        [12, 9, 4],
        [10, 6, 7],
        [16, 8, 6],
        [8, 14, 5],
        [18, 24, 3],
      ] as [a: number, b: number, L: number][],
      make(a: number, b: number, L: number) {
        const h = a / 2;
        const inside = h <= L;
        const x = inside ? h : L;
        const y = (b * (a - x)) / a;
        const x0 = sample(0, L, [x]);
        const slope = ratio(b, a);
        const S = `${slope}x(${a}-x)`;
        return {
          branch: inside
            ? "꼭짓점이 제한된 범위에 속함"
            : "꼭짓점이 제한된 범위에 속하지 않음",
          slots: [L],
          answer: `$${x * y}$`,
          figure: shape({
            polygons: [
              [
                [0, 0],
                [a, 0],
                [0, b],
              ],
              box(x0, (b * (a - x0)) / a),
            ],
            lengths: sidesOf(a, b),
          }),
          steps: [
            `그림에서 직각을 낀 두 변의 길이는 $${a}$, $${b}$이다. 직사각형의 가로의 길이를 $x$라 하면 오른쪽에 남는 직각삼각형의 밑변의 길이는 $${a}-x$이다.`,
            `이 직각삼각형은 처음 직각삼각형과 닮음이므로 직사각형의 세로의 길이는 $${slope}(${a}-x)$이고, $x$의 값의 범위는 $0<x\\le ${L}$이다.`,
            `넓이를 $S(x)$라 하면 $S(x)=${S}=-${slope}(x-${h})^2+${ratio(a * b, 4)}$이다.`,
            inside
              ? `그래프가 위로 볼록하고 축 $x=${h}$가 범위에 속하므로 $x=${h}$에서 최댓값 $S(${h})=${x * y}$를 가진다.`
              : `그래프가 위로 볼록하고 축 $x=${h}$가 범위의 오른쪽에 있으므로 $x$의 값이 커지면 $S(x)$의 값도 커진다. 따라서 $x=${L}$에서 최댓값 $S(${L})=${x * y}$를 가진다.`,
            `이때 세로의 길이는 $${y}$이고, $${x}\\times ${y}=${x * y}$이다.`,
          ],
        };
      },
      check([L], _form, _choices, g) {
        const [a, b] = g.sides;
        need(g.sides.length === 2);
        const y = times(minus(n(a), X), n(b, a));
        const f = times(X, y);
        const max = extremes(f, 0, E(L)).max;
        need(int(L) < a, "가로의 길이가 밑변보다 깁니다.");
        const x0 = shown(onEdge(g.points, 0, 0, a)[0], 0, E(L), [max.x]);
        return withGraph(
          res(max.y, [
            eq("S(x)", f),
            eq("x", axis(f)),
            E(L),
            put(y, "x", max.x),
          ]),
          {
            polygons: [
              [
                [0, 0],
                [a, 0],
                [0, b],
              ],
              corners(0, 0, x0, b - (b * x0) / a),
            ],
            lengths: rulers(a, b),
          },
        );
      },
    }),
    spec({
      key: "square-condition-restricts",
      format: "서술형",
      difficulty: "응용",
      title: "제곱이 일차식과 같다는 조건에서 숨은 범위",
      ability: "reasoning",
      plan: "실수의 제곱이 음이 아니라는 사실로 남은 문자의 범위를 찾은 뒤 이차함수로 바꾼다.",
      why: "조건식에 드러나지 않은 범위를 스스로 찾아야 한다.",
      concepts: [2, 3],
      pre: [RANGE, INEQUALITY],
      prompt: `두 실수 $x$, $y$가 $y^2=@$를 만족할 때, $x^2+y^2@x$의 최솟값을 구하고, 그 과정을 서술하시오.`,
      args: [
        [2, 8, 2],
        [2, 4, 6],
        [-2, 6, -8],
        [4, 8, -2],
        [1, 5, 1],
      ] as [a: number, b: number, C: number][],
      make(a: number, b: number, C: number) {
        const g: Tri = [1, a + C, b];
        const [h, k] = top(g);
        const bound = -b / a;
        const right = a > 0;
        const inside = right ? h >= bound : h <= bound;
        const x = inside ? h : bound;
        const v = at(g, x);
        const y2 = a * x + b;
        const y = Math.sqrt(y2);
        const sign = right ? "ge" : "le";
        return {
          branch: inside
            ? "꼭짓점이 숨은 범위에 속함"
            : "꼭짓점이 숨은 범위에 속하지 않음",
          slots: [lineT(a, b), sgn(C)],
          answer: `$${v}$`,
          steps: [
            [
              `$y$는 실수이므로 $y^2$은 $0$ 이상이다. 따라서 $${lineT(a, b)}\\ge 0$에서 $x\\${sign} ${bound}$이다.`,
              `$y^2$이 $0$ 이상임은 밝혔으나, $x$의 값의 범위를 바르게 구하지 못했다.`,
              `$x$의 값에 따라 $y$가 실수로 정해지는지 확인하여 범위를 구해도 된다.`,
              `$x$가 모든 실수의 값을 가질 수 있다고 생각했다.`,
            ],
            `$y^2$ 대신 $${lineT(a, b)}$를 넣은 식을 $g(x)$라 하면 $g(x)=${squared(g)}$이다.`,
            [
              inside
                ? `그래프가 아래로 볼록하고 축 $x=${h}$가 $x\\${sign} ${bound}$에 속하므로 $x=${h}$에서 최솟값 $g(${h})=${k}$를 가진다.`
                : `그래프가 아래로 볼록하고 축 $x=${h}$는 $x\\${sign} ${bound}$에 속하지 않는다. 축에 가장 가까운 $x=${bound}$에서 최솟값 $${got(g, bound, "g")}$를 가진다.`,
              inside
                ? `축과 그때의 함숫값은 구했으나, 축이 범위에 속하는지 밝히지 않았다.`
                : `축이 범위에 속하지 않음은 밝혔으나, 범위의 끝에서의 함숫값을 바르게 구하지 못했다.`,
              `그래프에서 범위에 해당하는 부분만 그려 가장 낮은 점을 찾아도 된다.`,
              inside
                ? `$y^2$ 대신 넣을 식의 상수항을 빠뜨리고 정리했다.`
                : `범위를 살피지 않고 꼭짓점의 함숫값을 답했다.`,
            ],
            `이때 $y^2=${y2}$이므로 $y=${y ? `${y}$ 또는 $y=${-y}` : 0}$이고, $y$는 실수이다.`,
            `실제로 $x=${x}$, $y^2=${y2}$를 원래의 식에 넣으면 값이 $${v}$이므로 구하는 최솟값은 $${v}$이다.`,
          ],
        };
      },
      check([s, c]) {
        const line = E(s);
        const g = total(power(X, 2), line, times(E(c), X));
        const [a, b] = [size(coef(line, "x", 1)), size(put(line, "x", 0))];
        need(a !== 0);
        const bound = q(-b, a);
        const h = axis(g);
        const inside = a > 0 ? size(h) >= size(bound) : size(h) <= size(bound);
        const x = inside ? h : rat(bound);
        return res(
          put(g, "x", x),
          [rat(bound)],
          [eq("x", x), eq("x", h), eq(`g(${int(x)})`, put(g, "x", x))],
        );
      },
    }),
    spec({
      key: "open-box-side-area",
      format: "서술형",
      difficulty: "응용",
      title: "네 귀퉁이를 잘라 만든 상자의 옆면의 넓이",
      ability: "problem_solving",
      plan: "잘라 낸 정사각형의 한 변을 높이로 보고 네 옆면의 넓이의 합을 이차함수로 나타낸다.",
      why: "펼친 그림에서 밑면의 두 변을 식으로 쓰고 높이의 제한까지 살펴야 한다.",
      concepts: [1, 3],
      pre: [AREA, RANGE],
      figure: { only: "종이의 가로와 세로의 길이" },
      prompt: `그림과 같이 직사각형 모양의 종이의 네 귀퉁이에서 크기가 같은 정사각형을 하나씩 잘라 내고, 남은 부분을 접어 뚜껑이 없는 직육면체 모양의 상자를 만들려고 한다. 상자의 높이를 $@$ 이하로 할 때, 네 옆면의 넓이의 합의 최댓값을 구하고, 그 과정을 서술하시오. (단, 종이의 두께는 생각하지 않고, 그림에 적힌 수는 자르기 전 종이의 가로와 세로 전체의 길이이다.)`,
      args: [
        [14, 10, 4],
        [20, 12, 3],
        [23, 17, 7],
        [30, 18, 5],
        [31, 25, 9],
      ] as [a: number, b: number, L: number][],
      make(a: number, b: number, L: number) {
        const f: Tri = [-8, 2 * (a + b), 0];
        const [h, k] = top(f);
        const inside = h <= L;
        const x = inside ? h : L;
        const v = at(f, x);
        const x0 = sample(0, L, [x]);
        const cut = (cx: number, cy: number): [Pt, Pt][] => {
          const [ix, iy] = [cx ? a - x0 : x0, cy ? b - x0 : x0];
          return [
            [
              [ix, cy],
              [ix, iy],
            ],
            [
              [cx, iy],
              [ix, iy],
            ],
          ];
        };
        return {
          branch: inside
            ? "꼭짓점이 높이의 범위에 속함"
            : "꼭짓점이 높이의 범위에 속하지 않음",
          slots: [L],
          answer: `$${v}$`,
          figure: shape({
            polygons: [box(a, b)],
            lines: [...cut(0, 0), ...cut(a, 0), ...cut(a, b), ...cut(0, b)],
            lengths: sidesOf(a, b),
          }),
          steps: [
            [
              `그림에서 종이의 두 변의 길이는 $${a}$, $${b}$이다. 잘라 낸 정사각형의 한 변의 길이를 $x$라 하면 상자의 높이는 $x$이고, 밑면의 두 변의 길이는 $${change(a, -2)}$, $${change(b, -2)}$이다.`,
              `상자의 높이는 문자로 나타냈으나, 밑면의 두 변 가운데 하나만 바르게 나타냈다.`,
              `밑면의 둘레의 길이를 먼저 구한 뒤 높이를 곱해도 된다.`,
              `밑면의 변에서 정사각형의 한 변을 한 번만 뺐다.`,
            ],
            `높이는 $${L}$ 이하이고 밑면의 두 변의 길이는 양수이므로 $0<x\\le ${L}$이다.`,
            [
              `$0<x\\le ${L}$일 때 네 옆면의 넓이의 합을 $S(x)$라 하면 $S(x)=2x(${change(a, -2)})+2x(${change(b, -2)})=${squared(f)}$이다.`,
              `네 옆면의 넓이를 식으로 썼으나, 더하여 정리하는 계산이 틀렸다.`,
              `전체 종이의 넓이에서 밑면과 잘라 낸 부분의 넓이를 빼도 된다.`,
              `마주 보는 두 옆면을 한 번씩만 더했다.`,
            ],
            inside
              ? [
                  `그래프가 위로 볼록하고 축 $x=${h}$가 $0<x\\le ${L}$에 속하므로 $x=${h}$에서 최댓값 $S(${h})=${k}$를 가진다.`,
                  `축은 구했으나, 축이 높이의 범위에 속하는지 밝히지 않았다.`,
                  `축의 양쪽에서 넓이가 작아짐을 그래프로 보여도 된다.`,
                  `높이의 범위의 끝인 $x=${L}$에서의 함숫값을 최댓값으로 답했다.`,
                ]
              : [
                  `그래프가 위로 볼록하고 축 $x=${h}$가 $0<x\\le ${L}$의 오른쪽에 있으므로 $x$의 값이 커지면 $S(x)$의 값도 커진다. 따라서 $x=${L}$에서 최댓값 $${got(f, L, "S")}$를 가진다.`,
                  `축이 범위의 오른쪽에 있음은 밝혔으나, 끝점 $x=${L}$에서의 함숫값을 바르게 구하지 못했다.`,
                  `그래프에서 범위에 해당하는 부분만 그려 가장 높은 점이 오른쪽 끝임을 보여도 된다.`,
                  `축이 범위에 속하지 않는데 축에서의 함숫값을 최댓값으로 답했다.`,
                ],
            `이때 밑면의 두 변의 길이는 $${a - 2 * x}$, $${b - 2 * x}$이고, 네 옆면의 넓이의 합은 $2\\times ${x}\\times (${a - 2 * x}+${b - 2 * x})=${v}$이다.`,
          ],
        };
      },
      check([L], _form, _choices, g) {
        const [a, b] = g.sides;
        need(g.sides.length === 2);
        const [w, l] = [a, b].map((v) => minus(n(v), scale(X, 2)));
        // 종이 전체에서 밑면과 네 귀퉁이를 뺀 것이 옆면이다.
        const f = total(
          n(a * b),
          scale(times(w, l), -1),
          scale(power(X, 2), -4),
        );
        need(2 * int(L) < Math.min(a, b), "밑면이 없어집니다.");
        const { max } = extremes(f, 0, E(L));
        const c = shown(onEdge(g.points, 0, 0, a)[0], 0, E(L), [max.x]);
        const mark = (cx: number, cy: number) => {
          const p = [cx ? cx - c : c, cy ? cy - c : c] as const;
          return [
            [[p[0], cy] as const, p] as const,
            [[cx, p[1]] as const, p] as const,
          ];
        };
        return withGraph(
          res(
            max.y,
            [w, l],
            [eq("S(x)", f), E(L)],
            [eq("x", axis(f)), eq(`S(${int(max.x)})`, max.y)],
          ),
          {
            polygons: [corners(0, 0, a, b)],
            lines: [...mark(0, 0), ...mark(a, 0), ...mark(a, b), ...mark(0, b)],
            lengths: rulers(a, b),
          },
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "remainder-links-coefficients",
      format: "객관식",
      difficulty: "심화하",
      title: "나머지로 이어진 두 계수의 곱",
      ability: "calculation",
      plan: "나머지정리로 두 계수 사이의 일차식을 얻고 곱을 한 계수의 이차함수로 바꾼다.",
      why: "나머지정리로 얻은 관계를 제한된 범위의 최대와 최소로 이어야 한다.",
      concepts: [2, 3],
      pre: [REMAINDER, RANGE],
      prompt: [
        `다항식 $x^2+ax+b$를 $x@$로 나누었을 때의 나머지가 $@$이다. $@\\le a\\le @$일 때, $ab$의 최댓값은? (단, $a$, $b$는 실수이다.)`,
        `다항식 $x^2+ax+b$를 $x@$로 나누었을 때의 나머지가 $@$이다. $@\\le a\\le @$일 때, $ab$의 최솟값은? (단, $a$, $b$는 실수이다.)`,
      ],
      args: [
        [1, 7, 0, 5, 3],
        [2, 12, 3, 5, 1],
        [-1, 5, -4, 0, 2],
        [1, -3, -4, 1, 4],
        [-2, -4, 0, 3, 0],
      ] as [c: number, R: number, lo: number, hi: number, under: number][],
      make(c: number, R: number, lo: number, hi: number, under: number) {
        const B = R - c * c;
        const f: Tri = [-c, B, 0];
        const e = ends(f, lo, hi);
        const up = c < 0;
        const v = up ? e.min : e.max;
        const at0 = up ? e.minAt : e.maxAt;
        return {
          branch: `${up ? "최솟값" : "최댓값"}, ${branchOf(e)}`,
          form: up ? 1 : 0,
          slots: [sgn(-c), R, lo, hi],
          answer: `$${v}$`,
          steps: [
            `나머지정리에 따라 $x=${c}$를 넣은 값이 $${R}$이므로 $${c * c}${lead(c)}a+b=${R}$이다. 따라서 $b=${lineT(-c, B, "a")}$이다.`,
            `$ab$를 $a$에 대한 식으로 나타내어 $f(a)$라 하면 $f(a)=a(${lineT(-c, B, "a")})=${squared(f, "a")}$이다.`,
            ...compare(f, lo, hi, "f", "a"),
            `구하는 값은 $a=${at0}$, $b=${B - c * at0}$일 때의 $${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [up ? e.max : e.min, "최댓값과 최솟값을 바꾸어 답했다."],
              [e.inside ? at(f, lo) : e.k, "축이 범위에 드는지 살피지 않았다."],
              [at0 * (B + c * at0), "나머지정리로 얻은 식의 부호를 잘못 썼다."],
              [
                at(f, e.inside ? hi : lo),
                "범위의 다른 쪽 끝에서의 값을 답했다.",
              ],
              [at0 * (R - c * at0), "나머지정리에서 이차항의 값을 빠뜨렸다."],
              [at0 + B - c * at0, "두 계수의 곱이 아니라 합을 구했다."],
              [B - c * at0, "두 계수의 곱이 아니라 상수항만 답했다."],
            ],
            under,
          ),
        };
      },
      check([d, R, lo, hi], form) {
        const c = scale(E(d), -1);
        const value = put(E("x^2+ax"), "x", c);
        const b = minus(E(R), value);
        const f = times(E("a"), b);
        const [u, v] = [int(lo), int(hi)];
        const { max, min } = extremes(f, u, v, "a");
        need(size(coef(f, "a", 2)) > 0 === !!form);
        return res(
          (form ? min : max).y,
          [eq("b", b), eq("f(a)", f)],
          readings(f, u, v, "f", "a"),
        );
      },
    }),
    spec({
      key: "two-moving-points-triangle",
      format: "객관식",
      difficulty: "심화하",
      title: "동시에 움직이는 두 점이 만드는 삼각형의 넓이",
      ability: "understanding",
      plan: "두 점이 움직인 거리로 삼각형의 두 변을 나타내고 먼저 도착하는 점으로 시간의 범위를 정한다.",
      why: "두 점의 빠르기와 멈추는 때를 함께 살펴 시간의 범위를 스스로 정해야 한다.",
      concepts: [1, 3],
      pre: [AREA, RANGE],
      figure: { only: "직사각형의 두 변의 길이" },
      prompt: `그림과 같이 직사각형 $\\mathrm{ABCD}$의 변 $\\overline{\\mathrm{AB}}$ 위에 점 $\\mathrm{P}$가 있고, 변 $\\overline{\\mathrm{BC}}$ 위에 점 $\\mathrm{Q}$가 있다. 점 $\\mathrm{P}$는 점 $\\mathrm{A}$에서 점 $\\mathrm{B}$까지 매초 $@$만큼, 점 $\\mathrm{Q}$는 점 $\\mathrm{B}$에서 점 $\\mathrm{C}$까지 매초 $@$만큼 움직인다. 두 점이 동시에 출발하여 어느 한 점이 도착하면 함께 멈출 때, 삼각형 $\\mathrm{PBQ}$의 넓이의 최댓값은? (단, 그림에 적힌 수는 두 변 $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{BC}}$ 전체의 길이이다.)`,
      args: [
        [12, 16, 1, 1, 0],
        [12, 10, 1, 2, 2],
        [16, 9, 2, 1, 1],
        [18, 14, 3, 2, 0],
        [14, 12, 1, 3, 2],
      ] as [a: number, c: number, u: number, v: number, under: number][],
      make(a: number, c: number, u: number, v: number, under: number) {
        const f: Tri = [(-u * v) / 2, (a * v) / 2, 0];
        const T0 = Math.min(a / u, c / v);
        const h = a / (2 * u);
        const inside = h <= T0;
        const t = inside ? h : T0;
        const S = ((a - u * t) * v * t) / 2;
        const s0 = sample(0, T0, [t]);
        const outline = box(c, a);
        const [Pp, Qq]: [Pt, Pt] = [
          [0, a - u * s0],
          [v * s0, 0],
        ];
        const front = ratio(u * v, 2);
        const lead2 = front === "1" ? "" : front;
        const limit = a / u <= c / v ? ratio(a, u) : ratio(c, v);
        return {
          branch: inside
            ? "멈추기 전에 넓이가 최대"
            : "멈추는 순간에 넓이가 최대",
          slots: [u, v],
          answer: `$${S}$`,
          figure: shape({
            polygons: [outline],
            lines: [[Pp, Qq]],
            lengths: sidesOf(c, a).reverse(),
            names: [
              [outline[3], "A", "NW"],
              [outline[0], "B", "SW"],
              [outline[1], "C", "SE"],
              [outline[2], "D", "NE"],
              [Pp, "P", "NE"],
              [Qq, "Q", "NE"],
            ],
          }),
          steps: [
            `그림에서 변 $\\overline{\\mathrm{AB}}$의 길이는 $${a}$, 변 $\\overline{\\mathrm{BC}}$의 길이는 $${c}$이다. 출발한 지 $t$초 후 점 $\\mathrm{P}$와 점 $\\mathrm{B}$ 사이의 거리는 $${change(a, -u, "t")}$, 점 $\\mathrm{B}$와 점 $\\mathrm{Q}$ 사이의 거리는 $${kx(v, "t")}$이다.`,
            `점 $\\mathrm{P}$는 $${ratio(a, u)}$초, 점 $\\mathrm{Q}$는 $${ratio(c, v)}$초 만에 도착하므로 $0\\le t\\le ${limit}$이다.`,
            `삼각형의 넓이를 $S(t)$라 하면 $S(t)=\\dfrac{1}{2}\\times ${kx(v, "t")}(${change(a, -u, "t")})=-${lead2}(t-${ratio(a, 2 * u)})^2+${ratio(a * a * v, 8 * u)}$이다.`,
            inside
              ? `그래프가 위로 볼록하고 축 $t=${h}$가 범위에 속하므로 $t=${h}$에서 최댓값 $S(${h})=${S}$를 가진다.`
              : `그래프가 위로 볼록하고 축 $t=${ratio(a, 2 * u)}$가 범위의 오른쪽에 있으므로 $t$의 값이 커지면 넓이도 커진다. 따라서 $t=${T0}$에서 최댓값 $S(${T0})=${S}$를 가진다.`,
          ],
          wrong: split(
            S,
            [
              [2 * S, "삼각형의 넓이를 구할 때 절반으로 나누지 않았다."],
              [
                inside
                  ? ((a - u * T0) * v * T0) / 2 || (a * c) / 2
                  : at(f, h) % 1
                    ? (a * c) / 2
                    : at(f, h),
                "두 점이 멈추는 때를 잘못 정했다.",
              ],
              [
                (a * c) / 4,
                "두 점이 모두 변의 한가운데에 있을 때의 넓이를 구했다.",
              ],
              [
                (a * v * t) / 2,
                "점 P가 움직인 거리를 변의 길이에서 빼지 않았다.",
              ],
              [(a * c) / 2, "직사각형의 넓이의 절반을 답했다."],
              [a * c, "직사각형 전체의 넓이를 답했다."],
              [
                ((a - u * t) * c) / 2,
                "점 Q가 이미 도착한 것으로 보고 밑변의 길이를 정했다.",
              ],
              [t, "넓이가 아니라 걸린 시간을 답했다."],
            ],
            under,
            1,
          ),
        };
      },
      check([u, v], _form, _choices, g) {
        const [a, c] = g.sides;
        need(g.sides.length === 2 && g.names.length === 6);
        const [U, V] = [int(u), int(v)];
        const [pb, bq] = [minus(n(a), scale(T, U)), scale(T, V)];
        const f = times(times(pb, bq), n(1, 2));
        const stop = a * V <= c * U ? q(a, U) : q(c, V);
        const { max } = extremes(f, 0, stop, "t");
        // 점 P가 A에서 움직인 거리로 그림의 시각을 읽는다.
        const s0 = shown((a - onEdge(g.points, 1, 0, a)[0]) / U, 0, stop, [
          max.x,
        ]);
        const [Pp, Qq] = [
          [0, a - U * s0],
          [V * s0, 0],
        ] as const;
        const [B, C, D, A] = corners(0, 0, c, a);
        return withGraph(
          res(max.y, [eq("S(t)", f), eq("t", max.x), n(a, U), n(c, V)]),
          {
            polygons: [corners(0, 0, c, a)],
            lengths: rulers(c, a),
            lines: [[Pp, Qq]],
            dots: [
              { at: A, name: "A" },
              { at: B, name: "B" },
              { at: C, name: "C" },
              { at: D, name: "D" },
              { at: Pp, name: "P" },
              { at: Qq, name: "Q" },
            ],
          },
        );
      },
    }),
    spec({
      key: "group-fare-with-capacity",
      format: "단답형",
      difficulty: "심화하",
      title: "정원이 있는 단체 요금의 총액이 최대가 되는 인원",
      ability: "reasoning",
      plan: "기준 인원을 넘는 사람의 수를 문자로 놓고 정원에서 얻은 범위 안에서 총액을 살핀다.",
      why: "모든 사람의 요금이 함께 내려간다는 뜻과 정원의 제한을 모두 식에 담아야 한다.",
      concepts: [1, 3],
      pre: [MEANING, RANGE],
      prompt: `어느 체험관의 단체 요금은 $@$명까지는 한 명당 $@$원이고, 이 인원을 넘는 인원이 한 명 늘어날 때마다 모든 사람의 한 명당 요금이 $@$원씩 내려간다. 한 번에 $@$명까지 받을 수 있을 때, 요금의 총액이 최대가 되는 인원은 몇 명인지 구하시오.`,
      args: [
        [20, 1000, 20, 60],
        [30, 9000, 100, 50],
        [16, 600, 10, 45],
        [40, 8000, 100, 55],
        [24, 1500, 30, 46],
      ] as [m: number, p: number, d: number, cap: number][],
      make(m: number, p: number, d: number, cap: number) {
        const f = product2(m, 1, p, -d);
        const hi = cap - m;
        const e = ends(f, 0, hi);
        return {
          branch: branchOf(e),
          slots: [m, p, d, cap],
          answer: `$${m + e.maxAt}$`,
          steps: [
            `$${m}$명까지는 인원이 많을수록 총액이 커지므로 $${m}$명 이상일 때를 살핀다. $${m}$명을 넘는 인원을 $x$명이라 하면 $0\\le x\\le ${hi}$이다.`,
            `한 명당 요금은 $(${change(p, -d)})$원이므로 총액을 $S(x)$원이라 하면 $${chainS(`(${m}+x)(${change(p, -d)})`, f)}$이다.`,
            ...compare(f, 0, hi, "S"),
            `따라서 총액이 최대가 되는 인원은 $${m}+${e.maxAt}=${m + e.maxAt}$이고, 이때 한 명당 요금은 $${p - d * e.maxAt}$원이다.`,
          ],
        };
      },
      check([m, p, d, cap]) {
        const f = times(plus(E(m), X), minus(E(p), times(E(d), X)));
        const hi = int(cap) - int(m);
        const { max } = extremes(f, 0, hi);
        need(Number.isInteger(size(max.x)), "인원이 정수가 아닙니다.");
        return res(plus(E(m), max.x), eq("S(x)", f), readings(f, 0, hi, "S"));
      },
    }),
    spec({
      key: "equal-ratio-three-variables",
      format: "단답형",
      difficulty: "심화하",
      title: "비가 같은 세 식으로 이어진 세 실수의 제곱의 합",
      ability: "calculation",
      plan: "서로 같은 세 식의 값을 한 문자로 놓아 세 실수를 모두 그 문자로 나타낸다.",
      why: "세 문자를 한꺼번에 나타낼 새 문자를 스스로 정해야 한다.",
      concepts: [2],
      pre: [MINIMUM, SQUARES],
      prompt: `세 실수 $x$, $y$, $z$가 $x@=\\dfrac{y@}{@}=\\dfrac{z@}{@}$를 만족할 때, $x^2+y^2+z^2$의 최솟값을 구하시오.`,
      args: [
        [1, -1, 2, 5, 3],
        [4, 1, 2, 6, 2],
        [-3, -1, 3, -4, 2],
        [7, 10, 2, 9, 4],
        [-7, -3, 2, -5, 3],
      ] as [a: number, b: number, p: number, c: number, r: number][],
      make(a: number, b: number, p: number, c: number, r: number) {
        const f: Tri = [
          1 + p * p + r * r,
          -2 * (a + p * b + r * c),
          a * a + b * b + c * c,
        ];
        const [h, k] = top(f);
        const parts = [lineT(1, -a, "t"), lineT(p, -b, "t"), lineT(r, -c, "t")];
        const found = [h - a, p * h - b, r * h - c];
        return {
          branch: h > 0 ? "공통인 값이 양수" : "공통인 값이 음수",
          slots: [sgn(a), sgn(b), p, sgn(c), r],
          answer: `$${k}$`,
          steps: [
            `서로 같은 세 식의 값을 $t$라 하면 $x=${parts[0]}$, $y=${parts[1]}$, $z=${parts[2]}$이다. $t$는 모든 실수의 값을 가질 수 있다.`,
            `세 제곱의 합을 $S(t)$라 하면 $S(t)=(${parts[0]})^2+(${parts[1]})^2+(${parts[2]})^2=${squared(f, "t")}$이다.`,
            `그래프가 아래로 볼록하므로 $t=${h}$에서 최솟값 $S(${h})=${k}$를 가진다.`,
            `이때 $x=${found[0]}$, $y=${found[1]}$, $z=${found[2]}$이고, 제곱의 합은 $${found.map((v) => v * v).join("+")}=${k}$이다.`,
          ],
        };
      },
      check([a, b, p, c, r]) {
        const [x, y, z] = [
          minus(T, E(a)),
          minus(times(E(p), T), E(b)),
          minus(times(E(r), T), E(c)),
        ];
        const f = total(power(x, 2), power(y, 2), power(z, 2));
        const t = axis(f, "t");
        return res(low(f, "t"), [
          eq("x", x),
          eq("y", y),
          eq("z", z),
          eq("S(t)", f),
          eq("t", t),
        ]);
      },
    }),
    spec({
      key: "square-and-rectangle-on-segment",
      format: "서술형",
      difficulty: "심화하",
      title: "선분을 나누어 세운 정사각형과 직사각형의 넓이의 합",
      ability: "understanding",
      plan: "나눈 두 부분을 각각 한 변으로 하는 두 도형의 넓이를 더해 제한된 범위에서 살핀다.",
      why: "두 도형의 변의 관계를 식으로 옮기고 최댓값과 최솟값을 모두 구해야 한다.",
      concepts: [1, 3],
      pre: [AREA, RANGE],
      figure: { only: "나누기 전 선분의 길이" },
      prompt: `그림과 같이 선분을 두 부분으로 나누어, 왼쪽 부분을 한 변으로 하는 정사각형과 오른쪽 부분을 가로로 하고 세로의 길이가 가로의 길이의 $@$배인 직사각형을 만들었다. 정사각형의 한 변의 길이가 $@$ 이상 $@$ 이하일 때, 두 도형의 넓이의 합의 최댓값과 최솟값을 각각 구하고, 그 과정을 서술하시오. (단, 그림에 적힌 수는 나누기 전 선분 전체의 길이이다.)`,
      args: [
        [9, 2, 3, 8],
        [8, 3, 2, 5],
        [12, 2, 5, 11],
        [10, 4, 6, 9],
        [12, 3, 10, 11],
      ] as [L: number, m: number, lo: number, hi: number][],
      make(L: number, m: number, lo: number, hi: number) {
        const f: Tri = [1 + m, -2 * m * L, m * L * L];
        const e = ends(f, lo, hi);
        const [where, values] = compare(f, lo, hi, "S", "x", true);
        const x0 = sample(lo, hi, [e.maxAt, e.minAt]);
        return {
          branch: branchOf(e),
          slots: [m, lo, hi],
          answer: both(e.max, e.min),
          figure: shape({
            polygons: [box(x0, x0), box(L - x0, m * (L - x0), x0)],
            lengths: [
              [
                [0, 0],
                [L, 0],
              ],
            ],
          }),
          steps: [
            [
              `그림에서 선분의 길이는 $${L}$이다. 정사각형의 한 변의 길이를 $x$라 하면 직사각형의 가로의 길이는 $${L}-x$, 세로의 길이는 $${m}(${L}-x)$이다.`,
              `직사각형의 가로의 길이는 나타냈으나, 세로의 길이를 한 문자로 나타내지 못했다.`,
              `직사각형의 가로의 길이를 문자로 놓고 범위를 바꾸어 풀어도 된다.`,
              `직사각형의 세로의 길이를 정사각형의 한 변과 같게 두었다.`,
            ],
            `두 넓이의 합을 $S(x)$라 하면 $S(x)=x^2+${m}(${L}-x)^2=${squared(f)}$이고, $${lo}\\le x\\le ${hi}$이다.`,
            where,
            [
              values,
              `양 끝 가운데 한 곳에서의 함숫값만 바르게 구했다.`,
              `축에서 양 끝까지의 거리를 견주어 최댓값을 가지는 곳을 정해도 된다.`,
              `축이 범위에 속하는지 확인하지 않았다.`,
            ],
            `따라서 넓이의 합의 ${both(e.max, e.min)}이다.`,
          ],
        };
      },
      check([m, lo, hi], _form, _choices, g) {
        const L = only(g.sides);
        const rest = minus(n(L), X);
        const f = plus(power(X, 2), times(E(m), power(rest, 2)));
        const [a, b] = [int(lo), int(hi)];
        need(0 < a && b < L);
        const { max, min } = extremes(f, a, b);
        const c = shown(onEdge(g.points, 0, 0, L)[0], a, b, [max.x, min.x]);
        return withGraph(
          res(
            both(int(max.y), int(min.y)),
            [rest, times(E(m), rest)],
            [a, b].map((x) => eq(`S(${x})`, put(f, "x", x))),
          ),
          {
            polygons: [corners(0, 0, c, c), corners(c, 0, L, int(m) * (L - c))],
            lengths: [
              [
                [0, 0],
                [L, 0],
              ],
            ],
          },
        );
      },
    }),
    spec({
      key: "two-bikes-at-crossing",
      format: "서술형",
      difficulty: "심화하",
      title: "수직인 두 도로를 달리는 두 자전거 사이의 가장 짧은 거리",
      ability: "problem_solving",
      plan: "교차점까지 남은 거리로 두 자전거 사이의 거리의 제곱을 시간의 이차함수로 나타낸다.",
      why: "거리 대신 거리의 제곱의 최솟값을 구해도 되는 까닭을 알고 식을 세워야 한다.",
      concepts: [1],
      pre: [MEANING, MINIMUM],
      prompt: `서로 수직으로 만나는 두 직선 도로가 있다. 자전거 $\\mathrm{A}$는 교차점에서 동쪽으로 $@\\,\\mathrm{m}$ 떨어진 곳에서, 자전거 $\\mathrm{B}$는 교차점에서 북쪽으로 $@\\,\\mathrm{m}$ 떨어진 곳에서 동시에 교차점을 향해 출발한다. $\\mathrm{A}$는 매초 $@\\,\\mathrm{m}$, $\\mathrm{B}$는 매초 $@\\,\\mathrm{m}$의 일정한 빠르기로 달리고 교차점을 지난 뒤에도 같은 방향으로 계속 달린다. 두 자전거 사이의 거리가 가장 짧을 때의 거리는 몇 $\\mathrm{m}$인지 구하고, 그 과정을 서술하시오.`,
      args: [
        [20, 10, 3, 4],
        [5, 15, 3, 4],
        [10, 45, 4, 3],
        [40, 20, 6, 8],
        [50, 50, 8, 6],
      ] as [a: number, b: number, u: number, v: number][],
      make(a: number, b: number, u: number, v: number) {
        const f: Tri = [u * u + v * v, -2 * (a * u + b * v), a * a + b * b];
        const [h, k] = top(f);
        const d = Math.sqrt(k);
        const [x, y] = [a - u * h, b - v * h];
        return {
          branch:
            x > 0
              ? "A가 교차점에 닿기 전에 가장 가까움"
              : "A가 교차점을 지난 뒤에 가장 가까움",
          slots: [a, b, u, v],
          answer: `$${d}$`,
          steps: [
            [
              `출발한 지 $t$초 후 교차점을 기준으로 $\\mathrm{A}$의 자리는 동쪽으로 $${change(a, -u, "t")}$, $\\mathrm{B}$의 자리는 북쪽으로 $${change(b, -v, "t")}$이다. 이 값이 음수이면 교차점을 지나 반대쪽에 있다는 뜻이다.`,
              `두 자전거 가운데 하나의 자리만 시간에 대한 일차식으로 바르게 나타냈다.`,
              `교차점에 닿는 때를 기준으로 경우를 나누어 거리를 나타내도 된다.`,
              `움직인 거리를 교차점에서 떨어진 거리로 잘못 보았다.`,
            ],
            `두 도로가 수직이므로 두 자전거 사이의 거리의 제곱을 $f(t)$라 하면 $f(t)=(${change(a, -u, "t")})^2+(${change(b, -v, "t")})^2$이다.`,
            [
              `정리하면 $f(t)=${squared(f, "t")}$이므로 $t=${h}$에서 최솟값 $f(${h})=${k}$를 가진다. $t=${h}$는 $0$ 이상이므로 조건에 맞다.`,
              `거리의 제곱을 전개하여 정리했으나, 완전제곱식으로 고치는 계산이 틀렸다.`,
              `축의 방정식으로 시간을 먼저 구하고 그때의 두 자리를 구해도 된다.`,
              `두 일차식의 제곱을 전개할 때 가운데 항을 빠뜨렸다.`,
            ],
            `거리는 $0$ 이상이므로 거리의 제곱이 가장 작을 때 거리도 가장 짧다. 따라서 가장 짧은 거리는 $\\sqrt{${k}}=${d}$이다.`,
            `이때 두 식의 값은 $${x}$, $${y}$이고, $${wrap(x)}^2+${wrap(y)}^2=${k}$이므로 맞다.`,
          ],
        };
      },
      check([a, b, u, v]) {
        const [x, y] = [
          minus(E(a), times(E(u), T)),
          minus(E(b), times(E(v), T)),
        ];
        const f = plus(power(x, 2), power(y, 2));
        const t = axis(f, "t");
        need(size(t) >= 0);
        return res(
          wholeRoot(int(low(f, "t"))),
          [x, y],
          [eq("f(t)", f), eq("t", t)],
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "statements-on-fixed-sum",
      format: "객관식",
      difficulty: "심화중",
      title: "합이 일정한 두 실수에 대한 명제",
      ability: "reasoning",
      plan: "한 문자를 없앤 완전제곱식으로 명제를 확인하고, 거짓인 명제는 반례로 보인다.",
      why: "실수 전체일 때와 음이 아닐 때를 구별하여 최대와 최소가 있는지까지 따져야 한다.",
      concepts: [2, 3],
      pre: [RANGE, CUBES],
      prompt: boxes.map(
        ([keys]) =>
          `양수 $a$에 대하여 두 실수 $x$, $y$가 $x+y=2a$를 만족한다. <보기>의 설명 가운데 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\n${keys.map((k, i) => `${"ㄱㄴㄷ"[i]}. ${claims[k][0]}`).join("\n")}`,
      ),
      args: [[0], [1], [2], [3], [4]] as [form: number][],
      make(form: number) {
        const [keys, place] = boxes[form];
        const three = keys.map((k) => claims[k]);
        const { answer, wrong } = boxed(three, place);
        return {
          branch: `옳은 것이 ${["하나", "둘", "셋"][three.filter((c) => c[1]).length - 1]}`,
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
        const ok = boxes[form][0].map((k) =>
          [24, 48, 120].every((a) => holds[k](a)),
        );
        return res(["ㄱ", "ㄴ", "ㄷ"].filter((_c, i) => ok[i]).join(", "));
      },
    }),
    spec({
      key: "gap-of-two-real-roots",
      format: "객관식",
      difficulty: "심화중",
      title: "두 실근의 차의 제곱의 최댓값과 최솟값",
      ability: "calculation",
      plan: "근과 계수의 관계로 두 근의 차의 제곱을 문자 k의 이차함수로 나타내고 범위에서 살핀다.",
      why: "근과 계수의 관계, 곱셈 공식의 변형, 제한된 범위의 최대와 최소를 이어야 한다.",
      concepts: [2, 3],
      pre: [VIETA, FORMULA, RANGE],
      prompt: `$@\\le k\\le @$인 실수 $k$에 대하여 이차방정식 $x^2-2kx@=0$의 두 근을 $\\alpha$, $\\beta$라 할 때, $(\\alpha-\\beta)^2$의 최댓값과 최솟값의 합은?`,
      args: [
        [2, -5, -1, 2, 3],
        [-4, -7, -3, 0, 4],
        [6, -12, 0, 2, 4],
        [-2, -3, 0, 3, 3],
        [4, -8, 0, 5, 2],
      ] as [p: number, q: number, lo: number, hi: number, under: number][],
      make(p: number, q0: number, lo: number, hi: number, under: number) {
        const c = P.coef([p, q0], "k");
        const f: Tri = [4, -4 * p, -4 * q0];
        const e = ends(f, lo, hi);
        const v = e.max + e.min;
        return {
          branch: branchOf(e),
          slots: [lo, hi, tail(c)],
          answer: `$${v}$`,
          steps: [
            `근과 계수의 관계에서 $\\alpha+\\beta=2k$, $\\alpha\\beta=${c.tex}$이다.`,
            `$(\\alpha-\\beta)^2=(\\alpha+\\beta)^2-4\\alpha\\beta$이므로 이 값을 $f(k)$라 하면 $f(k)=4k^2-4(${c.tex})=${squared(f, "k")}$이다.`,
            ...compare(f, lo, hi, "f", "k"),
            `따라서 최댓값과 최솟값의 합은 $${e.max}+${e.min}=${v}$이다. 범위에서 $f(k)$의 값이 양수이므로 두 근은 서로 다른 실수이다.`,
          ],
          wrong: split(
            v,
            [
              [at(f, lo) + at(f, hi), "축이 범위에 드는지 살피지 않았다."],
              [e.max - e.min, "두 값의 합이 아니라 차를 구했다."],
              [v / 4, "판별식을 4로 나눈 값을 그대로 썼다."],
              [e.max, "최댓값만 구했다."],
              [
                v + 8 * (p * e.maxAt + q0) + 8 * (p * e.minAt + q0),
                "곱셈 공식의 변형에서 두 근의 곱을 빼지 않고 더했다.",
              ],
              [e.min, "최솟값만 구했다."],
            ],
            under,
          ),
        };
      },
      check([lo, hi, c]) {
        const g = plus(E("x^2-2kx"), E(c));
        // 두 근의 차의 제곱은 축에서의 함숫값의 -4배이다.
        const f = scale(low(g), -4);
        const [a, b] = [int(lo), int(hi)];
        const { max, min } = extremes(f, a, b, "k");
        need(size(min.y) > 0, "실근이 아닙니다.");
        return res(
          plus(max.y, min.y),
          eq("f(k)", f),
          readings(f, a, b, "f", "k"),
        );
      },
    }),
    spec({
      key: "demand-line-from-graph",
      format: "단답형",
      difficulty: "심화중",
      title: "그래프로 주어진 가격과 판매량에서 구하는 하루 이익",
      ability: "problem_solving",
      plan: "그래프의 두 점에서 판매량의 식을 구하고 판매량의 제한을 가격의 범위로 바꾼다.",
      why: "그래프에서 식을 얻고 판매량에 대한 제한을 가격에 대한 범위로 옮겨야 한다.",
      concepts: [1, 3],
      pre: [LINE, PROFIT, RANGE],
      figure: { only: "가격과 하루 판매량의 관계를 나타내는 두 점" },
      prompt: `어떤 상품의 한 개의 가격 $x$(백 원)와 하루 판매량 $y$(개) 사이의 관계가 그림과 같이 직선으로 나타난다. 한 개의 원가가 $@$백 원이고 하루 판매량이 $@$개를 넘지 않도록 가격을 정할 때, 하루 이익의 최댓값을 구하시오. (단, 단위는 백 원이다.)`,
      args: [
        [2, 40, 5, 15, 6, 20],
        [3, 60, 8, 16, 4, 15],
        [1, 30, 10, 24, 8, 16],
        [5, 100, 6, 14, 8, 20],
        [4, 80, 5, 15, 10, 32],
      ] as [
        m: number,
        b: number,
        x1: number,
        x2: number,
        c: number,
        cap: number,
      ][],
      make(
        m: number,
        b: number,
        x1: number,
        x2: number,
        c: number,
        cap: number,
      ) {
        const f = product2(-c, 1, b, -m);
        const [h, k] = top(f);
        const lo = (b - cap) / m;
        const hi = b / m;
        const inside = h >= lo;
        const x = inside ? h : lo;
        const [y1, y2] = [b - m * x1, b - m * x2];
        return {
          branch: inside
            ? "꼭짓점이 가격의 범위에 속함"
            : "꼭짓점이 가격의 범위에 속하지 않음",
          slots: [c, cap],
          answer: `$${at(f, x)}$`,
          figure: plot({
            curves: [{ c: [-m, b], on: [0, hi] }],
            x: [x1, x2],
            y: [y1, y2],
            dots: [
              { at: [x1, y1], guide: "xy" },
              { at: [x2, y2], guide: "xy" },
            ],
          }),
          steps: [
            `그림에서 직선은 두 점 $(${x1}, ${y1})$, $(${x2}, ${y2})$를 지난다. 기울기는 $\\dfrac{${y2}-${y1}}{${x2}-${x1}}=${-m}$이므로 $y=${lineT(-m, b)}$이다.`,
            `하루 판매량은 $0$ 이상 $${cap}$ 이하이므로 $0\\le ${lineT(-m, b)}\\le ${cap}$에서 $${lo}\\le x\\le ${hi}$이다.`,
            `한 개를 팔 때의 이익은 $(x-${c})$백 원이므로 하루 이익을 $S(x)$백 원이라 하면 $${chainS(`(x-${c})(${lineT(-m, b)})`, f)}$이다.`,
            inside
              ? `그래프가 위로 볼록하고 축 $x=${h}$가 범위에 속하므로 $x=${h}$에서 최댓값 $S(${h})=${k}$를 가진다.`
              : `축 $x=${h}$는 범위의 왼쪽에 있으므로 $x$의 값이 커지면 $S(x)$의 값은 작아진다. 따라서 $x=${lo}$에서 최댓값 $S(${lo})=${at(f, lo)}$를 가진다.`,
            `이때 하루 판매량은 $${b - m * x}$개이고, 하루 이익은 $${x - c}\\times ${b - m * x}=${at(f, x)}$이다.`,
          ],
        };
      },
      check([c, cap], _form, _choices, g) {
        const [s, t] = g.marks;
        need(g.marks.length === 2);
        const slope = q(t[1] - s[1], t[0] - s[0]);
        const y = plus(times(rat(slope), minus(X, n(s[0]))), n(s[1]));
        need(size(slope) < 0);
        // 판매량이 정해진 값이 되는 가격
        const price = (v: number) =>
          rat(
            q(v - s[1])
              .div(slope)
              .add(q(s[0])),
          );
        const f = times(minus(X, E(c)), y);
        const [lo, hi] = [price(int(cap)), price(0)];
        const { max } = extremes(f, lo, hi);
        need(
          Number.isInteger(size(put(y, "x", max.x))),
          "판매량이 정수가 아닙니다.",
        );
        return withGraph(
          res(max.y, [
            eq("y", y),
            eq("S(x)", f),
            lo,
            hi,
            eq("x", axis(f)),
            put(y, "x", max.x),
          ]),
          {
            curves: [{ f: y, on: [0, hi] }],
            x: g.x,
            y: g.y,
            dots: [{ at: s }, { at: t }],
          },
        );
      },
    }),
    spec({
      key: "conjugate-condition-minimum",
      format: "단답형",
      difficulty: "심화중",
      title: "켤레복소수로 주어진 조건과 두 복소수의 곱의 최솟값",
      ability: "understanding",
      plan: "복소수를 두 실수로 나타내어 조건을 일차식으로 바꾸고 곱을 한 문자의 이차함수로 쓴다.",
      why: "복소수의 조건을 실수 두 개에 대한 일차식으로 바꾸는 단계가 먼저 필요하다.",
      concepts: [2],
      pre: [CONJ, MINIMUM],
      prompt: `복소수 $z$와 그 켤레복소수 $\\overline{z}$가 $(@)z+(@)\\overline{z}=@$를 만족할 때, $z\\overline{z}$의 최솟값을 구하시오.`,
      args: [
        [2, 5],
        [1, 4],
        [3, 10],
        [-2, -10],
        [-1, 6],
      ] as [m: number, c: number][],
      make(m: number, c: number) {
        const f: Tri = [m * m + 1, 2 * c * m, c * c];
        const [h, k] = top(f);
        const x = c + m * h;
        const w = `1${lead(m)}i`;
        const bar = `1${lead(-m)}i`;
        return {
          branch:
            h > 0 ? "허수부분이 양수일 때 최소" : "허수부분이 음수일 때 최소",
          slots: [w, bar, 2 * c],
          answer: `$${k}$`,
          steps: [
            `$z=x+yi$ ($x$, $y$는 실수)라 하면 $\\overline{z}=x-yi$이다.`,
            `$(${w})(x+yi)$의 실수부분은 $x${lead(-m)}y$이고, $(${bar})(x-yi)$는 이것의 켤레복소수이다. 두 수의 합은 실수부분의 두 배이므로 $2(x${lead(-m)}y)=${2 * c}$이다.`,
            `따라서 $x=${lineT(m, c, "y")}$이고, $z\\overline{z}=x^2+y^2$을 $f(y)$라 하면 $f(y)=(${lineT(m, c, "y")})^2+y^2=${squared(f, "y")}$이다.`,
            `그래프가 아래로 볼록하므로 $y=${h}$에서 최솟값 $f(${h})=${k}$를 가진다.`,
            `이때 $x=${x}$이고, $${wrap(x)}^2+${wrap(h)}^2=${k}$이므로 맞다.`,
          ],
        };
      },
      check([w, bar, s]) {
        const part = (t: string) =>
          [0, 1].map((e) => coef(E(t), "i", e)) as [Sum, Sum];
        const [[a, b], [c, d]] = [part(w), part(bar)];
        need(same(a, c) && same(b, scale(d, -1)), "켤레복소수가 아닙니다.");
        // (a+bi)(x+yi)의 실수부분 ax-by가 s의 절반이다. a는 1이다.
        need(same(a, n(1)));
        const x = plus(times(E(s), n(1, 2)), times(b, Y));
        const f = plus(power(x, 2), power(Y, 2));
        const y = axis(f, "y");
        return res(low(f, "y"), [
          eq("x", x),
          eq("f(y)", f),
          eq("y", y),
          eq("x", put(x, "y", y)),
        ]);
      },
    }),
    spec({
      key: "whole-steps-two-prices",
      format: "서술형",
      difficulty: "심화중",
      title: "정해진 금액씩만 올릴 수 있을 때 판매 금액이 최대인 가격",
      ability: "reasoning",
      plan: "축의 위치가 정수가 아님을 확인하고 축에 가장 가까운 두 정수에서의 값을 견준다.",
      why: "문자가 정수라는 조건 때문에 꼭짓점의 값을 쓸 수 없다는 것을 알아채야 한다.",
      concepts: [1, 3],
      pre: [MEANING, RANGE],
      prompt: [
        `한 장에 $@$원인 입장권이 하루에 $@$장 팔린다. 가격은 $@$원씩만 올릴 수 있고, 한 번 올릴 때마다 하루 판매량이 $@$장씩 줄어든다고 한다. 하루 판매 금액이 최대가 되도록 하는 입장권 한 장의 가격을 모두 구하고, 그 과정을 서술하시오.`,
        `한 장에 $@$원인 입장권이 하루에 $@$장 팔린다. 가격은 $@$원씩만 내릴 수 있고, 한 번 내릴 때마다 하루 판매량이 $@$장씩 늘어난다고 한다. 하루 판매 금액이 최대가 되도록 하는 입장권 한 장의 가격을 모두 구하고, 그 과정을 서술하시오.`,
      ],
      args: [
        [1000, 150, 100, 10, 1],
        [2000, 90, 100, 10, -1],
        [800, 125, 50, 5, 1],
        [2200, 75, 100, 5, -1],
        [900, 155, 50, 5, 1],
      ] as [p: number, c: number, d: number, e: number, way: 1 | -1][],
      make(p: number, c: number, d0: number, e0: number, way: 1 | -1) {
        const [d, e] = [way * d0, way * e0];
        const f = product2(p, d, c, -e);
        const h = -f[1] / (2 * f[0]);
        const [u, v] = [Math.floor(h), Math.ceil(h)];
        const S = at(f, u);
        const lead2 = cf(f[0]);
        const turn = way > 0 ? "올리면" : "내리면";
        const prices = [p + d * u, p + d * v].sort((a, b) => a - b);
        return {
          branch: way > 0 ? "가격을 올릴 때" : "가격을 내릴 때",
          form: way > 0 ? 0 : 1,
          slots: [p, c, d0, e0],
          answer: `$${prices[0]}$원, $${prices[1]}$원`,
          steps: [
            [
              `가격을 $x$번 ${turn} 한 장의 가격은 $(${change(p, d)})$원, 하루 판매량은 $(${change(c, -e)})$장이다. ${way > 0 ? "하루 판매량" : "가격"}은 음수가 될 수 없으므로 $x$는 $0$ 이상 $${way > 0 ? c / e0 : p / d0}$ 이하의 정수이다.`,
              `가격과 판매량은 횟수 $x$로 나타냈으나, $x$가 정수임을 밝히지 않았다.`,
              `바뀐 뒤의 가격을 문자로 놓고 판매량을 나타내도 된다.`,
              `가격이 바뀌는 만큼 판매량도 바뀐다는 것을 식에 넣지 않았다.`,
            ],
            `하루 판매 금액을 $S(x)$원이라 하면 $S(x)=(${change(p, d)})(${change(c, -e)})=${quadT(f)}=${lead2}\\left(x-\\dfrac{${2 * h}}{2}\\right)^2+${f[2] + (f[1] * f[1]) / (-4 * f[0])}$이다.`,
            [
              `축은 $x=\\dfrac{${2 * h}}{2}$이고 이 값은 정수가 아니다. 그래프가 위로 볼록하므로 축에 가장 가까운 정수에서 최댓값을 가지고, $${u}$와 $${v}$는 축에서 같은 거리에 있다.`,
              `축이 정수가 아님은 밝혔으나, 축에서 같은 거리에 있는 정수가 둘임을 밝히지 않았다.`,
              `이웃한 두 횟수의 판매 금액의 차가 양수에서 음수로 바뀌는 곳을 찾아도 된다.`,
              `축의 값을 그대로 횟수로 썼다.`,
            ],
            [
              `두 값을 구하면 $S(${u})=${p + d * u}\\times ${c - e * u}=${S}$, $S(${v})=${p + d * v}\\times ${c - e * v}=${S}$로 서로 같다.`,
              `두 정수 가운데 한 곳에서의 판매 금액만 바르게 구했다.`,
              `축에 대하여 대칭임을 이용하여 두 값이 같음을 설명해도 된다.`,
              `축에 가까운 두 정수를 넣지 않고 축에서의 함숫값을 판매 금액으로 답했다.`,
            ],
            `따라서 구하는 가격은 $${prices[0]}$원과 $${prices[1]}$원이다.`,
          ],
        };
      },
      check([p, c, d, e], form) {
        const way = form ? -1 : 1;
        const price = plus(E(p), scale(times(E(d), X), way));
        const f = times(price, minus(E(c), scale(times(E(e), X), way)));
        const last = Math.floor(form ? int(p) / int(d) : int(c) / int(e));
        // 가능한 횟수를 모두 넣어 가장 큰 값을 찾는다.
        const list = range(0, last).map((x) => int(put(f, "x", x)));
        const best = Math.max(...list);
        const xs = range(0, last).filter((x) => list[x] === best);
        need(xs.length === 2, "최대가 되는 가격이 둘이 아닙니다.");
        const prices = xs
          .map((x) => int(put(price, "x", x)))
          .sort((a, b) => a - b);
        return res(
          prices.map((v) => `$${v}$원`).join(", "),
          [price],
          [axis(f)],
          xs.map((x) => eq(`S(${x})`, best)),
        );
      },
    }),
    spec({
      key: "triangle-in-square",
      format: "서술형",
      difficulty: "심화중",
      title: "정사각형 안에서 두 점이 정하는 삼각형의 넓이의 최솟값",
      ability: "problem_solving",
      plan: "정사각형에서 세 직각삼각형을 빼고, 두 점이 변 위에 있어야 할 조건으로 범위를 정한다.",
      why: "세 직각삼각형의 변을 모두 식으로 나타내고 두 점의 범위도 함께 살펴야 한다.",
      concepts: [1, 3],
      pre: [AREA, RANGE],
      figure: { only: "정사각형의 한 변의 길이" },
      prompt: `그림과 같이 정사각형 $\\mathrm{ABCD}$의 변 $\\overline{\\mathrm{BC}}$ 위의 점 $\\mathrm{P}$와 변 $\\overline{\\mathrm{CD}}$ 위의 점 $\\mathrm{Q}$가 있다. 양수 $x$에 대하여 점 $\\mathrm{P}$는 점 $\\mathrm{B}$에서 $@x$만큼, 점 $\\mathrm{Q}$는 점 $\\mathrm{C}$에서 $@x$만큼 떨어져 있을 때, 삼각형 $\\mathrm{APQ}$의 넓이의 최솟값을 구하고, 그 과정을 서술하시오.`,
      args: [
        [8, 1, 2],
        [32, 1, 4],
        [18, 2, 3],
        [12, 3, 2],
        [20, 2, 2],
      ] as [a: number, j: number, k: number][],
      make(a: number, j: number, k: number) {
        const f: Tri = [(j * k) / 2, (-a * j) / 2, (a * a) / 2];
        const [h, v] = top(f);
        const most = Math.max(j, k);
        const x0 = sample(0, a / most, [h]);
        const outline = box(a, a);
        const [Pp, Qq]: [Pt, Pt] = [
          [j * x0, 0],
          [a, k * x0],
        ];
        const cuts = [
          (a * j * h) / 2,
          ((a - j * h) * k * h) / 2,
          (a * (a - k * h)) / 2,
        ];
        const half = "\\dfrac{1}{2}\\times ";
        return {
          branch: k >= j ? "점 Q가 범위를 정함" : "점 P가 범위를 정함",
          slots: [j, k],
          answer: `$${v}$`,
          figure: shape({
            polygons: [outline, [outline[3], Pp, Qq]],
            lengths: [[outline[0], outline[3]]],
            names: [
              [outline[3], "A", "NW"],
              [outline[0], "B", "SW"],
              [outline[1], "C", "SE"],
              [outline[2], "D", "NE"],
              [Pp, "P", "S"],
              [Qq, "Q", "E"],
            ],
          }),
          steps: [
            `그림에서 정사각형의 한 변의 길이는 $${a}$이다. 두 점이 변 위에 있어야 하므로 $0<x\\le ${ratio(a, most)}$이다.`,
            [
              `삼각형 $\\mathrm{ABP}$의 넓이는 $${half}${a}\\times ${kx(j)}$, 삼각형 $\\mathrm{PCQ}$의 넓이는 $${half}${kx(k)}(${change(a, -j)})$, 삼각형 $\\mathrm{AQD}$의 넓이는 $${half}${a}(${change(a, -k)})$이다.`,
              `세 직각삼각형 가운데 둘의 넓이만 $x$로 바르게 나타냈다.`,
              `사다리꼴 $\\mathrm{ABCQ}$의 넓이에서 두 직각삼각형의 넓이를 빼도 된다.`,
              `두 점이 떨어진 거리를 재는 꼭짓점을 바꾸어 썼다.`,
            ],
            [
              `정사각형의 넓이 $${a * a}$에서 세 넓이를 뺀 것을 $S(x)$라 하면 $S(x)=${squared(f)}$이다.`,
              `정사각형의 넓이에서 세 넓이를 빼는 식은 세웠으나, 정리하거나 완전제곱식으로 고치는 계산이 틀렸다.`,
              `전개한 식에서 축의 방정식을 공식으로 구해도 된다.`,
              `세 삼각형 가운데 하나를 빼지 않았다.`,
            ],
            `그래프가 아래로 볼록하고 축 $x=${h}$가 $0<x\\le ${ratio(a, most)}$에 속하므로 $x=${h}$에서 최솟값 $S(${h})=${v}$를 가진다.`,
            `이때 세 직각삼각형의 넓이는 $${cuts.join("$, $")}$이고, $${a * a}-${cuts.join("-")}=${v}$이다.`,
          ],
        };
      },
      check([j, k], _form, _choices, g) {
        const a = only(g.sides);
        need(g.names.length === 6);
        const [J, K] = [int(j), int(k)];
        const [bp, cq] = [scale(X, J), scale(X, K)];
        // 사다리꼴 ABCQ에서 삼각형 ABP와 PCQ를 뺀다.
        const half = n(1, 2);
        const whole = product(plus(n(a), cq), n(a), half);
        const f = total(
          whole,
          scale(product(n(a), bp, half), -1),
          scale(product(minus(n(a), bp), cq, half), -1),
        );
        const cap = q(a, Math.max(J, K));
        const { min } = extremes(f, 0, cap);
        const x0 = shown(onEdge(g.points, 0, 0, a)[0] / J, 0, cap, [min.x]);
        const [B, C, D, A] = corners(0, 0, a, a);
        const [Pp, Qq] = [
          [J * x0, 0],
          [a, K * x0],
        ] as const;
        return withGraph(
          res(min.y, [product(minus(n(a), bp), cq, half)], [eq("S(x)", f)]),
          {
            polygons: [corners(0, 0, a, a), [A, Pp, Qq]],
            lengths: [[B, A]],
            dots: [
              { at: A, name: "A" },
              { at: B, name: "B" },
              { at: C, name: "C" },
              { at: D, name: "D" },
              { at: Pp, name: "P" },
              { at: Qq, name: "Q" },
            ],
          },
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "cross-term-two-steps",
      format: "객관식",
      difficulty: "심화상",
      title: "두 문자가 곱해진 항이 있는 이차식의 최솟값",
      ability: "reasoning",
      plan: "한 문자에 대한 완전제곱식으로 먼저 고치고 남은 식을 다른 문자의 범위에서 살핀다.",
      why: "한 문자를 고정하고 최솟값을 구한 뒤 다른 문자를 움직이는 두 단계의 판단이 필요하다.",
      concepts: [2, 3],
      pre: [SQUARES, RANGE],
      prompt: `실수 $x$와 $@\\le y\\le @$인 실수 $y$에 대하여 $@$의 최솟값은?`,
      args: [
        [1, 2, 1, 2, -3, 0, 5, 0],
        [-1, 1, 2, 1, 4, 2, 4, 3],
        [2, -1, 1, -1, 2, -3, 1, 2],
        [1, -3, 3, 2, -5, -1, 1, 1],
        [-2, 1, 1, -3, 1, -1, 2, 0],
      ] as [
        j: number,
        e: number,
        A: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        under: number,
      ][],
      make(
        j: number,
        e: number,
        A: number,
        h: number,
        k: number,
        lo: number,
        hi: number,
        under: number,
      ) {
        const G = peak(A, h, k);
        const [yy, y1, c] = [A + j * j, G[1] + 2 * j * e, G[2] + e * e];
        const term = (v: number, tex: string) =>
          !v ? "" : tex ? `${lead(v)}${tex}` : sgn(v);
        const text = `x^2${term(-2 * j, "xy")}${term(yy, "y^2")}${term(-2 * e, "x")}${term(y1, "y")}${term(c, "")}`;
        const r = ends(G, lo, hi);
        const v = r.min;
        const y = r.minAt;
        const shift = P.coef([j, e], "y");
        const inner0 = `x${tail(P.coef([-j, -e], "y"))}`;
        return {
          branch: branchOf(r),
          slots: [lo, hi, text],
          answer: `$${v}$`,
          steps: [
            `$x$에 대한 이차식으로 보고 완전제곱식으로 고치면 주어진 식은 $(${inner0})^2+G(y)$의 꼴이고, 이때 $G(y)=${squared(G, "y")}$이다.`,
            `$y$의 값을 하나로 정하면 $x=${shift.tex}$일 때 제곱의 값이 $0$이 되므로 주어진 식의 최솟값은 $G(y)$이다.`,
            `이제 $${lo}\\le y\\le ${hi}$에서 $G(y)$의 최솟값을 구한다. ${compare(G, lo, hi, "G", "y").join(" ")}`,
            `따라서 $y=${y}$, $x=${j * y + e}$일 때 주어진 식은 최솟값 $${v}$를 가진다.`,
          ],
          wrong: split(
            v,
            [
              [r.inside ? at(G, lo) : k, "축이 범위에 드는지 살피지 않았다."],
              [v + e * e, "완전제곱식을 만들며 더한 수를 빼지 않았다."],
              [r.max, "최솟값이 아니라 최댓값을 구했다."],
              [
                at(G, r.minAt === lo ? hi : lo),
                "범위의 다른 쪽 끝에서의 값을 답했다.",
              ],
              [G[2], "남은 식에서 다른 문자의 값을 0으로 놓은 값을 답했다."],
              [c, "두 문자에 모두 0을 넣은 값을 답했다."],
              [j * y + e, "식의 값이 아니라 문자의 값을 답했다."],
              [v - e * e, "완전제곱식을 만들며 뺄 수를 한 번 더 뺐다."],
            ],
            under,
          ),
        };
      },
      check([lo, hi, f]) {
        const G = low(E(f));
        const [a, b] = [int(lo), int(hi)];
        const { min } = extremes(G, a, b, "y");
        return res(
          min.y,
          [eq("G(y)", G), eq("x", axis(E(f)))],
          readings(G, a, b, "G", "y"),
        );
      },
    }),
    spec({
      key: "board-on-house-wall",
      format: "객관식",
      difficulty: "심화상",
      title: "이등변삼각형을 얹은 벽면 안의 직사각형 게시판",
      ability: "problem_solving",
      plan: "빗변에서 높이를 구하고 닮음으로 게시판의 두 변을 나타낸 뒤 세로의 제한을 범위로 바꾼다.",
      why: "직각삼각형의 변, 닮음, 이차함수의 최대, 범위의 제한을 모두 이어야 한다.",
      concepts: [1, 3],
      pre: [SIMILAR, AREA, RANGE],
      figure: { only: "벽면의 세 변의 길이" },
      prompt: `그림과 같이 직사각형 위에 이등변삼각형을 얹은 모양의 벽면에 직사각형 모양의 게시판을 붙이려고 한다. 게시판의 아랫변은 벽면의 아랫변 위에 있고, 위쪽 두 꼭짓점은 이등변삼각형의 길이가 같은 두 변 위에 하나씩 있다. 게시판의 세로의 길이가 $@$ 이상일 때, 게시판의 넓이의 최댓값은? (단, 그림에 적힌 수는 벽면의 아랫변, 직사각형 부분의 세로, 이등변삼각형의 한 변 전체의 길이이다.)`,
      args: [
        [3, 4, 3, 4, 6, 2],
        [3, 4, 6, 8, 20, 1],
        [4, 3, 4, 6, 7, 2],
        [3, 4, 7, 12, 16, 4],
        [5, 12, 4, 24, 48, 1],
      ] as [
        p: number,
        r: number,
        N: number,
        h: number,
        H: number,
        under: number,
      ][],
      make(
        p: number,
        r: number,
        N: number,
        wall: number,
        H: number,
        under: number,
      ) {
        const [w, slant, roof] = [2 * p * N, Math.hypot(p, r) * N, r * N];
        const f = product2(w, -2 * p, wall, r);
        const [h, k] = top(f);
        const lo = (H - wall) / r;
        const inside = h >= lo;
        const t = inside ? h : lo;
        const v = at(f, t);
        const t0 = sample(lo, N, [t]);
        const [L, R] = [p * t0, w - p * t0];
        return {
          branch: inside
            ? "꼭짓점이 세로의 범위에 속함"
            : "꼭짓점이 세로의 범위에 속하지 않음",
          slots: [H],
          answer: `$${v}$`,
          figure: shape({
            polygons: [
              [
                [0, 0],
                [w, 0],
                [w, wall],
                [w / 2, wall + roof],
                [0, wall],
              ],
              box(R - L, wall + r * t0, L),
            ],
            lengths: [
              ...sidesOf(w, wall),
              [
                [w, wall],
                [w / 2, wall + roof],
              ],
            ],
          }),
          steps: [
            `그림에서 벽면의 직사각형 부분의 세로의 길이는 $${wall}$이고, 이등변삼각형의 밑변의 길이는 $${w}$, 길이가 같은 두 변의 길이는 $${slant}$이다. 밑변의 절반이 $${w / 2}$이므로 높이는 $\\sqrt{${slant}^2-${w / 2}^2}=${roof}$이다.`,
            `$${w / 2}:${roof}=${p}:${r}$이므로 벽면의 옆에서 안쪽으로 $${kx(p, "t")}$만큼 들어가면 이등변삼각형의 변은 $${kx(r, "t")}$만큼 높아진다. 따라서 게시판의 가로의 길이는 $${change(w, -2 * p, "t")}$, 세로의 길이는 $${change(wall, r, "t")}$이다.`,
            `세로의 길이가 $${H}$ 이상이고 가로의 길이가 양수이므로 $${ratio(H - wall, r)}\\le t<${N}$이다.`,
            `게시판의 넓이를 $S(t)$라 하면 $${chainS(`(${change(w, -2 * p, "t")})(${change(wall, r, "t")})`, f, "S", "t")}$이다.`,
            inside
              ? `그래프가 위로 볼록하고 축 $t=${h}$가 범위에 속하므로 $t=${h}$에서 최댓값 $S(${h})=${k}$를 가진다.`
              : `축 $t=${h}$는 범위의 왼쪽에 있으므로 $t$의 값이 커지면 넓이는 작아진다. 따라서 $t=${lo}$에서 최댓값 $S(${lo})=${v}$를 가진다.`,
            `이때 게시판의 두 변의 길이는 $${w - 2 * p * t}$, $${wall + r * t}$이다.`,
          ],
          wrong: split(
            v,
            [
              [
                inside ? w * wall : k,
                inside
                  ? "이등변삼각형 부분을 쓰지 않은 직사각형의 넓이를 구했다."
                  : "세로의 길이의 제한을 살피지 않았다.",
              ],
              [(w - p * t) * (wall + r * t), "가로의 길이에서 한쪽만 뺐다."],
              [(w * roof) / 2, "이등변삼각형의 넓이를 답했다."],
              [
                (w - 2 * p * t) * r * t,
                "세로의 길이에서 벽면의 높이를 빠뜨렸다.",
              ],
              [
                inside ? at(f, lo) : w * wall,
                inside
                  ? "세로의 길이가 가장 짧을 때의 넓이를 답했다."
                  : "이등변삼각형 부분을 쓰지 않은 직사각형의 넓이를 구했다.",
              ],
              [
                w * wall + (w * roof) / 2,
                "게시판이 아니라 벽면 전체의 넓이를 구했다.",
              ],
            ],
            under,
            1,
          ),
        };
      },
      check([H], _form, _choices, g) {
        const [w, wall, slant] = g.sides;
        need(g.sides.length === 3 && w % 2 === 0);
        const roof = wholeRoot(slant * slant - (w / 2) ** 2);
        // 세로의 길이 y로 넓이를 다시 나타낸다. 꼭대기까지 남은 높이와 가로가 비례한다.
        const width = times(minus(n(wall + roof), Y), n(w, roof));
        const f = times(width, Y);
        const [lo, hi] = [int(H), wall + roof];
        need(lo >= wall && lo < hi);
        const { max } = extremes(f, lo, hi, "y");
        // 옆에서 들어간 거리와 올라간 높이의 가장 간단한 비
        const unit = range(1, roof).findLast(
          (d) => roof % d === 0 && (w / 2) % d === 0,
        )!;
        // 게시판의 왼쪽 아래 꼭짓점의 자리에서 그림의 세로의 길이를 구한다.
        const [x0] = onEdge(g.points, 0, 0, w);
        const y0 = shown(wall + (roof * x0) / (w / 2), lo, hi, [max.x]);
        return withGraph(
          res(max.y, [
            n(wall),
            n(roof),
            n(lo),
            n(lo - wall, roof / unit),
            max.x,
            put(width, "y", max.x),
          ]),
          {
            polygons: [
              [
                [0, 0],
                [w, 0],
                [w, wall],
                [w / 2, wall + roof],
                [0, wall],
              ],
              corners(x0, 0, w - x0, y0),
            ],
            lengths: [
              ...rulers(w, wall),
              [
                [w, wall],
                [w / 2, wall + roof],
              ],
            ],
          },
        );
      },
    }),
    spec({
      key: "sum-of-cubes-fixed-sum",
      format: "단답형",
      difficulty: "심화상",
      title: "합이 정해진 두 실수의 세제곱의 합과 곱으로 된 식",
      ability: "reasoning",
      plan: "식을 두 수의 곱에 대한 이차식으로 바꾸고, 두 수의 조건에서 곱의 값의 범위를 구한다.",
      why: "새 문자로 무엇을 놓을지와 그 문자의 범위를 모두 스스로 정해야 한다.",
      concepts: [2, 3],
      pre: [CUBES, RANGE],
      prompt: `음이 아닌 두 실수 $x$, $y$가 $x+y=@$를 만족할 때, $@$의 최댓값과 최솟값의 합을 구하시오.`,
      args: [
        [4, 1, 0],
        [6, 1, 8],
        [4, -1, 18],
        [2, 1, 0],
        [8, 1, 0],
      ] as [s: number, B: number, C: number][],
      make(s: number, B: number, C: number) {
        const f: Tri = [B, C - 3 * s, s ** 3];
        const hi = (s * s) / 4;
        const e = ends(f, 0, hi);
        const square = `${lead(B)}x^2y^2`;
        const other = C ? `${lead(C)}xy` : "";
        const raw = `${s}^3-3\\times ${s}p${lead(B)}p^2${C ? `${lead(C)}p` : ""}`;
        return {
          branch: `${opens(B)}, ${branchOf(e)}`,
          slots: [s, `x^3+y^3${square}${other}`],
          answer: `$${e.max + e.min}$`,
          steps: [
            `두 수의 곱을 $p$로 놓으면 $xy=p$이다. $x^3+y^3=(x+y)^3-3xy(x+y)$이고 $x+y=${s}$이므로, 주어진 식을 $f(p)$라 하면 $f(p)=${raw}=${squared(f, "p")}$이다.`,
            `$y=${s}-x$이고 $x$, $y$가 모두 음이 아니므로 $0\\le x\\le ${s}$이다. 이때 $p=x(${s}-x)=-(x-${s / 2})^2+${hi}$이므로 $0\\le p\\le ${hi}$이다.`,
            ...compare(f, 0, hi, "f", "p"),
            `따라서 최댓값과 최솟값의 합은 $${e.max}+${wrap(e.min)}=${e.max + e.min}$이다.`,
          ],
        };
      },
      check([s, text]) {
        const [sum, given] = [E(s), E(text)];
        const y = minus(sum, X);
        // 곱 p의 이차식 g를 계수에서 만든 뒤, y를 없앤 사차식과 모든 항이 같은지 확인한다.
        const p = E("p");
        const part = (d: number) => coef(coef(given, "x", d), "y", d);
        const g = total(
          times(part(2), power(p, 2)),
          times(minus(part(1), scale(sum, 3)), p),
          power(sum, 3),
        );
        const product0 = times(X, y);
        need(
          same(put(g, "p", product0), put(given, "y", y)),
          "두 수의 곱으로 나타낼 수 없습니다.",
        );
        const range0 = extremes(product0, 0, sum);
        const [lo, hi] = [int(range0.min.y), int(range0.max.y)];
        const { max, min } = extremes(g, lo, hi, "p");
        return res(plus(max.y, min.y), [
          eq("f(p)", g),
          ...readings(g, lo, hi, "f", "p"),
        ]);
      },
    }),
    spec({
      key: "three-variables-two-conditions",
      format: "단답형",
      difficulty: "심화상",
      title: "두 조건을 만족하는 음이 아닌 세 실수의 제곱의 합",
      ability: "reasoning",
      plan: "연립하여 두 문자를 나머지 한 문자로 나타내고 세 문자가 모두 음이 아닌 범위를 구한다.",
      why: "세 문자를 한 문자로 줄이고 세 조건에서 공통인 범위를 찾아야 한다.",
      concepts: [2, 3],
      pre: [SYSTEM, INEQUALITY, RANGE],
      prompt: `음이 아닌 세 실수 $x$, $y$, $z$가 $x+y+z=@$, $x-y+3z=@$를 만족할 때, $x^2+y^2+z^2$의 최댓값과 최솟값의 합을 구하시오.`,
      args: [
        [6, 2],
        [12, 4],
        [18, -2],
        [18, 2],
        [6, 14],
      ] as [s: number, d: number][],
      make(s: number, d: number) {
        const [a, b] = [(s + d) / 2, (s - d) / 2];
        const f: Tri = [6, -4 * a + 2 * b, a * a + b * b];
        const [lo, hi] = [Math.max(0, -b), a / 2];
        const e = ends(f, lo, hi);
        const y = lineT(1, b, "z");
        return {
          branch: b < 0 ? "아래쪽 끝도 조건에서 정해짐" : "아래쪽 끝이 0",
          slots: [s, d],
          answer: `$${e.max + e.min}$`,
          steps: [
            `두 식을 변끼리 더하면 $2x+4z=${s + d}$이므로 $x=${lineT(-2, a, "z")}$이고, 첫째 식에 넣으면 $y=${y}$이다.`,
            `$x$, $y$, $z$가 모두 $0$ 이상이므로 $${lineT(-2, a, "z")}\\ge 0$, $${y}\\ge 0$, $z\\ge 0$이고, 공통인 범위는 $${lo}\\le z\\le ${hi}$이다.`,
            `세 제곱의 합을 $f(z)$라 하면 $f(z)=(${lineT(-2, a, "z")})^2+(${y})^2+z^2=${squared(f, "z")}$이다.`,
            ...compare(f, lo, hi, "f", "z"),
            `따라서 최댓값과 최솟값의 합은 $${e.max}+${e.min}=${e.max + e.min}$이다.`,
          ],
        };
      },
      check([s, d]) {
        const Z = E("z");
        // 둘째 식에서 첫째 식을 빼면 -2y+2z=d-s이다.
        const y = plus(Z, times(minus(E(s), E(d)), n(1, 2)));
        const x = total(E(s), scale(y, -1), scale(Z, -1));
        const f = total(power(x, 2), power(y, 2), power(Z, 2));
        const zero = (g: Sum) => size(put(g, "z", 0)) / -size(coef(g, "z", 1));
        const lo = Math.max(0, zero(y));
        const hi = zero(x);
        need(lo < hi, "세 수가 모두 음이 아닐 수 없습니다.");
        const { max, min } = extremes(f, q(2 * lo, 2), q(2 * hi, 2), "z");
        return res(plus(max.y, min.y), [
          eq("x", x),
          eq("y", y),
          eq("f(z)", f),
          max.y,
          min.y,
        ]);
      },
    }),
    spec({
      key: "tax-in-two-stages",
      format: "서술형",
      difficulty: "심화상",
      title: "판매자의 이익과 세금의 총액을 차례로 최대로 하는 문제",
      ability: "problem_solving",
      plan: "세금을 문자로 둔 채 이익이 최대인 판매량을 구하고, 그 판매량으로 세금의 총액을 나타낸다.",
      why: "변수가 판매량인 이차함수와 세금인 이차함수를 차례로 세워야 한다.",
      concepts: [1, 3],
      pre: [PROFIT, MOVING],
      prompt: [
        `어떤 음료는 $1\\,\\mathrm{L}$ 만드는 데 $@$백 원이 든다. 이 음료를 하루에 $x\\,\\mathrm{L}$ 만들어 모두 팔려면 $1\\,\\mathrm{L}$의 가격을 $(@-x)$백 원으로 정해야 한다. 음료 $1\\,\\mathrm{L}$마다 $a$백 원의 세금을 내야 하고, 판매자는 세금까지 뺀 하루 이익이 최대가 되도록 $x$의 값을 정한다. 하루에 내는 세금의 총액이 최대가 되도록 하는 $a$의 값을 구하고, 그 과정을 서술하시오. (단, $a$는 양수이고 $x$는 양의 실수이다.)`,
        `어떤 음료는 $1\\,\\mathrm{L}$ 만드는 데 $@$백 원이 든다. 이 음료를 하루에 $x\\,\\mathrm{L}$ 만들어 모두 팔려면 $1\\,\\mathrm{L}$의 가격을 $(@-x)$백 원으로 정해야 한다. 음료 $1\\,\\mathrm{L}$마다 $a$백 원의 세금을 내야 하고, 판매자는 세금까지 뺀 하루 이익이 최대가 되도록 $x$의 값을 정한다. 하루에 내는 세금의 총액이 최대일 때의 하루 판매량은 몇 $\\mathrm{L}$인지 구하고, 그 과정을 서술하시오. (단, $a$는 양수이고 $x$는 양의 실수이다.)`,
      ],
      args: [
        [4, 24, 0],
        [6, 30, 1],
        [5, 21, 0],
        [3, 31, 1],
        [8, 40, 0],
      ] as [c: number, M: number, form: number][],
      make(c: number, M: number, form: number) {
        const K = M - c;
        const a = K / 2;
        const x = K / 4;
        const T0 = a * x;
        return {
          branch: form ? "그때의 판매량을 구함" : "1 L의 세금을 구함",
          form,
          slots: [c, M],
          answer: `$${form ? x : a}$`,
          steps: [
            [
              `음료 $1\\,\\mathrm{L}$의 이익은 $(${M}-x)-${c}-a=${K}-a-x$(백 원)이므로 하루 이익을 $f(x)$백 원이라 하면 $f(x)=x(${K}-a-x)=-x^2+(${K}-a)x$이다.`,
              `음료 $1\\,\\mathrm{L}$의 이익은 나타냈으나, 판매량을 곱하여 하루 이익의 식으로 나타내지 못했다.`,
              `판매 금액, 만드는 비용, 세금을 따로 구한 뒤 빼도 된다.`,
              `세금을 한 번만 빼고 판매량을 곱하지 않았다.`,
            ],
            [
              `$a$를 상수로 보면 그래프가 위로 볼록하므로 축 $x=\\dfrac{${K}-a}{2}$에서 이익이 최대이다. 판매량이 양수이어야 하므로 $0<a<${K}$이다.`,
              `이익이 최대인 판매량은 구했으나, 판매량이 양수일 $a$의 값의 범위를 밝히지 않았다.`,
              `완전제곱식으로 고쳐 꼭짓점에서의 판매량을 구해도 된다.`,
              `이익의 최댓값을 판매량으로 잘못 썼다.`,
            ],
            [
              `이때 세금의 총액을 $T(a)$백 원이라 하면 $T(a)=a\\times \\dfrac{${K}-a}{2}=-\\dfrac{1}{2}(a-${a})^2+${T0}$이다.`,
              `세금의 총액을 $a$에 대한 식으로 썼으나, 완전제곱식으로 고치는 계산이 틀렸다.`,
              `$a$와 $${K}-a$의 합이 일정함을 이용하여 곱의 최댓값을 구해도 된다.`,
              `판매량이 세금에 따라 바뀌지 않는다고 생각했다.`,
            ],
            `그래프가 위로 볼록하고 축 $a=${a}$가 $0<a<${K}$에 속하므로 $a=${a}$에서 최댓값 $T(${a})=${T0}$을 가진다.`,
            `이때 판매량은 $${x}\\,\\mathrm{L}$이고 세금의 총액은 $${a}\\times ${x}=${T0}$(백 원)이므로 구하는 ${form ? `판매량은 $${x}\\,\\mathrm{L}$이다` : `값은 $a=${a}$이다`}.`,
          ],
        };
      },
      check([c, M], form) {
        const A = E("a");
        const f = times(
          X,
          total(E(M), scale(X, -1), scale(E(c), -1), scale(A, -1)),
        );
        const x = axis(f);
        const tax = times(A, x);
        const best = inner(tax, 0, int(M) - int(c), "a");
        return res(
          form ? put(x, "a", best.x) : best.x,
          [eq("f(x)", f)],
          [eq("x", x)],
          [eq("T(a)", tax)],
        );
      },
    }),
    spec({
      key: "stretch-rate-from-maximum",
      format: "서술형",
      difficulty: "심화상",
      title: "넓이의 최댓값에서 거꾸로 구하는 늘어나는 비율",
      ability: "reasoning",
      plan: "넓이의 최댓값을 늘어나는 비율로 나타내어 방정식을 풀고 꼭짓점이 범위에 드는 값만 남긴다.",
      why: "비율에 대한 이차방정식을 풀고 최댓값이 실제로 있는지 확인하여 하나를 버려야 한다.",
      concepts: [1, 3],
      pre: [AREA, DISCRIMINANT, RANGE],
      figure: { only: "처음 직사각형의 가로와 세로의 길이" },
      prompt: `그림과 같이 주어진 직사각형의 가로의 길이를 $x$만큼 줄이고 세로의 길이를 $kx$만큼 늘여 새 직사각형을 만든다. 양수 $x$의 값을 바꿀 때 새 직사각형의 넓이의 최댓값이 $@$이다. 양수 $k$의 값을 구하고, 그 과정을 서술하시오.`,
      args: [
        [6, 4, 2],
        [8, 4, 1],
        [5, 3, 3],
        [8, 16, 4],
        [9, 27, 9],
      ] as [a: number, b: number, k: number][],
      make(a: number, b: number, k: number) {
        const M = (a * k + b) ** 2 / (4 * k);
        const full: Tri = [a * a, 2 * a * b - 4 * M, b * b];
        const gcd = (u: number, v: number): number => (v ? gcd(v, u % v) : u);
        const g = full.reduce((u, v) => gcd(u, Math.abs(v)), 0);
        const less = full.map((v) => v / g) as unknown as Tri;
        const [num, den] = [b * b, a * a * k].map(
          (v) => v / gcd(b * b, a * a * k),
        );
        const other = ratio(num, den);
        const one = `(k-${k})(${cf(den)}k-${num})`;
        const outside = ratio(a * num - b * den, 2 * num);
        const h = (a * k - b) / (2 * k);
        const steps = less.map((v) => v / den);
        const front = steps[0] === 1 ? "" : `${steps[0]}`;
        return {
          branch: den === 1 ? "버리는 근이 정수" : "버리는 근이 분수",
          slots: [M],
          answer: `$${k}$`,
          figure: shape({ polygons: [box(a, b)], lengths: sidesOf(a, b) }),
          steps: [
            `그림에서 처음 직사각형의 두 변의 길이는 $${a}$, $${b}$이므로 새 직사각형의 두 변의 길이는 $${a}-x$, $${b}+kx$이고, $0<x<${a}$이다.`,
            [
              `새 직사각형의 넓이를 $S(x)$라 하면 $S(x)=(${a}-x)(${b}+kx)=-kx^2+(${a}k-${b})x+${a * b}$이다.`,
              `두 변의 길이의 곱으로 썼으나, $x$에 대하여 정리하는 계산이 틀렸다.`,
              `새 직사각형의 가로의 길이를 문자로 놓아도 된다.`,
              `늘어난 세로의 길이에서 $k$를 빠뜨렸다.`,
            ],
            `축은 $x=\\dfrac{${a}k-${b}}{2k}$이고, 이때의 함숫값은 $\\dfrac{(${a}k-${b})^2}{4k}+${a * b}=\\dfrac{(${a}k-${b})^2+${4 * a * b}k}{4k}=\\dfrac{(${a}k+${b})^2}{4k}$이다.`,
            [
              `이 값이 $${M}$이므로 $(${a}k+${b})^2=${4 * M}k$이다.`,
              `축에서의 함숫값을 넓이의 최댓값과 같게 놓았으나, 분모를 없애는 계산이 틀렸다.`,
              `$S(x)=${M}$이 중근을 가질 조건을 써도 된다.`,
              `최댓값을 구할 때 이차항의 계수로 나누지 않았다.`,
            ],
            `정리하면 $${quadT(less, "k")}=0$이고 $${front}${one}=0$이므로 $k=${k}$ 또는 $k=${other}$이다.`,
            `축이 $0<x<${a}$에 속해야 넓이의 최댓값이 있다. 축이 음수이면 양수 $x$의 값이 커질수록 넓이는 작아지기만 한다.`,
            [
              `$k=${other}$이면 축이 $x=${outside}$이므로 최댓값이 없고, $k=${k}$이면 축이 $x=${h}$이므로 조건에 맞다.`,
              `두 근 가운데 하나에 대해서만 축이 범위에 속하는지 확인했다.`,
              `최댓값을 가지려면 $${a}k$가 $${b}$보다 커야 함을 먼저 보여도 된다.`,
              `방정식의 두 근을 모두 답으로 썼다.`,
            ],
            `$k=${k}$일 때 두 변의 길이는 $${a - h}$, $${b + k * h}$이고 넓이는 $${a - h}\\times ${b + k * h}=${M}$이므로 구하는 값은 $k=${k}$이다.`,
          ],
        };
      },
      check([M], _form, _choices, g) {
        const [a, b] = g.sides;
        need(g.sides.length === 2);
        const K = E("k");
        // S(x)=M이 중근을 가질 조건: 판별식 (ak-b)^2+4k(ab-M)=0
        const mid = minus(scale(K, a), n(b));
        const D = plus(
          power(mid, 2),
          times(scale(K, 4), minus(n(a * b), E(M))),
        );
        const roots = quadRoots(D, "k");
        const axisAt = (k: Sum) => size(put(mid, "k", k)) / (2 * size(k));
        const good = roots.filter(
          (k) => size(k) > 0 && axisAt(k) > 0 && axisAt(k) < a,
        );
        const bad = only(roots.filter((k) => !good.includes(k)));
        const k = only(good);
        const S = times(minus(n(a), X), plus(n(b), times(K, X)));
        return withGraph(
          res(
            k,
            [eq("S(x)", S)],
            [power(plus(scale(K, a), n(b)), 2)],
            [eq("k", bad), eq("k", k)],
          ),
          { polygons: [corners(0, 0, a, b)], lengths: rulers(a, b) },
        );
      },
    }),
  ],
};
