import {
  EXAM_STUDY_COURSES,
  EXAM_STUDY_LIMITS,
  STUDY_REQUIREMENT_IDS,
  type CanonicalParam,
  type CanonicalParams,
  type ExamStudyCatalog,
  type ExamStudyCourse,
  type ExamStudyFamily,
} from "@/contracts/examStudy.contract";
import { familyCoverage } from "./evidence";
import { ADVANCED_STUDY_FAMILIES } from "./families/advanced";
import { MIDDLE_STUDY_FAMILIES } from "./families/middle";
import { NATIVE_MC_STUDY_FAMILIES } from "./families/multipleChoice";
import { E3_MCQ } from "./families/multipleChoice/e3";
import { E4_MCQ } from "./families/multipleChoice/e4";
import { E5_MCQ } from "./families/multipleChoice/e5";
import { E6_MCQ } from "./families/multipleChoice/e6";
import { sha256, stableStringify } from "./identity";
import previousEntries from "./previousManifestEntries.json";
import { EXAM_STUDY_PROFILES } from "./profiles";
import { STUDY_REQUIREMENTS } from "./requirements";

export const EXAM_STUDY_ENGINE_VERSION = "exam-study-1";
const revisedElementaryChoice = new Set(
  [...E3_MCQ, ...E4_MCQ, ...E5_MCQ, ...E6_MCQ].filter(
    ({ version }) => version === "2",
  ),
);
const previousWrittenVersions = new Map([
  ["reasoning-g3-foundation-legend", "1-6121469524b5"],
  ["reasoning-g3-foundation-rows", "1-821f9269d39e"],
  ["reasoning-g3-lesson-box", "1-710d14f5ead5"],
  ["reasoning-g3-lesson-c-first-digit", "1-1ca6d09e243f"],
  ["reasoning-g3-lesson-c-next-bundle", "1-33887c1b8cce"],
  ["reasoning-g3-lesson-c-radius", "1-5f0d922b31fd"],
  ["reasoning-g3-lesson-empty", "1-b0735e6fef49"],
  ["reasoning-g3-lesson-lower-empty-tens", "1-09e099e1a53d"],
  ["reasoning-g3-lesson-lower-lost-bundle", "1-7fa0e40ebe7b"],
  ["reasoning-g3-lesson-lower-quotient-switch", "1-9e198d3fd42b"],
  ["reasoning-g3-lesson-lower-strip-square", "1-f874cd07ff80"],
  ["reasoning-g3-lesson-shift", "1-a316c1ba7803"],
  ["reasoning-g3-lesson-thousand", "1-0ef2c2e8a885"],
  ["reasoning-g3-lesson-tiles", "1-1f659833901b"],
  ["reasoning-g3-lesson-trade", "1-af87b398559b"],
  ["reasoning-g3-lesson-turn", "1-b5bba92727e0"],
  ["reasoning-g3-lesson-two-records", "1-d17895cb0f63"],
  ["reasoning-g4-split-triangles", "1-ab4b0df188ba"],
  ["reasoning-g4-lesson-middle-duplicate-ticket", "1-fb73e64b3c04"],
  ["reasoning-g4-lesson-middle-parallel-crossings", "1-af00b5407d95"],
  ["reasoning-g4-lesson-middle-tile-inventory", "1-f9e1dcc22a19"],
  ["reasoning-g3-measure-jugs", "1-af8e7ba37b96"],
  ["reasoning-g3-spare-beads", "1-97933ebbaa69"],
  ["reasoning-g3-lesson-middle-frame-stock", "1-8fe9a81d3af6"],
  ["reasoning-g3-lesson-middle-digit-share", "1-f53b79b30ed6"],
]);
// 2026-12-21 초4 ~ 초6 교정 — 그 유형을 고를 수 없는 연습지(다른 학년)의 값은 교정 앞의 것으로 둔다.
const previousManifestEntries = new Map<
  string,
  { version: string; domain?: unknown }
>(Object.entries(previousEntries));
const writtenEditorialVersions = new Map([
  ["reasoning-g3-reach-tags", "1-18779270bdb5"],
  ["reasoning-g3-reach-traces", "1-e0c07039079c"],
  ["reasoning-g3-lesson-high-stock-frames", "1-4c3080494a8a"],
  ["reasoning-g3-lesson-high-fact-count", "1-04e01c350058"],
  ["reasoning-g3-lesson-high-compass-tour", "1-b8e1b8454f9c"],
  ["reasoning-g3-lesson-high-match-carries", "1-678fb8416d18"],
]);

export function writtenEditorialVersion(familyId: string) {
  return writtenEditorialVersions.get(familyId);
}

export function assertCanonicalParams(params: CanonicalParams): void {
  const validValue = (value: CanonicalParam): boolean =>
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value)) ||
    (Array.isArray(value) && value.every(validValue));
  if (
    !params ||
    Object.getPrototypeOf(params) !== Object.prototype ||
    !Object.keys(params).length ||
    Object.entries(params).some(
      ([key, value]) =>
        /^(?:seed|format|questionType)$/i.test(key) || !validValue(value),
    )
  )
    throw new Error(
      "Canonical parameters must describe finite mathematical values, excluding seed and format",
    );
}

/** Trusted factories still have bounded domains; these checks fail closed. */
export function validateStudyFamilies(
  families: readonly ExamStudyFamily[],
): void {
  const ids = new Set<string>();
  for (const family of families) {
    if (!family.id || !family.version || ids.has(family.id))
      throw new Error(
        `Duplicate or missing study family identity: ${family.id}`,
      );
    ids.add(family.id);
    if (!(EXAM_STUDY_COURSES as readonly string[]).includes(family.course))
      throw new Error(`Unsupported family course: ${family.id}`);
    if (family.directSelectionOnly && !family.recipeScopedVersion)
      throw new Error(
        `Direct-selection families require a scoped version: ${family.id}`,
      );
    if (
      !family.formats.length ||
      new Set(family.formats).size !== family.formats.length ||
      family.formats.some((f) => !["객관식", "단답형", "서술형"].includes(f))
    )
      throw new Error(`Invalid family formats: ${family.id}`);
    if (
      family.fulfills.some(
        (f) =>
          !(STUDY_REQUIREMENT_IDS as readonly string[]).includes(f.requirement),
      ) ||
      new Set(family.fulfills.map((f) => f.requirement)).size !==
        family.fulfills.length
    )
      throw new Error(`Invalid family requirements: ${family.id}`);
    const domain = family.paramDomain;
    if (domain.kind === "sampled") {
      if (
        !Number.isSafeInteger(domain.maxAttempts) ||
        domain.maxAttempts < 1 ||
        domain.maxAttempts > EXAM_STUDY_LIMITS.maxAttempts
      )
        throw new Error(`Invalid sampling budget: ${family.id}`);
    } else if (domain.kind === "finite") {
      if (!Number.isSafeInteger(domain.size) || domain.size < 1)
        throw new Error(`Invalid finite domain: ${family.id}`);
      const entries = domain.enumerate();
      if (entries.length !== domain.size)
        throw new Error(`Finite domain size mismatch: ${family.id}`);
      entries.forEach(assertCanonicalParams);
      if (new Set(entries.map(stableStringify)).size !== entries.length)
        throw new Error(`Duplicate finite canonical parameters: ${family.id}`);
    } else throw new Error(`Missing parameter domain: ${family.id}`);
    if (
      typeof family.generate !== "function" ||
      typeof family.verify !== "function" ||
      typeof family.canonicalParams !== "function"
    )
      throw new Error(`Missing executable factory: ${family.id}`);
  }
}

let registry: readonly ExamStudyFamily[] | undefined;
/** Registration order, validation and manifest stay identical in the CLI
 * and production. Initialize the default set once, only after validation. */
export function defaultStudyFamilies(
  legacyStudyFamilies: typeof import("./adapters").legacyStudyFamilies,
  reasoning: readonly ExamStudyFamily[],
): readonly ExamStudyFamily[] {
  if (!registry) {
    const combined = [
      ...reasoning,
      ...MIDDLE_STUDY_FAMILIES,
      ...NATIVE_MC_STUDY_FAMILIES,
      ...ADVANCED_STUDY_FAMILIES,
      ...legacyStudyFamilies(),
    ];
    validateStudyFamilies(combined);
    registry = combined;
  }
  return registry;
}

export function studyManifestVersion(
  families: readonly ExamStudyFamily[],
  selectable?: ReadonlySet<ExamStudyFamily>,
  forSelection = false,
): string {
  // Eligibility applies directSelectionOnly before hashing the generation pool.
  // Explicit recipes for the same family version retain their identity.
  return `exam-study-manifest-${sha256({
    engine: EXAM_STUDY_ENGINE_VERSION,
    requirements: STUDY_REQUIREMENTS,
    families: [...families]
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .map((f) => {
        // These choices previously contributed version 1 text descriptors
        // to every recipe. Keep that fingerprint for recipes unable to use them.
        const unavailable = selectable && !selectable.has(f);
        const versionOne = unavailable && revisedElementaryChoice.has(f);
        // The revised written families keep their previous fingerprint
        // in recipes that cannot select them. Their finite domains are unchanged.
        const previousWrittenVersion =
          (unavailable || forSelection
            ? writtenEditorialVersion(f.id)
            : undefined) ??
          (unavailable ? previousWrittenVersions.get(f.id) : undefined);
        const previous = unavailable
          ? previousManifestEntries.get(f.id)
          : undefined;
        return {
          id: f.id,
          version: versionOne
            ? "1"
            : (previousWrittenVersion ?? previous?.version ?? f.version),
          course: f.course,
          ...(f.practiceGroup && { practiceGroup: f.practiceGroup }),
          ...(f.recipeScopedVersion && { recipeScopedVersion: true }),
          source: f.source,
          fulfills: f.fulfills,
          formats: f.formats,
          difficulties: f.difficulties,
          representation: versionOne ? "text" : f.representation,
          figureKinds: versionOne ? [] : f.figureKinds,
          evidence: f.evidence,
          domain:
            previous?.domain ??
            (f.paramDomain.kind === "finite"
              ? {
                  kind: "finite",
                  size: f.paramDomain.size,
                  parameters: f.paramDomain.enumerate(),
                }
              : f.paramDomain),
        };
      }),
  }).slice(0, 24)}`;
}

export function studyCatalogFor(
  all: readonly ExamStudyFamily[],
  course?: ExamStudyCourse,
): ExamStudyCatalog {
  if (
    course !== undefined &&
    !(EXAM_STUDY_COURSES as readonly string[]).includes(course)
  )
    throw new Error("Unsupported study course");
  return {
    engineVersion: EXAM_STUDY_ENGINE_VERSION,
    manifestVersion: studyManifestVersion(
      all.filter(
        (f) => !f.recipeScopedVersion || !course || f.course === course,
      ),
      course ? new Set(all.filter((f) => f.course === course)) : undefined,
    ),
    courses: EXAM_STUDY_COURSES,
    families: all
      .filter((f) => course === undefined || f.course === course)
      .map((f) => ({
        id: f.id,
        ...(f.practiceGroup && { practiceGroup: f.practiceGroup }),
        ...(f.practiceGroup === "reasoning" &&
          f.paramDomain.kind === "finite" && {
            caseCount: f.paramDomain.size,
          }),
        version: f.version,
        title: f.title,
        course: f.course,
        source: f.source,
        unitSections: f.unitSections,
        formats: f.formats,
        difficulties: f.difficulties,
        representation: f.representation,
        fulfills: f.fulfills.map((r) => ({
          requirement: r.requirement,
          level: familyCoverage(f, r.requirement),
        })),
      })),
    requirements: STUDY_REQUIREMENTS,
    profiles: EXAM_STUDY_PROFILES.filter(
      (p) => course === undefined || p.course === course,
    ),
    limits: EXAM_STUDY_LIMITS,
  };
}
