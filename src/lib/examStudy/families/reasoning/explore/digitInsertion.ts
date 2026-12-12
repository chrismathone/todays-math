import { eulReul, euroRo, iGa } from "@/lib/middle/m2Josa";
import { fraction } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { readText } from "./printed";

// Relation between the digits, its value, inserted digit, multiplier,
// signed change from the multiple. No position or original number is stored.
const problems = [
  ["합", 6, 0, 7, 108],
  ["차", 3, 3, 7, 144],
  ["합", 10, 9, 6, 130],
  ["차", 2, 0, 7, 84],
  ["합", 9, 0, 13, -54],
  ["차", 4, 6, 6, 180],
  ["합", 9, 9, 16, -180],
  ["차", 1, 0, 8, 24],
  ["합", 8, 0, 13, -204],
  ["차", 4, 2, 16, -220],
  ["합", 12, 9, 9, 84],
  ["차", 1, 0, 7, 138],
  ["합", 10, 0, 16, -285],
  ["차", 3, 0, 13, -288],
  ["차", 5, 1, 9, 28],
  ["합", 9, 9, 19, -234],
] as const;

const positions = ["백의 자리", "십의 자리", "일의 자리"];

type Insertion = { original: number; place: number; result: number };

function describe(solutions: Insertion[]) {
  if (!solutions.length) throw new Error("가능한 수가 없습니다.");
  return solutions
    .sort((a, b) => a.original - b.original || a.place - b.place)
    .map(
      ({ original, place, result }) =>
        `$${original}\\to ${result}$(${positions[place]})`,
    )
    .join(", ");
}

function signed(n: number) {
  return n > 0 ? `+${n}` : n < 0 ? String(n) : "";
}

function linear(coefficient: number, constant: number) {
  const term =
    coefficient === 1 ? "x" : coefficient === -1 ? "-x" : `${coefficient}x`;
  return term + signed(constant);
}

function make([
  relation,
  value,
  digit,
  multiplier,
  change,
]: (typeof problems)[number]): ReasoningCase {
  const sum = relation === "합";
  const amount = Math.abs(change);
  const places = digit === 0 ? [1, 2] : [0, 1, 2];
  // For each possible order, units = slope * tens + intercept.
  const slope = sum ? -1 : 1;
  const intercepts = sum ? [value] : [value, -value];
  const orders = intercepts.map((c) => (sum ? `${c}-x` : linear(1, c)));
  const orderReason = sum
    ? `합이 $${value}$이므로 일의 자리 숫자는 $${orders[0]}$이다.`
    : `차가 $${value}$이므로 일의 자리 숫자가 더 크면 $${orders[0]}$, 더 작으면 $${orders[1]}$이다. 어느 쪽이 큰지는 주어지지 않았다.`;
  const locationReason =
    digit === 0
      ? "맨 앞에 $0$을 쓰면 세 자리 자연수가 되지 않으므로 두 숫자 사이나 맨 뒤만 가능하다."
      : `숫자 $${digit}$${eulReul(digit)} 맨 앞, 두 숫자 사이, 맨 뒤 중 어디에나 쓸 수 있다.`;
  const steps = [
    `숫자 하나만 더 쓰므로 원래 두 숫자의 순서는 그대로다. 새 숫자를 어디에 쓰느냐에 따라 자리값이 달라진다. 처음 수의 십의 자리 숫자를 $x$, 일의 자리 숫자를 $y$라 하면 처음 수는 $10x+y$이다. $x$는 $1$부터 $9$까지, $y$는 $0$부터 $9$까지의 정수여야 한다.`,
    `${orderReason} ${locationReason} 세 자리 수의 백의 자리 숫자에는 $100$을, 십의 자리 숫자에는 $10$을 곱하고 일의 자리 숫자를 더한다. 이렇게 $${orders.length}\\times ${places.length}=${orders.length * places.length}$가지를 확인하면 된다.`,
  ];
  steps.push(
    "각 경우에 자리값으로 나타낸 새 수와 뺄셈 조건으로 구한 새 수를 같게 놓는다. 이때 $x$의 계수가 더 큰 쪽에 $x$항을 모으고 그 반대쪽에 상수항을 모은다.",
  );
  const valid: Insertion[] = [];
  const rejected: string[] = [];
  for (const [i, c] of intercepts.entries()) {
    const y = orders[i];
    const a = 10 + slope;
    const original = linear(a, c);
    const target = linear(multiplier * a, multiplier * c + change);
    steps.push(
      `$y=${y}$일 때 처음 수는 $10x+(${y})=${original}$이다. 새 수에서 이 수의 $${multiplier}$배를 빼면 $${change}$이므로, 새 수는 이 수의 $${multiplier}$배${change > 0 ? "에" : "에서"} $${amount}$${eulReul(amount)} ${change > 0 ? "더한" : "뺀"} 값인 $${multiplier}(${original})${signed(change)}=${target}$이어야 한다.`,
    );
    for (const place of places) {
      const [tens, units, extra] = [
        [10, 1, 100 * digit],
        [100, 1, 10 * digit],
        [100, 10, digit],
      ][place];
      const newSlope = tens + units * slope;
      const newConstant = units * c + extra;
      const inserted = linear(newSlope, newConstant);
      const equation = `새 숫자가 ${positions[place]}에 오면 새 수는 $${tens}x+${units === 1 ? "" : units}y${signed(extra)}=${tens}x+${units === 1 ? "" : units}(${y})${signed(extra)}=${inserted}$이다. $${inserted}=${target}$에서`;
      const [large, small] = [
        [newSlope, newConstant],
        [multiplier * a, multiplier * c + change],
      ].sort((l, r) => r[0] - l[0]);
      const coefficient = large[0] - small[0];
      if (!coefficient)
        throw new Error("한 자리에서 일차방정식이 되지 않습니다.");
      const right = small[1] - large[1];
      const moved = `(${large[0]}-${small[0]})x=${small[1]}-${large[1] < 0 ? `(${large[1]})` : large[1]}`;
      const x = right / coefficient;
      const d = slope * x + c;
      const xText =
        (right < 0 ? "-" : "") + fraction(Math.abs(right), coefficient);
      const reduction = `${equation} $${moved}$, 즉 $${linear(coefficient, 0)}=${right}$이므로 $x=${xText}$이다.`;
      if (!Number.isInteger(x) || x < 1 || x > 9 || d < 0 || d > 9) {
        const reason = !Number.isInteger(x)
          ? "정수가 아니므로 십의 자리 숫자가 될 수 없다."
          : x < 1 || x > 9
            ? "십의 자리 숫자가 될 수 있는 범위를 벗어난다."
            : `$y=${sum ? `${c}-${x}` : `${x}${signed(c)}`}=${d}$이므로 일의 자리 숫자가 될 수 없다.`;
        steps.push(`${reduction} ${reason}`);
        rejected.push(
          `$y=${y}$에서 ${positions[place]}에 쓰면 $x=${xText}$${Number.isInteger(x) && x >= 1 && x <= 9 ? `, $y=${d}$` : ""}`,
        );
      } else {
        const number = 10 * x + d;
        const result = newSlope * x + newConstant;
        steps.push(
          `${reduction} $y=${sum ? `${c}-${x}` : `${x}${signed(c)}`}=${d}$이므로 처음 수는 $${number}$이다.`,
        );
        valid.push({ original: number, place, result });
      }
    }
  }
  const answer = describe(valid);
  const checks = valid.map(({ original, place, result }) => {
    const x = Math.floor(original / 10),
      y = original % 10;
    const relationCheck = sum
      ? `${x}+${y}`
      : `${Math.max(x, y)}-${Math.min(x, y)}`;
    return `$${original}$의 두 숫자는 $${relationCheck}=${value}$${eulReul(value)} 만족한다. ${positions[place]}에 $${digit}$${eulReul(digit)} 쓰면 $${result}$이고 $${result}-${multiplier}\\times ${original}=${change}$이다.`;
  });
  steps.push(
    ...checks,
    `각 경우에 일차방정식의 해는 하나뿐이므로 가능한 답은 ${answer}뿐이다.`,
  );
  const bad = rejected[0];
  if (!bad) throw new Error("자리 조건으로 제외할 후보가 필요합니다.");
  const possibilities = places.length * orders.length;
  return {
    parameters: { relation, value, digit, multiplier, change },
    branch: `${sum ? "sum" : "difference"}-${digit === 0 ? "no-leading-zero" : "three-places"}`,
    content: `십의 자리 숫자와 일의 자리 숫자${sum ? "의 합이" : " 중 큰 쪽에서 작은 쪽을 뺀 값이"} $${value}$인 두 자리 자연수를 적었어. 여기에 숫자 $${digit}$ 하나만 더 써넣어 세 자리 자연수를 만들었어.\n\n새 수에서 처음 수의 $${multiplier}$배를 뺀 값이 $${change}$일 때, 처음 수와 새로 쓴 숫자가 놓인 자리를 한 쌍으로 묶어 모두 찾고, 다른 경우가 없는 이유를 설명해 봐.`,
    answer,
    steps,
    methods: [
      {
        full: `$10x+y$에서 두 자리 숫자의 ${relation} 조건을 풀어냈다. ${orderReason}`,
        partial: `$${value}$${eulReul(value)} 이용해 조건에 맞는 십의 자리와 일의 자리 숫자를 한 쌍 찾았다.`,
        alternative: `십의 자리 숫자를 $1$부터 $9$까지 바꿔 가며 ${sum ? "합이" : "차가"} $${value}$인 두 자리 수를 빠짐없이 나열했다.`,
        error: sum
          ? `두 숫자의 합이 $${value}$인데 처음 수 자체를 $${value}$${euroRo(value)} 두었다.`
          : `일의 자리 숫자를 $${orders[0]}$${euroRo(value)}만 놓고 $${orders[1]}$인 경우를 빠뜨렸다.`,
      },
      {
        full: `${locationReason} 이를 자리 숫자의 조건과 결합해 $${possibilities}$가지 식을 세웠다.`,
        partial: `숫자 $${digit}$${iGa(digit)} 십의 자리에 오면 새 수가 $100x${signed(10 * digit)}+y$임을 밝혔다.`,
        alternative: `처음 수의 후보마다 숫자 $${digit}$${eulReul(digit)} 가능한 $${places.length}$곳에 직접 써넣어 비교했다.`,
        error:
          digit === 0
            ? "맨 앞에 $0$을 붙인 수를 세 자리 자연수로 인정했다."
            : `숫자 $${digit}$${eulReul(digit)} 두 숫자 사이에만 넣을 수 있다고 보았다.`,
      },
      {
        full: `$${possibilities}$가지 식에서 자리 숫자의 조건에 맞지 않는 $${rejected.length}$가지를 이유와 함께 제외했다.`,
        partial: `제외할 한 경우의 값을 구했다. 예를 들어 ${bad}이다.`,
        alternative: `직접 만든 세 자리 수마다 처음 수의 $${multiplier}$배와 비교하고 차이의 크기와 방향이 맞지 않는 것을 모두 지웠다.`,
        error: `${bad}인데도 이를 가능한 자리 숫자로 인정했다.`,
      },
      {
        full: `${answer}의 자리와 수를 원래 조건에 대입하고, 확인한 경우가 전부임을 설명했다.`,
        partial: `$${valid[0].original}$에서 새 수 $${valid[0].result}$${iGa(valid[0].result)} 만들어짐을 확인했다.`,
        alternative: `세 자리 수에서 $${digit}$${eulReul(digit)} 한 자리씩 지워, 처음 수의 조건과 $${multiplier}$배와의 차이를 모두 대조했다.`,
        error: `처음 수 $${valid[0].original}$만 쓰고 새 숫자가 ${positions[valid[0].place]}에 놓이는지 확인하지 않았다.`,
      },
    ],
  };
}

// In the verifier, splice a character into each two-digit decimal spelling.
// This also distinguishes equal-looking insertions into adjacent positions.
function solve(text: string, figure?: Record<string, unknown>) {
  const [kind, rawValue, rawDigit, rawMultiplier, rawChange] = readText(
    text,
    figure,
    /^십의 자리 숫자와 일의 자리 숫자(의 합이| 중 큰 쪽에서 작은 쪽을 뺀 값이) \$([1-9]\d?)\$인 두 자리 자연수를 적었어\. 여기에 숫자 \$(\d)\$ 하나만 더 써넣어 세 자리 자연수를 만들었어\.\n\n새 수에서 처음 수의 \$([1-9]\d?)\$배를 뺀 값이 \$(-?[1-9]\d{0,2})\$일 때, 처음 수와 새로 쓴 숫자가 놓인 자리를 한 쌍으로 묶어 모두 찾고, 다른 경우가 없는 이유를 설명해 봐\.$/,
  );
  const results: Insertion[] = [];
  for (let original = 10; original < 100; original++) {
    const digits = String(original);
    const [u, v] = digits.split("").map(Number);
    if ((kind === "의 합이" ? u + v : Math.abs(u - v)) !== Number(rawValue))
      continue;
    for (let place = 0; place <= digits.length; place++) {
      const result = Number(
        digits.slice(0, place) + rawDigit + digits.slice(place),
      );
      if (result < 100) continue;
      const delta = result - Number(rawMultiplier) * original;
      if (delta === Number(rawChange))
        results.push({ original, place, result });
    }
  }
  return describe(results);
}

export const digitInsertion: ReasoningFamily = {
  id: "reasoning-m1-digit-insertion",
  grade: "중1",
  section: "일차방정식의 활용(수)",
  difficulty: "심화중",
  title: "한 자리 늘어난 수의 원래 모습",
  insight:
    "숫자를 끼운 위치와 두 자리 숫자의 관계를 함께 따져야 한다. 식을 풀어 얻은 값도 자리 숫자가 될 수 있는지 검사해야 한다.",
  cases: problems.map(make),
  solve,
};
