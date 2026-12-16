import type { ReasoningCase } from "../types";
import { inequalities, mark, read, tex, written } from "./shared";

const signs = ["<", "\\le", ">", "\\ge"] as const;
type Sign = (typeof signs)[number];
type Rule = { sign: Sign; boundary: number };

const prompt =
  /어떤 판정기는 \$x\s*\\square\s*t\$가 참이면 통과, 거짓이면 탈락으로 표시한다\. \$\\square\$에는 \$<,\\le,>,\\ge\$ 중 하나가 들어가고, \$t\$는 \$(\d+)\$ 또는 \$(\d+)\$이다\. \$(\d+)\$\((통과|탈락)\), \$(\d+)\$\((통과|탈락)\)라는 기록이 남아 있다\. 이 기록과 맞는 부등식을 모두 쓰시오\. 새 카드 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$ 중 한 장을 판정하여 부등식을 알아내려 한다\. 어느 카드를 써야 하는지 고르고, 그 카드의 결과에 따라 어떤 부등식으로 정해지는지 설명하시오\./u;

const expression = ({ sign, boundary }: Rule) => tex`$x${sign} ${boundary}$`;
const answer = (rules: Rule[], card: number) =>
  tex`가능한 부등식은 ${rules.map(expression).join(", ")}이다. 새 카드는 $${card}$이다.`;

function matches(value: number, { sign, boundary }: Rule) {
  switch (sign) {
    case "<":
      return value < boundary;
    case "\\le":
      return value <= boundary;
    case ">":
      return value > boundary;
    case "\\ge":
      return value >= boundary;
  }
}

function make(low: number, gap: number, rising: boolean): ReasoningCase {
  const high = low + 2 * gap;
  const middle = low + gap;
  const below = low - gap;
  const above = high + gap;
  const cards = rising ? [below, middle, above] : [middle, above, below];
  const [fail, pass] = rising ? [low, high] : [high, low];
  const strict: Rule = { sign: rising ? ">" : "<", boundary: fail };
  const broad: Rule = { sign: rising ? "\\ge" : "\\le", boundary: pass };
  const rules = [strict, broad];
  const direction = tex`$${fail}$에서 탈락하고 $${pass}$에서 통과한다. 통과한 수가 탈락한 수보다 ${rising ? "크므로 부등호는 $>$ 또는 $\\ge$" : "작으므로 부등호는 $<$ 또는 $\\le$"}이다.`;
  const bounds = tex`$t=${fail}$이면 $x=t$인 카드가 탈락했으므로 ${expression(strict)}이다. $t=${pass}$이면 $x=t$인 카드가 통과했으므로 ${expression(broad)}이다. 두 부등식에 남아 있는 기록을 대입하면 각각 $${fail}$에서는 거짓이고 $${pass}$에서는 참이다.`;
  const outside = tex`$${below}$는 두 기준보다 모두 작고 $${above}$는 두 기준보다 모두 크다. 따라서 이 두 카드 중 어느 하나를 판정해도 두 부등식의 참과 거짓이 서로 같아서 구별할 수 없다.`;
  const test = tex`$${low}<${middle}<${high}$이므로 $${middle}$를 대입하면 ${expression(strict)}은 참이고 ${expression(broad)}은 거짓이다. 이 카드가 통과하면 ${expression(strict)}이고, 탈락하면 ${expression(broad)}이다.`;
  return {
    parameters: { low, gap, rising },
    branch: rising ? "큰 수가 통과" : "작은 수가 통과",
    content: tex`어떤 판정기는 $x\square t$가 참이면 통과, 거짓이면 탈락으로 표시한다. $\square$에는 $<,\le,>,\ge$ 중 하나가 들어가고, $t$는 $${low}$ 또는 $${high}$이다. $${low}$(${rising ? "탈락" : "통과"}), $${high}$(${rising ? "통과" : "탈락"})라는 기록이 남아 있다. 이 기록과 맞는 부등식을 모두 쓰시오. 새 카드 $${cards[0]}$, $${cards[1]}$, $${cards[2]}$ 중 한 장을 판정하여 부등식을 알아내려 한다. 어느 카드를 써야 하는지 고르고, 그 카드의 결과에 따라 어떤 부등식으로 정해지는지 설명하시오.`,
    answer: answer(rules, middle),
    steps: [direction, bounds, outside, test, answer(rules, middle)],
    methods: [
      mark(
        direction,
        "통과와 탈락을 서로 다른 기준값의 기록으로 읽었다.",
        "두 수의 위치를 수직선에 나타내고 어느 쪽이 통과하는지 확인했다.",
        "통과한 수와 탈락한 수의 크기 순서를 바꾸어 읽었다.",
      ),
      mark(
        bounds,
        "두 기준 중 하나에서 등호가 들어갈지 정확히 판단했다.",
        "가능한 부등식에 기존 카드 두 장을 대입하여 기록과 맞는 것만 골랐다.",
        "기준과 겹치는 수의 참과 거짓을 확인하지 않았다.",
      ),
      mark(
        outside + " " + test,
        "두 부등식의 결과가 달라지는 카드를 골랐다.",
        "새 카드별 두 결과를 표로 나타내고, 두 결과가 서로 다른 행을 이용했다.",
        "두 부등식에서 모두 같은 결과가 나오는 카드로 구별했다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [a, b, first, firstResult, second, secondResult, ...cards] = read(
    content,
    figure,
    prompt,
  );
  const rules = [Number(a), Number(b)]
    .flatMap((boundary) => signs.map((sign) => ({ sign, boundary })))
    .filter(
      (rule) =>
        matches(Number(first), rule) === (firstResult === "통과") &&
        matches(Number(second), rule) === (secondResult === "통과"),
    )
    .sort((left, right) => left.sign.length - right.sign.length);
  const useful = cards
    .map(Number)
    .filter(
      (card) =>
        new Set(rules.map((rule) => matches(card, rule))).size === rules.length,
    );
  if (rules.length !== 2 || useful.length !== 1)
    throw Error("판정 기록을 확인해야 합니다.");
  return {
    rules,
    card: useful[0],
    passing: rules.find((rule) => matches(useful[0], rule))!,
  };
}

export const distinguishingCard = written({
  id: "reasoning-m2-phase2-distinguishing-inequality-card",
  section: inequalities,
  title: "통과 기록으로 부등식을 가르는 카드",
  insight:
    "두 기록으로 부등호의 방향과 등호 여부를 좁히고, 남은 부등식의 참과 거짓이 달라지는 값을 찾아 판정 규칙을 구별한다.",
  prerequisites: ["m2-02-01-c1"],
  cases: [6, 11, 16, 21, 26].flatMap((low) =>
    [2, 4].flatMap((gap) =>
      [true, false].map((rising) => make(low, gap, rising)),
    ),
  ),
  solve(content, figure) {
    const { rules, card } = solvePrinted(content, figure);
    return answer(rules, card);
  },
  methodEvidence(content, figure) {
    const { rules, card, passing } = solvePrinted(content, figure);
    return [
      [passing.sign === ">" ? "$>$ 또는 $\\ge$" : "$<$ 또는 $\\le$"],
      rules.map(expression),
      [tex`$${card}$`, tex`통과하면 ${expression(passing)}`],
    ];
  },
});
