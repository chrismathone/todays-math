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
  m2InequalitiesAnchors,
  m2InequalitiesFamilies as authors,
} from "@/lib/examStudy/families/reasoning/m2Inequalities";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { stableStringify } from "@/lib/examStudy/identity";

vi.mock("server-only", () => ({}));

const lessons = [
  [
    2,
    "일차부등식의 풀이",
    ["paired-inputs", [6, 7]],
    ["truth-ranges", [5, 4, 7]],
  ],
  [
    3,
    "일차부등식의 응용",
    ["lost-counts", [1, 5]],
    ["matching-rays", [3, 4, 5]],
  ],
  [
    6,
    "일차부등식의 활용(속력, 도형, 기타)",
    ["radio-stop", [1, 2, 5]],
    ["frame-lengths", [3, 4]],
  ],
] as const;
const terms: Record<string, string> = {
  "m2-02-02-c4": "부등식의 해를 수직선 위에 나타내기",
  "m2-02-02-c5": "괄호가 있는 일차부등식",
  "m2-02-02-c6": "계수가 분수 · 소수인 일차부등식",
  "m2-02-02-c7": "음수인 계수로 나눌 때",
  "m2-02-03-c1": "일차부등식의 자연수인 해",
  "m2-02-03-c3": "해가 같은 두 일차부등식",
  "m2-02-03-c4": "계수가 문자인 일차부등식",
  "m2-02-03-c5": "자연수인 해의 개수와 경계",
  "m2-02-06-c1": "거리 · 속력 · 시간",
  "m2-02-06-c2": "단위 맞추기",
  "m2-02-06-c3": "삼각형의 세 변의 길이 조건",
  "m2-02-06-c4": "사다리꼴의 넓이 조건",
  "m2-02-06-c5": "왕복하는 경우",
};
const familyIds = authors.map((a) => a.id);

it("정본 차시마다 심화중과 심화상이 각각 한 번 등록되고 모든 앵커가 교재와 핵심 개념에 있다", async () => {
  const { reasoningAuthors, REASONING_STUDY_FAMILIES } =
    await loadReasoningCollections();
  const { concepts } = getConceptBlankCoreGradeBank("중2");
  const textbook = JSON.parse(
    readFileSync("src/lib/textbook/scripts/m2.json", "utf8"),
  ) as { sectionKey: string; conceptIds: string[] }[];
  expect(authors).toHaveLength(6);
  expect(
    Object.keys(m2InequalitiesAnchors)
      .filter((id) => id.startsWith("reasoning-m2-inequalities-"))
      .sort(),
  ).toEqual([...familyIds].sort());
  for (const [lesson, section, medium, high] of lessons) {
    const chapter = "2. 부등식",
      key = `중2::${chapter}::${section}`;
    expect(
      CURRICULUM_UNITS.filter(
        (r) => r.grade === "중2" && r.section === section,
      ),
    ).toMatchObject([{ chapter, orderIndex: 420 + lesson }]);
    const sectionIds = textbook.find((r) => r.sectionKey === key)!.conceptIds;
    for (const [i, [suffix, nos]] of [medium, high].entries()) {
      const id = `reasoning-m2-inequalities-${suffix}`,
        difficulty = i ? "심화상" : "심화중";
      expect(reasoningAuthors.filter((f) => f.id === id)).toMatchObject([
        { section, grade: "중2", difficulty },
      ]);
      expect(REASONING_STUDY_FAMILIES.filter((f) => f.id === id)).toMatchObject(
        [
          {
            course: "중2",
            unitSections: [section],
            difficulties: [difficulty],
            formats: ["서술형"],
            practiceGroup: "reasoning",
            paramDomain: { kind: "finite", size: 12 },
          },
        ],
      );
      const ids = conceptsOfStrategy(id);
      expect(ids).toEqual(nos.map((j) => `m2-02-0${lesson}-c${j}`));
      for (const anchor of ids) {
        expect(sectionIds).toContain(anchor);
        expect(concepts.filter((c) => c.id === anchor)).toMatchObject([
          { section: key, term: terms[anchor] },
        ]);
      }
    }
  }
  // Compare new prompts with every existing family, even without digits.
  const shape = (content: string) =>
    content.replace(/[\s$]/g, "").replace(/\d+/g, "#");
  const seen = new Set(
    reasoningAuthors
      .filter((f) => !familyIds.includes(f.id))
      .flatMap((f) => f.cases.map((q) => shape(q.content))),
  );
  for (const a of authors)
    for (const q of a.cases) {
      expect(seen.has(shape(q.content)), q.content).toBe(false);
      seen.add(shape(q.content));
    }
}, 30000);

it("운영 생성부터 채택까지 전 문항을 순환하고 해설과 부분점수가 그대로 보존된다", async () => {
  const { isReasoningRecipe, prepareReasoningAdoption } =
    await loadReasoningChecks();
  const seen = new Set<string>(),
    slots = new Set<string>();
  for (let seed = 0; seed < 12; seed++) {
    const result = await generateExamStudy({
      course: "중2",
      seed,
      count: 6,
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
    expect(adopted).toHaveLength(6);
    for (const [i, row] of adopted.entries()) {
      const q = result.questions[i],
        a = authors.find((f) => f.id === q.familyId)!;
      expect(row).toMatchObject({
        unit: { grade: "중2", chapter: "2. 부등식", section: a.section },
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
    new Set(authors.flatMap((a) => a.cases.map((c) => c.content))),
  );
}, 60000);

for (const a of authors) {
  const family = createReasoningFamily(a);
  const rows = new Map(a.cases.map((c) => [stableStringify(c.parameters), c]));
  it(
    a.title + " · 순환 경계까지 풀이 갈래와 답을 달리하고 저자 오답을 거른다",
    () => {
      const order = a.cases.map((_, i) =>
        rows.get(stableStringify(family.generate(-7, i).parameters))!,
      );
      expect(new Set(order).size).toBe(12);
      for (const [i, row] of order.entries()) {
        const next = order[(i + 1) % order.length];
        expect(row.branch).not.toBe(next.branch);
        expect(row.answer).not.toBe(next.answer);
      }
      const bad = createReasoningFamily({
        ...a,
        cases: a.cases.map((c) => ({ ...c, answer: "오답" })),
      });
      expect(bad.verify(bad.generate(0, 0)).valid).toBe(false);
    },
  );
  it.each(a.cases.map((_, i) => i))(
    a.title + " · 원문 단서, 채점 근거 및 변경 거부 %i",
    (i) => {
      const q = family.generate(0, i);
      const row = rows.get(stableStringify(q.parameters))!;
      expect(verifyDraft(family, q)).toMatchObject({
        valid: true,
        checks: ["independent-solution", "native-rubric"],
      });
      expect(q.solution).toBe(row.steps.join("\n"));
      const rubric = q.rubric!;
      assertNativeRubric(rubric);
      if (rubric.revision !== 2) throw Error("서술형 채점 기준 개정판 누락");
      expect(rubric.totalPoints).toBe(a.difficulty === "심화중" ? 7 : 9);
      expect(rubric.criteria.at(-1)).toMatchObject({
        role: "answer",
        points: 1,
        expected: row.answer,
      });
      for (const [j, m] of row.methods.entries()) {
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
      expect(() => a.solve(q.content, {})).toThrow();
      expect(() => a.solve(q.content + " ")).toThrow();
      for (const m of q.content.matchAll(/\d+/g)) {
        const corrupt =
          q.content.slice(0, m.index) +
          "99999999" +
          q.content.slice(m.index + m[0].length);
        expect(() => a.solve(corrupt)).toThrow();
      }
      const parts = q.content.slice(0, -1).split(". ");
      for (let j = 0; j < parts.length; j++)
        expect(() => a.solve(parts.toSpliced(j, 1).join(". ") + ".")).toThrow();
      const altered = structuredClone(rubric);
      altered.criteria[0].scoring.partial[0].condition = "답만 맞히면 부분점수";
      for (const patch of [
        { answer: "오답" },
        { solution: q.solution.slice(1) },
        { parameters: {} },
        { rubric: altered },
        { content: q.content.replace(/\d+/, (n) => String(+n + 1)) },
      ])
        expect(family.verify({ ...q, ...patch }).valid).toBe(false);
    },
  );
}
