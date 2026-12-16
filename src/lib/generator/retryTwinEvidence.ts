import type { RetryTwinMode } from "@/contracts/retry.contract";
import { numericOnlyKey } from "@/lib/examStudy/choiceStock/keys";
import { normalizeTaskText } from "@/lib/examStudy/identity";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { parseQuestionExternalId } from "@/lib/problem/questionPairProof";
import {
  formKey,
  linearOf,
  solutionOf,
  type Term,
} from "@/lib/stepwise/equation";
import { solvePath } from "@/lib/stepwise/generate";
import { rat, ratEq, type Rat } from "@/lib/stepwise/rational";
import { readEquation } from "@/lib/stepwise/readEquation";

import type { RetryCandidate } from "./planRetry";

/** A recorded engine identity independently confirms the stored raw family. */
export function retryEngineFamily(row: RetryCandidate): string | null {
  if (row.source !== "manual" || row.originProblemId !== null) return null;
  const key = parseQuestionExternalId(row.externalId ?? null);
  if (!key || key.questionType !== row.questionType) return null;
  const [engine, first, , section, form] = key.tuple;
  const family =
    engine === "engine-elem"
      ? ["elem:" + first, section, form].join("|")
      : "mid:" + first;
  return row.familyKey === family ? family : null;
}

const equationFrame =
  /^(?:(?:등식의성질을이용하여)?(?:다음)?(?:일차)?방정식을(?:푸시오|풀어라|풀어보시오|풀어x의값을구하시오)@|(?:다음)?(?:일차)?방정식@의해(?:는|를구하시오)|@의해(?:는|를구하시오)|(?:일차)?방정식의해를구하시오@)$/u;
const calculationFrame =
  /^(?:(?:다음(?:식을|을)?계산하시오|다음(?:식의)?값을구하시오)@|(?:다음식)?@(?:의값(?:은|을구하시오)|을계산(?:하시오|하면|한값은)|를계산(?:하시오|하면|한값은)))$/u;

type ParsedTask = {
  method: string;
  topology: string;
  identity: string;
  answer: Rat;
};

function termTopology(term: Term): string {
  return term.k === "g"
    ? "(" + term.t.map(termTopology).sort().join("") + ")"
    : term.k;
}

function hasMeaningfulTerms(side: readonly Term[]): boolean {
  return side.every((term) => {
    if (term.k === "n") return term.v.n !== 0 || side.length === 1;
    if (term.k === "x") return term.c.n !== 0;
    return (
      term.m.n !== 0 &&
      term.m.n !== 1 &&
      term.t.length >= 2 &&
      term.t.every((child) => child.k !== "g") &&
      hasMeaningfulTerms(term.t)
    );
  });
}

function linearTask(math: string): ParsedTask | null {
  if (!/^[\d\sx()+\-=]+$/.test(math)) return null;
  const parsed = readEquation(math);
  if (!parsed) return null;
  const { equation } = parsed;
  if (
    !hasMeaningfulTerms(equation.l) ||
    !hasMeaningfulTerms(equation.r) ||
    !linearOf(equation.l).a.n
  )
    return null;
  const solution = solutionOf(equation);
  if (solution.kind !== "one") return null;
  const steps = solvePath(equation).map((step) => step.kind);
  if (!steps.length) return null;
  return {
    method: ["linear", ...steps].join(":"),
    topology: [equation.l, equation.r]
      .map((side) => side.map(termTopology).sort().join(""))
      .sort()
      .join("="),
    identity: formKey(equation),
    answer: solution.x,
  };
}

function calculationTask(math: string): ParsedTask | null {
  const expression = math
    .replace(/\\(?:times|cdot)\b|[×·]/g, "*")
    .replace(/\\div\b|÷/g, "/")
    .replace(/\s/g, "");
  if (!/^[1-9]\d{0,3}(?:[+*/-][1-9]\d{0,3}){1,2}$/.test(expression))
    return null;
  const operators = expression.match(/[+*/-]/g)!;
  const op = operators[0]!;
  // Repeated sums/products have a single method. Mixed precedence and
  // noncommutative chains need separate proof.
  if (
    operators.length > 1 &&
    ((op !== "+" && op !== "*") || operators[1] !== op)
  )
    return null;
  const values = expression.split(op).map(Number);
  if (op === "*" && values.includes(1)) return null;
  const [a, b] = values;
  const result =
    op === "+"
      ? rat(values.reduce((sum, n) => sum + n))
      : op === "*"
        ? rat(values.reduce((product, n) => product * n))
        : op === "-"
          ? rat(a - b)
          : rat(a, b);
  return {
    method: "calculation:" + op,
    topology: String(values.length),
    identity: (op === "+" || op === "*"
      ? values.sort((x, y) => x - y)
      : values
    ).join(op),
    answer: result,
  };
}

function scalarAnswer(text: string, linear: boolean): Rat | null {
  if (/\d\s+\d/.test(text)) return null;
  const s = text
    .trim()
    .replace(/^\$([^$]+)\$$/, "$1")
    .replace(/[−–]/g, "-")
    .replace(/\s/g, "");
  const value = linear ? s.replace(/^x=/, "") : s;
  if (/^[+-]?\d{1,9}$/.test(value)) return rat(Number(value));
  const fraction =
    /^([+-]?)\\(?:[dt]?frac)\{([+-]?\d{1,9})\}\{(\d{1,9})\}$/.exec(value);
  if (!fraction || !Number(fraction[3])) return null;
  return rat(
    (fraction[1] === "-" ? -1 : 1) * Number(fraction[2]),
    Number(fraction[3]),
  );
}

function verifiedAnswer(
  row: RetryCandidate,
  choices: string[],
  task: ParsedTask,
) {
  const linear = task.method.startsWith("linear:");
  const saved = row.answer?.trim() ?? "";
  if (row.questionType !== "객관식") {
    if (
      choices.length ||
      (row.questionType !== "단답형" && row.questionType !== "서술형")
    )
      return false;
    const answer = scalarAnswer(saved, linear);
    return answer !== null && ratEq(answer, task.answer);
  }
  if (choices.length < 2 || !/^[①-⑩]$/.test(saved)) return false;
  const index = saved.charCodeAt(0) - "①".charCodeAt(0);
  const values = choices.map((choice) => scalarAnswer(choice, linear));
  return (
    values.length ===
      new Set(values.map((value) => value && [value.n, value.d].join("/")))
        .size &&
    values.every(
      (value, i) =>
        value !== null && ratEq(value, task.answer) === (i === index),
    ) &&
    index < values.length
  );
}

export function retryTwinEvidence(row: RetryCandidate) {
  if (
    !row.content ||
    row.content.length > 2000 ||
    row.figureSvg ||
    row.figureUrls?.length ||
    row.choiceFigureIndex?.some((index) => index !== 0)
  )
    return null;
  const { question, choices } = parseProblemContent(row.content);
  const spans = [...question.matchAll(/\$([^$\n]+)\$/g)];
  if (spans.length !== 1) return null;
  const [span, rawMath] = spans[0]!;
  // A separated digit sequence is ambiguous. Keep the rest of the given
  // math explicit until its operation tree and answer have been checked.
  if (/\d\s+\d/.test(rawMath)) return null;
  const math = rawMath
    .replace(/\\(?:left|right|bigl|bigr)(?=[()[\]])/g, "")
    .replace(/[−–]/g, "-")
    .trim();
  const frame = normalizeTaskText(question.replace(span, "@"));
  const compactFrame = frame.replace(/[\s.?!]/g, "");
  const task = equationFrame.test(compactFrame)
    ? linearTask(math)
    : calculationFrame.test(compactFrame)
      ? calculationTask(math)
      : null;
  if (!task || !verifiedAnswer(row, choices, task)) return null;

  return {
    ...task,
    identity: JSON.stringify([task.method.split(":")[0], task.identity]),
    exactTemplate: [frame, math.replace(/\s/g, "").replace(/\d+/g, "#")].join(
      "\n",
    ),
    // A broader collision guard, used only to reject method candidates. The
    // stock key can discard signs and some powers, so equality proves neither mode.
    numericSiblingKey: numericOnlyKey(
      row.unitId,
      question,
      [],
      "numeric-packaging",
    ),
  };
}

type Evidence = NonNullable<ReturnType<typeof retryTwinEvidence>>;

export function matchesRetryTwin(
  mode: RetryTwinMode,
  a: Evidence,
  b: Evidence,
) {
  if (a.method !== b.method || a.identity === b.identity) return false;
  if (mode === "numbers") return a.exactTemplate === b.exactTemplate;
  return (
    a.topology !== b.topology && a.numericSiblingKey !== b.numericSiblingKey
  );
}
