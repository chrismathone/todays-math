import katex from "katex";
import type { ReasoningDifficulty } from "@/contracts/difficulty";
import type {
  ExamStudyDraft,
  ExamStudyFamily,
} from "@/contracts/examStudy.contract";
import { deriveStudyMultipleChoice } from "@/lib/examStudy/adapters";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { normalizeTaskText, seedFrom, sha256 } from "@/lib/examStudy/identity";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { classifyFormat } from "@/lib/problem/provenance";
import { deadBackslashHits } from "@/lib/problem/latexIntegrity";
import { withLegacyDistractors } from "./legacyChoices";
import { coordinateGeometryViolation } from "./scope";

export function invalidPrintedMath(part: string) {
  const delimiters = part.match(/(?<!\\)\$/g)?.length ?? 0;
  return delimiters % 2 !== 0 || deadBackslashHits(part).length !== 0;
}

export function selectionKey(
  familyKey: string,
  demand: { key: string } | undefined,
) {
  const source = familyKey.replace(/^legacy:(?=mid:)/, "");
  return demand ? source + ":stock-demand:" + demand.key : source;
}

export function candidateId(
  cellKey: string,
  family: ExamStudyFamily,
  question: string,
  choices: readonly string[],
) {
  return (
    "mcq-stock-" +
    sha256([cellKey, family.id, family.version, question, [...choices].sort()])
  );
}

export function verifyCandidate(
  family: ExamStudyFamily,
  base: ExamStudyDraft,
  seed: number,
  variant: number,
  difficulty: ReasoningDifficulty,
  allowStockDistractors = true,
  allowNativeFigure = false,
) {
  if (allowStockDistractors) base = withLegacyDistractors(family.id, base);
  if (
    coordinateGeometryViolation({
      ...parseProblemContent(base.content),
      solution: base.solution,
      figureKind: base.figureSpec?.kind,
    })
  )
    return;
  const verification = verifyDraft(family, base);
  if (
    !verification.valid ||
    !verification.checks.includes("independent-solution")
  )
    return;
  if (base.difficulty !== difficulty) return;
  if (
    base.figureSpec &&
    (!allowNativeFigure ||
      family.representation !== "figure-required" ||
      base.questionType !== "객관식" ||
      !verification.checks.includes("visual-information"))
  )
    return;
  if (base.questionType === "서술형") return;
  const derived = base.questionType === "단답형";
  if (derived && base.distractors?.length !== 4) return;
  const item = derived
    ? deriveStudyMultipleChoice(
        base,
        family.id,
        seedFrom([seed, variant, "choices"]),
      )
    : base;
  if (
    classifyFormat({ ...item, familyKey: family.id, problemType: "활용" }) !==
    "multiple_choice"
  )
    return;
  const { question, choices } = parseProblemContent(item.content);
  if ([item.content, item.answer, item.solution].some(invalidPrintedMath))
    return;
  if (
    coordinateGeometryViolation({
      question,
      choices,
      solution: item.solution,
      figureKind: item.figureSpec?.kind,
    })
  )
    return;
  const correctChoice =
    choices[CHOICE_MARKS.findIndex((mark) => mark === item.answer)];
  const cleanChoices = choices.map(normalizeTaskText);
  if (
    !correctChoice ||
    choices.length !== 5 ||
    new Set(cleanChoices).size !== 5
  )
    return;
  if (derived) {
    const intended = new Set(
      [base.answer, ...base.distractors!].map(normalizeTaskText),
    );
    if (
      intended.size !== 5 ||
      cleanChoices.some((choice) => !intended.has(choice)) ||
      normalizeTaskText(correctChoice) !== normalizeTaskText(base.answer) ||
      choices.some(
        (answer, i) =>
          CHOICE_MARKS[i] !== item.answer &&
          verifyDraft(family, { ...base, answer }).valid,
      )
    )
      return;
  } else if (
    CHOICE_MARKS.some(
      (answer) =>
        answer !== item.answer &&
        verifyDraft(family, { ...item, answer }).valid,
    )
  ) {
    return;
  }
  for (const [, math] of `${item.content}\n${item.solution}`.matchAll(
    /\$([^$\n]+)\$/g,
  ))
    katex.renderToString(math, { throwOnError: true });
  return {
    item,
    question,
    choices,
    correctChoice,
    verification: verification.checks,
  };
}
