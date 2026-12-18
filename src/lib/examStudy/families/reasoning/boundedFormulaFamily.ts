import {
  abs,
  add,
  divide,
  fractionText,
  gcd,
  multiply,
  negate,
  rational,
  type Rational,
} from "@/lib/arithmetic-v2/families/middle/exact";
import type { MethodMark, ReasoningFamily } from "./types";

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
const VALUE_LIMIT = ONE << BigInt(96);
const PRINTED_LIMIT = BigInt(1_000_000);
const DOMAIN_WIDTH_LIMIT = BigInt(9999);
const EXPONENT_LIMIT = BigInt(6);

type Arithmetic = "+" | "-" | "*" | "/" | "//" | "%" | "**";
type Comparison = "<" | "<=" | ">" | ">=" | "==" | "!=";
type Formula =
  | readonly ["int" | "var", string]
  | readonly ["arithmetic", Arithmetic, Formula, Formula]
  | readonly ["compare", readonly Comparison[], readonly Formula[]]
  | readonly ["and" | "or", readonly Formula[]]
  | readonly ["neg" | "pos" | "not", Formula]
  | readonly ["call", "abs" | "sqrt" | "gcd" | "lcm", readonly Formula[]];
type Reduction =
  | "value"
  | "min"
  | "max"
  | "count"
  | "distinct_count"
  | "sum_distinct"
  | "values";
type Edition = {
  values: readonly number[];
  answer: readonly string[];
  branch: string;
  steps: readonly string[];
  methods: readonly [MethodMark, MethodMark, MethodMark];
};
export type BoundedFormulaBlueprint = {
  id: string;
  grade: "중1" | "중2";
  section: string;
  difficulty: "심화중" | "심화상";
  title: string;
  insight: string;
  prerequisites: readonly string[];
  template: string;
  parameters: readonly string[];
  domains: ReadonlyArray<{ name: string; low: Formula; high: Formula }>;
  conditions: readonly Formula[];
  score: Formula;
  reduction: Reduction;
  editions: readonly Edition[];
  /**
   * Drop point tags such as `($2$점)` that only repeat the points the rubric
   * slot already prints (2 for full, 1 for partial). Opt-in per family: the
   * mark text is part of the stored solution, so turning it on changes the
   * family version and the solution a re-adoption would write.
   */
  normalizePointTags?: true;
};
type Value = Rational | boolean;
type State = Map<string, Rational>;

function number(value: Value): Rational {
  if (typeof value === "boolean" || value.some((n) => abs(n) >= VALUE_LIMIT))
    throw new Error("유리수 검산 범위를 벗어났습니다.");
  return value;
}
function flag(value: Value): boolean {
  if (typeof value !== "boolean")
    throw new Error("출제 조건은 참과 거짓으로 판정해야 합니다.");
  return value;
}
function integer(value: Value): bigint {
  const [n, d] = number(value);
  if (d !== ONE) throw new Error("정수 범위를 확인해야 합니다.");
  return n;
}
function root(n: bigint): bigint {
  if (n < ZERO) throw new Error("제곱근을 구할 수 없습니다.");
  let lo = ZERO;
  let hi = n + ONE;
  while (lo + ONE < hi) {
    const mid = (lo + hi) / TWO;
    if (mid * mid <= n) lo = mid;
    else hi = mid;
  }
  if (lo * lo !== n) throw new Error("제곱근이 유리수가 아닙니다.");
  return lo;
}
function compare(a: Rational, b: Rational): number {
  const difference = a[0] * b[1] - b[0] * a[1];
  return difference === ZERO ? 0 : difference < ZERO ? -1 : 1;
}
const relations: Record<Comparison, (order: number) => boolean> = {
  "<": (n) => n < 0,
  "<=": (n) => n <= 0,
  ">": (n) => n > 0,
  ">=": (n) => n >= 0,
  "==": (n) => n === 0,
  "!=": (n) => n !== 0,
};
function floor(a: Rational): bigint {
  const [n, d] = a;
  return n / d - (n < ZERO && n % d !== ZERO ? ONE : ZERO);
}
const arithmetic: Record<Arithmetic, (a: Rational, b: Rational) => Rational> = {
  "+": add,
  "-": (a, b) => add(a, negate(b)),
  "*": multiply,
  "/": divide,
  "//": (a, b) => rational(floor(divide(a, b))),
  "%": (a, b) => add(a, negate(multiply(b, rational(floor(divide(a, b)))))),
  "**": (a, b) => {
    const n = integer(b);
    if (abs(n) > EXPONENT_LIMIT)
      throw new Error("지수 검산 범위를 벗어났습니다.");
    return n < ZERO
      ? rational(a[1] ** -n, a[0] ** -n)
      : rational(a[0] ** n, a[1] ** n);
  },
};
function evaluate(formula: Formula, state: State): Value {
  switch (formula[0]) {
    case "int":
      return number(rational(BigInt(formula[1])));
    case "var": {
      const value = state.get(formula[1]);
      if (!value) throw new Error("발문에 없는 값을 참조했습니다.");
      return value;
    }
    case "arithmetic":
      return number(
        arithmetic[formula[1]](
          number(evaluate(formula[2], state)),
          number(evaluate(formula[3], state)),
        ),
      );
    case "compare": {
      const [, operators, values] = formula;
      let left = number(evaluate(values[0]!, state));
      return operators.every((operator, index) => {
        const right = number(evaluate(values[index + 1]!, state));
        const valid = relations[operator](compare(left, right));
        left = right;
        return valid;
      });
    }
    case "and":
      return formula[1].every((item) => flag(evaluate(item, state)));
    case "or":
      return formula[1].some((item) => flag(evaluate(item, state)));
    case "not":
      return !flag(evaluate(formula[1], state));
    case "pos":
      return number(evaluate(formula[1], state));
    case "neg":
      return negate(number(evaluate(formula[1], state)));
    case "call": {
      const [, operation, args] = formula;
      const a = number(evaluate(args[0]!, state));
      if (operation === "abs") return rational(abs(a[0]), a[1]);
      if (operation === "sqrt") return rational(root(a[0]), root(a[1]));
      const x = integer(a);
      const y = integer(evaluate(args[1]!, state));
      const divisor = gcd(x, y);
      return rational(
        operation === "gcd" ? divisor : divisor ? abs(x * y) / divisor : ZERO,
      );
    }
  }
}
function reduce(
  mode: Reduction,
  values: readonly Rational[],
): readonly Rational[] {
  const distinct = [
    ...new Map(values.map((q) => [fractionText(q), q])).values(),
  ].sort(compare);
  switch (mode) {
    case "count":
      return [rational(values.length)];
    case "distinct_count":
      return [rational(distinct.length)];
    case "sum_distinct":
      return [distinct.reduce(add, rational(0))];
    case "values":
      return distinct;
    case "min":
    case "max": {
      const answer = mode === "min" ? distinct[0] : distinct.at(-1);
      if (answer) return [answer];
      break;
    }
    case "value":
      if (distinct.length === 1) return distinct;
      break;
  }
  throw new Error("발문 조건에서 정답을 확정할 수 없습니다.");
}
/**
 * `[[n]]` prints the value as it is. Signed forms keep a printed expression
 * already evaluated, so a template never shows `x+(5)` or `a-(4)`:
 * `[[+n]]` prints a term to add (`+5`, `-2`), `[[-n]]` a term to subtract
 * (`-5`, `+2`) and `[[(n)]]` wraps only a negative value (`5`, `(-2)`).
 * A signed term is never zero; such an edition must be written differently.
 */
const placeholder = /\[\[([+\-(]?)([a-z][a-z0-9]{0,11})(\)?)\]\]/gu;
type Sign = "" | "+" | "-" | "(";
const DIGITS = "(?:[1-9]\\d{0,6})";
const printedPattern: Record<Sign, string> = {
  "": "(-?(?:0|" + DIGITS + "))",
  "+": "([+-]" + DIGITS + ")",
  "-": "([+-]" + DIGITS + ")",
  "(": "(\\(-" + DIGITS + "\\)|0|" + DIGITS + ")",
};
function signOf(match: RegExpMatchArray): Sign {
  const [, sign, , close] = match;
  if ((sign === "(") !== (close === ")"))
    throw new Error("발문 자리 표시의 괄호가 맞지 않습니다.");
  return sign as Sign;
}
export function printSigned(sign: Sign, value: number): string {
  if (!Number.isSafeInteger(value))
    throw new Error("발문에 넣을 값은 정수여야 합니다.");
  if ((sign === "+" || sign === "-") && value === 0)
    throw new Error("부호를 붙여 쓰는 항은 0일 수 없습니다.");
  switch (sign) {
    case "":
      return String(value);
    case "+":
      return value > 0 ? `+${value}` : `-${-value}`;
    case "-":
      return value > 0 ? `-${value}` : `+${-value}`;
    case "(":
      return value < 0 ? `(${value})` : String(value);
  }
}
function readSigned(sign: Sign, text: string): bigint {
  switch (sign) {
    case "":
      return BigInt(text);
    case "+":
      return BigInt(text);
    case "-":
      return -BigInt(text);
    case "(":
      return BigInt(text.replace(/[()]/gu, ""));
  }
}
/**
 * Printed givens must already be evaluated. These shapes are arithmetic a
 * template left for the student: `P_{5-1}`, `\le 20-1`, `x+(5)`, `\times(2)`
 * and a sum or difference with a parenthesized negative after a letter
 * coefficient (`ax+(-5)y`). A deliberate `x-(-2)` stays allowed.
 */
const UNEVALUATED: ReadonlyArray<readonly [string, RegExp]> = [
  ["첨자 속 계산", /_\{\s*\d+\s*[-+]\s*\d+\s*\}/u],
  ["범위 끝의 계산", /(?:\\le|\\ge|<|>)\s*\d+\s*[-+]\s*\d+(?![\d.a-zA-Z\\{(^_])/u],
  ["괄호로 감싼 양수", /(?:[-+]|\\times|\\div|\\cdot)\s*\(\s*\d+(?:\.\d+)?\s*\)/u],
  ["계수 뒤 음수 괄호", /[a-z]\s*[-+]\s*\(\s*-\s*\d+\s*\)\s*[a-z]/u],
];
export function unevaluatedArithmetic(text: string): readonly string[] {
  return UNEVALUATED.flatMap(([name, pattern]) => {
    const hit = pattern.exec(text);
    return hit ? [`${name}: ${hit[0]}`] : [];
  });
}
/**
 * Strip a point tag that repeats the rubric slot's own points. The printed
 * rubric already reads «만점: …» with the slot's points, so «$2$점: …» or
 * «… ($2$점)» says the same number twice. Tags with other numbers, and
 * sentences such as «…쓰면 $1$점이다.», stay: they carry meaning.
 */
export function stripSlotPointTag(text: string, points: number): string {
  const n = `\\$${points}\\$점`;
  const rules = [
    new RegExp(`^\\s*(?:항목\\s*\\$\\d+\\$\\s*)?[(\\[]${n}[)\\]]\\s*:?\\s*`, "u"),
    new RegExp(`^\\s*${n}\\s*:\\s*`, "u"),
    new RegExp(`\\s*[(\\[]${n}[)\\]]\\s*$`, "u"),
  ];
  let out = text;
  for (const rule of rules) out = out.replace(rule, "");
  return out === text || out.trim() === "" ? text : out.trim();
}
function normalizeMethodPointTags(mark: MethodMark): MethodMark {
  return {
    ...mark,
    full: stripSlotPointTag(mark.full, 2),
    partial: stripSlotPointTag(mark.partial, 1),
  };
}
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
function formatAnswer(answers: readonly string[]) {
  if (!answers.length) return "없다";
  return answers
    .map((text) => {
      const [a, b = "1"] = text.split("/");
      return "$" + fractionText(rational(BigInt(a!), BigInt(b)), true) + "$";
    })
    .join(", ");
}
function createPrintedReader(template: string) {
  const fields: string[] = [];
  let pattern = "";
  let end = 0;
  const signs: Sign[] = [];
  for (const match of template.matchAll(placeholder)) {
    const sign = signOf(match);
    pattern += escape(template.slice(end, match.index)) + printedPattern[sign];
    fields.push(match[2]!);
    signs.push(sign);
    end = match.index + match[0].length;
  }
  const printed = new RegExp(
    "^" + pattern + escape(template.slice(end)) + "$",
    "u",
  );
  return (content: string) => {
    const groups = printed.exec(content);
    if (!groups || groups[0] !== content)
      throw new Error("인쇄된 발문의 조건을 확인해야 합니다.");
    const state: State = new Map();
    fields.forEach((field, index) => {
      const value = rational(readSigned(signs[index]!, groups[index + 1]!));
      const previous = state.get(field);
      if (
        abs(value[0]) > PRINTED_LIMIT ||
        (previous && compare(previous, value) !== 0)
      )
        throw new Error("발문에 표시된 값이 다릅니다.");
      state.set(field, value);
    });
    return state;
  };
}

export function createBoundedFormulaFamily(
  blueprint: BoundedFormulaBlueprint,
): ReasoningFamily {
  const fromPrinted = createPrintedReader(blueprint.template);
  return {
    id: blueprint.id,
    grade: blueprint.grade,
    section: blueprint.section,
    difficulty: blueprint.difficulty,
    title: blueprint.title,
    insight: blueprint.insight,
    prerequisites: blueprint.prerequisites,
    directSelectionOnly: true,
    cases: blueprint.editions.map((edition) => {
      const parameters = Object.fromEntries(
        blueprint.parameters.map((p, i) => [p, edition.values[i]!]),
      );
      const content = blueprint.template.replace(
        placeholder,
        (...match: string[]) =>
          printSigned(
            signOf(match as unknown as RegExpMatchArray),
            parameters[match[2]!]!,
          ),
      );
      const unevaluated = unevaluatedArithmetic(content);
      if (unevaluated.length)
        throw new Error(
          `${blueprint.id} 발문에 계산하지 않은 식이 남았습니다(${unevaluated.join(", ")}).`,
        );
      return {
        parameters,
        branch: edition.branch,
        content,
        answer: formatAnswer(edition.answer),
        steps: edition.steps,
        methods: blueprint.normalizePointTags
          ? ([
              normalizeMethodPointTags(edition.methods[0]),
              normalizeMethodPointTags(edition.methods[1]),
              normalizeMethodPointTags(edition.methods[2]),
            ] as const)
          : edition.methods,
      };
    }),
    solve(content, figure) {
      if (figure !== undefined)
        throw new Error("그림 조건 없이 작성한 서술형입니다.");
      const state = fromPrinted(content);
      const results: Rational[] = [];
      let visited = 0;
      let leaves = 0;
      function search(depth: number) {
        if (++visited > 40_000)
          throw new Error("검산할 경우의 수가 너무 큽니다.");
        const domain = blueprint.domains[depth];
        if (!domain) {
          if (++leaves > 10_000)
            throw new Error("검산할 경우의 수가 너무 큽니다.");
          if (blueprint.conditions.every((item) => flag(evaluate(item, state))))
            results.push(number(evaluate(blueprint.score, state)));
          return;
        }
        const lo = integer(evaluate(domain.low, state));
        const hi = integer(evaluate(domain.high, state));
        if (
          abs(lo) > PRINTED_LIMIT ||
          abs(hi) > PRINTED_LIMIT ||
          hi - lo > DOMAIN_WIDTH_LIMIT
        )
          throw new Error("검산의 정수 범위를 벗어났습니다.");
        for (let n = lo; n <= hi; n++) {
          state.set(domain.name, rational(n));
          search(depth + 1);
        }
        state.delete(domain.name);
      }
      search(0);
      return formatAnswer(
        reduce(blueprint.reduction, results).map((value) =>
          fractionText(value),
        ),
      );
    },
  };
}
