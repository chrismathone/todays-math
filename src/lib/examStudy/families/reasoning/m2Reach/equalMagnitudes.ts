import type { ReasoningCase } from "../types";
import {
  coefficient,
  factor,
  mark,
  medium,
  ratio,
  read,
  signed,
  systems,
} from "./common";

const triples = [
  [1, -2, 6, 2, 4, 24, false],
  [1, -4, 3, 7, 6, 20, false],
  [1, 3, 2, 4, 8, 30, false],
  [-1, 2, 2, 5, 3, 36, false],
  [-1, 3, 5, 7, 6, 24, false],
  [-1, -3, 2, 4, 9, 77, false],
  [1, -2, 8, 4, 3, 6, true],
  [1, -4, 3, 9, 2, 20, true],
  [1, 3, 2, 3, 8, 12, true],
  [-1, 2, 7, 3, 2, 6, true],
  [-1, 3, 4, 7, 2, 8, true],
  [-1, -3, 3, 5, 9, 6, true],
] as const;

const ask = "조건에 맞는 순서쌍 $(x,y)$를 모두 구하고 그 이유를 설명하시오";
const term = (c: number) => `${c > 0 ? "+" : ""}${coefficient(c)}y`;
const fraction = (v: string, d: number) => `\\frac{${v}}{${d}}`;

function make([
  s,
  t,
  p,
  q,
  r,
  c,
  positive,
]: (typeof triples)[number]): ReasoningCase {
  const d = -s - t;
  const nums = [`x${term(s)}`, `x${term(t)}`, `${c}-2x${term(d)}`];
  const den = [p, q, r];
  const expressions = nums.map((v, i) => fraction(v, den[i]));
  const which = positive ? "양수" : "음수",
    other = positive ? "음수" : "양수";
  const steps = [
    `어느 한 수가 ${which}이므로 공통인 절댓값 $z$는 $0$보다 크다. 따라서 나머지 두 수는 모두 ${other}이다. 음수인 식에만 $-1$을 곱하면 세 식의 값은 모두 $z$가 된다.`,
    `분모 $${p}$, $${q}$, $${r}$은 모두 양수이다. 각 식의 양변에 해당 분모를 곱하면 처음 분자는 세 수의 부호에 따라 해당 분모에 $z$ 또는 $-z$를 곱한 값이 된다. 여기서 분자끼리 더하면 $(${nums[0]})+(${nums[1]})+(${nums[2]})=${c}$이다. $x$의 계수는 $1+1-2=0$, $y$의 계수는 $${s}${signed(t)}${signed(d)}=0$이기 때문이다.`,
  ];
  const solutions: string[] = [];
  for (let i = 0; i < 3; i++) {
    const factors = den.map((k, j) => ((i === j) === positive ? k : -k));
    const [u, v, w] = factors,
      total = u + v + w;
    const chain = expressions
      .map((expr, j) => `${factors[j] < 0 ? "-" : ""}${expr}`)
      .join("=");
    const where = ["첫째", "둘째", "셋째"][i];
    const row = `${where} 수만 ${which}이면 $${chain}=z$이다. 처음 주어진 세 분수의 분자가 차례로 $${u}z$, $${v}z$, $${w}z$이므로 $(${u}${signed(v)}${signed(w)})z=${c}$이다.`;
    if (total <= 0) {
      steps.push(
        `${row} 그런데 $${u}${signed(v)}${signed(w)}=${total}$이므로 $z>0$일 때 좌변은 ${total === 0 ? "항상 $0$" : "음수"}이다. 양수 $${c}$가 될 수 없어 이 경우는 제외한다.`,
      );
      continue;
    }
    const z = c / total,
      X = u * z,
      Y = v * z;
    const y = (Y - X) / (t - s),
      x = X - s * y;
    if (![x, y, z].every(Number.isInteger))
      throw Error("정수로 검산할 수 있는 수를 고르세요.");
    const last = c - 2 * x + d * y;
    steps.push(
      `${row} $${u}${signed(v)}${signed(w)}=${total}$이므로 $z=${c}\\div${total}=${z}$이다.`,
      `앞의 두 분자에서 $${nums[0]}=${u}\\times${z}=${X}$, $${nums[1]}=${v}\\times${z}=${Y}$이다. 뒤 식에서 앞 식을 빼면 $(${t}-${factor(s)})y=${Y}-${factor(X)}$이므로 $${coefficient(t - s)}y=${Y - X}$이다. 따라서 $y=${Y - X}\\div${factor(t - s)}=${y}$이고 $x=${X}${s > 0 ? "-" : "+"}${factor(y)}=${x}$이다.`,
      `검산하면 $${x}${s > 0 ? "+" : "-"}${factor(y)}=${X}$, $${x}${signed(t)}\\times${factor(y)}=${Y}$이고 $${c}-2\\times${factor(x)}${signed(d)}\\times${factor(y)}=${last}$이다. 세 수는 $${X}\\div${p}=${u > 0 ? z : -z}$, $${Y}\\div${q}=${v > 0 ? z : -z}$, $${last}\\div${r}=${w > 0 ? z : -z}$이므로 절댓값이 같고 ${where} 수만 ${which}이다.`,
    );
    solutions.push(`$(${x},${y})$`);
  }
  const answer = solutions.join(", ");
  return {
    parameters: { s, t, p, q, r, c, positive },
    branch:
      solutions.length === 1
        ? "한 위치만 가능"
        : solutions.length === 2
          ? "두 위치가 가능"
          : "세 위치 모두 가능",
    content: `세 수 $${expressions[0]}$, $${expressions[1]}$, $${expressions[2]}$의 절댓값이 모두 같다. 이 중 정확히 한 수만 ${which}이다. ${ask}.`,
    answer,
    steps: [
      ...steps,
      `${which}인 수의 위치를 모두 살폈고, 각 경우에 $${t}-${factor(s)}=${t - s}\\ne 0$이므로 두 분자가 정해지면 $y$와 $x$는 각각 하나뿐이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `공통 절댓값이 양수임을 밝히고 ${which}인 수의 위치에 따라 분자 $${nums.join(",")}$의 부호를 정하여 세 경우를 구별했다.`,
        `첫째 수만 ${which}일 때 첫째 분자가 $${positive ? p : -p}z$, 둘째 분자가 $${positive ? -q : q}z$임을 이용해 부호를 맞춘 등식을 세웠다.`,
        `첫 수의 실제 값을 $u$로 놓고 둘째, 셋째 수가 $u$ 또는 $-u$가 되는 경우를 구분한 뒤 ${which}의 개수를 확인했다.`,
        `절댓값이 같다는 이유로 세 분수를 모두 같은 부호로 놓았다. 분모 $${p}$인 첫 수와 나머지 두 수의 부호를 구별하지 못했다.`,
      ),
      mark(
        `세 분자의 합 $${c}$를 이용하여 각 경우에 $z>0$인지 판정하고 가능한 분자들을 정했다.`,
        `두 식의 분자가 $${p}z$ 또는 $-${p}z$, $${q}z$ 또는 $-${q}z$임을 나타냈다.`,
        `각 부호에서 첫 두 분자로 $x$, $y$를 $z$의 식으로 나타내고 $${nums[2]}$에 대입해 $z$의 부호를 따졌다.`,
        `분자의 부호를 무시하고 항상 $(${p}+${q}+${r})z=${c}$로 두었다.`,
      ),
      mark(
        `$${nums[0]}$와 $${nums[1]}$의 차로 $y$를 구하고, ${solutions[0]} 등 모든 후보를 세 분수에 대입하여 원래 부호와 절댓값을 검산했다.`,
        `${solutions[0]} 한 쌍에 대해 세 수의 부호와 절댓값을 확인했다.`,
        `셋째 분자에 첫째 분자의 두 배를 더해 $(${nums[2]})+2(${nums[0]})=${c}${term(s - t)}$로 $x$를 없애고 $y$를 구한 뒤 세 분수에 다시 대입했다.`,
        `둘째 분자에서 첫째 분자를 뺄 때 $y$의 계수 $${t}-${factor(s)}$를 $${t}${signed(s)}$로 잘못 계산했다.`,
      ),
    ],
  };
}

export const equalMagnitudes = medium({
  id: "reasoning-m2-reach-equal-magnitudes",
  section: systems,
  title: "절댓값이 같은 세 수",
  insight:
    "세 식의 값이 곧바로 같아지는 것은 아니다. 각 부호를 정한 뒤 공통 절댓값이 양수라는 조건과 분자들의 관계를 함께 사용해 가능한 순서쌍을 빠짐없이 구해야 한다.",
  cases: triples.map(make),
  solve(content, figure) {
    const [values, [which]] = read(
      content,
      figure,
      /세 수 \$\\frac\{x([+-])y\}\{([2-9])\}\$, \$\\frac\{x([+-][2-9])y\}\{([2-9])\}\$, \$\\frac\{([1-9]\d?)-2x([+-][2-9]?)y\}\{([2-9])\}\$의 절댓값이 모두 같다/,
      /이 중 정확히 한 수만 (양수|음수)이다/,
      ask,
    );
    const [first, p1, second, p2, last, y3, p3] = values;
    const s = Number(first + "1"),
      t = Number(second),
      d = Number(y3.length === 1 ? y3 + "1" : y3);
    const [p, q, r, c] = [p1, p2, p3, last].map(Number);
    const found: string[] = [];
    // Cross-multiply two neighbouring pairs, without summing the
    // numerators or assuming that the printed third coefficient cancels.
    for (let at = 0; at < 3; at++) {
      const [A, B, C] = [0, 1, 2].map((i) =>
        (i === at) === (which === "양수") ? 1 : -1,
      );
      const P = A * q - B * p,
        Q = A * s * q - B * t * p;
      const R = B * r + 2 * C * q,
        S = B * t * r - C * q * d,
        T = C * q * c;
      const det = P * S - Q * R;
      if (!det) continue; // First row is nonzero with right side 0, second has T != 0.
      const X = -T * Q,
        Y = P * T;
      if (A * (X + s * Y) * det <= 0) continue;
      found.push(`$(${ratio(X, det)},${ratio(Y, det)})$`);
    }
    if (!found.length) throw Error("부호를 만족하는 순서쌍이 없습니다.");
    return found.join(", ");
  },
});
