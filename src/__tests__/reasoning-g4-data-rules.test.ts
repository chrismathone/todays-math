// @vitest-environment node
import { readFileSync } from "node:fs";
import katex from "katex";
import { expect, it, vi } from "vitest";
import { CURRICULUM_UNITS } from "../../prisma/seed-data/units";
import {
  assertNativeRubric,
  serializeNativeSolution,
} from "@/contracts/nativeDescriptive.contract";
import { problemCreateRequestSchema } from "@/contracts/problem.contract";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import {
  bareNumbers,
  josaFaults,
  negativeSigns,
  conceptsUsed,
} from "@/lib/elementary/rules";
import { loadReasoningChecks } from "@/lib/examStudy/adoptReasoningCore";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { loadReasoningCollections } from "@/lib/examStudy/families/reasoning/collections";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import {
  g4DataRulesAnchors,
  g4DataRulesFamilies as authors,
} from "@/lib/examStudy/families/reasoning/g4DataRules";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { generateExamStudy } from "@/lib/examStudy/generate";
import {
  contentDigest,
  normalizeTaskText,
  sha256,
  stableStringify,
} from "@/lib/examStudy/identity";
import { classifyFormat, classifyOrigin } from "@/lib/problem/provenance";

vi.mock("server-only", () => ({}));

const lessons = [
  [
    211,
    "1-5 막대그래프",
    "1-5-1 막대그래프 알아보기",
    ["합계", "막대그래프", "막대와 눈금"],
    ["data-bar-labels", "data-raised-bar"],
  ],
  [
    242,
    "2-5 꺾은선그래프",
    "2-5-1 꺾은선그래프 알아보기",
    ["꺾은선그래프", "꺾은선의 방향"],
    ["data-missing-point", "data-day-cards"],
  ],
  [
    214,
    "1-6 규칙 찾기",
    "1-6-1 수의 배열에서 규칙 찾기",
    ["수 배열의 규칙", "규칙 확인하기"],
    ["rules-copied-row", "rules-two-rows"],
  ],
  [
    218,
    "1-6 규칙 찾기",
    "1-6-5 등호(=)를 사용하여 나타내기",
    ["등호", "등호가 있는 식 확인하기"],
    ["rules-card-pairs", "rules-three-values"],
  ],
] as const;
const familyIds = authors.map((a) => a.id);

it("초4 네 차시의 두 난도와 아홉 개념을 교재, 운영 로더, 저작 대장에서 대조한다", async () => {
  const live = await loadReasoningCollections();
  const qa = await import("@/lib/examStudy/families/reasoning");
  const { concepts } = getConceptBlankCoreGradeBank("초4");
  const textbook = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e4.json", "utf8"),
  ) as { sectionKey: string; conceptIds: string[] }[];
  expect(authors).toHaveLength(8);
  expect(Object.keys(g4DataRulesAnchors).sort()).toEqual([...familyIds].sort());
  for (const [orderIndex, chapter, section, terms, names] of lessons) {
    const key = `초4::${chapter}::${section}`;
    expect(
      CURRICULUM_UNITS.filter(
        (u) => u.grade === "초4" && u.section === section,
      ),
    ).toMatchObject([{ chapter, orderIndex }]);
    const anchors = terms.map((term, i) => {
      const id = `e4-${section.split(" ")[0]}-c${i + 1}`;
      expect(concepts.filter((t) => t.id === id)).toMatchObject([
        { section: key, term },
      ]);
      return id;
    });
    expect(textbook.find((s) => s.sectionKey === key)?.conceptIds).toEqual(
      anchors,
    );
    for (const [i, name] of names.entries()) {
      const id = `reasoning-g4-${name}`,
        difficulty = i === 0 ? "심화중" : "심화상";
      expect(conceptsOfStrategy(id)).toEqual(anchors);
      expect(familyIds).toContain(id);
      for (const registry of [live, qa]) {
        expect(
          registry.reasoningAuthors.filter((a) => a.id === id),
        ).toMatchObject([{ grade: "초4", section, difficulty }]);
        expect(
          registry.REASONING_STUDY_FAMILIES.filter((f) => f.id === id),
        ).toMatchObject([
          {
            course: "초4",
            practiceGroup: "reasoning",
            source: "authored",
            fulfills: [],
            unitIds: [`초4|${section}`],
            unitSections: [section],
            formats: ["서술형"],
            difficulties: [difficulty],
            representation: "text",
            paramDomain: { kind: "finite", size: 12 },
          },
        ]);
      }
    }
  }
}, 30000);

it("새 발문은 모든 기존 발문과도 숫자와 조사를 가린 뒤 구분된다", async () => {
  const { reasoningAuthors } = await loadReasoningCollections();
  const shape = (s: string) =>
    normalizeTaskText(s)
      .replace(/\$(?:을|를|이|가|은|는|과|와|으로|로)(?![가-힣])/g, "$")
      .replace(/[\s$]/g, "")
      .replace(/\d+(?:\.\d+)?/g, "#");
  const seen = new Set(
    reasoningAuthors
      .filter((a) => !familyIds.includes(a.id))
      .flatMap((a) => a.cases.map((q) => shape(q.content))),
  );
  for (const author of authors)
    for (const q of author.cases) {
      const key = shape(q.content);
      expect(seen.has(key), q.content).toBe(false);
      seen.add(key);
    }
}, 30000);

it("운영 출제와 문제은행 채택에서 96개 원문, 단원, 정답과 부분점수를 보존한다", async () => {
  const { isReasoningRecipe, prepareReasoningAdoption } =
    await loadReasoningChecks();
  const slots = new Set<string>(),
    seen = new Set<string>();
  for (let seed = 0; seed < 12; seed++) {
    const result = await generateExamStudy({
      course: "초4",
      format: "서술형",
      count: 8,
      maxPerFamily: 1,
      seed,
      familyIds,
    });
    expect(result.status, result.warnings.join(" ")).toBe("complete");
    const request = reasoningAdoptionRequestSchema.parse({
      recipe: result.recipe,
      expectedDigest: result.digest,
      itemIds: result.questions.map((q) => q.id),
    });
    expect(isReasoningRecipe(request.recipe)).toBe(true);
    const rows = prepareReasoningAdoption(request, result);
    expect(rows).toHaveLength(8);
    for (const [i, row] of rows.entries()) {
      const q = result.questions[i];
      const author = authors.find((a) => a.id === q.familyId)!;
      const chapter = lessons.find((l) => l[2] === author.section)![1];
      const original = author.cases.find((c) => c.content === q.content)!;
      expect(row).toMatchObject({
        unit: { grade: "초4", chapter, section: author.section },
        familyKey: `reasoning:${author.id}`,
        externalId: `reasoning:${sha256([author.id, original.parameters])}`,
        questionType: "서술형",
        actualFormat: "descriptive",
        difficulty: author.difficulty,
        content: original.content,
        answer: original.answer,
        figureSvg: null,
        solution: serializeNativeSolution(
          bankSolution(row.externalId, original.steps.join("\n")),
          q.rubric!,
        ),
      });
      expect(classifyFormat(row)).toBe("descriptive");
      expect(
        classifyOrigin({
          ...row,
          source: "manual",
          originProblemId: null,
          figureUrls: [],
        }),
      ).toBe("elem_engine");
      expect(
        problemCreateRequestSchema.safeParse({
          unitId: "00000000-0000-4000-8000-000000000001",
          source: "manual",
          problemType: row.problemType,
          difficulty: row.difficulty,
          content: row.content,
          answer: row.answer,
          solution: row.solution,
        }).success,
        author.id,
      ).toBe(true);
      slots.add(row.externalId);
      seen.add(row.content);
    }
  }
  expect(slots.size).toBe(96);
  expect(seen).toEqual(
    new Set(authors.flatMap((a) => a.cases.map((c) => c.content))),
  );
}, 60000);

for (const a of authors) {
  const family = createReasoningFamily(a);
  const cycle = a.cases.map((_, i) => family.generate(-17, i));
  it(
    a.title + " · 출제 조건과 풀이 갈래가 순환 경계에서도 겹치지 않는다",
    () => {
      const domain = family.paramDomain;
      if (domain.kind !== "finite") throw Error("유한 범위가 아닙니다.");
      const expected = new Set(
        a.cases.map((q) => stableStringify(q.parameters)),
      );
      expect(expected.size).toBe(12);
      expect(new Set(domain.enumerate().map(stableStringify))).toEqual(
        expected,
      );
      expect(new Set(cycle.map(contentDigest)).size).toBe(12);
      expect(new Set(cycle.map((q) => q.answer)).size).toBe(12);
      const branches = new Map(a.cases.map((q) => [q.content, q.branch]));
      expect(new Set(branches.values()).size).toBeGreaterThanOrEqual(3);
      for (const [i, q] of cycle.entries()) {
        expect(
          expected.delete(stableStringify(family.canonicalParams(q))),
        ).toBe(true);
        expect(branches.get(q.content)).not.toBe(
          branches.get(cycle[(i + 1) % 12].content),
        );
      }
      expect(expected.size).toBe(0);
      expect(family.generate(-17, 12)).toEqual(cycle[0]);
      for (const field of ["full", "partial", "alternative", "error"] as const)
        expect(
          new Set(a.cases.map((q) => q.methods.map((m) => m[field]).join("\n")))
            .size,
          field,
        ).toBe(12);
      const bad = createReasoningFamily({
        ...a,
        cases: a.cases.map((c) => ({ ...c, answer: "오답" })),
      });
      expect(bad.verify(bad.generate(0, 0)).valid).toBe(false);
    },
  );

  it.each(a.cases)(
    a.title + " · 풀이, 초등 수식, 부분점수, 발문 훼손 검사 %#",
    (q) => {
      const { changes, numericLinks, insight } = proofreadReasoningCase(a, q);
      expect(changes).toEqual([]);
      expect(numericLinks).toBeGreaterThanOrEqual(3);
      expect(q.steps.length).toBeGreaterThanOrEqual(
        a.difficulty === "심화상" ? 10 : 7,
      );
      expect(new Set(q.steps).size).toBe(q.steps.length);
      expect(q.steps.at(-1)).toContain(q.answer);
      for (const line of q.steps) expect(line).toMatch(/다\.$/);
      const text = [
        a.title,
        insight,
        q.content,
        q.answer,
        ...q.steps,
        ...q.methods.flatMap((m) => Object.values(m)),
      ].join("\n");
      expect(text).not.toMatch(
        /undefined|NaN|Infinity|\$\$|합를|합가|차을|차이이|방정식|미지수|공약수|공배수|기울기|좌표|평균|비례/,
      );
      for (const guard of [
        bareNumbers,
        josaFaults,
        negativeSigns,
        conceptsUsed,
      ])
        expect(guard(text)).toEqual([]);
      const parts = text.split("$");
      expect(parts.length % 2).toBe(1);
      for (let i = 1; i < parts.length; i += 2) {
        expect(parts[i]).not.toMatch(/\\(?:frac|sqrt|le|ge|cdot)|[가-힣]/);
        katex.renderToString(parts[i], {
          strict: "error",
          throwOnError: true,
          trust: false,
        });
      }
      const draft = cycle.find((c) => c.content === q.content)!;
      expect(draft.solution).toBe(q.steps.join("\n"));
      expect(verifyDraft(family, draft)).toMatchObject({
        valid: true,
        checks: ["independent-solution", "native-rubric"],
      });
      const rubric = draft.rubric!;
      assertNativeRubric(rubric);
      if (rubric.revision !== 2) throw Error("부분점수 규칙 없음");
      expect(rubric.totalPoints).toBe(a.difficulty === "심화중" ? 7 : 9);
      expect(rubric.criteria.at(-1)).toMatchObject({
        role: "answer",
        expected: q.answer,
        points: 1,
      });
      for (const [i, mark] of q.methods.entries()) {
        expect(new Set(Object.values(mark)).size).toBe(4);
        expect(mark.partial).toMatch(/\$[^$]*\d/);
        expect(rubric.criteria[i]).toMatchObject({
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
      const changed = structuredClone(rubric);
      changed.criteria[0].scoring.partial[0].condition = "답만 써도 인정한다.";
      expect(family.verify({ ...draft, rubric: changed }).valid).toBe(false);
      expect(() => a.solve(q.content, {})).toThrow();
      expect(() => a.solve(q.content + " ")).toThrow();
      for (const match of q.content.matchAll(/\d+/g)) {
        const broken =
          q.content.slice(0, match.index) +
          "99999999" +
          q.content.slice(match.index + match[0].length);
        expect(() => a.solve(broken), broken).toThrow();
      }
      const sentences = q.content.slice(0, -1).split(". ");
      for (let i = 0; i < sentences.length; i++)
        expect(() =>
          a.solve(sentences.toSpliced(i, 1).join(". ") + "."),
        ).toThrow();
    },
  );
}
