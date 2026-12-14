import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { attachStudyConcepts } from "@/lib/examStudy/textbookConcepts";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import { reasoningConceptIds } from "@/lib/examStudy/families/reasoning/concepts";
import { studyCatalog } from "./examStudyFixtures";

vi.mock("server-only", () => ({}));
const courses = ["초3", "초4", "초5", "초6", "중1", "중2", "중3"] as const;
const catalog = {
  ...studyCatalog,
  courses,
  families: reasoningAuthors.map((r) => ({
    ...studyCatalog.families[0],
    practiceGroup: "reasoning" as const,
    id: r.id,
    course: r.grade,
    unitSections: [r.section],
    difficulties: [r.difficulty],
  })),
};
const read = (course: string) => getConceptBlankCoreGradeBank(course).concepts;

describe("학년별 추론 유형에 연결한 교재 핵심 개념", () => {
  it("등록 대장과 검증된 교재의 소단원 및 개념이 모두 일치하고 1유형을 두 번 세지 않는다", () => {
    expect(catalog.families.map((r) => r.id).sort()).toEqual(
      Object.keys(reasoningConceptIds).sort(),
    );
    const readOnce = vi.fn(read);
    const linked = attachStudyConcepts(catalog, readOnce);
    expect(readOnce).toHaveBeenCalledTimes(7);
    expect(linked.families.map((f) => f.id)).toEqual(
      catalog.families.map((f) => f.id),
    );
    let lessons = 0,
      concepts = 0;
    for (const grade of courses) {
      const code = grade.replace("초", "e").replace("중", "m");
      const script = JSON.parse(
        readFileSync(`src/lib/textbook/scripts/${code}.json`, "utf8"),
      ) as { grade: string; sectionKey: string; conceptIds: string[] }[];
      lessons += script.length;
      const terms = read(grade);
      concepts += terms.length;
      expect(linked.coreConceptCounts?.[grade]).toBe(terms.length);
      expect(script.flatMap((s) => s.conceptIds).sort()).toEqual(
        terms.map((t) => t.id).sort(),
      );
      const entries = linked.families.filter((f) => f.course === grade);
      expect(new Set(entries.flatMap((f) => f.difficulties))).toEqual(
        new Set(["기본", "응용", "심화하", "심화중", "심화상"]),
      );
      for (const family of entries) {
        expect(family.concepts?.map((c) => c.id)).toEqual(
          reasoningConceptIds[family.id],
        );
        for (const c of family.concepts!) {
          expect(Object.keys(c).sort()).toEqual([
            "chapter",
            "id",
            "section",
            "term",
          ]);
          const key = [grade, c.chapter, c.section].join("::");
          expect(
            script.find((t) => t.grade === grade && t.sectionKey === key)
              ?.conceptIds,
            family.id,
          ).toContain(c.id);
          expect(terms.find((t) => t.id === c.id)?.term).toBe(c.term);
        }
      }
    }
    expect([lessons, concepts]).toEqual([360, 1657]);
  });
  it("실종·타 차시·미등록 개념은 목록 생성 단계에서 차단하고 일반 문항에는 개념을 추측해 붙이지 않는다", () => {
    expect(() => attachStudyConcepts(catalog, () => [])).toThrow("불일치");
    const family = catalog.families[0];
    expect(() =>
      attachStudyConcepts(
        {
          ...catalog,
          families: [{ ...family, unitSections: ["다른 소단원"] }],
        },
        read,
      ),
    ).toThrow("불일치");
    expect(() =>
      attachStudyConcepts(
        { ...catalog, families: [{ ...family, id: "not-a-strategy" }] },
        read,
      ),
    ).toThrow("누락");
    const readNever = vi.fn(read);
    expect(attachStudyConcepts(studyCatalog, readNever)).toBe(studyCatalog);
    expect(readNever).not.toHaveBeenCalled();
  });
});
