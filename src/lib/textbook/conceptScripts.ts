import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  BLANK_SECTIONS,
  CONCEPT_BLANK_GRADES,
} from "@/lib/concept-blank/sections";
import index from "./scripts/index.generated.json";
import { applyRoleMentions } from "./scripts/roleMentions";
import type {
  ConceptTeachingScript,
  ConceptScriptCoverage,
  ConceptScriptSemesterCoverage,
} from "./scripts/types";

export type {
  ConceptTeachingScript,
  ConceptScriptBoardProvenance,
  ConceptScriptCoverage,
  ConceptScriptGrade,
  ConceptScriptRole,
  ConceptScriptExpression,
  ConceptScriptParticle,
  ConceptScriptPresentation,
  ConceptScriptPurpose,
  ConceptScriptRoleMention,
  ConceptScriptSemesterCoverage,
  ConceptScriptSource,
  ConceptScriptTurn,
} from "./scripts/types";

const bySection = new Map(index.map((entry) => [entry.sectionKey, entry]));
if (bySection.size !== index.length)
  throw new Error("개념 수업 대본의 소단원 열쇠가 중복되었습니다.");

/** Grade manuscripts read at runtime. next.config.ts traces exactly these files
 * for the quick-create routes; textbookConceptScriptTrace.test.ts keeps the
 * list, the index generator and the trace globs in step. */
export const CONCEPT_SCRIPT_FILES = [
  ["초3", "e3.json"],
  ["초4", "e4.json"],
  ["초5", "e5.json"],
  ["초6", "e6.json"],
  ["중1", "m1.json"],
  ["중2", "m2.json"],
  ["중3", "m3.json"],
] as const;
const filesByGrade = new Map<string, string>(CONCEPT_SCRIPT_FILES);
const manuscriptRoot = join(
  /* turbopackIgnore: true */ process.cwd(),
  "src/lib/textbook/scripts",
);
const manuscripts = new Map<
  string,
  Promise<ReadonlyMap<string, ConceptTeachingScript>>
>();

function readManuscripts(grade: string, file: string) {
  const cached = manuscripts.get(grade);
  if (cached) return cached;
  const reading = readFile(
    join(/* turbopackIgnore: true */ manuscriptRoot, file),
    "utf8",
  )
    .then((text) => {
      const scripts = JSON.parse(text) as ConceptTeachingScript[];
      const sections = new Map<string, ConceptTeachingScript>();
      for (const script of scripts) {
        if (
          script.grade !== grade ||
          !script.sectionKey.startsWith(`${grade}::`)
        )
          throw new Error(
            `개념 수업 대본의 학년이 다릅니다: ${script.sectionKey}`,
          );
        if (sections.has(script.sectionKey))
          throw new Error("개념 수업 대본의 소단원 열쇠가 중복되었습니다.");
        sections.set(script.sectionKey, script);
      }
      return sections;
    })
    .catch((error: unknown) => {
      manuscripts.delete(grade);
      throw error;
    });
  manuscripts.set(grade, reading);
  return reading;
}

export function conceptScriptConceptIds(
  sectionKey: string,
): readonly string[] | undefined {
  // A copy: the index is shared by every request on this server instance.
  return bySection.get(sectionKey)?.conceptIds.slice();
}

/** A detached manuscript; callers may adapt it without modifying the shared source. */
export async function conceptScriptFor(
  sectionKey: string,
): Promise<ConceptTeachingScript | undefined> {
  const grade = sectionKey.split("::", 1)[0];
  const file = filesByGrade.get(grade);
  if (!file) return undefined;
  const script = (await readManuscripts(grade, file)).get(sectionKey);
  return script ? structuredClone(script) : undefined;
}

/** The chosen students' given names. A missing name keeps the one written in the manuscript. */
export type ConceptScriptCastNames = { student1?: string; student2?: string };

/**
 * The manuscript for a newly generated book: where the manuscript addresses a student
 * by name, the chosen name and its particle are written into that anchored span.
 * Names are never searched for as text, math is untouched, and "선생님" stays a role word.
 * Do not apply this to dialogue that is already stored in a book.
 */
export async function conceptScriptForCast(
  sectionKey: string,
  names: ConceptScriptCastNames,
): Promise<ConceptTeachingScript | undefined> {
  const script = await conceptScriptFor(sectionKey);
  if (!script) return undefined;
  for (const turn of script.dialogue) {
    if (!turn.roleMentions) continue;
    const cast = applyRoleMentions(turn.markdown, turn.roleMentions, names);
    turn.markdown = cast.markdown;
    turn.roleMentions = cast.roleMentions;
  }
  return script;
}

/** The denominator is the supported curriculum, including sections with no examples in the bank. */
export function conceptScriptCoverage(): ConceptScriptCoverage {
  const sections = BLANK_SECTIONS.filter((section) =>
    (CONCEPT_BLANK_GRADES as readonly string[]).includes(section.grade),
  );
  const missingSectionKeys = sections
    .filter((section) => !bySection.has(section.key))
    .map((section) => section.key);
  const coveredSections = sections.length - missingSectionKeys.length;
  return {
    totalSections: sections.length,
    coveredSections,
    coveragePercent: sections.length
      ? (coveredSections / sections.length) * 100
      : 0,
    missingSectionKeys,
    grades: CONCEPT_BLANK_GRADES.map((grade) => {
      const gradeSections = sections.filter(
        (section) => section.grade === grade,
      );
      return {
        grade,
        totalSections: gradeSections.length,
        coveredSections: gradeSections.filter((section) =>
          bySection.has(section.key),
        ).length,
      };
    }),
  };
}

/** Manuscripts per grade and semester: seven grades × two semesters. */
export function conceptScriptSemesterCoverage(): ConceptScriptSemesterCoverage {
  return CONCEPT_BLANK_GRADES.flatMap((grade) =>
    ([1, 2] as const).map((semester) => {
      const found = index.filter(
        (script) => script.grade === grade && script.semester === semester,
      );
      return {
        grade,
        semester,
        sections: found.length,
        concepts: found.reduce((n, script) => n + script.conceptIds.length, 0),
      };
    }),
  );
}

/** Section keys of one grade and semester, in manuscript order. */
export function conceptScriptSectionKeys(
  grade: string,
  semester: 1 | 2,
): string[] {
  return index
    .filter((script) => script.grade === grade && script.semester === semester)
    .map((script) => script.sectionKey);
}
