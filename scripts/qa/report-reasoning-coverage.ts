/**
 * Offline catalog only. No Prisma, application server, bank credentials or writes.
 * node --conditions=react-server --import tsx scripts/qa/report-reasoning-coverage.ts [--gaps]
 * --gaps emits one JSON line per core concept missing at least one difficulty.
 */
import { REASONING_DIFFICULTIES } from "@/contracts/difficulty";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning";
import { studyCatalogFor } from "@/lib/examStudy/registryCore";
import { attachStudyConcepts } from "@/lib/examStudy/textbookConcepts";

const grades = ["초3", "초4", "초5", "초6", "중1", "중2", "중3"] as const;
const read = (course: string) => getConceptBlankCoreGradeBank(course).concepts;
const catalog = attachStudyConcepts(
  studyCatalogFor(REASONING_STUDY_FAMILIES),
  read,
);
const details = process.argv.includes("--gaps");
const terms = grades.flatMap((grade) =>
  read(grade).map((term) => ({ ...term, grade })),
);
const linked = new Map<string, Set<string>>();
for (const family of catalog.families) {
  const [level] = family.difficulties;
  if (
    family.difficulties.length !== 1 ||
    level === "연산" ||
    !family.caseCount ||
    !family.concepts?.length
  )
    throw Error("서술형 유형의 난도·개념·출제 범위를 확인하세요. " + family.id);
  for (const { id } of family.concepts) {
    const levels = linked.get(id) ?? new Set<string>();
    levels.add(level);
    linked.set(id, levels);
  }
}

if (details) {
  for (const { grade, section, id, term } of terms) {
    const missing = REASONING_DIFFICULTIES.filter(
      (d) => !linked.get(id)?.has(d),
    );
    if (missing.length)
      console.log(JSON.stringify({ grade, section, id, term, missing }));
  }
} else {
  // Coverage is a union. Adding per-tier counts would count some concepts twice.
  const summary = [...grades, "합계"].flatMap((grade) => {
    const core = terms.filter((t) => grade === "합계" || t.grade === grade);
    const group = catalog.families.filter(
      (f) => grade === "합계" || f.course === grade,
    );
    const lessons = new Set(core.map((t) => t.section));
    return [...REASONING_DIFFICULTIES, "전체" as const].map((level) => {
      const available = group.filter(
        (f) => level === "전체" || f.difficulties.includes(level),
      );
      const covered = core.filter((t) =>
        level === "전체" ? linked.has(t.id) : linked.get(t.id)?.has(level),
      );
      const sections = new Set(covered.map((t) => t.section));
      return {
        학년: grade,
        난도: level,
        유형: available.length,
        변형포함: available.reduce((n, f) => n + f.caseCount!, 0),
        연결차시: sections.size,
        빈차시: lessons.size - sections.size,
        연결개념: covered.length,
        빈개념: core.length - covered.length,
      };
    });
  });
  console.table(summary);
}
