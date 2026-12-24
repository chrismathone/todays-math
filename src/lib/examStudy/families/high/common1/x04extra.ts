/**
 * HC10104 곱셈공식의 변형 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조를 칸마다 둘(심화상은 둘 이상) 둔다. `args`는 비우고 `more`로
 * 조건을 고른다. 각 구조의 머리 주석에 «무엇이 새로운가»와 가까운 공개 유형을 적는다. HC10101~HC10103 검토에서
 * 배운 것을 처음부터 지킨다: 부분 점수는 «덜 된 상태», 흔한 오류는 정답에 이르지 않는 값, 대안은 정답에 이르는
 * 다른 길, 오답 설명은 그 보기의 값을 계산한 까닭이다. 확장 판끼리의 열쇠(twin)는 답에 쓰이는 값만으로 짓고,
 * 수를 배로 바꾼 조건(상수배)과 x를 -x로 바꾼 조건을 같은 것으로 본다.
 *
 * 검산(check)은 풀이의 변형식과 다른 길로 값을 다시 구한다: 두 수의 거듭제곱의 합은 t^k를 t²-st+m으로 나눈
 * 나머지에서, 세 수의 것은 t³-st²+et-p로 나눈 나머지에서, 정수 조건은 정수 쌍을 모두 넣어 보아서 구한다.
 */
import { E, coef, divide, eq, int, need, only, poly, power, range, res, squareRoot } from "../check";
import { aim as base, rebox, rise, seat, signSafe as baseSafe } from "../more";
import { P, sgn, wrap } from "../mp";
import { spec, type HighCase, type HighSpec, type Wrong } from "../spec";
/** 정답 번호 ⑤가 모자라(d77aaeef4 재검토 7) 목표 ④를 ⑤로 올릴 수 있으면 올린다(`rise`). */
const aim = (item: HighCase, below: number) => base(item, rise(item, below));
const signSafe = (item: HighCase, below: number) => baseSafe(item, rise(item, below));
import { grid, nonzero, span, spread } from "./grid";
import { pair, pairOf, rationalPair, squareFreePart, triple, tripleFamily } from "./same";

const SQUARE = "m3-02-01-c3";
const SQUARE_CHANGE = "m3-02-01-c9";
const ROOT = "m3-01-01-c1";
const VALUE = "m2-01-08-c3";
const BY_FACTOR = "m3-03-01-c5";
const PYTHAGORAS = "m2-08-01-c1";
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 약분한 분수의 글. 상수배로 바꾼 조건을 같은 열쇠로 묶는 데 쓴다. */
const ratio = (a: number, b: number) => {
  const g = gcd(a, b) || 1;
  const [n, d] = b < 0 ? [-a / g, -b / g] : [a / g, b / g];
  return `${n}/${d}`;
};
const T = P.v("x");
const U = P.v("u");
/** x+y=s, xy=m인 두 수의 k제곱의 합: t^k를 t²-st+m으로 나눈 나머지 at+b에서 as+2b */
function pow2(s: number, m: number, k: number): number {
  const [, r] = divide(power(E("x"), k), poly([1, -s, m]));
  return int(coef(r, "x", 1)) * s + 2 * int(coef(r, "x", 0));
}
/** a+b+c=s, ab+bc+ca=e, abc=p인 세 수의 k제곱의 합(k≥3): t^k를 t³-st²+et-p로 나눈 나머지 at²+bt+c에서 */
function pow3(s: number, e: number, p: number, k: number): number {
  const [, r] = divide(power(E("x"), k), poly([1, -s, e, -p]));
  return int(coef(r, "x", 2)) * (s * s - 2 * e) + int(coef(r, "x", 1)) * s + 3 * int(coef(r, "x", 0));
}
/**
 * 합이 s, 두 수씩의 곱의 합이 e, 곱이 p인 세 실수가 있는가: t³-st²+et-p의 판별식이 0 이상.
 * 학생에게 묻지 않고 조건을 고를 때만 쓴다(세 수가 실수가 아닌 조건을 내지 않는다).
 */
const threeReal = (s: number, e: number, p: number) =>
  18 * s * e * p - 4 * s ** 3 * p + s * s * e * e - 4 * e ** 3 - 27 * p * p >= 0;
/** 근호 안에 1이 아닌 제곱수의 약수가 없다(√8처럼 더 간단히 할 수 있는 수를 뺀다). */
const squareFree = (v: number) => [4, 9, 16, 25, 36, 49].every((q) => v % q !== 0);
/** 대각선의 길이의 글: 제곱수이면 자연수, 아니면 근호(근호 안은 제곱수를 약수로 갖지 않는 수만 고른다) */
const diagonal = (n: number) => {
  const r = squareRoot(n);
  return r === undefined ? `\\sqrt{${n}}` : `${r}`;
};
/** 인쇄된 대각선의 길이의 제곱 */
const squareOf = (text: string) => {
  const m = /^\\sqrt\{(\d+)\}$/.exec(text);
  return m ? Number(m[1]) : int(text) ** 2;
};
const sign = (v: number, plus: string, minus: string) => (v > 0 ? plus : minus);
/** k√n의 글(n은 제곱 인수가 없는 수, n=1이면 정수 k) */
const surd = (k: number, n: number) =>
  n === 1 ? `${k}` : `${k === 1 ? "" : k === -1 ? "-" : k}\\sqrt{${n}}`;

/**
 * HC10104 새 구조 검토(msg_a6db7b2d4cae) 뒤 뺀 구조. 조건 해석이나 경우 나누기가 표시(심화중 이상은 둘 이상)에 못
 * 미치고, 조건을 더해 맞추면 다른 구조(남긴 것)와 같아진다. 코드는 지우지 않고 이 목록으로 출제에서 뺀다 — 늘린
 * 판의 번호를 다시 맞대어 볼 때 무엇이 빠졌는지 남긴다.
 * - three-squares-from-reciprocal-sum(217~224), squares-from-two-shifted-triple-products(211~216),
 *   reciprocal-gap-from-equation(240~243): 심화하인데 해석이 하나다.
 * - fraction-of-squares-over-other(253~256), three-squares-from-cube-sum(275~280), pair-sums-products-from-three
 *   (288~293), sum-from-reciprocal-squares(303~308): 심화중인데 공식에 차례로 넣거나 해석이 하나다.
 * - sixth-powers-from-two-quadratic-forms(346~353), fraction-of-cubes-over-product(371~378): 심화상인데 해석이
 *   하나 이하다.
 */
const DROPPED = new Set([
  "three-squares-from-reciprocal-sum",
  "squares-from-two-shifted-triple-products",
  "reciprocal-gap-from-equation",
  "fraction-of-squares-over-other",
  "three-squares-from-cube-sum",
  "pair-sums-products-from-three",
  "sum-from-reciprocal-squares",
  "sixth-powers-from-two-quadratic-forms",
  "fraction-of-cubes-over-product",
]);

/**
 * fourth-power-gap-with-order 의 문항. `omit`은 «x+y를 빠뜨렸다» 오답의 부호다: 1이 맞는 값 (x²+y²)(x-y)이고,
 * -1은 89047474a 의 판(-Qd로 적어 설명과 값이 어긋났다 — 재검토 1 · 2)이다. -1은 고를 때만 쓴다(`More.pickAs`).
 */
function fourthGap(Q: number, m: number, omit: 1 | -1): HighCase {
  const [p, d] = [Math.sqrt(Q + 2 * m), Math.sqrt(Q - 2 * m)];
  const v = -Q * p * d;
  // 부호만 다른 짝이 정답 하나뿐인 보기를 두지 않는다(d77aaeef4 재검토 5와 같은 결함: 102~105).
  return signSafe(
    {
      branch: m < 0 ? "x가 양수" : "x가 음수",
      slots: [Q, m],
      answer: `$${v}$`,
      steps: [
        `$x>y$이므로 $x-y>0$이다. $y\\ge 0$이면 $|x|<y$에서 $x<y$가 되어 $x>y$에 어긋나므로 $y<0$이고, $x\\le |x|<|y|=-y$이므로 $x+y<0$이다.`,
        `$(x-y)^2=x^2+y^2-2xy=${Q}-2\\times ${wrap(m)}=${d * d}$이므로 $x-y=${d}$이다.`,
        `$(x+y)^2=x^2+y^2+2xy=${Q}+2\\times ${wrap(m)}=${p * p}$이므로 $x+y=-${p}$이다.`,
        `$x^4-y^4=(x^2+y^2)(x+y)(x-y)$이므로 그 값은 $${Q}\\times (-${p})\\times ${d}=${v}$이다.`,
      ],
      wrong: ([
        ...fourthGapWrong(Q, p, d)
          .map(([w, why]): Wrong => [why === OMIT_SUM ? omit * Number(w) : w, why])
          // 89047474a 재검토 뒤에 더한 실제 잘못. 고칠 판에만 둔다(고를 때 쓰는 옛 판의 정답 번호를 바꾸지 않는다).
          .filter(([, why]) => omit === 1 || why !== ADDED_SUM),
        // |x|<|y|이면 x⁴<y⁴이라 답은 음수이다. 양수인 보기(부호만 바꾼 값 포함)는 조건 하나로 지워진다.
      ] as Wrong[]).filter(([w]) => Number(w) < 0),
    },
    // 고른 네 조건의 [Q, m] 해시가 정답을 ② · ③에만 놓아 순서를 바꾸어 해시한다(HC10104 시험).
    seat([m, Q]),
  );
}
const OMIT_SUM = "$x^2-y^2=(x+y)(x-y)$에서 $x+y$를 빠뜨렸다.";
/**
 * fourth-power-gap-with-order 의 실제 잘못 모두(걸러 내기 전). 값은 설명대로 x+y=-p, x-y=d, x²+y²=Q 로 계산한다.
 * 시험이 이 표를 설명마다 다시 계산해 견준다(89047474a 재검토 2).
 */
export function fourthGapWrong(Q: number, p: number, d: number): Wrong[] {
  const [S, D] = [-p, d];
  return [
    [-Q * S * D, "$|x|<|y|$를 쓰지 않고 $x+y$를 양수로 골랐다."],
    [S * S * S * D, "$x^2+y^2$ 대신 $(x+y)^2$의 값을 곱했다."],
    [Q * S * D * D, "$x-y$ 대신 $(x-y)^2$의 값을 곱했다."],
    [Q * S * S * D, "$x+y$ 대신 $(x+y)^2$의 값을 곱했다."],
    [D * D * S * D, "$x^2+y^2$ 대신 $(x-y)^2$의 값을 곱했다."],
    [(S * S + D * D) * S * D, "$x^2+y^2$ 대신 $(x+y)^2+(x-y)^2$의 값을 곱했다."],
    // 정답보다 큰 실제 잘못이 모자라 정답이 ③ · ④에만 놓였다(d77aaeef4 재검토 반영 뒤 100~103).
    [Q * D, OMIT_SUM],
    [Q * S, "$x^2-y^2=(x+y)(x-y)$에서 $x-y$를 빠뜨렸다."],
    // 정답보다 큰 실제 잘못이 둘뿐인 조건(74, 35)에서 정답이 ③에만 놓여 한 유형의 정답 자리가 둘이 되었다.
    [Q * (S + D), ADDED_SUM],
  ];
}
const ADDED_SUM = "$x^2-y^2=(x+y)(x-y)$에서 $x+y$와 $x-y$를 곱하지 않고 더했다.";

const drafted: readonly HighSpec[] = [
  /* ── 기본 · 객관식 ──
   * 새로운 것: 합과 곱으로 세제곱의 합을 구한다(공개한 기본 객관식은 두 수의 차 · 곱을 구하는 제곱의 변형뿐이다). */
  spec<[number, number]>({
    key: "cube-sum-from-sum-and-product",
    format: "객관식",
    difficulty: "기본",
    title: "합과 곱으로 구하는 세제곱의 합",
    ability: "calculation",
    plan: "합의 세제곱을 전개한 식에서 3xy(x+y)를 빼어 세제곱의 합을 구한다.",
    why: "변형식 x³+y³=(x+y)³-3xy(x+y)에 합과 곱을 넣는 한 번의 적용이다.",
    concepts: [2],
    pre: [VALUE],
    prompt: "$x+y=@$, $xy=@$일 때, $x^3+y^3$의 값은?",
    args: [],
    more: {
      domain: "x+y는 ±2~9, xy는 ±1~15",
      when: "x, y가 서로 다른 실수가 되도록 (x+y)²>4xy이다.",
      branch: "곱이 양수 / 음수",
      load: "답의 절댓값 800 이하",
      each: () =>
        spread(
          grid(nonzero(9), nonzero(15)).filter(([s]) => Math.abs(s) >= 2) as [number, number][],
          "cube-sum-from-sum-and-product",
        ),
      test: (s, m) =>
        (s * s <= 4 * m && "실수가 아님") ||
        (rationalPair(s, m) && "두 수가 유리수(차가 필요한 유형에 남긴다)") ||
        (Math.abs(s ** 3 - 3 * m * s) > 800 && "값이 큼"),
      // x, y를 -x, -y로 바꾸면 합의 부호만 바뀌고 답은 부호만 바뀐다.
      twin: (s, m) => `${Math.abs(s)}|${m}`,
      same: (s, m) => [pairOf(s, m)],
      count: 4,
    },
    make(s, m) {
      const c = s ** 3 - 3 * m * s;
      return aim(
        {
          branch: sign(m, "곱이 양수", "곱이 음수"),
          slots: [s, m],
          answer: `$${c}$`,
          steps: [
            `$(x+y)^3=x^3+y^3+3xy(x+y)$이므로 $x^3+y^3=(x+y)^3-3xy(x+y)$이다.`,
            `값을 대입하면 $x^3+y^3=${wrap(s)}^3-3\\times ${wrap(m)}\\times ${wrap(s)}=${c}$이다.`,
          ],
          wrong: [
            [s ** 3 + 3 * m * s, "$3xy(x+y)$를 빼지 않고 더했다."],
            [s ** 3 - 3 * m, "$3xy$에 $x+y$를 곱하지 않았다."],
            [s ** 3 - m * s, "$3xy(x+y)$에서 $3$을 빠뜨렸다."],
            [s ** 3 - 2 * m * s, "$(x+y)(x^2+y^2)$을 세제곱의 합으로 보았다."],
            [s ** 3, "$(x+y)^3$을 그대로 $x^3+y^3$으로 보았다."],
            [s ** 3 - 4 * m * s, "$x^3+y^3=(x+y)(x^2-xy+y^2)$에서 $x^2-xy+y^2$을 $(x+y)^2-4xy$로 계산했다."],
          ],
        },
        seat([s, m]),
      );
    },
    check([s, m]) {
      const [S, M] = [int(s), int(m)];
      need(S * S > 4 * M);
      return res(pow2(S, M, 3));
    },
  }),

  /* 새로운 것: 분수 꼴의 대칭식을 통분해 «제곱의 합 ÷ 곱»으로 바꾼다. */
  spec<[number, number]>({
    key: "ratio-sum-from-sum-and-product",
    format: "객관식",
    difficulty: "기본",
    title: "합과 곱으로 구하는 두 분수의 합",
    ability: "understanding",
    plan: "통분하여 분자를 제곱의 합으로, 분모를 곱으로 나타낸다.",
    why: "통분한 분자가 x²+y²임을 보고 변형식 하나를 쓰면 된다.",
    concepts: [1],
    pre: [SQUARE_CHANGE, "m2-02-01-c3"],
    prompt: "$x+y=@$, $xy=@$일 때, $\\dfrac{y}{x}+\\dfrac{x}{y}$의 값은?",
    args: [],
    more: {
      domain: "x+y는 ±2~10, xy는 ±1~12이고 xy가 (x+y)²의 약수",
      when: "답이 정수가 되도록 xy가 (x+y)²을 나누고, x, y가 서로 다른 실수이다.",
      branch: "곱이 양수 / 음수",
      load: "답의 절댓값 100 이하",
      each: () =>
        spread(
          grid(nonzero(10), nonzero(12)).filter(([s]) => Math.abs(s) >= 2) as [number, number][],
          "ratio-sum-from-sum-and-product",
        ),
      test: (s, m) =>
        // |xy|=1이면 마지막 나눗셈을 빠뜨려도 답(또는 그 부호만 바꾼 값)이 나온다(d77aaeef4 재검토 6: 15, 17, 18).
        (Math.abs(m) === 1 && "곱이 ±1") ||
        (s * s <= 4 * m && "실수가 아님") ||
        ((s * s) % m !== 0 && "답이 정수가 아님") ||
        (Math.abs((s * s - 2 * m) / m) > 100 && "값이 큼"),
      twin: (s, m) => `${Math.abs(s)}|${m}`,
      same: (s, m) => [pairOf(s, m)],
      count: 4,
    },
    make(s, m) {
      const Q = s * s - 2 * m;
      const v = Q / m;
      const byS = Q % s === 0 ? ([[Q / s, "$x^2+y^2$을 $xy$ 대신 $x+y$로 나누었다."]] as [number, string][]) : [];
      // 정답보다 작은 잘못이 하나뿐이면 정답이 늘 ① · ② 자리에 놓인다(HC10104 시험: 넷 모두 ②).
      const low = [
        ...((s - 2 * m) % m === 0 ? [[(s - 2 * m) / m, "$x^2+y^2$을 구할 때 $x+y$를 제곱하지 않았다."]] : []),
        ...(Q % (2 * m) === 0 ? [[Q / (2 * m), "$xy$ 대신 $2xy$로 나누었다."]] : []),
      ] as [number, string][];
      return aim(
        {
          branch: sign(m, "곱이 양수", "곱이 음수"),
          slots: [s, m],
          answer: `$${v}$`,
          steps: [
            `통분하면 $\\dfrac{y}{x}+\\dfrac{x}{y}=\\dfrac{x^2+y^2}{xy}$이다.`,
            `$x^2+y^2=(x+y)^2-2xy=${wrap(s)}^2-2\\times ${wrap(m)}=${Q}$이다.`,
            `따라서 구하는 값은 $${Q}\\div ${wrap(m)}=${v}$이다.`,
          ],
          wrong: [
            ...low,
            [(s * s - 4 * m) / m, "분자에 $x^2+y^2$ 대신 $(x-y)^2$을 썼다."],
            [Q, "분자 $x^2+y^2$만 구하고 $xy$로 나누지 않았다."],
            [(s * s) / m, "분자에 $x^2+y^2$ 대신 $(x+y)^2$을 썼다."],
            [(s * s + 2 * m) / m, "$x^2+y^2$을 $(x+y)^2+2xy$로 계산했다."],
            ...byS,
            // 정답 자리가 ②에 몰려(d77aaeef4 재검토 반영 뒤 15~18 모두 ②) 양쪽에 실제 잘못을 하나씩 더한다.
            [(s * s - 3 * m) / m, "분자 $x^2+y^2$을 $(x+y)^2-3xy$로 계산했다."],
            [(s * s - m) / m, "분자 $x^2+y^2$을 $(x+y)^2-xy$로 계산했다."],
          ],
        },
        seat([s, m]),
      );
    },
    check([s, m]) {
      const [S, M] = [int(s), int(m)];
      need(S * S > 4 * M);
      const Q = pow2(S, M, 2);
      need(Q % M === 0);
      return res(Q / M, eq("x^2+y^2", Q));
    },
  }),

  /* ── 기본 · 단답형 ──
   * 새로운 것: 차와 곱에서 합의 제곱을 구한다(공개한 gap-from-sum-and-product의 거꾸로). */
  spec<[number, number]>({
    key: "sum-square-from-gap-and-product",
    format: "단답형",
    difficulty: "기본",
    title: "차와 곱으로 구하는 합의 제곱",
    ability: "understanding",
    plan: "합의 제곱과 차의 제곱이 곱의 네 배만큼 다름을 쓴다.",
    why: "(x+y)²=(x-y)²+4xy를 한 번 쓰면 된다.",
    concepts: [1],
    pre: [SQUARE_CHANGE],
    prompt: "$x-y=@$, $xy=@$일 때, $(x+y)^2$의 값을 구하시오.",
    args: [],
    more: {
      domain: "x-y는 ±1~9, xy는 ±1~20",
      when: "합의 제곱이 양수이다.",
      branch: "곱이 양수 / 음수",
      load: "답 200 이하",
      each: () => spread(grid(nonzero(9), nonzero(20)), "sum-square-from-gap-and-product"),
      test: (d, m) =>
        (d * d + 4 * m <= 0 && "합의 제곱이 양수가 아님") ||
        (Number.isInteger(Math.sqrt(d * d + 4 * m)) && "두 수가 유리수(차가 필요한 유형에 남긴다)") ||
        (d * d + 4 * m > 200 && "값이 큼"),
      twin: (d, m) => `${Math.abs(d)}|${m}`,
      same: (d, m) => [pair(d * d + 4 * m, d * d)],
      count: 4,
    },
    make(d, m) {
      const v = d * d + 4 * m;
      return {
        branch: sign(m, "곱이 양수", "곱이 음수"),
        slots: [d, m],
        answer: `$${v}$`,
        steps: [
          `$(x+y)^2=x^2+2xy+y^2$, $(x-y)^2=x^2-2xy+y^2$이므로 $(x+y)^2=(x-y)^2+4xy$이다.`,
          `값을 대입하면 $(x+y)^2=${wrap(d)}^2+4\\times ${wrap(m)}=${v}$이다.`,
        ],
      };
    },
    check([d, m]) {
      const [D, M] = [int(d), int(m)];
      // x=y+d를 넣어 (2y+d)²=4(y²+dy)+d²=4xy+d²로 다시 구한다.
      const v = 4 * M + D * D;
      need(v > 0);
      return res(v);
    },
  }),

  /* 새로운 것: 세 수의 합과 제곱의 합에서 두 수씩의 곱의 합을 거꾸로 구한다(공개한 squares-of-three-gaps는
   * 곱의 합이 주어진다). */
  spec<[number, number]>({
    key: "pair-sum-from-three-squares",
    format: "단답형",
    difficulty: "기본",
    title: "세 수의 합과 제곱의 합으로 구하는 곱의 합",
    ability: "understanding",
    plan: "세 수의 합의 제곱을 전개한 식을 두 수씩의 곱의 합에 대하여 정리한다.",
    why: "(a+b+c)²=a²+b²+c²+2(ab+bc+ca)를 거꾸로 읽는 한 번의 적용이다.",
    concepts: [4],
    pre: [SQUARE, VALUE],
    prompt: "$a+b+c=@$, $a^2+b^2+c^2=@$일 때, $ab+bc+ca$의 값을 구하시오.",
    args: [],
    more: {
      domain: "a+b+c는 ±1~9, ab+bc+ca는 ±1~20",
      when: "세 실수가 있도록 3(a²+b²+c²)≥(a+b+c)²이다.",
      branch: "곱의 합이 양수 / 음수",
      load: "제곱의 합 120 이하",
      each: () =>
        spread(
          grid(nonzero(9), nonzero(20)).map(([s, e]) => [s, s * s - 2 * e] as [number, number]),
          "pair-sum-from-three-squares",
        ),
      test: (s, Q) => (Q <= 0 && "제곱의 합이 양수가 아님") || (3 * Q < s * s && "실수가 아님") || (Q > 120 && "값이 큼"),
      twin: (s, Q) => `${Math.abs(s)}|${Q}`,
      same: (s, Q) => [tripleFamily(s, (s * s - Q) / 2)],
      count: 6,
    },
    make(s, Q) {
      const e = (s * s - Q) / 2;
      return {
        branch: sign(e, "곱의 합이 양수", "곱의 합이 음수"),
        slots: [s, Q],
        answer: `$${e}$`,
        steps: [
          `$(a+b+c)^2=a^2+b^2+c^2+2(ab+bc+ca)$이다.`,
          `값을 대입하면 $${wrap(s)}^2=${Q}+2(ab+bc+ca)$이므로 $2(ab+bc+ca)=${2 * e}$이다.`,
          `따라서 $ab+bc+ca=${e}$이다.`,
        ],
      };
    },
    check([s, Q]) {
      const [S, Qv] = [int(s), int(Q)];
      need(3 * Qv >= S * S);
      const twice = S * S - Qv;
      need(twice % 2 === 0);
      return res(twice / 2, eq("2(ab+bc+ca)", twice));
    },
  }),

  /* ── 기본 · 서술형 ──
   * 새로운 것: 두 정사각형의 둘레의 합과 넓이의 합에서 한 변의 길이의 차를 구한다. 공개한 squares-on-rectangle-sides
   * 는 둘레와 넓이에서 제곱의 합을 구한다(이 구조는 제곱의 합이 주어지고 차를 묻는다). */
  spec<[number, number]>({
    key: "two-squares-side-gap",
    format: "서술형",
    difficulty: "기본",
    title: "둘레의 합과 넓이의 합으로 구하는 두 정사각형의 변의 차",
    ability: "problem_solving",
    plan: "둘레의 합에서 변의 합을, 넓이의 합에서 제곱의 합을 얻고 차의 제곱을 구한다.",
    why: "도형의 조건을 합과 제곱의 합으로 옮긴 뒤 변형식과 크기 조건을 쓴다.",
    concepts: [1],
    pre: [SQUARE_CHANGE, ROOT],
    prompt:
      "두 정사각형의 둘레의 길이의 합이 $@$이고 넓이의 합이 $@$이다. 큰 정사각형의 한 변의 길이에서 작은 정사각형의 한 변의 길이를 뺀 값을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "두 변의 합 s는 3~20, 차 g는 1~s-1(s, g의 홀짝이 같음)",
      when: "두 변의 길이가 양의 정수이다.",
      branch: "변의 차가 홀수 / 짝수",
      load: "넓이의 합 300 이하",
      each: () =>
        spread(
          grid(span(3, 20), span(1, 19))
            .filter(([s, g]) => g < s && (s - g) % 2 === 0)
            .map(([s, g]) => [4 * s, (s * s + g * g) / 2] as [number, number]),
          "two-squares-side-gap",
        ),
      test: (_, Q) => Q > 300 && "값이 큼",
      // 두 변을 같은 배로 늘인 조건은 같은 문제이다.
      twin: (L, Q) => {
        const s = L / 4;
        const g = Math.sqrt(2 * Q - s * s);
        return ratio(g, s);
      },
      same: (L, Q) => [pair((L / 4) ** 2, 2 * Q - (L / 4) ** 2)],
      count: 4,
    },
    make(L, Q) {
      const s = L / 4;
      const g = Math.sqrt(2 * Q - s * s);
      const xy = (s * s - Q) / 2;
      return {
        branch: g % 2 ? "변의 차가 홀수" : "변의 차가 짝수",
        slots: [L, Q],
        answer: `$${g}$`,
        steps: [
          `두 정사각형의 한 변의 길이를 각각 $x$, $y$($x>y>0$)라 한다.`,
          [
            `둘레의 길이의 합에서 $4x+4y=${L}$이므로 $x+y=${s}$이다.`,
            `둘레의 길이의 합을 $4x+4y=${L}$로 나타냈으나 $x+y$를 구하지 않았다.`,
            `두 정사각형의 둘레의 합의 $\\dfrac{1}{4}$이 한 변의 길이의 합임을 바로 써도 된다.`,
            `둘레를 $2(x+y)$로 보아 $x+y=${L / 2}$로 썼다.`,
          ],
          [
            `넓이의 합에서 $x^2+y^2=${Q}$이므로 $(x-y)^2=2(x^2+y^2)-(x+y)^2=2\\times ${Q}-${s}^2=${g * g}$이다.`,
            `$x^2+y^2=${Q}$로 나타냈으나 $(x-y)^2$을 구하지 않았다.`,
            `$xy=\\dfrac{(x+y)^2-(x^2+y^2)}{2}=${xy}$를 구한 뒤 $(x-y)^2=(x+y)^2-4xy$로 구해도 된다.`,
            `$(x-y)^2$을 $(x+y)^2-2xy$로 계산하였다.`,
          ],
          [
            `$x>y$이므로 $x-y$는 양수이고 $x-y=${g}$이다.`,
            `$(x-y)^2=${g * g}$에서 $x-y=\\pm ${g}$까지만 구하였다.`,
            `$x+y$와 $x-y$의 제곱으로 $x$, $y$를 각각 구하여 빼도 된다.`,
            `음수인 $-${g}$를 답으로 하였다.`,
          ],
          `따라서 큰 정사각형의 한 변의 길이에서 작은 정사각형의 한 변의 길이를 뺀 값은 $${g}$이다.`,
        ],
      };
    },
    check([L, Q]) {
      const [Lv, Qv] = [int(L), int(Q)];
      need(Lv % 4 === 0);
      const S = Lv / 4;
      const twice = S * S - Qv;
      need(twice % 2 === 0 && twice > 0);
      // 곱으로 다시 구한다: (x-y)²=(x+y)²-4xy
      const g = squareRoot(S * S - 2 * twice);
      need(g !== undefined && g > 0 && g < S);
      return res(g!, eq("x+y", S), g! * g!, eq("x-y", g!));
    },
  }),

  /* 새로운 것: x+1/x에서 제곱의 합과 세제곱의 합을 잇달아 구한다(공개한 two-squares-from-reciprocal-gap은
   * x-1/x에서 제곱만 다룬다). */
  spec<[number]>({
    key: "reciprocal-cubes-from-sum",
    format: "서술형",
    difficulty: "기본",
    title: "x+1/x로 구하는 제곱의 합과 세제곱의 합",
    ability: "calculation",
    plan: "양변을 제곱하고, 합의 세제곱의 전개식에서 세제곱의 합을 구한다.",
    why: "x와 1/x의 곱이 1임을 써서 두 변형식을 차례로 적용한다.",
    concepts: [3],
    pre: [SQUARE_CHANGE, VALUE],
    prompt:
      "$x+\\dfrac{1}{x}=@$일 때, $x^2+\\dfrac{1}{x^2}$의 값과 $x^3+\\dfrac{1}{x^3}$의 값을 차례로 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "x+1/x는 ±11~16",
      when: "x가 실수이고 1이 아니도록 x+1/x의 절댓값이 3 이상이다. 3~10은 같은 x+1/x를 쓰는 다른 유형(공개 · 네제곱)에 남긴다.",
      branch: "합이 양수 / 음수",
      load: "답의 절댓값 4100 이하",
      each: () => spread(nonzero(16).filter((k) => Math.abs(k) >= 11).map((k) => [k] as [number]), "reciprocal-cubes-from-sum"),
      twin: (k) => `${Math.abs(k)}`,
      same: (k) => [pair(k * k, k * k - 4)],
      count: 4,
    },
    make(k) {
      const Q = k * k - 2;
      const C = k ** 3 - 3 * k;
      return {
        branch: sign(k, "합이 양수", "합이 음수"),
        slots: [k],
        answer: `$${Q}$, $${C}$`,
        steps: [
          `$\\dfrac{1}{x}$이 있으므로 $x\\ne 0$이다.`,
          `$x\\times \\dfrac{1}{x}=1$이므로 $x$와 $\\dfrac{1}{x}$을 곱이 $1$인 두 수로 보고 곱셈 공식을 변형한다.`,
          [
            `양변을 제곱하면 $x^2+2+\\dfrac{1}{x^2}=${k * k}$이므로 $x^2+\\dfrac{1}{x^2}=${k * k}-2=${Q}$이다.`,
            `양변을 제곱하여 $x^2+2+\\dfrac{1}{x^2}=${k * k}$까지 썼다.`,
            `$x^2+\\dfrac{1}{x^2}=\\left(x+\\dfrac{1}{x}\\right)^2-2$를 바로 써도 된다.`,
            `가운데 항 $2$를 빠뜨려 $x^2+\\dfrac{1}{x^2}=${k * k}$이라 하였다.`,
          ],
          [
            `$\\left(x+\\dfrac{1}{x}\\right)^3=x^3+\\dfrac{1}{x^3}+3\\left(x+\\dfrac{1}{x}\\right)$이므로 $x^3+\\dfrac{1}{x^3}=${wrap(k)}^3-3\\times ${wrap(k)}=${C}$이다.`,
            `$\\left(x+\\dfrac{1}{x}\\right)^3$을 전개하는 식을 세웠으나 $x^3+\\dfrac{1}{x^3}$에 대하여 정리하지 않았다.`,
            `$x^3+\\dfrac{1}{x^3}=\\left(x+\\dfrac{1}{x}\\right)\\left(x^2-1+\\dfrac{1}{x^2}\\right)=${wrap(k)}\\times ${Q - 1}$로 구해도 된다.`,
            `$3\\left(x+\\dfrac{1}{x}\\right)$를 빼지 않고 $${k ** 3}$이라 하였다.`,
          ],
          `따라서 구하는 값은 차례로 $${Q}$, $${C}$이다.`,
        ],
      };
    },
    check([k]) {
      const K = int(k);
      need(Math.abs(K) > 2);
      // x와 1/x를 합이 K, 곱이 1인 두 수로 보고 거듭제곱의 합을 구한다.
      const [Q, C] = [pow2(K, 1, 2), pow2(K, 1, 3)];
      return res(`$${Q}$, $${C}$`, Q, C);
    },
  }),

  /* ── 응용 · 객관식 ──
   * 새로운 것: 제곱의 합과 곱, 크기 조건에서 세제곱의 차를 구한다(공개한 cubes-with-sign-condition은 세제곱의
   * 합이고 부호 조건으로 합을 정한다 — 이 구조는 차를 정하고 x²+xy+y²을 곱한다). */
  spec<[number, number]>({
    key: "cube-gap-from-squares-and-product",
    format: "객관식",
    difficulty: "응용",
    title: "제곱의 합과 곱으로 구하는 세제곱의 차",
    ability: "problem_solving",
    plan: "차의 제곱을 구해 크기 조건으로 차를 정하고, x³-y³=(x-y)(x²+xy+y²)를 쓴다.",
    why: "차의 부호를 조건으로 정하고 세제곱의 차의 인수에 주어진 값을 그대로 넣는다.",
    concepts: [1, 2],
    pre: [SQUARE_CHANGE, ROOT],
    prompt: "$x>y$인 두 실수 $x$, $y$에 대하여 $x^2+y^2=@$, $xy=@$일 때, $x^3-y^3$의 값은?",
    args: [],
    more: {
      domain: "x-y=d는 1~8, xy=m은 ±1~20, 제곱의 합은 d²+2m",
      when: "x, y가 실수이도록 (x+y)²=d²+4m≥0이다.",
      branch: "곱이 양수 / 음수",
      load: "답의 절댓값 1500 이하",
      each: () =>
        spread(
          grid(span(1, 8), nonzero(20)).map(([d, m]) => [d * d + 2 * m, m] as [number, number]),
          "cube-gap-from-squares-and-product",
        ),
      test: (Q, m) => {
        const d2 = Q - 2 * m;
        return (Q <= 0 && "제곱의 합이 양수가 아님") || (d2 + 4 * m < 0 && "실수가 아님") ||
          (Math.abs(Math.sqrt(d2) * (Q + m)) > 1500 && "값이 큼");
      },
      // x, y를 같은 배로 늘인 조건은 같은 문제이다(제곱의 합과 곱이 함께 k²배).
      twin: (Q, m) => ratio(m, Q),
      same: (Q, m) => [pair(Q + 2 * m, Q - 2 * m)],
      count: 4,
    },
    make(Q, m) {
      const d = Math.sqrt(Q - 2 * m);
      const v = d * (Q + m);
      return aim(
        {
          branch: sign(m, "곱이 양수", "곱이 음수"),
          slots: [Q, m],
          answer: `$${v}$`,
          steps: [
            `$(x-y)^2=x^2+y^2-2xy=${Q}-2\\times ${wrap(m)}=${d * d}$이고 $x>y$이므로 $x-y=${d}$이다.`,
            `$x^3-y^3=(x-y)(x^2+xy+y^2)=${d}\\times (${Q}${sgn(m)})=${v}$이다.`,
          ],
          wrong: ([
            // 정답의 부호만 바꾼 보기(«x>y를 쓰지 않았다»)는 부호가 다른 짝이 그것 하나뿐이라 풀지 않고 고른다
            // (d77aaeef4 재검토 5: 61~63). 다른 길의 실제 잘못으로 바꾼다.
            [d ** 3 - 3 * m * d, "$x^3-y^3=(x-y)^3+3xy(x-y)$에서 $3xy(x-y)$를 더하지 않고 뺐다."],
            [d * (Q - m), "$x^2+xy+y^2$ 대신 $x^2-xy+y^2$을 곱했다."],
            [d * d * (Q + m), "$x-y$ 대신 $(x-y)^2$을 곱했다."],
            [d ** 3, "$(x-y)^3$을 그대로 $x^3-y^3$으로 보았다."],
            [d * Q, "$x^2+xy+y^2$에서 $xy$를 빠뜨렸다."],
            // 곱이 음수이면 정답보다 작은 잘못이 없어 정답이 ①에만, 양수이면 큰 잘못이 하나뿐이라 ④ · ⑤에만 놓였다.
            [d * (Q + 2 * m), "$x^2+xy+y^2$ 대신 $(x+y)^2=x^2+2xy+y^2$을 곱했다."],
            // x>y이면 x³>y³이라 답은 양수이다. 음수인 보기는 조건 하나로 지워진다(재검토 반영 뒤 60 ①).
          ] as Wrong[]).filter(([w]) => Number(w) > 0),
        },
        seat([m, Q]),
      );
    },
    check([Q, m]) {
      const [Qv, M] = [int(Q), int(m)];
      need(Qv + 2 * M >= 0);
      const d = squareRoot(Qv - 2 * M);
      need(d !== undefined && d > 0);
      // (x-y)³+3xy(x-y)로 다시 구한다.
      return res(d! ** 3 + 3 * M * d!, d! * d!);
    },
  }),

  /* 새로운 것: 이차식이 0이 되는 조건을 x로 나누어 x-1/x로 바꾼 뒤 네제곱의 합까지 두 번 제곱한다.
   * (처음 판은 x²-kx+1=0에서 x+1/x를 얻었으나, 같은 x+1/x를 쓰는 공개 · 새 유형과 «같은 수»가 겹쳐 남는 k가 없었다.) */
  spec<[string]>({
    key: "reciprocal-fourth-from-equation",
    format: "객관식",
    difficulty: "응용",
    title: "등식을 x로 나누어 구하는 네제곱의 합",
    ability: "reasoning",
    plan: "x가 0이 아님을 보이고 양변을 x로 나누어 x-1/x를 얻은 뒤 두 번 제곱한다.",
    why: "주어진 등식을 x-1/x의 값으로 바꾸는 판단이 먼저이고, 제곱할 때 부호가 바뀌는 항을 다룬다.",
    concepts: [3],
    pre: [SQUARE_CHANGE, "m2-02-01-c3"],
    prompt: "$x$가 $@=0$을 만족할 때, $x^4+\\dfrac{1}{x^4}$의 값은?",
    args: [],
    more: {
      domain: "x²-kx-1에서 k는 ±1~13",
      when: "상수항이 -1이므로 x는 늘 0이 아닌 실수이다.",
      branch: "x의 계수가 음수 / 양수",
      load: "답 31000 이하",
      each: () =>
        spread(
          nonzero(13).map((k) => [T.pow(2).plus(T.times(-k)).minus(1).tex] as [string]),
          "reciprocal-fourth-from-equation",
        ),
      twin: (f) => `${Math.abs(int(coef(E(f), "x", 1)))}`,
      // x와 -1/x: 합이 k, 곱이 -1
      same: (f) => [pairOf(-int(coef(E(f), "x", 1)), -1)],
      count: 4,
    },
    make(f) {
      const k = -int(coef(E(f), "x", 1));
      const Q = k * k + 2;
      const F = Q * Q - 2;
      return aim(
        {
          branch: k > 0 ? "x의 계수가 음수" : "x의 계수가 양수",
          slots: [f],
          answer: `$${F}$`,
          steps: [
            `$x=0$이면 좌변이 $-1$이 되어 등식이 성립하지 않으므로 $x\\ne 0$이다. 양변을 $x$로 나누면 $x${sgn(-k)}-\\dfrac{1}{x}=0$, 곧 $x-\\dfrac{1}{x}=${k}$이다.`,
            `$x^2+\\dfrac{1}{x^2}=\\left(x-\\dfrac{1}{x}\\right)^2+2=${wrap(k)}^2+2=${Q}$이다.`,
            `$x^4+\\dfrac{1}{x^4}=\\left(x^2+\\dfrac{1}{x^2}\\right)^2-2=${Q}^2-2=${F}$이다.`,
          ],
          wrong: [
            [Q * Q, "마지막에 $2$를 빼지 않았다."],
            [(k * k - 2) ** 2 - 2, "$x^2+\\dfrac{1}{x^2}$을 구할 때 $2$를 더하지 않고 뺐다."],
            [k ** 4 - 2, `$x^2+\\dfrac{1}{x^2}$을 $\\left(x-\\dfrac{1}{x}\\right)^2=${k * k}$로 보았다.`],
            [Q * Q + 2, "마지막에 $2$를 빼지 않고 더했다."],
            [(k * k + 4) ** 2 - 2, "$x^2+\\dfrac{1}{x^2}$을 $\\left(x-\\dfrac{1}{x}\\right)^2+4$로 계산했다."],
            [Q * Q - 4, "$x^4+\\dfrac{1}{x^4}$을 $\\left(x^2+\\dfrac{1}{x^2}\\right)^2-4$로 계산했다."],
            // 정답보다 작은 잘못이 셋뿐이라 정답이 ⑤에 놓이지 않았다(d77aaeef4 재검토 7).
            [k ** 4 + 2, "$x^4+\\dfrac{1}{x^4}$을 $\\left(x-\\dfrac{1}{x}\\right)^4+2$로 계산했다."],
          ],
        },
        seat([f]),
      );
    },
    check([f]) {
      const g = E(f);
      need(int(coef(g, "x", 2)) === 1 && int(coef(g, "x", 0)) === -1);
      const K = -int(coef(g, "x", 1));
      need(K !== 0);
      // x와 -1/x를 합이 K, 곱이 -1인 두 수로 본다(네제곱은 x⁴+1/x⁴).
      return res(pow2(K, -1, 4), eq("x-\\dfrac{1}{x}", K), pow2(K, -1, 2));
    },
  }),

  /* ── 응용 · 단답형 ──
   * 새로운 것: 합과 세제곱의 합에서 곱을 거꾸로 구해 제곱의 합으로 잇는다. */
  spec<[number, number]>({
    key: "squares-from-sum-and-cube-sum",
    format: "단답형",
    difficulty: "응용",
    title: "합과 세제곱의 합으로 구하는 제곱의 합",
    ability: "problem_solving",
    plan: "세제곱의 합의 변형식에 넣어 곱을 구한 뒤 제곱의 합을 구한다.",
    why: "변형식을 거꾸로 읽어 곱을 구하는 단계가 하나 더 있다.",
    concepts: [1, 2],
    pre: [VALUE, "m2-03-01-c1"],
    prompt: "$x+y=@$, $x^3+y^3=@$일 때, $x^2+y^2$의 값을 구하시오.",
    args: [],
    more: {
      domain: "x+y는 ±2~9, xy는 ±1~20, 세제곱의 합은 (x+y)³-3xy(x+y)",
      when: "x, y가 서로 다른 실수이도록 (x+y)²>4xy이다.",
      branch: "곱이 양수 / 음수",
      load: "세제곱의 합의 절댓값 900 이하",
      each: () =>
        spread(
          grid(nonzero(9), nonzero(20)).map(([s, m]) => [s, s ** 3 - 3 * m * s] as [number, number]),
          "squares-from-sum-and-cube-sum",
        ),
      test: (s, C) => {
        const m = (s ** 3 - C) / (3 * s);
        // 합이 ±1이면 3xy(x+y)에 x+y를 곱하지 않은 잘못도 정답이 된다(HC10104 새 구조 검토 127 · 129 · 131).
        return (
          (Math.abs(s) === 1 && "합이 ±1") ||
          (s * s <= 4 * m && "실수가 아님") ||
          (rationalPair(s, m) && "두 수가 유리수(차가 필요한 유형에 남긴다)") ||
          (Math.abs(C) > 900 && "값이 큼")
        );
      },
      twin: (s, C) => `${Math.abs(s)}|${(s ** 3 - C) / (3 * s)}`,
      same: (s, C) => [pairOf(s, (s ** 3 - C) / (3 * s))],
      count: 4,
    },
    make(s, C) {
      const m = (s ** 3 - C) / (3 * s);
      const Q = s * s - 2 * m;
      return {
        branch: sign(m, "곱이 양수", "곱이 음수"),
        slots: [s, C],
        answer: `$${Q}$`,
        steps: [
          `$x^3+y^3=(x+y)^3-3xy(x+y)$이므로 $${C}=${wrap(s)}^3-3xy\\times ${wrap(s)}$이다.`,
          `정리하면 $${3 * s}xy=${s ** 3 - C}$이므로 $xy=${m}$이다.`,
          `따라서 $x^2+y^2=(x+y)^2-2xy=${wrap(s)}^2-2\\times ${wrap(m)}=${Q}$이다.`,
        ],
      };
    },
    check([s, C]) {
      const [S, Cv] = [int(s), int(C)];
      need(S !== 0);
      const t = S ** 3 - Cv;
      need(t % (3 * S) === 0);
      const M = t / (3 * S);
      need(S * S > 4 * M);
      return res(pow2(S, M, 2), eq("xy", M));
    },
  }),

  /* 새로운 것: 세 수의 합 · 제곱의 합 · 곱에서 세제곱의 합을 구한다(세 수에 대한 세제곱의 변형). */
  spec<[number, number, number]>({
    key: "three-cubes-from-squares",
    format: "단답형",
    difficulty: "응용",
    title: "세 수의 제곱의 합과 곱으로 구하는 세제곱의 합",
    ability: "problem_solving",
    plan: "곱의 합을 먼저 구한 뒤 a³+b³+c³-3abc=(a+b+c)(a²+b²+c²-ab-bc-ca)를 쓴다.",
    why: "두 변형식을 차례로 쓰고, 곱 3abc를 다시 더하는 것을 놓치지 않아야 한다.",
    concepts: [4],
    pre: [SQUARE, VALUE],
    prompt: "$a+b+c=@$, $a^2+b^2+c^2=@$, $abc=@$일 때, $a^3+b^3+c^3$의 값을 구하시오.",
    args: [],
    more: {
      domain: "a+b+c는 ±1~6, ab+bc+ca는 ±1~12, abc는 ±1~20",
      when: "제곱의 합이 양수이다.",
      branch: "곱이 양수 / 음수",
      load: "제곱의 합 80 이하, 답의 절댓값 400 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(12), nonzero(20)).map(([s, e, p]) => [s, s * s - 2 * e, p] as [number, number, number]),
          "three-cubes-from-squares",
        ),
      test: (s, Q, p) => {
        const e = (s * s - Q) / 2;
        return (!threeReal(s, e, p) && "실수가 아님") || (Q > 80 && "값이 큼") ||
          (Math.abs(s * (Q - e) + 3 * p) > 400 && "값이 큼");
      },
      // a, b, c를 -a, -b, -c로 바꾸면 합과 곱의 부호가 바뀌고 답은 부호만 바뀐다.
      twin: (s, Q, p) => `${Math.abs(s)}|${Q}|${s < 0 ? -p : p}`,
      same: (s, Q, p) => triple(s, (s * s - Q) / 2, p),
      count: 6,
    },
    make(s, Q, p) {
      const e = (s * s - Q) / 2;
      const C = s * (Q - e) + 3 * p;
      return {
        branch: sign(p, "곱이 양수", "곱이 음수"),
        slots: [s, Q, p],
        answer: `$${C}$`,
        steps: [
          `$(a+b+c)^2=a^2+b^2+c^2+2(ab+bc+ca)$이므로 $ab+bc+ca=\\dfrac{${wrap(s)}^2-${Q}}{2}=${e}$이다.`,
          `$a^3+b^3+c^3-3abc=(a+b+c)(a^2+b^2+c^2-ab-bc-ca)$이므로 $a^3+b^3+c^3=${wrap(s)}\\times (${Q}${sgn(-e)})+3\\times ${wrap(p)}=${C}$이다.`,
        ],
      };
    },
    check([s, Q, p]) {
      const [S, Qv, Pv] = [int(s), int(Q), int(p)];
      const twice = S * S - Qv;
      need(twice % 2 === 0 && Qv > 0);
      const e = twice / 2;
      return res(pow3(S, e, Pv, 3), eq("ab+bc+ca", e));
    },
  }),

  /* ── 응용 · 서술형 ──
   * 새로운 것: 대각선과 넓이에서 둘레와 두 변의 차를 함께 구한다. 공개한 right-triangle-area-from-perimeter는
   * 빗변과 둘레에서 넓이를 구한다(주어진 것과 묻는 것이 거꾸로이고, 이 구조는 차의 부호까지 정한다). */
  spec<[string, number]>({
    key: "rectangle-from-diagonal-and-area",
    format: "서술형",
    difficulty: "응용",
    title: "대각선과 넓이로 구하는 둘레와 두 변의 차",
    ability: "problem_solving",
    plan: "대각선으로 제곱의 합을, 넓이로 곱을 얻고 합의 제곱과 차의 제곱을 구한다.",
    why: "피타고라스 정리로 조건을 옮긴 뒤 두 변형식을 쓰고, 길이와 크기 조건으로 부호를 정한다.",
    concepts: [1],
    pre: [PYTHAGORAS, SQUARE_CHANGE, ROOT],
    prompt:
      "대각선의 길이가 $@$이고 넓이가 $@$인 직사각형이 있다. 가로의 길이가 세로의 길이보다 길 때, 이 직사각형의 둘레의 길이와, 가로와 세로의 길이의 차를 차례로 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "가로 x는 2~40, 세로 y는 1~x-1(자연수)",
      when: "가로가 세로보다 길다.",
      branch: "대각선의 길이가 자연수 / 무리수",
      load: "넓이 450 이하, 무리수인 대각선은 가로 12 이하",
      each: () =>
        spread(
          grid(span(2, 40), span(1, 39))
            .filter(([x, y]) => y < x)
            .map(([x, y]) => [diagonal(x * x + y * y), x * y, x, y] as const)
            .filter(([D, A, x]) => A <= 450 && (!D.startsWith("\\") || (x <= 12 && squareFree(squareOf(D)))))
            .map(([D, A]) => [D, A] as [string, number]),
          "rectangle-from-diagonal-and-area",
        ),
      // 가로와 세로를 같은 배로 늘인 조건은 같은 문제이다.
      twin: (D, A) => {
        const N = squareOf(D);
        const [s, d] = [Math.sqrt(N + 2 * A), Math.sqrt(N - 2 * A)];
        return ratio(d, s);
      },
      same: (D, A) => [pair(squareOf(D) + 2 * A, squareOf(D) - 2 * A)],
      count: 6,
    },
    make(D, A) {
      const N = squareOf(D);
      const [s, d] = [Math.sqrt(N + 2 * A), Math.sqrt(N - 2 * A)];
      const rooted = D.startsWith("\\");
      return {
        branch: rooted ? "대각선의 길이가 무리수" : "대각선의 길이가 자연수",
        slots: [D, A],
        answer: `$${2 * s}$, $${d}$`,
        steps: [
          `가로의 길이를 $x$, 세로의 길이를 $y$라 하면 $x>y>0$이다.`,
          [
            `피타고라스 정리에서 $x^2+y^2=${rooted ? `(${D})` : D}^2=${N}$이고, 넓이에서 $xy=${A}$이다.`,
            `대각선의 길이와 넓이 가운데 하나만 $x$, $y$의 식으로 나타내었다.`,
            `대각선을 빗변으로 하는 직각삼각형의 두 변이 가로와 세로임을 들어 써도 된다.`,
            `대각선의 길이를 $x+y$로 보았다.`,
          ],
          [
            `$(x+y)^2=x^2+y^2+2xy=${N}+${2 * A}=${s * s}$이고 $x+y>0$이므로 $x+y=${s}$이다. 따라서 둘레의 길이는 $2(x+y)=${2 * s}$이다.`,
            `$(x+y)^2=${s * s}$까지 구하였다.`,
            `$x^2+y^2$과 $xy$로 $x$, $y$를 각각 구한 뒤 둘레를 구해도 된다.`,
            `둘레의 길이를 $x+y=${s}$로 답하였다.`,
          ],
          [
            `$(x-y)^2=x^2+y^2-2xy=${N}-${2 * A}=${d * d}$이고 $x>y$이므로 $x-y=${d}$이다.`,
            `$(x-y)^2=${d * d}$까지 구하였다.`,
            `$x+y=${s}$와 $xy=${A}$로 $(x-y)^2=(x+y)^2-4xy$를 써도 된다.`,
            `$(x-y)^2$을 $x^2+y^2-xy$로 계산하였다.`,
          ],
          `따라서 둘레의 길이는 $${2 * s}$이고, 가로와 세로의 길이의 차는 $${d}$이다.`,
        ],
      };
    },
    check([D, A]) {
      const N = squareOf(D);
      const Av = int(A);
      const s = squareRoot(N + 2 * Av);
      const d = squareRoot(N - 2 * Av);
      need(s !== undefined && d !== undefined && d > 0);
      return res(`$${2 * s!}$, $${d!}$`, N, s! * s!, d! * d!);
    },
  }),

  /* 새로운 것: 넓이의 차와 변의 차에서 합차 공식으로 변의 합을 얻고, 둘레의 합과 넓이의 합을 구한다. */
  spec<[number, number]>({
    key: "two-square-tiles",
    format: "서술형",
    difficulty: "응용",
    title: "넓이의 차와 변의 차로 구하는 두 정사각형의 둘레의 합과 넓이의 합",
    ability: "problem_solving",
    plan: "x²-y²=(x+y)(x-y)로 변의 합을 구하고, 합과 차의 제곱으로 제곱의 합을 구한다.",
    why: "넓이의 차를 합차 공식으로 읽는 것과 제곱의 합을 합 · 차로 나타내는 것을 잇는다.",
    concepts: [1],
    pre: ["m3-02-01-c5", SQUARE_CHANGE],
    prompt:
      "두 정사각형의 넓이의 차가 $@$이고, 한 변의 길이의 차가 $@$이다. 두 정사각형의 둘레의 길이의 합과 넓이의 합을 차례로 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "큰 변 x는 2~25, 작은 변 y는 1~x-1(자연수)",
      when: "넓이의 차가 변의 차로 나누어떨어진다(변이 자연수이므로 늘 그렇다).",
      branch: "변의 차가 홀수 / 짝수",
      load: "넓이의 차 500 이하",
      each: () =>
        spread(
          grid(span(2, 25), span(1, 24))
            // 변의 차가 1이면 (x-y)²과 x-y가 같아 제곱하지 않은 잘못을 가를 수 없다(검토 78 · 84).
            .filter(([x, y]) => y < x && x - y > 1 && x * x - y * y <= 500)
            .map(([x, y]) => [x * x - y * y, x - y] as [number, number]),
          "two-square-tiles",
        ),
      twin: (Ev, d) => ratio(d, Ev / d),
      same: (Ev, d) => [pair((Ev / d) ** 2, d * d)],
      count: 4,
    },
    make(Ev, d) {
      const s = Ev / d;
      const [x, y] = [(s + d) / 2, (s - d) / 2];
      const Q = x * x + y * y;
      return {
        branch: d % 2 === 1 ? "변의 차가 홀수" : "변의 차가 짝수",
        slots: [Ev, d],
        answer: `$${4 * s}$, $${Q}$`,
        steps: [
          `큰 정사각형의 한 변의 길이를 $x$, 작은 정사각형의 한 변의 길이를 $y$라 하면 $x^2-y^2=${Ev}$, $x-y=${d}$이다.`,
          [
            d === 1
              ? `$x^2-y^2=(x+y)(x-y)$이고 $x-y=1$이므로 $x+y=x^2-y^2=${s}$이다.`
              : `$x^2-y^2=(x+y)(x-y)$이므로 $${d}(x+y)=${Ev}$, 곧 $x+y=${s}$이다.`,
            `$x^2-y^2=(x+y)(x-y)$로 나타냈으나 $x+y$를 구하지 않았다.`,
            `$x=y+${d}$를 넣어 $y$를 먼저 구해도 된다.`,
            `$x^2-y^2$을 $(x-y)^2$으로 보았다.`,
          ],
          [
            `둘레의 길이의 합은 $4x+4y=4\\times ${s}=${4 * s}$이다.`,
            `둘레의 길이의 합을 $4(x+y)$로 나타냈으나 값을 구하지 않았다.`,
            `두 정사각형의 한 변의 길이를 각각 구하여 둘레를 더해도 된다.`,
            `둘레의 길이의 합을 $2(x+y)$로 계산하였다.`,
          ],
          [
            `넓이의 합은 $x^2+y^2=\\dfrac{(x+y)^2+(x-y)^2}{2}=\\dfrac{${s * s}+${d * d}}{2}=${Q}$이다.`,
            `$x^2+y^2$을 $x+y$, $x-y$로 나타내는 식을 세웠으나 값을 구하지 않았다.`,
            `$xy=\\dfrac{(x+y)^2-(x-y)^2}{4}=${x * y}$를 구한 뒤 $x^2+y^2=(x+y)^2-2xy$로 구해도 된다.`,
            `$\\dfrac{(x+y)^2+(x-y)^2}{2}$에서 $2$로 나누지 않았다.`,
          ],
          `따라서 둘레의 길이의 합은 $${4 * s}$이고, 넓이의 합은 $${Q}$이다.`,
        ],
      };
    },
    check([Ev, d]) {
      const [Vv, D] = [int(Ev), int(d)];
      need(D > 0 && Vv % D === 0);
      const S = Vv / D;
      need(S > D && (S * S + D * D) % 2 === 0);
      return res(`$${4 * S}$, $${(S * S + D * D) / 2}$`, eq("x+y", S), 4 * S, (S * S + D * D) / 2);
    },
  }),

  /* ── 심화하 · 객관식 ──
   * 새로운 것: 제곱의 합과 곱에서 네제곱의 차를 구한다. 두 크기 조건 x>y, |x|<|y|를 각각 차와 합의 부호로 옮겨야
   * 한다(HC10104 새 구조 검토 191~196: 합이 주어지면 부호 판단이 하나뿐이었다 — 합 대신 제곱의 합을 준다). */
  spec<[number, number]>({
    key: "fourth-power-gap-with-order",
    format: "객관식",
    difficulty: "심화하",
    title: "두 크기 조건으로 부호를 정하는 네제곱의 차",
    ability: "reasoning",
    plan: "x⁴-y⁴=(x²+y²)(x+y)(x-y)로 나누고, x>y로 차의 부호를, |x|<|y|로 합의 부호를 정한다.",
    why: "두 크기 조건을 각각 차와 합의 부호로 옮기는 판단 두 가지가 필요하다.",
    concepts: [1],
    pre: [SQUARE_CHANGE, ROOT, "m3-02-01-c5"],
    prompt: "두 실수 $x$, $y$가 $x>y$, $|x|<|y|$를 만족하고 $x^2+y^2=@$, $xy=@$일 때, $x^4-y^4$의 값은?",
    args: [],
    more: {
      domain: "x>y, |x|<|y|인 0이 아닌 두 정수 x, y는 -9~9",
      when: "y는 음수이고 x+y<0이다. 합이나 차의 절댓값이 1이면 오답 설명 하나가 정답과 같아져 뺀다.",
      branch: "x가 양수 / 음수",
      load: "답의 절댓값 5000 이하",
      each: () =>
        spread(
          grid(span(-9, 9), span(-9, 9))
            .filter(
              ([x, y]) =>
                x > y &&
                Math.abs(x) < Math.abs(y) &&
                x !== 0 &&
                x - y > 1 &&
                -(x + y) > 1 &&
                Math.abs(x ** 4 - y ** 4) <= 5000,
            )
            .map(([x, y]) => [x * x + y * y, x * y] as [number, number]),
          "fourth-power-gap-with-order",
        ),
      // 두 수를 같은 배로 늘인 조건은 같은 문제이다.
      twin: (Q, m) => ratio(m, Q),
      same: (Q, m) => [pair(Q + 2 * m, Q - 2 * m)],
      count: 4,
      // 고른 조건은 89047474a 그대로 둔다(고칠 때 보기만 바꾼다 — 그때는 «x+y를 빠뜨렸다»의 값을 -Qd로 적었다).
      pickAs: { make: (Q, m) => fourthGap(Q, m, -1) },
    },
    make: (Q, m) => fourthGap(Q, m, 1),
    check([q, m]) {
      const [Q, M] = [int(q), int(m)];
      const [p, d] = [squareRoot(Q + 2 * M), squareRoot(Q - 2 * M)];
      need(p !== undefined && d !== undefined && p > 0 && d > 0);
      // 네 부호의 짝 가운데 두 조건을 모두 만족하는 두 수를 직접 찾아 네제곱의 차를 계산한다.
      const found = [p!, -p!].flatMap((s) => [d!, -d!].map((g) => [(s + g) / 2, (s - g) / 2]));
      const [x, y] = only(found.filter(([a, b]) => a > b && Math.abs(a) < Math.abs(b)));
      return res(x ** 4 - y ** 4, d! * d!, p! * p!);
    },
  }),

  /* 새로운 것: 곱의 절댓값만 주어 곱의 부호와 합의 부호를 모두 나누고, 네 값 가운데 가장 큰 것을 고른다. */
  spec<[number, number]>({
    key: "greatest-cube-sum-from-absolute-product",
    format: "객관식",
    difficulty: "심화하",
    title: "곱의 절댓값으로 구하는 세제곱의 합의 최댓값",
    ability: "reasoning",
    plan: "xy=±r로 나누고, 각 경우 x+y=±√((x+y)²)로 다시 나누어 x³+y³=(x+y)(x²-xy+y²)의 값을 모두 구한다.",
    why: "곱의 부호와 합의 부호를 차례로 나누는 판단 두 가지와 네 값을 견주는 판단이 필요하다.",
    concepts: [1, 2],
    pre: [SQUARE_CHANGE, ROOT, VALUE],
    prompt: "두 실수 $x$, $y$가 $x^2+y^2=@$, $|xy|=@$를 만족할 때, $x^3+y^3$의 최댓값은?",
    args: [],
    more: {
      domain: "두 수의 절댓값 a>b는 1~12",
      when: "a+b, a-b가 모두 자연수이고 1이 아니다.",
      branch: "|xy|가 짝수 / 홀수",
      load: "답 2000 이하",
      each: () =>
        spread(
          grid(span(1, 12), span(1, 12))
            .filter(([a, b]) => a - b > 1 && a ** 3 + b ** 3 <= 2000)
            .map(([a, b]) => [a * a + b * b, a * b] as [number, number]),
          "greatest-cube-sum-from-absolute-product",
        ),
      twin: (Q, r) => ratio(r, Q),
      same: (Q, r) => [pair(Q + 2 * r, Q - 2 * r)],
      count: 4,
    },
    make(Q, r) {
      const [p, d] = [Math.sqrt(Q + 2 * r), Math.sqrt(Q - 2 * r)];
      const [v, w] = [p * (Q - r), d * (Q + r)];
      return aim(
        {
          branch: r % 2 === 0 ? "|xy|가 짝수" : "|xy|가 홀수",
          slots: [Q, r],
          answer: `$${v}$`,
          steps: [
            `$|xy|=${r}$이므로 $xy=${r}$ 또는 $xy=-${r}$이다.`,
            `$xy=${r}$이면 $(x+y)^2=${Q}+2\\times ${r}=${p * p}$이므로 $x+y=${p}$ 또는 $x+y=-${p}$이고, $x^3+y^3=(x+y)(x^2-xy+y^2)=(x+y)\\times ${Q - r}$의 값은 $${v}$ 또는 $${-v}$이다.`,
            `$xy=-${r}$이면 $(x+y)^2=${Q}-2\\times ${r}=${d * d}$이므로 $x+y=${d}$ 또는 $x+y=-${d}$이고, $x^3+y^3=(x+y)\\times ${Q + r}$의 값은 $${w}$ 또는 $${-w}$이다.`,
            `네 값 가운데 가장 큰 것은 $${v}$이다.`,
          ],
          wrong: [
            [w, `$xy=-${r}$인 경우만 생각하였다.`],
            [p * (Q + r), `$xy=${r}$일 때 $x^2-xy+y^2$ 대신 $x^2+xy+y^2$의 값을 곱하였다.`],
            [p ** 3, "$x^3+y^3$ 대신 $(x+y)^3$의 최댓값을 구하였다."],
            [p * (Q - 2 * r), `$xy=${r}$일 때 $x^2-xy+y^2$을 $x^2+y^2-2xy$로 계산하였다.`],
            [d * (Q - r), `$xy=-${r}$일 때 $x^2-xy+y^2$을 $x^2+y^2-|xy|$로 계산하였다.`],
            // 정답보다 큰 잘못이 둘뿐이면 정답이 ③ · ④에만 놓인다(HC10104 시험).
            [p * Q, `$xy=${r}$일 때 $x^2-xy+y^2$에서 $xy$를 빼지 않고 $x^2+y^2$의 값을 곱하였다.`],
          ],
        },
        seat([Q, r]),
      );
    },
    check([q, r]) {
      const [Q, R] = [int(q), int(r)];
      need(R > 0);
      // x², y²은 합이 Q, 곱이 R²인 두 수이다. 두 수의 절댓값을 구해 부호를 모두 넣어 본다.
      const g = squareRoot(Q * Q - 4 * R * R);
      need(g !== undefined);
      const [a, b] = [squareRoot((Q + g!) / 2), squareRoot((Q - g!) / 2)];
      need(a !== undefined && b !== undefined);
      const all = [a!, -a!].flatMap((x) => [b!, -b!].map((y) => x ** 3 + y ** 3));
      return res(Math.max(...all), Q + 2 * R, Q - 2 * R);
    },
  }),

  /* 새로운 것: 두 «옮긴 곱»의 등식을 전개해 더하고 빼서 합과 곱을 함께 얻고(해석 하나), 크기 조건 x>y로 차의
   * 부호를 정해(해석 둘) 세제곱의 차를 구한다. 공개한 cubes-from-shifted-product는 합이 주어지고 옮긴 곱 하나로
   * 곱만 구한다. d77aaeef4 재검토 3(99~101 «전개해서 더하고 빼면 끝난다»)으로 세제곱의 합을 묻던 것을 바꿨다.
   * 조건을 고르는 법(차례 · 거름 · 열쇠)은 바꾸기 전과 같다 — 차시 전체 «같은 수» 열쇠로 다른 유형의 고른 조건이
   * 밀리지 않게 한다. 두 수는 무리수이므로 답은 k√n 꼴이다. */
  spec<[number, number, number, number, number, number]>({
    key: "cube-gap-from-two-shifted-products",
    format: "객관식",
    difficulty: "심화하",
    title: "두 옮긴 곱과 크기 조건으로 구하는 세제곱의 차",
    ability: "reasoning",
    plan: "두 식을 전개하여 빼면 합이, 더하면 곱이 나온다. 차의 제곱을 구해 x>y로 차를 정하고 세제곱의 차의 인수분해를 쓴다.",
    why: "두 조건을 합과 곱의 식으로 해석해 연립하고, 크기 조건으로 차의 두 값 가운데 하나를 골라야 한다.",
    concepts: [1, 2],
    pre: ["m3-02-01-c6", "m2-03-01-c5", ROOT],
    prompt: "$x>y$인 두 실수 $x$, $y$에 대하여 $(x+@)(y+@)=@$, $(x-@)(y-@)=@$일 때, $x^3-y^3$의 값은?",
    args: [],
    more: {
      domain: "옮긴 수 a는 1~4, x+y는 ±1~8, xy는 ±1~15",
      when: "x, y가 서로 다른 실수이도록 (x+y)²>4xy이다. 두 수가 무리수이다((x+y)²-4xy가 제곱수가 아님).",
      branch: "합이 양수 / 음수",
      load: "x³+y³의 절댓값 800 이하",
      each: () =>
        spread(
          grid(span(1, 4), nonzero(8), nonzero(15)).map(([a, s, m]) => {
            const [A, B] = [m + a * s + a * a, m - a * s + a * a];
            return [a, a, A, a, a, B] as [number, number, number, number, number, number];
          }),
          "cubes-from-two-shifted-products",
        ),
      test: (a, _b, A, _c, _d, B) => {
        const [s, m] = [(A - B) / (2 * a), (A + B) / 2 - a * a];
        // 옮긴 곱의 값이 0이면 (x+a)(y+a)=0이 되어 한 수가 바로 정해진다(HC10104 새 구조 검토 169).
        return (
          ((A === 0 || B === 0) && "한 수가 바로 정해짐") ||
          (s * s <= 4 * m && "실수가 아님") ||
          (rationalPair(s, m) && "두 수가 유리수(차가 필요한 유형에 남긴다)") ||
          (Math.abs(s ** 3 - 3 * m * s) > 800 && "값이 큼")
        );
      },
      // (x, y)를 (-y, -x)로 바꾸면 x>y가 그대로이고 두 등식이 맞바뀌며 합의 부호만 바뀐다. 답은 같다.
      twin: (a, _b, A, _c, _d, B) => `${a}|${Math.abs((A - B) / (2 * a))}|${(A + B) / 2 - a * a}`,
      same: (a, _b, A, _c, _d, B) => [pairOf((A - B) / (2 * a), (A + B) / 2 - a * a)],
      count: 4,
    },
    make(a, _b, A, _c, _d, B) {
      const [s, m] = [(A - B) / (2 * a), (A + B) / 2 - a * a];
      const D = s * s - 4 * m;
      const n = squareFreePart(D);
      const f = Math.sqrt(D / n);
      const d = surd(f, n);
      const k = f * (s * s - m);
      const lead = a === 1 ? "" : `${a}`;
      // 모든 보기를 같은 근호의 배수로 둔다(정수 보기는 꼴만 보고 지워진다). 정답의 부호만 바꾼 값은 두지 않는다.
      const wrong = (
        [
          [f * (s * s - 3 * m), "$x^2+xy+y^2$ 대신 $x^2-xy+y^2=(x+y)^2-3xy$를 곱했다."],
          [f * (s * s + m), "$x^2+xy+y^2$을 $(x+y)^2+xy$로 계산했다."],
          [f * (s * s - 2 * m), "$x^2+xy+y^2$에서 $xy$를 빠뜨려 $x^2+y^2$을 곱했다."],
          [D * f, "$(x-y)^3$을 그대로 $x^3-y^3$으로 보았다."],
          [f * (D - 3 * m), "$x^3-y^3=(x-y)^3+3xy(x-y)$에서 $3xy(x-y)$를 더하지 않고 뺐다."],
        ] as [number, string][]
      )
        // x>y이면 x³>y³이라 답은 양수이다. 음수인 보기는 조건 하나로 지워진다.
        .filter(([c]) => c > 0 && c !== k)
        .map(([c, why]) => [surd(c, n), why] as Wrong);
      return aim(
        {
          branch: sign(s, "합이 양수", "합이 음수"),
          slots: [a, a, A, a, a, B],
          answer: `$${surd(k, n)}$`,
          roots: true,
          steps: [
            `두 식을 전개하면 $xy+${lead}(x+y)+${a * a}=${A}$, $xy-${lead}(x+y)+${a * a}=${B}$이다.`,
            `두 식을 빼면 $${2 * a}(x+y)=${A - B}$이므로 $x+y=${s}$이고, 두 식을 더하면 $2xy+${2 * a * a}=${A + B}$이므로 $xy=${m}$이다.`,
            `$(x-y)^2=(x+y)^2-4xy=${wrap(s)}^2-4\\times ${wrap(m)}=${D}$이므로 $x-y=${d}$ 또는 $x-y=-${d}$이다. $x>y$이므로 $x-y>0$이고, $x-y=-${d}$는 버린다. 따라서 $x-y=${d}$이다.`,
            `$x^3-y^3=(x-y)(x^2+xy+y^2)=(x-y)\\{(x+y)^2-xy\\}=${d}\\times (${s * s}${sgn(-m)})=${surd(k, n)}$이다.`,
          ],
          wrong,
        },
        seat([a, A, B]),
      );
    },
    check([a1, a2, A, a3, a4, B]) {
      const a = int(a1);
      need([a2, a3, a4].every((t) => int(t) === a) && a > 0);
      const [Av, Bv] = [int(A), int(B)];
      need((Av - Bv) % (2 * a) === 0 && (Av + Bv) % 2 === 0);
      const [S, M] = [(Av - Bv) / (2 * a), (Av + Bv) / 2 - a * a];
      const D = S * S - 4 * M;
      need(D > 0 && squareRoot(D) === undefined);
      // 다른 길: x³-y³=(x-y)³+3xy(x-y)=(x-y)(D+3xy). x-y=f√n(제곱 인수 f를 밖으로 낸 것)
      const f = only(range(1, 40).filter((t) => D % (t * t) === 0 && squareFreePart(D / (t * t)) === D / (t * t)));
      return res(`$${surd(f * (D + 3 * M), D / (f * f))}$`, eq("x+y", S), eq("xy", M));
    },
  }),

  /* ── 심화하 · 단답형 ──
   * 새로운 것: 세 수의 역수의 합을 «곱의 합 ÷ 곱»으로 해석해 곱의 합을 얻고 제곱의 합으로 잇는다. */
  spec<[number, number, number]>({
    key: "three-squares-from-reciprocal-sum",
    format: "단답형",
    difficulty: "심화하",
    title: "세 수의 역수의 합으로 구하는 제곱의 합",
    ability: "reasoning",
    plan: "역수의 합을 통분하여 곱의 합을 구하고, 세 수의 합의 제곱의 변형식을 쓴다.",
    why: "역수의 합이 (ab+bc+ca)/abc임을 해석하는 것과 변형식을 쓰는 것 두 단계이다.",
    concepts: [3, 4],
    pre: ["m2-02-01-c3", SQUARE],
    prompt:
      "$0$이 아닌 세 수 $a$, $b$, $c$에 대하여 $a+b+c=@$, $\\dfrac{1}{a}+\\dfrac{1}{b}+\\dfrac{1}{c}=@$, $abc=@$일 때, $a^2+b^2+c^2$의 값을 구하시오.",
    args: [],
    more: {
      domain: "a+b+c는 ±1~9, 역수의 합 r은 ±1~5, abc는 ±1~8",
      when: "제곱의 합이 양수이다.",
      branch: "곱의 합이 양수 / 음수",
      load: "제곱의 합 150 이하",
      each: () => spread(grid(nonzero(9), nonzero(5), nonzero(8)), "three-squares-from-reciprocal-sum"),
      test: (s, r, p) => {
        const Q = s * s - 2 * r * p;
        return (!threeReal(s, r * p, p) && "실수가 아님") || (Q > 150 && "값이 큼");
      },
      // 답에 쓰이는 값은 합의 제곱과 곱의 합(r · abc)뿐이다.
      twin: (s, r, p) => `${Math.abs(s)}|${r * p}`,
      count: 8,
    },
    make(s, r, p) {
      const e = r * p;
      const Q = s * s - 2 * e;
      return {
        branch: sign(e, "곱의 합이 양수", "곱의 합이 음수"),
        slots: [s, r, p],
        answer: `$${Q}$`,
        steps: [
          `$\\dfrac{1}{a}+\\dfrac{1}{b}+\\dfrac{1}{c}=\\dfrac{bc+ca+ab}{abc}$이므로 $ab+bc+ca=${wrap(r)}\\times ${wrap(p)}=${e}$이다.`,
          `$a^2+b^2+c^2=(a+b+c)^2-2(ab+bc+ca)=${wrap(s)}^2-2\\times ${wrap(e)}=${Q}$이다.`,
        ],
      };
    },
    check([s, r, p]) {
      const [S, R, Pv] = [int(s), int(r), int(p)];
      need(Pv !== 0);
      const e = R * Pv;
      return res(S * S - 2 * e, eq("ab+bc+ca", e));
    },
  }),

  /* 새로운 것: (a+1)(b+1)(c+1)과 (a-1)(b-1)(c-1)을 전개해 빼면 곱의 합이 나온다(곱 abc는 지워진다). */
  spec<[number, number, number]>({
    key: "squares-from-two-shifted-triple-products",
    format: "단답형",
    difficulty: "심화하",
    title: "옮긴 세 수의 곱 둘로 구하는 제곱의 합",
    ability: "reasoning",
    plan: "두 곱을 기본 대칭식으로 전개하여 빼고, 곱의 합을 구해 제곱의 합으로 잇는다.",
    why: "세 일차식의 곱을 합 · 곱의 합 · 곱으로 해석하고, 빼면 abc가 지워지는 것을 보아야 한다.",
    concepts: [4],
    pre: ["m2-01-08-c6", SQUARE],
    prompt:
      "$a+b+c=@$, $(a+1)(b+1)(c+1)=@$, $(a-1)(b-1)(c-1)=@$일 때, $a^2+b^2+c^2$의 값을 구하시오.",
    args: [],
    more: {
      domain: "a+b+c는 ±1~8, ab+bc+ca는 ±1~12, abc는 ±1~10",
      when: "제곱의 합이 양수이다.",
      branch: "곱의 합이 양수 / 음수",
      load: "제곱의 합 120 이하",
      each: () =>
        spread(
          grid(nonzero(8), nonzero(12), nonzero(10)).map(
            ([s, e, p]) => [s, p + e + s + 1, p - e + s - 1] as [number, number, number],
          ),
          "squares-from-two-shifted-triple-products",
        ),
      test: (s, U1, U2) => {
        const e = (U1 - U2) / 2 - 1;
        const Q = s * s - 2 * e;
        return (!threeReal(s, e, (U1 + U2) / 2 - s) && "실수가 아님") || (Q > 120 && "값이 큼");
      },
      // 답에 쓰이는 값은 합의 제곱과 곱의 합뿐이다(abc만 다른 조건은 같은 문제).
      twin: (s, U1, U2) => `${Math.abs(s)}|${(U1 - U2) / 2 - 1}`,
      count: 6,
    },
    make(s, U1, U2) {
      const e = (U1 - U2) / 2 - 1;
      const Q = s * s - 2 * e;
      return {
        branch: sign(e, "곱의 합이 양수", "곱의 합이 음수"),
        slots: [s, U1, U2],
        answer: `$${Q}$`,
        steps: [
          `$(a+1)(b+1)(c+1)=abc+(ab+bc+ca)+(a+b+c)+1$, $(a-1)(b-1)(c-1)=abc-(ab+bc+ca)+(a+b+c)-1$이다.`,
          `두 식을 빼면 $2(ab+bc+ca)+2=${U1 - U2}$이므로 $ab+bc+ca=${e}$이다.`,
          `$a^2+b^2+c^2=(a+b+c)^2-2(ab+bc+ca)=${wrap(s)}^2-2\\times ${wrap(e)}=${Q}$이다.`,
        ],
      };
    },
    check([s, U1, U2]) {
      const [S, A, B] = [int(s), int(U1), int(U2)];
      need((A - B) % 2 === 0);
      const e = (A - B) / 2 - 1;
      // 두 식에서 abc를 각각 구해 같은지 본다.
      need(A - e - S - 1 === B + e - S + 1);
      return res(S * S - 2 * e, eq("ab+bc+ca", e));
    },
  }),

  /* ── 심화하 · 서술형 ──
   * 새로운 것: 제곱의 합과 곱의 제곱만 주어 곱의 부호와 차의 부호를 모두 나누고 세제곱의 차의 값을 모두 구한다
   * (HC10104 새 구조 검토 234~239: 합과 곱을 주면 경우 나누기가 하나이고 두 값이 부호만 달랐다). */
  spec<[number, number]>({
    key: "cube-gap-both-orders",
    format: "서술형",
    difficulty: "심화하",
    title: "곱의 부호와 차의 부호로 나누어 구하는 세제곱의 차",
    ability: "reasoning",
    plan: "xy=±r로 나누고, 각 경우 (x-y)²에서 x-y=±√로 다시 나누어 x²+xy+y²을 곱한다.",
    why: "곱의 부호와 차의 부호 두 가지를 차례로 나누어야 하고, 경우마다 x²+xy+y²의 값이 다르다.",
    concepts: [1, 2],
    pre: [SQUARE_CHANGE, ROOT],
    prompt: "두 실수 $x$, $y$에 대하여 $x^2+y^2=@$, $x^2y^2=@$일 때, $x^3-y^3$의 값을 모두 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "두 수의 절댓값 a>b는 1~12",
      when: "a+b, a-b가 자연수이다.",
      branch: "|x-y|가 홀수 / 짝수",
      load: "답의 절댓값 2000 이하",
      each: () =>
        spread(
          grid(span(1, 12), span(1, 12))
            .filter(([a, b]) => a > b && a ** 3 + b ** 3 <= 2000)
            .map(([a, b]) => [a * a + b * b, a * a * b * b] as [number, number]),
          "cube-gap-both-orders",
        ),
      twin: (Q, P) => ratio(Math.sqrt(P), Q),
      same: (Q, P) => [pair(Q + 2 * Math.sqrt(P), Q - 2 * Math.sqrt(P))],
      count: 4,
    },
    make(Q, P) {
      const r = Math.sqrt(P);
      const [p, d] = [Math.sqrt(Q + 2 * r), Math.sqrt(Q - 2 * r)];
      // xy=r이면 |x-y|=d, xy=-r이면 |x-y|=p
      const [u, w] = [d * (Q + r), p * (Q - r)];
      const all = `$${w}$, $${u}$, $${-u}$, $${-w}$`;
      return {
        branch: d % 2 ? "|x-y|가 홀수" : "|x-y|가 짝수",
        slots: [Q, P],
        answer: all,
        steps: [
          `$x$, $y$의 부호와 크기에 대한 조건이 없으므로 $xy$의 부호와 $x-y$의 부호를 모두 나누어 생각한다. $x^3-y^3=(x-y)(x^2+xy+y^2)$이다.`,
          [
            `$x^2y^2=(xy)^2=${P}$이므로 $xy=${r}$ 또는 $xy=-${r}$이다.`,
            `$(xy)^2=${P}$로 나타냈으나 $xy$의 값을 구하지 않았다.`,
            `$|xy|=${r}$로 쓰고 $xy$의 두 부호를 나누어도 된다.`,
            `$xy=${r}$인 경우만 생각하였다.`,
          ],
          [
            `$xy=${r}$이면 $(x-y)^2=x^2+y^2-2xy=${Q}-${2 * r}=${d * d}$이므로 $x-y=${d}$ 또는 $x-y=-${d}$이고, $x^2+xy+y^2=${Q + r}$이므로 $x^3-y^3$의 값은 $${u}$ 또는 $${-u}$이다.`,
            `$xy=${r}$일 때 $x-y=\\pm ${d}$를 구했으나 $x^3-y^3$의 값을 둘 다 구하지는 않았다.`,
            `$x^3-y^3=(x-y)^3+3xy(x-y)$에 $x-y=\\pm ${d}$를 넣어 $${u}$, $${-u}$를 구해도 된다.`,
            `$x^2+xy+y^2$ 대신 $x^2-xy+y^2=${Q - r}$을 곱하였다.`,
          ],
          [
            `$xy=-${r}$이면 $(x-y)^2=${Q}+${2 * r}=${p * p}$이므로 $x-y=${p}$ 또는 $x-y=-${p}$이고, $x^2+xy+y^2=${Q - r}$이므로 $x^3-y^3$의 값은 $${w}$ 또는 $${-w}$이다.`,
            `$xy=-${r}$일 때 $x-y=\\pm ${p}$를 구했으나 $x^3-y^3$의 값을 둘 다 구하지는 않았다.`,
            `$x^3-y^3=(x-y)^3+3xy(x-y)$에 $x-y=\\pm ${p}$를 넣어 $${w}$, $${-w}$를 구해도 된다.`,
            `$xy=-${r}$인데 $(x-y)^2$을 구할 때 $2xy$를 빼지 않고 더하여 $${d * d}$로 계산하였다.`,
            [0],
          ],
          `따라서 $x^3-y^3$의 값은 ${all}이다.`,
        ],
      };
    },
    check([q, s]) {
      const [Q, P] = [int(q), int(s)];
      // x², y²은 합이 Q, 곱이 P인 두 수이다. 두 수의 절댓값을 구해 부호를 모두 넣어 본다.
      const g = squareRoot(Q * Q - 4 * P);
      need(g !== undefined && g > 0);
      const [a, b] = [squareRoot((Q + g!) / 2), squareRoot((Q - g!) / 2)];
      need(a !== undefined && b !== undefined && b! > 0);
      const vals = [...new Set([a!, -a!, b!, -b!].flatMap((x) => [a!, -a!, b!, -b!].filter((y) => Math.abs(y) !== Math.abs(x)).map((y) => x ** 3 - y ** 3)))];
      vals.sort((m, n) => n - m);
      const r = a! * b!;
      return res(vals.map((v) => `$${v}$`).join(", "), r, (a! - b!) ** 2, (a! + b!) ** 2);
    },
  }),

  /* ── 심화하 · 단답형 ──
   * 새로운 것: 합의 제곱만 주어 합의 두 부호를 나누고, 세제곱의 합에서 곱을 얻은 뒤 실수가 아닌 경우를 버린다. */
  spec<[number, number]>({
    key: "gap-from-sum-square-and-cube-sum",
    format: "단답형",
    difficulty: "심화하",
    title: "합의 제곱과 세제곱의 합으로 구하는 차",
    ability: "reasoning",
    plan: "x+y=±√로 나누고 각 경우 세제곱의 합에서 곱을 구한 뒤, (x-y)²이 음수인 경우를 버리고 x>y로 차를 정한다.",
    why: "합의 부호를 나누는 판단과 실수 조건으로 한 경우를 버리는 판단 두 가지가 필요하다.",
    concepts: [1, 2],
    pre: [SQUARE_CHANGE, ROOT],
    prompt: "$x>y$인 두 실수 $x$, $y$에 대하여 $(x+y)^2=@$, $x^3+y^3=@$일 때, $x-y$의 값을 구하시오.",
    args: [],
    more: {
      domain: "x>y인 두 정수 x, y는 -12~12 (합이 0이 아님)",
      when: "다른 부호의 합에서는 (x-y)²=(12xy-5(x+y)²)/3<0이어서 늘 버려진다. 차가 1이면 제곱근을 구하지 않은 잘못이 가려져 뺀다.",
      branch: "합이 양수 / 음수",
      load: "세제곱의 합의 절댓값 2000 이하",
      each: () =>
        spread(
          grid(span(-12, 12), span(-12, 12))
            .filter(([x, y]) => x - y > 1 && x + y !== 0 && Math.abs(x ** 3 + y ** 3) <= 2000)
            .map(([x, y]) => [(x + y) ** 2, x ** 3 + y ** 3] as [number, number]),
          "gap-from-sum-square-and-cube-sum",
        ),
      twin: (S, C) => ratio(C * C, S ** 3),
      // 실수인 경우의 합과 곱(정수)으로 견준다.
      same: (S, C) =>
        [Math.sqrt(S), -Math.sqrt(S)]
          .map((s) => [s, (s ** 3 - C) / (3 * s)])
          .filter(([s, m]) => s * s >= 4 * m)
          .map(([s, m]) => pairOf(s, m)),
      count: 4,
    },
    make(S, C) {
      const q = Math.sqrt(S);
      // 3xy = (x+y)² - (x³+y³)/(x+y)
      const [tp, tn] = [S - C / q, S + C / q];
      const g = (t: number) => (3 * S - 4 * t) / 3;
      const real = g(tp) >= 0 ? q : -q;
      const [t, other] = real > 0 ? [tp, tn] : [tn, tp];
      const d = Math.sqrt(g(t));
      const third = (n: number) => (n % 3 === 0 ? `${n / 3}` : `${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{3}`);
      const at = (s: number, n: number) =>
        `$x+y=${s}$이면 $3xy=(x+y)^2-\\dfrac{x^3+y^3}{x+y}=${S}-${wrap(C / s)}=${n}$이므로 $xy=${third(n)}$이고, $(x-y)^2=(x+y)^2-4xy=${third(3 * S - 4 * n)}$이다.`;
      return {
        branch: real > 0 ? "합이 양수" : "합이 음수",
        slots: [S, C],
        answer: `$${d}$`,
        steps: [
          `$(x+y)^2=${S}$이므로 $x+y=${q}$ 또는 $x+y=-${q}$이다. $x^3+y^3=(x+y)^3-3xy(x+y)$에서 $3xy=(x+y)^2-\\dfrac{x^3+y^3}{x+y}$이다.`,
          at(real, t),
          at(-real, other),
          `실수 $x$, $y$의 차의 제곱은 음수일 수 없으므로 $x+y=${-real}$인 경우는 버린다. $x+y=${real}$일 때 $(x-y)^2=${d * d}$이고 $x>y$이므로 $x-y=${d}$이다.`,
        ],
      };
    },
    check([s, c]) {
      const [S, C] = [int(s), int(c)];
      const q = squareRoot(S);
      need(q !== undefined && q > 0);
      // 합의 두 부호마다 두 수를 다시 구해 실수인 것만 남긴다.
      const found = [q!, -q!].flatMap((t) => {
        const m = (t ** 3 - C) / (3 * t);
        const g = t * t - 4 * m;
        return g >= 0 ? [Math.sqrt(g)] : [];
      });
      const d = only(found);
      need(Number.isInteger(d) && d > 0);
      return res(d, d * d);
    },
  }),

  /* 새로운 것: x²+kx-1=0을 x로 나누어 x-1/x를 얻고, 제곱의 합과 세제곱의 차를 구한다(공개한 reciprocal 유형은
   * x±1/x나 제곱의 합이 바로 주어진다). */
  spec<[string]>({
    key: "reciprocal-gap-from-equation",
    format: "서술형",
    difficulty: "심화하",
    title: "등식을 x로 나누어 구하는 x-1/x의 변형",
    ability: "reasoning",
    plan: "x가 0이 아님을 보이고 x로 나누어 x-1/x의 값을 얻은 뒤 두 변형식을 쓴다.",
    why: "등식을 x-1/x로 해석하는 판단과, 제곱 · 세제곱에서 부호가 바뀌는 항을 다루는 판단이 필요하다.",
    concepts: [3],
    pre: [SQUARE_CHANGE, "m2-02-01-c3"],
    prompt:
      "$x$가 $@=0$을 만족할 때, $x^2+\\dfrac{1}{x^2}$의 값과 $x^3-\\dfrac{1}{x^3}$의 값을 차례로 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "x²+kx-1에서 k는 ±1~8",
      when: "상수항이 -1이므로 x는 늘 0이 아닌 실수이다.",
      branch: "x의 계수가 양수 / 음수",
      load: "답의 절댓값 600 이하",
      each: () =>
        spread(nonzero(8).map((k) => [T.pow(2).plus(T.times(k)).minus(1).tex] as [string]), "reciprocal-gap-from-equation"),
      twin: (f) => `${Math.abs(int(coef(E(f), "x", 1)))}`,
      count: 4,
    },
    make(f) {
      const k = int(coef(E(f), "x", 1));
      const t = -k;
      const Q = t * t + 2;
      const C = t ** 3 + 3 * t;
      return {
        branch: sign(k, "x의 계수가 양수", "x의 계수가 음수"),
        slots: [f],
        answer: `$${Q}$, $${C}$`,
        steps: [
          `$x$와 $\\dfrac{1}{x}$의 곱은 $1$이므로 구하는 두 값은 $x-\\dfrac{1}{x}$의 값으로 나타낼 수 있다.`,
          [
            `$x=0$이면 좌변이 $-1$이 되어 성립하지 않으므로 $x\\ne 0$이다. 양변을 $x$로 나누면 $x${sgn(k)}-\\dfrac{1}{x}=0$이므로 $x-\\dfrac{1}{x}=${t}$이다.`,
            `양변을 $x$로 나누어 $x-\\dfrac{1}{x}=${t}$를 구했으나 $x\\ne 0$임을 밝히지 않았다.`,
            `$x^2-1=${t === 1 ? "" : t === -1 ? "-" : t}x$로 옮긴 뒤 $x\\ne 0$이므로 양변을 $x$로 나누어도 된다.`,
            `$x+\\dfrac{1}{x}=${t}$로 부호를 잘못 정리하였다.`,
          ],
          [
            `$x^2+\\dfrac{1}{x^2}=\\left(x-\\dfrac{1}{x}\\right)^2+2=${wrap(t)}^2+2=${Q}$이다.`,
            `$\\left(x-\\dfrac{1}{x}\\right)^2$을 전개하였으나 $x^2+\\dfrac{1}{x^2}$을 구하지 않았다.`,
            `$\\left(x+\\dfrac{1}{x}\\right)^2=\\left(x-\\dfrac{1}{x}\\right)^2+4=${t * t + 4}$를 먼저 구한 뒤 $2$를 빼도 된다.`,
            `$2$를 빼어 $${t * t - 2}$로 구하였다.`,
          ],
          [
            `$x^3-\\dfrac{1}{x^3}=\\left(x-\\dfrac{1}{x}\\right)^3+3\\left(x-\\dfrac{1}{x}\\right)=${wrap(t)}^3+3\\times ${wrap(t)}=${C}$이다.`,
            `$\\left(x-\\dfrac{1}{x}\\right)^3$을 전개하는 식을 세웠으나 정리하지 않았다.`,
            `$x^3-\\dfrac{1}{x^3}=\\left(x-\\dfrac{1}{x}\\right)\\left(x^2+1+\\dfrac{1}{x^2}\\right)=${wrap(t)}\\times ${Q + 1}$로 구해도 된다.`,
            `$3\\left(x-\\dfrac{1}{x}\\right)$를 더하지 않고 빼어 $${t ** 3 - 3 * t}$을 구하였다.`,
          ],
          `따라서 구하는 값은 차례로 $${Q}$, $${C}$이다.`,
        ],
      };
    },
    check([f]) {
      const g = E(f);
      need(int(coef(g, "x", 2)) === 1 && int(coef(g, "x", 0)) === -1);
      const t = -int(coef(g, "x", 1));
      // x와 -1/x를 합이 t, 곱이 -1인 두 수로 본다.
      const [Q, C] = [pow2(t, -1, 2), pow2(t, -1, 3)];
      return res(`$${Q}$, $${C}$`, t, Q, C);
    },
  }),

  /* ── 심화중 · 객관식 ──
   * 새로운 것: 세 수의 세제곱의 합과 곱에서 곱의 합을 거꾸로 구해 제곱의 합으로 잇는다. */
  spec<[number, number, number]>({
    key: "three-squares-from-cube-sum",
    format: "객관식",
    difficulty: "심화중",
    title: "세 수의 세제곱의 합으로 구하는 제곱의 합",
    ability: "reasoning",
    plan: "a³+b³+c³-3abc=(a+b+c){(a+b+c)²-3(ab+bc+ca)}로 곱의 합을 구한 뒤 제곱의 합을 구한다.",
    why: "두 변형식을 합쳐 곱의 합 하나만 모르는 식으로 만드는 판단이 필요하다.",
    concepts: [4],
    pre: [SQUARE, "m2-03-01-c1"],
    prompt: "$a+b+c=@$, $a^3+b^3+c^3=@$, $abc=@$일 때, $a^2+b^2+c^2$의 값은?",
    args: [],
    more: {
      domain: "a+b+c는 ±1~5, ab+bc+ca는 ±1~12, abc는 ±1~12",
      when: "제곱의 합이 양수이다.",
      branch: "곱의 합이 양수 / 음수",
      load: "세제곱의 합의 절댓값 400 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(12), nonzero(12)).map(
            ([s, e, p]) => [s, s ** 3 - 3 * s * e + 3 * p, p] as [number, number, number],
          ),
          "three-squares-from-cube-sum",
        ),
      test: (s, C, p) => {
        const e = (s ** 3 + 3 * p - C) / (3 * s);
        return (!threeReal(s, e, p) && "실수가 아님") || (Math.abs(C) > 400 && "값이 큼");
      },
      twin: (s, C, p) => `${Math.abs(s)}|${(s ** 3 + 3 * p - C) / (3 * s)}`,
      count: 6,
    },
    make(s, C, p) {
      const e = (s ** 3 + 3 * p - C) / (3 * s);
      const Q = s * s - 2 * e;
      const u = (C - 3 * p) / s;
      // 3abc를 빠뜨리거나 더한 풀이의 곱의 합(나누어떨어질 때만)
      const slip = (t: number) => (Number.isInteger(t) ? [t] : []);
      const noAbc = slip((s ** 3 - C) / (3 * s));
      const plusAbc = slip((s ** 3 - 3 * p - C) / (3 * s));
      return aim(
        {
          branch: sign(e, "곱의 합이 양수", "곱의 합이 음수"),
          slots: [s, C, p],
          answer: `$${Q}$`,
          steps: [
            `$a^3+b^3+c^3-3abc=(a+b+c)(a^2+b^2+c^2-ab-bc-ca)$이고 $a^2+b^2+c^2=(a+b+c)^2-2(ab+bc+ca)$이므로 $a^3+b^3+c^3-3abc=(a+b+c)\\{(a+b+c)^2-3(ab+bc+ca)\\}$이다.`,
            `값을 대입하면 $${C}-3\\times ${wrap(p)}=${wrap(s)}\\times \\{${wrap(s)}^2-3(ab+bc+ca)\\}$이므로 $${wrap(s)}^2-3(ab+bc+ca)=${u}$, 곧 $ab+bc+ca=${e}$이다.`,
            `따라서 $a^2+b^2+c^2=${wrap(s)}^2-2\\times ${wrap(e)}=${Q}$이다.`,
          ],
          wrong: [
            ...noAbc.map((t) => [s * s - 2 * t, "$3abc$를 빼지 않고 세제곱의 합을 그대로 인수의 곱으로 보았다."] as [number, string]),
            ...plusAbc.map((t) => [s * s - 2 * t, "$3abc$를 빼야 할 자리에 더했다."] as [number, string]),
            [s * s, "$2(ab+bc+ca)$를 빼지 않았다."],
            [s * s + 2 * e, "$2(ab+bc+ca)$를 빼지 않고 더했다."],
            [s * s - e, "$ab+bc+ca$에 $2$를 곱하지 않았다."],
            [e, "$ab+bc+ca$의 값을 답으로 하였다."],
            // 제곱의 합은 음수일 수 없으므로 0 이하인 보기는 풀지 않고도 지워진다.
          ].filter(([v]) => (v as number) > 0) as [number, string][],
        },
        seat([s, C, p]),
      );
    },
    check([s, C, p]) {
      const [S, Cv, Pv] = [int(s), int(C), int(p)];
      need(S !== 0 && (Cv - 3 * Pv) % S === 0);
      const u = (Cv - 3 * Pv) / S;
      need((S * S - u) % 3 === 0);
      const e = (S * S - u) / 3;
      need(pow3(S, e, Pv, 3) === Cv);
      return res(S * S - 2 * e, eq("ab+bc+ca", e));
    },
  }),

  /* 새로운 것: x²/y+y²/x를 통분해 세제곱의 합 ÷ 곱으로 보고, 합과 제곱의 합에서 곱을 먼저 구한다. */
  spec<[number, number]>({
    key: "fraction-of-squares-over-other",
    format: "객관식",
    difficulty: "심화중",
    title: "합과 제곱의 합으로 구하는 x²/y+y²/x",
    ability: "reasoning",
    plan: "곱을 구하고, 통분한 분자 x³+y³을 세제곱의 합의 변형식으로 구해 곱으로 나눈다.",
    why: "분수식을 세제곱의 합으로 해석하는 판단과 곱을 거꾸로 구하는 판단이 모두 필요하다.",
    concepts: [1, 2],
    pre: [SQUARE_CHANGE, "m2-02-01-c3"],
    prompt: "$x+y=@$, $x^2+y^2=@$일 때, $\\dfrac{x^2}{y}+\\dfrac{y^2}{x}$의 값은?",
    args: [],
    more: {
      domain: "x+y는 ±2~8, xy는 ±1~15이고 xy가 (x+y)³의 약수",
      when: "답이 정수이고 x, y가 서로 다른 실수이다.",
      branch: "곱이 양수 / 음수",
      load: "답의 절댓값 300 이하",
      each: () =>
        spread(
          grid(nonzero(8), nonzero(15))
            .filter(([s]) => Math.abs(s) >= 2)
            .map(([s, m]) => [s, s * s - 2 * m] as [number, number]),
          "fraction-of-squares-over-other",
        ),
      test: (s, Q) => {
        const m = (s * s - Q) / 2;
        return (s * s <= 4 * m && "실수가 아님") || (s ** 3 % m !== 0 && "답이 정수가 아님") ||
          (Math.abs((s ** 3 - 3 * m * s) / m) > 300 && "값이 큼");
      },
      twin: (s, Q) => ratio(Q, s * s),
      count: 4,
    },
    make(s, Q) {
      const m = (s * s - Q) / 2;
      const C = s ** 3 - 3 * m * s;
      const v = C / m;
      return aim(
        {
          branch: sign(m, "곱이 양수", "곱이 음수"),
          slots: [s, Q],
          answer: `$${v}$`,
          steps: [
            `$xy=\\dfrac{(x+y)^2-(x^2+y^2)}{2}=\\dfrac{${wrap(s)}^2-${Q}}{2}=${m}$이다.`,
            `$x^3+y^3=(x+y)^3-3xy(x+y)=${wrap(s)}^3-3\\times ${wrap(m)}\\times ${wrap(s)}=${C}$이다.`,
            `$\\dfrac{x^2}{y}+\\dfrac{y^2}{x}=\\dfrac{x^3+y^3}{xy}$이므로 그 값은 $${C}\\div ${wrap(m)}=${v}$이다.`,
          ],
          wrong: [
            [C, "통분한 분자만 구하고 $xy$로 나누지 않았다."],
            [(s ** 3 - 2 * m * s) / m, "분자를 $(x+y)(x^2+y^2)$으로 보았다."],
            [(s ** 3 + 3 * m * s) / m, "분자에서 $3xy(x+y)$를 빼지 않고 더했다."],
            [-(s ** 3 + 3 * m * s) / m, "$xy$를 구할 때 $(x^2+y^2)-(x+y)^2$으로 빼는 차례를 바꾸었다."],
          ],
        },
        seat([s, Q]),
      );
    },
    check([s, Q]) {
      const [S, Qv] = [int(s), int(Q)];
      need((S * S - Qv) % 2 === 0);
      const M = (S * S - Qv) / 2;
      need(M !== 0 && S * S > 4 * M);
      const C = pow2(S, M, 3);
      need(C % M === 0);
      return res(C / M, eq("xy", M), C);
    },
  }),

  /* ── 심화중 · 단답형 ──
   * 새로운 것: a+b=s-c와 같이 두 수의 합을 «합 빼기 나머지»로 바꾸어 곱의 합으로 정리한다. */
  spec<[number, number]>({
    key: "pair-sums-products-from-three",
    format: "단답형",
    difficulty: "심화중",
    title: "두 수씩의 합의 곱의 합",
    ability: "reasoning",
    plan: "a+b를 (a+b+c)-c로 바꾸어 전개하고, 곱의 합은 제곱의 합에서 구한다.",
    why: "식을 세 수의 합과 곱의 합만으로 나타내는 판단과 곱의 합을 거꾸로 구하는 판단이 필요하다.",
    concepts: [4],
    pre: [SQUARE, VALUE],
    prompt: "$a+b+c=@$, $a^2+b^2+c^2=@$일 때, $(a+b)(b+c)+(b+c)(c+a)+(c+a)(a+b)$의 값을 구하시오.",
    args: [],
    more: {
      domain: "a+b+c는 ±1~9, ab+bc+ca는 ±1~15",
      when: "세 실수가 있도록 3(a²+b²+c²)≥(a+b+c)²이다.",
      branch: "곱의 합이 양수 / 음수",
      load: "제곱의 합 150 이하",
      each: () =>
        spread(
          grid(nonzero(9), nonzero(15)).map(([s, e]) => [s, s * s - 2 * e] as [number, number]),
          "pair-sums-products-from-three",
        ),
      test: (s, Q) => (Q <= 0 && "제곱의 합이 양수가 아님") || (3 * Q < s * s && "실수가 아님") || (Q > 150 && "값이 큼"),
      twin: (s, Q) => `${Math.abs(s)}|${Q}`,
      count: 6,
    },
    make(s, Q) {
      const e = (s * s - Q) / 2;
      const v = s * s + e;
      return {
        branch: sign(e, "곱의 합이 양수", "곱의 합이 음수"),
        slots: [s, Q],
        answer: `$${v}$`,
        steps: [
          `$a+b=${s}-c$, $b+c=${s}-a$, $c+a=${s}-b$이다.`,
          `주어진 식은 $(${s}-c)(${s}-a)+(${s}-a)(${s}-b)+(${s}-b)(${s}-c)=3\\times ${wrap(s)}^2-2\\times ${wrap(s)}(a+b+c)+(ab+bc+ca)=${s * s}+(ab+bc+ca)$이다.`,
          `$ab+bc+ca=\\dfrac{(a+b+c)^2-(a^2+b^2+c^2)}{2}=\\dfrac{${s * s}-${Q}}{2}=${e}$이므로 구하는 값은 $${s * s}${sgn(e)}=${v}$이다.`,
        ],
      };
    },
    check([s, Q]) {
      const [S, Qv] = [int(s), int(Q)];
      need((S * S - Qv) % 2 === 0 && 3 * Qv >= S * S);
      const e = (S * S - Qv) / 2;
      // 바로 전개하면 a²+b²+c²+3(ab+bc+ca)이다.
      return res(Qv + 3 * e, eq("ab+bc+ca", e));
    },
  }),

  /* 새로운 것: 세 수의 역수의 합과 역수의 제곱의 합에서 세 수의 합을 구한다(역수끼리의 곱의 합이 (a+b+c)/abc). */
  spec<[number, number, number]>({
    key: "sum-from-reciprocal-squares",
    format: "단답형",
    difficulty: "심화중",
    title: "역수의 합과 역수의 제곱의 합으로 구하는 세 수의 합",
    ability: "reasoning",
    plan: "역수의 합의 제곱을 전개하고, 역수 두 개씩의 곱의 합을 (a+b+c)/abc로 바꾼다.",
    why: "역수들을 세 수처럼 보고 변형식을 쓰는 것과 그 곱의 합을 원래 세 수로 되돌리는 것이 필요하다.",
    concepts: [3, 4],
    pre: ["m2-02-01-c3", SQUARE],
    prompt:
      "$0$이 아닌 세 수 $a$, $b$, $c$에 대하여 $\\dfrac{1}{a}+\\dfrac{1}{b}+\\dfrac{1}{c}=@$, $\\dfrac{1}{a^2}+\\dfrac{1}{b^2}+\\dfrac{1}{c^2}=@$, $abc=@$일 때, $a+b+c$의 값을 구하시오.",
    args: [],
    more: {
      domain: "역수의 합 r은 ±1~6, abc는 ±1~6, a+b+c는 ±1~12",
      when: "역수의 제곱의 합이 양수이고 정수이다.",
      branch: "세 수의 합이 양수 / 음수",
      load: "역수의 제곱의 합 40 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(12))
            .filter(([, p, s]) => (2 * s) % p === 0)
            .map(([r, p, s]) => [r, r * r - (2 * s) / p, p] as [number, number, number]),
          "sum-from-reciprocal-squares",
        ),
      test: (r, R, p) =>
        (!threeReal((p * (r * r - R)) / 2, r * p, p) && "실수가 아님") || (R > 40 && "값이 큼"),
      // a, b, c를 -a, -b, -c로 바꾸면 r, abc, 답의 부호가 함께 바뀐다.
      twin: (r, R, p) => `${Math.abs(p)}|${p < 0 ? -r : r}|${R}`,
      count: 6,
    },
    make(r, R, p) {
      const s = (p * (r * r - R)) / 2;
      return {
        branch: sign(s, "세 수의 합이 양수", "세 수의 합이 음수"),
        slots: [r, R, p],
        answer: `$${s}$`,
        steps: [
          `$\\dfrac{1}{ab}+\\dfrac{1}{bc}+\\dfrac{1}{ca}=\\dfrac{c+a+b}{abc}$이다.`,
          `$\\left(\\dfrac{1}{a}+\\dfrac{1}{b}+\\dfrac{1}{c}\\right)^2=\\dfrac{1}{a^2}+\\dfrac{1}{b^2}+\\dfrac{1}{c^2}+2\\left(\\dfrac{1}{ab}+\\dfrac{1}{bc}+\\dfrac{1}{ca}\\right)$이므로 $${wrap(r)}^2=${R}+\\dfrac{2(a+b+c)}{abc}$이다.`,
          `$abc=${p}$이므로 $2(a+b+c)=${wrap(p)}\\times (${r * r}-${R})=${2 * s}$, 곧 $a+b+c=${s}$이다.`,
        ],
      };
    },
    check([r, R, p]) {
      const [Rr, RR, Pv] = [int(r), int(R), int(p)];
      need(Pv !== 0);
      const t = Pv * (Rr * Rr - RR);
      need(t % 2 === 0);
      return res(t / 2, eq("2(a+b+c)", t));
    },
  }),

  /* ── 심화중 · 서술형 ──
   * 새로운 것: 직육면체의 대각선 · 겉넓이 · 부피에서 모서리의 합을 구해 세 정육면체의 부피의 합으로 잇는다.
   * 공개한 box-diagonal-from-edges-and-surface는 모서리의 합과 겉넓이에서 대각선을 구한다(거꾸로이고 세제곱이 없다). */
  spec<[string, number, number]>({
    key: "box-cube-sum",
    format: "서술형",
    difficulty: "심화중",
    title: "직육면체의 대각선 · 겉넓이 · 부피로 구하는 세 정육면체의 부피의 합",
    ability: "problem_solving",
    plan: "조건을 제곱의 합 · 곱의 합 · 곱으로 옮기고, 모서리의 합을 양수 조건으로 정한 뒤 세제곱의 합을 구한다.",
    why: "대각선을 제곱의 합으로, 겉넓이를 곱의 합의 두 배로 해석하고 길이가 양수임을 써야 한다.",
    concepts: [4],
    pre: [PYTHAGORAS, "m1-07-04-c3", ROOT],
    prompt:
      "대각선의 길이가 $@$, 겉넓이가 $@$, 부피가 $@$인 직육면체가 있다. 이 직육면체의 한 꼭짓점에서 만나는 세 모서리를 각각 한 모서리로 하는 세 정육면체의 부피의 합을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "세 모서리 a≤b≤c는 1~14인 자연수(모두 같지는 않음)",
      when: "모서리가 자연수이므로 모서리의 합이 자연수이다.",
      branch: "대각선의 길이가 자연수 / 무리수",
      load: "답 3000 이하, 무리수인 대각선은 가장 긴 모서리 6 이하",
      each: () =>
        spread(
          grid(span(1, 14), span(1, 14), span(1, 14))
            .filter(([a, b, c]) => a <= b && b <= c && a !== c && a ** 3 + b ** 3 + c ** 3 <= 3000)
            .map(([a, b, c]) => [diagonal(a * a + b * b + c * c), 2 * (a * b + b * c + c * a), a * b * c, c] as const)
            .filter(([D, , , c]) => !D.startsWith("\\") || (c <= 6 && squareFree(squareOf(D))))
            .map(([D, S, V]) => [D, S, V] as [string, number, number]),
          "box-cube-sum",
        ),
      // 세 모서리를 같은 배로 늘인 조건은 같은 문제이다.
      twin: (D, S, V) => {
        const s = Math.sqrt(squareOf(D) + S);
        return `${ratio(S, s * s)}|${ratio(V, s ** 3)}`;
      },
      same: (D, S, V) => triple(Math.sqrt(squareOf(D) + S), S / 2, V),
      count: 8,
    },
    make(D, S, V) {
      const N = squareOf(D);
      const e = S / 2;
      const s = Math.sqrt(N + S);
      const C = s * (N - e) + 3 * V;
      const rooted = D.startsWith("\\");
      return {
        branch: rooted ? "대각선의 길이가 무리수" : "대각선의 길이가 자연수",
        slots: [D, S, V],
        answer: `$${C}$`,
        steps: [
          `세 모서리의 길이를 $a$, $b$, $c$라 한다.`,
          [
            `대각선의 길이는 $\\sqrt{a^2+b^2+c^2}$이므로 $a^2+b^2+c^2=${N}$이고, 겉넓이와 부피에서 $2(ab+bc+ca)=${S}$, $abc=${V}$이다.`,
            `대각선의 길이, 겉넓이, 부피 가운데 일부만 $a$, $b$, $c$의 식으로 나타내었다.`,
            `밑면의 대각선을 먼저 구하고 피타고라스 정리를 두 번 써서 $a^2+b^2+c^2$을 얻어도 된다.`,
            `겉넓이를 $ab+bc+ca$로 보았다.`,
          ],
          [
            `$(a+b+c)^2=a^2+b^2+c^2+2(ab+bc+ca)=${N}+${S}=${s * s}$이고 $a+b+c>0$이므로 $a+b+c=${s}$이다.`,
            `$(a+b+c)^2=${s * s}$까지 구하였다.`,
            `모서리의 길이가 양수이므로 음수인 제곱근을 버린다고 밝혔으면 만점으로 한다.`,
            `$a+b+c=\\pm ${s}$로 두 값을 모두 썼다.`,
          ],
          [
            `$a^3+b^3+c^3-3abc=(a+b+c)(a^2+b^2+c^2-ab-bc-ca)$이므로 $a^3+b^3+c^3=${s}\\times (${N}-${e})+3\\times ${V}=${C}$이다.`,
            `$a^3+b^3+c^3-3abc$를 $(a+b+c)(a^2+b^2+c^2-ab-bc-ca)$로 나타냈으나 값을 구하지 않았다.`,
            `$(a+b+c)^3=a^3+b^3+c^3+3(a+b+c)(ab+bc+ca)-3abc$를 이용해도 된다.`,
            `$3abc$를 더하지 않아 $${s * (N - e)}$를 답으로 하였다.`,
          ],
          `따라서 세 정육면체의 부피의 합은 $${C}$이다.`,
        ],
      };
    },
    check([D, S, V]) {
      const N = squareOf(D);
      const [Sv, Vv] = [int(S), int(V)];
      need(Sv % 2 === 0);
      const s = squareRoot(N + Sv);
      need(s !== undefined && s > 0);
      const C = pow3(s!, Sv / 2, Vv, 3);
      return res(C, N, eq("a+b+c", s!), C);
    },
  }),

  /* 새로운 것: 차와 세제곱의 차에서 곱을 구하고, 합의 두 부호로 순서쌍 둘을 구한다. */
  spec<[number, number]>({
    key: "pairs-from-gap-and-cube-gap",
    format: "서술형",
    difficulty: "심화중",
    title: "차와 세제곱의 차로 구하는 두 수의 순서쌍",
    ability: "reasoning",
    plan: "세제곱의 차의 변형식으로 곱을 구하고, 합의 제곱에서 합의 두 값을 얻어 각각 연립한다.",
    why: "합의 부호를 정할 조건이 없으므로 두 경우를 모두 풀어야 한다.",
    concepts: [1, 2],
    pre: [SQUARE_CHANGE, ROOT, "m2-03-01-c1"],
    prompt: "두 실수 $x$, $y$에 대하여 $x-y=@$, $x^3-y^3=@$일 때, 순서쌍 $(x, y)$를 모두 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "x>y인 두 정수 x, y는 -12~12 (x+y≠0)",
      when: "합의 제곱이 양수이고 순서쌍이 정수가 되도록 두 수를 정수로 고른다.",
      branch: "곱이 양수 / 음수",
      load: "세제곱의 차 1500 이하",
      each: () =>
        spread(
          grid(span(-12, 12), span(-12, 12))
            .filter(([x, y]) => x > y && x + y !== 0 && x * y !== 0 && x ** 3 - y ** 3 <= 1500)
            .map(([x, y]) => [x - y, x ** 3 - y ** 3] as [number, number]),
          "pairs-from-gap-and-cube-gap",
        ),
      // (x, y)를 (-y, -x)로 바꾸어도 같은 조건이다. 두 수를 같은 배로 늘인 조건도 같은 문제이다.
      twin: (d, V) => ratio((V - d ** 3) / (3 * d), d * d),
      same: (d, V) => [pair(d * d + (4 * (V - d ** 3)) / (3 * d), d * d)],
      count: 4,
    },
    make(d, V) {
      const m = (V - d ** 3) / (3 * d);
      const t = Math.sqrt(d * d + 4 * m);
      const [x1, y1, x2, y2] = [(t + d) / 2, (t - d) / 2, (d - t) / 2, (-t - d) / 2];
      return {
        branch: sign(m, "곱이 양수", "곱이 음수"),
        slots: [d, V],
        answer: `$(${x1}, ${y1})$, $(${x2}, ${y2})$`,
        steps: [
          `$x-y$를 알므로 $x+y$를 구하면 두 식을 더하고 빼어 $x$, $y$를 구할 수 있다. $x+y$는 $xy$에서 구하므로 먼저 $xy$를 구한다.`,
          [
            `$x^3-y^3=(x-y)^3+3xy(x-y)$이므로 $${V}=${d}^3+3\\times ${d}\\times xy$이고 $xy=${m}$이다.`,
            `$x^3-y^3$을 $x-y$와 $xy$로 나타냈으나 $xy$를 구하지 않았다.`,
            `$x^3-y^3=(x-y)(x^2+xy+y^2)$에서 $x^2+xy+y^2=${V / d}$을 구한 뒤 $xy$를 구해도 된다.`,
            `$x^3-y^3$을 $(x-y)^3-3xy(x-y)$로 보았다.`,
          ],
          [
            `$(x+y)^2=(x-y)^2+4xy=${d * d}${sgn(4 * m)}=${t * t}$이므로 $x+y=${t}$ 또는 $x+y=-${t}$이다.`,
            `$(x+y)^2=${t * t}$까지 구하였다.`,
            `$x=y+${d}$를 $xy=${m}$에 넣어 $y$에 대한 식을 풀어도 된다.`,
            `$x+y=${t}$인 경우만 생각하였다.`,
          ],
          [
            `$x+y=${t}$이면 $x-y=${d}$와 함께 $x=${x1}$, $y=${y1}$이고, $x+y=-${t}$이면 $x=${x2}$, $y=${y2}$이다.`,
            `한 경우의 $x$, $y$만 구하였다.`,
            `두 경우를 따로 쓰지 않고 $x=\\dfrac{(x+y)+(x-y)}{2}$, $y=\\dfrac{(x+y)-(x-y)}{2}$로 한 번에 구해도 된다.`,
            `$x$와 $y$를 바꾸어 $x=${y1}$, $y=${x1}$로 썼다.`,
          ],
          `따라서 순서쌍 $(x, y)$는 $(${x1}, ${y1})$, $(${x2}, ${y2})$이다.`,
        ],
      };
    },
    check([d, V]) {
      const [D, Vv] = [int(d), int(V)];
      need(D > 0 && (Vv - D ** 3) % (3 * D) === 0);
      const M = (Vv - D ** 3) / (3 * D);
      // 정수 x를 넣어 보아 두 조건을 모두 맞는 쌍을 모은다.
      const pairs = range(-40, 40)
        .filter((x) => (x - D) ** 3 === x ** 3 - Vv)
        .map((x) => `$(${x}, ${x - D})$`);
      need(pairs.length === 2);
      const big = Math.max(...range(-40, 40).filter((x) => (x - D) ** 3 === x ** 3 - Vv));
      // 합이 양수인 쪽의 x와 합의 제곱
      const t2 = (2 * big - D) ** 2;
      return res(pairs.join(", "), eq("xy", M), t2, big);
    },
  }),

  /* ── 심화상 · 객관식 ──
   * 새로운 것: x²+xy+y², x²-xy+y²을 더하고 빼서 x²+y²과 xy를 얻고, x², y²을 두 수로 보아 여섯제곱의 합을 구한다.
   * 공개한 sum-from-fourth-power-factors는 x⁴+x²y²+y⁴을 인수의 곱으로 보아 합을 구한다. */
  spec<[number, number]>({
    key: "sixth-powers-from-two-quadratic-forms",
    format: "객관식",
    difficulty: "심화상",
    title: "두 이차식의 값으로 구하는 여섯제곱의 합",
    ability: "reasoning",
    plan: "두 식을 더하고 빼서 x²+y²과 xy를 구한 뒤, x², y²을 새 두 수로 보고 세제곱의 합의 변형식을 쓴다.",
    why: "두 조건을 연립해 해석하는 판단과, 문자를 바꾸어 같은 변형식을 다시 쓰는 판단이 필요하다.",
    concepts: [1, 2],
    pre: ["m2-03-01-c5", "m2-01-05-c1"],
    prompt: "두 실수 $x$, $y$에 대하여 $x^2+xy+y^2=@$, $x^2-xy+y^2=@$일 때, $x^6+y^6$의 값은?",
    args: [],
    more: {
      domain: "x²+y²=Q는 3~20, xy=m은 ±1~9",
      when: "x, y가 실수이도록 Q>2|m|이다.",
      branch: "곱이 양수 / 음수",
      load: "답 9000 이하",
      each: () =>
        spread(
          grid(span(3, 20), nonzero(9)).map(([Q, m]) => [Q + m, Q - m] as [number, number]),
          "sixth-powers-from-two-quadratic-forms",
        ),
      test: (A, B) => {
        const [Q, m] = [(A + B) / 2, (A - B) / 2];
        return (Q <= 2 * Math.abs(m) && "실수가 아님") || (Q ** 3 - 3 * m * m * Q > 9000 && "값이 큼");
      },
      // y를 -y로 바꾸면 두 식이 맞바뀐다. 두 수를 같은 배로 늘인 조건도 같은 문제이다.
      twin: (A, B) => ratio(Math.abs(A - B) / 2, (A + B) / 2),
      count: 8,
    },
    make(A, B) {
      const [Q, m] = [(A + B) / 2, (A - B) / 2];
      const v = Q ** 3 - 3 * m * m * Q;
      return aim(
        {
          branch: sign(m, "곱이 양수", "곱이 음수"),
          slots: [A, B],
          answer: `$${v}$`,
          steps: [
            `두 식을 더하면 $2(x^2+y^2)=${A + B}$이므로 $x^2+y^2=${Q}$이고, 빼면 $2xy=${A - B}$이므로 $xy=${m}$이다.`,
            `$x^2=X$, $y^2=Y$로 놓으면 $X+Y=${Q}$, $XY=(xy)^2=${m * m}$이다.`,
            `$x^6+y^6=X^3+Y^3=(X+Y)^3-3XY(X+Y)=${Q}^3-3\\times ${m * m}\\times ${Q}=${v}$이다.`,
          ],
          wrong: [
            [Q ** 3 - 3 * m * Q, "$XY$를 $(xy)^2$ 대신 $xy$로 보았다."],
            [Q * (Q * Q - 2 * m * m), "$(x^2+y^2)(x^4+y^4)$을 $x^6+y^6$으로 보았다."],
            [Q ** 3 + 3 * m * m * Q, "$3XY(X+Y)$를 빼지 않고 더했다."],
            [A ** 3 - 3 * m * m * A, `$x^2+y^2$을 $${A}$로 보았다.`],
            [Q ** 3 - 12 * m * m * Q, `두 식을 뺀 값을 $2$로 나누지 않아 $xy=${2 * m}$로 구했다.`],
            // 여섯제곱의 합은 음수일 수 없으므로 0 이하인 보기는 풀지 않고도 지워진다.
          ].filter(([v]) => (v as number) > 0) as [number, string][],
        },
        seat([A, B]),
      );
    },
    check([A, B]) {
      const [Av, Bv] = [int(A), int(B)];
      need((Av + Bv) % 2 === 0);
      const [Q, M] = [(Av + Bv) / 2, (Av - Bv) / 2];
      need(Q > 2 * Math.abs(M));
      return res(pow2(Q, M * M, 3), eq("x^2+y^2", Q), eq("xy", M));
    },
  }),

  /* 새로운 것: 세 수의 합 · 곱의 합 · 곱에서 세 진술(제곱의 합, 세제곱의 합, 합이 0인 두 수가 있는가)을 따진다.
   * 셋째 진술은 (a+b)(b+c)(c+a)=(a+b+c)(ab+bc+ca)-abc가 0인지로 판단한다. */
  spec<[number, number, number, number, number]>({
    key: "three-statements-on-symmetric-values",
    format: "객관식",
    difficulty: "심화상",
    title: "세 수의 대칭식에 대한 세 진술",
    ability: "reasoning",
    plan: "ㄱ은 제곱의 합, ㄴ은 세제곱의 합을 변형식으로 구해 견주고, ㄷ은 (a+b)(b+c)(c+a)를 기본 대칭식으로 나타내어 0인지 본다.",
    why: "세 진술마다 다른 변형식이 필요하고, ㄷ은 «두 수의 합이 0»을 곱이 0이 되는 조건으로 해석해야 한다.",
    concepts: [4],
    pre: [SQUARE, "m2-01-08-c6"],
    prompt:
      "세 수 $a$, $b$, $c$가 $a+b+c=@$, $ab+bc+ca=@$, $abc=@$를 만족할 때, <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $a^2+b^2+c^2=@$\nㄴ. $a^3+b^3+c^3=@$\nㄷ. $a$, $b$, $c$ 가운데 합이 $0$인 두 수가 있다.",
    args: [],
    more: {
      domain: "a+b+c는 ±1~6, ab+bc+ca는 ±1~9, abc는 ±1~30; ㄱ · ㄴ의 값은 참값 또는 흔한 잘못의 값",
      when: "옳은 진술이 하나 이상이다. ㄷ이 옳은 조건은 abc=(a+b+c)(ab+bc+ca)이다.",
      branch: "ㄷ이 옳음 / 옳지 않음",
      load: "세제곱의 합의 절댓값 400 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(9), nonzero(30), [0, 1, 2], [0, 1, 2, 3]).map(([s, e, p, i, j]) => {
            const Q = s * s - 2 * e;
            const C = s ** 3 - 3 * s * e + 3 * p;
            const V1 = [Q, s * s - e, s * s + 2 * e][i];
            const V2 = [C, C - 2 * p, C - 6 * p, C - 3 * p][j];
            return [s, e, p, V1, V2] as [number, number, number, number, number];
          }),
          "three-statements-on-symmetric-values",
        ),
      test: (s, e, p, V1, V2) => {
        const ok = [V1 === s * s - 2 * e, V2 === s ** 3 - 3 * s * e + 3 * p, s * e === p];
        return (!ok.some(Boolean) && "옳은 진술이 없음") || (Math.abs(V2) > 400 && "값이 큼") ||
          (V1 <= 0 && "제곱의 합이 양수가 아님") || (!threeReal(s, e, p) && "실수가 아님");
      },
      twin: (s, e, p) => `${Math.abs(s)}|${e}|${Math.abs(p)}`,
      same: (s, e, p) => triple(s, e, p),
      count: 8,
    },
    make(s, e, p, V1, V2) {
      const Q = s * s - 2 * e;
      const C = s ** 3 - 3 * s * e + 3 * p;
      const t = s * e - p;
      const ok = [V1 === Q, V2 === C, t === 0];
      const say = (b: boolean) => (b ? "옳다" : "옳지 않다");
      const pick = ["ㄱ", "ㄴ", "ㄷ"].filter((_, i) => ok[i]);
      return rebox(
        {
          branch: ok[2] ? "ㄷ이 옳음" : "ㄷ이 옳지 않음",
          slots: [s, e, p, V1, V2],
          answer: pick.join(", "),
          steps: [
            `ㄱ: $a^2+b^2+c^2=(a+b+c)^2-2(ab+bc+ca)=${wrap(s)}^2-2\\times ${wrap(e)}=${Q}$이므로 ${ok[0] ? "ㄱ은 옳다" : `ㄱ의 $a^2+b^2+c^2=${V1}$은 옳지 않다`}.`,
            `ㄴ: $a^3+b^3+c^3=(a+b+c)\\{(a^2+b^2+c^2)-(ab+bc+ca)\\}+3abc=${wrap(s)}\\times (${Q}${sgn(-e)})+3\\times ${wrap(p)}=${C}$이므로 ${ok[1] ? "ㄴ은 옳다" : `ㄴ의 $a^3+b^3+c^3=${V2}$은 옳지 않다`}.`,
            `ㄷ: $a+b=${s}-c$, $b+c=${s}-a$, $c+a=${s}-b$이므로 $(a+b)(b+c)(c+a)=(${s}-a)(${s}-b)(${s}-c)$이고, 이를 전개하면 $${wrap(s)}^3-${wrap(s)}^2(a+b+c)+${wrap(s)}(ab+bc+ca)-abc=(a+b+c)(ab+bc+ca)-abc=${wrap(s)}\\times ${wrap(e)}-${wrap(p)}=${t}$이다. 합이 $0$인 두 수가 있는 것과 이 곱이 $0$인 것은 같으므로 ㄷ은 ${say(ok[2])}.`,
            `따라서 옳은 것은 ${pick.join(", ")}이다.`,
          ],
        },
        ok,
        [s, e, p, V1, V2],
      );
    },
    check([s, e, p, V1, V2]) {
      const [S, Ev, Pv] = [int(s), int(e), int(p)];
      const Q = S * S - 2 * Ev;
      const C = pow3(S, Ev, Pv, 3);
      const ok = [int(V1) === Q, int(V2) === C, S * Ev === Pv];
      // 인쇄된 ㄱ · ㄴ의 값도 풀이에 그대로 있어야 한다(옳지 않은 진술의 수를 바꾼 발문을 잡는다).
      return res(["ㄱ", "ㄴ", "ㄷ"].filter((_, i) => ok[i]).join(", "), Q, C, int(V1), int(V2));
    },
  }),

  /* ── 심화상 · 단답형 ──
   * 새로운 것: 곱의 합 → abc(세 일차식의 곱에서) → 세제곱의 합 → 분수식으로 세 번 해석을 잇는다. */
  spec<[number, number, number]>({
    key: "fraction-of-cubes-over-product",
    format: "단답형",
    difficulty: "심화상",
    title: "세 수의 대칭 분수식",
    ability: "reasoning",
    plan: "곱의 합을 구하고, (a+b)(b+c)(c+a)=(a+b+c)(ab+bc+ca)-abc로 abc를 구한 뒤 세제곱의 합을 abc로 나눈다.",
    why: "분수식을 통분해 세제곱의 합으로 보는 판단과, 주어진 곱에서 abc를 끌어내는 판단이 모두 필요하다.",
    concepts: [4],
    pre: ["m2-02-01-c3", "m2-01-08-c6"],
    prompt:
      "$0$이 아닌 세 수 $a$, $b$, $c$에 대하여 $a+b+c=@$, $a^2+b^2+c^2=@$, $(a+b)(b+c)(c+a)=@$일 때, $\\dfrac{a^2}{bc}+\\dfrac{b^2}{ca}+\\dfrac{c^2}{ab}$의 값을 구하시오.",
    args: [],
    more: {
      domain: "a+b+c는 ±1~6, ab+bc+ca는 ±1~12, abc는 ±1~30이고 abc가 세제곱의 합의 약수",
      when: "답이 정수이고 제곱의 합이 양수이다.",
      branch: "곱이 양수 / 음수",
      load: "제곱의 합 80 이하, 답의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(12), nonzero(30)).map(
            ([s, e, p]) => [s, s * s - 2 * e, s * e - p] as [number, number, number],
          ),
          "fraction-of-cubes-over-product",
        ),
      test: (s, Q, Tv) => {
        const e = (s * s - Q) / 2;
        const p = s * e - Tv;
        const C = s * (Q - e) + 3 * p;
        return (!threeReal(s, e, p) && "실수가 아님") || (Q > 80 && "값이 큼") || (C % p !== 0 && "답이 정수가 아님") ||
          (Math.abs(C / p) > 60 && "값이 큼") || (C / p === 3 && "합이 0이 아닌데 답이 3");
      },
      // 세 수의 부호를 모두 바꾸거나 같은 배로 늘인 조건은 같은 문제이다.
      twin: (s, Q, Tv) => {
        const e = (s * s - Q) / 2;
        const p = s * e - Tv;
        return `${ratio(e, s * s)}|${ratio(p, s ** 3)}`;
      },
      count: 8,
    },
    make(s, Q, Tv) {
      const e = (s * s - Q) / 2;
      const p = s * e - Tv;
      const C = s * (Q - e) + 3 * p;
      const v = C / p;
      return {
        branch: sign(p, "곱이 양수", "곱이 음수"),
        slots: [s, Q, Tv],
        answer: `$${v}$`,
        steps: [
          `$ab+bc+ca=\\dfrac{(a+b+c)^2-(a^2+b^2+c^2)}{2}=\\dfrac{${s * s}-${Q}}{2}=${e}$이다.`,
          `$a+b=${s}-c$와 같이 쓰면 $(a+b)(b+c)(c+a)=(${s}-a)(${s}-b)(${s}-c)=${wrap(s)}^3-${wrap(s)}^2(a+b+c)+${wrap(s)}(ab+bc+ca)-abc=(a+b+c)(ab+bc+ca)-abc$이므로 $${Tv}=${wrap(s)}\\times ${wrap(e)}-abc$, 곧 $abc=${p}$이다.`,
          `$a^3+b^3+c^3=(a+b+c)\\{(a^2+b^2+c^2)-(ab+bc+ca)\\}+3abc=${wrap(s)}\\times (${Q}${sgn(-e)})+3\\times ${wrap(p)}=${C}$이다.`,
          `구하는 식을 통분하면 $\\dfrac{a^3+b^3+c^3}{abc}$이므로 그 값은 $${C}\\div ${wrap(p)}=${v}$이다.`,
        ],
      };
    },
    check([s, Q, Tv]) {
      const [S, Qv, Tt] = [int(s), int(Q), int(Tv)];
      need((S * S - Qv) % 2 === 0);
      const e = (S * S - Qv) / 2;
      const P = S * e - Tt;
      need(P !== 0);
      const C = pow3(S, e, P, 3);
      need(C % P === 0);
      return res(C / P, eq("ab+bc+ca", e), eq("abc", P));
    },
  }),

  /* 새로운 것: 합과 네제곱의 합에서 곱에 대한 이차방정식이 나오고, 실수 조건 (x-y)²≥0으로 한 근을 버린다. */
  spec<[number, number]>({
    key: "product-from-sum-and-fourth-powers",
    format: "단답형",
    difficulty: "심화상",
    title: "합과 네제곱의 합으로 구하는 곱",
    ability: "reasoning",
    plan: "네제곱의 합을 합과 곱으로 나타내 곱에 대한 이차방정식을 풀고, 실수 조건으로 맞지 않는 근을 버린다.",
    why: "변형식을 두 번 써서 방정식을 세우는 것과, 두 값 가운데 실수 조건에 맞는 것을 고르는 판단이 필요하다.",
    concepts: [1],
    pre: [SQUARE_CHANGE, BY_FACTOR],
    prompt: "두 실수 $x$, $y$에 대하여 $x+y=@$, $x^4+y^4=@$일 때, $xy$의 값을 구하시오.",
    args: [],
    more: {
      domain: "x+y는 1~8, xy는 -15 이상 (x+y)²/4 이하인 0이 아닌 정수",
      when: "x, y가 실수이도록 xy≤(x+y)²/4이다. 다른 근 2(x+y)²-xy는 늘 이 조건에 어긋난다.",
      branch: "곱이 양수 / 음수",
      load: "네제곱의 합 8000 이하",
      each: () =>
        spread(
          grid(span(1, 8), span(-15, 16))
            .filter(([s, m]) => m !== 0 && 4 * m < s * s && !rationalPair(s, m))
            .map(([s, m]) => [s, s ** 4 - 4 * s * s * m + 2 * m * m] as [number, number]),
          "product-from-sum-and-fourth-powers",
        ),
      test: (_, F) => F > 8000 && "값이 큼",
      // 두 수를 같은 배로 늘인 조건은 같은 문제이다.
      twin: (s, F) => {
        const m = (2 * s * s - Math.sqrt(2 * s ** 4 + 2 * F)) / 2;
        return ratio(m, s * s);
      },
      same: (s, F) => [pairOf(s, (2 * s * s - Math.sqrt(2 * s ** 4 + 2 * F)) / 2)],
      count: 4,
    },
    make(s, F) {
      const m = (2 * s * s - Math.sqrt(2 * s ** 4 + 2 * F)) / 2;
      const other = 2 * s * s - m;
      const c = (s ** 4 - F) / 2;
      const lead = `${2 * s * s}`;
      return {
        branch: sign(m, "곱이 양수", "곱이 음수"),
        slots: [s, F],
        answer: `$${m}$`,
        steps: [
          `$x^2+y^2=(x+y)^2-2xy=${s * s}-2xy$이고 $x^4+y^4=(x^2+y^2)^2-2(xy)^2$이다.`,
          `$xy=t$로 놓으면 $(${s * s}-2t)^2-2t^2=${F}$이고, 전개하여 정리하면 $2t^2-${4 * s * s}t${sgn(s ** 4 - F)}=0$이다.`,
          `양변을 $2$로 나누면 $t^2-${lead}t${sgn(c)}=0$, 곧 $(t${sgn(-m)})(t${sgn(-other)})=0$이므로 $t=${m}$ 또는 $t=${other}$이다.`,
          `$x$, $y$가 실수이므로 $(x-y)^2=(x+y)^2-4xy=${s * s}-4t\\ge 0$, 곧 $t\\le ${s % 2 === 0 ? `${(s * s) / 4}` : `\\dfrac{${s * s}}{4}`}$이어야 한다. $t=${other}$이면 이 조건에 어긋나고, $t=${m}$이면 $(x-y)^2=${s * s - 4 * m}$로 맞는다.`,
          `따라서 $xy=${m}$이다.`,
        ],
      };
    },
    check([s, F]) {
      const [S, Fv] = [int(s), int(F)];
      // 곱을 정수로 넣어 보아 네제곱의 합과 실수 조건을 모두 맞는 것을 고른다.
      const t = only(
        range(-400, 400).filter((m) => S * S >= 4 * m && pow2(S, m, 4) === Fv),
      );
      return res(t, 2 * S * S - t);
    },
  }),

  /* ── 심화상 · 서술형 ──
   * 새로운 것: x+y=u, xy=v로 놓아 u+v와 uv가 주어진 연립을 풀고, 두 경우 가운데 x, y가 정수가 되는 것만 남긴다. */
  spec<[number, number]>({
    key: "integer-pair-from-sum-plus-product",
    format: "서술형",
    difficulty: "심화상",
    title: "x+y+xy와 x²y+xy²이 주어진 두 정수의 제곱의 합",
    ability: "reasoning",
    plan: "합과 곱을 u, v로 놓아 u, v를 구하고, 경우마다 (x-y)²=u²-4v가 제곱수인지 보아 x²+y²=u²-2v를 구한다.",
    why: "조건을 합과 곱의 연립으로 해석하는 것, 두 경우를 나누는 것, 정수 조건으로 거르는 것이 모두 필요하다.",
    concepts: [1],
    pre: [BY_FACTOR, "m2-03-01-c1", SQUARE_CHANGE],
    prompt:
      "두 정수 $x$, $y$에 대하여 $x+y+xy=@$, $x^2y+xy^2=@$일 때, $x^2+y^2$의 값을 모두 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "두 정수 x>y는 -15~15이고 x+y, xy, (x+y)+xy가 0이 아니며 x+y≠xy",
      when: "두 경우의 합과 곱이 서로 다르다.",
      branch: "맞는 경우의 곱이 양수 / 음수",
      load: "x²y+xy²의 절댓값 900 이하",
      each: () =>
        spread(
          grid(span(-15, 15), span(-15, 15))
            .filter(([x, y]) => x > y)
            .map(([x, y]) => [x + y, x * y] as const)
            // x+y+xy=-1이면 (x+1)(y+1)=0이어서 한 수가 바로 -1로 정해진다(HC10104 새 구조 검토 399 · 401 · 403).
            .filter(([u, v]) => u !== 0 && v !== 0 && u + v !== 0 && u + v !== -1 && u !== v && Math.abs(u * v) <= 900)
            .map(([u, v]) => [u + v, u * v] as [number, number]),
          "integer-pair-from-sum-plus-product",
        ),
      twin: (A, B) => `${A}|${B}`,
      // 합 u와 곱 v는 u+v=A, uv=B의 두 경우이다. 실수인 경우의 두 수로 견준다.
      same: (A, B) =>
        range(-300, 300)
          .filter((u) => u * u - A * u + B === 0 && u * u >= 4 * (A - u))
          .map((u) => pairOf(u, A - u)),
      count: 4,
    },
    make(A, B) {
      // u는 u²-Au+B=0의 정수 해, v=A-u
      // 두 근은 x+y와 xy이다(xy는 225까지).
      const roots = range(-300, 300).filter((u) => u * u - A * u + B === 0);
      const [r1, r2] = roots;
      const valid = (u: number, v: number) => {
        const g = u * u - 4 * v;
        return g >= 0 && squareRoot(g) !== undefined;
      };
      const cases = [
        [r1, r2],
        [r2, r1],
      ] as const;
      const good = cases.filter(([u, v]) => valid(u, v));
      const values = [...new Set(good.map(([u, v]) => u * u - 2 * v))];
      const both = good.length === 2;
      const tell = ([u, v]: readonly [number, number]) => {
        const g = u * u - 4 * v;
        return valid(u, v)
          ? `$(u, v)=(${u}, ${v})$이면 $u^2-4v=${g}=${squareRoot(g)}^2$이고, $x+y=${u}$와 $x-y=${g ? `\\pm ${squareRoot(g)}` : "0"}$에서 두 수는 $${(u + squareRoot(g)!) / 2}$, $${(u - squareRoot(g)!) / 2}$로 정수이므로 맞으며 $x^2+y^2=u^2-2v=${u * u - 2 * v}$이다`
          : `$(u, v)=(${u}, ${v})$이면 $u^2-4v=${g}$${g < 0 ? "로 음수이므로" : "는 제곱수가 아니므로"} 정수 $x$, $y$가 없다`;
      };
      const eqU = U.pow(2).plus(U.times(-A)).plus(B).tex;
      return {
        // x+y+xy=-1을 뺀 뒤로는 두 경우가 모두 맞는 조건이 드물어, 맞는 경우의 곱의 부호로 나눈다.
        branch: good[0][1] > 0 ? "맞는 경우의 곱이 양수" : "맞는 경우의 곱이 음수",
        slots: [A, B],
        answer: values.map((v) => `$${v}$`).join(", "),
        steps: [
          `$x^2+y^2=(x+y)^2-2xy$이므로 $x+y$와 $xy$를 구하면 된다.`,
          [
            `$x+y=u$, $xy=v$로 놓으면 $u+v=${A}$이고 $x^2y+xy^2=xy(x+y)$이므로 $uv=${B}$이다.`,
            `$x^2y+xy^2=xy(x+y)$로 나타냈으나 $u$, $v$에 대한 식으로 정리하지 않았다.`,
            `$x+y$와 $xy$를 문자로 놓지 않고 바로 합과 곱의 연립으로 풀어도 된다.`,
            `$x^2y+xy^2$을 $(x+y)^2$으로 보았다.`,
          ],
          [
            `$v=${A}-u$를 $uv=${B}$에 넣으면 $${eqU}=0$, 곧 $(u${sgn(-r1)})(u${sgn(-r2)})=0$이므로 $(u, v)=(${r1}, ${r2})$ 또는 $(${r2}, ${r1})$이다.`,
            `$u$에 대한 이차방정식 $${eqU}=0$을 세웠으나 풀지 않았다.`,
            `곱이 $${B}$이고 합이 $${A}$인 두 정수를 찾아 $u$, $v$로 정해도 된다.`,
            `이항할 때 부호를 바꾸지 않아 $v=${A}+u$로 놓았다.`,
          ],
          [
            `$x$, $y$가 정수이면 $(x-y)^2=(x+y)^2-4xy=u^2-4v$는 제곱수이다. ${tell(cases[0])}. ${tell(cases[1])}.`,
            `한 경우만 정수 조건을 확인하였다.`,
            `각 경우에 $x$, $y$를 직접 구하여 정수인지 확인해도 된다.`,
            both
              ? `한 경우에서 $x$, $y$가 정수가 아니라고 잘못 판단하여 값을 하나만 답하였다.`
              : `정수 조건을 확인하지 않고 두 경우의 $u^2-2v$를 모두 답하였다.`,
          ],
          `따라서 $x^2+y^2$의 값은 ${values.map((v) => `$${v}$`).join(", ")}이다.`,
        ],
      };
    },
    check([A, B]) {
      const [Av, Bv] = [int(A), int(B)];
      // 정수 쌍을 모두 넣어 본다.
      const found = new Set<number>();
      for (const x of range(-60, 60))
        for (const y of range(-60, x))
          if (x + y + x * y === Av && x * y * (x + y) === Bv) found.add(x * x + y * y);
      need(found.size > 0);
      return res(
        [...found].map((v) => `$${v}$`).join(", "),
        eq("uv", Bv),
        poly([1, -Av, Bv], "u"),
        Math.min(...found),
      );
    },
  }),

  /* 새로운 것: x+c/x=y+c/y를 (x-y)(1-c/(xy))=0으로 묶고, 서로 다르다는 조건으로 xy=c를 얻는다. */
  spec<[number, number, number]>({
    key: "equal-values-give-product",
    format: "서술형",
    difficulty: "심화상",
    title: "x+c/x=y+c/y에서 두 경우로 나누어 구하는 세제곱의 합",
    ability: "reasoning",
    plan: "식을 옮겨 (x-y)(1-c/(xy))=0으로 묶고, x=y인 경우와 xy=c인 경우로 나눈 뒤 실수 조건으로 가려낸다.",
    why: "묶은 식에서 두 경우를 모두 세우는 판단과, xy=c인 경우에 실수 x, y가 있는지 따지는 판단이 필요하다.",
    concepts: [1, 3],
    pre: ["m2-02-01-c3", VALUE],
    prompt:
      "두 실수 $x$, $y$에 대하여 $x+\\dfrac{@}{x}=y+\\dfrac{@}{y}$이고 $x+y=@$일 때, $x^3+y^3$의 값을 모두 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "c는 1~12, x+y는 ±2~10의 짝수",
      when: "(x+y)²=4c이면 두 경우가 같아 뺀다. (x+y)²>4c이면 두 값, (x+y)²<4c이면 x=y인 경우 하나이다.",
      branch: "두 경우 모두 / 한 경우만",
      load: "답의 절댓값 800 이하",
      each: () =>
        spread(
          grid(span(1, 12), [2, 4, 6, 8, 10, -2, -4, -6, -8, -10]).map(([c, s]) => [c, c, s] as [number, number, number]),
          "equal-values-give-product",
        ),
      test: (c, _c, s) =>
        (s * s === 4 * c && "두 경우가 같음") ||
        (rationalPair(s, c) && "두 수가 유리수(차가 필요한 유형에 남긴다)") ||
        (Math.abs(s ** 3 - 3 * c * s) > 800 && "값이 큼"),
      // x, y를 -x, -y로 바꾸면 합과 답의 부호만 바뀐다. 두 수를 같은 배로 늘인 조건도 같은 문제이다.
      twin: (c, _c, s) => ratio(c, s * s),
      // x=y인 경우는 늘 «같은 두 수»여서 견주지 않고, xy=c인 경우가 실수일 때 그 두 수로 견준다.
      same: (c, _c, s) => (s * s > 4 * c ? [pairOf(s, c)] : []),
      count: 6,
    },
    make(c, _c, s) {
      const h = s / 2;
      const v1 = 2 * h ** 3;
      const v2 = s ** 3 - 3 * c * s;
      const both = s * s > 4 * c;
      const answer = both ? `$${v1}$ 또는 $${v2}$` : `$${v1}$`;
      return {
        branch: both ? "두 경우 모두" : "한 경우만",
        slots: [c, c, s],
        answer,
        steps: [
          `$x$, $y$는 분모에 있으므로 $0$이 아니다. 주어진 등식을 정리하여 $x$와 $y$의 관계를 구한다.`,
          [
            `등식을 옮기면 $x-y=\\dfrac{${c}}{y}-\\dfrac{${c}}{x}=\\dfrac{${c}(x-y)}{xy}$이므로 $(x-y)\\left(1-\\dfrac{${c}}{xy}\\right)=0$이고, $x=y$ 또는 $xy=${c}$이다.`,
            `$x-y=\\dfrac{${c}(x-y)}{xy}$를 얻었으나 두 경우로 나누지 않았다.`,
            `양변에 $xy$를 곱하여 $(x-y)(xy-${c})=0$으로 정리하고 두 경우로 나누어도 된다.`,
            `양변을 $x-y$로 나누어 $xy=${c}$인 경우만 얻었다.`,
          ],
          [
            `$x=y$이면 $x+y=${s}$에서 $x=y=${h}$이고, $x^3+y^3=2\\times ${wrap(h)}^3=${v1}$이다.`,
            `$x=y=${h}$를 구했으나 $x^3+y^3$의 값을 구하지 않았다.`,
            `$xy=${h * h}$를 $x^3+y^3=(x+y)^3-3xy(x+y)$에 넣어 구해도 된다.`,
            `$x=y$이면 등식이 늘 성립하므로 값을 정할 수 없다고 보고 이 경우를 버렸다.`,
            [0],
          ],
          both
            ? [
                `$xy=${c}$이면 $(x-y)^2=(x+y)^2-4xy=${s * s}-${4 * c}=${s * s - 4 * c}>0$이므로 실수 $x$, $y$가 있고, $x^3+y^3=(x+y)^3-3xy(x+y)=${wrap(s)}^3-3\\times ${c}\\times ${wrap(s)}=${v2}$이다.`,
                `$xy=${c}$일 때 $x^3+y^3=${v2}$를 구했으나 실수 $x$, $y$가 있는지 확인하지 않았다.`,
                `실수임을 확인한 뒤 $x^3+y^3=(x+y)\\{(x+y)^2-3xy\\}=${s}\\times ${s * s - 3 * c}$로 구해도 된다.`,
                `$3xy(x+y)$를 빼지 않고 더하여 $${s ** 3 + 3 * c * s}$를 구하였다.`,
                [0],
              ]
            : [
                `$xy=${c}$이면 $(x-y)^2=(x+y)^2-4xy=${s * s}-${4 * c}=${s * s - 4 * c}<0$이므로 이런 실수 $x$, $y$는 없다.`,
                `$xy=${c}$일 때 $(x-y)^2=${s * s - 4 * c}$을 구했으나 실수가 없다고 밝히지 않았다.`,
                `$x^2+y^2=(x+y)^2-2xy=${s * s - 2 * c}$이 $2xy=${2 * c}$보다 작아 $(x-y)^2=x^2+y^2-2xy<0$임을 보여도 된다.`,
                `$xy=${c}$일 때의 값 $${v2}$도 답에 넣었다.`,
                [0],
              ],
          `따라서 $x^3+y^3$의 값은 ${both ? `$${v1}$ 또는 $${v2}$` : `$${v1}$`}이다.`,
        ],
      };
    },
    check([c1, c2, s]) {
      const [C, S] = [int(c1), int(s)];
      need(int(c2) === C && C !== 0 && S % 2 === 0 && S * S !== 4 * C);
      // x=y인 경우: 두 수가 S/2. xy=C인 경우: 합이 S, 곱이 C인 두 수가 실수일 때만.
      const v1 = pow2(S, (S / 2) ** 2, 3);
      const v2 = pow2(S, C, 3);
      const both = S * S > 4 * C;
      return res(both ? `$${v1}$ 또는 $${v2}$` : `$${v1}$`, eq("xy", C), v1, S * S - 4 * C);
    },
  }),
];

export const x04Extra: readonly HighSpec[] = drafted.filter((s) => !DROPPED.has(s.key));
