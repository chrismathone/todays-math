import { normalizeTaskText, sha256 } from "@/lib/examStudy/identity";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { textbookVarietyKeys } from "@/lib/textbook/server/quickCreate/variety";

type Row = Parameters<typeof textbookVarietyKeys>[0];

// A scalar may be typeset as a decimal, fraction, radical, multiple of π,
// or include a unit. A relation, expression in an unknown, pair of values,
// or statement has mathematical content that the stem alone can omit.
const scalar =
  /^(?:[+\-−]?)(?:\d+(?:[.,]\d+)?(?:\/\d+)?|\\(?:[dt]?frac)\{[+\-−]?\d+\}\{[+\-−]?\d+\}|(?:\d+)?(?:\\sqrt\{\d+\}|\\pi|π))(?:개|명|번|가지|원|도|초|분|시간|[cmk]?m(?:\^\{?[23]\}?|[²³])?|g|kg|L|mL|°|\^\{?\\circ\}?|\\circ|\\%|%)?$/u;

const compact = (text: string) =>
  normalizeTaskText(text)
    .replace(/\\(?:mathrm|text|textnormal|textrm)\{([^{}]*)\}/g, "$1")
    .replaceAll("$", "")
    .replace(/[\s~]/g, "");

export function choiceRole(question: string, choices: readonly string[]) {
  if (!choices.length) return "none";
  if (
    choices.every((choice) => scalar.test(compact(choice))) &&
    !/(?:다음|아래|보기|선택지)(?:의|에서)?\s*(?:수|값|자연수|정수|유리수|실수|분수|소수|항목|중)|나열된|(?:옳은|바른|틀린|옳지 않은)\s*(?:것|수)(?:은|을)|(?:어느|어떤)\s*수가/.test(
      question,
    )
  )
    return "numeric-packaging";
  return "material-conditions";
}

// This additional key is intentionally stricter than the picker when only
// coefficients, numeric values, option order, or math layout change.
// Preserve powers and root degrees, relations, operations and unknowns.
function condition(text: string) {
  const laidOut = text
    .replace(
      /\\(?:leq?|geq?|neq?)\b|[≤≥≠−]/g,
      (operator) =>
        ({
          "\\le": "≤",
          "\\leq": "≤",
          "\\ge": "≥",
          "\\geq": "≥",
          "\\ne": "≠",
          "\\neq": "≠",
          "−": "-",
        })[operator] ?? operator,
    )
    .replace(/\\times\b/g, "×")
    .replace(/\\div\b/g, "÷");
  return compact(laidOut)
    .replace(/\\(?:[dt]?frac)\{([+\-−]?\d+)\}\{([+\-−]?\d+)\}/g, "$1/$2")
    .replace(/\\[dt]frac\b/g, "\\frac")
    .replace(
      /(\d)(가|를|는|와)/g,
      (_, n, particle: string) =>
        n + { 가: "이", 를: "을", 는: "은", 와: "과" }[particle],
    )
    .replace(/\^\{(-?\d+)\}/g, "^$1")
    .replace(/\d+(?:\.\d+)?\^[-+]?\d+/g, "#^#")
    .replace(
      /\^[-+]?\d+|\\sqrt\[\d+\]|\d+(?:차(?=원|식|항|함수|방정식|부등식))|\d+(?:\.\d+)?/g,
      (token) => (/^\d/.test(token) && !token.endsWith("차") ? "#" : token),
    )
    .replace(/[.?!。？！]+$/, "");
}

export function stockKeys(row: Row) {
  const { familyId, stemKey } = textbookVarietyKeys(row);
  const { question, choices } = parseProblemContent(row.content);
  const role = row.choiceFigureIndex?.length
    ? "material-conditions"
    : choiceRole(question, choices);
  return {
    role,
    family: sha256(familyId),
    textbookStem: sha256(stemKey),
    conditions: sha256([
      row.unitId,
      condition(question),
      role === "material-conditions" ? choices.map(condition).sort() : [],
    ]),
  };
}

export type StockKeys = ReturnType<typeof stockKeys>;

/** A second comparison for the review pool. Numeric signs and decimal
 * spelling can vary between two implementations of the same printed task. */
export function numericOnlyKey(
  unitId: string,
  question: string,
  choices: readonly string[],
  role = choiceRole(question, choices),
) {
  const skeleton = (text: string) =>
    condition(text)
      .replace(/[+-]#/g, "#")
      .replace(/[−‐‑–]#/gu, "#");
  return sha256([
    unitId,
    skeleton(question),
    role === "material-conditions" ? choices.map(skeleton).sort() : [],
  ]);
}
