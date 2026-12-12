import type { ReasoningCase } from "../types";
import {
  coefficient,
  formulas,
  fraction,
  linear,
  mark,
  read,
  reals,
  root,
} from "./shared";

// The first two coefficients are a/b and -c/d. The last two signs are
// varied independently of the two grids on which a term is an integer.
const givens = [
  [2, 1, 3, 1, 2, 5, -1],
  [1, 1, 4, 1, -2, 7, 1],
  [5, 1, 1, 1, 3, 14, -1],
  [1, 3, 1, 4, 1, 149, 1],
  [1, 1, 2, 5, 1, 29, -1],
  [3, 2, 1, 1, -1, 11, -1],
  [1, 2, 2, 1, 1, 11, -1],
  [2, 1, 1, 3, 2, 41, 1],
  [2, 3, 1, 3, -1, 22, 1],
  [2, 5, 3, 5, -1, 51, -1],
  [1, 4, 3, 4, 1, 46, 1],
  [5, 3, 1, 3, 2, 43, 1],
] as const;

function scaled(p: number, q: number, variable: string) {
  const top = `${coefficient(p)}${variable}`;
  return q === 1 ? top : `\\frac{${top}}{${q}}`;
}

function make([
  a,
  b,
  c,
  d,
  k,
  n,
  sign,
]: (typeof givens)[number]): ReasoningCase {
  const h = Math.abs(k),
    radicalSign = -Math.sign(k) * sign;
  const negativeCount = radicalSign > 0 ? 1 : 2;
  const first = scaled(a, b, "x"),
    second = `-${scaled(c, d, "x")}`;
  const third = linear([
    [k, "x"],
    [radicalSign, root(n)],
  ]);
  const ht = `${coefficient(h)}t`;
  const positive = sign > 0;
  const goal = radicalSign > 0 ? "양수" : "음수";
  const side = radicalSign > 0 ? `-${ht}+${root(n)}>0` : `${ht}-${root(n)}<0`;

  function grid(label: string, p: number, q: number) {
    const factor = h * q;
    const limit = p * p * n;
    const last = Math.floor(Math.sqrt(limit) / factor);
    const ts = Array.from(
      { length: last },
      (_, i) => [q * (i + 1), p] as const,
    );
    const values = ts.map(([u, v]) => fraction(u, v));
    const test = `${factor === 1 ? "m" : `(${factor}m)`}^2<${limit}`;
    const source =
      p === 1 && q === 1
        ? "$t=m$"
        : `$${scaled(p, q, "t")}=m$이므로 $t=${scaled(q, p, "m")}$`;
    const clear = p === 1 ? "" : `양변에 $${p}$를 곱한 뒤 `;
    const step = `${label} 수의 절댓값이 자연수 $m$이면 ${source}이다. 이를 부등식에 넣고 ${clear}양변이 양수인 점을 이용해 제곱하면 $${test}$이다. $${factor * last}^2=${(factor * last) ** 2}<${limit}$이고 $${factor * (last + 1)}^2=${(factor * (last + 1)) ** 2}>${limit}$이므로 ${last === 1 ? "$m=1$만 가능하다" : `$1\\le m\\le ${last}$이다`}. 따라서 $t$의 후보는 ${formulas(values)}이다.`;
    return { ts, values, step, test };
  }
  const u = grid("첫째", a, b),
    v = grid("둘째", c, d);
  const overlap = u.values.filter((t) => v.values.includes(t));
  const remaining = [...u.ts, ...v.ts]
    .filter(([r, s]) => !overlap.includes(fraction(r, s)))
    .sort(([r, s], [t, w]) => sign * (r * w - t * s));
  const answer = formulas(remaining.map(([r, s]) => fraction(sign * r, s)));
  const checked = remaining.map(
    ([num, den]) =>
      `(${fraction(sign * a * num, b * den)},${fraction(-sign * c * num, d * den)})`,
  );
  const [r, s] = remaining[0];
  const excluded = Number(overlap[0]);
  if (overlap.length !== 1 || !Number.isInteger(excluded))
    throw Error("공통 후보 하나를 확인해야 합니다.");
  const duplicates = `$${fraction(sign * a * excluded, b)}$, $${fraction(-sign * c * excluded, d)}$`;
  return {
    parameters: { a, b, c, d, k, n, positive, negativeCount, radicalSign },
    branch:
      u.values.length === overlap.length
        ? "둘째 수만 정수"
        : v.values.length === overlap.length
          ? "첫째 수만 정수"
          : "두 목록에서 모두 남음",
    content: `${positive ? "양" : "음"}의 실수 $x$에 대하여 세 수 $${first}$, $${second}$, $${third}$ 중 정수, 정수가 아닌 유리수, 무리수가 하나씩 있다. 세 수 중 음의 실수는 정확히 $${negativeCount}$개이다. 가능한 $x$의 값을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `세 수 중 무리수가 하나뿐이라는 조건으로 $x$의 종류를 정할 수 있다. $x$가 무리수이면 처음 두 수가 모두 무리수이다. 어느 하나라도 유리수이면 그 수를 $0$이 아닌 유리수인 계수로 나누어 $x$를 유리수로 나타낼 수 있기 때문이다.`,
      `따라서 $x$는 유리수이다. $${Math.floor(Math.sqrt(n))}^2<${n}<${Math.ceil(Math.sqrt(n))}^2$이므로 $${root(n)}$의 값은 무리수이다. 셋째 수가 유리수이면 여기에서 $${coefficient(k)}x$를 빼서 얻는 $${radicalSign < 0 ? "-" : ""}${root(n)}$의 값도 유리수가 되므로 모순이다. 결국 처음 두 수 중 꼭 하나만 정수여야 한다.`,
      `$t=|x|$라 하면 $t>0$이고 $x=${positive ? "" : "-"}t$이다. 처음 두 수 중 ${positive ? "둘째" : "첫째"} 수만 음수이므로 음수가 $${negativeCount}$개가 되려면 셋째 수는 ${goal}여야 한다. 셋째 수는 무리수라서 $0$일 수 없다. 따라서 $${side}$에서 $${ht}<${root(n)}$이다.`,
      u.step,
      v.step,
      `두 목록에 공통으로 들어 있는 값은 $t=${excluded}$이다. 이때 처음 두 수는 차례로 ${duplicates}이므로 둘 다 정수가 되어 제외한다. 한 목록에만 있는 수는 모두 유리수이고, 처음 두 수 중 하나만 정수로 만든다.`,
      `남은 $t$를 $x=${positive ? "" : "-"}t$로 바꾸어 $x$가 작은 순서로 대입하면 처음 두 수의 순서쌍은 차례로 ${formulas(checked)}이다. 각 쌍에서 정수는 하나뿐이다. 모두 $${ht}<${root(n)}$을 만족하므로 셋째 수는 ${goal}인 무리수이고 음수의 개수도 $${negativeCount}$개로 맞는다.`,
      `따라서 가능한 $x$의 값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$x$가 유리수임을 보이고 셋째 수를 무리수로 판정한다.`,
        `$${root(n)}$의 값이 무리수임을 확인한다.`,
        `처음 두 수의 비가 유리수임을 이용해 두 수의 종류를 함께 정한다.`,
        `$x$가 무리수여도 $${first}$만 정수일 수 있다고 한다.`,
      ),
      mark(
        `셋째 수가 ${goal}임을 써서 $${ht}<${root(n)}$임을 보인다.`,
        `$${positive ? second : first}$의 값이 음수임을 밝힌다.`,
        `$x$의 부호를 유지한 채 $${third}$의 부호 조건을 직접 푼다.`,
        `음수 $${negativeCount}$개를 셀 때 $${positive ? second : first}$를 누락한다.`,
      ),
      mark(
        `$${u.test}$와 $${v.test}$에서 후보를 구하고 $t=${excluded}$를 제외한다.`,
        `$t=${fraction(r, s)}$가 한 목록에만 들어감을 확인한다.`,
        `계수의 분자끼리 곱한 수 $${a * c}$의 역수 간격으로 후보를 검사한다.`,
        `$t=${excluded}$에서 정수 두 개를 얻고도 답에 넣는다.`,
      ),
    ],
  };
}

export const integerSlots = reals({
  id: "reasoning-m3-integer-slots",
  title: "부호와 실수의 분류로 정수가 되는 자리 찾기",
  difficulty: "심화중",
  insight:
    "처음 두 수가 함께 유리수가 된다는 점으로 무리수의 자리를 정한 뒤 부호에 맞는 후보 중 정수가 겹치는 경우를 빼야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [side, left, right, mult, op, rad, count] = read(
      content,
      figure,
      /^(양|음)의 실수 \$x\$에 대하여 세 수 \$([2-9]?x|\\frac\{[2-9]?x\}\{[2-9]\})\$, \$-([2-9]?x|\\frac\{[2-9]?x\}\{[2-9]\})\$, \$(-?[2-9]?)x([+-])\\sqrt\{([1-9]\d{0,2})\}\$ 중 정수, 정수가 아닌 유리수, 무리수가 하나씩 있다\. 세 수 중 음의 실수는 정확히 \$([12])\$개이다\. 가능한 \$x\$의 값을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const parse = (expr: string) => {
      const parts = expr.match(/([2-9]?)x(?:\}\{([2-9])\})?/)!;
      return [Number(parts[1] || 1), Number(parts[2] || 1)];
    };
    const [a, b] = parse(left),
      [c, d] = parse(right);
    const k = mult === "-" ? -1 : Number(mult || 1);
    const direction = side === "양" ? 1 : -1;
    const rootSign = op === "+" ? 1 : -1;
    if (
      Number.isInteger(Math.sqrt(+rad)) ||
      k * direction * rootSign >= 0 ||
      (count === "1") !== rootSign > 0
    )
      throw Error("세 종류와 부호를 만족하는 유한한 답이 필요합니다.");
    // If either rational term is integral, (ac)x is integral. Search that
    // one lattice in order, using divisibility tests on the two printed terms.
    const denominator = a * c;
    const hits: string[] = [];
    for (let j = 1; (k * j) ** 2 < +rad * denominator ** 2; j++) {
      const first = (j * a) % (denominator * b) === 0;
      const second = (j * c) % (denominator * d) === 0;
      if (first !== second) hits.push(fraction(direction * j, denominator));
    }
    if (!hits.length) throw Error("조건을 모두 만족하는 실수가 없습니다.");
    return formulas(direction > 0 ? hits : hits.reverse());
  },
});
