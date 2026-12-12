import type { ReasoningCase } from "../types";
import { mark, medium, operand, read, root, signed } from "./shared";

// At each step u is the input, and the output is b ± sqrt((u-a)^2).
const rules = [
  [8, 2, true, "크다"],
  [5, 0, true, "작다"],
  [7, -2, true, "다르다"],
  [-2, -8, true, "작다"],
  [0, -6, true, "크다"],
  [9, 4, true, "다르다"],
  [-3, 4, false, "크다"],
  [-6, -1, false, "작다"],
  [-9, 0, false, "다르다"],
  [3, 7, false, "작다"],
  [0, 5, false, "크다"],
  [2, 8, false, "다르다"],
] as const;

function make([a, b, plus, comparison]: (typeof rules)[number]): ReasoningCase {
  const offset = (v: string) => (a ? `${v}${signed(-a)}` : v);
  const reverse = (v: string) => `${a || ""}-${v}`;
  const prefix = `${b || ""}${plus ? (b ? "+" : "") : "-"}`;
  const expression = prefix + root(a ? `(${offset("u")})^2` : "u^2");
  const initial =
    comparison === "다르다" ? "$x$와 다르다" : `$x$보다 ${comparison}`;
  const l = Math.min(a, b),
    h = Math.max(a, b);
  const sum = a + b;
  const middle = sum / 2;
  const relation =
    comparison === "크다" ? "<" : comparison === "작다" ? ">" : "\\ne ";
  const left = `$${l}\\le x<${middle}$`;
  const right = `$${middle}<x\\le ${h}$`;
  const answer =
    comparison === "크다"
      ? left
      : comparison === "작다"
        ? right
        : `${left} 또는 ${right}`;
  const interval = `${l}\\le u\\le ${h}`;
  const barred = plus ? "s" : "t",
    partner = plus ? "t" : "s";
  const shift = plus ? -1 : 1;
  const expand = (term: string, reduced: string) =>
    !prefix
      ? reduced
      : `${prefix}${term.length === 1 ? term : `(${term})`}=${reduced}`;
  return {
    parameters: { a, b, plus, comparison },
    branch: plus
      ? "작은 수로 큰 수의 범위 정하기"
      : "큰 수로 작은 수의 범위 정하기",
    content: `실수 $u$를 넣으면 $${expression}$의 값이 나온다. 처음에 $x$를 넣어 얻은 수 $y$는 ${initial}. 이번에는 $y$를 넣었더니 다시 $x$가 나왔다. 가능한 $x$의 범위를 구하고 그 범위의 모든 수가 조건에 맞는 이유를 설명하시오.`,
    answer,
    steps: [
      `근호의 값은 음수가 될 수 없으므로 모든 실수 $w$에 대하여 $\\sqrt{w^2}=|w|$이다. 따라서 계산 결과는 $${prefix}|${offset("u")}|$이다.`,
      `서로 다른 두 수 $x$, $y$ 중 작은 수를 $s$, 큰 수를 $t$라 한다. 두 수는 서로 자리를 바꾸므로 $s$를 넣으면 $t$가 나오고 $t$를 넣으면 $s$가 나온다. 절댓값은 음수가 아니고 두 수 모두 계산 결과이므로 둘 다 $${b}$ ${plus ? "이상" : "이하"}이다.`,
      `만약 $${barred}${plus ? ">" : "<"}${a}$이면 $|${offset(barred)}|=${plus ? offset(barred) : reverse(barred)}$이다. 이때 $${partner}=${expand(plus ? offset(barred) : reverse(barred), barred + signed(shift * (h - l)))}$이므로 $s<t$에 어긋난다.`,
      `따라서 $${barred}${plus ? "\\le " : "\\ge "}${a}$이다. 그러면 $${partner}=${expand(plus ? reverse(barred) : offset(barred), `${sum}-${barred}`)}$이다. $${barred}${plus ? "\\ge " : "\\le "}${b}$이므로 $${partner}=${sum}-${barred}${plus ? "\\le " : "\\ge "}${sum}-${operand(b)}=${a}$이다. 결국 $${l}\\le s<t\\le ${h}$이다.`,
      `$${interval}$이면 $${offset("u")}${plus ? "\\le " : "\\ge "}0$이므로 계산 결과는 $${expand(plus ? reverse("u") : offset("u"), `${sum}-u`)}$이다. 따라서 첫 결과는 $y=${sum}-x$이다.`,
      `첫 계산의 조건 $x${relation}y$에 대입하면 $x${relation}${sum}-x$이다. 양변에 $x$를 더하면 $2x${relation}${sum}$이고 $2$로 나누면 $x${relation}${middle}$이다. $x=${middle}$이면 두 수가 같아지므로 제외한다.`,
      `거꾸로 $${l}\\le x\\le ${h}$일 때 $${sum}-x$는 $x$가 클수록 작아진다. $${sum}-${operand(h)}=${l}$이고 $${sum}-${operand(l)}=${h}$이므로 $${l}\\le y\\le ${h}$이다. 따라서 두 번째에도 같은 식을 써서 $${sum}-y=${sum}-(${sum}-x)=x$를 얻는다.`,
      `이 중 $x${relation}${middle}$인 경우에만 첫 결과와의 관계도 만족한다. 따라서 구하는 범위는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `계산 결과를 절댓값으로 나타내고 두 수 모두 $${b}$ ${plus ? "이상" : "이하"}임을 보인다.`,
        `근호를 $|${offset("u")}|$로 나타낸다.`,
        `두 수를 서로의 식에 넣어 각각 근호의 값이 음수가 아님을 이용한다.`,
        `$${offset("u")}$의 부호를 살피지 않고 근호와 제곱을 지운다.`,
      ),
      mark(
        `$${barred}${plus ? ">" : "<"}${a}$인 경우를 제외하여 $${l}\\le s<t\\le ${h}$를 얻는다.`,
        `두 수 중 ${plus ? "작은" : "큰"} 수에 대해 $${a}$와의 대소를 나눈다.`,
        `$x$, $y$ 각각에서 절댓값 안의 부호를 가려 가능한 두 수의 범위를 구한다.`,
        `두 번째 계산에 쓴 수가 처음의 범위를 벗어나는지 확인하지 않는다.`,
      ),
      mark(
        `$y=${sum}-x$로 처음 조건을 풀고 두 번 계산하면 $x$가 나옴을 확인한다.`,
        `$x=${middle}$이면 결과가 그대로임을 밝힌다.`,
        `두 수의 합이 $${sum}$이므로 $${middle}$에서 같은 거리만큼 양쪽에 있음을 보인다.`,
        `두 번 계산하면 돌아온다는 이유만으로 $${middle}$도 포함한다.`,
      ),
    ],
  };
}

export const returnRange = medium({
  id: "reasoning-m3-return-range",
  section: "제곱근의 뜻과 성질",
  title: "같은 제곱근 계산을 두 번 하면 처음으로 돌아오는 범위",
  insight:
    "서로 바뀌는 두 수가 모두 계산 결과라는 점을 이용하여 절댓값 안의 식의 부호를 정하고, 처음과 다른 수가 나오는 범위를 가려야 한다.",
  cases: rules.map(make),
  solve(content, figure) {
    const [base, sign, shift, order] = read(
      content,
      figure,
      /^실수 \$u\$를 넣으면 \$(-?[1-9]\d?)?([+-]?)\\sqrt\{(?:u|\(u([+-][1-9]\d?)\))\^2\}\$의 값이 나온다\. 처음에 \$x\$를 넣어 얻은 수 \$y\$는 (\$x\$보다 크다|\$x\$보다 작다|\$x\$와 다르다)\. 이번에는 \$y\$를 넣었더니 다시 \$x\$가 나왔다\. 가능한 \$x\$의 범위를 구하고 그 범위의 모든 수가 조건에 맞는 이유를 설명하시오\.$/,
    );
    const a = -Number(shift || 0),
      b = Number(base || 0);
    if ((base && !sign) || (!base && sign === "+"))
      throw Error("계산식의 부호가 맞지 않습니다.");
    const apply = (u: number) =>
      b + (sign === "-" ? -1 : 1) * Math.sqrt((u - a) ** 2);
    const valid = (x: number) => {
      const y = apply(x);
      return (
        apply(y) === x &&
        (order === "$x$보다 크다"
          ? x < y
          : order === "$x$보다 작다"
            ? x > y
            : x !== y)
      );
    };
    // On each choice of signs the two outputs are ±x + an integer.
    // All sign changes, equalities and order boundaries are multiples of
    // 1/2. Their constants are bounded by 2(|a|+|b|). A quarter-step
    // samples every boundary and every intervening open interval exactly.
    const limit = 2 * (Math.abs(a) + Math.abs(b)) + 1;
    const intervals: string[] = [];
    for (let k = -4 * limit; k <= 4 * limit; k++) {
      if (!valid(k / 4)) continue;
      const start = k;
      while (k < 4 * limit && valid((k + 1) / 4)) k++;
      if (start === -4 * limit || k === 4 * limit)
        throw Error("유한한 범위가 아닙니다.");
      const low = Math.floor(start / 2) / 2,
        high = Math.ceil(k / 2) / 2;
      if (low === high) intervals.push(`$x=${low}$`);
      else
        intervals.push(
          `$${low}${start % 2 ? "<" : "\\le "}x${k % 2 ? "<" : "\\le "}${high}$`,
        );
    }
    if (!intervals.length) throw Error("조건에 맞는 수가 없습니다.");
    return intervals.join(" 또는 ");
  },
});
