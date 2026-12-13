import type { ReasoningCase } from "../types";
import {
  factor,
  flip,
  gcd,
  integers,
  mark,
  medium,
  ratio,
  read,
  signed,
  solving,
  tuples,
} from "./common";

// The two substitutions move in the same direction, at different rates.
// These are the printed coefficients, not the boundaries of the answers.
const pairs = [
  [6, 2, "<", 2, 1, 3, 2, 2, 4, -6],
  [9, 3, ">", 3, -2, 5, 3, -5, 4, 1],
  [11, 4, "\\le ", 4, 3, 6, -4, 8, -2, -4],
  [12, 6, "\\ge ", 2, -4, 4, -2, -1, -4, 2],
  [15, 2, ">", 3, 5, 3, 3, 10, 4, -2],
  [17, 3, "\\le ", 4, -1, 5, 4, -4, 2, 8],
  [19, 4, "\\ge ", 2, 2, 6, -2, 7, -4, -1],
  [21, 6, "<", 3, -3, 4, -3, -1, -4, 9],
  [18, 2, "\\le ", 4, 4, 3, 4, 6, 2, -4],
  [12, 3, "\\ge ", 2, -1, 5, 2, -2, 4, 2],
  [27, 4, "<", 3, 1, 6, -3, 4, -4, -10],
  [29, 6, ">", 4, -2, 4, -4, -5, -2, 8],
] as const;
const ask =
  "부등식을 참으로 만드는 쪽의 값을 $x$라 할 때 가능한 순서쌍 $(n,x)$를 모두 구하고 그 이유를 설명하시오";

function make([
  p,
  d,
  op,
  h,
  s,
  e,
  a,
  l,
  b,
  r,
]: (typeof pairs)[number]): ReasoningCase {
  const m = (d * e) / gcd(d, e),
    u = m / d,
    v = (m / e) * h;
  const c = u + v,
    t = u * p - v * s;
  const xOp = flip(op),
    nOp = a > 0 ? xOp : op;
  const upper = nOp === "<" || nOp === "\\le ";
  const closed = op.length > 1;
  const left = `${a}n${signed(l)}`,
    right = `${b}n${signed(r)}`;
  function boundary(expr: string, k: number, j: number) {
    const num = t - c * j,
      den = c * k;
    const edge = upper
      ? closed
        ? Math.floor(num / den)
        : Math.ceil(num / den) - 1
      : closed
        ? Math.ceil(num / den)
        : Math.floor(num / den) + 1;
    const ray = `n${upper ? "\\le " : "\\ge "}${edge}`;
    return {
      edge,
      ray,
      work: `$x=${expr}$를 대입하면 $${c}(${expr})${xOp}${t}$이다. 이항하면 $${den}n${xOp}${t}-${factor(c * j)}$이므로 $${den}n${xOp}${num}$이다. 양변을 $${den}$로 나누면 $n${nOp}${ratio(num, den)}$이므로 정수 범위는 $${ray}$이다.`,
    };
  }
  const first = boundary(left, a, l),
    second = boundary(right, b, r);
  const lo = Math.min(first.edge, second.edge),
    hi = Math.max(first.edge, second.edge);
  const from = upper ? lo + 1 : lo,
    to = upper ? hi : hi - 1;
  const keepFirst = upper ? first.edge > second.edge : first.edge < second.edge;
  const expr = keepFirst ? left : right;
  const results = integers(from, to).map((n) => [
    n,
    (keepFirst ? a : b) * n + (keepFirst ? l : r),
  ]);
  const answer = tuples(results);
  const equality = closed ? "포함한다" : "제외한다";
  return {
    parameters: { p, d, op, h, s, e, a, l, b, r },
    branch: `${upper ? "위" : "아래"}쪽 경계 · ${keepFirst ? "첫째" : "둘째"} 식만 성립`,
    content: `정수 $n$에 대하여 두 식 $${left}$, $${right}$의 값을 각각 부등식 $\\frac{${p}-x}{${d}}${op}\\frac{${h}(x${signed(s)})}{${e}}$에 대입했더니 한 번만 참이 되었다. ${ask}.`,
    answer,
    steps: [
      `분모의 최소공배수는 $${m}$이다. 양수이므로 양변에 곱해도 부등호의 방향은 그대로이다. $${m}\\div ${d}=${u}$, $${m}\\div ${e}\\times ${h}=${v}$이므로 $${u}(${p}-x)${op}${v}(x${signed(s)})$이다.`,
      `괄호를 풀면 $${u * p}-${u}x${op}${v}x${signed(v * s)}$이다. $${u}+${v}=${c}$이고 $${v * s}-${u * p}=${-t}$이므로 $-${c}x${op}${-t}$이다.`,
      `양변에 $-1$을 곱하면 방향이 바뀌어 $${c}x${xOp}${t}$이다. 따라서 $x${xOp}${ratio(t, c)}$이고 경계값은 ${equality}.`,
      `두 식에서 $n$의 계수는 모두 ${a > 0 ? "양수이므로 나눌 때 부등호의 방향을 유지한다" : "음수이므로 나눌 때 부등호의 방향을 한 번 더 바꾼다"}.`,
      first.work,
      second.work,
      `$n\\le ${from - 1}$이면 두 수가 모두 ${upper ? "해이다" : "해가 아니다"}. $n\\ge ${to + 1}$이면 두 수가 모두 ${upper ? "해가 아니다" : "해이다"}.`,
      `그 사이의 정수 $${from}\\le n\\le ${to}$에서는 ${keepFirst ? "첫째" : "둘째"} 식만 조건을 만족한다. $x=${expr}$에 차례로 대입하면 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `양변에 $${m}$을 곱하고 이항한 뒤 음수로 나눌 때 방향을 바꾸어 $x${xOp}${ratio(t, c)}$를 얻었다.`,
        `분모를 없애 $${u}(${p}-x)${op}${v}(x${signed(s)})$를 얻었다.`,
        `오른쪽으로 $x$항을 모아 양수 $${c}$로 나누고 등호의 유무를 유지했다.`,
        `$-${c}$로 나누면서 부등호의 방향을 그대로 두었다.`,
      ),
      mark(
        `두 식에 대한 정수 조건을 각각 $${first.ray}$, $${second.ray}$로 구했다.`,
        `$x=${left}$가 해일 조건을 $${first.ray}$로 구했다.`,
        `$${left}$와 $${right}$가 $n$이 $1$씩 커질 때 변하는 방향을 조사하고 경계 양쪽의 대입값으로 정수 조건을 정했다.`,
        `$${left}$의 상수항을 이항하면서 부호를 잘못 적용했다.`,
      ),
      mark(
        `양쪽 바깥의 정수가 모두 제외되는 이유를 밝히고 $${from}\\le n\\le ${to}$에서 $x=${expr}$임을 보였다.`,
        `$n=${from}$일 때 두 수를 비교하여 $x=${results[0][1]}$만 해임을 확인했다.`,
        `정수 조건을 수직선에 겹쳐 한 번만 표시된 부분과 그곳에 해당하는 식을 찾았다.`,
        `$n=${upper ? from - 1 : to + 1}$에서 두 수가 모두 해인데도 한쪽만 확인했다.`,
      ),
    ],
  };
}

export const pairedInputs = medium({
  id: "reasoning-m2-inequalities-paired-inputs",
  section: solving,
  title: "두 식의 값 중 하나만 해가 되는 정수",
  insight:
    "분모를 없앤 뒤 음수로 나눌 때 방향이 달라진다. 두 식에서 각각 정수 경계를 구하고 한쪽만 해가 되는 부분을 가려내야 한다.",
  cases: pairs.map(make),
  solve(content, figure) {
    const [[A, L, B, R, P, D, sign, H, S, E]] = read(
      content,
      figure,
      /정수 \$n\$에 대하여 두 식 \$(-?[2-9])n([+-][1-9]\d?)\$, \$(-?[2-9])n([+-][1-9]\d?)\$의 값을 각각 부등식 \$\\frac\{([1-9]\d?)-x\}\{([2-9])\}(<|>|\\le |\\ge )\\frac\{([2-9])\(x([+-][1-9]\d?)\)\}\{([2-9])\}\$에 대입했더니 한 번만 참이 되었다/,
      ask,
    );
    const [a, l, b, r, p, d, h, s, e] = [A, L, B, R, P, D, H, S, E].map(Number);
    if (a * b < 0 || a === b)
      throw Error("서로 다른 두 계수의 부호를 확인하세요.");
    // Cross-multiply at each candidate. Each difference changes by a
    // nonzero integer per step in the same direction. Beyond ±bound
    // both signs agree, so no other integer can pass exactly one test.
    const gap = (x: number) => e * (p - x) - d * h * (x + s);
    const test = (x: number) => {
      const value = gap(x);
      if (sign === "<") return value < 0;
      if (sign === ">") return value > 0;
      return sign === "\\le " ? value <= 0 : value >= 0;
    };
    const bound = Math.max(Math.abs(gap(l)), Math.abs(gap(r))) + 1;
    const valid: number[][] = [];
    for (let n = -bound; n <= bound; n++) {
      const x = a * n + l,
        y = b * n + r;
      if (test(x) !== test(y)) valid.push([n, test(x) ? x : y]);
    }
    if (!valid.length) throw Error("조건에 맞는 정수가 없습니다.");
    return tuples(valid);
  },
});
