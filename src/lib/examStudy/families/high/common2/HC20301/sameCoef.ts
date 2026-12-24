/**
 * 기본 · 서술형 — 정의역이 세 원소인 두 함수 f(x)=x³+px+q, g(x)=ax²+bx+c가 서로 같을 때 a+b+c.
 * 결정적인 판단: 서로 같은 함수는 정의역의 «모든» 원소에서 값이 같으므로 원소마다 등식을 세운다 — 미지수 셋에
 * 원소 셋이어서 어느 원소도 남지 않는다. manual 의 두 원소 · 미지수 둘(일차식과 이차식)과 짝이 다르다.
 * 대안: h=f−g 는 세 원소에서 0인 최고차항의 계수가 1인 삼차식이므로 h(x)=(x−r₁)(x−r₂)(x−r₃) (인수정리).
 */
import { E, eq, plus, put, rat, res, solve } from "../../check";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { listText, polyText, readList, wrap } from "./kit";

const FUNC = "m2-04-01-c2";
const VALUE = "m2-04-01-c3";

/** 정의역의 세 원소, f(x)=x³+px+q 의 p, q */
type A = [r: number[], p: number, q: number];
const sums = ([r1, r2, r3]: readonly number[]) => [
  r1 + r2 + r3,
  r1 * r2 + r2 * r3 + r3 * r1,
  r1 * r2 * r3,
];
/** a, b, c (f−g=(x−r₁)(x−r₂)(x−r₃)) */
const coefsOf = (r: readonly number[], p: number, q: number) => {
  const [s1, s2, s3] = sums(r);
  return [s1, p - s2, q + s3];
};
/** 세 점을 지나는 이차식의 계수(크라메르). 오류 풀이를 끝까지 따라갈 때 쓴다. */
function through(xs: readonly number[], ys: readonly number[]): number[] {
  const det = (m: number[][]) =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const M = xs.map((x) => [x * x, x, 1]);
  const D = det(M);
  return [0, 1, 2].map(
    (k) => det(M.map((row, i) => row.map((v, j) => (j === k ? ys[i] : v)))) / D,
  );
}
const fOf = (p: number, q: number) => polyText([1, 0, p, q]);
/** x에 수를 넣은 g의 글: x=−2 → «4a-2b+c», x=0 → «c» */
function line(x: number) {
  const term = (k: number, v: string) =>
    !k ? "" : `${k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${v}`;
  return `${term(x * x, "a")}${term(x, "b")}+c`.replace(/^\+/, "");
}

export const sameCoef = spec<A>({
  key: "same-function-three-coefficients",
  format: "서술형",
  difficulty: "기본",
  title: "세 원소에서 서로 같은 두 함수의 미정계수",
  ability: "calculation",
  plan: "정의역의 원소마다 f(x)=g(x)를 세워 a, b, c에 대한 연립방정식을 푼다.",
  why: "서로 같은 함수는 정의역의 모든 원소에서 함숫값이 같으므로 원소 셋에서 등식 셋을 세워야 a, b, c가 정해진다.",
  concepts: [4, 3],
  pre: [FUNC, VALUE],
  bundle: "같은 함수",
  prompt:
    "정의역이 $X=\\{@\\}$인 두 함수 $f(x)=@$, $g(x)=ax^2+bx+c$가 서로 같은 함수일 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "정의역은 −3~3 에서 서로 다른 세 정수(1 은 넣지 않음 — a+b+c=g(1)=f(1)이 바로 나온다), p · q 는 −3~3",
    when: "음수인 원소가 있고, 세 원소의 합 · a · b 가 0 이 아니다(오류 풀이가 다른 답으로 끝나게). a, b, c 의 절댓값 15 이하.",
    branch: "0 이 정의역에 있음 / 없음",
    load: "함숫값의 절댓값 30 이하",
    each: () =>
      spread(
        grid(span(-3, 3), span(-3, 3), span(-3, 3), span(-3, 3), span(-3, 3))
          .filter(([r1, r2, r3]) => r1 < r2 && r2 < r3)
          .map(([r1, r2, r3, p, q]) => [[r1, r2, r3], p, q] as A),
        "h2-0301-same-coef",
      ),
    test: (r, p, q) => {
      const [a, b, c] = coefsOf(r, p, q);
      return (
        (r.includes(1) && "1 이 정의역에 있음") ||
        (!r.some((x) => x < 0) && "음수인 원소가 없음") ||
        (!sums(r)[0] && "세 원소의 합이 0") ||
        (!a || !b ? "a 나 b 가 0" : false) ||
        ([a, b, c].some((v) => Math.abs(v) > 15) && "계수가 큼") ||
        (r.some((x) => Math.abs(x ** 3 + p * x + q) > 30) && "함숫값이 큼") ||
        (!(a + b + c) && "답이 0") ||
        (a + b + c === p + q && "항등식으로 견준 답과 같음") ||
        (!p && !q && "f가 x³뿐")
      );
    },
    twin: (r, p, q) => `${r}|${p}|${q}`,
    count: 10,
    // 묶음 «같은 함수»에 더하는 판단: 등식은 정의역의 원소에서만 세운다. 빼면 두 식을 항등식으로 보아 계수를
    // 견주고(a=0, b=p, c=q) a+b+c=p+q 를 얻는다.
    drop: (_r, p, q) => `$${p + q}$`,
    audit: (r, p, q) => {
      const [a, b, c] = coefsOf(r, p, q);
      const right = a + b + c;
      // 오류 1: 음수인 원소의 세제곱을 양수로 — 그 등식으로 끝까지 풀면 답이 다르다.
      const neg = r.find((x) => x < 0)!;
      const ys = r.map((x) => (x === neg ? -(x ** 3) : x ** 3) + p * x + q);
      const w1 = through(r, ys).reduce((s, v) => s + v, 0);
      if (Math.abs(w1 - right) < 1e-9) return "세제곱의 부호 오류가 같은 답";
      // 오류 2: x²의 계수를 견줄 때 a=−(r₁+r₂+r₃).
      if (-a + b + c === right) return "a의 부호 오류가 같은 답";
      // 오류 3: 더할 때 b의 부호.
      if (a - b + c === right) return "b의 부호 오류가 같은 답";
      // 대안: h(1)=(1−r₁)(1−r₂)(1−r₃) 로 a+b+c=f(1)−h(1).
      const h1 = r.reduce((s, x) => s * (1 - x), 1);
      if (1 + p + q - h1 !== right) return "대안의 답이 다름";
      return false;
    },
  },
  make(r, p, q) {
    const [a, b, c] = coefsOf(r, p, q);
    const fx = fOf(p, q);
    const fs = r.map((x) => x ** 3 + p * x + q);
    const neg = r.find((x) => x < 0)!;
    const eqs = r.map((x, i) => `$${line(x)}=${fs[i]}$`);
    const h = r
      .map((x) => `(x${x > 0 ? "-" : "+"}${Math.abs(x)})`.replace("(x+0)", "x"))
      .join("");
    const h1 = r.reduce((s, x) => s * (1 - x), 1);
    const zero = r.includes(0);
    return {
      branch: zero ? "0 이 정의역에 있음" : "0 이 정의역에 없음",
      slots: [listText(r), fx],
      answer: `$${a + b + c}$`,
      steps: [
        `두 함수가 서로 같으므로 정의역의 모든 원소에서 $f(x)=g(x)$이다.`,
        [
          `${r.map((x, i) => `$f(${x})=${fs[i]}$`).join(", ")}이므로 $x=${r.join(", ")}$을 넣으면 ${eqs.join(", ")}이다.`,
          `세 원소 가운데 일부에서만 등식을 세웠다.`,
          `$h(x)=f(x)-g(x)$라 하면 $h$는 $x^3$의 계수가 $1$인 삼차식이고 $h(${r[0]})=h(${r[1]})=h(${r[2]})=0$이므로 $h(x)=${h}$이다.`,
          `$${wrap(neg)}^3$을 $${-(neg ** 3)}$로 계산했다.`,
        ],
        [
          `${zero ? `$x=0$의 식에서 $c=${c}$이고, ` : ""}세 식을 연립하여 풀면 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
          `$a$, $b$, $c$ 가운데 일부만 구했다.`,
          `$h(x)$를 전개하여 $f(x)-g(x)$와 계수를 견주면 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
          `$x^2$의 계수를 견줄 때 부호를 바꾸어 $a=${-a}$로 구했다.`,
        ],
        `이때 $g(x)=${polyText([a, b, c])}$이고 ${r.map((x, i) => `$g(${x})=${fs[i]}$`).join(", ")}이므로 정의역의 세 원소에서 모두 $f(x)=g(x)$이다.`,
        [
          `따라서 $a+b+c=${wrap(a)}+${wrap(b)}+${wrap(c)}=${a + b + c}$이다.`,
          `$a$, $b$, $c$를 구했으나 $a+b+c$를 계산하지 않았다.`,
          `$a+b+c=g(1)$이고 $g(1)=f(1)-h(1)=${1 + p + q}-${wrap(h1)}=${a + b + c}$로 구해도 된다.`,
          `더할 때 $b$의 부호를 바꾸어 $${a - b + c}$를 얻었다.`,
        ],
      ],
    };
  },
  check([xsText, fx]) {
    // 인쇄된 정의역의 원소마다 f(x)=ax²+bx+c 를 세워 a, b, c 를 푼다.
    const xs = readList(String(xsText));
    const f = E(String(fx));
    const g = E("ax^2+bx+c");
    const system = xs.map((x) => plus(put(g, "x", x), put(f, "x", x), -1));
    const [a, b, c] = solve(system, ["a", "b", "c"]);
    const sum = plus(plus(rat(a), rat(b)), rat(c));
    return res(
      sum,
      xs.map((x) => eq(`f(${x})`, put(f, "x", x))),
      [eq("a", a), eq("b", b), eq("c", c)],
      [eq("a+b+c", sum)],
    );
  },
});
