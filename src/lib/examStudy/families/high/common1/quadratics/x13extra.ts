/**
 * HC10213 확장 판의 새 구조. 공개한 유형과 판단이 다른 문항만 둔다.
 *
 * - extremes-on-circle-condition(응용 단답): x²+y²=r²에서 y²을 없애면 숨은 범위가 양쪽으로 막힌다(|x|≤r).
 *   공개한 square-condition-restricts는 y²=ax+b라 한쪽만 막힌다.
 * - extremes-where-two-real-roots(심화중 단답): 두 방정식의 판별식(a의 일차식)이 범위의 두 끝을 하나씩 정한다.
 *   축이 두 반직선 사이에 있으면 두 끝의 값을 견주고, 한 반직선 안이면 꼭짓점의 값이다.
 */
import {
  E,
  coef,
  eq,
  int,
  minus,
  n,
  need,
  plus,
  power,
  put,
  res,
  times,
  type Sum,
} from "../../check";
import { P, sgn, wrap } from "../../mp";
import { spec, type HighSpec } from "../../spec";
import { grid, span } from "../grid";
import { tail } from "../kit";
import { readings, size } from "./check";
import { cf } from "../linear";
import {
  at,
  compare,
  ends,
  lead,
  lineT,
  quadT,
  squared,
  top,
  type Tri,
} from "./kit";
import { eul, geo, pick, ranges, within } from "./xsame";
import { x13Written } from "./x13write";

const MINIMUM = "m3-04-03-c5";
const RANGE = "h1-02-12-c1";
const DISCRIMINANT = "h1-02-08-c1";
const X = E("x");
const values = (f: Tri, lo: number, hi: number) => {
  const [h, k] = top(f);
  return [at(f, lo), at(f, hi), ...(lo < h && h < hi ? [k] : [])];
};

/* ── 응용 ─────────────────────────────────────────────────────────────── */

const circleCondition = spec({
  key: "extremes-on-circle-condition",
  format: "단답형",
  difficulty: "응용",
  title: "제곱의 합이 일정한 두 실수에서 숨은 범위가 양쪽으로 막힌 식",
  ability: "reasoning",
  plan: "조건식에서 y²을 x의 식으로 나타내 주어진 식에 넣고, y²이 0 이상이라는 것에서 x의 범위를 구한 뒤 그 범위에서 최댓값과 최솟값을 구한다.",
  why: "y²≥0에서 x의 범위가 양쪽으로 정해진다는 판단과, 그 범위에서 축의 위치를 따지는 판단이 함께 필요하다.",
  concepts: [2],
  pre: [MINIMUM, RANGE],
  // 합을 물으면 축이 범위 밖일 때 양 끝의 값 ±Br의 합이 늘 0이 되어 풀지 않고 답이 나온다. 그래서 차를 묻는다.
  prompt: `두 실수 $x$, $y$가 $x^2+y^2=@$을 만족할 때, $@$의 최댓값을 $M$, 최솟값을 $m$이라 하자. $M-m$의 값을 구하시오.`,
  args: [],
  more: {
    domain: "x²+y²=r²(r은 1~5), 식 Ay²+Bx(A는 ±1~±3, B는 -12~12에서 0이 아님)",
    // HC10213 검토: 축이 범위 밖이면 두 끝에서 모두 y=0이어서 y²의 항을 지워도 M-m이 같다(조건이 답에 쓰이지 않는다).
    // 축이 범위 안인 것만 쓴다. 그러면 꼭짓점의 값에 y²의 계수가 닿는다.
    when: "y²을 없앤 식의 축 x=B/(2A)가 정수이고 범위 -r<x<r의 안에 있다.",
    branch: "위로 볼록(꼭짓점에서 최댓값) / 아래로 볼록(꼭짓점에서 최솟값)",
    load: "값의 절댓값 40 이하",
    each: () =>
      pick(
        grid([1, 2, 3, 4, 5, 6], [1, -1, 2, -2, 3, -3], span(-24, 24)),
        "extremes-on-circle-condition",
      ),
    test: (r, A, B) => {
      if (!B) return "x항이 없음";
      const g: Tri = [-A, B, A * r * r];
      const [h] = top(g);
      return (
        (!Number.isInteger(h) && "축이 정수가 아님") ||
        ((h <= -r || h >= r) && "축이 범위 밖이거나 끝") ||
        (!within(40, ...values(g, -r, r)) && "값이 큼")
      );
    },
    // 식 전체의 부호와 배수(A, B를 함께), x의 부호(B의 부호)를 지우면 축과 범위의 꼴만 남는다.
    // 식에 -1을 곱하면 볼록한 쪽이 바뀌어도 M-m은 같으므로 갈래(볼록한 쪽)는 열쇠에 넣지 않는다.
    twin: (r, A, B) => `ci:${geo(B / (2 * A), -r, r)}`,
    same: (r, A, B) => [`ci:${geo(B / (2 * A), -r, r)}`],
    count: 4,
  },
  make(r: number, A: number, B: number) {
    const R = r * r;
    const g: Tri = [-A, B, A * R];
    const e = ends(g, -r, r);
    const v = e.max - e.min;
    const expr = `${A === 1 ? "" : A === -1 ? "-" : A}y^2${sgn(B)}x`;
    return {
      branch:
        A > 0
          ? "위로 볼록(꼭짓점에서 최댓값)"
          : "아래로 볼록(꼭짓점에서 최솟값)",
      slots: [R, expr],
      answer: `$${v}$`,
      steps: [
        // HC10213 검토: x의 범위를 얻는 까닭(제곱의 크기 비교)을 적는다.
        `$x^2+y^2=${R}$에서 $y^2=${R}-x^2$이다. $y$는 실수이므로 $y^2\\ge 0$이고, $x^2\\le ${R}$이므로 $|x|\\le ${r}$, 곧 $-${r}\\le x\\le ${r}$이다.`,
        `주어진 식에 $y^2=${R}-x^2$을 넣어 정리한 식을 $g(x)$라 하면 $g(x)=${A === 1 ? "" : A === -1 ? "-" : A}(${R}-x^2)${sgn(B)}x=${squared(g)}$이다.`,
        ...compare(g, -r, r, "g"),
        `따라서 $M=${e.max}$, $m=${e.min}$이므로 $M-m=${v}$이다.`,
      ],
    };
  },
  check([R, f]) {
    const F = E(f);
    const A = size(coef(F, "y", 2));
    need(A !== 0, "y²의 항이 없습니다.");
    const r = Math.sqrt(int(R));
    need(Number.isInteger(r) && r > 0, "범위의 끝이 정수가 아닙니다.");
    // y²을 R-x²으로 바꾼다(y의 일차항은 없다).
    const g: Sum = plus(
      minus(F, times(n(A), power(E("y"), 2))),
      times(n(A), minus(n(r * r), power(X, 2))),
    );
    const vals = readings(g, -r, r, "g");
    const ys = vals.map((v) => size((v as { value: Sum }).value));
    return res(Math.max(...ys) - Math.min(...ys), [eq("g(x)", g)], vals);
  },
});

/* ── 심화중 ───────────────────────────────────────────────────────────── */

/*
 * HC10213 검토: 예전 판(x²-2ax+pa+q=0 하나가 실근을 가질 때 a²+ma의 최솟값)은 판별식이 a의 이차식이어서 이차부등식
 * (뒤 차시)을 풀어야 했고, 축이 한 범위 안이면 실근 조건을 지워도 답이 같았다. 두 방정식의 판별식이 모두 a의 일차식이
 * 되게 바꾸어(x²∓2ax+a²+ua+w=0이면 D/4=-ua-w) 두 조건이 범위의 두 끝을 하나씩 정하게 하고, 최댓값과 최솟값의 합을
 * 묻는다. 어느 조건을 지워도 범위가 한쪽으로 열려 최댓값이 없어지므로 두 조건이 모두 답에 쓰인다.
 */
/** 범위 lo≤a≤hi에서 f(a)=a²+ma의 최댓값과 최솟값 */
function realRoots(lo: number, hi: number, m: number) {
  const f: Tri = [1, m, 0];
  const e = ends(f, lo, hi);
  return { f, e, v: e.max + e.min };
}
const whereRealRoots = spec({
  // 예전 판(minimum-where-real-roots)을 HC10213 검토로 다시 지어 이름을 바꿨다(채택 전이라 적재된 행은 없다).
  key: "extremes-where-two-real-roots",
  format: "단답형",
  difficulty: "심화중",
  title:
    "두 이차방정식이 모두 실근을 가질 조건으로 정한 범위에서의 최댓값과 최솟값",
  ability: "reasoning",
  plan: "두 방정식의 판별식이 각각 0 이상이라는 조건에서 a의 범위의 두 끝을 하나씩 구하고, 그 범위에서 축의 위치로 최댓값과 최솟값을 정한다.",
  why: "판별식으로 범위의 두 끝을 만드는 판단과, 그 범위에서 축의 위치에 따라 값을 견주는 판단이 함께 필요하다.",
  concepts: [2],
  pre: [MINIMUM, DISCRIMINANT],
  prompt: `실수 $a$에 대하여 $x$에 대한 두 이차방정식 $x^2-2ax+a^2@=0$, $x^2+2ax+a^2@=0$이 모두 실근을 가질 때, $a^2@a$의 최댓값과 최솟값의 합을 구하시오.`,
  args: [],
  more: {
    domain:
      "첫 방정식의 상수항 a²+u₁a+w₁(u₁은 1~3) · 둘째 a²+u₂a+w₂(u₂는 -3~-1), 범위의 두 끝 lo<hi(lo는 -4~3, 길이 2~6), 식 a²+ma(m은 -10~10의 0이 아닌 짝수)",
    when: "축 a=-m/2가 범위의 끝이 아니고, 두 끝의 값이 달라 최댓값을 가지는 a가 하나이다.",
    branch: "축이 범위 안에 있음 / 축이 범위 밖에 있음",
    load: "값의 절댓값 40 이하",
    each: () =>
      pick(
        grid(
          [1, 2, 3],
          [-1, -2, -3],
          ranges(-4, 3, 6),
          span(-5, 5).map((v) => 2 * v),
        ).map(
          ([u1, u2, [lo, hi], m]) =>
            [u1, u2, lo, hi, m] as [number, number, number, number, number],
        ),
        "extremes-where-two-real-roots",
      ),
    test: (u1, u2, lo, hi, m) => {
      if (!m) return "a의 일차항이 없음";
      const { f, e } = realRoots(lo, hi, m);
      const h = -m / 2;
      const [w1, w2] = [-u1 * hi, -u2 * lo];
      return (
        ((h === lo || h === hi) && "축이 끝") ||
        (at(f, lo) === at(f, hi) && "두 끝의 값이 같음") ||
        (!within(40, at(f, lo), at(f, hi), e.k, w1, w2) && "값이 큼") ||
        // 상수항이 0이면 «a²+ua» 꼴이 되어 두 방정식이 a=0에서 같은 꼴로 보인다.
        ((!w1 || !w2) && "상수항이 0") ||
        // 답이 범위의 끝이나 축의 값과 같으면 a의 값을 더해도 맞는다.
        ([lo, hi, h, lo + hi].includes(e.max + e.min) && "답이 a의 값과 같음")
      );
    },
    // 평행이동(a→a+c)과 좌우 대칭을 지우면 축과 범위의 꼴만 남는다. u₁, u₂는 범위의 끝을 정하는 데만 쓰인다.
    twin: (_u1, _u2, lo, hi, m) => `dr:${geo(-m / 2, lo, hi)}`,
    same: (_u1, _u2, lo, hi, m) => [`dr:${geo(-m / 2, lo, hi)}`],
    count: 4,
  },
  make(u1: number, u2: number, lo: number, hi: number, m: number) {
    const { f, e, v } = realRoots(lo, hi, m);
    const [w1, w2] = [-u1 * hi, -u2 * lo];
    const c1 = P.coef([u1, w1], "a");
    const c2 = P.coef([u2, w2], "a");
    const h = -m / 2;
    return {
      branch: e.inside ? "축이 범위 안에 있음" : "축이 범위 밖에 있음",
      slots: [tail(c1), tail(c2), sgn(m)],
      answer: `$${v}$`,
      steps: [
        `첫째 방정식의 판별식을 $D_1$이라 하면 $\\dfrac{D_1}{4}=a^2-(a^2${tail(c1)})=${lineT(-u1, -w1, "a")}$이다. 실근을 가지려면 $\\dfrac{D_1}{4}\\ge 0$이어야 하므로 $a\\le ${hi}$이다.`,
        `둘째 방정식의 판별식을 $D_2$라 하면 $\\dfrac{D_2}{4}=a^2-(a^2${tail(c2)})=${lineT(-u2, -w2, "a")}$이다. 실근을 가지려면 $\\dfrac{D_2}{4}\\ge 0$이어야 하므로 $a\\ge ${lo}$이다.`,
        `따라서 두 방정식이 모두 실근을 가지는 $a$의 범위는 $${lo}\\le a\\le ${hi}$이다.`,
        `주어진 식을 $f(a)$라 하면 $f(a)=${squared(f, "a")}$이므로 그래프는 아래로 볼록하고 축은 $a=${h}$이다.`,
        ...compare(f, lo, hi, "f", "a"),
        `따라서 최댓값과 최솟값의 합은 $${e.max}+${wrap(e.min)}=${v}$이다.`,
      ],
    };
  },
  check([c1, c2, m]) {
    // 상수항이 a²+ua+w이면 D/4 = a²-(a²+ua+w) = -ua-w 이다.
    const D1 = minus(E("a^2"), E(`a^2${c1}`));
    const D2 = minus(E("a^2"), E(`a^2${c2}`));
    const bound = (D: Sum) => {
      const u = size(coef(D, "a", 1));
      need(u !== 0, "판별식이 a의 일차식이 아닙니다.");
      return { at: -size(put(D, "a", 0)) / u, up: u < 0 };
    };
    const [b1, b2] = [bound(D1), bound(D2)];
    // D≥0: 계수가 음수이면 a≤끝, 양수이면 a≥끝
    need(b1.up && !b2.up, "범위의 두 끝이 아닙니다.");
    const [lo, hi] = [b2.at, b1.at];
    need(
      Number.isInteger(lo) && Number.isInteger(hi) && lo < hi,
      "범위가 비었습니다.",
    );
    const f = E(`a^2${m}a`);
    const vals = readings(f, lo, hi, "f", "a");
    const ys = vals.map((x) => size((x as { value: Sum }).value));
    return res(
      Math.max(...ys) + Math.min(...ys),
      [eq("\\dfrac{D_1}{4}", D1), eq("\\dfrac{D_2}{4}", D2)],
      vals,
    );
  },
});

/* ── 심화하 ───────────────────────────────────────────────────────────── */

/*
 * HC10213 검토 9 — 판단이 새로운 유형: 변수가 정수인 경우. 공개한 linear-condition-two-variables는 x, y가 실수라
 * 꼭짓점의 값이 답이다. x, y가 정수이고 축이 정수가 아니면 꼭짓점에서는 값을 가질 수 없고, 축에 더 가까운 정수를
 * 골라야 한다(축이 두 정수의 한가운데이면 고를 수 없어 뺀다). 조건식이 px+my=s(p=2, m은 홀수)이면 x가 정수이려면
 * y의 홀짝이 정해져, y=2t+r로 놓고 t의 이차함수로 본다(고를 수 있는 정수가 2씩 떨어진다). 최솟값만 묻는다(최댓값은
 * 식 전체의 부호만 바꾼 같은 문항이다).
 */
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/**
 * px+my=s에서 y=pt+r(p=1이면 r=0, t=y), x=X0-mt(X0=(s-mr)/p)일 때 G(t)=Ax²+By²의 계수와 축, 축에 가까운 정수 t.
 */
function integerPair(p: number, m: number, s: number, A: number, B: number) {
  // HC10213 재검토 5: p는 2, 3. x가 정수이려면 s-my가 p의 배수이어야 하므로 y를 p로 나눈 나머지 r이 정해진다.
  const r = span(0, p - 1).find((t) => (((s - m * t) % p) + p) % p === 0) ?? 0;
  const X0 = (s - m * r) / p;
  const G: Tri = [
    A * m * m + B * p * p,
    2 * (-A * X0 * m + B * p * r),
    A * X0 * X0 + B * r * r,
  ];
  const num = -G[1];
  const den = 2 * G[0];
  const h = num / den;
  const n = Math.floor(h);
  const near = h - n < n + 1 - h ? n : n + 1;
  return {
    G,
    r,
    X0,
    num,
    den,
    h,
    n,
    near,
    v: at(G, near),
    x: X0 - m * near,
    y: p * near + r,
  };
}
/** 정수 조건을 지우고(실수 x, y) 구한 최솟값 */
const realMin = (p: number, m: number, s: number, A: number, B: number) => {
  // x=(s-my)/p를 넣은 g(y)=A(s-my)²/p²+By²의 꼭짓점의 값
  const a2 = (A * m * m) / (p * p) + B;
  const a1 = (-2 * A * s * m) / (p * p);
  const a0 = (A * s * s) / (p * p);
  return a0 - (a1 * a1) / (4 * a2);
};
const integerOnLine = spec({
  key: "integer-pair-on-line",
  format: "단답형",
  difficulty: "심화하",
  title: "일차식의 조건을 만족하는 두 정수의 이차식의 최솟값",
  ability: "reasoning",
  plan: "조건식에서 x가 정수가 되는 y를 새 정수로 나타내 한 문자의 이차함수로 바꾸고, 축이 정수가 아니므로 축에 더 가까운 정수에서 값을 구한다.",
  why: "정수 조건을 새 문자로 옮기는 판단과, 꼭짓점에서 값을 가질 수 없을 때 축까지의 거리로 정수를 고르는 판단이 함께 필요하다.",
  concepts: [2],
  pre: [MINIMUM],
  prompt: `두 정수 $x$, $y$가 $@x@y=@$를 만족할 때, $@$의 최솟값을 구하시오.`,
  args: [],
  more: {
    // HC10213 재검토 5: x, y의 계수의 절댓값이 모두 2 이상이어야 «x가 정수가 되는 y»를 따로 세워야 한다(계수가 1이면
    // 다른 문자가 저절로 정수이다).
    domain:
      "px+my=s(p는 2, 3 · m은 ±2~±5이고 p와 서로소, s는 2~9), 식 Ax²+By²(A, B는 1~3)",
    when: "축이 정수도 두 정수의 한가운데도 아니다. 실수일 때의 최솟값을 올리거나 내린 정수가 답과 다르고, y를 p로 나눈 나머지를 생각하지 않고 y만 정수로 고른 값도 답과 다르다.",
    branch: "y의 홀짝이 정해짐 / y를 3으로 나눈 나머지가 정해짐",
    load: "값의 절댓값 60 이하",
    each: () =>
      pick(
        grid(
          [2, 3],
          [2, -2, 3, -3, 4, -4, 5, -5],
          span(2, 9),
          [1, 2, 3],
          [1, 2, 3],
        ),
        "integer-pair-on-line",
      ),
    test: (p, m, s, A, B) => {
      if (gcd(p, m) !== 1) return "p와 m이 서로소가 아님";
      const { G, h, near, v, x, y } = integerPair(p, m, s, A, B);
      const real = realMin(p, m, s, A, B);
      // 홀짝을 생각하지 않고 y만 정수로 골랐을 때의 값(x가 정수가 아닐 수 있다)
      const loose = (() => {
        const g: Tri = [
          (A * m * m) / (p * p) + B,
          (-2 * A * s * m) / (p * p),
          (A * s * s) / (p * p),
        ];
        const [hy] = top(g);
        const k = Math.floor(hy);
        return Math.min(at(g, k), at(g, k + 1));
      })();
      return (
        (Number.isInteger(2 * h) && "축이 정수이거나 한가운데") ||
        (!within(60, v, G[2], at(G, near + 1), at(G, near - 1)) && "값이 큼") ||
        // 실수일 때의 최솟값을 올리거나 내리면 정답이 나오는 문항은 정수 조건이 답에 쓰이지 않는다.
        ((Math.ceil(real - 1e-9) === v || Math.floor(real + 1e-9) === v) &&
          "꼭짓점의 값을 올려도 답") ||
        (Math.abs(loose - v) < 1e-9 && "나머지를 보지 않아도 답") ||
        ([near, x, y].includes(v) && "답이 문자의 값과 같음") ||
        ((x === 0 || y === 0) && "최소가 되는 문자가 0")
      );
    },
    // 평행이동(s를 바꾸어 축을 정수만큼 옮긴 것)을 지우면 p, |m|, A:B와 축의 정수에서의 거리만 남는다.
    twin: (p, m, s, A, B) => ipKey(p, m, s, A, B),
    same: (p, m, s, A, B) => [ipKey(p, m, s, A, B)],
    count: 4,
  },
  make(p: number, m: number, s: number, A: number, B: number) {
    const { G, r, X0, num, den, n, near, v, x, y } = integerPair(p, m, s, A, B);
    const d = gcd(num, den);
    const [a, b] = [num / d, den / d];
    const u = "t";
    const axisT = `${a * b < 0 ? "-" : ""}\\dfrac{${Math.abs(a)}}{${Math.abs(b)}}`;
    const text = `${cf(A)}x^2${lead(B)}y^2`;
    const [g1, g2] = [at(G, n), at(G, n + 1)];
    const kind =
      p === 2
        ? `짝수이어야 하므로 $y$는 ${r ? "홀수" : "짝수"}이다`
        : `$3$의 배수이어야 한다. $y$를 $3$으로 나눈 나머지가 $0$, $1$, $2$일 때 $${lineT(-m, s, "y")}$를 $3$으로 나눈 나머지를 차례로 따지면, 이 값이 $3$의 배수가 되는 것은 $y$를 $3$으로 나눈 나머지가 $${r}$일 때뿐이다`;
    const first = `$${p}x${lead(m)}y=${s}$에서 $${p}x=${lineT(-m, s, "y")}$이다. $x$가 정수이려면 $${lineT(-m, s, "y")}$가 ${kind}. 정수 $t$에 대하여 $y=${lineT(p, r, "t")}$라 하면 $x=${lineT(-m, X0, "t")}$이다.`;
    return {
      branch: p === 2 ? "y의 홀짝이 정해짐" : "y를 3으로 나눈 나머지가 정해짐",
      slots: [String(p), lead(m), s, text],
      answer: `$${v}$`,
      steps: [
        first,
        `주어진 식에 넣어 정리한 식을 $G(${u})$라 하면 $G(${u})=${quadT(G, u)}$이고, 그래프는 아래로 볼록하며 축은 $${u}=${axisT}$이다.`,
        `축 $${u}=${axisT}$는 정수가 아니고 $${n}<${u}<${n + 1}$이다. $${u}$는 정수이므로 꼭짓점에서는 값을 가질 수 없고, 축에서 멀어질수록 $G(${u})$의 값이 커지므로 최솟값은 $${u}=${n}$, $${u}=${n + 1}$ 가운데 축에 더 가까운 쪽에서 가진다.`,
        `$G(${n})=${g1}$, $G(${n + 1})=${g2}$이므로 $${u}=${near}$에서 최솟값 $${v}$${eul(v)} 가진다.`,
        `이때 $x=${x}$, $y=${y}$이므로 구하는 최솟값은 $${v}$이다.`,
      ],
    };
  },
  check([p, m, s, f]) {
    // 발문의 «2x+3y», «x-y»에서 x, y의 계수를 읽는다.
    const pp = p === "" ? 1 : Number(p);
    const mm = m === "+" ? 1 : m === "-" ? -1 : Number(m);
    need(
      Number.isInteger(mm) && mm !== 0 && (pp === 2 || pp === 3),
      "계수를 읽을 수 없습니다.",
    );
    const S = int(s);
    const F = E(f);
    // x가 정수인 정수 y를 모두 훑는다.
    const vals = span(-60, 60)
      .filter((y) => (S - mm * y) % pp === 0)
      .map((y) => size(put(put(F, "x", (S - mm * y) / pp), "y", y)));
    const best = Math.min(...vals);
    need(
      vals.filter((v) => v === best).length === 1,
      "최솟값을 가지는 정수가 하나가 아닙니다.",
    );
    return res(best);
  },
});

function ipKey(p: number, m: number, s: number, A: number, B: number) {
  const { h } = integerPair(p, m, s, A, B);
  const f = h - Math.floor(h);
  const d = gcd(A, B);
  return `ip:${p}|${Math.abs(m)}|${A / d}:${B / d}|${Math.min(f, 1 - f).toFixed(4)}`;
}

// 서술형 새 구조는 `x13write.ts`에 둔다(2026-12-24 조정자 지시).
export const x13Extra: readonly HighSpec[] = [
  circleCondition,
  whereRealRoots,
  integerOnLine,
  ...x13Written,
];
