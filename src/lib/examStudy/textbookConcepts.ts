import type {
  ExamStudyCatalog,
  ExamStudyCourse,
} from "@/contracts/examStudy.contract";
import { conceptsOfStrategy } from "./families/reasoning/concepts";

type CoreTerm = { id: string; section: string; term: string };

/** Resolve only declared links. Proximity within a chapter is not evidence
 * that the problem needs every concept taught in that chapter. */
export function attachStudyConcepts(
  catalog: ExamStudyCatalog,
  read: (course: ExamStudyCourse) => readonly CoreTerm[],
): ExamStudyCatalog {
  const grades = new Map<ExamStudyCourse, Map<string, CoreTerm>>();
  const families = catalog.families.map((f) => {
    if (f.practiceGroup !== "reasoning") return f;
    let entries = grades.get(f.course);
    if (!entries) {
      entries = new Map(read(f.course).map((c) => [c.id, c]));
      grades.set(f.course, entries);
    }
    const ids = conceptsOfStrategy(f.id);
    if (!ids.length || new Set(ids).size !== ids.length)
      throw Error(`교재 개념 연결 누락 또는 중복 ${f.id}`);
    const concepts = ids.map((id) => {
      const term = entries.get(id);
      const [grade, chapter, section] = term?.section.split("::") ?? [];
      if (
        !term ||
        grade !== f.course ||
        !chapter ||
        !f.unitSections.includes(section)
      )
        throw Error(`교재 개념의 학년·차시 불일치 ${f.id} ${id}`);
      return { id, term: term.term, section, chapter };
    });
    return { ...f, concepts };
  });
  const sizes = Object.fromEntries(
    [...grades].map(([course, dict]) => [course, dict.size]),
  );
  return grades.size
    ? { ...catalog, families, coreConceptCounts: sizes }
    : catalog;
}
