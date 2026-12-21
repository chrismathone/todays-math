import { n } from "@/lib/elementary/format";
import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export { mark, n, only, range, requireCondition };
export const prefix = "reasoning-g3-r20261221-ch22-";
export const quotient = (a: number, b: number) => Math.floor(a / b);
export const tens = (a: number) => quotient(a, 10);
export const ones = (a: number) => a % 10;
export const add = (...terms: number[]) =>
  n(terms.join("+") + "=" + terms.reduce((sum, term) => sum + term, 0));
export const sub = (a: number, b: number) => n(a + "-" + b + "=" + (a - b));
export const mul = (a: number, b: number) => n(a + "\\times" + b + "=" + a * b);
export const div = (a: number, b: number) => n(a + "\\div" + b + "=" + a / b);
export const list = (values: readonly number[]) => values.map(n).join(", ");
export const equality = (a: number, d: number) =>
  n(d + "\\times" + quotient(a, d) + "+" + (a % d) + "=" + a);

export const exactWithoutOpening = (a: number, d: number) =>
  a >= 10 && a <= 99 && tens(a) % d === 0 && ones(a) % d === 0;

export const exactWithOpening = (a: number, d: number) =>
  a >= 10 && a <= 99 && a % d === 0 && tens(a) % d > 0;

export function split(a: number, d: number) {
  return (
    "십 묶음은 " +
    div(tens(a), d) +
    "이므로 한 몫에 " +
    n(tens(a) / d) +
    "묶음씩, 낱개는 " +
    div(ones(a), d) +
    "이므로 " +
    n(ones(a) / d) +
    "개씩 돌아간다. 따라서 한 몫은 " +
    n(a / d) +
    "개이다."
  );
}

export function open(a: number, d: number) {
  const bundles = quotient(tens(a), d);
  const remainder = tens(a) % d;
  const loose = 10 * remainder + ones(a);
  return (
    "십 묶음을 한 몫에 " +
    n(bundles) +
    "개씩 주면 " +
    sub(tens(a), d * bundles) +
    "로 " +
    n(remainder) +
    "묶음이 남는다. 이 묶음을 풀어 처음 낱개와 합하면 " +
    n(remainder + "\\times10+" + ones(a) + "=" + loose) +
    "개이고, " +
    div(loose, d) +
    "로 한 몫의 낱개 수를 구한다. 십 묶음과 낱개를 합치면 " +
    add(10 * bundles, loose / d) +
    "이므로 한 몫은 " +
    n(a / d) +
    "이다."
  );
}

export function long(a: number, d: number) {
  const hundreds = quotient(a, 100);
  const first = quotient(hundreds, d);
  const nextTens = (hundreds % d) * 10 + (tens(a) % 10);
  const second = quotient(nextTens, d);
  const nextOnes = (nextTens % d) * 10 + ones(a);
  const third = quotient(nextOnes, d);
  const rest = nextOnes % d;
  const firstPlace =
    first === 0
      ? "백 묶음이 나누는 수보다 적어 백의 자리에는 몫을 쓰지 않는다. 남는 백 묶음은 "
      : "백 묶음 " +
        n(hundreds) +
        "개를 나누면 " +
        equality(hundreds, d) +
        "이므로 백의 몫은 " +
        n(first) +
        "이고 남는 백 묶음은 ";
  return (
    firstPlace +
    n(hundreds % d) +
    "개이다. 남은 백 묶음을 십 묶음으로 바꾸고 십의 자리 숫자를 내려 " +
    add((hundreds % d) * 10, tens(a) % 10) +
    "개가 된다. " +
    equality(nextTens, d) +
    "로 나누면 십의 몫은 " +
    n(second) +
    (second === 0 && first > 0 ? "을 써서 자리를 지키고" : "이고") +
    ", 남는 십 묶음은 " +
    n(nextTens % d) +
    "개이다. 남은 십 묶음을 낱개로 바꾸고 일의 자리 숫자를 내리면 " +
    add((nextTens % d) * 10, ones(a)) +
    "개이다. " +
    equality(nextOnes, d) +
    "로 나누면 일의 몫은 " +
    n(third) +
    ", 나머지는 " +
    n(rest) +
    "이다. 몫은 " +
    n(quotient(a, d)) +
    "이고, " +
    equality(a, d) +
    "이며 " +
    n(rest + "<" + d) +
    "이므로 나눗셈이 맞다."
  );
}

export const p = {
  share: "e3-1-3-1-c1",
  group: "e3-1-3-1-c7",
  compareHeads: "e3-1-3-1-c8",
  inverse: "e3-1-3-2-c1",
  tens: "e3-1-4-1-c1",
  partialProduct: "e3-2-1-4-c3",
  fullProduct: "e3-2-1-1-c2",
  subtract: "e3-1-1-3-c1",
  noOpen: "e3-2-2-1-c3",
  remainder: "e3-2-2-3-c3",
} as const;

const sections = [
  "2-2-1 내림이 없는 (몇십)÷(몇), (몇십몇)÷(몇)",
  "2-2-2 내림이 있는 (몇십)÷(몇), (몇십몇)÷(몇)",
  "2-2-3 나머지가 있는 (몇십몇)÷(몇)",
  "2-2-4 (세 자리 수)÷(한 자리 수)",
] as const;

type Facts = readonly (string | number)[];
type Evidence = readonly [Facts, Facts, Facts];
type Value = readonly number[];

export function family<const Given extends Value>(definition: {
  key: string;
  lesson: 1 | 2 | 3 | 4;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly Given[];
  answer(result: Value): string;
  explain(values: Given): readonly [Value, MethodMark, MethodMark, MethodMark];
  solve(values: Given): readonly [Value, Evidence];
}) {
  const { key, lesson, prompt, editions, answer, explain, solve, ...metadata } =
    definition;
  const neutral = (text: string) =>
    text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)(?![가-힣])/g, "$~");
  const parts = neutral(prompt).split("@");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,2})") +
      "$",
  );
  const print = (values: Value) => {
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  };
  return written({
    ...metadata,
    id: prefix + key,
    grade: "초3",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const [result, ...methods] = explain(values);
      const solution = response(answer(result), ...methods);
      return {
        parameters: { values: [...values] },
        branch: key,
        content: print(values),
        ...solution,
        steps: solution.steps.flatMap((paragraph) =>
          paragraph.split(/(?<=\.) /),
        ),
      };
    }),
    inspect(content) {
      const match = pattern.exec(neutral(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      const [result, evidence] = solve(values as unknown as Given);
      return proof(answer(result), ...evidence);
    },
  });
}
