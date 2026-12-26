// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type {
  ExamStudyFamily,
  ExamStudyItem,
} from "@/contracts/examStudy.contract";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import { problemCreateRequestSchema } from "@/contracts/problem.contract";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import * as bank from "@/lib/concept-blank/bank/runtime";
import {
  isReasoningRecipe,
  prepareReasoningAdoption,
} from "@/lib/examStudy/adoptReasoning";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { contentDigest, logicalKey, sha256 } from "@/lib/examStudy/identity";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { actualFormatDigest } from "@/lib/problem/actualFormat";
import { classifyFormat, classifyOrigin } from "@/lib/problem/provenance";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { studyGeneration } from "./examStudyFixtures";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/mathgen-engine/transport", () => ({
  requestEngine: () => {
    throw new Error("Local renderer only");
  },
}));

beforeEach(() => {
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("STUDIO_ENGINE_URL", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function selection(family: ExamStudyFamily, variant = 0) {
  const recipe = reasoningAdoptionRequestSchema.shape.recipe.parse({
    course: family.course,
    seed: 0,
    count: 1,
    format: "서술형",
    familyIds: [family.id],
    maxPerFamily: 1,
  });
  const base = studyGeneration(recipe);
  const draft = family.generate(0, variant);
  const item: ExamStudyItem = {
    ...draft,
    id: `exam-study:${"a".repeat(32)}`,
    course: family.course,
    familyId: family.id,
    familyVersion: family.version,
    title: family.title,
    unitSections: family.unitSections,
    logicalKey: logicalKey(family, draft.parameters),
    contentDigest: contentDigest(draft),
    seed: 0,
    variant,
    requirements: [],
    figureSvg: null,
  };
  const input = { recipe, itemIds: [item.id], expectedDigest: base.digest };
  const current = { ...base, status: "complete" as const, questions: [item] };
  return { input, current, item };
}

const families = REASONING_STUDY_FAMILIES;
const total = families.reduce(
  (n, f) => n + (f.paramDomain.kind === "finite" ? f.paramDomain.size : 0),
  0,
);
describe("등록된 추론형을 손실 없이 보관", () => {
  it(`matches all ${families.length} strategies and ${total} variants to one curriculum unit and a unique bank slot`, async () => {
    const seen = new Set<string>();
    const prompts = new Map<
      string,
      { familyKey: string; figureDigests: Set<string | null> }
    >();
    const grades = new Set<string>();
    for (const family of families) {
      const domain = family.paramDomain;
      if (domain.kind !== "finite")
        throw new Error("유한한 수학 조건이 필요합니다.");
      grades.add(family.course);
      for (let i = 0; i < domain.size; i++) {
        const { input, current, item } = selection(family, i);
        if (item.figureSpec) {
          const rendered = await renderFigureSpec(item.figureSpec, {
            strict: true,
          });
          if (!rendered.ok) throw new Error(rendered.error);
          expect(rendered.droppedDimensions ?? []).toEqual([]);
          item.figureSvg = rendered.svg;
        }
        expect(
          isReasoningRecipe(reasoningAdoptionRequestSchema.parse(input).recipe),
        ).toBe(true);
        const [row] = prepareReasoningAdoption(input, current);
        const units = CURRICULUM_UNITS.filter(
          (unit) =>
            unit.grade === row.unit.grade &&
            unit.chapter === row.unit.chapter &&
            unit.section === row.unit.section,
        );
        expect(units, family.id).toHaveLength(1);
        expect(row.familyKey).toBe(`reasoning:${family.id}`);
        expect(
          classifyOrigin({
            ...row,
            source: "manual",
            originProblemId: null,
            figureUrls: [],
          }),
        ).toBe(
          family.course.startsWith("초") ? "elem_engine" : "middle_engine",
        );
        expect(classifyFormat({ ...row, questionType: null })).toBe(
          "descriptive",
        );
        expect(row.externalId).toMatch(/^reasoning:[a-f0-9]{64}$/);
        expect(row.externalId.length).toBeLessThanOrEqual(120);
        expect(seen.has(row.externalId), family.id).toBe(false);
        seen.add(row.externalId);
        const prompt = JSON.stringify([row.unit, row.content]);
        const figureDigest = row.figureSvg ? sha256(row.figureSvg) : null;
        const previous = prompts.get(prompt);
        if (previous) {
          expect(previous.familyKey, family.id).toBe(row.familyKey);
          expect(figureDigest, family.id).not.toBeNull();
          expect(previous.figureDigests.has(null), family.id).toBe(false);
          expect(previous.figureDigests.has(figureDigest), family.id).toBe(
            false,
          );
          previous.figureDigests.add(figureDigest);
        } else {
          prompts.set(prompt, {
            familyKey: row.familyKey,
            figureDigests: new Set([figureDigest]),
          });
        }
        expect(row.actualFormat).toBe("descriptive");
        expect(classifyFormat(row)).toBe(row.actualFormat);
        expect(row.actualFormatDigest).toBe(actualFormatDigest(row));
        expect(row.figureSvg).toBe(item.figureSvg);
        expect(row.solution).toBe(
          serializeNativeSolution(
            bankSolution(row.externalId, item.solution),
            item.rubric!,
          ),
        );
        expect(row.solution).toContain(
          `채점 기준 (총 ${item.rubric!.totalPoints}점)`,
        );
        expect(
          problemCreateRequestSchema.safeParse({
            unitId: "00000000-0000-4000-8000-000000000001",
            source: "manual",
            difficulty: row.difficulty,
            problemType: row.problemType,
            content: row.content,
            answer: row.answer,
            solution: row.solution,
          }).success,
          family.id,
        ).toBe(true);
      }
    }
    expect(grades.size).toBe(7);
    expect(seen.size).toBe(total);
  }, 240_000);

  it("fails on missing, ambiguous or contradictory core concepts", () => {
    const family = families.find(
      (f) => f.representation === "text" && conceptsOfStrategy(f.id).length > 1,
    )!;
    const { input, current } = selection(family);
    const core = bank.getConceptBlankCoreGradeBank(family.course);
    const ids = conceptsOfStrategy(family.id);
    const [first, second] = core.concepts.filter((term) =>
      ids.includes(term.id),
    );
    const read = vi.spyOn(bank, "getConceptBlankCoreGradeBank");
    for (const concepts of [
      [],
      [first, first],
      [first, second, first],
      [
        first,
        { ...second, section: second.section.replace("::", "::다른 단원") },
      ],
      [first, second].map((term) => ({
        ...term,
        section: `${term.section}::추가`,
      })),
    ]) {
      read.mockReturnValueOnce({ ...core, concepts });
      expect(() => prepareReasoningAdoption(input, current)).toThrow("교재");
    }
  });

  it("requires the verified answer, steps, rubric, family version and exact displayed condition", () => {
    const { input, current, item } = selection(
      families.find((f) => f.representation === "text")!,
    );
    for (const patch of [
      { content: item.content + " 조건이 바뀜" },
      { answer: "1" },
      { solution: "" },
      { rubric: undefined },
      { figureSvg: "<svg/>" },
      { familyVersion: "old" },
      { familyId: "other" },
      { logicalKey: "different" },
      { contentDigest: "tampered" },
    ]) {
      expect(() =>
        prepareReasoningAdoption(input, {
          ...current,
          questions: [{ ...item, ...patch }],
        }),
      ).toThrow();
    }
  });

  for (const family of families.filter(
    (f) => f.representation === "figure-required",
  ))
    it(
      "rejects a missing, unsafe or incomplete diagram even with an unchanged spec digest · " +
        family.id,
      async () => {
        const { input, current, item } = selection(family);
        const rendered = await renderFigureSpec(item.figureSpec!, {
          strict: true,
        });
        if (!rendered.ok) throw new Error(rendered.error);
        const original = rendered.svg;
        const broken: (string | null)[] = [
          null,
          "<svg/>",
          "<svg><line/></svg>",
          "<svg><script>alert(1)</script></svg>",
          original.replace(/<line\b[^>]*>/, ""),

          `<svg><path/>${" ".repeat(512 * 1024)}</svg>`,
        ];
        if (item.figureSpec!.kind === "pointGrid") {
          broken.push(
            original.replace(/cx="[\d.]+"/, 'cx="1"'),
            original.replace(/cy="[\d.]+"/, 'cy="0"'),
            original.replace(/x1="[\d.]+"/, 'x1="20"'),
            original.replace(/<circle /, '<circle opacity="0" '),
            original.replace(/<circle /, '<circle transform="translate(5,0)" '),
            original.replace(/viewBox="[^"]+"/, 'viewBox="0 0 40 40"'),
            original.replace(/<circle\b[^>]*>/, "$&$&"),
            original.replace(/<circle\b[^>]*>/, (tag) =>
              tag.replace(/fill="[^"]+"/, 'fill="#ffffff"'),
            ),
          );
        } else {
          // 한글만 있는 글자(«가» · «10개»)는 조판하지 않아 `data-label` 이 없고 `<text data-mj>` 로
          // 나간다. 그림에 있는 꼴을 모두 바꾼다 — 하나도 못 바꾸면 헛도는 시험이다.
          const relabeled = ["data-label", "data-mj"]
            .map((name) =>
              original.replace(new RegExp(`${name}="[^"]+"`), `${name}="?"`),
            )
            .filter((svg) => svg !== original);
          expect(relabeled.length).toBeGreaterThan(0);
          broken.push(...relabeled);
        }
        for (const marker of original.match(
          /<circle\b[^>]*>|<path\b[^>]*\bd="M [^"]+ L [^"]+ L [^"]+"[^>]*fill="none"[^>]*>/g,
        ) ?? [])
          broken.push(original.replace(marker, ""));
        if (family.id.endsWith("perpendicular-feet"))
          expect(broken.length).toBeGreaterThanOrEqual(11);
        item.figureSvg = original;
        expect(prepareReasoningAdoption(input, current)).toHaveLength(1);
        for (const svg of broken) {
          expect(svg).not.toBe(original);
          item.figureSvg = svg;
          expect(() => prepareReasoningAdoption(input, current)).toThrow(
            "그림",
          );
        }
      },
    );
});

describe("중1 통계 · 같은 개수의 표기와 도형으로 바꿔치기할 수 없다", () => {
  it.each([
    "score-gaps",
    "reversed-leaves",
    "daily-shares",
    "retained",
    "neighbors",
    "meetings",
    "mixed",
  ])("%s · 실제 잉크와 위치, 단위, 자료의 출처까지 보존한다", async (id) => {
    const family = families.find(
      (f) => f.id === "reasoning-m1-statistics-" + id,
    )!;
    const { input, current, item } = selection(family);
    const spec = item.figureSpec!;
    const rendered = await renderFigureSpec(spec, { strict: true });
    if (!rendered.ok) throw Error(rendered.error);
    const original = rendered.svg;
    item.figureSvg = original;
    expect(prepareReasoningAdoption(input, current)[0].figureSvg).toBe(
      original,
    );

    const mutations = [
      original.replace(/data-x="[^"]+"/, 'data-x="1"'),
      original.replace(/<path\b[^>]*>/, ""),
      original.replace(/(<text\b[^>]*>)[^<]+/, "$1다른 글"),
      original.replace(/data-mj="[^"]+"/, 'data-mj="다른 글"'),
      original.replace("<text ", '<text opacity="0" '),
      original.replace("<text ", '<text dx="120" '),
      original.replace('font-size="13"', 'font-size="1"'),
      original.replace("<line ", '<line transform="translate(1,1)" '),
      original.replace(/x1="[^"]+"/, 'x1="0"'),
      original.replace(/stroke-width="[^"]+"/, 'stroke-width="80"'),
      original.replace(/viewBox="[^"]+"/, 'viewBox="0 0 20 20"'),
    ];
    if (spec.kind === "table") {
      mutations.push(
        original.replace(/<rect\b[^>]*>/, ""),
        original.replace(/<rect\b[^>]*>/, "$&$&"),
        original.replace(/height="[^"]+"/, 'height="9"'),
        original.replace(/(<text\b[^>]+)x="[^"]+"/, '$1x="1"'),
      );
    } else {
      mutations.push(
        original.replaceAll("(분)", "(초)"),
        // The anchor is still in frame, but the Korean unit is clipped.
        original.replace('viewBox="0 0 240 ', 'viewBox="0 0 233 '),
        original.replace(/<line\b[^>]*stroke-width="0.9"[^>]*>/, ""),
        original.replace(/<line\b[^>]*stroke-width="1.3"[^>]*>/, ""),
      );
      if (spec.kind === "histogram") {
        mutations.push(
          original.replace(/<rect\b[^>]*>/, ""),
          original.replace(/<rect\b[^>]*>/, "$&$&"),
          original.replace(/(<rect\b[^>]* )height="[^"]+"/, '$1height="2"'),
          original.replace(/(<rect\b[^>]* )y="[^"]+"/, '$1y="2"'),
          original.replace('stroke-width="1.15"', 'stroke-width="80"'),
          original.replace('fill="#c5d4e8"', 'fill="#ffffff"'),
        );
      } else {
        mutations.push(
          original.replace(/<polyline\b[^>]*>/, ""),
          original.replace(/<polyline\b[^>]*>/, "$&$&"),
          original.replace(/points="[^ ]+ /, 'points="1,1 '),
          original.replace('stroke-width="1.6"', 'stroke-width="0.01"'),
          original.replace(/cy="[^"]+"/, 'cy="1"'),
          original.replace(/<circle\b[^>]*>/, "$&$&"),
          original.replace(/<circle\b[^>]*>/, (tag) =>
            tag.replace('fill="#111111"', 'fill="#ffffff"'),
          ),
        );
        if (spec.series2)
          mutations.push(
            original.replace(' stroke-dasharray="5 3"', ""),
            original.replace(/<line\b[^>]*stroke-width="1.5"[^>]*>/, ""),
            original.replace(/큰 도수|작은 도수/g, (t) =>
              t === "큰 도수" ? "작은 도수" : "큰 도수",
            ),
          );
      }
    }
    for (const [i, svg] of mutations.entries()) {
      expect(svg).not.toBe(original);
      item.figureSvg = svg;
      expect(
        () => prepareReasoningAdoption(input, current),
        id + " mutation " + i,
      ).toThrow("그림");
    }

    // A different, perfectly rendered authored chart is also the wrong
    // diagram. Recomputing the digest must not legitimize its source spec.
    if (family.paramDomain.kind !== "finite")
      throw Error("유한한 사례가 필요합니다.");
    const other = Array.from({ length: family.paramDomain.size }, (_, i) =>
      family.generate(0, i),
    ).find((d) => JSON.stringify(d.figureSpec) !== JSON.stringify(spec))!;
    const swapped = await renderFigureSpec(other.figureSpec, { strict: true });
    if (!swapped.ok) throw Error(swapped.error);
    item.figureSvg = swapped.svg;
    expect(() => prepareReasoningAdoption(input, current)).toThrow("그림");
    item.figureSpec = other.figureSpec;
    item.contentDigest = contentDigest(item);
    expect(() => prepareReasoningAdoption(input, current)).toThrow("검산");
  });
});
