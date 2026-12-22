import {
  mark,
  read,
  requireCondition,
  written,
} from "../../foundations/shared";
import { proof, response } from "../../lessons/shared";
import {
  at,
  plus,
  q,
  readPoly,
  readRoot,
  remainder,
  solveLinear,
  times,
  toFrac,
} from "../exact";
import {
  add,
  frac,
  integers,
  josa,
  lead,
  minus,
  mul,
  num,
  poly,
  type Frac,
} from "../tex";

function make(a: number, m: number, n: number, b: number, k: Frac) {
  const square = `${minus(a)}^2`;
  const given = poly(integers(m, n));
  const gap = (b - a) ** 2;
  const atB = m * b + n;
  const s = add(mul(k, frac(gap)), frac(atB));
  requireCondition(s.d === 1 && a !== 0 && a !== b && b !== 0);
  const kb = mul(k, frac(b));
  const flat = k.n === 0;
  const body = flat ? given : `${lead(k)}${square}+${given}`;
  const lifted = poly(integers(m, n, 0));
  const answer = `$${poly([
    add(kb, frac(m)),
    add(mul(kb, frac(-2 * a)), frac(n)),
    mul(kb, frac(a * a)),
  ])}$`;
  return {
    parameters: { square: a, slope: m, constant: n, point: b, value: s.n },
    branch: flat ? "몫의 나머지가 0" : "몫의 나머지가 0이 아님",
    content: `다항식 $f(x)$를 $${square}$으로 나눈 나머지가 $${given}$이고, $f(x)$를 $${minus(b).slice(1, -1)}$로 나눈 나머지가 $${s.n}$이다. 다항식 $xf(x)$를 ${josa(square + minus(b), "으로로")} 나눈 나머지를 구하고, 그 나머지가 $f(x)$에 관계없이 하나로 정해지는 이유를 설명하시오.`,
    ...response(
      answer,
      `$f(x)$를 $${square}$으로 나눈 몫을 $Q(x)$라 하면 $f(x)=${square}Q(x)+${given}$이다.`,
      mark(
        `$Q(x)$를 $${minus(b).slice(1, -1)}$로 나눈 나머지는 상수이므로 $k$라 하고 $f(x)=${square}Q(x)+${given}$에 $x=${b}$를 대입하면 $${gap === 1 ? "" : gap}k${atB < 0 ? atB : `+${atB}`}=${s.n}$이다. 따라서 $k=${num(k)}$이다.`,
        `나눗셈의 식을 쓰고 $f(${b})=${s.n}$을 이용하였다.`,
        `$f(x)$를 삼차식으로 나눈 나머지를 $k${square}+${given}$으로 두고 $x=${b}$를 대입해도 된다.`,
        `$f(x)$를 삼차식으로 나눈 나머지도 일차식이라고 단정하였다.`,
      ),
      mark(
        `$Q(x)=${minus(b)}Q_1(x)${flat ? "" : k.n < 0 ? num(k) : `+${num(k)}`}$를 앞의 식에 대입하면 $f(x)=${square}${minus(b)}Q_1(x)+${body}$이다. $f(x)$를 ${josa(square + minus(b), "으로로")} 나눈 나머지는 $${body}$이다.`,
        `$Q(x)$의 나눗셈의 식을 $f(x)$의 식에 대입하였다.`,
        `나머지의 차수가 $2$ 이하임을 밝히고 두 나머지 조건으로 계수를 정해도 된다.`,
        `$Q(x)$의 나머지에 $${square}$을 곱하지 않았다.`,
      ),
      mark(
        flat
          ? `양변에 $x$를 곱하면 나누어떨어지는 항을 뺀 나머지 부분은 $x(${given})=${lifted}$이다. 차수가 $2$이므로 삼차식으로 더 나눌 수 없고, 구하는 나머지는 ${answer}이다.`
          : `양변에 $x$를 곱한 식에서 $x=${minus(b)}${b < 0 ? b : `+${b}`}$로 나타내면 $${lead(k)}x${square}$ 가운데 ${josa(lead(k) + square + minus(b), "은는")} 나누어떨어진다. 남는 식은 $${lead(kb)}${square}+${lifted}$이고 정리하면 ${answer}이다. 차수가 $2$ 이하이므로 이 식이 구하는 나머지이다.`,
        `$f(x)$의 나머지에 $x$를 곱하고 삼차식으로 다시 나누려고 하였다.`,
        `$f(x)$의 나머지에 $x$를 곱한 식을 전개한 뒤 ${josa(square + minus(b), "으로로")} 직접 나누어도 된다.`,
        `$x$를 곱한 식의 차수를 확인하지 않고 그대로 나머지라고 하였다.`,
      ),
      mark(
        `$k$의 값은 주어진 두 나머지만으로 정해졌고 $Q_1(x)$는 나누어떨어지는 항에만 들어 있다. 따라서 $f(x)$를 다르게 잡아도 나머지는 하나로 정해진다.`,
        `$k$의 값이 $f(x)$의 다른 계수와 관계없음을 말하였다.`,
        `조건을 만족하는 두 다항식의 차가 ${josa(square + minus(b), "으로로")} 나누어떨어짐을 보여도 된다.`,
        `한 다항식 $f(x)$에서 계산한 결과만으로 모든 경우를 확인했다고 하였다.`,
      ),
    ),
  };
}

export const liftedRemainder = written({
  id: "reasoning-h1-polynomial-lifted-remainder",
  grade: "공통수학1",
  section: "나머지와 인수정리(2)",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m3-02-01-c4", "m2-01-08-c6"],
  title: "두 나머지로 삼차식의 나머지를 세우고 x를 곱한 식까지 옮기기",
  insight:
    "몫을 한 번 더 나누어 이차 이하의 나머지를 세운 뒤, $x$를 곱해 높아진 차수를 다시 낮추어야 한다. 두 번의 나눗셈이 하나의 항등식으로 이어지고 나머지가 하나로 정해지는 이유도 밝혀야 한다.",
  cases: [
    make(1, 3, -1, 3, frac(2)),
    make(-1, 2, 5, 2, frac(1)),
    make(3, -2, 7, 1, frac(3)),
    make(1, 2, 1, 3, frac(1, 2)),
    make(2, 1, 4, -1, frac(1)),
    make(1, 4, -3, 2, frac(0)),
    make(-2, 3, 1, 1, frac(0)),
    make(2, -1, 6, 4, frac(0)),
  ],
  inspect(content) {
    const [square, given, single, value, squareAgain, linear] = read(
      content,
      /^다항식 \$f\(x\)\$를 \$(\(x[+-]\d+\))\^2\$으로 나눈 나머지가 \$([^$]+)\$이고, \$f\(x\)\$를 \$(x[+-]\d+)\$(?:으로|로) 나눈 나머지가 \$(-?\d+)\$이다\. 다항식 \$xf\(x\)\$를 \$(\(x[+-]\d+\))\^2(\(x[+-]\d+\))\$(?:으로|로) 나눈 나머지를 구하고, 그 나머지가 \$f\(x\)\$에 관계없이 하나로 정해지는 이유를 설명하시오\.$/,
    );
    requireCondition(square === squareAgain && `(${single})` === linear);
    const a = readRoot(square);
    const b = readRoot(linear);
    const s = q(Number(value));
    const r = readPoly(given);
    requireCondition(a !== b && r.length === 2);
    const base = readPoly(`x${a > 0 ? "-" : "+"}${Math.abs(a)}`);
    const double = times(base, base);
    // 나머지의 세 계수를 미지수로 두고 나누는 식의 두 조건만으로 연립한다.
    const recover = (mod: typeof r, end: typeof s) => {
      const powers = [[q(1)], [q(0), q(1)], [q(0), q(0), q(1)]].map((p) =>
        remainder(p, double),
      );
      const solved = solveLinear(
        [
          powers.map((p) => p[0] ?? q(0)),
          powers.map((p) => p[1] ?? q(0)),
          [q(1), q(b), q(b * b)],
        ],
        [mod[0] ?? q(0), mod[1] ?? q(0), end],
      );
      requireCondition(solved.kind === "one");
      return solved.values;
    };
    const first = recover(r, s);
    const last = recover(
      remainder(times([q(0), q(1)], r), double),
      s.mul(q(b)),
    );
    // 한 다항식에서 직접 나눈 결과와도 견준다.
    const divisor = times(double, [q(-b), q(1)]);
    const sample = plus(first, times(divisor, [q(2), q(-3), q(1)]));
    const direct = remainder(times([q(0), q(1)], sample), divisor);
    requireCondition(
      at(sample, q(b)).eq(s) && last.every((c, i) => c.eq(direct[i] ?? q(0))),
    );
    const k = toFrac(first[2]);
    const answer = `$${poly([...last].reverse().map(toFrac))}$`;
    return proof(
      answer,
      `$k=${num(k)}$`,
      `$${k.n ? `${lead(k)}${square}^2+` : ""}${given}$`,
      answer,
      "하나로 정해진다",
    );
  },
});
