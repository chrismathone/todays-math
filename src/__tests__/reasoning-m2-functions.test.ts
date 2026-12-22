// @vitest-environment node
import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it, vi } from "vitest";
import {
  assertNativeRubric,
  serializeNativeSolution,
} from "@/contracts/nativeDescriptive.contract";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { loadReasoningChecks } from "@/lib/examStudy/adoptReasoningCore";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { loadReasoningCollections } from "@/lib/examStudy/families/reasoning/collections";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import {
  m2FunctionsAnchors,
  m2FunctionsFamilies as authors,
} from "@/lib/examStudy/families/reasoning/m2Functions";
import {
  checkSolutionProse,
  proofreadReasoningCase,
} from "@/lib/examStudy/families/reasoning/proofread";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { stableStringify } from "@/lib/examStudy/identity";
import { CURRICULUM_UNITS } from "../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));

const lessons = [
  [
    "함수와 함숫값",
    ["repeated-inputs", "linear-test"],
    [
      [2, 3],
      [3, 8],
    ],
  ],
  [
    "일차함수의 그래프와 절편",
    ["lost-intercept", "alternating-intercepts"],
    [
      [4, 5],
      [4, 5],
    ],
  ],
  [
    "일차함수의 그래프와 기울기",
    ["coordinate-cards", "slope-ranges"],
    [
      [3, 7],
      [3, 4],
    ],
  ],
] as const;
const terms: Record<string, string> = {
  "m2-04-01-c2": "함수",
  "m2-04-01-c3": "함숫값",
  "m2-04-01-c8": "일차함수 판별하기",
  "m2-04-02-c4": "일차함수 $y=ax+b$의 그래프",
  "m2-04-02-c5": "절편 구하는 법",
  "m2-04-03-c3": "두 점으로 기울기 구하기",
  "m2-04-03-c4": "기울기 $a$의 뜻",
  "m2-04-03-c7": "세 점이 한 직선 위에 있을 조건",
};
const familyIds = authors.map((a) => a.id);
const shape = (s: string) => s.replace(/[\s$]/g, "").replace(/\d+/g, "#");

describe("중2 함수 세 단원의 운영 등록과 문제은행 채택", () => {
  it("각 난도는 정본 차시와 실제 교재의 핵심 개념을 가리키고 숫자를 지운 발문도 중복되지 않는다", async () => {
    const { reasoningAuthors, REASONING_STUDY_FAMILIES } =
      await loadReasoningCollections();
    const { concepts } = getConceptBlankCoreGradeBank("중2");
    const scripts = JSON.parse(
      readFileSync("src/lib/textbook/scripts/m2.json", "utf8"),
    ) as { sectionKey: string; conceptIds: string[] }[];
    expect(authors).toHaveLength(6);
    expect(
      Object.keys(m2FunctionsAnchors)
        .filter((id) => id.startsWith("reasoning-m2-functions-"))
        .sort(),
    ).toEqual([...familyIds].sort());
    for (const [i, [section, names, anchors]] of lessons.entries()) {
      const lesson = `중2::4. 함수::${section}`;
      expect(
        CURRICULUM_UNITS.filter(
          (u) => u.grade === "중2" && u.section === section,
        ),
      ).toMatchObject([{ chapter: "4. 함수", orderIndex: 437 + i }]);
      for (const [j, name] of names.entries()) {
        const id = `reasoning-m2-functions-${name}`;
        const difficulty = j === 0 ? "심화중" : "심화상";
        expect(reasoningAuthors.filter((a) => a.id === id)).toMatchObject([
          { grade: "중2", section, difficulty },
        ]);
        expect(
          REASONING_STUDY_FAMILIES.filter((f) => f.id === id),
        ).toMatchObject([
          {
            unitSections: [section],
            course: "중2",
            difficulties: [difficulty],
            formats: ["서술형"],
            paramDomain: { kind: "finite", size: 12 },
          },
        ]);
        const ids = conceptsOfStrategy(id);
        expect(ids).toEqual(anchors[j].map((n) => `m2-04-0${i + 1}-c${n}`));
        for (const key of ids) {
          expect(concepts.filter((c) => c.id === key)).toMatchObject([
            { term: terms[key], section: lesson },
          ]);
          expect(
            scripts.find((s) => s.sectionKey === lesson)?.conceptIds,
          ).toContain(key);
        }
      }
    }
    const seen = new Set(
      reasoningAuthors
        .filter((f) => !familyIds.includes(f.id))
        .flatMap((f) => f.cases.map((c) => shape(c.content))),
    );
    for (const a of authors)
      for (const row of a.cases) {
        expect(seen.has(shape(row.content)), row.content).toBe(false);
        seen.add(shape(row.content));
      }
  }, 30_000);

  it("운영 생성기를 열두 번 순환하고 모든 원문·해설·채점 기준을 중복 없는 채택 자료로 만든다", async () => {
    const { isReasoningRecipe, prepareReasoningAdoption } =
      await loadReasoningChecks();
    const slots = new Set<string>(),
      seen = new Set<string>();
    for (let seed = 0; seed < 12; seed++) {
      const current = await generateExamStudy({
        course: "중2",
        seed,
        count: 6,
        format: "서술형",
        maxPerFamily: 1,
        familyIds,
      });
      expect(current.status, current.warnings.join(" ")).toBe("complete");
      expect(current.questions).toHaveLength(6);
      const request = reasoningAdoptionRequestSchema.parse({
        recipe: current.recipe,
        expectedDigest: current.digest,
        itemIds: current.questions.map((q) => q.id),
      });
      expect(isReasoningRecipe(request.recipe)).toBe(true);
      const adopted = prepareReasoningAdoption(request, current);
      for (const [i, row] of adopted.entries()) {
        const q = current.questions[i];
        const a = authors.find((a) => a.id === q.familyId)!;
        expect(row).toMatchObject({
          unit: { grade: "중2", chapter: "4. 함수", section: a.section },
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
    expect(slots.size).toBe(72);
    expect(seen).toEqual(
      new Set(authors.flatMap((a) => a.cases.map((q) => q.content))),
    );
  }, 60_000);
});

for (const a of authors) {
  const family = createReasoningFamily(a);
  const byParams = new Map(
    a.cases.map((row) => [stableStringify(row.parameters), row]),
  );
  describe(a.title, () => {
    it("수학 조건과 해설이 구별되며 순환 경계에서도 풀이 갈래와 정답이 달라진다", () => {
      expect(byParams.size).toBe(12);
      for (const field of ["full", "partial", "alternative", "error"] as const)
        expect(
          new Set(
            a.cases.map((c) => JSON.stringify(c.methods.map((m) => m[field]))),
          ).size,
          field,
        ).toBe(12);
      const cycle = a.cases.map((_, i) =>
        byParams.get(stableStringify(family.generate(-13, i).parameters))!,
      );
      expect(new Set(cycle).size).toBe(12);
      for (const [i, row] of cycle.entries()) {
        const next = cycle[(i + 1) % cycle.length];
        expect(row.branch).not.toBe(next.branch);
        expect(row.answer).not.toBe(next.answer);
      }
      const incorrect = createReasoningFamily({
        ...a,
        cases: a.cases.map((c) => ({ ...c, answer: "오답" })),
      });
      expect(incorrect.verify(incorrect.generate(0, 0)).valid).toBe(false);
    });

    it.each(Array.from({ length: a.cases.length }, (_, i) => i))(
      "조건 %i의 원문·교정문·독립 재풀이·수식·부분점수를 검증한다",
      (i) => {
        const item = family.generate(0, i);
        const row = byParams.get(stableStringify(item.parameters))!;
        const { corrected, changes, numericLinks } = proofreadReasoningCase(
          a,
          row,
        );
        expect(changes).toEqual([]);
        expect(numericLinks).toBeGreaterThanOrEqual(3);
        expect(a.solve(row.content)).toBe(row.answer);
        expect(a.solve(corrected.content)).toBe(item.answer);
        expect(verifyDraft(family, item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(item.content).toMatch(/이유를 설명하시오\.$/);
        expect(row.steps.length).toBeGreaterThanOrEqual(
          a.difficulty === "심화중" ? 7 : 10,
        );
        checkSolutionProse(row.steps);
        for (const step of row.steps) expect(step).toMatch(/다\.$/);
        expect(row.steps.at(-1)).toContain(item.answer);
        expect(item.solution).toBe(row.steps.join("\n"));
        const rubric = item.rubric!;
        assertNativeRubric(rubric);
        if (rubric.revision !== 2) throw Error("채점 기준 개정판 누락");
        expect(rubric.totalPoints).toBe(row.methods.length * 2 + 1);
        expect(rubric.criteria.at(-1)).toMatchObject({
          role: "answer",
          points: 1,
          expected: item.answer,
        });
        for (const [j, m] of row.methods.entries()) {
          expect(new Set(Object.values(m)).size).toBe(4);
          for (const text of Object.values(m))
            expect(text.length).toBeGreaterThan(10);
          expect(rubric.criteria[j]).toMatchObject({
            role: "method",
            points: 2,
            expected: m.full,
            alternatives: [m.alternative],
            errors: [m.error],
            scoring: {
              full: m.full,
              partial: [{ points: 1, condition: m.partial }],
            },
            carryForward: {
              rule: "preserve-method-points",
              fromFactKeys: row.methods
                .slice(0, j)
                .map((_, k) => `step-${k + 1}`),
            },
          });
        }
        const paper = [
          a.insight,
          item.content,
          item.answer,
          serializeNativeSolution(item.solution, rubric),
        ].join("\n");
        expect(
          bareNumbers(
            [
              a.insight,
              row.content,
              row.answer,
              ...row.steps,
              ...row.methods.flatMap((m) => Object.values(m)),
            ].join("\n"),
          ),
        ).toEqual([]);
        expect(josaFaults(paper)).toEqual([]);
        expect(paper).not.toMatch(
          /NaN|undefined|Infinity|\$\$|이차방정식|인수분해|판별식|제곱근|미분|행렬|벡터/,
        );
        expect(paper.split("$").length % 2).toBe(1);
        for (const [, math] of paper.matchAll(/\$([^$\n]+)\$/g))
          katex.renderToString(math, {
            strict: "error",
            throwOnError: true,
            trust: false,
          });

        expect(() => a.solve(item.content, {})).toThrow();
        expect(() =>
          a.solve(item.content.replace(/\d+/, "999999999")),
        ).toThrow();
        expect(() => a.solve(item.content + " ")).toThrow();
        const parts = item.content.slice(0, -1).split(". ");
        for (let j = 0; j < parts.length; j++)
          expect(() =>
            a.solve(parts.toSpliced(j, 1).join(". ") + "."),
          ).toThrow();
        const edited = structuredClone(rubric);
        edited.criteria[0].scoring.partial[0].condition =
          "결론만 맞혀도 부분점수";
        for (const patch of [
          { answer: "다른 답" },
          { solution: item.solution.slice(1) },
          { parameters: {} },
          { rubric: edited },
          {
            content: item.content.replace(/\d+/, (n) => String(Number(n) + 1)),
          },
        ])
          expect(family.verify({ ...item, ...patch }).valid).toBe(false);
      },
    );
  });
}
