/**
 * HC10219 미지수가 2개인 연립이차방정식(1) — 심화상.
 *
 * 조건이 셋 이상 겹치고 학생이 판단할 것이 많다. 상수에 따라 해의 개수와 해의 모양이 어떻게 바뀌는지
 * 따지는 것, 실수인 해를 가질 범위에서 이차함수의 최솟값을 찾는 것, 대입한 식이 일차방정식이 되는
 * 경우와 중근을 가지는 경우를 함께 모으는 것, 문장과 그림에서 식을 세우고 맞지 않는 해를 버리는 것이다.
 */
import {
  E,
  coef,
  degree,
  eq,
  minus,
  n,
  need,
  plus,
  put,
  q,
  rat,
  res,
  solve,
  times,
  val,
  type Q,
  type Sum,
} from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { shape } from "../../shape";
import { spec, type HighSpec } from "../../spec";
import { isReal, quadRoots, reduce } from "../equations/check";
import { onEdge, shown } from "../quadratics/check";
import {
  boxedAll,
  claim,
  general,
  holds,
  line25,
  quad25,
  type Key,
  type Sys,
} from "./s19judge";
import {
  X,
  Y,
  disc,
  express,
  reduced,
  side,
  size,
  solveSystem,
  tex,
} from "./check";
import {
  cases,
  factorT,
  ft,
  lineEq,
  linT,
  putY,
  quadIn,
  rootsOf,
  rootsT,
  settle,
  sgn,
  slips,
  asFrac,
  times1,
  wrap,
  xy,
  yEq,
} from "./kit";
import {
  DISC,
  DISC_PARAMETER,
  FACTOR,
  SUBST,
  VIETA_COEF,
  VIETA_VALUES,
  close,
  realPairs,
  split,
} from "./s19a";
import { interp, par, sumProduct } from "./s19c";

/** 닮은 삼각형의 대응변 */
const SIMILAR = "m2-06-02-c4";
/** 제한된 범위에서 이차함수의 최대와 최소 */
const RANGE = "h1-02-12-c1";

const gcd = (u: number, v: number): number => (v ? gcd(v, u % v) : Math.abs(u));
const num = (v: Q) => Number(v.n) / Number(v.d);
/** 분모가 1이 아니면 분수로 쓴다. */
const over = (top: string, den: number) =>
  den === 1 ? top : `\\dfrac{${top}}{${den}}`;
/** 앞에 더하는 항 */
const plusT = (c: number, body: string) =>
  c > 0 ? `+${times1(c, body)}` : times1(c, body);
/** 한 문자의 다항식의 실근. 차수가 2, 1, 0일 때 모두 받는다. */
function rootsIn(h: Sum, letter: string): Sum[] {
  const d = degree(h, letter);
  if (d === 2) return quadRoots(h, letter).filter(isReal);
  if (d === 1) return [rat(solve([h], [letter])[0])];
  return [];
}
/** 값이 같은 것을 한 번만 */
const once = (list: readonly Sum[]) =>
  list.filter(
    (z, i) => list.findIndex((u) => close(size(u), size(z))) === i,
  );
/** `\left(k-\dfrac{3}{4}\right)^2`처럼 꼭짓점을 쓴 제곱 */
function shifted(v: number, letter: string): string {
  if (!v) return `${letter}^2`;
  const inner = `${letter}${v < 0 ? "+" : "-"}${ft(Math.abs(v))}`;
  return Number.isInteger(v)
    ? `(${inner})^2`
    : `\\left(${inner}\\right)^2`;
}

/* ── 25: <보기> ── */

/**
 * 형식마다 연립방정식, 보기 셋(종류와 쓰는 k의 값), 정답의 자리.
 * 다섯 문항의 연립방정식과 답과 정답의 자리가 모두 다르다. 시험이 `JUDGE`로 오답의 판정을 다시 계산한다.
 */
export const JUDGE: readonly (readonly [
  S: Sys,
  keys: readonly (readonly [Key, number])[],
  place: number,
])[] = [
  // (참, 거짓, 거짓) — 답 ㄱ
  [{ c: 1, p: 1, r: -5 }, [["countT", 0], ["always", 0], ["sumSign", 2]], 1],
  // (거짓, 참, 거짓) — 답 ㄴ
  [{ c: 2, p: 1, r: -3 }, [["productF", 3], ["always", 0], ["sumSign", 2]], 2],
  // (참, 거짓, 참) — 답 ㄱ, ㄷ
  [{ c: 3, p: 1, r: 3 }, [["single", 0], ["always", 3], ["countT", 0]], 3],
  // (거짓, 참, 참) — 답 ㄴ, ㄷ
  [{ c: 1, p: 4, r: -8 }, [["countF", 0], ["single", 0], ["productT", 1]], 4],
  // (참, 참, 참) — 답 ㄱ, ㄴ, ㄷ
  [{ c: 3, p: 1, r: -3 }, [["countT", 0], ["alwaysPairs", 0], ["productT", 2]], 5],
];

/* ── 27: 그림 ── */

/** 가로 w, 세로 h인 직사각형의 꼭짓점 */
const box = (w: number, h: number): Pt[] => [
  [0, 0],
  [w, 0],
  [w, h],
  [0, h],
];
/** 직각을 낀 두 변의 치수선 */
const legs = (a: number, b: number) =>
  [
    [
      [0, 0],
      [a, 0],
    ],
    [
      [0, 0],
      [0, b],
    ],
  ] as const;

/* ── 30: 시간 ── */

/** 시간의 차를 시간과 분으로 */
const hoursT = (top: number, bottom: number) => {
  const whole = Math.floor(top / bottom);
  const minutes = ((top % bottom) * 60) / bottom;
  need(Number.isInteger(minutes), "분이 정수가 아닙니다.");
  return [whole, minutes] as const;
};

export const deepHigh: readonly HighSpec[] = [
  /* ── 심화상 ── */
  spec({
    key: "judge-statements-on-parameter-system",
    format: "객관식",
    difficulty: "심화상",
    title: "상수가 든 연립이차방정식에 대한 설명의 참과 거짓",
    ability: "reasoning",
    plan: "일차식을 대입한 x의 방정식을 상수의 식으로 쓰고, 이차항의 계수가 0인 경우와 아닌 경우로 나누어 해의 개수는 판별식으로, 해의 합과 곱은 근과 계수의 관계로 따지며 거짓은 반례로 보인다.",
    why: "대입한 식이 일차방정식이 되는 상수가 있어 경우를 나누어야 하고, 보기마다 어떤 도구로 따질지 정하며 거짓인 보기는 반례를 찾아야 한다.",
    concepts: [2, 3],
    pre: [SUBST, DISC_PARAMETER, VIETA_VALUES],
    prompt: JUDGE.map(
      ([S, keys]) =>
        `연립방정식 $${cases(line25(S), quad25(S))}$에 대한 <보기>의 설명 가운데 옳은 것만을 있는 대로 고른 것은? (단, $k$는 실수이다.)\n\n<보기>\n${keys.map(([key, k0], i) => `${"ㄱㄴㄷ"[i]}. ${claim(S, key, k0)[0]}`).join("\n")}`,
    ),
    args: [[0], [1], [2], [3], [4]] as [form: number][],
    make(form: number) {
      const [S, keys, place] = JUDGE[form];
      const three = keys.map(([key, k0]) => claim(S, key, k0));
      const { answer, wrong } = boxedAll(three, place);
      const [put1, flat] = general(S);
      const { r } = S;
      const Ec = S.p * S.c * S.c + r;
      return {
        branch:
          r > 0
            ? "k의 절댓값이 크면 실수인 해가 없음"
            : Ec > 0
              ? "k의 값에 관계없이 실수인 해가 있음"
              : "k=0이면 실수인 해가 없음",
        form,
        slots: [],
        answer,
        steps: [
          `첫째 식을 둘째 식에 대입하면 $${put1}$이고, 정리하면 $${flat}$이다. 이차항의 계수가 $0$이 되는 $k$에서는 일차방정식이므로 경우를 나누어 따진다.`,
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
      const [S, keys] = JUDGE[form];
      const ok = keys.map(([key, k0]) => holds(S, key, k0));
      return res(["ㄱ", "ㄴ", "ㄷ"].filter((_c, i) => ok[i]).join(", "));
    },
  }),
  spec({
    key: "minimum-square-sum-of-x-over-constant",
    format: "객관식",
    difficulty: "심화상",
    title: "실수인 해를 가질 때 x의 값의 제곱의 합의 최솟값",
    ability: "understanding",
    plan: "판별식으로 실수인 해를 가질 상수의 범위를 구하고, 제곱의 합을 근과 계수의 관계로 상수의 이차함수로 나타낸 뒤 그 범위에서 최솟값을 찾는다.",
    why: "실수인 해를 가질 조건이 상수의 범위를 정한다는 것과, 그 범위에 이차함수의 꼭짓점이 드는지 따지는 것을 스스로 해야 한다.",
    concepts: [3, 2],
    pre: [SUBST, VIETA_VALUES, DISC_PARAMETER, RANGE],
    prompt: `실수 $k$에 대하여 연립방정식 $${cases("y=@+k", "@=@")}$의 해의 $x$, $y$가 모두 실수이다. 이 연립방정식의 두 해의 $x$의 값을 $\\alpha_1$, $\\alpha_2$라 할 때, $\\alpha_1^2+\\alpha_2^2$의 최솟값은? (단, 해가 한 쌍뿐이면 $\\alpha_1=\\alpha_2$로 본다.)`,
    args: [
      [-1, [1, 4, 4, 2, -3, 0], 6, 4],
      [3, [1, -2, 1, 3, 3, 0], 3, 1],
      [1, [1, -4, 4, -2, -2, 0], 8, 3],
      [2, [1, -2, 1, -2, 3, 0], -1, 2],
      [-3, [1, 2, 1, 4, -2, 0], 8, 0],
    ] as [m: number, Q: number[], r: number, under: number][],
    make(m: number, Q: number[], r: number, under: number) {
      const [, b, c, d, e] = Q;
      const A = 1 + b * m + c * m * m;
      need(A > 0, "이차항의 계수가 양수가 아닙니다.");
      need(b * b === 4 * c, "판별식이 k의 일차식이 아닙니다.");
      const [L, M] = [b + 2 * c * m, d + e * m];
      const [D1, D0] = [2 * L * M - 4 * A * e, M * M + 4 * A * r];
      need(D1 !== 0, "판별식에 k가 없습니다.");
      const bound = -D0 / D1;
      const up = D1 > 0;
      const ok = (k: number) => (up ? k >= bound - 1e-9 : k <= bound + 1e-9);
      const S = (k: number) => -(L * k + M) / A;
      const P = (k: number) => (c * k * k + e * k - r) / A;
      const f = (k: number) => S(k) ** 2 - 2 * P(k);
      const lowest = (g: (k: number) => number) => {
        const [g2, g1] = interp(g);
        if (g2 <= 0) return NaN;
        const v = -g1 / (2 * g2);
        return ok(v) ? g(v) : g(bound);
      };
      const [f2, f1] = interp(f);
      const kv = -f1 / (2 * f2);
      const inside = ok(kv) && Math.abs(kv - bound) > 1e-9;
      const best = inside ? kv : bound;
      const min = f(best);
      const x0 = -(L * bound + M) / (2 * A);
      // 글
      const lead = times1(A, "x^2");
      const xPart = M
        ? `${L > 0 ? "+" : "-"}(${linT(Math.abs(L), Math.sign(L) * M, "k")})x`
        : `${L > 0 ? "+" : "-"}${times1(Math.abs(L), "k")}x`;
      const C = quadIn([c, e, -r], "k");
      const poly = `${lead}${xPart}+${C}`;
      const g1 = gcd(gcd(L, M), A);
      const St = over(linT(-L / g1, -M / g1, "k"), A / g1);
      const g2 = gcd(gcd(gcd(c, e), r), A);
      const Pt = over(quadIn([c / g2, e / g2, -r / g2], "k"), A / g2);
      const fv = f(kv);
      const vertex = `${f2 === 1 ? "" : ft(f2)}${shifted(kv, "k")}${fv ? (fv < 0 ? `-${ft(-fv)}` : `+${ft(fv)}`) : ""}`;
      const range = `k${up ? "\\ge" : "\\le"} ${ft(bound)}`;
      const four = A === 1 ? "4" : `4\\times ${A}`;
      return {
        branch: inside ? "꼭짓점이 범위 안에 있음" : "범위의 끝에서 최솟값",
        slots: [times1(m, "x"), xy(Q), r],
        answer: `$${ft(min)}$`,
        steps: [
          `첫째 식을 둘째 식에 대입하여 정리하면 $${poly}=0$이다.`,
          `해의 $x$, $y$가 모두 실수이려면 이 이차방정식이 실근을 가져야 한다. 판별식을 $D$라 하면 $D=(${linT(L, M, "k")})^2-${four}(${C})=${linT(D1, D0, "k")}$이고, $D\\ge 0$에서 $${range}$이다.`,
          `근과 계수의 관계에서 $\\alpha_1+\\alpha_2=${St}$, $\\alpha_1\\alpha_2=${Pt}$이므로 $\\alpha_1^2+\\alpha_2^2=(\\alpha_1+\\alpha_2)^2-2\\alpha_1\\alpha_2=${St.includes("\\dfrac") ? `\\left(${St}\\right)` : `(${St})`}^2-2${A / g2 === 1 ? `(${Pt})` : `\\times ${Pt}`}=${vertex}$이다. 해가 한 쌍뿐일 때도 중근을 두 번 센 것과 같으므로 이 식이 그대로 성립한다.`,
          inside
            ? `이 식을 $k$에 대한 이차함수로 보면 꼭짓점은 $k=${ft(kv)}$일 때이고 이 값은 범위 $${range}$에 속하므로, $k=${ft(kv)}$일 때 최솟값 $${ft(min)}$을 가진다. 이때 $D=${ft(D1 * kv + D0)}$로 양수이므로 실수인 두 해가 있다.`
            : `이 식을 $k$에 대한 이차함수로 보면 꼭짓점은 $k=${ft(kv)}$일 때이고 이 값은 범위 $${range}$ 밖에 있다. 범위에서 $k$의 값이 ${up ? "커질수록" : "작아질수록"} $\\alpha_1^2+\\alpha_2^2$의 값${up ? "도" : "은"} 커지므로 $k=${ft(bound)}$일 때 최솟값 $${ft(min)}$을 가진다. 이때 $D=0$이므로 해는 한 쌍뿐이고 $\\alpha_1=\\alpha_2=${ft(x0)}$이다.`,
          `따라서 구하는 최솟값은 $${ft(min)}$이다.`,
        ],
        wrong: slips(
          min,
          [
            ...(inside
              ? ([
                  [kv, "최솟값 대신 그때의 $k$의 값을 답했다."],
                  [f(bound), "판별식이 $0$일 때 최솟값을 가진다고 보았다."],
                  [
                    f(2 * kv),
                    ok(2 * kv)
                      ? "꼭짓점의 $k$의 값을 구할 때 $2$로 나누지 않았다."
                      : "꼭짓점의 $k$의 값을 구할 때 $2$로 나누지 않았고, 그 값이 범위에 드는지도 확인하지 않았다.",
                  ],
                ] as const)
              : ([
                  [fv, "실수인 해를 가질 조건을 생각하지 않고 꼭짓점에서의 값을 답했다."],
                  [x0 * x0, "해가 한 쌍뿐일 때 $\\alpha_1^2$만 계산했다."],
                ] as const)),
            [
              lowest((k) => S(k) ** 2 - P(k)),
              "$\\alpha_1^2+\\alpha_2^2$를 $(\\alpha_1+\\alpha_2)^2-\\alpha_1\\alpha_2$로 계산했다.",
            ],
            [
              lowest((k) => S(k) ** 2),
              "$\\alpha_1^2+\\alpha_2^2$를 $(\\alpha_1+\\alpha_2)^2$으로 계산했다.",
            ],
            ...(inside
              ? []
              : ([
                  [bound, "최솟값 대신 그때의 $k$의 값을 답했다."],
                  [
                    4 * x0 * x0,
                    "해가 한 쌍뿐일 때 $\\alpha_1^2+\\alpha_2^2$를 $(2\\alpha_1)^2$으로 계산했다.",
                  ],
                ] as const)),
            [
              lowest((k) => S(k) ** 2 + 2 * P(k)),
              "$\\alpha_1^2+\\alpha_2^2$를 $(\\alpha_1+\\alpha_2)^2+2\\alpha_1\\alpha_2$로 계산했다.",
            ],
            [
              lowest((k) => (L * k + M) ** 2 - 2 * (c * k * k + e * k - r)),
              "근과 계수의 관계에서 이차항의 계수로 나누지 않았다.",
            ],
            [
              lowest((k) => S(k) ** 2 - 4 * P(k)),
              "$\\alpha_1^2+\\alpha_2^2$를 $(\\alpha_1+\\alpha_2)^2-4\\alpha_1\\alpha_2$로 계산했다.",
            ],
            [
              lowest((k) => S(k) ** 2 - (2 * (c * k * k + e * k + r)) / A),
              `두 근의 곱을 구할 때 우변의 $${r}$을 좌변으로 옮기며 부호를 바꾸지 않았다.`,
            ],
            // 제곱의 합은 음수가 될 수 없으므로 음수인 값은 보기에 넣지 않는다.
          ].filter(([v]) => !((v as number) < 0)) as [number, string][],
          under,
          asFrac,
        ),
      };
    },
    check([lin, lhs, r]) {
      const { poly, S, P } = sumProduct(`y=${lin}+k`, `${lhs}=${r}`);
      const D = disc(poly, "x");
      need(degree(D, "k") === 1, "판별식이 k의 일차식이 아닙니다.");
      const kb = solve([D], ["k"])[0];
      const up = num(val(coef(D, "k", 1))) > 0;
      const f = minus(times(S, S), times(n(2), P));
      const [f2, f1] = [2, 1].map((e) => val(coef(f, "k", e)));
      need(num(f2) > 0, "제곱의 합이 아래로 볼록하지 않습니다.");
      const kv = f1.mul(q(-1)).div(f2.mul(q(2)));
      const feasible = (k: Q) => num(val(reduce(put(D, "k", rat(k))))) >= 0;
      const spots = [kb, ...(feasible(kv) ? [kv] : [])];
      const values = spots.map((k) => reduce(put(f, "k", rat(k))));
      const low = values.reduce((a, b) => (size(b) < size(a) ? b : a));
      // 범위 전체를 훑어 더 작은 값이 없는지 따로 본다.
      const [b0, at] = [num(kb), (k: number) => size(put(f, "k", n(Math.round(k * 100), 100)))];
      for (let i = 0; i <= 4000; i++) {
        const k = b0 + (up ? i : -i) / 100;
        need(at(k) >= size(low) - 1e-9, "범위 안에 더 작은 값이 있습니다.");
      }
      return res(low);
    },
  }),
  spec({
    key: "rectangle-in-right-triangle-by-area",
    format: "단답형",
    difficulty: "심화상",
    title: "직각삼각형 안의 직사각형의 넓이로 구하는 둘레의 길이",
    ability: "problem_solving",
    plan: "닮음에서 직사각형의 가로와 세로의 일차 관계를 얻고, 넓이의 식과 연립한 뒤 두 변의 길이의 대소 조건으로 한 쌍을 고른다.",
    why: "그림의 닮음에서 일차방정식을 세우는 것과, 해가 두 쌍이어서 발문의 대소 조건으로 하나를 골라야 하는 것을 스스로 정해야 한다.",
    concepts: [5, 1],
    pre: [SIMILAR, SUBST, FACTOR],
    figure: { only: "직각을 낀 두 변의 길이" },
    prompt: [">", "<"].map(
      (rel) =>
        `그림과 같이 $\\angle \\mathrm{C}=90^\\circ$인 직각삼각형 $\\mathrm{ABC}$에서 직사각형 $\\mathrm{CPDQ}$의 꼭짓점 $\\mathrm{P}$, $\\mathrm{D}$, $\\mathrm{Q}$가 각각 변 $\\overline{\\mathrm{BC}}$, $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{CA}}$ 위에 있다. 직사각형 $\\mathrm{CPDQ}$의 넓이가 $@$이고 $\\overline{\\mathrm{CP}}${rel}\\overline{\\mathrm{CQ}}$일 때, 직사각형 $\\mathrm{CPDQ}$의 둘레의 길이를 구하시오. (단, 그림에 적힌 수는 두 변 $\\overline{\\mathrm{BC}}$, $\\overline{\\mathrm{CA}}$의 길이이다.)`,
    ),
    args: [
      [12, 6, 16, 0],
      [8, 12, 18, 1],
      [15, 10, 24, 0],
      [16, 12, 36, 1],
      [6, 12, 10, 0],
    ] as [a: number, b: number, S: number, form: number][],
    make(a: number, b: number, S: number, form: number) {
      const g = gcd(a, b);
      const [p, k, s] = [b / g, a / g, (a * b) / g]; // px+ky=s
      const cs = [p, -s, k * S];
      const [text, pc] = settle(cs);
      const xs = rootsOf(pc).map(([u, v]) => u / v);
      const pairs = xs.map((x) => [x, (s - p * x) / k] as const);
      need(
        pairs.every(([x, y]) => x > 0 && y > 0 && x < a && y < b),
        "길이가 범위를 벗어납니다.",
      );
      const pick = pairs.filter(([x, y]) => (form ? x < y : x > y));
      need(pick.length === 1, "대소 조건으로 한 쌍이 정해지지 않습니다.");
      const [[x, y]] = pick;
      need(Number.isInteger(x) && Number.isInteger(y), "길이가 정수가 아닙니다.");
      // 그림의 직사각형은 답의 자리에서 떨어뜨리되, 발문의 대소 조건(CP와 CQ 가운데 어느 쪽이 긴가)은 지킨다.
      const fits = (v: number) => (form ? v < (b * (a - v)) / a : v > (b * (a - v)) / a);
      const far = (v: number) => Math.min(...xs.map((r) => Math.abs(v - r) / a));
      const spots = [0.6, 0.4, 0.5, 0.7, 0.3, 0.75, 0.25, 0.8, 0.2].map((t) => t * a);
      const x0 = [0.2, 0.1]
        .map((lim) => spots.find((v) => fits(v) && far(v) >= lim))
        .find((v) => v !== undefined);
      need(x0 !== undefined, "대소 조건에 맞게 그릴 자리가 없습니다.");
      const y0 = (b * (a - x0!)) / a;
      const into =
        k === 1
          ? `$y=${s}-${times1(p, "x")}$를 첫째 식에 대입하면 $x(${s}-${times1(p, "x")})=${S}$`
          : `$${k}y=${s}-${times1(p, "x")}$이므로 첫째 식의 양변에 $${k}$를 곱한 $${k}xy=${k * S}$에 대입하면 $x(${s}-${times1(p, "x")})=${k * S}$`;
      const [[xa, ya], [xb, yb]] = pairs;
      const C = "\\overline{\\mathrm{CP}}";
      const F = "\\overline{\\mathrm{CQ}}";
      return {
        branch: form ? "세로가 더 긴 쌍을 고름" : "가로가 더 긴 쌍을 고름",
        form,
        slots: [S],
        answer: `$${2 * (x + y)}$`,
        figure: shape({
          polygons: [
            [
              [0, 0],
              [a, 0],
              [0, b],
            ],
            box(x0!, y0),
          ],
          lengths: legs(a, b),
          names: [
            [[0, b], "A", "NW"],
            [[a, 0], "B", "SE"],
            [[0, 0], "C", "SW"],
            [[x0!, 0], "P", "NE"],
            [[x0!, y0], "D", "NE"],
            [[0, y0], "Q", "NE"],
          ],
        }),
        steps: [
          `그림에서 $\\overline{\\mathrm{BC}}=${a}$, $\\overline{\\mathrm{CA}}=${b}$이다. $${C}=x$, $${F}=y$라 하면 직사각형의 넓이에서 $xy=${S}$이다.`,
          `삼각형 $\\mathrm{AQD}$와 삼각형 $\\mathrm{ACB}$는 닮음이므로 $\\overline{\\mathrm{AQ}}:\\overline{\\mathrm{QD}}=\\overline{\\mathrm{AC}}:\\overline{\\mathrm{CB}}$, 곧 $(${b}-y):x=${b}:${a}$이다. 정리하면 $${lineEq(b, a, a * b)}$${g === 1 ? "" : `, 곧 $${lineEq(p, k, s)}$`}이다.`,
          `${into}이고, 정리하면 ${text}이다. 좌변을 인수분해하면 $${factorT(pc)}=0$이므로 ${rootsT(pc)}이다.`,
          `$x=${xa}$이면 $y=${ya}$, $x=${xb}$이면 $y=${yb}$이고, 두 쌍 모두 길이가 양수이며 각각 $\\overline{\\mathrm{BC}}$, $\\overline{\\mathrm{CA}}$보다 짧다. $${form ? `${C}<${F}` : `${C}>${F}`}$이므로 $x=${x}$, $y=${y}$이다.`,
          `따라서 직사각형 $\\mathrm{CPDQ}$의 둘레의 길이는 $2(${x}+${y})=${2 * (x + y)}$이다.`,
        ],
      };
    },
    check([S], form, _choices, g) {
      need(g.sides.length === 2 && g.names.length === 6, "그림을 읽을 수 없습니다.");
      const [a, b] = g.sides;
      // 닮음: (b-y):x = b:a
      const f = side(`${a}(${b}-y)=${b}x`);
      const h = side(`xy=${S}`);
      const pairs = realPairs(f, h).filter(
        ([x, y]) => size(x) > 0 && size(y) > 0 && size(x) < a && size(y) < b,
      );
      need(pairs.length === 2, "길이가 맞는 쌍이 두 개가 아닙니다.");
      const pick = pairs.filter(([x, y]) =>
        form ? size(x) < size(y) : size(x) > size(y),
      );
      need(pick.length === 1, "대소 조건으로 한 쌍이 정해지지 않습니다.");
      const [[x, y]] = pick;
      const x0 = shown(
        onEdge(g.points, 0, 0, a)[0],
        0,
        a,
        pairs.map(([u]) => u),
      );
      const y0 = b - (b * x0) / a;
      need(form ? x0 < y0 : x0 > y0, "그림의 직사각형이 발문의 대소 조건과 어긋납니다.");
      return withGraph(
        res(times(n(2), plus(x, y)), [eq("x", x), eq("y", y)]),
        {
          polygons: [
            [
              [0, 0],
              [a, 0],
              [0, b],
            ],
            [
              [0, 0],
              [x0, 0],
              [x0, y0],
              [0, y0],
            ],
          ],
          lengths: legs(a, b),
          dots: [
            { at: [0, b], name: "A" },
            { at: [a, 0], name: "B" },
            { at: [0, 0], name: "C" },
            { at: [x0, 0], name: "P" },
            { at: [x0, y0], name: "D" },
            { at: [0, y0], name: "Q" },
          ],
        },
      );
    },
  }),
  spec({
    key: "intercepts-for-single-pair-at-given-x",
    format: "단답형",
    difficulty: "심화상",
    title: "해가 한 쌍뿐이고 그 해의 x의 값이 정해질 때 상수항의 합",
    ability: "reasoning",
    plan: "해가 둘째 식을 만족시키므로 y의 값을 먼저 정하고, 대입한 x의 방정식이 일차방정식인 경우와 알려진 근이 중근인 경우로 나누어 m, n을 구해 모은다.",
    why: "대입한 식의 이차항의 계수가 0이 될 수 있는지와, 알려진 근이 중근이 되는 조건을 스스로 세워야 하고 두 경우의 값을 모두 모아야 한다.",
    concepts: [2, 4],
    pre: [SUBST, DISC, VIETA_COEF],
    prompt: `연립방정식 $${cases("y=mx+n", "@=@")}$의 해가 오직 한 쌍이고, 그 해는 $x=@$이고 $y$의 값이 양수이다. 가능한 모든 $n$의 값의 합을 구하시오. (단, $m$, $n$은 실수이다.)`,
    args: [
      [-1, 1, 2],
      [-1, 2, 1],
      [-4, 1, 1],
      [2, 1, 1],
      [3, -1, 1],
    ] as [c: number, x0: number, y0: number][],
    make(c: number, x0: number, y0: number) {
      const r = x0 * x0 + c * y0 * y0;
      need(r !== 0 && y0 > 0, "해가 조건에 맞지 않습니다.");
      const lhs = xy([1, 0, c, 0, 0, 0]);
      const At = c < 0 ? `1-${times1(-c, "m^2")}` : `${times1(c, "m^2")}+1`;
      const nT = linT(-x0, y0, "m");
      const x0A =
        x0 === 1 ? At : x0 === -1 ? `-(${At})` : `${x0}(${At})`;
      const flat: number[] = [];
      if (c < 0) {
        const s = Math.sqrt(-c);
        need(Number.isInteger(s), "기울기가 유리수가 아닙니다.");
        flat.push(-1 / s, 1 / s);
      }
      const flatN = flat.map((m) => y0 - m * x0);
      need(flatN.every((v) => v !== 0), "x의 계수가 0이 됩니다.");
      const mt = -x0 / (c * y0);
      const nt = y0 - mt * x0;
      const lead = 1 + c * mt * mt;
      need(lead !== 0, "중근의 경우 이차항의 계수가 0입니다.");
      const solved =
        -c * y0 === 1
          ? `$m=${ft(mt)}$이고, $n=${ft(nt)}$`
          : `$${times1(-c * y0, "m")}=${x0}$이므로 $m=${ft(mt)}$이고, $n=${ft(nt)}$`;
      const ns = [...flatN, nt];
      const total = ns.reduce((u, v) => u + v, 0);
      return {
        branch: c < 0 ? "일차방정식이 되는 경우가 있음" : "중근인 경우뿐",
        slots: [lhs, r, x0],
        answer: `$${ft(total)}$`,
        steps: [
          `해에서 $x=${x0}$이므로 둘째 식에 넣으면 $${x0 * x0}${plusT(c, "y^2")}=${r}$, 곧 $y^2=${y0 * y0}$이고, $y$의 값이 양수이므로 $y=${y0}$이다. 이 해는 첫째 식도 만족시키므로 $${y0}=${times1(x0, "m")}+n$, 곧 $n=${nT}$이다.`,
          `첫째 식을 둘째 식에 대입하여 정리하면 $(${At})x^2${plusT(2 * c, "mn")}x${plusT(c, "n^2")}${sgn(-r)}=0$이고, 이 방정식은 $x=${x0}$을 근으로 가진다.`,
          c < 0
            ? `이차항의 계수가 $0$이면, 곧 $m=${ft(flat[0])}$ 또는 $m=${ft(flat[1])}$이면 이 방정식은 일차방정식이다. 이때 $n=${ft(flatN[0])}$ 또는 $n=${ft(flatN[1])}$로 $0$이 아니어서 $x$의 계수가 $0$이 아니므로, 해는 $x=${x0}$일 때의 한 쌍뿐이다.`
            : `$${At}$는 항상 양수이므로 이차항의 계수는 $0$이 되지 않는다.`,
          `${c < 0 ? "이차항의 계수가 $0$이 아니면 해가 한 쌍뿐이려면" : "따라서 해가 한 쌍뿐이려면"} 중근을 가져야 하고, $x=${x0}$이 근이므로 두 근이 모두 $${x0}$이다. 두 근의 합이 $${2 * x0}$이므로 $\\dfrac{${times1(-2 * c, "mn")}}{${At}}=${2 * x0}$, 곧 $${times1(-c, "mn")}=${x0A}$이다. 여기에 $n=${nT}$를 넣어 정리하면 ${solved}이다. ${c < 0 ? `이때 이차항의 계수는 $${ft(lead)}$로 $0$이 아니고, 한` : "이때 한"} 근이 $${x0}$이고 두 근의 합이 $${2 * x0}$이므로 두 근이 모두 $${x0}$이다.`,
          ns.length > 1
            ? `따라서 가능한 $n$의 값은 ${ns.map((v) => `$${ft(v)}$`).join(", ")}이고, 그 합은 $${ft(total)}$이다.`
            : `따라서 가능한 $n$의 값은 $${ft(total)}$뿐이므로 그 합은 $${ft(total)}$이다.`,
        ],
      };
    },
    check([lhs, r, x0]) {
      const g = side(`${lhs}=${r}`);
      const ys = once(
        quadRoots(put(g, "x", E(x0)), "y").filter(
          (y) => isReal(y) && size(y) > 0,
        ),
      );
      need(ys.length === 1, "y의 값이 하나로 정해지지 않습니다.");
      const [y0] = ys;
      const M = E("m");
      const nOf = minus(y0, times(M, E(x0)));
      const value = plus(times(M, X), nOf);
      const poly = put(g, "y", value);
      const [A2, B1] = [2, 1].map((e) => coef(poly, "x", e));
      const ms = once([
        ...rootsIn(A2, "m").filter(
          (z) => Math.abs(size(put(B1, "m", z))) > 1e-9,
        ),
        ...rootsIn(disc(poly, "x"), "m").filter(
          (z) => Math.abs(size(put(A2, "m", z))) > 1e-9,
        ),
      ]);
      need(ms.length > 0, "조건을 만족시키는 m이 없습니다.");
      for (const z of ms) {
        const all = solveSystem(minus(Y, put(value, "m", z)), g);
        need(
          all.length === 1 &&
            close(size(all[0][0]), Number(x0)) &&
            close(size(all[0][1]), size(y0)),
          "해가 한 쌍이 아닙니다.",
        );
      }
      return res(
        reduce(ms.map((z) => put(nOf, "m", z)).reduce((u, v) => plus(u, v))),
      );
    },
  }),
  spec({
    key: "coefficient-for-single-pair-and-its-solution",
    format: "서술형",
    difficulty: "심화상",
    title: "해가 한 쌍뿐이 되는 이차항의 계수와 그때의 해",
    ability: "reasoning",
    plan: "대입한 x의 방정식이 일차방정식인 경우와 이차방정식인 경우로 나누어, 해가 한 쌍뿐일 조건을 따지고 각 경우의 해를 구한다.",
    why: "이차항의 계수가 0이 되는 경우를 스스로 찾아야 하고, 이차방정식인 경우에는 판별식으로 상수를 정한 뒤 중근으로 해를 구해 두 경우를 모두 답해야 한다.",
    concepts: [2, 4],
    pre: [SUBST, DISC_PARAMETER, FACTOR],
    prompt: `연립방정식 $${cases("@", "@")}$의 해가 오직 한 쌍이 되도록 하는 실수 $a$의 값과 그때의 해를 모두 구하시오. 그 과정을 서술하시오.`,
    args: [
      [-3, -1, -2, -1, 3],
      [-2, -1, 4, 3, -13],
      [-3, 2, 2, 1, -4],
      [-1, -1, -2, 3, 19],
      [-1, 4, 1, -1, 20],
    ] as [p: number, k: number, b: number, c: number, d: number][],
    make(p: number, k: number, b: number, c: number, d: number) {
      const lin = linT(p, k);
      const K = b * p + c * p * p;
      const Bc = b * k + 2 * c * p * k;
      const Cc = c * k * k - d;
      need(Bc !== 0 && Cc !== 0, "x의 계수나 상수항이 0입니다.");
      const a0 = -K;
      const x0 = -Cc / Bc;
      const y0 = p * x0 + k;
      const A1 = (Bc * Bc) / (4 * Cc);
      const a1 = A1 - K;
      const x1 = -Bc / (2 * A1);
      const y1 = p * x1 + k;
      need(
        [a0, a1, x0, y0, x1, y1].every(Number.isInteger) && a1 !== a0,
        "값이 정수가 아닙니다.",
      );
      const rest = putY([0, b, c, 0, 0, 0], lin);
      const quad = `ax^2${b > 0 ? "+" : ""}${xy([0, b, c, 0, 0, 0])}=${d}`;
      const At = linT(1, K, "a");
      const tail = `${plusT(Bc, "x")}${sgn(Cc)}`;
      const [text, pc] = settle([A1, Bc, Cc]);
      const Dt = `${linT(-4 * Cc, Bc * Bc - 4 * K * Cc, "a")}`;
      const answer = `$a=${a0}$일 때 해는 $(${x0}, ${y0})$, $a=${a1}$일 때 해는 $(${x1}, ${y1})$`;
      return {
        branch: Cc > 0 ? "상수항이 양수" : "상수항이 음수",
        slots: [yEq(p, k), quad],
        answer,
        steps: [
          "대입한 $x$의 방정식이 일차방정식인 경우와 이차방정식인 경우로 나누어 해가 한 쌍뿐일 조건을 따진다.",
          [
            `첫째 식을 둘째 식에 대입하면 $ax^2${rest.startsWith("-") ? "" : "+"}${rest}=${d}$이고, 정리하면 $${par(At)}x^2${tail}=0$이다.`,
            "대입은 했으나 $x$에 대한 방정식으로 정리하지 못했다.",
            "일차방정식을 $x$에 대하여 풀어 대입하고 $y$에 대한 방정식으로 따져도 된다.",
            `$(${lin})^2$을 전개할 때 가운데 항을 빠뜨렸다.`,
          ],
          [
            `이차항의 계수가 $0$, 곧 $a=${a0}$이면 $${times1(Bc, "x")}${sgn(Cc)}=0$은 일차방정식이고 $x=${x0}$이다. 이때 $y=${y0}$이므로 해는 한 쌍뿐이다.`,
            `$a=${a0}$은 구했으나 그때의 해를 구하지 못했다.`,
            `$a=${a0}$을 둘째 식에 넣고 첫째 식과 연립하여 직접 풀어도 된다.`,
            "이차항의 계수가 $0$이 되는 경우를 따지지 않았다.",
          ],
          [
            `이차항의 계수가 $0$이 아니면 해가 한 쌍뿐이려면 중근을 가져야 한다. 판별식을 $D$라 하면 $D=${wrap(Bc)}^2-4(${At})\\times ${wrap(Cc)}=${Dt}$이고, $D=0$에서 $a=${a1}$이다.`,
            "판별식을 세웠으나 $a$의 값을 구하지 못했다.",
            "좌변이 완전제곱식이 되도록 $a$를 정해도 된다.",
            "판별식을 구할 때 $4ac$의 부호를 잘못 넣었다.",
          ],
          [
            `$a=${a1}$이면 ${text}이고, $${factorT(pc)}=0$이므로 $x=${x1}$이다. 이때 $y=${y1}$이므로 해는 한 쌍뿐이다.`,
            "중근은 구했으나 $y$의 값을 구하지 못했다.",
            "중근은 두 근의 합의 절반이므로 근과 계수의 관계로 구해도 된다.",
            `중근의 부호를 잘못 써서 $x=${-x1}$을 얻었다.`,
          ],
          `따라서 ${answer}이다.`,
        ],
      };
    },
    check([lin, quad]) {
      const [f, g] = split(lin, quad);
      const [, value] = express(f, "y");
      const poly = put(g, "y", value);
      const [a0] = solve([coef(poly, "x", 2)], ["a"]);
      const one = solveSystem(f, put(g, "a", rat(a0)));
      need(one.length === 1, "이차항의 계수가 0일 때 해가 한 쌍이 아닙니다.");
      const D = disc(poly, "x");
      need(degree(D, "a") === 1, "판별식이 a의 일차식이 아닙니다.");
      const [a1] = solve([D], ["a"]);
      const two = solveSystem(f, put(g, "a", rat(a1)));
      need(two.length === 1, "중근일 때 해가 한 쌍이 아닙니다.");
      const [[x0, y0]] = one;
      const [[x1, y1]] = two;
      return res(
        `$a=${tex(a0)}$일 때 해는 $(${tex(x0)}, ${tex(y0)})$, $a=${tex(a1)}$일 때 해는 $(${tex(x1)}, ${tex(y1)})$`,
        [poly],
        [eq("a", a0), eq("x", x0), eq("y", y0)],
        [eq("D", D), eq("a", a1)],
        [eq("x", x1), eq("y", y1)],
      );
    },
  }),
  spec({
    key: "speeds-from-meeting-and-time-gap",
    format: "서술형",
    difficulty: "심화상",
    title: "만난 시각과 걸린 시간의 차로 구하는 두 자동차의 속력",
    ability: "problem_solving",
    plan: "만날 때까지 간 거리의 합으로 일차방정식을, 전체 거리를 가는 데 걸린 시간의 차로 이차방정식을 세워 연립하고, 속력이 양수가 아닌 해를 버린다.",
    why: "시간의 차를 식으로 세운 뒤 분모를 없애 이차방정식으로 바꾸는 것과, 구한 두 쌍 가운데 속력이 될 수 없는 쌍을 버리는 것을 스스로 해야 한다.",
    concepts: [5, 1],
    pre: [SUBST, FACTOR],
    prompt: ["$@$시간", "$@$시간 $@$분"].map(
      (gap) =>
        `$@$킬로미터 떨어진 두 지점에서 두 자동차 $\\mathrm{A}$, $\\mathrm{B}$가 서로를 향해 각각 일정하게 시속 $x$킬로미터, 시속 $y$킬로미터로 동시에 출발하여 $@$시간 후에 만났다. 또 두 지점 사이를 가는 데 $\\mathrm{A}$는 $\\mathrm{B}$보다 ${gap} 더 걸린다. $x$, $y$의 값을 구하시오. 그 과정을 서술하시오.`,
    ),
    args: [
      [30, 60, 2, 3, 1],
      [20, 30, 6, 5, 1],
      [36, 60, 3, 16, 5],
      [60, 80, 3, 7, 4],
      [40, 120, 1, 8, 3],
    ] as [x: number, y: number, t: number, top: number, bottom: number][],
    make(x: number, y: number, t: number, top: number, bottom: number) {
      const Dist = t * (x + y);
      const S0 = x + y;
      need(
        Math.abs(Dist / x - Dist / y - top / bottom) < 1e-9,
        "시간의 차가 맞지 않습니다.",
      );
      const g = gcd(Dist * bottom, top);
      const [K, H] = [(Dist * bottom) / g, top / g];
      const cs = [H, -(H * S0 + 2 * K), K * S0];
      const [text, pc] = settle(cs);
      const xs = rootsOf(pc).map(([u, v]) => u / v);
      const pairs = xs.map((u) => [u, S0 - u] as const);
      const bad = pairs.filter(([u, v]) => u <= 0 || v <= 0);
      need(bad.length === 1, "버리는 쌍이 하나가 아닙니다.");
      const [[xb, yb]] = bad;
      const hT = bottom === 1 ? `${top}` : `\\dfrac{${top}}{${bottom}}`;
      const [whole, minutes] = hoursT(top, bottom);
      const hText = minutes
        ? `$${whole}$시간 $${minutes}$분`
        : `$${whole}$시간`;
      const mult = bottom === 1 ? "xy" : `${bottom}xy`;
      const Ht = times1(H, "xy");
      return {
        branch: bottom === 1 ? "시간의 차가 정수" : "시간의 차에 분이 있음",
        form: minutes ? 1 : 0,
        slots: minutes ? [Dist, t, whole, minutes] : [Dist, t, whole],
        answer: `$x=${x}$, $y=${y}$`,
        steps: [
          "만날 때까지 두 자동차가 간 거리의 합과, 전체 거리를 가는 데 걸린 시간의 차로 두 식을 세운다.",
          [
            `두 자동차가 $${t}$시간 동안 간 거리의 합이 $${Dist}$킬로미터이므로 ${t === 1 ? "" : `$${t}(x+y)=${Dist}$, 곧 `}$x+y=${S0}$이다.`,
            `두 자동차가 간 거리를 $${times1(t, "x")}$, $${times1(t, "y")}$로 나타냈으나 식을 세우지 못했다.`,
            `$\\mathrm{B}$가 간 거리를 $${Dist}-${times1(t, "x")}$로 놓고 $${times1(t, "y")}=${Dist}-${times1(t, "x")}$로 세워도 된다.`,
            "두 자동차가 간 거리의 차가 전체 거리라고 세웠다.",
          ],
          [
            `전체 거리를 가는 데 $\\mathrm{A}$는 $\\dfrac{${Dist}}{x}$시간, $\\mathrm{B}$는 $\\dfrac{${Dist}}{y}$시간이 걸리고${bottom === 1 ? "" : ` ${hText}은 $${hT}$시간이므로`} $\\dfrac{${Dist}}{x}-\\dfrac{${Dist}}{y}=${hT}$이다. $x>0$, $y>0$이므로 양변에 $${mult}$를 곱하면 $${Dist * bottom}y-${Dist * bottom}x=${times1(top, "xy")}$${g === 1 ? "" : `이고, 양변을 $${g}$로 나누면 $${K}(y-x)=${Ht}$`}이다.`,
            "두 자동차가 걸린 시간을 식으로 나타냈으나 시간의 차로 식을 세우지 못했다.",
            `$x+y=${S0}$에서 $y=${S0}-x$를 먼저 넣고 시간의 차의 식을 세워도 된다.`,
            "걸린 시간을 거리와 속력의 곱으로 나타냈다.",
          ],
          [
            `$y=${S0}-x$를 대입하면 $${K}(${S0}-2x)=${times1(H, `x(${S0}-x)`)}$이고, 정리하면 ${text}이다. 좌변을 인수분해하면 $${factorT(pc)}=0$이므로 ${rootsT(pc)}이다.`,
            "대입은 했으나 $x$에 대한 이차방정식으로 정리하지 못했다.",
            `$x=${S0}-y$를 대입하여 $y$에 대한 이차방정식으로 풀어도 된다.`,
            `$${K}(y-x)$에 대입할 때 $y-x$를 $${S0}$로 잘못 바꾸었다.`,
          ],
          [
            `$x=${x}$이면 $y=${y}$이고, $x=${ft(xb)}$이면 $y=${ft(yb)}$이다. 속력은 양수이므로 $y=${ft(yb)}$인 쌍은 버린다.`,
            "두 쌍을 구했으나 속력이 음수인 쌍을 버리지 못했다.",
            `$x+y=${S0}$이고 두 속력이 양수이므로 $0<x<${S0}$인 근만 골라도 된다.`,
            "속력이 음수인 쌍을 답으로 골랐다.",
          ],
          `따라서 $x=${x}$, $y=${y}$이다.`,
        ],
      };
    },
    check([Dist, t, whole, minutes = "0"]) {
      const h = q(Number(whole) * 60 + Number(minutes), 60);
      const f1 = side(`${t}(x+y)=${Dist}`);
      // 시간의 차: Dist/x - Dist/y = h 의 양변에 xy를 곱한 식
      const f2 = minus(
        times(E(Dist), minus(Y, X)),
        times(rat(h), times(X, Y)),
      );
      const [, value] = express(f1, "y");
      const poly = reduced(f1, f2, "y");
      const xs = quadRoots(poly, "x").filter(isReal);
      const pairs = once(xs).map((x) => [x, put(value, "x", x)] as const);
      const good = pairs.filter(([x, y]) => size(x) > 0 && size(y) > 0);
      need(good.length === 1, "속력이 양수인 쌍이 하나가 아닙니다.");
      const [[x, y]] = good;
      return res(
        `$x=${tex(x)}$, $y=${tex(y)}$`,
        [eq("x+y", reduce(plus(x, y)))],
        [rat(h)],
        [poly],
        [eq("x", x), eq("y", y)],
      );
    },
  }),
];
