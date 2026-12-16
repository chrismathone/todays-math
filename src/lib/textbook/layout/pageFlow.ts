import type { TextbookActivity } from "@/contracts/textbookSemantic.contract";
import type { RenderBlock, RenderSection } from "../render/model";

const independent = new Set<TextbookActivity>([
  "conceptBlankTest",
  "unitIntro",
  "rest",
  "cover",
  "tableOfContents",
  "questionLog",
  "learningGuide",
  "learningPlan",
  "conceptIndex",
  "typeIndex",
]);
const openConcept = new Set<TextbookActivity>([
  "dialogue",
  "concepts",
  "conceptStudy",
]);
const recall = new Set<TextbookActivity>([
  "termRecall",
  "clozeRecall",
  "sentenceRecall",
]);
const conceptTasks = new Set<TextbookActivity>([
  ...recall,
  "preparation",
  "explainActivity",
  "conceptMap",
  "dialogueCheck",
  "errorCheck",
  "basicCheck",
]);
const visibleTerms = new Set<TextbookActivity>([
  "preparation",
  "explainActivity",
  "conceptMap",
]);

export type PageFlowReason =
  "joined" | "protected" | "answer-visible" | "space";

const frontBackPairs = [
  {
    unit: "front-matter",
    left: ["auto-learning-guide", "learningGuide"],
    right: ["auto-learning-plan", "learningPlan"],
  },
  {
    unit: "indexes",
    left: ["auto-concept-index", "conceptIndex"],
    right: ["auto-type-index", "typeIndex"],
  },
] as const;

function matchesMatter(
  section: RenderSection | undefined,
  unit: string,
  [template, activity]: readonly [string, TextbookActivity],
): boolean {
  return Boolean(
    section &&
    section.unitKey === unit &&
    section.templateKey === template &&
    section.startPolicy === "continue" &&
    section.blocks.length > 1 &&
    section.blocks[0].semantic?.activity === activity &&
    section.blocks.every(
      (block) =>
        !block.semantic ||
        (block.semantic.activity === activity && !block.semantic.source),
    ),
  );
}

export function shareFrontBackPair(
  left: RenderSection | undefined,
  right: RenderSection,
): boolean {
  return frontBackPairs.some(
    ({ unit, left: before, right: after }) =>
      matchesMatter(left, unit, before) && matchesMatter(right, unit, after),
  );
}

export function frontBackHeadingSlot(
  section: RenderSection,
  block: RenderBlock,
): boolean {
  return (
    section.blocks[0] === block &&
    frontBackPairs.some(({ unit, right }) =>
      matchesMatter(section, unit, right),
    )
  );
}

export function automaticLessonKey(section: RenderSection): string | undefined {
  if (!/^auto-lesson(?:-part)?$/.test(section.templateKey)) return;
  if (
    section.startPolicy !== "continue" ||
    section.blocks.some((block) => block.semantic?.source)
  )
    return;
  return `${section.unitKey}:${section.sectionKey.replace(/\.part-\d+$/, "")}`;
}

function introducesBasicCheck(left: TextbookActivity, right: TextbookActivity) {
  return right === "basicCheck" && openConcept.has(left);
}

export function flowProtectedPair(
  left: TextbookActivity,
  right: TextbookActivity,
  conceptBeforeBasicCheck = false,
): boolean {
  return (
    left === right ||
    independent.has(left) ||
    independent.has(right) ||
    right === "dialogue" ||
    (left === "dialogue" &&
      right !== "dialogueCheck" &&
      !(conceptBeforeBasicCheck && introducesBasicCheck(left, right)))
  );
}

export function flowMayExposeAnswer(
  left: TextbookActivity,
  right: TextbookActivity,
  allConceptActivities = true,
  conceptBeforeBasicCheck = false,
): boolean {
  if (conceptBeforeBasicCheck && introducesBasicCheck(left, right))
    return false;
  const exposes = (source: TextbookActivity, task: TextbookActivity) => {
    if (openConcept.has(source) && recall.has(task)) return true;
    if (
      task === "assessment" &&
      (source === "workedExamples" || openConcept.has(source))
    )
      return true;
    if (!allConceptActivities) return false;
    return (
      (openConcept.has(source) && conceptTasks.has(task)) ||
      (source === "errorCheck" && conceptTasks.has(task)) ||
      ((source === "termRecall" || source === "clozeRecall") &&
        conceptTasks.has(task)) ||
      (visibleTerms.has(source) && recall.has(task))
    );
  };
  return left !== right && (exposes(left, right) || exposes(right, left));
}

export function inlineHeadingCandidate(
  block: RenderBlock,
  matter?: RenderSection,
): block is Extract<RenderBlock, { kind: "heading" }> {
  return (
    block.kind === "heading" &&
    Boolean(
      block.semantic &&
      !block.semantic.source &&
      (!independent.has(block.semantic.activity) ||
        (matter && frontBackHeadingSlot(matter, block))) &&
      block.semantic.activity !== "dialogue",
    ) &&
    !block.afterLecture &&
    !block.lectureLesson &&
    !block.lectureQrUrl
  );
}

export function shareAutomaticLessonChunk(
  left: RenderSection | undefined,
  right: RenderSection,
  allConceptActivities = true,
  conceptBeforeBasicCheck = false,
): boolean {
  if (!left) return false;
  const key = automaticLessonKey(left);
  const previous = left.blocks.at(-1)?.semantic?.activity;
  const incoming = right.blocks[0];
  return Boolean(
    key &&
    key === automaticLessonKey(right) &&
    previous &&
    incoming &&
    inlineHeadingCandidate(incoming) &&
    !flowProtectedPair(
      previous,
      incoming.semantic!.activity,
      conceptBeforeBasicCheck,
    ) &&
    !flowMayExposeAnswer(
      previous,
      incoming.semantic!.activity,
      allConceptActivities,
      conceptBeforeBasicCheck,
    ),
  );
}
