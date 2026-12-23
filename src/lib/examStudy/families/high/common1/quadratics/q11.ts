/**
 * HC10211 이차방정식과 이차함수의 관계.
 *
 * 좌표평면에서 도형의 길이나 넓이를 구하는 문항은 만들지 않는다(D-100 ⑶). 교점의 x좌표와 식만 다룬다.
 */
import {
  E,
  coef,
  divide,
  eq,
  int,
  isNil,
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
  scale,
  solve,
  times,
  total,
  val,
  type Sum,
} from "../../check";
import { withGraph } from "../../graph";
import { P, lin, sgn, wrap } from "../../mp";
import { plot } from "../../plot";
import { spec, type HighLessonSpecs } from "../../spec";
import { isReal, quadRoots } from "../equations/check";
import { either, ratio } from "../equations/kit";
import { cf } from "../linear";
import {
  X,
  disc,
  lineThrough,
  low,
  meets,
  num,
  size,
  span,
  valueAt,
} from "./check";
import {
  at,
  boxed,
  discT,
  factorT,
  group,
  lead,
  less,
  lineAt,
  lineT,
  meeting,
  peak,
  quadT,
  split,
  termT,
  valueT,
  vertexT,
  type Tri,
} from "./kit";

const DOUBLE = "m3-03-01-c8";
const FACTOR = "m3-03-01-c5";
const FORMULA = "m3-03-02-c1";
const BY_ROOT = "m3-03-01-c7";
const VERTEX = "m3-04-01-c15";
const X_CUT = "m3-04-02-c4";
const Y_CUT = "m3-04-02-c2";
const POINT = "m3-04-02-c7";
const MINIMUM = "m3-04-03-c5";
const SHIFT = "m3-04-01-c16";
const SLOPE = "m2-04-03-c1";
const CROSSING = "m2-04-09-c1";
const LINE = "m2-04-05-c3";
const SYSTEM = "m2-03-02-c3";
const INEQUALITY = "m2-02-02-c3";
const DIVISORS = "m1-01-02-c5";
const DISCRIMINANT = "h1-02-08-c1";
const VIETA = "h1-02-09-c1";
const MAKE = "h1-02-10-c1";
const CONJ = "h1-02-03-c4";
const IDENTITY = "h1-01-07-c1";
const REMAINDER = "h1-01-09-c1";
const CUBES = "h1-01-04-c2";

/** f(x)=x^2-2ax+b에 대한 명제. 참과 거짓, 까닭, 잘못 판단하는 생각 */
const HALF = "$x^2-2ax+b=0$의 판별식을 $D$라 하면 $\\dfrac{D}{4}=a^2-b$이다.";
const claims: readonly (readonly [string, boolean, string, string])[] = [
  [
    "$b$가 음수이면 그래프는 $x$축과 서로 다른 두 점에서 만난다.",
    true,
    `${HALF} $a^2$은 $0$ 이상이고 $-b$는 양수이므로 $\\dfrac{D}{4}$는 양수이다.`,
    "상수항이 음수일 때 판별식의 부호를 살피지 않았다.",
  ],
  [
    "그래프가 $x$축과 만나지 않으면 $b$는 양수이다.",
    true,
    `${HALF} 이 값이 음수이면 $b$는 $a^2$보다 크고, $a^2$은 $0$ 이상이므로 $b$는 양수이다.`,
    "만나지 않을 조건에서 상수항의 부호를 이끌어 내지 못했다.",
  ],
  [
    "$b$가 양수이면 그래프는 $x$축과 만나지 않는다.",
    false,
    "$a=2$, $b=3$이면 $x^2-4x+3=0$의 두 근이 $1$, $3$이므로 그래프는 $x$축과 두 점에서 만난다.",
    "상수항의 부호만으로 만나지 않는다고 판단했다.",
  ],
  [
    "그래프는 직선 $y=b$와 항상 서로 다른 두 점에서 만난다.",
    false,
    "$x^2-2ax+b=b$를 정리하면 $x(x-2a)=0$이다. $a=0$이면 근이 $0$ 하나뿐이므로 한 점에서만 만난다.",
    "두 근이 같아지는 경우를 놓쳤다.",
  ],
  [
    "그래프는 직선 $y=-2ax+b$와 한 점에서만 만난다.",
    true,
    "$x^2-2ax+b=-2ax+b$를 정리하면 $x^2=0$이고, 이 방정식은 중근 $0$을 가진다.",
    "직선의 식과 이차함수의 식을 연립하지 않았다.",
  ],
  [
    "$f(a)$가 음수이면 그래프는 $x$축과 서로 다른 두 점에서 만난다.",
    true,
    `$f(a)=b-a^2$이다. ${HALF} 따라서 $f(a)$가 음수이면 $\\dfrac{D}{4}$는 양수이다.`,
    "꼭짓점의 $y$좌표와 판별식의 관계를 알지 못했다.",
  ],
  [
    "그래프가 $x$축에 접하면 $b$는 $0$ 이상이다.",
    true,
    `${HALF} 접하면 이 값이 $0$이므로 $b=a^2$이고, 실수의 제곱은 $0$ 이상이다.`,
    "접할 조건을 상수항에 대한 식으로 바꾸지 못했다.",
  ],
  [
    "$a$가 양수이면 그래프는 $x$축과 서로 다른 두 점에서 만난다.",
    false,
    "$a=1$, $b=2$이면 $x^2-2x+2=(x-1)^2+1$은 항상 $1$ 이상이므로 그래프는 $x$축과 만나지 않는다.",
    "축의 위치만으로 만나는 점의 개수를 정했다.",
  ],
  [
    "그래프는 직선 $y=b+1$과 항상 서로 다른 두 점에서 만난다.",
    true,
    "$x^2-2ax+b=b+1$을 정리하면 $x^2-2ax-1=0$이다. 이 방정식의 판별식을 $4$로 나눈 값은 $a^2+1$이고, 이 값은 항상 양수이다.",
    "직선과 연립한 방정식의 판별식을 구하지 않았다.",
  ],
  [
    "그래프가 $x$축과 만나면 직선 $y=1$과는 서로 다른 두 점에서 만난다.",
    true,
    `${HALF} 그래프가 $x$축과 만나면 이 값이 $0$ 이상이다. 직선 $y=1$과 연립한 $x^2-2ax+b=1$을 정리하면 $x^2-2ax+b-1=0$이고, 이 방정식의 판별식을 $4$로 나눈 값 $a^2-b+1$은 $1$ 이상이므로 양수이다.`,
    "직선이 위로 옮겨질 때 만나는 점의 개수가 늘어남을 놓쳤다.",
  ],
];
/** 만나는 점의 개수를 직접 세어 본다. */
const points = (a: number, c: number) =>
  Math.sign(a * a - c) + 1; /* x^2-2ax+c */
const holds: readonly ((a: number, b: number) => boolean)[] = [
  (a, b) => b >= 0 || points(a, b) === 2,
  (a, b) => points(a, b) !== 0 || b > 0,
  (a, b) => b <= 0 || points(a, b) === 0,
  (a) => points(a, 0) === 2,
  () => points(0, 0) === 1,
  (a, b) => a * a - 2 * a * a + b >= 0 || points(a, b) === 2,
  (a, b) => points(a, b) !== 1 || b >= 0,
  (a, b) => a <= 0 || points(a, b) === 2,
  (a) => points(a, -1) === 2,
  (a, b) => points(a, b) === 0 || points(a, b - 1) === 2,
];
/** 보기로 쓰는 명제의 차례. 옳은 것의 묶음이 문항마다 다르고, 정답의 자리도 하나씩 다르다. */
const boxes = [
  [2, 0, 7],
  [3, 2, 6],
  [1, 8, 7],
  [3, 5, 4],
  [9, 6, 8],
];

/** 두 근을 이차방정식에서 구하는 문장 */
const rootsOf = (a: number, p: number, r: number, letter = "x") =>
  p === r
    ? `$${factorT(a, p, r, letter)}=0$이므로 $${letter}=${p}$(중근)`
    : `$${factorT(a, p, r, letter)}=0$이므로 ${either(letter, [p, r])}`;
/** 음의 부호가 앞에 오는 이차항의 계수 */
const opens = (a: number) => (a > 0 ? "아래로 볼록" : "위로 볼록");
const coords = (...ps: readonly (readonly [number, number])[]) =>
  ps.map(([x, y]) => `$(${x}, ${y})$`).join(", ");
const half = (v: Sum) => int(v);

export const q11: HighLessonSpecs = {
  lesson: "HC10211",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "constant-touching-x-axis",
      format: "객관식",
      difficulty: "기본",
      title: "x축과 한 점에서만 만나는 이차함수의 상수항",
      ability: "calculation",
      plan: "그래프가 x축과 한 점에서 만날 조건을 판별식의 값이 0인 식으로 바꾼다.",
      why: "판별식에 계수를 넣어 얻은 일차방정식을 한 번 풀면 된다.",
      concepts: [1],
      pre: [DISCRIMINANT, DOUBLE],
      prompt: `이차함수 $y=@x^2@x+k$의 그래프가 $x$축과 한 점에서만 만날 때, 상수 $k$의 값은?`,
      args: [
        [1, -6, 1],
        [2, 8, 3],
        [-1, 4, 2],
        [3, -12, 0],
        [-2, -4, 4],
      ] as [a: number, b: number, under: number][],
      make(a: number, b: number, under: number) {
        const k = (b * b) / (4 * a);
        const h = -b / (2 * a);
        return {
          branch: opens(a),
          slots: [a, lead(b)],
          answer: `$${k}$`,
          steps: [
            `그래프가 $x$축과 한 점에서만 만나면 이차방정식 $${cf(a)}x^2${lead(b)}x+k=0$은 중근을 가진다.`,
            `판별식을 $D$라 하면 $D=${wrap(b)}^2-4\\times ${wrap(a)}\\times k=${b * b}${sgn(-4 * a)}k$이고, 이 값이 $0$이어야 한다.`,
            `$${b * b}${sgn(-4 * a)}k=0$을 풀면 $k=${k}$이다.`,
            `실제로 이 값을 넣으면 $y=${vertexT(a, h, 0)}$이므로 그래프는 $x$축과 점 $(${h}, 0)$에서만 만난다.`,
          ],
          wrong: split(
            k,
            [
              [-k, "판별식에서 $4$배한 항의 부호를 반대로 썼다."],
              [4 * k, "판별식에서 $4$를 곱하지 않았다."],
              [2 * k, "일차항의 계수의 제곱을 $2$로 한 번만 나누었다."],
              [h, "접점의 $x$좌표를 답했다."],
              [(b * b) / 4, "판별식에서 이차항의 계수를 곱하지 않았다."],
              [b * b - 4 * a, "판별식에서 $k$를 곱하지 않고 계산했다."],
            ],
            under,
          ),
        };
      },
      check([a, b]) {
        const f = total(times(E(a), E("x^2")), times(E(b), X), E("k"));
        const [k] = solve([low(f)], ["k"]);
        return res(rat(k), [eq("k", k), eq("D", disc(f))]);
      },
    }),
    spec({
      key: "shifted-roots-from-graph",
      format: "객관식",
      difficulty: "기본",
      title: "그래프에서 읽은 두 근과 평행이동한 방정식",
      ability: "understanding",
      plan: "그래프가 x축과 만나는 점에서 두 근을 읽고 괄호 안의 식이 그 값이 되는 x를 구한다.",
      why: "그래프와 근의 관계를 읽은 뒤 간단한 일차방정식을 두 번 풀면 된다.",
      concepts: [1, 3],
      pre: [X_CUT, SHIFT],
      figure: { only: "그래프가 x축과 만나는 두 점의 x좌표와 y절편" },
      prompt: `이차함수 $y=f(x)$의 그래프가 그림과 같이 $x$축과 두 점에서 만날 때, 이차방정식 $f(x@)=0$의 두 근의 합은?`,
      args: [
        [1, -1, 3, -2, 2],
        [-1, -2, 4, 1, 1],
        [1, 1, 5, 2, 2],
        [-1, -4, 1, -1, 3],
        [1, -6, -1, -4, 2],
      ] as [a: number, p: number, r: number, h: number, under: number][],
      make(a: number, p: number, r: number, h: number, under: number) {
        const v = p + r - 2 * h;
        return {
          branch: h > 0 ? "두 근이 모두 작아짐" : "두 근이 모두 커짐",
          slots: [sgn(h)],
          answer: `$${v}$`,
          figure: plot({
            curves: [{ c: meeting(a, p, r), name: "y=f(x)" }],
            x: [p, r],
            y: [a * p * r],
          }),
          steps: [
            `그림에서 그래프는 $x$좌표가 $${p}$, $${r}$인 두 점에서 $x$축과 만난다. 따라서 $f(x)=0$의 근은 ${either("x", [p, r])}이다.`,
            `$f(x${sgn(h)})=0$이려면 $x${sgn(h)}$의 값이 $${p}$ 또는 $${r}$이어야 한다.`,
            `$x${sgn(h)}=${p}$이면 $x=${p - h}$이고, $x${sgn(h)}=${r}$이면 $x=${r - h}$이다.`,
            `그러므로 두 근의 합은 $${p - h}+${wrap(r - h)}=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [p + r + 2 * h, "더하거나 뺄 수의 부호를 반대로 썼다."],
              [p + r, "괄호 안의 식이 바뀐 것을 생각하지 않았다."],
              [p + r - h, "두 근 가운데 하나만 옮겼다."],
              [(p - h) * (r - h), "두 근의 합이 아니라 곱을 구했다."],
              [p * r, "처음 방정식의 두 근의 곱을 답했다."],
              [r - h, "큰 근만 답했다."],
              [p - h, "작은 근만 답했다."],
            ],
            under,
          ),
        };
      },
      check([h], _form, _choices, g) {
        const [p, r] = g.x;
        const f = span(num(q(only(g.y), p * r)), p, r);
        const [z, w] = meets(put(f, "x", plus(X, E(h))));
        return withGraph(
          res(plus(z, w), [eq("x", p), eq("x", r), eq("x", z), eq("x", w)]),
          { curves: [{ f, name: "y=f(x)" }], x: g.x, y: g.y },
        );
      },
    }),
    spec({
      key: "coefficients-from-x-intercepts",
      format: "단답형",
      difficulty: "기본",
      title: "x축과 만나는 두 점으로 정하는 이차함수의 계수",
      ability: "understanding",
      plan: "x축과 만나는 점의 x좌표가 이차방정식의 근임을 이용하여 근과 계수의 관계를 쓴다.",
      why: "두 근의 합과 곱을 계수에 바로 이어 쓰면 된다.",
      concepts: [1, 3],
      pre: [VIETA, X_CUT],
      prompt: `이차함수 $y=@x^2+ax+b$의 그래프가 $x$축과 만나는 두 점의 $x$좌표가 $@$, $@$일 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
      args: [
        [1, -2, 5],
        [-1, 1, 4],
        [2, -3, 1],
        [-1, -6, 2],
        [1, 3, 4],
      ] as [k: number, p: number, r: number][],
      make(k: number, p: number, r: number) {
        const [, a, b] = meeting(k, p, r);
        const over = (t: string) =>
          k === 1 ? t : k === -1 ? `-${t}` : `\\dfrac{${t}}{${k}}`;
        return {
          branch: opens(k),
          slots: [k, p, r],
          answer: `$${a + b}$`,
          steps: [
            `$x$축과 만나는 점의 $x$좌표는 이차방정식 $${cf(k)}x^2+ax+b=0$의 두 근이다.`,
            `근과 계수의 관계에서 두 근의 합은 $${k === 1 ? "-a" : k === -1 ? "a" : `-${over("a")}`}$이고, 이 값이 $${p}+${wrap(r)}=${p + r}$이므로 $a=${a}$이다.`,
            `두 근의 곱은 $${over("b")}$이고, 이 값이 $${wrap(p)}\\times ${wrap(r)}=${p * r}$이므로 $b=${b}$이다.`,
            `따라서 이차함수는 $y=${quadT([k, a, b])}=${factorT(k, p, r)}$이고, $a+b=${a + b}$이다.`,
          ],
        };
      },
      check([k, p, r]) {
        const f = total(times(E(k), E("x^2")), times(E("a"), X), E("b"));
        const [a, b] = solve(
          [put(f, "x", int(p)), put(f, "x", int(r))],
          ["a", "b"],
        );
        return res(rat(a.add(b)), [eq("a", a), eq("b", b)]);
      },
    }),
    spec({
      key: "extreme-constant-meeting-line",
      format: "단답형",
      difficulty: "기본",
      title: "직선과 만나는 이차함수에서 직선의 상수항의 범위",
      ability: "calculation",
      plan: "두 식을 연립한 이차방정식이 실근을 가질 조건을 상수항에 대한 일차부등식으로 나타낸다.",
      why: "연립하여 얻은 판별식이 0 이상인 일차부등식을 풀면 된다.",
      concepts: [2],
      pre: [DISCRIMINANT, INEQUALITY],
      prompt: [
        `이차함수 $y=@$의 그래프와 직선 $y=@x+k$가 적어도 한 점에서 만나도록 하는 실수 $k$의 최솟값을 구하시오.`,
        `이차함수 $y=@$의 그래프와 직선 $y=@x+k$가 적어도 한 점에서 만나도록 하는 실수 $k$의 최댓값을 구하시오.`,
      ],
      args: [
        [1, -2, 5, 2],
        [-1, 3, 1, 1],
        [2, 1, 3, -3],
        [-1, -4, 2, 2],
        [1, 7, 4, -1],
      ] as [a: number, b: number, c: number, m: number][],
      make(a: number, b: number, c: number, m: number) {
        const B = b - m;
        const v = c - (B * B) / (4 * a);
        const up = a > 0;
        return {
          branch: opens(a),
          form: up ? 0 : 1,
          slots: [quadT([a, b, c]), m],
          answer: `$${v}$`,
          steps: [
            `두 식을 연립하면 $${quadT([a, b, c])}=${cf(m)}x+k$이고, 정리하면 $${quadT([a, B, 0])}+(${less(c, "k")})=0$이다.`,
            `그래프와 직선이 적어도 한 점에서 만나려면 이 이차방정식의 판별식이 $0$ 이상이어야 한다.`,
            `$${wrap(B)}^2-4\\times ${wrap(a)}\\times (${c}-k)\\ge 0$을 정리하면 $${cf(4 * a)}k\\ge ${4 * a * c - B * B}$이다.`,
            up
              ? `양변을 $${4 * a}$로 나누면 $k\\ge ${v}$이므로 $k$의 최솟값은 $${v}$이다.`
              : `양변을 음수 $${4 * a}$로 나누면 부등호의 방향이 바뀌어 $k\\le ${v}$이므로 $k$의 최댓값은 $${v}$이다.`,
            `$k=${v}$일 때에는 직선이 그래프에 접하므로 이 값도 조건을 만족한다.`,
          ],
        };
      },
      check([f, m], form) {
        const g = minus(E(f), times(E(m), X));
        need(
          size(coef(g, "x", 2)) > 0 === !form,
          "최대와 최소가 바뀌었습니다.",
        );
        return res(low(g), n(0));
      },
    }),
    spec({
      key: "judge-position-with-x-axis",
      format: "서술형",
      difficulty: "기본",
      title: "판별식으로 조사하는 x축과의 위치 관계",
      ability: "understanding",
      plan: "판별식의 부호로 만나는 점의 개수를 정하고 이차방정식을 풀어 그 위치를 찾는다.",
      why: "판별식을 계산하여 부호를 읽고 인수분해나 완전제곱식을 한 번 쓰면 된다.",
      concepts: [1, 3],
      pre: [DISCRIMINANT, FACTOR, VERTEX],
      prompt: `이차함수 $y=@$의 그래프와 $x$축의 위치 관계를 판별식으로 조사하고, 만나는 점이 있으면 그 $x$좌표를 모두 구하시오. 그 과정을 서술하시오.`,
      args: [
        [1, -2, 4],
        [2, 3, 3],
        [1, -1, -1, 4],
        [-1, -2, 3],
        [3, 1, 1, 6],
      ] as [a: number, p: number, r: number, k?: number][],
      make(a: number, p: number, r: number, k?: number) {
        const f = k ? peak(a, p, k) : meeting(a, p, r);
        const D = f[1] ** 2 - 4 * a * f[2];
        const answer = k
          ? "만나지 않는다."
          : p === r
            ? `한 점에서 만나고, 그 점의 $x$좌표는 $${p}$`
            : `서로 다른 두 점에서 만나고, 두 점의 $x$좌표는 $${p}$, $${r}$`;
        return {
          branch: k ? "만나지 않음" : p === r ? "접함" : "두 점에서 만남",
          slots: [quadT(f)],
          answer,
          steps: [
            `그래프가 $x$축과 만나는 점의 $x$좌표는 이차방정식 $${quadT(f)}=0$의 실근이다.`,
            [
              `이 이차방정식의 판별식을 $D$라 하면 $D=${discT(f)}$이므로 ${D > 0 ? "$D$는 양수이고, 서로 다른 두 점에서 만난다" : D ? "$D$는 음수이고, 만나는 점이 없다" : "그래프는 $x$축에 접하고, 한 점에서만 만난다"}.`,
              `판별식의 값은 구했으나 그 값의 부호로 만나는 점의 개수를 밝히지 않았다.`,
              `이차함수의 식을 완전제곱식으로 고쳐 꼭짓점의 위치로 판단해도 된다.`,
              `판별식을 계산할 때 상수항의 부호를 잘못 넣었다.`,
            ],
            k
              ? [
                  `실제로 $${quadT(f)}=${vertexT(a, p, k)}$이므로 함숫값은 항상 $${k}$ 이상이다. 따라서 함숫값이 $0$이 되는 $x$가 없어 그래프는 $x$축과 만나지 않는다.`,
                  `완전제곱식으로 고쳤으나 함숫값이 $0$이 될 수 없는 까닭을 밝히지 않았다.`,
                  `그래프를 그려 꼭짓점이 $x$축보다 위에 있음을 보여도 된다.`,
                  `판별식이 음수인데도 근의 공식으로 만나는 점을 구하려 했다.`,
                ]
              : [
                  `좌변을 인수분해하면 ${rootsOf(a, p, r)}이다. 구한 값을 $x$에 대입하면 함숫값이 $0$이 된다.`,
                  p === r
                    ? `좌변을 완전제곱식으로 인수분해했으나 접점의 $x$좌표를 구하지 않았다.`
                    : `좌변을 인수분해했으나 두 근 가운데 하나만 바르게 구했다.`,
                  `근의 공식에 계수를 넣어 근을 구해도 된다.`,
                  `인수분해한 뒤 근의 부호를 바꾸지 않았다.`,
                ],
            k
              ? `완전제곱식에서 꼭짓점의 좌표는 $(${p}, ${k})$이고 그래프는 아래로 볼록하므로, 그래프 전체가 $x$축보다 위에 있다.`
              : `이차함수의 식은 $y=${factorT(a, p, r)}$로 쓸 수 있고, 그래프는 ${opens(a)}한 포물선이다.`,
            k
              ? `판별식으로 얻은 결과와 그래프의 위치가 일치하므로 $x$축과 만나지 않는다.`
              : p === r
                ? `판별식으로 얻은 결과와 근의 개수가 일치하므로 그래프는 점 $(${p}, 0)$에서 $x$축에 접한다.`
                : `판별식으로 얻은 결과와 근의 개수가 일치하므로 그래프는 두 점 $(${p}, 0)$, $(${r}, 0)$에서 $x$축과 만난다.`,
          ],
        };
      },
      check([t]) {
        const f = E(t);
        const D = disc(f);
        const v = size(D);
        if (v < 0) return res("만나지 않는다.", eq("D", D), [low(f), f]);
        const [z, w] = meets(f);
        const [p, r] = [int(z), int(w)];
        return res(
          v
            ? `서로 다른 두 점에서 만나고, 두 점의 $x$좌표는 $${p}$, $${r}$`
            : `한 점에서 만나고, 그 점의 $x$좌표는 $${p}$`,
          eq("D", D),
          [eq("x", p), eq("x", r)],
        );
      },
    }),
    spec({
      key: "coordinates-of-line-intersections",
      format: "서술형",
      difficulty: "기본",
      title: "이차함수의 그래프와 직선의 교점의 좌표",
      ability: "calculation",
      plan: "두 식을 연립한 이차방정식의 근을 구하고 직선의 식에 대입하여 y좌표를 정한다.",
      why: "연립, 인수분해, 대입을 차례로 정확히 하면 된다.",
      concepts: [2, 3],
      pre: [CROSSING, FACTOR],
      prompt: `이차함수 $y=@$의 그래프와 직선 $y=@$의 교점의 좌표를 모두 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, -1, 3, 2, 1],
        [-1, -2, 1, 1, 4],
        [1, 2, 2, -3, 5],
        [2, -3, 1, -1, 2],
        [1, -4, -4, 1, 3],
      ] as [a: number, p: number, r: number, m: number, k: number][],
      make(a: number, p: number, r: number, m: number, k: number) {
        const f = meeting(a, p, r, m, k);
        const [y1, y2] = [m * p + k, m * r + k];
        const both = p !== r;
        return {
          branch: both ? "두 점에서 만남" : "접함",
          slots: [quadT(f), lineT(m, k)],
          answer: both ? coords([p, y1], [r, y2]) : coords([p, y1]),
          steps: [
            `교점에서는 두 함수의 함숫값이 같으므로 $${quadT(f)}=${lineT(m, k)}$이다.`,
            [
              `모든 항을 좌변으로 옮겨 정리하면 $${quadT(meeting(a, p, r))}=0$이고, ${rootsOf(a, p, r)}이다.`,
              `두 식을 연립한 이차방정식은 바르게 세웠으나 그 근을 잘못 구했다.`,
              `근의 공식으로 $x$좌표를 구해도 된다.`,
              `직선의 식을 이항할 때 부호를 바꾸지 않았다.`,
            ],
            [
              both
                ? `$x=${p}$를 직선의 식에 대입하면 $y=${lineAt(m, k, p)}$이고, $x=${r}$를 대입하면 $y=${lineAt(m, k, r)}$이다.`
                : `$x=${p}$를 직선의 식에 대입하면 $y=${lineAt(m, k, p)}$이다.`,
              both
                ? `두 교점의 $y$좌표 가운데 하나만 바르게 구했다.`
                : `$x$좌표를 직선의 식에 대입했으나 $y$좌표를 잘못 계산했다.`,
              `이차함수의 식에 대입하여 $y$좌표를 구해도 된다.`,
              `$x$좌표만 구하고 교점의 좌표를 쓰지 않았다.`,
            ],
            `이차함수의 식에 $x=${p}$를 대입해도 $${valueT(f, p)}$로 같은 값이 나온다.`,
            both
              ? `따라서 교점의 좌표는 ${coords([p, y1], [r, y2])}이다.`
              : `따라서 그래프와 직선은 점 $(${p}, ${y1})$에서 접한다.`,
          ],
        };
      },
      check([f, l]) {
        const xs = [...new Set(meets(E(f), E(l)).map((z) => int(z)))];
        const ys = xs.map((x) => valueAt(E(f), x));
        return res(
          xs.map((x, i) => `$(${x}, ${ys[i]})$`).join(", "),
          xs.map((x) => eq("x", x)),
          ys.map((y) => eq("y", y)),
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "tangent-with-given-slope",
      format: "객관식",
      difficulty: "응용",
      title: "기울기가 주어진 접선의 y절편",
      ability: "problem_solving",
      plan: "y절편을 문자로 둔 직선과 이차함수의 식을 연립하고 중근을 가질 조건을 쓴다.",
      why: "직선의 식을 스스로 세우고 연립한 방정식의 판별식까지 이어야 한다.",
      concepts: [2],
      pre: [DISCRIMINANT, SLOPE, LINE],
      prompt: `기울기가 $@$이고 이차함수 $y=@$의 그래프에 접하는 직선의 $y$절편은?`,
      args: [
        [3, 1, -1, 6, 1],
        [-2, -1, 4, 1, 3],
        [4, 2, 0, 5, 3],
        [-1, 1, 5, 2, 4],
        [5, -1, 1, -3, 2],
      ] as [m: number, a: number, b: number, c: number, under: number][],
      make(m: number, a: number, b: number, c: number, under: number) {
        const B = b - m;
        const v = c - (B * B) / (4 * a);
        const t = -B / (2 * a);
        return {
          branch: opens(a),
          slots: [m, quadT([a, b, c])],
          answer: `$${v}$`,
          steps: [
            `구하는 직선을 $y=${cf(m)}x+n$으로 놓고 이차함수의 식과 연립하면 $${quadT([a, B, 0])}+(${less(c, "n")})=0$이다.`,
            `접하면 이 이차방정식이 중근을 가지므로 $${wrap(B)}^2-4\\times ${wrap(a)}\\times (${less(c, "n")})=0$이다.`,
            `정리하면 $${cf(4 * a)}n=${4 * a * c - B * B}$이므로 $n=${v}$이다.`,
            `이때 두 식을 연립하면 $${factorT(a, t, t)}=0$이 되어 $x$좌표가 $${t}$인 한 점에서만 만난다.`,
          ],
          wrong: split(
            v,
            [
              [2 * c - v, "이항할 때 부호를 바꾸지 않았다."],
              [c, "이차함수의 $y$절편을 그대로 답했다."],
              [c - B * B, "판별식에서 $4$배한 것을 빠뜨렸다."],
              [-v, "$y$절편의 부호를 반대로 썼다."],
              [m * t + v, "$y$절편이 아니라 접점의 $y$좌표를 답했다."],
              [t, "$y$절편이 아니라 접점의 $x$좌표를 답했다."],
            ],
            under,
          ),
        };
      },
      check([m, f]) {
        const g = total(E(f), scale(times(E(m), X), -1), scale(E("n"), -1));
        const [v] = solve([low(g)], ["n"]);
        return res(rat(v), eq("n", v));
      },
    }),
    spec({
      key: "coefficients-from-line-graph",
      format: "객관식",
      difficulty: "응용",
      title: "직선과의 교점이 표시된 그래프에서 정하는 계수",
      ability: "understanding",
      plan: "교점의 x좌표가 연립한 이차방정식의 근임을 이용하여 두 근의 합과 곱을 비교한다.",
      why: "그림에서 근을 읽고 연립한 방정식의 계수와 근의 관계를 정리해야 한다.",
      concepts: [2, 3],
      pre: [VIETA, CROSSING],
      figure: { only: "그래프와 직선이 만나는 두 점의 x좌표" },
      prompt: `이차함수 $y=x^2+ax+b$의 그래프와 직선 $y=@$이 그림과 같이 두 점에서 만날 때, 두 상수 $a$, $b$에 대하여 $a-b$의 값은?`,
      args: [
        [-1, 3, 1, 4, 3],
        [-2, 1, -1, 3, 1],
        [1, 4, 2, 1, 2],
        [-3, 2, 1, 5, 3],
        [-4, -1, -2, -3, 4],
      ] as [p: number, r: number, m: number, k: number, under: number][],
      make(p: number, r: number, m: number, k: number, under: number) {
        const [, a, b] = meeting(1, p, r, m, k);
        const v = a - b;
        return {
          branch: p * r < 0 ? "두 근의 부호가 다름" : "두 근의 부호가 같음",
          slots: [lineT(m, k)],
          answer: `$${v}$`,
          figure: plot({
            curves: [{ c: [1, a, b] }, { c: [m, k] }],
            x: [p, r],
            dots: [
              { at: [p, m * p + k], guide: "x" },
              { at: [r, m * r + k], guide: "x" },
            ],
          }),
          steps: [
            `그림에서 두 교점의 $x$좌표는 $${p}$, $${r}$이다. 이 두 수는 $x^2+ax+b=${lineT(m, k)}$의 근이다.`,
            `모든 항을 좌변으로 옮기면 $x^2+(a${sgn(-m)})x+(b${sgn(-k)})=0$이다.`,
            `두 근의 합은 $-(a${sgn(-m)})=${p}+${wrap(r)}=${p + r}$이므로 $a=${a}$이다.`,
            `두 근의 곱은 $b${sgn(-k)}=${wrap(p)}\\times ${wrap(r)}=${p * r}$이므로 $b=${b}$이다.`,
            `따라서 $a-b=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [
                -p - r - p * r,
                "직선의 식을 연립하지 않고 $x$축과의 교점으로 보았다.",
              ],
              [a + b, "두 상수의 차가 아니라 합을 구했다."],
              [p + r + m - b, "두 근의 합의 부호를 반대로 썼다."],
              [
                a - (p * r - k),
                "직선의 상수항을 이항할 때 부호를 바꾸지 않았다.",
              ],
              [b - a, "두 상수를 빼는 차례를 바꾸었다."],
              [b, "$b$의 값만 답했다."],
              [a, "$a$의 값만 답했다."],
            ],
            under,
          ),
        };
      },
      check([l], _form, _choices, g) {
        const L = E(l);
        const [p, r] = g.x;
        const f = total(E("x^2"), times(E("a"), X), E("b"));
        const [a, b] = solve(
          [p, r].map((v) => put(minus(f, L), "x", v)),
          ["a", "b"],
        );
        const F = put(put(f, "a", rat(a)), "b", rat(b));
        return withGraph(res(rat(a.add(b.neg())), [eq("a", a), eq("b", b)]), {
          curves: [{ f: F }, { f: L }],
          x: g.x,
          dots: [p, r].map((v) => ({ at: [v, put(L, "x", v)] as const })),
        });
      },
    }),
    spec({
      key: "axis-and-root-gap",
      format: "단답형",
      difficulty: "응용",
      title: "축과 두 교점의 x좌표의 차로 정하는 이차함수",
      ability: "problem_solving",
      plan: "축에서 두 교점까지 떨어진 정도가 같음을 이용하여 두 근을 먼저 정한다.",
      why: "그래프의 대칭성으로 두 근을 찾고 이를 계수로 바꾸는 두 단계를 이어야 한다.",
      concepts: [1, 3],
      pre: ["m3-04-01-c12", X_CUT, MAKE],
      prompt: `이차함수 $y=@x^2+ax+b$의 그래프는 축의 방정식이 $x=@$이고, $x$축과 만나는 두 점의 $x$좌표의 차가 $@$이다. 두 상수 $a$, $b$에 대하여 $b-a$의 값을 구하시오.`,
      args: [
        [1, 2, 6],
        [-1, -1, 4],
        [2, 3, 2],
        [1, -4, 10],
        [-2, 1, 8],
      ] as [k: number, h: number, d: number][],
      make(k: number, h: number, d: number) {
        const [p, r] = [h - d / 2, h + d / 2];
        const [, a, b] = meeting(k, p, r);
        return {
          branch: p * r < 0 ? "두 근의 부호가 다름" : "두 근의 부호가 같음",
          slots: [k, h, d],
          answer: `$${b - a}$`,
          steps: [
            `이차함수의 그래프는 축에 대하여 대칭이므로 $x$축과 만나는 두 점의 $x$좌표는 축의 $x$좌표 $${h}$에서 각각 $${d / 2}$만큼 떨어져 있다.`,
            `두 $x$좌표는 $${h}-${d / 2}=${p}$, $${h}+${d / 2}=${r}$이다.`,
            `이차항의 계수가 $${k}$이므로 이차함수의 식은 $y=${factorT(k, p, r)}=${quadT([k, a, b])}$이다.`,
            `계수를 비교하면 $a=${a}$, $b=${b}$이므로 $b-a=${b - a}$이다.`,
          ],
        };
      },
      check([k, h, d]) {
        // 축에서의 조건과 두 근의 차의 제곱으로 다시 구한다.
        const [K, H, gapOf] = [E(k), E(h), E(d)];
        const a = scale(times(K, H), -2);
        const f = total(times(K, E("x^2")), times(a, X), E("b"));
        const [b] = solve(
          [minus(disc(f), times(times(gapOf, gapOf), times(K, K)))],
          ["b"],
        );
        const [z, w] = meets(put(f, "b", rat(b)));
        return res(
          minus(rat(b), a),
          [eq("a", a), eq("b", b)],
          [eq(`${h}-${size(gapOf) / 2}`, z), eq(`${h}+${size(gapOf) / 2}`, w)],
        );
      },
    }),
    spec({
      key: "larger-slope-of-two-tangents",
      format: "단답형",
      difficulty: "응용",
      title: "한 점을 지나는 두 접선의 기울기",
      ability: "calculation",
      plan: "주어진 점을 지나는 직선의 기울기를 문자로 두고 판별식을 기울기에 대한 이차방정식으로 푼다.",
      why: "판별식 자체가 기울기의 이차식이 되므로 이차방정식을 한 번 더 풀어야 한다.",
      concepts: [2],
      pre: [DISCRIMINANT, FACTOR, LINE],
      prompt: `점 $(@, @)$를 지나고 이차함수 $y=@$의 그래프에 접하는 직선은 두 개이다. 두 직선의 기울기 가운데 큰 것을 구하시오.`,
      args: [
        [1, -2, 3, -1, 3],
        [-1, 2, 1, 0, 2],
        [1, 1, -2, -3, 1],
        [2, -4, 1, 0, 2],
        [-1, -3, 4, -2, 4],
      ] as [a: number, b: number, c: number, s: number, t: number][],
      make(a: number, b: number, c: number, s: number, t: number) {
        const f: Tri = [a, b, c];
        const p = (s + t) / 2;
        const y = a * s * t + b * p + c;
        const [m1, m2] = [2 * a * s + b, 2 * a * t + b].sort((u, v) => u - v);
        const D = P.v("m").minus(m1).times(P.v("m").minus(m2));
        const rest = P.v("m")
          .times(p)
          .plus(c - y);
        return {
          branch: opens(a),
          slots: [p, y, quadT(f)],
          answer: `$${m2}$`,
          steps: [
            `기울기를 $m$이라 하면 점 $(${p}, ${y})$를 지나는 직선은 $y=m${lin(p)}${sgn(y)}$이다.`,
            `이차함수의 식과 연립하여 정리하면 $${cf(a)}x^2${termT(less(b, "m"), "x")}${termT(rest.print(["m"]))}=0$이다.`,
            `접하면 판별식 $D$의 값이 $0$이다. $D=(${less(b, "m")})^2-4\\times ${wrap(a)}\\times ${group(rest.print(["m"]))}=${D.print(["m"])}$이다.`,
            `$${factorT(1, m1, m2, "m")}=0$이므로 $m=${m1}$ 또는 $m=${m2}$이다.`,
            `두 값이 서로 다르므로 접선은 두 개이고, 큰 기울기는 $${m2}$이다.`,
          ],
        };
      },
      check([p, y, f]) {
        const line = plus(times(E("m"), minus(X, E(p))), E(y));
        const D = disc(minus(E(f), line));
        const [z, w] = meetsIn(D, "m");
        return res(w, eq("D", D), [eq("m", z), eq("m", w)]);
      },
    }),
    spec({
      key: "root-product-from-vertex-graph",
      format: "서술형",
      difficulty: "응용",
      title: "꼭짓점이 표시된 그래프와 방정식의 두 근의 곱",
      ability: "understanding",
      plan: "꼭짓점과 y절편으로 이차함수의 식을 정한 뒤 근과 계수의 관계를 쓴다.",
      why: "그림에서 식을 세우고 우변의 수까지 이항한 방정식의 근의 곱을 구해야 한다.",
      concepts: [3],
      pre: [VERTEX, Y_CUT, VIETA],
      figure: { only: "꼭짓점의 좌표와 y절편" },
      prompt: `이차함수 $y=f(x)$의 그래프와 그 꼭짓점이 그림과 같이 주어져 있다. 이차방정식 $f(x)=@$의 두 근의 곱을 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, 3, -5, 20],
        [-1, 1, 5, -4],
        [2, -1, 1, 9],
        [-1, -2, 7, -2],
        [1, -3, -4, 12],
      ] as [a: number, h: number, k: number, v: number][],
      make(a: number, h: number, k: number, v: number) {
        const f = peak(a, h, k);
        const c = f[2];
        const w = (c - v) / a;
        return {
          branch: opens(a),
          slots: [v],
          answer: `$${w}$`,
          figure: plot({
            curves: [{ c: f, name: "y=f(x)" }],
            x: [h],
            y: [k, c],
            dots: [{ at: [h, k], guide: "xy" }],
            reach: [[2 * h, c]],
          }),
          steps: [
            `그림에서 꼭짓점의 좌표가 $(${h}, ${k})$이므로 $f(x)=a${h ? `(x${sgn(-h)})^2` : "x^2"}${sgn(k)}$로 놓을 수 있다.`,
            [
              `그래프가 $y$축과 만나는 점의 $y$좌표가 $${c}$이므로 $f(0)=${h * h === 1 ? "" : h * h}a${sgn(k)}=${c}$이고, $a=${a}$이다.`,
              `꼭짓점의 좌표로 식의 꼴은 정했으나 $a$의 값을 잘못 구했다.`,
              `$f(x)=ax^2+bx${sgn(c)}$로 놓고 축과 꼭짓점의 조건으로 계수를 구해도 된다.`,
              `꼭짓점의 $x$좌표의 부호를 식에 그대로 옮겼다.`,
            ],
            `따라서 $f(x)=${vertexT(a, h, k)}=${quadT(f)}$이다.`,
            [
              `$f(x)=${v}$를 정리하면 $${quadT([a, f[1], c - v])}=0$이다. 두 근을 $\\alpha$, $\\beta$라 하면 근과 계수의 관계에서 $\\alpha\\beta=${a === 1 ? w : `\\dfrac{${c - v}}{${a}}=${w}`}$이다.`,
              `우변의 수를 이항하여 방정식은 바르게 정리했으나 두 근의 곱을 잘못 구했다.`,
              `이차방정식을 직접 풀어 두 근을 곱해도 된다.`,
              `우변의 수를 이항하지 않고 $f(x)$의 상수항을 근의 곱으로 답했다.`,
            ],
            `이 방정식의 판별식은 $${wrap(f[1])}^2-4\\times ${wrap(a)}\\times ${wrap(c - v)}=${f[1] ** 2 - 4 * a * (c - v)}$로 양수이므로 두 근은 서로 다른 실수이다.`,
          ],
        };
      },
      check([v], _form, _choices, g) {
        const [h, k] = only(g.marks.filter(([x]) => x !== 0));
        const c = only(g.y.filter((y) => y !== k));
        const move = power(minus(X, n(h)), 2);
        const [a] = solve(
          [minus(put(plus(times(E("a"), move), n(k)), "x", 0), n(c))],
          ["a"],
        );
        const f = plus(times(rat(a), move), n(k));
        const [z, w] = meets(f, E(v));
        return withGraph(
          res(times(z, w), eq("a", a), eq("\\alpha\\beta", times(z, w))),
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
      key: "touching-x-axis-through-point",
      format: "서술형",
      difficulty: "응용",
      title: "한 점을 지나고 x축에 접하는 이차함수",
      ability: "reasoning",
      plan: "x축에 접하는 식을 완전제곱식으로 두고 지나는 점을 대입하여 두 경우를 모두 찾는다.",
      why: "조건을 만족하는 식이 두 개이므로 제곱근의 두 경우를 빠짐없이 따져야 한다.",
      concepts: [1],
      pre: [BY_ROOT, DOUBLE, POINT],
      prompt: `이차함수 $y=@x^2+ax+b$의 그래프가 점 $(@, @)$를 지나고 $x$축에 접할 때, 두 상수 $a$, $b$의 순서쌍 $(a, b)$를 모두 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, 1, 3],
        [-1, -3, 2],
        [1, -2, 4],
        [-1, -1, 5],
        [2, 3, 1],
      ] as [k: number, p: number, r: number][],
      make(k: number, p: number, r: number) {
        const y = k * r * r;
        const hs = [p - r, p + r];
        const pairs = hs.map((h) => [-2 * k * h || 0, k * h * h] as const);
        if (pairs.some(([a, b]) => a === p && b === y))
          throw Error("지나는 점이 정답인 순서쌍과 같습니다.");
        const square = (h: number) => vertexT(k, h, 0);
        return {
          branch: opens(k),
          slots: [k, p, y],
          answer: coords(pairs[0], pairs[1]),
          steps: [
            `그래프가 $x$축에 접하면 꼭짓점이 $x$축 위에 있다. 접점의 $x$좌표를 $h$라 하면 이차함수의 식은 $y=${cf(k)}(x-h)^2$이다.`,
            [
              `점 $(${p}, ${y})$를 지나므로 $${cf(k)}(${p}-h)^2=${y}$이고, $(h${sgn(-p)})^2=${r * r}$이다. 따라서 ${either("h", hs)}이다.`,
              `$h$에 대한 식은 바르게 세웠으나 $h$의 값을 하나만 구했다.`,
              `판별식의 값이 $0$이라는 식과 점의 좌표를 대입한 식을 연립해도 된다.`,
              `주어진 점을 꼭짓점으로 보고 식을 세웠다.`,
            ],
            [
              `$h=${hs[0]}$이면 $y=${square(hs[0])}=${quadT([k, ...pairs[0]])}$이므로 $a=${pairs[0][0]}$, $b=${pairs[0][1]}$이고, $h=${hs[1]}$이면 $y=${square(hs[1])}=${quadT([k, ...pairs[1]])}$이므로 $a=${pairs[1][0]}$, $b=${pairs[1][1]}$이다.`,
              `두 경우 가운데 하나에서만 $a$, $b$의 값을 바르게 구했다.`,
              `$a=${-2 * k}h$, $b=${cf(k)}h^2$을 먼저 구한 뒤 $h$의 값을 넣어도 된다.`,
              `완전제곱식을 전개할 때 일차항의 부호를 잘못 썼다.`,
            ],
            `두 식에 $x=${p}$를 대입하면 모두 $y=${y}$가 되고, 완전제곱식이므로 $x$축에 접한다는 조건도 만족한다.`,
            `$h$의 값이 두 개뿐이므로 구하는 순서쌍 $(a, b)$는 ${coords(pairs[0], pairs[1])}이다.`,
          ],
        };
      },
      check([k, p, y]) {
        const f = total(times(E(k), E("x^2")), times(E("a"), X), E("b"));
        const b = solveFor(minus(put(f, "x", E(p)), E(y)), "b");
        const as = meetsIn(disc(put(f, "b", b)), "a");
        const pairs = as.map((a) => [a, put(b, "a", a)] as const);
        const hs = pairs.map(([a]) => num(val(a).div(val(E(k)).mul(q(-2)))));
        return res(
          pairs.map(([a, c]) => `$(${int(a)}, ${int(c)})$`).join(", "),
          hs.map((h) => eq("h", h)),
          pairs.flatMap(([a, c]) => [eq("a", a), eq("b", c)]),
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "judge-position-statements",
      format: "객관식",
      difficulty: "심화하",
      title: "그래프의 위치 관계에 대한 명제의 참과 거짓",
      ability: "reasoning",
      plan: "연립한 방정식의 판별식을 계수의 식으로 쓰고 부호를 일반적으로 따지며 거짓은 반례로 보인다.",
      why: "수가 아닌 문자 계수로 판별식의 부호를 따지고 거짓인 명제는 반례를 찾아야 한다.",
      concepts: [1, 2],
      pre: [DISCRIMINANT, MINIMUM],
      prompt: boxes.map(
        (keys) =>
          `두 실수 $a$, $b$에 대하여 $f(x)=x^2-2ax+b$라 하자. 이차함수 $y=f(x)$의 그래프에 대한 <보기>의 설명 가운데 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\n${keys.map((k, i) => `${"ㄱㄴㄷ"[i]}. ${claims[k][0]}`).join("\n")}`,
      ),
      args: [[0], [1], [2], [3], [4]] as [form: number][],
      make(form: number) {
        const three = boxes[form].map((k) => claims[k]);
        const ok = three.map((c) => c[1]);
        const { answer, wrong } = boxed(three, form + 1);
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
        const r = range(-20, 20).map((v) => v / 2);
        const ok = boxes[form].map((k) =>
          r.every((a) => r.every((b) => holds[k](a, b))),
        );
        return res(["ㄱ", "ㄴ", "ㄷ"].filter((_c, i) => ok[i]).join(", "));
      },
    }),
    spec({
      key: "difference-function-from-graph",
      format: "객관식",
      difficulty: "심화하",
      title: "그래프와 직선의 차로 이루어진 방정식",
      ability: "problem_solving",
      plan: "두 함수의 차가 교점의 x좌표에서 0이 됨을 이용하여 차의 식을 인수분해된 꼴로 세운다.",
      why: "두 식을 각각 구하지 않고 차를 하나의 이차식으로 보아야 짧게 풀린다.",
      concepts: [2, 3],
      pre: ["h1-01-10-c1", VIETA],
      figure: { only: "그래프와 직선이 만나는 두 점의 좌표" },
      prompt: `이차항의 계수가 $@$인 이차함수 $y=f(x)$의 그래프와 직선 $y=g(x)$가 그림과 같이 두 점에서 만난다. 이차방정식 $f(x)-g(x)=@$의 두 근의 곱은?`,
      args: [
        [1, -2, 3, 1, 4, -4, 2],
        [-1, -1, 4, -1, 6, -6, 3],
        [2, 1, 3, 2, 1, 16, 0],
        [-2, -3, 1, 1, 5, -10, 2],
        [1, -4, -1, -1, 2, -2, 3],
      ] as [
        a: number,
        p: number,
        r: number,
        m: number,
        k: number,
        v: number,
        under: number,
      ][],
      make(
        a: number,
        p: number,
        r: number,
        m: number,
        k: number,
        v: number,
        under: number,
      ) {
        const w = p * r - v / a;
        const [y1, y2] = [m * p + k, m * r + k];
        return {
          branch: opens(a),
          slots: [a, v],
          answer: `$${w}$`,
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
            `그림에서 그래프와 직선은 $x$좌표가 $${p}$, $${r}$인 두 점에서 만나므로 $f(x)-g(x)=0$의 두 근은 $${p}$, $${r}$이다.`,
            `$f(x)-g(x)$는 이차항의 계수가 $${a}$인 이차식이므로 $f(x)-g(x)=${factorT(a, p, r)}=${quadT(meeting(a, p, r))}$이다.`,
            `이 식이 $${v}$일 때의 방정식을 정리하면 $${quadT([a, -a * (p + r), a * p * r - v])}=0$이다.`,
            `근과 계수의 관계에서 두 근의 곱은 $${a === 1 ? w : `\\dfrac{${a * p * r - v}}{${a}}=${w}`}$이다.`,
          ],
          wrong: split(
            w,
            [
              [p * r, "우변의 수를 이항하지 않았다."],
              [p * r + v / a, "우변의 수를 이항할 때 부호를 바꾸지 않았다."],
              [a * p * r - v, "이차항의 계수로 나누지 않았다."],
              [p + r, "두 근의 곱이 아니라 합을 구했다."],
              [-w, "두 근의 곱의 부호를 반대로 썼다."],
              [y1 * y2, "두 교점의 $y$좌표를 곱했다."],
              [v, "우변의 수를 그대로 답했다."],
            ],
            under,
          ),
        };
      },
      check([a, v], _form, _choices, g) {
        const [s, t] = g.marks;
        const L = lineThrough(s, t);
        const f = plus(L, span(E(a), s[0], t[0]));
        const d = minus(f, L);
        const [z, w] = quadRoots(minus(d, E(v)));
        need(isReal(z));
        return withGraph(res(times(z, w), eq("f(x)-g(x)", d)), {
          curves: [
            { f, name: "y=f(x)" },
            { f: L, name: "y=g(x)" },
          ],
          x: g.x,
          y: g.y,
          dots: [{ at: s }, { at: t }],
        });
      },
    }),
    spec({
      key: "common-tangent-of-two-parabolas",
      format: "단답형",
      difficulty: "심화하",
      title: "두 이차함수의 그래프에 모두 접하는 직선",
      ability: "calculation",
      plan: "각 그래프에 접할 조건을 기울기와 y절편의 식으로 쓰고 변끼리 빼어 이차항을 없앤다.",
      why: "문자가 두 개인 두 조건식을 세우고 제곱항을 없애는 과정을 이어야 한다.",
      concepts: [2, 4],
      pre: [DISCRIMINANT, SYSTEM],
      prompt: `직선 $y=mx+n$이 두 이차함수 $y=@$, $y=@$의 그래프에 모두 접할 때, 두 상수 $m$, $n$에 대하여 $m+n$의 값을 구하시오.`,
      args: [
        [1, 1, -1, 2, 1],
        [1, -2, 1, -2, 3],
        [-1, 2, -1, 4, 2],
        [1, 3, 1, 2, -5],
        [-1, 0, 3, -2, 4],
      ] as [a: number, s: number, t: number, m: number, k: number][],
      make(a: number, s: number, t: number, m: number, k: number) {
        const [f, g] = [s, t].map((u) => meeting(a, u, u, m, k));
        const M = P.v("m");
        const N = P.v("n");
        const cond = (h: Tri) =>
          P.num(h[1])
            .minus(M)
            .pow(2)
            .minus(
              P.num(h[2])
                .minus(N)
                .times(4 * a),
            );
        const [F, G] = [cond(f), cond(g)];
        const d = F.minus(G);
        const show = (h: Tri) =>
          `(${less(h[1], "m")})^2-4\\times ${wrap(a)}\\times ${group(less(h[2], "n"))}=0`;
        return {
          branch: opens(a),
          slots: [quadT(f), quadT(g)],
          answer: `$${m + k}$`,
          steps: [
            `첫째 이차함수의 식과 직선의 식을 연립하면 $${quadT([a, 0, 0])}${termT(less(f[1], "m"), "x")}${termT(less(f[2], "n"))}=0$이고, 접하므로 판별식의 값이 $0$이다. 따라서 $${show(f)}$이다.`,
            `둘째 이차함수에서도 같은 방법으로 $${show(g)}$이다.`,
            `두 식을 각각 전개하면 $${F.print(["m", "n"])}=0$, $${G.print(["m", "n"])}=0$이다.`,
            `변끼리 빼면 $m^2$과 $n$이 없어져 $${d.print(["m"])}=0$이므로 $m=${m}$이다.`,
            `이 값을 전개한 식에 넣으면 $n=${k}$이고, $m+n=${m + k}$이다.`,
            `이때 연립한 두 방정식은 각각 $${factorT(a, s, s)}=0$, $${factorT(a, t, t)}=0$이 되어 모두 중근을 가진다.`,
          ],
        };
      },
      check([f, g]) {
        const L = plus(times(E("m"), X), E("n"));
        const [u, v] = [f, g].map((t) => disc(minus(E(t), L)));
        const m = solveFor(minus(u, v), "m");
        const k = solveFor(put(u, "m", m), "n");
        need(isNil(put(put(v, "m", m), "n", k)));
        return res(plus(m, k), [eq("m", m), eq("n", k)]);
      },
    }),
    spec({
      key: "integers-between-two-lines",
      format: "단답형",
      difficulty: "심화하",
      title: "한 직선과는 만나고 다른 직선과는 만나지 않는 이차함수",
      ability: "problem_solving",
      plan: "두 직선에 대한 조건을 각각 상수항의 범위로 바꾸고 함께 만족하는 정수를 센다.",
      why: "부호가 다른 두 판별식 조건을 겹쳐 정수의 개수로 정리해야 한다.",
      concepts: [2],
      pre: [DISCRIMINANT, INEQUALITY, "m2-02-03-c1"],
      prompt: `이차함수 $y=x^2@x+k$의 그래프가 직선 $y=@x$와는 서로 다른 두 점에서 만나고, 직선 $y=@x$와는 만나지 않도록 하는 정수 $k$의 개수를 구하시오.`,
      args: [
        [2, -6, 4],
        [3, -4, 2],
        [-1, 7, 3],
        [-4, 4, -2],
        [5, -2, 3],
      ] as [b: number, m: number, w: number][],
      make(b: number, m: number, w: number) {
        const [U, L] = [(b - m) ** 2, (b - w) ** 2];
        const first = Math.floor(L / 4) + 1;
        const last = Math.ceil(U / 4) - 1;
        return {
          branch: U % 4 || L % 4 ? "경계가 분수" : "경계가 정수",
          slots: [lead(b), m, w],
          answer: `$${last - first + 1}$`,
          steps: [
            `직선 $y=${cf(m)}x$와 연립하면 $x^2${lead(b - m)}x+k=0$이다. 서로 다른 두 점에서 만나려면 $${wrap(b - m)}^2-4k>0$이므로 $k<${ratio(U, 4)}$이다.`,
            `직선 $y=${cf(w)}x$와 연립하면 $x^2${lead(b - w)}x+k=0$이다. 만나지 않으려면 $${wrap(b - w)}^2-4k<0$이므로 $k>${ratio(L, 4)}$이다.`,
            `두 조건을 함께 만족하는 $k$의 범위는 $${ratio(L, 4)}<k<${ratio(U, 4)}$이다.`,
            `이 범위의 정수는 $${first}$부터 $${last}$까지이므로 개수는 $${last}-${first}+1=${last - first + 1}$이다.`,
          ],
        };
      },
      check([b, m, w]) {
        const f = plus(E("x^2"), times(E(b), X));
        const [U, L] = [m, w].map((t) =>
          scale(low(minus(f, times(E(t), X))), -1),
        );
        const hit = range(-200, 200).filter((k) => k > size(L) && k < size(U));
        need(hit.length > 0);
        const joined = [m, w].map((t) =>
          total(f, E("k"), scale(times(E(t), X), -1)),
        );
        return res(hit.length, [U, L, ...joined, n(hit[0]), n(hit.at(-1)!)]);
      },
    }),
    spec({
      key: "every-line-through-inner-point",
      format: "서술형",
      difficulty: "심화하",
      title: "기울기에 관계없이 두 점에서 만나는 직선",
      ability: "reasoning",
      plan: "판별식을 기울기의 완전제곱식으로 고쳐 항상 양수임을 보이고 두 근의 차를 판별식으로 나타낸다.",
      why: "판별식의 부호를 모든 기울기에 대하여 보이고 두 근의 차까지 연결해야 한다.",
      concepts: [2, 3],
      pre: [DISCRIMINANT, MINIMUM, FORMULA],
      prompt: `실수 $m$의 값에 관계없이 이차함수 $y=@$의 그래프와 직선 $y=m(x@)@$이 서로 다른 두 점에서 만남을 보이시오. 또 두 교점의 $x$좌표의 차가 가장 작을 때의 $m$의 값과 그때의 차를 각각 구하고, 그 과정을 서술하시오.`,
      args: [
        [-2, 3, 2, 2],
        [4, 1, -2, 1],
        [1, -5, 1, 3],
        [-3, 6, -1, 2],
        [2, 4, 3, 1],
      ] as [b: number, c: number, p: number, t: number][],
      make(b: number, c: number, p: number, t: number) {
        const f: Tri = [1, b, c];
        const y = at(f, p) + t * t;
        const m0 = b + 2 * p;
        const M = P.v("m");
        const rest = M.times(p).plus(c - y);
        const D = M.minus(m0)
          .pow(2)
          .plus(4 * t * t);
        const square = vertexT(1, m0, 4 * t * t, "m");
        return {
          branch: m0
            ? "가장 작을 때의 기울기가 0이 아님"
            : "가장 작을 때 x축에 평행",
          slots: [quadT(f), sgn(-p), sgn(y)],
          answer: `$m=${m0}$, 두 교점의 $x$좌표의 차는 $${2 * t}$`,
          steps: [
            `두 식을 연립하여 정리하면 $x^2${termT(less(b, "m"), "x")}${termT(rest.print(["m"]))}=0$이다.`,
            [
              `판별식을 $D$라 하면 $D=(${less(b, "m")})^2-4${group(rest.print(["m"]))}=${D.print(["m"])}$이${m0 ? `고, 완전제곱식으로 고치면 $D=${square}$이` : ""}다. $D$는 항상 $${4 * t * t}$ 이상이므로 양수이고, 그래프와 직선은 $m$의 값에 관계없이 서로 다른 두 점에서 만난다.`,
              `판별식을 $m$의 식으로 바르게 정리했으나 그 값이 항상 양수인 까닭을 밝히지 않았다.`,
              `직선이 항상 지나는 점 $(${p}, ${y})$가 그래프의 안쪽에 있음을 이용하여 설명해도 된다.`,
              `몇 개의 $m$의 값만 넣어 보고 항상 만난다고 결론지었다.`,
            ],
            `이차항의 계수가 $1$이므로 근의 공식에서 두 근의 차는 $\\sqrt{D}$이다. 따라서 $D$가 가장 작을 때 두 교점의 $x$좌표의 차도 가장 작다.`,
            [
              `$D$는 $m=${m0}$일 때 가장 작은 값 $${4 * t * t}$를 가지므로, 두 교점의 $x$좌표의 차의 최솟값은 $\\sqrt{${4 * t * t}}=${2 * t}$이다.`,
              `$D$가 가장 작을 때의 $m$의 값은 구했으나 두 교점의 $x$좌표의 차를 구하지 않았다.`,
              `근과 계수의 관계로 두 근의 차의 제곱을 $m$의 식으로 나타내어도 된다.`,
              `판별식의 최솟값을 두 근의 차로 그대로 답했다.`,
            ],
            `실제로 $m=${m0}$을 넣으면 연립한 방정식은 $${quadT([1, b - m0, c - y + m0 * p])}=0$이고, 두 근은 $${p - t}$, $${p + t}$로 그 차가 $${2 * t}$이다.`,
          ],
        };
      },
      check([f, p, y]) {
        const line = plus(times(E("m"), E(`x${p}`)), E(y));
        const D = disc(minus(E(f), line));
        const least = low(D, "m");
        need(size(least) > 0 && size(coef(D, "m", 2)) > 0);
        const m0 = solveFor(minus(coef(D, "m", 1), scale(E("m"), -2)), "m");
        const [z, w] = meets(put(minus(E(f), line), "m", m0));
        return res(
          `$m=${int(m0)}$, 두 교점의 $x$좌표의 차는 $${half(minus(w, z))}$`,
          eq("D", D),
          [eq("m", m0), minus(w, z)],
        );
      },
    }),
    spec({
      key: "tangent-to-graph-with-labeled-cuts",
      format: "서술형",
      difficulty: "심화하",
      title: "그래프에서 식을 정하여 구하는 접선",
      ability: "understanding",
      plan: "세 절편으로 이차함수의 식을 정하고 기울기가 주어진 직선과 접할 조건을 쓴다.",
      why: "그림에서 식을 세우는 일과 접할 조건을 쓰는 일을 모두 해야 한다.",
      concepts: [1, 2],
      pre: [X_CUT, Y_CUT, DISCRIMINANT],
      figure: { only: "x축과 만나는 두 점의 x좌표와 y절편" },
      prompt: `이차함수 $y=f(x)$의 그래프가 그림과 같이 주어져 있다. 이 그래프와 직선 $y=@x+k$가 접할 때, 상수 $k$의 값과 접점의 $x$좌표를 각각 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, -3, 1, 6],
        [-1, -1, 5, -2],
        [2, 1, 3, 8],
        [-1, -4, -2, 4],
        [1, -2, 4, -8],
      ] as [a: number, p: number, r: number, m: number][],
      make(a: number, p: number, r: number, m: number) {
        const f = meeting(a, p, r);
        const B = f[1] - m;
        const t = -B / (2 * a);
        if ([p, r, 0].includes(t))
          throw Error("접점이 그림에 적힌 점과 같습니다.");
        const k = f[2] - a * t * t;
        return {
          branch: opens(a),
          slots: [m],
          answer: `$k=${k}$, 접점의 $x$좌표는 $${t}$`,
          figure: plot({
            curves: [{ c: f, name: "y=f(x)" }],
            x: [p, r],
            y: [f[2]],
          }),
          steps: [
            `그림에서 그래프가 $x$축과 만나는 점의 $x$좌표가 $${p}$, $${r}$이므로 $f(x)=a${factorT(1, p, r)}$로 놓을 수 있다.`,
            [
              `$y$절편이 $${f[2]}$이므로 $f(0)=${cf(p * r)}a=${f[2]}$이고, $a=${a}$이다. 따라서 $f(x)=${quadT(f)}$이다.`,
              `$y$절편으로 $a$의 값은 구했으나 $f(x)$의 식을 잘못 전개했다.`,
              `$f(x)=ax^2+bx${sgn(f[2])}$로 놓고 두 점의 좌표를 대입해도 된다.`,
              a === 1
                ? `$x$절편의 부호를 식에 그대로 옮겼다.`
                : `이차항의 계수를 확인하지 않고 $1$로 두었다.`,
            ],
            `직선의 식과 연립하면 $${quadT([a, B, 0])}+(${less(f[2], "k")})=0$이다.`,
            [
              `접하므로 $${wrap(B)}^2-4\\times ${wrap(a)}\\times (${less(f[2], "k")})=0$이고, 이를 풀면 $k=${k}$이다. 이때 방정식은 $${factorT(a, t, t)}=0$이므로 접점의 $x$좌표는 $x=${t}$이다.`,
              `$k$의 값은 구했으나 접점의 $x$좌표를 구하지 않았다.`,
              `$f(x)${lead(-m)}x$를 완전제곱식으로 고쳐 최댓값 또는 최솟값을 구해도 된다.`,
              `접점의 $x$좌표를 이차함수의 축으로 잘못 보았다.`,
            ],
            `$x=${t}$에서 이차함수와 직선의 함숫값은 모두 $${at(f, t)}$이므로 두 그래프는 이 점에서 만난다.`,
          ],
        };
      },
      check([m], _form, _choices, g) {
        const [p, r] = g.x;
        const c = only(g.y);
        const a = q(c, p * r);
        const f = span(num(a), p, r);
        const d = minus(f, times(E(m), X));
        const k = low(d);
        const [z] = meets(d, k);
        return withGraph(
          res(
            `$k=${int(k)}$, 접점의 $x$좌표는 $${int(z)}$`,
            [eq("a", a), eq("f(x)", f)],
            [eq("k", k), eq("x", z)],
          ),
          { curves: [{ f, name: "y=f(x)" }], x: g.x, y: g.y },
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "roots-of-composed-linear",
      format: "객관식",
      difficulty: "심화중",
      title: "일차식을 대입한 방정식의 두 근의 합과 곱",
      ability: "problem_solving",
      plan: "교점의 x좌표를 두 문자로 두고 새 방정식의 근을 그 문자로 나타내어 곱한다.",
      why: "근을 직접 구할 수 없어 합과 곱만으로 새로운 두 근의 곱을 만들어야 한다.",
      concepts: [1, 3],
      pre: [VIETA, X_CUT, "m1-03-06-c5"],
      prompt: `이차함수 $y=f(x)$의 그래프가 $x$축과 만나는 두 점의 $x$좌표의 합이 $@$, 곱이 $@$이다. 이차방정식 $f(@)=0$의 두 근의 합과 곱을 차례로 $p$, $q$라 할 때, $p+q$의 값은?`,
      args: [
        [6, -7, 2, 1, 1],
        [4, -9, 2, -1, 3],
        [-4, -14, 3, 1, 3],
        [4, 2, -1, 3, 1],
        [10, 5, 2, 3, 2],
      ] as [s: number, t: number, u: number, w: number, under: number][],
      make(s: number, t: number, u: number, w: number, under: number) {
        const top = t - w * s + w * w;
        const P = (s - 2 * w) / u;
        const Q = top / (u * u);
        const v = P + Q;
        const one = (l: string) =>
          u === -1 ? `${w}-${l}` : `\\dfrac{${l}${sgn(-w)}}{${u}}`;
        return {
          branch: u > 0 ? "x의 계수가 양수" : "x의 계수가 음수",
          slots: [s, t, u < 0 ? `${w}-x` : lineT(u, w)],
          answer: `$${v}$`,
          steps: [
            `$x$축과 만나는 두 점의 $x$좌표를 $\\alpha$, $\\beta$라 하면 $\\alpha+\\beta=${s}$, $\\alpha\\beta=${t}$이고, $f(x)=0$의 두 근은 $\\alpha$, $\\beta$이다.`,
            `$f(${u < 0 ? `${w}-x` : lineT(u, w)})=0$이려면 $${u < 0 ? `${w}-x` : lineT(u, w)}$의 값이 $\\alpha$ 또는 $\\beta$이어야 하므로 두 근은 $${one("\\alpha")}$, $${one("\\beta")}$이다.`,
            `두 근의 ${u === -1 ? "곱은" : "곱의 분자는"} $${u === -1 ? `(${w}-\\alpha)(${w}-\\beta)` : `(\\alpha${sgn(-w)})(\\beta${sgn(-w)})`}=\\alpha\\beta${lead(-w)}(\\alpha+\\beta)+${w * w}=${t}${sgn(-w * s)}+${w * w}=${top}$이다.${u === -1 ? ` 따라서 $q=${Q}$이다.` : ""}`,
            u === -1
              ? `두 근의 합은 $(${w}-\\alpha)+(${w}-\\beta)=${2 * w}-(\\alpha+\\beta)=${P}$이므로 $p=${P}$이다.`
              : `분모는 $${u}^2=${u * u}$이므로 두 근의 곱은 $q=\\dfrac{${top}}{${u * u}}=${Q}$이고, 합은 $p=\\dfrac{\\alpha+\\beta${sgn(-2 * w)}}{${u}}=${P}$이다.`,
            `그러므로 $p+q=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [P + top, "두 근의 곱에서 분모의 곱으로 나누지 않았다."],
              [s + t, "처음 방정식의 두 근의 합과 곱을 그대로 더했다."],
              [Q, "두 근의 곱만 답했다."],
              [P - Q, "두 근의 곱의 부호를 반대로 썼다."],
              [P, "두 근의 합만 답했다."],
              [
                (s + 2 * w) / u + (t + w * s + w * w) / (u * u),
                "괄호 안의 식을 풀 때 상수항의 부호를 바꾸지 않았다.",
              ],
              [s + top, "두 근을 $x$의 계수로 나누지 않았다."],
            ],
            under,
          ),
        };
      },
      check([s, t, l]) {
        // 새 방정식을 직접 전개하여 계수에서 곱을 읽는다.
        const f = total(E("x^2"), scale(times(E(s), X), -1), E(t));
        need(size(disc(f)) > 0);
        const g = put(f, "x", E(l));
        const [c, b, a] = [0, 1, 2].map((e) => val(coef(g, "x", e)));
        const [P, Q] = [b.neg().div(a), c.div(a)];
        return res(rat(P.add(Q)), [eq("p", P), eq("q", Q)]);
      },
    }),
    spec({
      key: "count-pairs-missing-line",
      format: "객관식",
      difficulty: "심화중",
      title: "직선과 만나지 않게 하는 계수의 순서쌍의 개수",
      ability: "reasoning",
      plan: "만나지 않을 조건을 두 계수의 대소 관계로 바꾸고 한 계수의 값마다 나누어 센다.",
      why: "판별식으로 얻은 조건에서 가능한 값을 빠짐없이 나누어 세어야 한다.",
      concepts: [2],
      pre: [DISCRIMINANT, "m2-05-01-c4"],
      prompt: `$@$ 이하의 두 자연수 $a$, $b$에 대하여 이차함수 $y=x^2-2ax+b$의 그래프가 직선 $y=@x$와 만나지 않도록 하는 순서쌍 $(a, b)$의 개수는?`,
      args: [
        [6, -4, 2],
        [20, 2, 1],
        [9, -6, 3],
        [30, 4, 0],
        [7, -8, 4],
      ] as [N: number, m: number, under: number][],
      make(N: number, m: number, under: number) {
        const s = m / 2;
        const inside = `a${sgn(s)}`;
        const rows = range(1, N)
          .map((a) => [a, (a + s) ** 2, N - (a + s) ** 2] as const)
          .filter(([, , c]) => c > 0);
        const v = rows.reduce((t, [, , c]) => t + c, 0);
        return {
          branch:
            s < 0 ? "제곱한 값이 줄었다가 늘어남" : "제곱한 값이 계속 늘어남",
          slots: [N, m],
          answer: `$${v}$`,
          steps: [
            `두 식을 연립하면 $x^2-2(${inside})x+b=0$이다.`,
            `판별식을 $D$라 하면 $\\dfrac{D}{4}=(${inside})^2-b$이고, 만나지 않으려면 이 값이 음수이어야 하므로 $b>(${inside})^2$이다.`,
            `$b$는 $${N}$ 이하의 자연수이므로 $(${inside})^2$이 $${N}$보다 작은 $a$만 살피면 된다.`,
            rows
              .map(
                ([a, low2, c]) =>
                  `$a=${a}$이면 $b$는 $${low2}$보다 크고 $${N}$ 이하이므로 $${c}$개`,
              )
              .join(", ") + `이다.`,
            `따라서 순서쌍의 개수는 $${rows.map((r) => r[2]).join("+")}${rows.length > 1 ? `=${v}` : ""}$이다.`,
          ],
          wrong: split(
            v,
            [
              [v + rows.length, "그래프가 직선에 접하는 경우까지 세었다."],
              [v - rows[0][2], "$a$의 값 가운데 하나를 빠뜨렸다."],
              [N * N - v, "만나는 경우의 개수를 답했다."],
              [v - rows.length, "$b$의 값의 개수를 하나씩 적게 세었다."],
              [
                rows.length * N,
                "$a$의 값마다 $b$의 값이 모두 가능하다고 보았다.",
              ],
              [
                rows.reduce((t, [, low2]) => t + low2, 0),
                "부등호의 방향을 반대로 하여 세었다.",
              ],
              [rows.length, "가능한 $a$의 값의 개수만 세었다."],
            ],
            under,
            1,
          ),
        };
      },
      check([N, m]) {
        const top = int(N);
        const f = total(
          E("x^2"),
          scale(times(E("a"), X), -2),
          E("b"),
          scale(times(E(m), X), -1),
        );
        const bottom = low(f);
        const rows = range(1, top).map((a) => {
          const g = put(bottom, "a", a);
          return range(1, top).filter((b) => size(put(g, "b", b)) > 0).length;
        });
        return res(
          rows.reduce((s, c) => s + c, 0),
          rows.filter(Boolean).map((c) => n(c)),
        );
      },
    }),
    spec({
      key: "tangent-from-complex-root",
      format: "단답형",
      difficulty: "심화중",
      title: "허근으로 정한 이차함수에 접하는 직선",
      ability: "problem_solving",
      plan: "실수 계수에서 켤레복소수도 근임을 이용하여 식을 정한 뒤 접할 조건을 쓴다.",
      why: "허근의 성질로 식을 복원하고 다시 직선과의 판별식으로 옮겨야 한다.",
      concepts: [2, 3],
      pre: [CONJ, "h1-02-03-c1", MAKE, DISCRIMINANT],
      idle: {
        slots: [1],
        why: "한 근의 허수부분의 부호만 바꾼 수는 다른 한 근이므로 같은 이차함수를 나타낸다.",
      },
      prompt: `모든 계수가 실수이고 이차항의 계수가 $@$인 이차함수 $y=f(x)$에 대하여 $f(@)=0$이다. 직선 $y=@x+k$가 이 이차함수의 그래프에 접할 때, 상수 $k$의 값을 구하시오.`,
      args: [
        [1, 2, 3, 2],
        [-1, 1, 2, 4],
        [2, -1, 1, -4],
        [1, -3, 2, -2],
        [-1, -2, 1, 6],
      ] as [a: number, p: number, s: number, m: number][],
      make(a: number, p: number, s: number, m: number) {
        const f = peak(a, p, a * s * s);
        const B = f[1] - m;
        const t = -B / (2 * a);
        const k = f[2] - a * t * t;
        const im = s === 1 ? "i" : `${s}i`;
        return {
          branch: opens(a),
          slots: [a, `${p}+${im}`, m],
          answer: `$${k}$`,
          steps: [
            `$f(x)$의 계수가 모두 실수이므로 $${p}+${im}$가 $f(x)=0$의 근이면 켤레복소수 $${p}-${im}$도 근이다.`,
            `두 근의 합은 $${2 * p}$, 곱은 $${wrap(p)}^2+${s}^2=${p * p + s * s}$이므로 $f(x)=${a === 1 ? "" : cf(a)}${a === 1 ? quadT([1, -2 * p, p * p + s * s]) : `(${quadT([1, -2 * p, p * p + s * s])})=${quadT(f)}`}$이다.`,
            `직선의 식과 연립하면 $${quadT([a, B, 0])}+(${less(f[2], "k")})=0$이고, 접하므로 $${wrap(B)}^2-4\\times ${wrap(a)}\\times (${less(f[2], "k")})=0$이다.`,
            `이를 풀면 $k=${k}$이다.`,
            `실제로 이 값을 넣으면 연립한 방정식은 $${factorT(a, t, t)}=0$이 되어 중근 $x=${t}$를 가진다.`,
          ],
        };
      },
      check([a, z, m]) {
        const Z = E(z);
        const im = coef(Z, "i", 1);
        const re = coef(Z, "i", 0);
        const f = times(E(a), plus(power(minus(X, re), 2), times(im, im)));
        const d = minus(f, times(E(m), X));
        const k = low(d);
        const [t] = meets(d, k);
        return res(k, [eq("f(x)", f), eq("k", k), eq("x", t)]);
      },
    }),
    spec({
      key: "sum-of-two-functions-from-graph",
      format: "단답형",
      difficulty: "심화중",
      title: "두 이차함수의 그래프의 교점과 함숫값의 합",
      ability: "understanding",
      plan: "두 교점을 지나는 직선을 기준으로 각 이차함수를 직선과 인수분해된 식의 합으로 나타낸다.",
      why: "공통인 두 점에서 두 식을 한꺼번에 세우고 직선의 식을 매개로 정리해야 한다.",
      concepts: [3, 4],
      pre: [LINE, "h1-01-10-c1", IDENTITY],
      figure: { only: "두 그래프가 만나는 두 점의 좌표" },
      prompt: `이차항의 계수가 각각 $@$, $@$인 두 이차함수 $y=f(x)$, $y=g(x)$의 그래프가 그림과 같이 두 점에서 만난다. $x=@$일 때의 두 함숫값의 합 $f(x)+g(x)$의 값을 구하시오.`,
      args: [
        [1, -2, -1, 2, 1, 2, 4],
        [2, -1, -2, 1, -1, 3, 2],
        [1, -1, -1, 3, 1, 3, 5],
        [3, -1, 1, 3, 1, 1, 5],
        [2, -3, -3, -1, 1, 5, 1],
      ] as [
        a: number,
        c: number,
        p: number,
        r: number,
        m: number,
        k: number,
        t: number,
      ][],
      make(
        a: number,
        c: number,
        p: number,
        r: number,
        m: number,
        k: number,
        t: number,
      ) {
        const [y1, y2] = [m * p + k, m * r + k];
        const base = m * t + k;
        const gapAt = (t - p) * (t - r);
        const [F, G] = [base + a * gapAt, base + c * gapAt];
        return {
          branch: a + c ? "이차항이 남음" : "이차항이 없어짐",
          slots: [a, c, t],
          answer: `$${F + G}$`,
          figure: plot({
            curves: [
              { c: meeting(a, p, r, m, k), name: "y=f(x)" },
              { c: meeting(c, p, r, m, k), name: "y=g(x)" },
            ],
            x: [p, r],
            y: [y1, y2],
            dots: [
              { at: [p, y1], guide: "xy" },
              { at: [r, y2], guide: "xy" },
            ],
          }),
          steps: [
            `그림에서 두 그래프는 두 점 $(${p}, ${y1})$, $(${r}, ${y2})$에서 만난다. 이 두 점을 지나는 직선을 $y=h(x)$라 하면 기울기는 $${ratio(y2 - y1, r - p)}$이고, $h(x)=${lineT(m, k)}$이다.`,
            `$f(x)-h(x)$는 $x=${p}$, $x=${r}$에서 $0$이 되고 이차항의 계수가 $${a}$이므로 $f(x)=${factorT(a, p, r)}+(${lineT(m, k)})$이다.`,
            `같은 방법으로 $g(x)=${factorT(c, p, r)}+(${lineT(m, k)})$이다.`,
            `$x=${t}$를 대입하면 $h(${t})=${base}$이고 $${factorT(1, p, r)}$의 값은 $${gapAt}$이므로 $f(${t})=${F}$, $g(${t})=${G}$이다.`,
            `따라서 두 함숫값의 합은 $${F}+${wrap(G)}=${F + G}$이다.`,
          ],
        };
      },
      check([a, c, t], _form, _choices, g) {
        const [s, u] = g.marks;
        const L = lineThrough(s, u);
        const [f, h] = [a, c].map((k) => plus(L, span(E(k), s[0], u[0])));
        const v = int(t);
        const values = [f, h].map((k) => put(k, "x", v));
        return withGraph(
          res(plus(values[0], values[1]), [
            eq("h(x)", L),
            eq(`f(${v})`, values[0]),
            eq(`g(${v})`, values[1]),
          ]),
          {
            curves: [
              { f, name: "y=f(x)" },
              { f: h, name: "y=g(x)" },
            ],
            x: g.x,
            y: g.y,
            dots: [{ at: s }, { at: u }],
          },
        );
      },
    }),
    spec({
      key: "parabola-touching-two-lines",
      format: "서술형",
      difficulty: "심화중",
      title: "두 직선에 모두 접하는 이차함수의 두 계수",
      ability: "calculation",
      plan: "두 직선에 접할 조건을 각각 판별식으로 쓰고 두 식의 차에서 한 계수를 먼저 구한다.",
      why: "미지수가 두 개인 이차의 조건식 둘을 연립하여 풀고 결과를 확인해야 한다.",
      concepts: [2],
      pre: [DISCRIMINANT, SYSTEM, "m3-02-01-c4"],
      prompt: `이차함수 $y=@x^2+ax+b$의 그래프가 두 직선 $y=@$, $y=@$에 모두 접할 때, 두 상수 $a$, $b$의 값을 각각 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, -2, 5, 1, 3],
        [-1, 4, 1, -1, 2],
        [1, 3, 4, -2, 1],
        [-1, -2, 3, 1, -3],
        [1, 1, 6, 2, -1],
      ] as [k: number, a: number, b: number, s: number, t: number][],
      make(k: number, a: number, b: number, s: number, t: number) {
        const lines = [s, t].map(
          (u) => [a + 2 * k * u, b - k * u * u] as const,
        );
        const [A, B] = [P.v("a"), P.v("b")];
        const cond = ([m, c]: readonly [number, number]) =>
          A.minus(m)
            .pow(2)
            .minus(B.minus(c).times(4 * k));
        const [F, G] = lines.map(cond);
        const d = F.minus(G);
        const show = ([m, c]: readonly [number, number]) =>
          `${group(`a${sgn(-m)}`)}^2${sgn(-4 * k)}${group(`b${sgn(-c)}`)}=0`;
        return {
          branch: opens(k),
          slots: [k, lineT(...lines[0]), lineT(...lines[1])],
          answer: `$a=${a}$, $b=${b}$`,
          steps: [
            `첫째 직선과 연립한 방정식 $${cf(k)}x^2${termT(`a${sgn(-lines[0][0])}`, "x")}${termT(`b${sgn(-lines[0][1])}`)}=0$이 중근을 가지므로 $${show(lines[0])}$이다.`,
            [
              `둘째 직선에서도 같은 방법으로 $${show(lines[1])}$이다. 두 식을 전개하여 변끼리 빼면 $${d.print(["a", "b"])}=0$이고, $a=${a}$이다.`,
              `두 직선에 접할 조건은 모두 세웠으나 $a$의 값을 구하지 못했다.`,
              `두 접점의 $x$좌표를 문자로 두고 연립한 식을 완전제곱식과 비교해도 된다.`,
              `두 식을 뺄 때 상수항의 부호를 잘못 계산했다.`,
            ],
            [
              `$a=${a}$를 첫째 식에 넣으면 $${wrap(a - lines[0][0])}^2${sgn(-4 * k)}${group(`b${sgn(-lines[0][1])}`)}=0$이므로 $b=${b}$이다.`,
              `구한 $a$의 값을 접할 조건에 대입했으나 $b$의 값을 잘못 구했다.`,
              `둘째 식에 대입하여 $b$의 값을 구해도 된다.`,
              `한 직선에만 접하는지 확인하고 다른 직선은 확인하지 않았다.`,
            ],
            `$a$에 대한 일차방정식의 해가 하나이고 그에 따라 $b$의 값도 하나로 정해지므로 다른 해는 없다.`,
            `이때 이차함수 $y=${quadT([k, a, b])}$와 두 직선을 각각 연립하면 $${factorT(k, s, s)}=0$, $${factorT(k, t, t)}=0$이 되어 모두 접한다.`,
          ],
        };
      },
      check([k, l1, l2]) {
        const f = total(times(E(k), E("x^2")), times(E("a"), X), E("b"));
        const [u, v] = [l1, l2].map((l) => disc(minus(f, E(l))));
        const a = solveFor(minus(u, v), "a");
        const b = solveFor(put(u, "a", a), "b");
        need(isNil(put(put(v, "a", a), "b", b)));
        return res(`$a=${int(a)}$, $b=${int(b)}$`, eq("a", a), eq("b", b));
      },
    }),
    spec({
      key: "remainder-from-line-intersections",
      format: "서술형",
      difficulty: "심화중",
      title: "교점으로 정한 이차식을 나눈 나머지",
      ability: "problem_solving",
      plan: "직선과의 차를 인수분해된 꼴로 두어 이차식을 정하고 나머지를 일차식으로 두어 두 값을 비교한다.",
      why: "그래프의 교점 조건과 나머지정리를 모두 써서 식을 두 번 세워야 한다.",
      concepts: [2, 3],
      pre: [REMAINDER, "h1-01-10-c1", IDENTITY],
      prompt: `이차함수 $y=f(x)$의 그래프와 직선 $y=@$이 만나는 두 점의 $x$좌표가 $@$, $@$이고 $f(@)=@$이다. 다항식 $f(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, 2, -1, 2, 3, 2, 1, 4],
        [-1, 3, 1, 4, 2, -1, -1, 4],
        [2, -1, -2, 1, 0, 1, 2, -4],
        [1, 5, -3, -1, 1, -1, 0, 2],
        [-2, 4, 0, 3, 1, 2, -1, 2],
      ] as [
        m: number,
        k: number,
        p: number,
        r: number,
        w: number,
        a: number,
        s: number,
        t: number,
      ][],
      make(
        m: number,
        k: number,
        p: number,
        r: number,
        w: number,
        a: number,
        s: number,
        t: number,
      ) {
        const f = meeting(a, p, r, m, k);
        const [y1, y2] = [at(f, s), at(f, t)];
        const u = (y2 - y1) / (t - s);
        const c = y1 - u * s;
        const gapAt = (w - p) * (w - r);
        // 두 이차식의 일차항이나 상수항이 같으면 나머지의 계수를 주어진 직선에서 바로 옮겨 적을 수 있다.
        if (u === m || c === k)
          throw Error("나머지의 계수가 주어진 직선과 같습니다.");
        return {
          branch: opens(a),
          slots: [lineT(m, k), p, r, w, at(f, w), factorT(1, s, t)],
          answer: `$${lineT(u, c)}$`,
          steps: [
            `$f(x)-(${lineT(m, k)})=0$의 두 근이 $${p}$, $${r}$이므로 $f(x)=a${factorT(1, p, r)}+(${lineT(m, k)})$로 놓을 수 있다.`,
            [
              `$x=${w}$를 대입하면 $f(${w})=${cf(gapAt)}a${sgn(m * w + k)}=${at(f, w)}$이므로 $a=${a}$이고, $f(x)=${quadT(f)}$이다.`,
              `$x=${w}$를 대입하여 $a$에 대한 식은 세웠으나 $f(x)$를 바르게 구하지 못했다.`,
              `$f(x)=ax^2+bx+c$로 놓고 세 조건을 연립하여 계수를 구해도 된다.`,
              `직선의 식을 더하지 않고 $f(x)$를 인수분해된 꼴로만 두었다.`,
            ],
            `이차식으로 나눈 나머지를 $px+q$라 하면, 몫을 $Q$라 할 때 $f(x)=${factorT(1, s, t)}Q+px+q$이다.`,
            [
              `$x=${s}$, $x=${t}$를 차례로 대입하면 $f(${s})=${y1}$, $f(${t})=${y2}$이므로 $${P.v("p").times(s).plus(P.v("q")).print(["p", "q"])}=${y1}$, $${P.v("p").times(t).plus(P.v("q")).print(["p", "q"])}=${y2}$이다. 이를 풀면 $p=${u}$, $q=${c}$이므로 나머지는 $${lineT(u, c)}$이다.`,
              `나누는 식이 $0$이 되는 두 값을 대입했으나 $p$, $q$의 값을 잘못 구했다.`,
              `$f(x)$를 직접 나누어 나머지를 구해도 된다.`,
              `나머지를 상수로 두어 한 값만 대입했다.`,
            ],
            `실제로 $f(x)-(${lineT(u, c)})=${factorT(a, s, t)}$이므로 $f(x)$를 $${factorT(1, s, t)}$로 나눈 몫은 $${a}$이고 나머지는 $${lineT(u, c)}$이다.`,
          ],
        };
      },
      check([l, p, r, w, v, d]) {
        const L = E(l);
        const form = plus(L, span(E("a"), int(p), int(r)));
        const [a] = solve([minus(put(form, "x", int(w)), E(v))], ["a"]);
        const f = put(form, "a", rat(a));
        const rest = divide(f, E(d))[1];
        return res(
          rest,
          [eq("a", a), eq("f(x)", f)],
          [eq("p", coef(rest, "x", 1)), eq("q", coef(rest, "x", 0))],
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "integer-x-intercepts",
      format: "객관식",
      difficulty: "심화상",
      title: "x축과 만나는 점의 x좌표가 모두 정수일 조건",
      ability: "reasoning",
      plan: "근과 계수의 관계에서 문자를 없애고 두 일차식의 곱이 정수가 되는 경우로 바꾼다.",
      why: "두 관계식을 결합하여 약수의 문제로 바꾸고 음의 약수까지 빠짐없이 따져야 한다.",
      concepts: [1, 3],
      pre: [VIETA, DIVISORS, "h1-01-04-c1"],
      prompt: `이차함수 $y=x^2-kx@k@$의 그래프가 $x$축과 만나고, 만나는 점의 $x$좌표가 모두 정수이다. 이를 만족하는 모든 정수 $k$의 값의 합은?`,
      args: [
        [1, 5, 1],
        [2, -10, 3],
        [-1, 3, 2],
        [3, -2, 3],
        [-2, 6, 0],
      ] as [m: number, c: number, under: number][],
      make(m: number, c: number, under: number) {
        const N = m * m + c;
        const pairs: [number, number][] = [];
        for (const d of range(-Math.abs(N), Math.abs(N)))
          if (d && N % d === 0 && d <= N / d) pairs.push([d, N / d]);
        const ks = pairs.map(([d, e]) => d + e + 2 * m).sort((u, v) => u - v);
        const v = ks.reduce((s, k) => s + k, 0);
        const box = (l: string) => `(${l}${sgn(-m)})`;
        return {
          branch: N > 0 ? "두 일차식의 부호가 같음" : "두 일차식의 부호가 다름",
          slots: [lead(m), sgn(c)],
          answer: `$${v}$`,
          steps: [
            `$x$축과 만나는 점의 $x$좌표를 $\\alpha$, $\\beta$라 하면(접하면 $\\alpha=\\beta$) 근과 계수의 관계에서 $\\alpha+\\beta=k$, $\\alpha\\beta=${cf(m)}k${sgn(c)}$이다.`,
            `$k$를 없애면 $\\alpha\\beta${lead(-m)}(\\alpha+\\beta)=${c}$이고, 양변에 $${m * m}$를 더하여 인수분해하면 $${box("\\alpha")}${box("\\beta")}=${N}$이다.`,
            `$\\alpha$, $\\beta$가 정수이므로 두 일차식의 값은 곱이 $${N}$인 두 정수이다. 차례를 바꾼 것을 하나로 보면 ${pairs.map(([d, e]) => `$${d}$과 $${e}$`).join(", ")}이다.`,
            `$k=\\alpha+\\beta$는 두 일차식의 값의 합에 $${2 * m}$를 더한 것이므로 $k$의 값은 ${ks.map((k) => `$${k}$`).join(", ")}이다. 이때 두 근이 정수로 정해지므로 모두 조건을 만족한다.`,
            `따라서 구하는 합은 $${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [
                pairs
                  .filter(([d]) => d > 0)
                  .reduce((s, [d, e]) => s + d + e + 2 * m, 0),
                "음의 약수를 생각하지 않았다.",
              ],
              [0, "두 일차식의 값의 합을 그대로 $k$로 보았다."],
              [v / 2, "더해야 할 수를 두 번 더하지 않았다."],
              [-v, "문자를 없앨 때 부호를 반대로 썼다."],
              [Math.max(...ks), "$k$의 값 가운데 가장 큰 것만 답했다."],
              [Math.min(...ks), "$k$의 값 가운데 가장 작은 것만 답했다."],
              [N, "두 일차식의 곱을 $k$의 값의 합으로 답했다."],
            ],
            under,
          ),
        };
      },
      check([m, c]) {
        // k를 하나씩 넣어 판별식이 제곱수이고 두 근이 정수인지 직접 확인한다.
        const [M, C] = [int(m), int(c)];
        const ks = range(-400, 400).filter((k) => {
          const D = k * k - 4 * (M * k + C);
          const r = Math.round(Math.sqrt(Math.max(D, 0)));
          return D >= 0 && r * r === D && (k + r) % 2 === 0;
        });
        need(ks.length > 0 && ks.every((k) => Math.abs(k) < 300));
        return res(
          ks.reduce((s, k) => s + k, 0),
          [...ks.map((k) => n(k)), n(M * M + C)],
        );
      },
    }),
    spec({
      key: "quadratic-in-function-from-graph",
      format: "객관식",
      difficulty: "심화상",
      title: "이차함수의 식을 한 문자로 본 방정식의 실근",
      ability: "understanding",
      plan: "함숫값에 대한 이차방정식을 먼저 풀고 그 높이의 가로선과 그래프가 만나는 점을 센다.",
      why: "방정식의 근을 그래프와 가로선의 교점으로 바꾸고 축에 대한 대칭까지 써야 한다.",
      concepts: [1, 2, 3],
      pre: ["h1-01-12-c1", "m3-04-01-c12", VERTEX],
      figure: { only: "꼭짓점의 좌표와 그래프가 열린 방향" },
      prompt: `이차함수 $y=f(x)$의 그래프와 그 꼭짓점이 그림과 같이 주어질 때, 방정식 $\\{f(x)\\}^2@f(x)@=0$의 서로 다른 모든 실근의 합은?`,
      args: [
        [1, 2, -1, 2, 1, 2],
        [1, -1, 1, 1, 4, 3],
        [-1, 3, 4, 6, 1, 1],
        [-1, -2, 3, -1, 2, 0],
        [2, 1, -3, -3, 5, 3],
      ] as [
        a: number,
        h: number,
        k: number,
        s: number,
        t: number,
        under: number,
      ][],
      make(
        a: number,
        h: number,
        k: number,
        s: number,
        t: number,
        under: number,
      ) {
        const f = peak(a, h, k);
        const cut = (y: number) => 1 + Math.sign((y - k) * a);
        const total2 = cut(s) + cut(t);
        const v = h * total2;
        const say = (y: number) =>
          cut(y) === 2
            ? `직선 $y=${y}$는 그래프와 축에 대하여 대칭인 두 점에서 만나므로 $f(x)=${y}$의 두 실근의 합은 $${2 * h}$이다.`
            : cut(y)
              ? `직선 $y=${y}$는 그래프와 꼭짓점에서만 만나므로 $f(x)=${y}$의 실근은 $${h}$ 하나이다.`
              : `꼭짓점의 $y$좌표가 $${k}$이므로 직선 $y=${y}$는 그래프와 만나지 않고, $f(x)=${y}$의 실근은 없다.`;
        return {
          branch: `만나는 점이 ${total2 === 4 ? "넷" : total2 === 3 ? "셋" : "둘"}`,
          slots: [lead(-s - t), sgn(s * t)],
          answer: `$${v}$`,
          figure: plot({
            curves: [{ c: f, name: "y=f(x)" }],
            x: [h],
            y: [k, f[2]],
            dots: [{ at: [h, k], guide: "xy" }],
            reach: [[2 * h, f[2]]],
          }),
          steps: [
            `$f(x)=t$라 하면 주어진 방정식은 $${quadT([1, -s - t, s * t], "t")}=0$이고, $${factorT(1, s, t, "t")}=0$이므로 $f(x)=${s}$ 또는 $f(x)=${t}$이다.`,
            `그림에서 이차함수의 그래프는 꼭짓점이 $(${h}, ${k})$이고 ${opens(a)}하며, 직선 $x=${h}$에 대하여 대칭이다.`,
            say(s),
            say(t),
            `따라서 서로 다른 모든 실근의 합은 $${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [4 * h, "두 직선이 모두 그래프와 두 점에서 만난다고 생각했다."],
              [2 * h, "두 직선 가운데 하나와 만나는 점만 생각했다."],
              [s + t, "함숫값의 합을 근의 합으로 답했다."],
              [-v, "축의 $x$좌표의 부호를 반대로 읽었다."],
              [h, "대칭인 두 근을 하나로 세었다."],
              [s * t, "주어진 방정식의 상수항을 답했다."],
              [3 * h, "한 직선이 꼭짓점을 지난다고 잘못 생각했다."],
            ],
            under,
          ),
        };
      },
      check([b, c], _form, _choices, g) {
        const [h, k] = only(g.marks.filter(([x]) => x !== 0));
        const y0 = only(g.y.filter((y) => y !== k));
        const f = plus(
          times(num(q(y0 - k, h * h)), power(minus(X, n(h)), 2)),
          n(k),
        );
        const values = meetsIn(total(E("t^2"), times(E(b), E("t")), E(c)), "t");
        // 값마다 실제로 풀어 실수인 근만 모은다.
        const roots = values.flatMap((v) => {
          const two = quadRoots(minus(f, v));
          if (!isReal(two[0])) return [];
          return isNil(minus(two[0], two[1])) ? [two[0]] : two;
        });
        need(roots.length > 0);
        return withGraph(
          res(
            total(...roots),
            values.map((v) => eq("f(x)", v)),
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
      key: "slopes-with-fixed-root-gap",
      format: "단답형",
      difficulty: "심화상",
      title: "두 교점의 x좌표의 차가 정해진 직선의 기울기",
      ability: "calculation",
      plan: "두 근의 차의 제곱을 판별식으로 나타내어 기울기의 이차방정식을 만들고 다시 근과 계수의 관계를 쓴다.",
      why: "근과 계수의 관계를 두 번 쓰며 문자의 역할이 바뀌는 과정을 정확히 처리해야 한다.",
      concepts: [2, 3],
      pre: [VIETA, "m3-02-01-c9", LINE],
      prompt: `점 $(@, @)$를 지나고 기울기가 $m$인 직선이 이차함수 $y=@$의 그래프와 두 점에서 만나고, 두 교점의 $x$좌표의 차가 $@$이다. 이를 만족하는 모든 실수 $m$의 값의 제곱의 합을 구하시오.`,
      args: [
        [1, -2, 4, 2, 4],
        [2, 1, 3, -1, 3],
        [-1, 3, -2, 1, 5],
        [3, -4, 1, 2, 6],
        [-2, 2, 5, -2, 2],
      ] as [p: number, b: number, c: number, up: number, d: number][],
      make(p: number, b: number, c: number, up: number, d: number) {
        const y = p * p + b * p + c + up;
        const M = P.v("m");
        const rest = M.times(p).plus(c - y);
        const D = P.num(b).minus(M).pow(2).minus(rest.times(4));
        const F = D.minus(d * d);
        const [S, T] = [-F.at("m", 1).n, F.at("m", 0).n];
        if (S * S <= 4 * T) throw Error("기울기가 둘이 아닙니다.");
        return {
          branch:
            up > 0
              ? "점이 그래프보다 위에 있음"
              : "점이 그래프보다 아래에 있음",
          slots: [p, y, quadT([1, b, c]), d],
          answer: `$${S * S - 2 * T}$`,
          steps: [
            `직선 $y=m${lin(p)}${sgn(y)}$와 이차함수의 식을 연립하면 $x^2${termT(less(b, "m"), "x")}${termT(rest.print(["m"]))}=0$이다.`,
            `이 방정식의 두 근을 $\\alpha$, $\\beta$라 하면 $\\alpha+\\beta=m${sgn(-b)}$, $\\alpha\\beta=${rest.print(["m"])}$이다.`,
            `두 근의 차의 제곱은 $(\\alpha-\\beta)^2=(\\alpha+\\beta)^2-4\\alpha\\beta=${D.print(["m"])}$이고, 이 값이 $${d}^2=${d * d}$이어야 한다.`,
            `정리하면 $${F.print(["m"])}=0$이고, 이 방정식의 판별식은 $${S ? `${wrap(-S)}^2` : ""}-4\\times ${wrap(T)}=${S * S - 4 * T}$로 양수이므로 조건을 만족하는 실수 $m$은 두 개이다.`,
            `두 $m$의 값의 합은 $${S}$, 곱은 $${T}$이므로 제곱의 합은 $${S ? `${wrap(S)}^2` : ""}-2\\times ${wrap(T)}=${S * S - 2 * T}$이다.`,
          ],
        };
      },
      check([p, y, f, d]) {
        const line = plus(times(E("m"), minus(X, E(p))), E(y));
        const D = disc(minus(E(f), line));
        const F = minus(D, times(E(d), E(d)));
        const [z, w] = meetsIn(F, "m");
        need(size(E(d)) > 0 && !isNil(minus(z, w)));
        return res(plus(times(z, z), times(w, w)), [
          F,
          plus(z, w),
          times(z, w),
        ]);
      },
    }),
    spec({
      key: "line-roots-multiple-of-x-roots",
      format: "단답형",
      difficulty: "심화상",
      title: "직선과의 교점이 x축과의 교점의 배수일 때",
      ability: "problem_solving",
      plan: "두 방정식의 근의 합과 곱의 비를 비교하여 계수를 정하고 세제곱의 합을 변형한다.",
      why: "두 방정식의 근을 하나의 비로 묶어 계수를 역으로 정한 뒤 곱셈 공식의 변형까지 써야 한다.",
      concepts: [1, 2, 3],
      pre: [VIETA, CUBES],
      prompt: `이차함수 $y=x^2+ax+b$의 그래프가 $x$축과 만나는 두 점의 $x$좌표를 $\\alpha$, $\\beta$라 할 때, 이 그래프가 직선 $y=@$과 만나는 두 점의 $x$좌표는 $@\\alpha$, $@\\beta$이다. $\\alpha^3+\\beta^3$의 값을 구하시오. (단, $a$, $b$는 상수이다.)`,
      args: [
        [2, -3, -1],
        [3, 4, 1],
        [-2, 1, -5],
        [3, -3, 2],
        [-3, 2, -4],
      ] as [u: number, a: number, b: number][],
      make(u: number, a: number, b: number) {
        const m = a * (1 - u);
        const c = b * (1 - u * u);
        const v = -(a ** 3) + 3 * a * b;
        if (a * a <= 4 * b) throw Error("두 점에서 만나지 않습니다.");
        return {
          branch: b > 0 ? "두 근의 부호가 같음" : "두 근의 부호가 다름",
          slots: [lineT(m, c), u, u],
          answer: `$${v}$`,
          steps: [
            `$\\alpha$, $\\beta$는 $x^2+ax+b=0$의 두 근이므로 $\\alpha+\\beta=-a$, $\\alpha\\beta=b$이다.`,
            `직선과 연립한 방정식 $x^2+(a${sgn(-m)})x+(b${sgn(-c)})=0$의 두 근은 $${u}\\alpha$, $${u}\\beta$이므로 두 근의 합은 $${u}(\\alpha+\\beta)$, 곱은 $${u * u}\\alpha\\beta$이다.`,
            `합을 비교하면 $-(a${sgn(-m)})=${-u}a$이므로 $a=${a}$이고, 곱을 비교하면 $b${sgn(-c)}=${u * u}b$이므로 $b=${b}$이다.`,
            `$x^2+ax+b=0$의 판별식은 $${wrap(a)}^2-4\\times ${wrap(b)}=${a * a - 4 * b}$로 양수이므로 그래프는 실제로 $x$축과 두 점에서 만난다.`,
            `따라서 $\\alpha+\\beta=${-a}$, $\\alpha\\beta=${b}$이고, $\\alpha^3+\\beta^3=(\\alpha+\\beta)^3-3\\alpha\\beta(\\alpha+\\beta)=${wrap(-a)}^3-3\\times ${wrap(b)}\\times ${wrap(-a)}=${v}$이다.`,
          ],
        };
      },
      check([l, u, w]) {
        need(u === w, "되풀이되는 수가 서로 다릅니다.");
        // f(ux)에서 직선을 뺀 식이 f(x)의 u^2배와 같다는 항등식으로 푼다.
        const f = total(E("x^2"), times(E("a"), X), E("b"));
        const U = E(u);
        const d = minus(
          put(minus(f, E(l)), "x", times(U, X)),
          times(times(U, U), f),
        );
        const [a, b] = solve([coef(d, "x", 1), coef(d, "x", 0)], ["a", "b"]);
        const [z, r] = meets(put(put(f, "a", rat(a)), "b", rat(b)));
        need(!isNil(minus(z, r)));
        return res(plus(power(z, 3), power(r, 3)), [
          eq("a", a),
          eq("b", b),
          eq("\\alpha^3+\\beta^3", plus(power(z, 3), power(r, 3))),
        ]);
      },
    }),
    spec({
      key: "three-points-with-two-lines",
      format: "서술형",
      difficulty: "심화상",
      title: "두 직선과 만나는 서로 다른 점이 셋일 조건",
      ability: "reasoning",
      plan: "한 직선만 접하는 경우와 두 직선의 교점이 그래프 위에 있는 경우를 나누어 따진다.",
      why: "점의 개수가 바뀌는 모든 상황을 찾아 겹치는 점까지 확인해야 한다.",
      concepts: [1, 2],
      pre: [DISCRIMINANT, CROSSING, INEQUALITY],
      prompt: `이차함수 $y=@$의 그래프가 두 직선 $y=@x+k$, $y=@x+k$와 만나는 서로 다른 점이 모두 세 개가 되도록 하는 실수 $k$의 값을 모두 구하고, 그 과정을 서술하시오.`,
      args: [
        [2, 5, -2, 4],
        [0, 3, 2, -2],
        [-3, 1, 1, 3],
        [1, 4, -1, 5],
        [0, -2, 4, -4],
      ] as [b: number, c: number, m: number, w: number][],
      make(b: number, c: number, m: number, w: number) {
        const f: Tri = [1, b, c];
        const least = (s: number) => c - (b - s) ** 2 / 4;
        const [k1, k2] = [least(m), least(w)];
        const tie = k1 === k2;
        const top = Math.max(k1, k2);
        const bottom = Math.min(k1, k2);
        const answer = tie ? [c] : [top, c];
        const cond = (s: number, k: number) =>
          `$y=${cf(s)}x+k$와 연립한 $x^2${lead(b - s)}x+(${less(c, "k")})=0$에서 $${wrap(b - s)}^2-4(${less(c, "k")})=0$이므로 $k=${k}$`;
        return {
          branch: tie ? "두 직선이 동시에 접함" : "한 직선이 먼저 접함",
          slots: [quadT(f), m, w],
          answer: answer.map((k) => `$${k}$`).join(", "),
          steps: [
            [
              `그래프에 접할 때의 $k$의 값을 구하면, ${cond(m, k1)}이고, ${cond(w, k2)}이다.`,
              `두 직선 가운데 하나에 대해서만 접하는 $k$의 값을 바르게 구했다.`,
              `이차함수의 식에서 $${cf(m)}x$와 $${cf(w)}x$를 각각 뺀 식의 최솟값을 구해도 된다.`,
              `연립한 방정식의 상수항을 $${c}+k$로 잘못 정리했다.`,
            ],
            tie
              ? [
                  `두 직선이 같은 $k$의 값에서 접하므로 $k$가 $${k1}$보다 작으면 만나는 점이 없다. $k=${k1}$이면 두 직선이 각각 $x$좌표가 $${(m - b) / 2}$, $${(w - b) / 2}$인 점에서 접하므로 만나는 점은 두 개이다. 따라서 이 두 경우에는 세 개가 되지 않는다.`,
                  `$k=${k1}$일 때는 살폈으나 $k$가 $${k1}$보다 작을 때를 살피지 않았다.`,
                  `두 그래프를 그려 $k$의 값이 커질 때 만나는 점의 개수가 어떻게 바뀌는지 살펴도 된다.`,
                  `두 직선이 동시에 접할 때 만나는 점을 한 개로 세었다.`,
                ]
              : [
                  `$k$가 $${bottom}$보다 작으면 두 직선이 모두 그래프와 만나지 않으므로 만나는 점이 없고, $k=${bottom}$이면 한 직선만 접하므로 만나는 점은 한 개이다. $k$가 $${bottom}$보다 크고 $${top}$보다 작으면 한 직선만 두 점에서 만나므로 만나는 점은 두 개이다. $k=${top}$이면 한 직선은 $x$좌표가 $${((k1 > k2 ? m : w) - b) / 2}$인 점에서 접하고 다른 직선은 두 점에서 만난다. 두 직선이 함께 지나는 점은 $(0, ${top})$뿐이고 이 점은 그래프 위에 있지 않으므로, 세 점은 서로 다르고 만나는 점은 모두 세 개이다.`,
                  `$k=${top}$일 때 만나는 점이 세 개임은 밝혔으나, $k$가 $${top}$보다 작을 때 세 개가 되지 않는 까닭을 밝히지 않았다.`,
                  `$k=${top}$일 때의 두 이차방정식을 풀어 세 근이 서로 다름을 보여도 된다.`,
                  `두 접하는 값 $${k1}$, $${k2}$를 모두 답으로 썼다.`,
                ],
            `$k$가 $${top}$보다 크면 두 직선이 각각 두 점에서 만나므로, 만나는 점이 세 개가 되려면 두 직선이 함께 지나는 점 $(0, k)$가 그래프 위에 있어야 한다.`,
            [
              `이차함수의 식에 $x=0$을 대입하면 $y=${c}$이므로 $k=${c}$이다. 이때 나머지 두 점의 $x$좌표는 $${m - b}$, $${w - b}$로 서로 다르고 $0$도 아니므로 만나는 점은 모두 세 개이다.`,
              `$k=${c}$를 구했으나 만나는 점이 실제로 세 개인지 확인하지 않았다.`,
              `두 연립방정식이 공통인 근 $0$을 가지는 조건으로 구해도 된다.`,
              `두 직선이 만나는 점을 두 번 세어 네 점이라고 보았다.`,
            ],
            `따라서 구하는 $k$의 값은 ${answer.map((k) => `$${k}$`).join(", ")}이다.`,
          ],
        };
      },
      check([t, m, w]) {
        const f = E(t);
        const lines = [m, w].map((s) => minus(f, times(E(s), X)));
        const touch = lines.map((d) => low(d));
        const cross = put(f, "x", 0);
        const count = (k: Sum) => {
          const seen = new Set<string>();
          lines.forEach((d, i) => {
            const slope = size(E([m, w][i]));
            const two = quadRoots(minus(d, k));
            if (!isReal(two[0])) return;
            for (const z of two)
              seen.add(
                [size(z), slope * size(z) + size(k)]
                  .map((v) => (v + 1e-9).toFixed(5))
                  .join(),
              );
          });
          return seen.size;
        };
        // 점의 개수는 접하는 값과 공통인 점을 지나는 값에서만 홀수가 될 수 있다.
        const spots = [...touch, cross]
          .filter((k, i, all) => all.findIndex((u) => isNil(minus(u, k))) === i)
          .sort((u, v) => size(u) - size(v));
        need(spots.every((k) => count(plus(k, n(1, 7))) !== 3));
        const hit = spots.filter((k) => count(k) === 3);
        return res(
          hit.map((k) => `$${int(k)}$`).join(", "),
          touch.map((k) => eq("k", k)),
          // 접하는 두 값에서 점의 개수를 따진 줄. 두 값이 모두 채점 줄에 있어야 한다.
          touch.map((k) => eq("k", k)),
          eq("k", cross),
        );
      },
    }),
    spec({
      key: "parallel-line-with-root-ratio",
      format: "서술형",
      difficulty: "심화상",
      title: "평행하게 옮긴 직선과의 교점의 비",
      ability: "problem_solving",
      plan: "옮긴 직선과의 교점에서도 두 근의 합이 변하지 않음을 이용하여 두 근과 옮긴 정도를 차례로 정한다.",
      why: "변하지 않는 값을 먼저 찾아야 하고 두 근의 비와 곱의 변화를 이어서 해석해야 한다.",
      concepts: [2, 3],
      pre: [VIETA, "m2-04-02-c1", LINE],
      figure: { only: "그래프와 직선이 만나는 두 점의 x좌표" },
      prompt: `이차항의 계수가 $@$인 이차함수 $y=f(x)$의 그래프와 직선 $y=@$이 그림과 같이 두 점에서 만난다. 이 직선과 기울기가 같은 직선 $y=g(x)$가 이차함수의 그래프와 만나는 두 점의 $x$좌표 가운데 큰 것이 작은 것의 $@$배일 때, $g(x)$를 구하고, 그 과정을 서술하시오. (단, 두 $x$좌표는 모두 양수이다.)`,
      args: [
        [1, -1, 5, -1, 6, 3],
        [-1, -2, 8, -1, 4, 2],
        [2, -1, 6, 1, 1, 4],
        [-1, 1, 7, -1, 12, 3],
        [1, -3, 9, -2, 5, 5],
      ] as [a: number, p: number, r: number, m: number, k: number, u: number][],
      make(a: number, p: number, r: number, m: number, k: number, u: number) {
        const s = (p + r) / (1 + u);
        const big = u * s;
        const v = a * (p * r - s * big) + k;
        if (v === k) throw Error("구하는 직선이 주어진 직선과 같습니다.");
        const d = quadT([a, -a * (p + r), a * p * r + k]);
        return {
          branch: opens(a),
          slots: [a, lineT(m, k), u],
          answer: `$${lineT(m, v)}$`,
          figure: plot({
            curves: [
              { c: meeting(a, p, r, m, k), name: "y=f(x)" },
              { c: [m, k] },
            ],
            x: [p, r],
            dots: [
              { at: [p, m * p + k], guide: "x" },
              { at: [r, m * r + k], guide: "x" },
            ],
          }),
          steps: [
            `그림에서 두 교점의 $x$좌표가 $${p}$, $${r}$이므로 $f(x)-(${lineT(m, k)})=${factorT(a, p, r)}$이다.`,
            [
              `$g(x)=${cf(m)}x+n$으로 놓으면 $f(x)-g(x)=0$은 $${d}-n=0$으로 정리된다. 이차항과 일차항의 계수가 $n$에 관계없으므로 두 근의 합은 항상 $${p + r}$이다. 작은 근을 $\\alpha$라 하면 $\\alpha+${u}\\alpha=${p + r}$이므로 $\\alpha=${s}$이고, 큰 근은 $${big}$이다.`,
              `두 근의 합이 변하지 않음은 밝혔으나 두 근을 바르게 구하지 못했다.`,
              `$f(x)$의 식을 먼저 전개하여 구한 뒤 근과 계수의 관계를 써도 된다.`,
              `두 근의 곱도 변하지 않는다고 보아 근을 잘못 구했다.`,
            ],
            [
              `두 근의 곱은 $${wrap(s)}\\times ${big}=${s * big}$이다. 한편 근과 계수의 관계에서 두 근의 곱은 $${a === 1 ? `${a * p * r + k}-n` : `\\dfrac{${a * p * r + k}-n}{${a}}`}$이므로 $n=${v}$이다.`,
              `두 근의 곱을 $n$의 식으로 나타냈으나 $n$의 값을 잘못 구했다.`,
              `한 근을 $${d}-n=0$에 대입하여 $n$의 값을 구해도 된다.`,
              a === 1
                ? `연립한 방정식의 상수항을 $${a * p * r + k}+n$으로 잘못 정리했다.`
                : `이차항의 계수로 나누지 않고 상수항을 두 근의 곱으로 보았다.`,
            ],
            `두 직선의 기울기는 모두 $${m}$이므로 $g(x)$에서 정할 것은 상수항뿐이고, 그 값은 하나로 정해졌다.`,
            `따라서 $g(x)=${lineT(m, v)}$이다. 이때 $f(x)-g(x)=${factorT(a, s, big)}$이 되어 두 $x$좌표 $${s}$, $${big}$은 조건을 만족한다.`,
          ],
        };
      },
      check([a, l, u], _form, _choices, g) {
        const [p, r] = g.x;
        const L = E(l);
        const f = plus(L, span(E(a), p, r));
        // 작은 근을 z, 큰 근을 uz로 둔 식을 계수끼리 견준다.
        const sum = n(p + r);
        const z = num(val(sum).div(val(plus(E(u), n(1)))));
        const w = times(E(u), z);
        need(size(z) > 0 && size(w) > size(z));
        const G = minus(f, span(E(a), z, w));
        need(isNil(minus(coef(G, "x", 1), coef(L, "x", 1))));
        need(isNil(coef(G, "x", 2)));
        need(!isNil(minus(G, L)), "구하는 직선이 주어진 직선과 같습니다.");
        return withGraph(
          res(G, eq("\\alpha", z), [eq("n", coef(G, "x", 0)), times(z, w)]),
          {
            curves: [{ f, name: "y=f(x)" }, { f: L }],
            x: g.x,
            dots: [p, r].map((v) => ({ at: [v, put(L, "x", v)] as const })),
          },
        );
      },
    }),
  ],
};

/** 다른 문자에 대한 일차식을 푼다. */
function solveFor(f: Sum, letter: string): Sum {
  const k = val(coef(f, letter, 1));
  need(coef(f, letter, 2).size === 0, "일차식이 아닙니다.");
  return times(coef(f, letter, 0), rat(q(-1).div(k)));
}
/** x가 아닌 문자의 이차방정식의 두 실근. 작은 것부터 */
function meetsIn(f: Sum, letter: string): [Sum, Sum] {
  const [z, w] = quadRoots(f, letter);
  need(isReal(z), "실근이 없습니다.");
  return size(z) < size(w) ? [z, w] : [w, z];
}
