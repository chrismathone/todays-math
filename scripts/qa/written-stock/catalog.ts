import assert from "node:assert/strict";
import type {
  ExamStudyDraft,
  ExamStudyFamily,
} from "@/contracts/examStudy.contract";
import { assertNativeRubric } from "@/contracts/nativeDescriptive.contract";
import { REASONING_DIFFICULTIES } from "@/contracts/difficulty";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { contentDigest, sha256 } from "@/lib/examStudy/identity";
import { examStudyFamilies } from "@/lib/examStudy/registry";
import { classifyFormat } from "@/lib/problem/provenance";
import { statementKeys } from "./shape";

export const grades = ["중1", "중2", "중3"] as const;
export const tiers = ["심화하", "기본", "응용", "심화중", "심화상"] as const;
const sectionOfBroadFamily: Readonly<Record<string, string>> = {
  "study-middle-signed-inverse-trapezoid": "반비례 관계 y=a/x의 그래프",
  "study-middle-dependent-formula-min-time":
    "일차방정식의 활용(도형, 농도, 일)",
  "study-middle-linear-fuel-model": "일차함수의 활용(속력, 도형, 기타)",
  "study-middle-stopped-travel": "일차함수의 활용(속력, 도형, 기타)",
  "study-middle-two-work-rates": "연립방정식의 활용(일, 속력)",
};

const core = new Map(
  grades.flatMap((grade) =>
    getConceptBlankCoreGradeBank(grade).concepts.map(
      (term) => [term.id, term] as const,
    ),
  ),
);
export const lessons = [
  ...new Set([...core.values()].map((term) => term.section)),
];
export const lessonTerms = (lessonKey: string) =>
  [...core.values()].filter((term) => term.section === lessonKey);

export function editorialSolution(source: string) {
  const paragraphs = source
    .trim()
    .split(/\n+/u)
    .map((line) => line.trim().replace(/^(?:\(\d+\)|\d+[.)])\s+/u, ""));
  const needsEdit = paragraphs.some((line) =>
    /[?？]|(?:일까|인가|입니까|되는가|할까요)[.!]?\s*$/u.test(line),
  );
  return { solution: paragraphs.join("\n\n"), needsEdit };
}

// The index records the exact same given case as the first review batch.
export const candidateId = (family: ExamStudyFamily, draft: ExamStudyDraft) =>
  `reasoning:${sha256([family.id, family.canonicalParams(draft)])}`;

function resolveLesson(family: ExamStudyFamily, conceptIds: readonly string[]) {
  const linked = new Set(conceptIds.map((id) => core.get(id)?.section));
  const matching = conceptIds.length
    ? [...linked]
    : lessons.filter((key) => {
        const [grade, , section] = key.split("::");
        return (
          grade === family.course &&
          (sectionOfBroadFamily[family.id] === section ||
            family.unitSections.includes(section))
        );
      });
  const [lesson] = matching;
  assert(
    matching.length === 1 && lesson && lesson.startsWith(family.course + "::"),
    family.id,
  );
  return lesson;
}

export function collectCatalog() {
  const families = examStudyFamilies().filter(
    (f) =>
      grades.some((grade) => grade === f.course) &&
      f.formats.includes("서술형"),
  );
  let points = 0;
  const catalog = families.map((family) => {
    const conceptIds = conceptsOfStrategy(family.id);
    const lessonKey = resolveLesson(family, conceptIds);
    const { paramDomain } = family;
    const finite = paramDomain.kind === "finite";
    const size = finite ? paramDomain.size : paramDomain.maxAttempts;
    const unique = new Map<string, ReturnType<typeof candidate>>();
    const seen = new Set<string>();
    let independent = 0,
      editorial = 0,
      invalid = 0,
      proofMissing = 0,
      rotationOnly = 0;
    function candidate(
      draft: ExamStudyDraft,
      index: number,
      id: string,
      proof: ReturnType<typeof verifyDraft>,
    ) {
      const keys = statementKeys({
        content: draft.content,
        figureSvg: draft.figureSpec ? "spec" : null,
      });
      const difficulty = REASONING_DIFFICULTIES.find(
        (tier) => tier === draft.difficulty,
      );
      assert(difficulty, family.id);
      return {
        id,
        index,
        draft,
        keys,
        family,
        proof,
        conceptIds,
        lessonKey,
        difficulty,
      };
    }
    for (let index = 0; index < size; index++) {
      points++;
      try {
        const draft = family.generate(0, index);
        const id = candidateId(family, draft);
        if (seen.has(id)) continue;
        seen.add(id);
        const verification = verifyDraft(family, draft);
        if (!verification.valid) {
          invalid++;
          continue;
        }
        if (
          !verification.checks.includes("independent-solution") ||
          !verification.checks.includes("native-rubric")
        ) {
          proofMissing++;
          continue;
        }
        assertNativeRubric(draft.rubric);
        assert.equal(
          classifyFormat({
            ...draft,
            familyKey: `reasoning:${family.id}`,
            problemType: "서술형",
          }),
          "descriptive",
        );
        independent++;
        if (editorialSolution(draft.solution).needsEdit) {
          editorial++;
          continue;
        }
        // These families already have a reviewed source ID. The promotion
        // manifest maps it to the matching server case without adding stock.
        if (/^reasoning-m[123]-stock-/.test(family.id)) {
          rotationOnly++;
          continue;
        }
        const item = candidate(draft, index, id, verification);
        // A different outcome or branch label alone cannot make a template
        // into a separately reviewed task. Preserve distinct math/wording
        // groups here for comparison, then apply the family review decision.
        const key = sha256([item.keys.stem, item.keys.structure]);
        if (!unique.has(key)) unique.set(key, item);
      } catch {
        invalid++;
      }
    }
    return {
      id: family.id,
      lessonKey,
      tiers: family.difficulties,
      title: family.title,
      finite,
      attempts: size,
      distinctParameters: seen.size,
      independent,
      editorial,
      invalid,
      proofMissing,
      rotationOnly,
      options: [...unique.values()],
    };
  });
  const candidates = catalog.flatMap(({ options }) => options);
  const fingerprint = sha256(
    candidates.map(({ id, keys, draft, lessonKey }) => [
      id,
      lessonKey,
      keys.stem,
      keys.structure,
      keys.roles,
      contentDigest(draft),
    ]),
  );
  return { catalog, candidates, points, fingerprint };
}
export type GeneratedCandidate = ReturnType<
  typeof collectCatalog
>["candidates"][number];
