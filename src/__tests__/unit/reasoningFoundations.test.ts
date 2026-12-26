// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { REASONING_DIFFICULTIES } from "@/contracts/difficulty";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { reasoningChecksFor } from "@/lib/examStudy/adoptReasoningCore";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { studyCatalogFor } from "@/lib/examStudy/registryCore";
import { attachStudyConcepts } from "@/lib/examStudy/textbookConcepts";
import { loadReasoningCollections } from "@/lib/examStudy/families/reasoning/collections";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  conceptsOfStrategy,
  foundationAnchors,
} from "@/lib/examStudy/families/reasoning/concepts";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { textbookVarietyKeys } from "@/lib/textbook/server/quickCreate/variety";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
const grades = ["초3", "초4", "초5", "초6", "중1", "중2", "중3"] as const;
const levels = ["기본", "응용", "심화하"] as const;

describe("기본부터 심화하까지 처음부터 서술형인 추론 과제", () => {
  it("기존 심화 유형과 함께 등록하되 연산은 받지 않는다", async () => {
    const { reasoningAuthors } = await loadReasoningCollections();
    expect(REASONING_DIFFICULTIES).toEqual([...levels, "심화중", "심화상"]);
    for (const grade of grades) {
      const authors = reasoningAuthors.filter((a) => a.grade === grade);
      expect(new Set(authors.map((a) => a.difficulty)), grade).toEqual(
        new Set(REASONING_DIFFICULTIES),
      );
    }
    expect(() =>
      createReasoningFamily({
        ...reasoningAuthors[0],
        difficulty: "연산" as never,
      }),
    ).toThrow("난도");
    expect(() =>
      createReasoningFamily({
        ...reasoningAuthors[0],
        difficulty: "기본",
        methodEvidence: undefined,
      }),
    ).toThrow("중간값 검산");
    // 이 파일의 첫 시험이라 추론 유형 전부를 읽어 들이는 시간까지 든다(2026-12-26 실측 13 ~ 19초).
  }, 60_000);

  it("숫자를 지운 발문이 같은 차시의 다른 유형과 겹치지 않고 변형은 한 문항류에 속한다", async () => {
    const { reasoningAuthors } = await loadReasoningCollections();
    const sections = new Map(
      grades.flatMap((g) =>
        getConceptBlankCoreGradeBank(g).concepts.map(
          (c) => [c.id, c.section] as const,
        ),
      ),
    );
    const existing = new Map<string, string>();
    const newFamilies = new Set<string>();
    for (const author of reasoningAuthors) {
      const unitId = sections.get(conceptsOfStrategy(author.id)[0])!;
      for (const task of author.cases) {
        // A rendered figure participates in the stem. This batch is text-only.
        if (task.figureSpec) continue;
        const { familyId, stemKey } = textbookVarietyKeys({
          id: author.id,
          unitId,
          familyKey: "reasoning:" + author.id,
          content: task.content,
        });
        const previous = existing.get(stemKey);
        const current = Object.hasOwn(foundationAnchors, author.id);
        if (current) newFamilies.add(familyId);
        if (previous && (current || Object.hasOwn(foundationAnchors, previous)))
          expect(previous, task.content).toBe(author.id);
        existing.set(stemKey, author.id);
      }
    }
    expect(newFamilies.size).toBe(Object.keys(foundationAnchors).length);
  });

  it("출제 원문부터 잘못된 중간값과 채점 근거도 각 유형에서 독립적으로 검출한다", async () => {
    const { reasoningAuthors } = await loadReasoningCollections();
    const authors = reasoningAuthors.filter((a) =>
      Object.hasOwn(foundationAnchors, a.id),
    );
    expect(authors).toHaveLength(grades.length * levels.length);
    for (const author of authors) {
      expect(
        reasoningAuthors.filter(
          (a) => a.title === author.title || a.insight === author.insight,
        ),
        author.id,
      ).toHaveLength(1);
      expect(author.cases).toHaveLength(16);
      expect(new Set(author.cases.map((c) => c.answer)).size, author.id).toBe(
        16,
      );
      const branches = new Set(author.cases.map((c) => c.branch));
      expect(branches.size).toBe(2);
      for (const branch of branches)
        expect(author.cases.filter((c) => c.branch === branch)).toHaveLength(8);
      for (const c of author.cases) {
        expect(author.solve(c.content), author.id).toEqual(c.answer);
        expect(c.methods).toHaveLength(author.difficulty === "심화하" ? 3 : 2);
        const proof = author.methodEvidence!(c.content);
        expect(proof).toHaveLength(c.methods.length);
        for (const [i, facts] of proof.entries()) {
          expect(facts.length).toBeGreaterThan(0);
          for (const fact of facts) {
            expect(c.methods[i].full, author.id).toContain(fact);
            expect(
              c.steps.some((step) => step.includes(fact)),
              author.id,
            ).toBe(true);
          }
        }
        const editorial = proofreadReasoningCase(author, c);
        expect(editorial.changes, author.id).toEqual([]);
        expect(editorial.numericLinks, author.id).toBeGreaterThan(0);
      }
      const first = author.cases[0];
      expect(() =>
        author.solve(first.content + " 단, 한 가지 경우만 생각한다."),
      ).toThrow();
      expect(() => author.solve(first.content, { version: 2 })).toThrow();
      const fact = author.methodEvidence!(first.content)[0][0];
      for (const field of ["solution", "rubric"]) {
        // Corrupt the trusted source, not a generated payload. A comparison
        // between the draft and its canonical copy alone would still pass.
        const bad = structuredClone(first);
        if (field === "solution") {
          bad.steps = bad.steps.map((step) => step.replaceAll(fact, "해당 값"));
        } else {
          bad.methods[0].full = bad.methods[0].full.replaceAll(fact, "해당 값");
        }
        const family = createReasoningFamily({ ...author, cases: [bad] });
        const item = family.generate(0, 0);
        expect(item.answer).toBe(first.answer);
        expect(family.verify(item).errors, author.id).toEqual([
          expect.stringContaining("중간값"),
        ]);
      }
    }
  }, 30000);

  it("검산기는 등록하지 않은 수치도 풀고 출제기는 등록한 조건만 받는다", async () => {
    const { reasoningAuthors, REASONING_STUDY_FAMILIES } =
      await loadReasoningCollections();
    // Hand-worked examples absent from the finite domains. An answer lookup
    // in the source cases would fail even if it passed all the replay checks.
    const checks = [
      [
        "g3-foundation-digits",
        [["$332$", "$342$"]],
        "첫째 수 $210$, 둘째 수 $132$",
      ],
      ["g4-foundation-boxes", [["$549$", "$550$"]], "$11$상자, $44$자루"],
      ["g5-foundation-range", [["$118$", "$116$"]], "$116$만 가능, $1$개"],
      [
        "g6-foundation-wheels",
        [["$13\\,", "$12\\,"]],
        "원주는 빨간 $48\\,\\mathrm{cm}$, 파란 $36\\,\\mathrm{cm}$. 이동 거리는 빨간 $192\\,\\mathrm{cm}$, 파란 $180\\,\\mathrm{cm}$. 빨간 바퀴가 $12\\,\\mathrm{cm}$ 더 멀리 감.",
      ],
      [
        "m1-foundation-change",
        [
          ["$3$점", "$-1$점"],
          ["$3-2$", "$-1-2$"],
        ],
        "변화량 $1$점, 증가",
      ],
      [
        "m2-foundation-decimal",
        [["{2}{24}", "{6}{24}"]],
        "기약분수 $\\frac{1}{4}$, 유한소수, 처음 분모만으로는 판단할 수 없다.",
      ],
      [
        "m3-foundation-division",
        [
          ["=7(x", "=8(x"],
          ["$x=4$", "$x=5$"],
        ],
        "$x=2, 5$, 빠진 해는 $x=2$이다.",
      ],
    ] as const;
    for (const [suffix, changes, answer] of checks) {
      const id = "reasoning-" + suffix;
      const author = reasoningAuthors.find((a) => a.id === id)!;
      let content = author.cases[0].content;
      for (const [before, after] of changes)
        content = content.replace(before, after);
      expect(
        author.cases.some((c) => c.content === content),
        id,
      ).toBe(false);
      expect(author.solve(content), id).toBe(answer);
      const family = REASONING_STUDY_FAMILIES.find((f) => f.id === id)!;
      expect(
        family.verify({ ...family.generate(0, 0), content, answer }).valid,
        id,
      ).toBe(false);
    }
  });

  it.each(grades)(
    "%s · 실제 목록 → 난도 선택 → 재현 → 교사 선택분만 검수 대기 준비",
    async (course) => {
      const { REASONING_STUDY_FAMILIES } = await loadReasoningCollections();
      const all = REASONING_STUDY_FAMILIES.filter((f) => f.course === course);
      const catalog = attachStudyConcepts(
        studyCatalogFor(all, course),
        (grade) => getConceptBlankCoreGradeBank(grade).concepts,
      );
      const { isReasoningRecipe, prepareReasoningAdoption } =
        reasoningChecksFor(all);
      const ids: string[] = [];
      for (const difficulty of levels) {
        const entry = catalog.families.find(
          (f) =>
            f.id.includes("-foundation-") &&
            f.difficulties.includes(difficulty),
        )!;
        expect(entry, difficulty).toBeDefined();
        expect(entry).toMatchObject({
          source: "authored",
          practiceGroup: "reasoning",
          formats: ["서술형"],
          caseCount: 16,
          fulfills: [],
        });
        expect(entry.concepts?.map((c) => c.id)).toEqual(
          conceptsOfStrategy(entry.id),
        );
        ids.push(entry.id);
        const recipe = reasoningAdoptionRequestSchema.shape.recipe.parse({
          course,
          difficulty,
          familyIds: [entry.id],
          format: "서술형",
          maxPerFamily: 1,
          count: 1,
          seed: 97,
        });
        expect(isReasoningRecipe(recipe)).toBe(true);
        expect(isReasoningRecipe({ ...recipe, difficulty: "심화상" })).toBe(
          false,
        );
        expect(
          reasoningAdoptionRequestSchema.shape.recipe.safeParse({
            ...recipe,
            difficulty: "연산",
          }).success,
        ).toBe(false);
        const current = await generateExamStudy(recipe, { families: all });
        const [question] = current.questions;
        expect(question).toMatchObject({
          course,
          difficulty,
          questionType: "서술형",
          familyId: entry.id,
        });
        expect(studyProblem(question).nativeDescriptive?.rubric).toEqual(
          question.rubric,
        );
        const input = reasoningAdoptionRequestSchema.parse({
          recipe: current.recipe,
          expectedDigest: current.digest,
          itemIds: [question.id],
        });
        const [row] = prepareReasoningAdoption(
          input,
          await generateExamStudy(current.recipe, { families: all }),
        );
        expect(row).toMatchObject({
          content: question.content,
          answer: question.answer,
          difficulty,
          actualFormat: "descriptive",
          unit: {
            grade: course,
            section: entry.unitSections[0],
            chapter: entry.concepts![0].chapter,
          },
        });
        expect(row.solution).toContain(question.solution);
        expect(row.solution).toContain("채점 기준");
        expect(
          CURRICULUM_UNITS.filter(
            (u) =>
              u.grade === course &&
              u.chapter === row.unit.chapter &&
              u.section === row.unit.section,
          ),
        ).toHaveLength(1);
      }
      const mixed = await generateExamStudy(
        {
          course,
          familyIds: ids.reverse(),
          format: "서술형",
          maxPerFamily: 1,
          count: 3,
          seed: 4,
        },
        { families: all },
      );
      expect(mixed.questions.map((q) => q.difficulty)).toEqual(levels);
      const input = reasoningAdoptionRequestSchema.parse({
        recipe: mixed.recipe,
        expectedDigest: mixed.digest,
        itemIds: [mixed.questions[1].id],
      });
      expect(
        prepareReasoningAdoption(input, mixed).map((row) => row.difficulty),
      ).toEqual(["응용"]);
    },
    15000,
  );
});
