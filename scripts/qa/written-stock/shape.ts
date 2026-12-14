import { normalizeTaskText, sha256 } from "@/lib/examStudy/identity";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { textbookVarietyKeys } from "@/lib/textbook/server/quickCreate/variety";
import { taskRoles } from "./taskRoles";

export type TaskShape = {
  givens: string;
  unknown: string;
  reasoning: string;
};

export type Statement = {
  content: string;
  figureSvg?: string | null;
  figureUrls?: readonly string[];
  choiceFigureIndex?: readonly number[];
};

const responseOnly =
  /(?:구하시오|구하여라|구하세요|답하시오|쓰시오|나타내시오|얼마인가|얼마입니까|설명하시오|고르시오|인가요|입니까)[.!?]?$/u;
const choiceAsData =
  /옳|틀린|알맞|다음\s*중|보기|각각|모두|가능한|어느\s*(것|식)|해당|아닌/u;
const numericOption =
  /^\s*\$?\s*[-+−]?(?:\d+(?:\.\d+)?(?:\s*\/\s*\d+)?|\\(?:[dt]?frac\{[-+]?\d+\}\{\d+\}|sqrt\{\d+\}))\s*\$?\s*(?:cm|mm|m|개|원|명|초|분|점|도|%|°)?\s*$/u;

export function statementKeys(row: Statement) {
  const { question, choices } = parseProblemContent(row.content);
  const responseChoices =
    choices.length > 1 &&
    !choiceAsData.test(question) &&
    choices.every((choice) => numericOption.test(choice));
  const choiceData = responseChoices
    ? []
    : choices.map(normalizeTaskText).sort();
  const prose = normalizeTaskText([question, ...choiceData].join("\n"));
  const keys = textbookVarietyKeys({
    ...row,
    id: "",
    unitId: "",
    familyKey: null,
    // Delimiters preserve conceptual alternatives even when the parser would
    // normally recognize them as answer options.
    content: [question, ...choiceData].join(" ◇ "),
  });
  const [, tokens] = JSON.parse(keys.stemKey) as [string, unknown];
  const stem = sha256(tokens);
  const figure = !!row.figureSvg || !!row.figureUrls?.length;
  // Asset identity helps collapse identical representations for the census.
  // Different assets remain ambiguous during candidate comparison.
  const representation = figure ? sha256(keys.stemKey) : stem;
  const comparable = prose
    .replace(/\[그림:\d+\]/gu, "")
    .replace(/\\[dt]frac\b/gu, "\\frac")
    .replace(/\d+(?:\.\d+)?/gu, "#")
    .replace(responseOnly, "")
    .replace(/[\s$`.,!?]/gu, "");
  // Fold common typesetting and response language while keeping the displayed
  // relation, inequality direction, variable positions and conceptual choices.
  const core = prose.replace(
    /(?:[.!?]\s*|,\s*|\s+)(?:(?:그|풀이|계산|구한)\s*)?(?:과정|이유|근거)(?:를|을)\s*(?:쓰시오|설명하시오|설명하세요|쓰세요)[.!?]?$/u,
    "",
  );
  const structure = sha256(
    core
      .replace(/\\(?:mathrm|mathbf|mathit)\{([A-Za-z]+)\}/gu, "$1")
      .replace(/\\[dt]frac\b/gu, "\\frac")
      .replace(/\\(?:leq?|geq?)\b/gu, (m) => (m.startsWith("\\l") ? "≤" : "≥"))
      .replace(/\\longleftrightarrow|\\leftrightarrow/gu, "↔")
      .replace(/대하여|대해/gu, "대해")
      .replace(/구하시오|구하세요|구하여라|구해라|구해 봐/gu, "구함")
      .replace(/설명하시오|설명하세요|설명해 봐|설명하여라/gu, "설명함")
      .replace(
        /\^\s*(?:\{\s*(-?\d+)\s*\}|(-?\d+))|\d+(?:\.\d+)?/gu,
        (_, brace: string | undefined, bare: string | undefined) =>
          brace !== undefined || bare !== undefined ? `^${brace ?? bare}` : "#",
      )
      .replace(/[\s$`.,!?]/gu, ""),
  );
  const grams = new Set<string>();
  for (let i = 0; i < comparable.length - 2; i++)
    grams.add(comparable.slice(i, i + 3));
  return {
    stem,
    figure,
    representation,
    comparable,
    structure,
    grams,
    roles: taskRoles(prose),
  };
}

export type StatementKeys = ReturnType<typeof statementKeys>;
export type CueGroups = readonly [
  readonly RegExp[],
  readonly RegExp[],
  readonly RegExp[],
];

export function matchesTaskShape(cues: CueGroups, content: string) {
  return cues.every((axis) => axis.every((cue) => cue.test(content)));
}

export function similarity(a: StatementKeys, b: StatementKeys) {
  if (a.comparable === b.comparable) return 1;
  if (!a.grams.size || !b.grams.size) return 0;
  const [small, large] =
    a.grams.size < b.grams.size ? [a.grams, b.grams] : [b.grams, a.grams];
  if ((2 * small.size) / (small.size + large.size) < 0.78) return 0;
  let common = 0;
  for (const gram of small) if (large.has(gram)) common++;
  return (2 * common) / (a.grams.size + b.grams.size);
}

export function possibleRepeat(a: StatementKeys, b: StatementKeys) {
  if (a.stem === b.stem || a.structure === b.structure)
    return a.figure || b.figure ? "diagram-review" : "numeric-stem";
  if (a.roles.some((role) => b.roles.includes(role)))
    return "task-shape-review";
  // This is a review cue only. Even a very similar sentence can move a
  // variable to a different known/unknown role or give different choices.
  return similarity(a, b) >= 0.78 ? "similar-wording" : null;
}
