import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { fraction } from "./middle/shared";
import type { ReasoningFamily } from "./types";

const section = "일차식의 뜻Ⅰ";
const tex = String.raw;
type Term = readonly [degree: number, numerator: number, denominator?: number];

function expression(terms: readonly Term[]) {
  return terms
    .map(([degree, numerator, denominator = 1], index) => {
      const variables =
        degree === 0 ? "" : degree === 1 ? "x" : tex`x^{${degree}}`;
      const absolute = Math.abs(numerator);
      const coefficient = degree > 0 && absolute === 1 ? "" : String(absolute);
      const product = coefficient + variables;
      const sign = numerator < 0 ? "-" : index > 0 ? "+" : "";
      return (
        sign +
        (denominator === 1 ? product : tex`\frac{${product}}{${denominator}}`)
      );
    })
    .join("");
}

function orderedExample(coefficients: readonly number[], highest: number) {
  return expression(
    coefficients.map((value, index): Term => [
      index === coefficients.length - 1 ? highest : index,
      value,
    ]),
  );
}

function numberList(values: readonly number[]) {
  return tex`$${values.join(tex`,\,`)}$`;
}

function budgetPrompt(coefficients: readonly number[], budget: number) {
  return tex`$x$에 대한 다항식을 차수가 서로 다른 항들로 정리했다. 계수가 $0$인 항은 없으며, 차수가 낮은 항부터 계수를 적으면 ${numberList(coefficients)}이다. 각 항에서 $x$가 곱해진 횟수를 모두 더한 값은 $${budget}$ 이하이다. 가능한 다항식의 차수를 모두 구하고 차수마다 식을 하나씩 쓰시오. 일차식이 가능한지도 설명하시오.`;
}

function budgetAnswer(
  coefficients: readonly number[],
  orders: readonly number[],
) {
  const examples = orders.map(
    (order) =>
      tex`$${order}$차인 식의 예는 $${orderedExample(coefficients, order)}$이다.`,
  );
  return tex`가능한 차수는 ${numberList(orders)}이다. ${examples.join(" ")} 일차식${orders.includes(1) ? "도 가능하다" : "은 만들 수 없다"}.`;
}

function readBudget(content: string) {
  const match =
    /차수가 낮은 항부터 계수를 적으면 \$(-?\d+(?:,\\,-?\d+)+)\$이다.+값은 \$(\d+)\$ 이하이다/.exec(
      content,
    );
  requireCondition(match !== null);
  const coefficients = match[1].split(tex`,\,`).map(Number);
  const budget = Number(match[2]);
  requireCondition(
    [2, 3].includes(coefficients.length) &&
      coefficients.every((value) => value !== 0 && Math.abs(value) <= 20) &&
      budget >= 2 &&
      budget <= 7 &&
      content === budgetPrompt(coefficients, budget),
  );
  return { coefficients, budget };
}

const reconstructDegreesFromTotal: ReasoningFamily = {
  id: "reasoning-m1-lower-linear-meaning-degrees-from-factor-budget",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "문자 인수의 총개수로 가능한 다항식의 차수 찾기",
  insight:
    "한 항에 곱해진 문자의 수가 그 항의 차수이다. 차수가 서로 다른 항의 수와 문자 인수 총개수의 제한을 함께 이용해 가능한 최고차수를 구하고 예로 확인한다.",
  cases: [2, 3, 4, 5].flatMap((base) =>
    (
      [
        [2, 2],
        [2, 3],
        [2, 4],
        [3, 3],
        [3, 4],
        [3, 5],
      ] as const
    ).map(([count, budget]) => {
      const coefficients =
        count === 2 ? [-base, base + 2] : [base + 1, -base, base + 3];
      const minimum = count - 1;
      const reserved = count === 2 ? 0 : 1;
      const highest = budget - reserved;
      const orders = range(minimum, highest);
      const found = budgetAnswer(coefficients, orders);
      const low =
        count === 2
          ? "낮은 차수의 항을 상수항으로 쓰면, 그 항의 차수는 $0$이다."
          : "가장 높은 차수의 항을 제외한 두 항은 차수가 서로 다르므로, 두 차수의 합은 적어도 $0+1=1$이다.";
      const examples = orders
        .map(
          (order) =>
            tex`$${orderedExample(coefficients, order)}$의 차수는 $${order}$이고, 각 항의 차수의 합은 $${reserved}+${order}=${reserved + order}$이다.`,
        )
        .join(" ");
      return {
        parameters: { coefficients, budget },
        branch:
          minimum === 1
            ? "일차식과 더 높은 차수의 식이 모두 가능함"
            : "항의 수가 많아서 일차식이 불가능함",
        content: budgetPrompt(coefficients, budget),
        ...response(
          found,
          "한 항에서 문자가 곱해진 횟수가 그 항의 차수이다. 계수가 모두 영이 아니므로, 기록된 계수에 해당하는 항이 모두 남는다.",
          mark(
            tex`계수를 세면 항은 $${count}$개이다. 이 항들의 차수는 서로 다른 음이 아닌 정수이다. 이를 작은 수부터 쓰면 가장 작은 차수는 $0$ 이상이고, 그다음부터는 적어도 $1$씩 커진다. 따라서 가장 높은 차수는 $${minimum}$ 이상이다.`,
            "항의 개수와 차수가 서로 다르다는 조건을 이용해 가장 낮은 최고차수를 구했다.",
            "가장 낮은 차수부터 가능한 차수를 직접 써서 가장 낮은 최고차수를 구해도 된다.",
            "차수가 서로 다른 조건을 빠뜨리거나 상수항에도 문자 인수가 있다고 보았다.",
          ),
          mark(
            tex`${low} 나머지 항들에 필요한 문자 인수는 최소 $${reserved}$개이므로, 최고차항에 쓸 수 있는 문자 인수는 최대 $${budget}-${reserved}=${highest}$개이다.`,
            "최고차항 이외의 항들에 필요한 문자 인수 수와 전체 제한 중 하나를 바르게 적용했다.",
            "후보 차수를 고른 뒤 다른 항의 가장 낮은 차수를 더하여 허용 범위를 확인해도 된다.",
            "문자 인수의 전체 제한을 최고차수로 그대로 쓰고 나머지 항에 필요한 인수를 고려하지 않았다.",
          ),
          mark(
            tex`${examples} 각 식의 낮은 차수부터 읽은 계수는 모두 ${numberList(coefficients)}이고, 문자 인수 총개수는 제한 이하이다. ${minimum === 1 ? "차수가 $1$인 예가 있으므로 일차식도 가능하다." : "가장 낮게 잡아도 차수가 $2$이므로 일차식은 불가능하다."}`,
            "가능한 차수 하나의 예를 적고 그 차수가 맞음을 확인했으나 다른 후보나 일차식 여부를 모두 설명하지 않았다.",
            "기록된 계수 순서와 제한을 만족하는 다른 예도 인정한다.",
            "예의 최고차항만 확인하고 나머지 항의 차수 또는 기록된 계수 순서를 어겼다.",
          ),
          found,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { coefficients, budget } = readBudget(content);
    const admitted = new Set<number>();
    for (const largest of range(1, budget)) {
      for (const first of range(0, largest - 1)) {
        if (coefficients.length === 2 && first + largest <= budget)
          admitted.add(largest);
        if (coefficients.length === 3) {
          for (const middle of range(first + 1, largest - 1)) {
            if (first + middle + largest <= budget) admitted.add(largest);
          }
        }
      }
    }
    return budgetAnswer(coefficients, [...admitted]);
  },
  methodEvidence(content) {
    readBudget(content);
    return [
      ["항은", "서로 다른 음이 아닌 정수", "가장 높은 차수는"],
      ["최고차항에 쓸 수 있는 문자 인수"],
      ["낮은 차수부터 읽은 계수", "문자 인수 총개수"],
    ];
  },
};

const labels = ["A", "B", "C", "D", "E"] as const;
type Status = {
  label: string;
  degree: number;
  linear: Term | undefined;
  constant: number | undefined;
};

function groupRows(expressions: readonly string[]) {
  return expressions
    .map(
      (expr, i) => tex`식 $\mathrm{${labels[i]}}$에 적힌 내용은 $${expr}$이다.`,
    )
    .join("\n");
}

function rulesPrompt(expressions: readonly string[]) {
  return tex`두 학생이 다항식에서 계수가 $0$인 항을 빼고, 남은 항을 기준으로 일차식을 판정하는 규칙을 각각 만들었다.
가의 규칙은 차수가 $2$ 이상인 항이 없으면 일차식이라고 판정하는 것이다. 나의 규칙은 일차항이 있으면 일차식이라고 판정하는 것이다.
다음 식의 문자는 모두 $x$이고, 각 식에서 차수가 같은 항은 이미 하나로 정리되어 있다.
${groupRows(expressions)}
실제로 일차식인 식을 모두 고르고 각각 $x$의 계수와 상수항을 쓰시오. 일차식이 아닌 식 중에서 가와 나의 규칙이 일차식이라고 잘못 판정하는 식을 각각 모두 찾고, 일차식인지 정확히 판정하는 조건을 설명하시오.`;
}

function statusOf(label: string, terms: readonly Term[]): Status {
  const visible = terms.filter(([, numerator]) => numerator !== 0);
  requireCondition(visible.length > 0);
  return {
    label,
    degree: Math.max(...visible.map(([degree]) => degree)),
    linear: visible.find(([degree]) => degree === 1),
    constant: visible.find(([degree]) => degree === 0)?.[1],
  };
}

function labelList(statuses: readonly Status[]) {
  return statuses.map(({ label }) => tex`$\mathrm{${label}}$`).join(", ");
}

function actualLinears(statuses: readonly Status[]) {
  return statuses.filter(({ degree }) => degree === 1);
}

function falsePositives(statuses: readonly Status[]) {
  return [
    statuses.filter(({ degree }) => degree === 0),
    statuses.filter(({ degree, linear }) => degree > 1 && linear !== undefined),
  ] as const;
}

function linearDescription(status: Status) {
  requireCondition(status.linear !== undefined && status.degree === 1);
  const [, numerator, denominator = 1] = status.linear;
  return tex`식 $\mathrm{${status.label}}$에서 $x$의 계수는 $${fraction(numerator, denominator)}$${status.constant === undefined ? "이고 상수항은 없다." : tex`이고 상수항은 $${status.constant}$이다.`}`;
}

const exactRule = "일차항이 남고 차수가 그보다 높은 항이 없어야 일차식이다.";

function rulesAnswer(statuses: readonly Status[]) {
  const linears = actualLinears(statuses);
  const [forA, forB] = falsePositives(statuses);
  return tex`일차식은 ${labelList(linears)}이다. ${linears.map(linearDescription).join(" ")} 가의 규칙에서 잘못 판정한 식은 ${labelList(forA)}이고 나의 규칙에서는 ${labelList(forB)}이다. ${exactRule}`;
}

function parseExpression(expr: string): Term[] {
  const pieces = expr.match(/[+-]?[^+-]+/g) ?? [];
  requireCondition(pieces.length > 0 && pieces.join("") === expr);
  const terms = pieces.map((piece): Term => {
    const sign = piece.startsWith("-") ? -1 : 1;
    const body = piece.replace(/^[+-]/, "");
    const fractional = /^\\frac\{([^{}]+)\}\{(\d+)\}$/.exec(body);
    const core = fractional ? fractional[1] : body;
    const term = /^(\d*)(x(?:\^\{(\d+)\})?)?$/.exec(core);
    requireCondition(term !== null && Boolean(term[1] || term[2]));
    const degree = term[2] ? Number(term[3] ?? 1) : 0;
    const denominator = fractional ? Number(fractional[2]) : 1;
    requireCondition(
      (!term[2] || degree > 0) &&
        denominator > 0 &&
        (degree > 0 || denominator === 1),
    );
    return [degree, sign * Number(term[1] || 1), denominator];
  });
  requireCondition(
    new Set(terms.map(([degree]) => degree)).size === terms.length,
  );
  return terms;
}

function readRules(content: string) {
  const records = [
    ...content.matchAll(
      /식 \$\\mathrm\{([A-E])\}\$에 적힌 내용은 \$([^$]+)\$이다\./g,
    ),
  ];
  requireCondition(
    records.length === labels.length &&
      records.every(([, label], i) => label === labels[i]),
  );
  const expressions = records.map(([, , expr]) => expr);
  requireCondition(content === rulesPrompt(expressions));
  return expressions;
}

const repairPartialRules: ReasoningFamily = {
  id: "reasoning-m1-lower-linear-meaning-repair-partial-rules",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "두 일차식 판정 규칙의 반례를 찾아 고치기",
  insight:
    "상수식에는 높은 차수의 항이 없지만 일차항도 없다. 일차항이 있는 고차식도 있으므로 두 조건이 함께 필요하다. 계수가 영인 항은 두 조건에 모두 영향을 주지 않는다.",
  cases: range(2, 9).flatMap((base) =>
    [0, 1, 2].map((mode) => {
      const plainConstant: readonly Term[] = [
        [1, 0],
        [0, -base],
      ];
      const linearWithZero: readonly Term[] = [
        [2, 0],
        [1, 1, base],
        [0, base + 1],
      ];
      const mixed: readonly Term[] = [
        [3, -base],
        [1, -1],
        [0, base + 2],
      ];
      const highOnly: readonly Term[] = [
        [2, base + 1],
        [0, -base - 1],
      ];
      const extra: readonly Term[] =
        mode === 0
          ? [[1, -1]]
          : mode === 1
            ? [
                [3, 0],
                [0, base + 5],
              ]
            : [
                [2, base + 3],
                [1, 1, base + 1],
              ];
      const all = [plainConstant, linearWithZero, mixed, highOnly, extra];
      const offset = (base + mode) % all.length;
      const ordered = [...all.slice(offset), ...all.slice(0, offset)];
      const expressions = ordered.map((terms) => expression(terms));
      const statuses = ordered.map((terms, i) => statusOf(labels[i], terms));
      const [forA, forB] = falsePositives(statuses);
      const found = rulesAnswer(statuses);
      return {
        parameters: { expressions },
        branch:
          mode === 0
            ? "두 판정의 반례가 각각 한 개임"
            : mode === 1
              ? "가의 규칙에서만 반례가 두 개임"
              : "나의 규칙에서만 반례가 두 개임",
        content: rulesPrompt(expressions),
        ...response(
          found,
          "항의 차수는 문자가 곱해진 횟수이고, 다항식의 차수는 계수가 영이 아닌 항 중 가장 높은 차수이다.",
          mark(
            tex`계수가 $0$인 항을 빼고 각 식의 최고차수를 읽으면 ${statuses.map(({ label, degree }) => tex`$\mathrm{${label}}$는 $${degree}$차`).join(", ")}이다. 차수가 $1$인 식은 ${labelList(actualLinears(statuses))}이다. ${actualLinears(statuses).map(linearDescription).join(" ")}`,
            "일차식을 바르게 골랐으나 계수와 상수항 중 일부만 바르게 읽었다.",
            "각 식에서 실제 남는 항과 그 차수를 차례로 적어 일차식을 구별해도 된다.",
            "계수가 $0$이라 사라진 항의 차수까지 판단에 포함했다.",
          ),
          mark(
            tex`가의 규칙은 상수식 ${labelList(forA)}도 일차식이라고 판정한다. 이 식들에는 차수가 $2$ 이상인 항이 없지만 일차항도 없어 일차식이 아니다. 나의 규칙은 ${labelList(forB)}도 일차식이라고 판정한다. 이 식들에는 일차항이 있지만 그보다 높은 차수의 항도 남아 일차식이 아니다.`,
            "두 규칙 중 어느 한 규칙의 반례를 찾고 일차식이 아닌 이유를 설명했다.",
            "표를 만들어 각 식에 가와 나가 각각 표시하는지 확인하고 실제 차수와 비교해도 된다.",
            "판정 규칙이 실제 일차식에도 표시한다는 이유로 그 규칙이 항상 맞다고 결론 내렸다.",
          ),
          mark(
            "차수가 높은 항이 없다는 사실만으로는 최고차수가 일인지 확인할 수 없다. 일차항이 있다는 사실만으로도 최고차수가 일인지는 알 수 없다. 일차항의 계수가 영이 아니어야 하고, 그보다 차수가 높은 항이 남아 있지 않아야 한다. 두 조건을 모두 만족하면 최고차수가 일이므로 일차식이다.",
            "일차항이 남아야 한다는 조건과 더 높은 차수의 항이 없어야 한다는 조건 중 하나를 명시했다.",
            "계수가 영이 아닌 항 중 문자 인수가 가장 많이 곱해진 항의 차수가 일이라고 설명해도 된다.",
            "상수항이 반드시 있어야 일차식이라고 설명했다.",
          ),
          found,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const expressions = readRules(content);
    return rulesAnswer(
      expressions.map((expr, i) => statusOf(labels[i], parseExpression(expr))),
    );
  },
  methodEvidence(content) {
    readRules(content);
    return [
      ["최고차수를 읽으면", "계수는"],
      ["가의 규칙은", "나의 규칙은", "일차식이 아니다"],
      ["두 조건을 모두", "최고차수가 일"],
    ];
  },
};

export const m1LowerLinearMeaning = [
  reconstructDegreesFromTotal,
  repairPartialRules,
];
