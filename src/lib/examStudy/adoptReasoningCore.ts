import "server-only";
import { checkStudyGrid } from "./studyGrid";

import type {
  ExamStudyFamily,
  ExamStudyGeneration,
  ExamStudyItem,
} from "@/contracts/examStudy.contract";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import { problemSchema } from "@/contracts/problem.contract";
import type {
  HighReasoningAdoptionRequest,
  ReasoningAdoptionRequest,
} from "@/contracts/reasoningAdoption.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { figurelessPointer } from "@/lib/engine/figurelessRow";
import { labelTexts, stripLabels } from "@/lib/figure/svgLabels";
import { hasRealAnswer } from "@/lib/missingAnswer";
import { actualFormatDigest } from "@/lib/problem/actualFormat";
import { deadBackslashHits } from "@/lib/problem/latexIntegrity";
import { classifyFormat } from "@/lib/problem/provenance";
import { unsafeSvgReason } from "@/lib/textbook/snapshotFromProblem";

import { bankSolution } from "./briefSolution";
import { verifyDraft } from "./evidence";
import { loadReasoningCollections } from "./families/reasoning/collections";
import { conceptsOfStrategy } from "./families/reasoning/concepts";
import { highConceptsOfCourse } from "./families/reasoning/high/curriculum";
import { REASONING_REQUIREMENT_ID } from "./families/reasoning/types";
import { contentDigest, logicalKey, sha256 } from "./identity";
import { examStudyItemMetadata } from "./problemMetadata";
import { curriculumContentDomain } from "@/lib/problem/metadata/curriculum";

type ReasoningIndex = ReadonlyMap<string, ExamStudyFamily>;
type AdoptionRequest = ReasoningAdoptionRequest | HighReasoningAdoptionRequest;

function matchesRecipe(
  families: ReasoningIndex,
  recipe: AdoptionRequest["recipe"],
) {
  return recipe.familyIds.every((id) => {
    const family = families.get(id);
    return (
      family?.practiceGroup === "reasoning" &&
      family.source === "authored" &&
      family.course === recipe.course &&
      family.formats.includes("서술형") &&
      (!recipe.difficulty || family.difficulties.includes(recipe.difficulty))
    );
  });
}

function unitOf(family: ExamStudyFamily) {
  const ids = conceptsOfStrategy(family.id);
  // 고등은 개념 백지 은행이 없어 고등 차시 조회처의 개념을 쓴다. 나머지 검사는 같다.
  const concepts: readonly { id: string; section: string }[] =
    highConceptsOfCourse(family.course) ??
    getConceptBlankCoreGradeBank(family.course).concepts;
  const linked = concepts.filter((term) => ids.includes(term.id));
  // All declared core concepts must resolve once, to the same full lesson.
  const [grade, chapter, section, ...extra] =
    linked[0]?.section.split("::") ?? [];
  if (
    !ids.length ||
    linked.length !== ids.length ||
    new Set(linked.map((term) => term.id)).size !== ids.length ||
    linked.some((term) => term.section !== linked[0].section) ||
    grade !== family.course ||
    !chapter ||
    !section ||
    extra.length ||
    !family.unitSections.includes(section)
  )
    throw new Error("교재 핵심 개념과 단원이 일치하지 않습니다.");
  return { grade, chapter, section };
}

function checkFigure(item: ExamStudyItem, family: ExamStudyFamily) {
  const { figureSpec: spec, figureSvg: svg } = item;
  if (spec === null) {
    if (
      family.representation !== "text" ||
      svg !== null ||
      figurelessPointer(false, item.content)
    )
      throw new Error("필수 그림이 없습니다.");
    return;
  }
  // The resolver already rendered strictly. Its digest covers the mathematical
  // specification, so check the actual SVG being kept as well.
  if (
    family.representation !== "figure-required" ||
    !svg ||
    Buffer.byteLength(svg, "utf8") > 512 * 1024 ||
    unsafeSvgReason(svg) ||
    !/<\/svg>\s*$/.test(svg)
  )
    throw new Error("그림을 온전히 보관할 수 없습니다.");
  const grid = checkStudyGrid(spec, svg);
  if (grid === false)
    throw Error("그림의 모눈, 점과 직선 또는 통계 자료를 확인하세요.");
  if (grid === true) return;
  // Typeset labels alone can contain many SVG paths. They cannot stand in
  // for the segments or circles in a reasoning diagram.
  const geometry = stripLabels(svg);
  // v2 uses a filled SVG circle for the dot at a constructed intersection.
  // A dot cannot replace a circumference (or vice versa). Count the right
  // angle markers independently from the MathJax glyphs and line segments.
  const countFlag = (value: unknown, field: string) =>
    Object.values(value ?? {}).filter(
      (node: unknown) =>
        node &&
        typeof node === "object" &&
        (node as Record<string, unknown>)[field] === true,
    ).length;
  const circles = geometry.match(/<circle\b[^>]*>/g) ?? [];
  const rims = circles.filter(
    (tag) => /\bfill="none"/.test(tag) && /\bstroke="[^"]+"/.test(tag),
  ).length;
  const corners =
    geometry.match(/<path\b[^>]*\bd="M [^"]+ L [^"]+ L [^"]+"[^>]*>/g) ?? [];
  if (
    !/<(?:line|path|circle|polyline|polygon|rect|ellipse)\b/.test(geometry) ||
    (geometry.match(/<line\b/g)?.length ?? 0) <
      Object.keys(spec.segments ?? {}).length ||
    rims !== Object.keys(spec.circles ?? {}).length ||
    circles.length - rims !== countFlag(spec.points, "dot") ||
    corners.length < countFlag(spec.angles, "right")
  )
    throw new Error("그림의 도형이 빠졌습니다.");
  const labels = labelTexts(svg);
  // The size written at an angle is a drawn label too; it lives on the angle, not in `labels`.
  const expected: unknown[] = [
    ...Object.values(spec.labels ?? {}),
    ...Object.values(spec.angles ?? {}).flatMap((angle: unknown) =>
      angle &&
      typeof angle === "object" &&
      "label" in angle &&
      typeof angle.label === "string" &&
      angle.label
        ? [{ text: angle.label }]
        : [],
    ),
  ];
  if (labels.length !== expected.length)
    throw new Error("그림 표기의 수가 일치하지 않습니다.");
  for (const label of expected) {
    if (
      !label ||
      typeof label !== "object" ||
      !("text" in label) ||
      typeof label.text !== "string"
    )
      throw new Error("그림의 표기를 확인할 수 없습니다.");
    const at = labels.indexOf(label.text);
    if (at < 0) throw new Error("그림의 표기가 빠졌습니다.");
    labels.splice(at, 1);
  }
}

const bankText = problemSchema.pick({
  content: true,
  answer: true,
  solution: true,
});

function prepareItem(
  item: ExamStudyItem,
  family: ExamStudyFamily,
  generation: Pick<ExamStudyGeneration, "engineVersion" | "manifestVersion">,
) {
  const proof = verifyDraft(family, item);
  const parameters = family.canonicalParams(item);
  if (
    !proof.valid ||
    !proof.checks.includes("independent-solution") ||
    !proof.checks.includes("native-rubric") ||
    item.course !== family.course ||
    item.familyVersion !== family.version ||
    item.questionType !== "서술형" ||
    item.rubric?.revision !== 2 ||
    item.rubric.criteria.some(
      (c) => c.requirementId !== REASONING_REQUIREMENT_ID,
    ) ||
    !hasRealAnswer(item.answer) ||
    item.contentDigest !== contentDigest(item) ||
    item.logicalKey !== logicalKey(family, parameters)
  )
    throw new Error("문항 검산에 실패했습니다.");
  checkFigure(item, family);
  // A different seed, selection, manifest or wording must not open a new
  // slot for the same givens. Any changed material conflicts on readback.
  const externalId = `reasoning:${sha256([family.id, parameters])}`;
  const text = {
    content: item.content,
    answer: item.answer,
    solution: serializeNativeSolution(
      bankSolution(externalId, item.solution),
      item.rubric,
    ),
  };
  if (
    !bankText.safeParse(text).success ||
    Object.values(text).some(
      (value) => value.includes("\0") || /\[그림:\d+\]/.test(value),
    )
  )
    throw new Error("본문, 정답 또는 해설을 그대로 보관할 수 없습니다.");
  // DB 에 넣기 직전의 마지막 문 — 교정 단계의 후보정을 지나 남은 것은 싣지 않는다.
  // 2026-12-16 에 이 길로 `$mathrm{\mathrm{OPR}}$` · `$30^{circ}$` 가 20문항에 실려 pre-push 에서야 걸렸다.
  const dead = Object.values(text).flatMap((value) => deadBackslashHits(value));
  if (dead.length)
    throw new Error(
      `수식 명령의 역슬래시가 빠졌습니다(${[...new Set(dead)].join(", ")}).`,
    );

  const fields = {
    ...text,
    familyKey: `reasoning:${family.id}`,
    questionType: item.questionType,
    problemType: "서술형" as const,
  };
  const actualFormat = classifyFormat(fields);
  if (actualFormat !== "descriptive")
    throw new Error("서술형 문항이 아닙니다.");
  const unit = unitOf(family);
  const metadata = examStudyItemMetadata(family, item, {
    engineVersion: generation.engineVersion,
    manifestVersion: generation.manifestVersion,
    checks: proof.checks,
  });
  metadata.contentDomain = curriculumContentDomain(unit);
  return {
    unit,
    metadata,
    externalId,
    ...fields,
    difficulty: item.difficulty,
    figureSvg: item.figureSvg,
    actualFormat,
    actualFormatDigest: actualFormatDigest(fields),
  };
}
export type PreparedReasoningItem = ReturnType<typeof prepareItem>;

/** Only the server's fresh generation can supply bank content. */
function prepareSelection(
  families: ReasoningIndex,
  { recipe, expectedDigest, itemIds }: AdoptionRequest,
  current: ExamStudyGeneration,
): PreparedReasoningItem[] {
  const { questions } = current;
  if (
    current.digest !== expectedDigest ||
    current.status !== "complete" ||
    current.profileId !== null ||
    current.profileVersion !== null ||
    current.schoolEvidence !== null ||
    current.requestedCount !== recipe.count ||
    current.deliveredCount !== recipe.count ||
    questions.length !== recipe.count ||
    new Set(questions.map((q) => q.id)).size !== questions.length ||
    new Set(questions.map((q) => q.familyId)).size !== questions.length
  )
    throw new Error("생성 결과가 달라졌습니다.");
  return itemIds.map((id) => {
    const item = questions.find((q) => q.id === id);
    const family = item && families.get(item.familyId);
    if (
      !item ||
      !family ||
      !recipe.familyIds.includes(family.id) ||
      family.course !== recipe.course
    )
      throw new Error("고른 문항이 없습니다.");
    return prepareItem(item, family, current);
  });
}

// No index, content or approval state is accepted from a request.
export function reasoningChecksFor(authors: readonly ExamStudyFamily[]) {
  const families = new Map(authors.map((f) => [f.id, f]));
  return {
    isReasoningRecipe: matchesRecipe.bind(null, families),
    prepareReasoningAdoption: prepareSelection.bind(null, families),
  };
}
export async function loadReasoningChecks() {
  const { REASONING_STUDY_FAMILIES } = await loadReasoningCollections();
  return reasoningChecksFor(REASONING_STUDY_FAMILIES);
}
