import { gcd, lcm } from "@/lib/elementary/math";
import { printed } from "../g6Depth/print";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { range, readPrompt, requireResults } from "../upper/shared";

type Note = [
  denominator: number,
  kind: "진분수" | "가분수",
  left: number,
  right: number,
];
const notes: Note[] = [
  [4, "진분수", 1, 1],
  [9, "진분수", 2, 1],
  [14, "진분수", 3, 1],
  [15, "진분수", 4, 1],
  [16, "진분수", 5, 1],
  [27, "진분수", 7, 2],
  [9, "가분수", 5, 2],
  [15, "가분수", 11, 2],
  [15, "가분수", 13, 2],
  [8, "가분수", 3, 1],
  [20, "가분수", 7, 1],
  [15, "가분수", 7, 1],
];

function notebook([denominator, kind, left, right]: Note): ReasoningCase {
  const capFraction = Math.floor((denominator - 1) / left);
  const capDecimal = Math.floor(9 / right);
  const proper = kind === "진분수";
  const start = proper ? 1 : capFraction + 1;
  const cap = proper ? Math.min(capFraction, capDecimal) : capDecimal;
  const base = lcm(denominator, 10);
  const x = base / denominator,
    y = base / 10;
  const candidates = range(start, cap).map((k) => {
    const top = left * k,
      digit = right * k;
    const divisor = gcd(top, denominator);
    const fraction = `\\frac{${top}}{${denominator}}`;
    return { k, top, digit, divisor, fraction };
  });
  const valid = requireResults(candidates.filter((s) => s.divisor === 1));
  const excluded = candidates.find((s) => s.divisor > 1)!;
  const inside = valid
    .map((s) => `$(${s.fraction}, ${s.digit / 10})$`)
    .join(", ");
  const a = left * x,
    b = right * y,
    common = gcd(a, b);
  const answer = `은우의 방법은 옳지 않다. 처음 두 수는 ${inside}, 바른 비는 $${a / common}:${b / common}$`;
  const bound = proper
    ? "분자가 분모보다 작아야 하는 경우"
    : "분자가 분모 이상이어야 하는 경우";
  return printed({
    parameters: { denominator, kind, left, right },
    branch: bound,
    content: `분모가 $${denominator}$인 ${kind}와 $1$보다 작은 소수 한 자리 수를 이 순서로 놓은 비가 있다. 분수는 더 약분할 수 없다. 은우는 분수의 분자와 소수 첫째 자리 숫자만으로 비를 만들어 가장 간단히 나타냈다. 그 결과는 $${left}:${right}$이다.\n\n처음 두 수의 짝을 모두 구하시오. 그 두 수의 비를 가장 간단한 자연수의 비로 나타내고 은우의 방법이 옳은지 이유를 설명하시오.`,
    answer,
    steps: [
      `은우가 간단히 하기 전의 두 항은 분자와 소수 첫째 자리 숫자이다. 두 항을 최대공약수로 나누어 간단히 했으므로 처음 두 항을 찾으려면 $${left}:${right}$의 두 항에 같은 자연수를 곱해야 한다.`,
      proper
        ? `진분수이므로 분자는 많아야 $${denominator}-1=${denominator - 1}$이다. $${left}\\times${capFraction}=${left * capFraction}$은 이 범위 안에 있지만 $${left}\\times${capFraction + 1}=${left * (capFraction + 1)}$은 분모 이상이다. 따라서 곱할 수는 많아야 $${capFraction}$이다.`
        : `가분수이므로 분자는 분모 $${denominator}$ 이상이어야 한다. $${left}\\times${capFraction}=${left * capFraction}<${denominator}$이고 $${left}\\times${start}=${left * start}\\ge${denominator}$이다. 따라서 곱할 수는 적어도 $${start}$이다.`,
      `소수 첫째 자리에는 $9$까지만 쓸 수 있다. $${right}\\times${capDecimal}=${right * capDecimal}$은 한 자리이고 $${right}\\times${capDecimal + 1}=${right * (capDecimal + 1)}$은 두 자리이다. 두 조건을 함께 만족하려면 $${start}$부터 $${cap}$까지만 곱할 수 있다.`,
      ...candidates.map(
        ({ k, top, digit, divisor, fraction }) =>
          `$${left}\\times${k}=${top}$, $${right}\\times${k}=${digit}$이므로 두 수는 $${fraction}$과 $${digit / 10}$이다. ${divisor > 1 ? `$${top}\\div${divisor}=${top / divisor}$, $${denominator}\\div${divisor}=${denominator / divisor}$이므로 이 분수는 약분할 수 있어 제외한다.` : `$${top}$과 $${denominator}$의 공약수는 $1$뿐이므로 이 짝은 가능하다.`}`,
      ),
      `분자만 쓴 것은 분수에 $${denominator}$을 곱한 것이고, 소수 첫째 자리 숫자만 쓴 것은 소수에 $10$을 곱한 것이다. 두 항에 곱한 수가 다르므로 은우의 방법으로는 처음 비율이 유지되지 않는다.`,
      `소수를 분모가 $10$인 분수로 바꾸면 두 분모의 공배수인 $${base}$를 양쪽에 함께 곱할 수 있다. $${base}\\div${denominator}=${x}$, $${base}\\div10=${y}$이므로 분자에는 각각 $${x}$와 $${y}$를 곱한 결과가 된다.`,
      ...valid.map(({ k, top, digit, fraction }) => {
        const u = top * x,
          v = digit * y,
          by = common * k;
        return `$${fraction}\\times${base}=${top}\\times${x}=${u}$, $${digit / 10}\\times${base}=\\frac{${digit}}{10}\\times${base}=${digit}\\times${y}=${v}$이다. ${by === 1 ? `$${u}$와 $${v}$의 공약수는 $1$뿐이므로 비는 $${u}:${v}$이다.` : `최대공약수 $${by}$로 나누면 $${u}\\div${by}=${a / common}$, $${v}\\div${by}=${b / common}$이므로 비는 $${a / common}:${b / common}$이다.`}`;
      }),
      `각 짝에서 은우가 고른 두 수를 확인하면 ${valid.map(({ k, top, digit }) => `$${top}\\div${k}=${left}$, $${digit}\\div${k}=${right}$`).join("이고, ")}이다. 모두 은우의 기록에 맞고, 바른 비의 두 항 $${a / common}$와 $${b / common}$의 공약수는 $1$뿐이다.`,
      `따라서 ${answer}이다.`,
    ],

    methods: [
      {
        full: `분자와 소수 첫째 자리 숫자가 $${left}$와 $${right}$의 같은 배이고, 분자와 한 자리 숫자의 제한을 함께 쓰면 $${start}$배부터 $${cap}$배까지 가능함을 설명한다.`,
        partial: `$${left}:${right}$의 두 항을 같은 배로 늘려야 함을 알지만 두 조건을 함께 따지지 않는다.`,
        alternative: `소수 첫째 자리 숫자를 $${right}$부터 $${right * capDecimal}$까지 $${right}$씩 늘리고 분자가 $${denominator}$${proper ? "보다 작은" : " 이상인"} 경우만 모은다.`,
        error: `은우가 처음부터 분자 $${left}$와 소수 첫째 자리 숫자 $${right}$를 썼다고 단정한다.`,
      },
      {
        full: `분모 $${denominator}$와 분자의 공약수를 확인하여 $${excluded.fraction}$을 제외하고 가능한 짝이 ${inside}임을 빠짐없이 보인다.`,
        partial: `$${excluded.fraction}$은 약분할 수 있음을 확인하지만 가능한 짝을 모두 찾지 못한다.`,
        alternative: `분모가 $${denominator}$이고 분자가 $${left * capDecimal}$ 이하인 기약분수 중 ${kind}만 먼저 쓰고 각 분자에 짝이 되는 한 자리 숫자가 있는지 확인한다.`,
        error: `분자가 $${excluded.top}$인 분수가 ${kind}라는 것만 확인하고 $${excluded.fraction}$도 답에 넣는다.`,
      },
      {
        full: `은우가 서로 다른 두 수 $${denominator}$과 $10$을 곱한 잘못을 설명하고 모든 짝을 각각 간단히 하여 $${a / common}:${b / common}$를 얻는다.`,
        partial: `두 항에 같은 수 $${base}$를 곱하면 자연수가 됨을 보이나 바른 비가 모든 짝에서 같아지는 이유를 보이지 않는다.`,
        alternative: `분자와 소수 첫째 자리 숫자에 공통으로 곱한 수를 먼저 나누어 어느 짝이나 $\\frac{${left}}{${denominator}}:${right / 10}$과 비율이 같음을 보인 뒤 한 번만 간단히 한다.`,
        error: `분자와 소수 첫째 자리 숫자의 비 $${left}:${right}$가 이미 가장 간단하다는 이유로 분모 $${denominator}$와 $10$이 다름을 무시한다.`,
      },
    ],
  });
}

export const notebookFamily: ReasoningFamily = {
  id: "reasoning-g6-ratios-notebook",
  grade: "초6",
  section: "2-4-2 간단한 자연수의 비로 나타내기",
  difficulty: "심화중",
  title: "은우의 공책에 남은 비",
  insight:
    "간단히 고치는 과정에서 사라진 두 항에 함께 곱한 수를 복원하고 분수와 소수의 조건으로 후보를 거른 뒤, 서로 다른 두 분모가 비율에 어떤 영향을 주었는지 밝혀야 한다.",
  cases: notes.map(notebook),
  solve(content, figure) {
    const [den, kind, left, right] = readPrompt(
      content,
      /^분모가 \$([1-9]\d?)\$인 (진분수|가분수)와 \$1\$보다 작은 소수 한 자리 수를 이 순서로 놓은 비가 있다\. 분수는 더 약분할 수 없다\. 은우는 분수의 분자와 소수 첫째 자리 숫자만으로 비를 만들어 가장 간단히 나타냈다\. 그 결과는 \$([1-9]\d?):([1-9])\$이다\.\n\n처음 두 수의 짝을 모두 구하시오\. 그 두 수의 비를 가장 간단한 자연수의 비로 나타내고 은우의 방법이 옳은지 이유를 설명하시오\.$/,
      figure,
    );
    const d = Number(den),
      a = Number(left),
      b = Number(right);
    if (gcd(a, b) !== 1) throw Error("잘못 간단히 한 비의 조건을 확인하세요.");
    const available: string[] = [];
    const results = new Set<string>();
    // Even with an improper fraction, the numerator cannot exceed 9a
    // since the tenths digit is at most 9 and b is positive.
    for (let i = 1; i <= 9 * a; i++) {
      if (i < d !== (kind === "진분수") || gcd(i, d) !== 1) continue;
      for (let k = 1; k <= 9; k++) {
        if (i * b !== k * a) continue;
        available.push(`$(\\frac{${i}}{${d}}, ${k / 10})$`);
        const n = i * 10,
          m = k * d,
          divisor = gcd(n, m);
        results.add(`$${n / divisor}:${m / divisor}$`);
      }
    }
    if (results.size !== 1)
      throw Error("바르게 고친 비가 하나로 정해지지 않습니다.");
    return `은우의 방법은 ${d === 10 ? "옳다" : "옳지 않다"}. 처음 두 수는 ${requireResults(available).join(", ")}, 바른 비는 ${[...results][0]}`;
  },
};
