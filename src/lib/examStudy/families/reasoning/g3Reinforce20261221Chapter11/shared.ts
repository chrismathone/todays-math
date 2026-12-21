import { written } from "../foundations/shared";
import { proof, requireCondition, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export { mark, only, range, requireCondition } from "../lessons/shared";

export const prefix = "reasoning-g3-r20261221-ch11-";
export const p = {
  place: "E12-N01.t05",
  compare: "E12-N01.t04",
  split: "E12-N01.t07",
  story: "E12-N02.t01",
  group: "E12-N02.t02",
  inverse: "E12-N02.t03",
  three: "E12-N02.t04",
  same: "E12-R02.t02",
  count: "E12-D01.t02",
  carry: "e3-1-1-1-c3",
  chain: "e3-1-1-2-c1",
  borrow: "e3-1-1-3-c3",
} as const;

const sections = [
  "1-1-1 받아올림이 없는, 한 번 있는 (세 자리 수)+(세 자리 수)",
  "1-1-2 받아올림이 두 번, 세 번 있는 (세 자리 수)+(세 자리 수)",
  "1-1-3 받아내림이 없는, 한 번 있는 (세 자리 수)-(세 자리 수)",
  "1-1-4 받아내림이 두 번 있는 (세 자리 수)-(세 자리 수)",
] as const;

export const m = (n: number | string) => `$${n}$`;
export const eq = (left: number | string, right: number) =>
  m(`${left}=${right}`);
export const list = (ns: readonly number[]) => ns.map(m).join(", ");
export const units = (n: number) => n % 10;
export const tens = (n: number) => Math.floor(n / 10) % 10;
export const hundreds = (n: number) => Math.floor(n / 100) % 10;

// Read all visible givens again. The checker never receives case parameters.
function printedForm(prompt: string) {
  const neutral = (s: string) =>
    s.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = neutral(prompt).split("@");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,3})") +
      "$",
  );
  const print = (values: readonly number[]) => {
    requireCondition(values.length === parts.length - 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  };
  return {
    print,
    parse(content: string) {
      const match = pattern.exec(neutral(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      return values;
    },
  };
}

export function family<const G extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly G[];
  answer(values: readonly number[]): string;
  explain(values: G): [readonly number[], MethodMark, MethodMark, MethodMark];
  check(values: G): [readonly number[], string, string, string];
}): ReasoningFamily {
  const { key, lesson, prompt, editions, answer, explain, check, ...metadata } =
    config;
  const form = printedForm(prompt);
  return written({
    ...metadata,
    id: prefix + key,
    grade: "초3",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const [result, ...marks] = explain(values);
      const solution = response(answer(result), ...marks);
      return {
        parameters: { values: [...values] },
        branch: key,
        content: form.print(values),
        ...solution,
        steps: solution.steps.flatMap((step) => step.split(/(?<=\.) /)),
      };
    }),
    inspect(content) {
      const values = form.parse(content) as unknown as G;
      const [result, ...facts] = check(values);
      return proof(answer(result), ...facts);
    },
  });
}

// Modulo comparisons count crossings independently of column-by-column prose.
export const carries = (a: number, b: number) =>
  [10, 100, 1000].filter((base) => (a % base) + (b % base) >= base).length;
export const borrows = (a: number, b: number) =>
  [10, 100].filter((base) => a % base < b % base).length;

export function addColumns(a: number, b: number) {
  const u = units(a) + units(b);
  const t = tens(a) + tens(b) + Math.floor(u / 10);
  const h = hundreds(a) + hundreds(b) + Math.floor(t / 10);
  const phrase = (
    name: string,
    x: number,
    y: number,
    incoming: number,
    total: number,
  ) =>
    `${name}는 ${eq(`${x}+${y}${incoming ? "+1" : ""}`, total)}${total >= 10 ? `이므로 ${m(total - 10)}을 쓰고 윗자리로 하나 올린다` : "이므로 그대로 쓴다"}.`;
  return [
    phrase("일의 자리", units(a), units(b), 0, u),
    phrase("십의 자리", tens(a), tens(b), Math.floor(u / 10), t),
    phrase("백의 자리", hundreds(a), hundreds(b), Math.floor(t / 10), h),
  ].join(" ");
}

export function subtractColumns(a: number, b: number) {
  const u = Number(units(a) < units(b));
  const t = Number(tens(a) - u < tens(b));
  const unitStock = units(a) + 10 * u;
  const tenStock = tens(a) - u + 10 * t;
  const hundredStock = hundreds(a) - t;
  return [
    u && t && tens(a) === 0
      ? "십 묶음이 비어 있으므로 백 묶음 하나를 십 묶음 열 개로 풀고, 그중 하나를 낱개 열 개로 푼다."
      : [
          u ? "십 묶음 하나를 낱개 열 개로 푼다." : "",
          t ? "백 묶음 하나를 십 묶음 열 개로 푼다." : "",
        ]
          .filter(Boolean)
          .join(" "),
    `낱개는 ${eq(`${unitStock}-${units(b)}`, unitStock - units(b))}개, 십 묶음은 ${eq(`${tenStock}-${tens(b)}`, tenStock - tens(b))}개, 백 묶음은 ${eq(`${hundredStock}-${hundreds(b)}`, hundredStock - hundreds(b))}개 남는다.`,
  ]
    .filter(Boolean)
    .join(" ");
}
