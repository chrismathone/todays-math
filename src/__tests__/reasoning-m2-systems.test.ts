// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { CURRICULUM_UNITS } from "../../prisma/seed-data/units";
import {
  assertNativeRubric,
  serializeNativeSolution,
} from "@/contracts/nativeDescriptive.contract";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { loadReasoningChecks } from "@/lib/examStudy/adoptReasoningCore";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { loadReasoningCollections } from "@/lib/examStudy/families/reasoning/collections";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import {
  m2SystemsAnchors,
  m2SystemsFamilies as authors,
} from "@/lib/examStudy/families/reasoning/m2Systems";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { normalizeTaskText, stableStringify } from "@/lib/examStudy/identity";

vi.mock("server-only", () => ({}));

const lessons = [
  [
    1,
    "미지수가 2개인 연립일차방정식",
    ["common-values", [3, 8, 9]],
    ["single-matches", [8, 9]],
  ],
  [
    2,
    "연립방정식의 풀이",
    ["missing-row", [4, 6]],
    ["shared-multiple", [3, 1, 6]],
  ],
  [
    6,
    "연립방정식의 활용(수, 평균, 나이)",
    ["reversed-cards", [2, 3, 4]],
    ["age-exchange", [4, 5]],
  ],
  [
    7,
    "연립방정식의 활용(가격, 개수, 증감, 도형)",
    ["ticket-discounts", [1]],
    ["frame-changes", [3, 2, 4]],
  ],
  [
    8,
    "연립방정식의 활용(일, 속력)",
    ["work-shifts", [1]],
    ["track-pause", [4, 2]],
  ],
] as const;
const terms: Record<string, string> = {
  "m2-03-01-c3": "일차방정식을 푼다",
  "m2-03-01-c8": "연립방정식의 해",
  "m2-03-01-c9": "해의 개수와 수의 범위",
  "m2-03-02-c1": "소거",
  "m2-03-02-c3": "가감법",
  "m2-03-02-c4": "가감법의 순서",
  "m2-03-02-c6": "해의 확인",
  "m2-03-06-c2": "두 자리의 자연수",
  "m2-03-06-c3": "두 자리 수 $10x+y$의 자리를 바꾼 수",
  "m2-03-06-c4": "평균에 관한 문제",
  "m2-03-06-c5": "나이에 관한 문제",
  "m2-03-07-c1": "가격과 개수에 관한 문제",
  "m2-03-07-c2": "$x$의 $a\\%$와 $5\\%$ 증가한 뒤의 양",
  "m2-03-07-c3": "도형에 관한 문제 — 직사각형의 둘레",
  "m2-03-07-c4": "증가와 감소에 관한 문제",
  "m2-03-08-c1": "일에 관한 문제",
  "m2-03-08-c2": "속력과 시간",
  "m2-03-08-c4": "둘레를 돌아 만나는 경우",
};
const chapter = "3. 방정식";
const familyIds = authors.map((f) => f.id);

it("다섯 차시의 교재 개념과 운영·저작 등록 경로에서 심화중과 심화상이 일치한다", async () => {
  // Exercise the dynamic imports before touching the synchronous QA entrypoint.
  const live = await loadReasoningCollections();
  const qa = await import("@/lib/examStudy/families/reasoning");
  const { concepts } = getConceptBlankCoreGradeBank("중2");
  const textbook = JSON.parse(
    readFileSync("src/lib/textbook/scripts/m2.json", "utf8"),
  ) as { sectionKey: string; conceptIds: string[] }[];
  expect(authors).toHaveLength(10);
  expect(Object.keys(m2SystemsAnchors).sort()).toEqual([...familyIds].sort());
  for (const [lesson, section, mid, high] of lessons) {
    const key = `중2::${chapter}::${section}`;
    expect(
      CURRICULUM_UNITS.filter(
        (s) => s.grade === "중2" && s.section === section,
      ),
    ).toMatchObject([{ chapter, orderIndex: 427 + lesson }]);
    const printed = textbook.find((s) => s.sectionKey === key)!.conceptIds;
    for (const [i, [suffix, numbers]] of [mid, high].entries()) {
      const id = `reasoning-m2-systems-${suffix}`,
        difficulty = i ? "심화상" : "심화중";
      for (const collection of [live, qa]) {
        expect(
          collection.reasoningAuthors.filter((a) => a.id === id),
        ).toMatchObject([{ grade: "중2", section, difficulty }]);
        expect(
          collection.REASONING_STUDY_FAMILIES.filter((f) => f.id === id),
        ).toMatchObject([
          {
            course: "중2",
            unitSections: [section],
            unitIds: [`중2|${section}`],
            formats: ["서술형"],
            difficulties: [difficulty],
            practiceGroup: "reasoning",
            paramDomain: { kind: "finite", size: 12 },
            representation: "text",
          },
        ]);
      }
      const ids = conceptsOfStrategy(id);
      expect(ids).toEqual(numbers.map((c) => `m2-03-0${lesson}-c${c}`));
      for (const anchor of ids) {
        expect(printed).toContain(anchor);
        expect(concepts.filter((c) => c.id === anchor)).toMatchObject([
          { term: terms[anchor], section: key },
        ]);
      }
    }
  }
}, 30000);

it("모든 기존 발문과 새 문항끼리 수치를 가려도 겹치지 않는다", async () => {
  const { reasoningAuthors } = await loadReasoningCollections();
  const shape = (s: string) =>
    normalizeTaskText(s)
      .replace(/[\s$]/g, "")
      .replace(/\d+(?:\.\d+)?/g, "#");
  const seen = new Set(
    reasoningAuthors
      .filter((a) => !familyIds.includes(a.id))
      .flatMap((a) => a.cases.map((c) => shape(c.content))),
  );
  for (const author of authors)
    for (const c of author.cases) {
      expect(seen.has(shape(c.content)), c.content).toBe(false);
      seen.add(shape(c.content));
    }
}, 30000);

it("운영 출제와 채택에서 모든 조건을 한 번씩 쓰고 교재 단원, 풀이, 채점표를 그대로 보존한다", async () => {
  const { isReasoningRecipe, prepareReasoningAdoption } =
    await loadReasoningChecks();
  const seen = new Set<string>(),
    slots = new Set<string>();
  for (let seed = 0; seed < 12; seed++) {
    const result = await generateExamStudy({
      course: "중2",
      seed,
      count: 10,
      format: "서술형",
      maxPerFamily: 1,
      familyIds,
    });
    expect(result.status, result.warnings.join(" ")).toBe("complete");
    const req = reasoningAdoptionRequestSchema.parse({
      recipe: result.recipe,
      expectedDigest: result.digest,
      itemIds: result.questions.map((q) => q.id),
    });
    expect(isReasoningRecipe(req.recipe)).toBe(true);
    const adopted = prepareReasoningAdoption(req, result);
    expect(adopted).toHaveLength(10);
    for (const [i, row] of adopted.entries()) {
      const q = result.questions[i],
        a = authors.find((f) => f.id === q.familyId)!;
      expect(row).toMatchObject({
        unit: { grade: "중2", chapter, section: a.section },
        familyKey: `reasoning:${a.id}`,
        actualFormat: "descriptive",
        difficulty: a.difficulty,
        content: q.content,
        answer: q.answer,
        solution: serializeNativeSolution(
          bankSolution(row.externalId, q.solution),
          q.rubric!,
        ),
        figureSvg: null,
      });
      slots.add(row.externalId);
      seen.add(row.content);
    }
  }
  expect(slots.size).toBe(120);
  expect(seen).toEqual(
    new Set(authors.flatMap((a) => a.cases.map((c) => c.content))),
  );
}, 60000);

for (const a of authors) {
  const family = createReasoningFamily(a);
  const drafts = new Map(
    a.cases.map((_, i) => {
      const q = family.generate(0, i);
      return [q.content, q] as const;
    }),
  );
  it(a.title + " · 전 조건 순환, 풀이 갈래, 정답과 부분점수의 독립성", () => {
    const rows = new Map(
      a.cases.map((q) => [stableStringify(q.parameters), q]),
    );
    const cycle = a.cases.map((_, i) =>
      rows.get(stableStringify(family.generate(-13, i).parameters))!,
    );
    expect(new Set(cycle).size).toBe(12);
    expect(new Set(cycle.map((q) => q.answer)).size).toBe(12);
    expect(new Set(cycle.map((q) => q.branch)).size).toBeGreaterThanOrEqual(3);
    for (const [i, q] of cycle.entries())
      expect(q.branch).not.toBe(cycle[(i + 1) % cycle.length].branch);
    for (const key of ["full", "partial", "alternative", "error"] as const)
      expect(
        new Set(cycle.map((c) => JSON.stringify(c.methods.map((m) => m[key]))))
          .size,
        key,
      ).toBe(12);
    const wrong = createReasoningFamily({
      ...a,
      cases: a.cases.map((q) => ({ ...q, answer: "오답" })),
    });
    expect(wrong.verify(wrong.generate(0, 0)).valid).toBe(false);
  });

  it.each(a.cases)(
    a.title + " · 원문만으로 검산하고 풀이와 부분점수를 보존한다 %#",
    (q) => {
      const { numericLinks, changes } = proofreadReasoningCase(a, q);
      expect(changes).toEqual([]);
      expect(numericLinks).toBeGreaterThanOrEqual(3);
      expect(a.solve(q.content)).toBe(q.answer);
      expect(q.steps.length).toBeGreaterThanOrEqual(
        a.difficulty === "심화중" ? 7 : 10,
      );
      expect(new Set(q.steps).size).toBe(q.steps.length);
      expect(q.steps.at(-1)).toContain(q.answer);
      for (const step of q.steps) expect(step).toMatch(/다\.$/);
      const draft = drafts.get(q.content)!;
      expect(draft.solution).toBe(q.steps.join("\n"));
      expect(verifyDraft(family, draft)).toMatchObject({
        valid: true,
        checks: ["independent-solution", "native-rubric"],
      });
      const rub = draft.rubric!;
      assertNativeRubric(rub);
      if (rub.revision !== 2) throw Error("부분점수 규칙 없음");
      expect(rub.totalPoints).toBe(a.difficulty === "심화중" ? 7 : 9);
      expect(rub.criteria.at(-1)).toMatchObject({
        role: "answer",
        expected: q.answer,
        points: 1,
      });
      for (const [i, mark] of q.methods.entries()) {
        expect(new Set(Object.values(mark)).size).toBe(4);
        expect(mark.partial).toMatch(/\$[^$]*\d/);
        expect(rub.criteria[i]).toMatchObject({
          role: "method",
          points: 2,
          expected: mark.full,
          alternatives: [mark.alternative],
          errors: [mark.error],
          scoring: {
            full: mark.full,
            partial: [{ points: 1, condition: mark.partial }],
          },
          carryForward: {
            rule: "preserve-method-points",
            fromFactKeys: q.methods.slice(0, i).map((_, j) => `step-${j + 1}`),
          },
        });
      }
      const edited = structuredClone(rub);
      edited.criteria[0].scoring.partial[0].condition =
        "답만 쓰면 점수를 준다.";
      expect(family.verify({ ...draft, rubric: edited }).valid).toBe(false);
      expect(() => a.solve(q.content, {})).toThrow();
      expect(() => a.solve(q.content + " ")).toThrow();
      for (const match of q.content.matchAll(/\d+/g)) {
        const broken =
          q.content.slice(0, match.index) +
          "99999999" +
          q.content.slice(match.index + match[0].length);
        expect(() => a.solve(broken), broken).toThrow();
      }
      const parts = q.content.slice(0, -1).split(". ");
      for (let i = 0; i < parts.length; i++)
        expect(() => a.solve(parts.toSpliced(i, 1).join(". ") + ".")).toThrow();
    },
  );
}
