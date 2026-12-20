import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { chooseReasoningSet } from "@/components/exam-practice/reasoningSelection";
import type {
  ExamStudyGenerateRequest,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "integration-teacher",
      name: "통합 검사",
      role: "director",
      approvalStatus: "approved",
      menus: ["bank"],
      branchRole: "teacher",
      branchId: "local-test",
    },
  }),
}));
vi.mock("@/lib/db", () => ({
  db: new Proxy(
    {},
    {
      get() {
        throw new Error("Exam study must not access a database");
      },
    },
  ),
}));

import {
  EXAM_STUDY_PROFILES,
  examStudyFamilies,
  generateExamStudy,
  getExamStudyCatalog,
} from "@/lib/examStudy";
import {
  createExamStudy,
  resolveExamStudy,
  examStudyCatalog,
} from "@/lib/examStudyRoutes";
import {
  GET as practiceGet,
  POST as practicePost,
} from "@/app/api/exam/practice/route";
import { POST as practiceResolve } from "@/app/api/exam/practice/resolve/route";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { checkStudyGrid } from "@/lib/examStudy/studyGrid";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { M1_INCIDENCE_MCQ } from "@/lib/examStudy/families/multipleChoice/m1Incidence";
import { M2_SIMILARITY_CONDITION_MCQ } from "@/lib/examStudy/families/multipleChoice/m2SimilarityConditions";
import { M1_POLYHEDRA_MCQ } from "@/lib/examStudy/families/multipleChoice/m1Polyhedra";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

beforeEach(() => {
  // Keep the real same-origin guard independent of the runner's deployment URL.
  vi.stubEnv("AUTH_URL", "http://localhost");
  vi.stubEnv("NEXTAUTH_URL", "");
});
afterEach(() => vi.unstubAllEnvs());

const request = (body: unknown, resolve = false) =>
  new Request(
    `http://localhost/api/exam/practice${resolve ? "/resolve" : ""}`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      body: JSON.stringify(body),
    },
  );

describe("integrated registered exam-study generation", () => {
  it("requires the exterior angle to compare the two polyhedron routes", () => {
    const family = M1_POLYHEDRA_MCQ.find(({ id }) =>
      id.endsWith("shortest-boundary-walk-with-two-crossings"),
    )!;
    const observed = new Set<string>();
    for (let seed = 0; seed < 128; seed++) {
      const draft = family.generate(seed, 0);
      const exterior = Number(draft.parameters.exterior);
      const destination = Number(draft.parameters.destination);
      const first = Number(draft.parameters.first);
      const second = Number(draft.parameters.second);
      const sides = 360 / exterior;
      expect(family.verify(draft).valid).toBe(true);
      const alternatives = [15, 18, 20, 24, 30].filter(
        (size) => size >= second && size !== sides,
      );
      expect(
        alternatives.some((size) => {
          const content = draft.content.replace(
            `$${exterior}^\\circ$`,
            `$${360 / size}^\\circ$`,
          );
          return !family.verify({ ...draft, content }).valid;
        }),
      ).toBe(true);
      const rim = (x: number, y: number) => {
        const difference = Math.abs(x - y);
        return Math.min(difference, sides - difference);
      };
      const firstEdges = rim(1, first) + rim(first, destination);
      const secondEdges = rim(1, second) + rim(second, destination);
      expect(firstEdges).not.toBe(secondEdges);
      observed.add(firstEdges < secondEdges ? "first" : "second");
    }
    expect(observed).toEqual(new Set(["first", "second"]));
  });

  it("serves ten J10701 questions from three types and resolves the print recipe", async () => {
    const section = "다면체";
    const course = "중1";
    const difficulty = "심화하";
    const format = "객관식";
    const catalog = await practiceGet(
      new Request(
        `http://localhost/api/exam/practice?course=${encodeURIComponent(course)}`,
      ),
    );
    expect(catalog.status).toBe(200);
    const { data }: { data: ReturnType<typeof getExamStudyCatalog> } =
      await catalog.json();
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        (unit) => unit.prefix === "J10701",
      ),
    ).toMatchObject({ grade: course, section });
    const familyIds = data.families
      .filter(
        (family) =>
          family.unitSections.includes(section) &&
          family.formats.includes(format) &&
          (!family.difficulties.length ||
            family.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const types = [
      "mcq:중1:prism-pyramid-incidence",
      ...M1_POLYHEDRA_MCQ.map(({ id }) => id),
    ];
    for (const seed of [1, 18, 79, 302]) {
      const response = await practicePost(
        request({
          course,
          difficulty,
          format,
          familyIds,
          seed,
          count: 10,
          maxPerFamily: 10,
        }),
      );
      expect(response.status).toBe(200);
      const { data: result }: { data: ExamStudyGeneration } =
        await response.json();
      expect(result.status).toBe("complete");
      expect(result.questions).toHaveLength(10);
      expect(new Set(result.questions.map(({ familyId }) => familyId))).toEqual(
        new Set(types),
      );
      expect(
        new Set(result.questions.map(({ contentDigest }) => contentDigest))
          .size,
      ).toBe(10);
      for (const question of result.questions) {
        expect(question).toMatchObject({
          course,
          difficulty,
          questionType: format,
          figureSpec: null,
        });
        expect(question.unitSections).toContain(section);
        expect(parseProblemContent(question.content).choices).toHaveLength(5);
      }
      if (seed === 18) {
        const printed = await practiceResolve(
          request(
            { recipe: result.recipe, expectedDigest: result.digest },
            true,
          ),
        );
        expect(printed.status).toBe(200);
        expect(await printed.json()).toEqual({
          data: { digest: result.digest, deliveredCount: 10 },
        });
      }
    }
  });

  it("spreads direct J20703 practice over both verified types and replays both recipe versions", async () => {
    const course = "중2";
    const difficulty = "심화중";
    const format = "객관식";
    const section = "평행선 사이의 선분의 길이의 비";
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20703",
      ),
    ).toMatchObject({ grade: course, section });
    const familyIds = getExamStudyCatalog(course)
      .families.filter(
        (family) =>
          family.unitSections.includes(section) &&
          family.formats.includes(format) &&
          (!family.difficulties.length ||
            family.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const authored = "mcq:중2:four-parallels-two-transversals";
    const trapezoid = "legacy:mid:2-2|평행선 사이의 선분의 길이의 비|138X";
    for (const seed of [1, 18, 79]) {
      const input = {
        course,
        difficulty,
        format,
        familyIds,
        seed,
        count: 10,
        maxPerFamily: 10,
      };
      const legacyResponse = await practicePost(request(input));
      const response = await practicePost(
        request({ ...input, preferDistinctFamilies: true }),
      );
      expect(legacyResponse.status).toBe(200);
      expect(response.status).toBe(200);
      const { data: legacy }: { data: ExamStudyGeneration } =
        await legacyResponse.json();
      const { data: result }: { data: ExamStudyGeneration } =
        await response.json();
      expect(legacy.recipe).not.toHaveProperty("preferDistinctFamilies");
      expect(legacy.questions.map(({ familyId }) => familyId)).toEqual(
        Array(10).fill(authored),
      );
      expect(result.recipe.preferDistinctFamilies).toBe(true);
      expect(result.status).toBe("complete");
      expect(result.questions.map(({ familyId }) => familyId)).toEqual(
        Array.from({ length: 5 }, () => [authored, trapezoid]).flat(),
      );
      expect(
        new Set(result.questions.map(({ contentDigest }) => contentDigest))
          .size,
      ).toBe(10);
      expect(
        result.questions.filter(({ familyId }) => familyId === authored),
      ).toEqual(legacy.questions.slice(0, 5));
      for (const item of result.questions) {
        expect(item).toMatchObject({
          course,
          difficulty,
          questionType: format,
        });
        expect(parseProblemContent(item.content).choices).toHaveLength(5);
      }
      for (const generation of [legacy, result]) {
        const printed = await practiceResolve(
          request(
            { recipe: generation.recipe, expectedDigest: generation.digest },
            true,
          ),
        );
        expect(printed.status).toBe(200);
        expect(await printed.json()).toEqual({
          data: { digest: generation.digest, deliveredCount: 10 },
        });
      }
      if (seed === 18) {
        const wrongSelection = await practiceResolve(
          request(
            { recipe: legacy.recipe, expectedDigest: result.digest },
            true,
          ),
        );
        expect(wrongSelection.status).toBe(409);
      }
    }
  });

  it.each([
    {
      course: "중1",
      section: "다각형의 내각과 외각",
      difficulty: "심화하",
      format: "객관식",
    },
    {
      course: "중3",
      section: "대푯값과 산포도",
      difficulty: "심화중",
      format: "서술형",
    },
  ])(
    "continues ten-question batches and pins the print for $course $format",
    async ({ course, section, difficulty, format }) => {
      const catalogue = await practiceGet(
        new Request(
          `http://localhost/api/exam/practice?course=${encodeURIComponent(course)}`,
        ),
      );
      expect(catalogue.status).toBe(200);
      const {
        data: catalog,
      }: { data: ReturnType<typeof getExamStudyCatalog> } =
        await catalogue.json();
      const familyIds = catalog.families
        .filter(
          (family) =>
            family.unitSections.includes(section) &&
            (!family.difficulties.length ||
              family.difficulties.some((tier) => tier === difficulty)) &&
            family.formats.some((type) => type === format),
        )
        .map(({ id }) => id);
      const recipe = {
        course,
        difficulty,
        format,
        familyIds,
        count: 10,
        seed: 17,
        maxPerFamily: 10,
      };
      const served = async (input: unknown) => {
        const response = await practicePost(request(input));
        expect(response.status).toBe(200);
        return ((await response.json()) as { data: ExamStudyGeneration }).data;
      };
      const seen = new Set<string>();
      let second: ExamStudyGeneration | undefined;
      for (const seed of [17, 17, 18]) {
        const history = [...seen];
        const result = await served({
          ...recipe,
          seed,
          excludeContentDigests: history,
        });
        expect(result.status).toBe("complete");
        expect(result.deliveredCount).toBe(10);
        for (const item of result.questions) {
          expect(item).toMatchObject({
            course,
            difficulty,
            questionType: format,
          });
          expect(item.unitSections).toContain(section);
          expect(seen.has(item.contentDigest)).toBe(false);
          seen.add(item.contentDigest);
        }
        if (history.length === 10) second = result;
      }
      expect(seen.size).toBe(30);
      expect(second).toBeDefined();
      const reordered = {
        ...second!.recipe,
        excludeContentDigests: [
          ...second!.recipe.excludeContentDigests!,
        ].reverse(),
      };
      expect(await served(reordered)).toEqual(second);
      const print = await practiceResolve(
        request({ recipe: reordered, expectedDigest: second!.digest }, true),
      );
      expect(print.status).toBe(200);
      expect(await print.json()).toEqual({
        data: { digest: second!.digest, deliveredCount: 10 },
      });
      const changed = {
        ...reordered,
        excludeContentDigests: [
          ...reordered.excludeContentDigests,
          second!.questions[0].contentDigest,
        ],
      };
      expect(
        (
          await practiceResolve(
            request({ recipe: changed, expectedDigest: second!.digest }, true),
          )
        ).status,
      ).toBe(409);
    },
    60_000,
  );

  it.each([
    { code: "J10501", families: M1_INCIDENCE_MCQ, visual: false },
    { code: "J20602", families: M2_SIMILARITY_CONDITION_MCQ, visual: true },
  ])(
    "serves and resolves ten questions for $code",
    async ({ code, families, visual }) => {
      const {
        course,
        unitSections: [section],
      } = families[0];
      const catalogue = await practiceGet(
        new Request(
          `http://localhost/api/exam/practice?course=${encodeURIComponent(course)}`,
        ),
      );
      expect(catalogue.status).toBe(200);
      const { data }: { data: ReturnType<typeof getExamStudyCatalog> } =
        await catalogue.json();
      const lesson = buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        (unit) => unit.prefix === code,
      );
      expect(lesson).toMatchObject({ grade: course, section });
      const familyIds = families.map(({ id }) => id);
      for (const id of familyIds) {
        expect(data.families.find((family) => family.id === id)).toMatchObject({
          unitSections: [section],
          representation: visual ? "figure-required" : "text",
          difficulties: ["심화하"],
          formats: ["객관식"],
        });
      }
      if (visual) {
        for (const family of families) {
          const draft = family.generate(0, 0);
          const spec = structuredClone(draft.figureSpec)!;
          const angles = spec.angles as Record<string, { vertex: string }>;
          angles.second.vertex = angles.first.vertex;
          expect(family.verify({ ...draft, figureSpec: spec }).valid).toBe(
            false,
          );
          expect(family.verify({ ...draft, figureSpec: null }).valid).toBe(
            false,
          );
        }
      }
      const generate = async (seed: number, maxPerFamily: number) => {
        const res = await practicePost(
          request({
            course,
            count: 10,
            difficulty: "심화하",
            familyIds,
            format: "객관식",
            maxPerFamily,
            seed,
          }),
        );
        expect(res.status).toBe(200);
        return ((await res.json()) as { data: ExamStudyGeneration }).data;
      };
      for (const seed of [18, 79, 302]) {
        const served = await generate(seed, 5);
        expect(served.status).toBe("complete");
        expect(served.questions).toHaveLength(10);
        for (const id of familyIds)
          expect(
            served.questions.filter((item) => item.familyId === id),
          ).toHaveLength(5);
        for (const item of served.questions) {
          expect(studyProblem(item)).toMatchObject({
            grade: course,
            section,
            difficulty: "심화하",
            questionType: "multiple-choice",
          });
          if (visual) {
            expect(item.figureSvg).toMatch(/^<svg\b/);
            expect(item.figureSvg!.match(/<path d="M [^"]+ A /g)).toHaveLength(
              2,
            );
            const labels = item.familyId === familyIds[0] ? "ABCDO" : "ABCDEF";
            for (const point of labels)
              expect(item.figureSvg).toContain(`data-label="${point}"`);
          }
        }
        const single = await generate(seed, 1);
        expect(single.questions.map((item) => item.familyId).sort()).toEqual(
          [...familyIds].sort(),
        );
        if (seed === 18) {
          const resolved = await practiceResolve(
            request(
              { recipe: served.recipe, expectedDigest: served.digest },
              true,
            ),
          );
          expect(resolved.status).toBe(200);
          expect(await resolved.json()).toEqual({
            data: { digest: served.digest, deliveredCount: 10 },
          });
        }
      }
    },
    60_000,
  );

  it.each([
    {
      prefix: "J10503",
      section: "두 직선의 위치 관계",
      keys: [
        "coplanar-crossings-after-overlaying-line-sheets",
        "face-diagonals-skew-to-body-diagonal",
      ],
    },
    {
      prefix: "J10603",
      section: "다각형의 내각과 외각",
      keys: [
        "regular-polygon-entry-count-after-mixing-interior-and-exterior",
        "polygon-diagonal-split-from-difference-of-interior-angle-sums",
      ],
    },
  ])(
    "delivers ten grade-one geometry questions for $prefix across seeds",
    async ({ prefix, section, keys }) => {
      const course = "중1";
      const difficulty = "심화하";
      const format = "객관식";
      const catalogRes = await practiceGet(
        new Request(
          `http://localhost/api/exam/practice?course=${encodeURIComponent(course)}`,
        ),
      );
      expect(catalogRes.status).toBe(200);
      const {
        data: catalog,
      }: { data: ReturnType<typeof getExamStudyCatalog> } =
        await catalogRes.json();
      const lesson = buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        (unit) => unit.prefix === prefix,
      );
      expect(lesson).toMatchObject({ grade: course, section });
      const eligibleIds = catalog.families
        .filter(
          (family) =>
            family.unitSections.includes(section) &&
            (!family.difficulties.length ||
              family.difficulties.includes(difficulty)) &&
            family.formats.includes(format),
        )
        .map(({ id }) => id);
      const newIds = keys.map((key) => `mcq:${course}:${key}`);
      expect(eligibleIds).toEqual(expect.arrayContaining(newIds));
      const results: ExamStudyGeneration[] = [];
      for (const seed of [18, 79, 302]) {
        const response = await practicePost(
          request({
            course,
            difficulty,
            format,
            familyIds: eligibleIds,
            seed,
            count: 10,
            maxPerFamily: 5,
          }),
        );
        expect(response.status).toBe(200);
        const { data: result }: { data: ExamStudyGeneration } =
          await response.json();
        expect(result.status).toBe("complete");
        expect(result.questions).toHaveLength(10);
        expect(
          new Set(result.questions.map(({ logicalKey }) => logicalKey)).size,
        ).toBe(10);
        for (const item of result.questions) {
          expect(studyProblem(item)).toMatchObject({
            grade: course,
            section,
            difficulty,
            questionType: "multiple-choice",
          });
          expect(parseProblemContent(item.content).choices).toHaveLength(5);
        }
        results.push(result);
      }
      expect(new Set(results.map(({ digest }) => digest)).size).toBe(3);
      expect(
        results.flatMap(({ questions }) =>
          questions.map(({ familyId }) => familyId),
        ),
      ).toEqual(expect.arrayContaining(newIds));
      const first = results[0];
      const resolved = await practiceResolve(
        request({ recipe: first.recipe, expectedDigest: first.digest }, true),
      );
      expect(resolved.status).toBe(200);
    },
  );

  it.each([
    {
      course: "중1",
      section: "그래프의 이해",
      prefix: "J10403",
      difficulty: "심화중",
      familyIds: [
        "mcq:중1:graph-overlapping-thresholds-on-two-clocks",
        "mcq:중1:graph-equal-readings-at-paired-observation-times",
      ],
    },
    {
      course: "중2",
      section: "일차함수의 그래프와 기울기",
      prefix: "J20403",
      difficulty: "심화상",
      familyIds: ["mcq:중2:linear-slope-from-three-unchanged-readings"],
    },
  ])(
    "generates and resolves registered graph questions for $prefix",
    async ({ course, section, prefix, difficulty, familyIds }) => {
      const catalogRes = await practiceGet(
        new Request(
          `http://localhost/api/exam/practice?course=${encodeURIComponent(course)}`,
        ),
      );
      expect(catalogRes.status).toBe(200);
      const {
        data: catalog,
      }: { data: ReturnType<typeof getExamStudyCatalog> } =
        await catalogRes.json();
      expect(catalog.families.filter((f) => familyIds.includes(f.id))).toEqual(
        familyIds.map((id) =>
          expect.objectContaining({
            id,
            course,
            version: "1",
            unitSections: [section],
            formats: ["객관식"],
            difficulties: [difficulty],
          }),
        ),
      );
      const lesson = buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        (unit) => unit.prefix === prefix,
      );
      expect(lesson).toMatchObject({ grade: course, section });

      async function generate(seed: number, requestDifficulty = difficulty) {
        const response = await practicePost(
          request({
            course,
            familyIds,
            difficulty: requestDifficulty,
            seed,
            format: "객관식",
            maxPerFamily: 3,
            count: familyIds.length * 3,
          }),
        );
        expect(response.status).toBe(200);
        return ((await response.json()) as { data: ExamStudyGeneration }).data;
      }
      const result = await generate(18);
      const other = await generate(79);
      expect(await generate(18)).toEqual(result);
      expect(result.status).toBe("complete");
      expect(other.status).toBe("complete");
      expect(result.digest).not.toBe(other.digest);
      expect(new Set(result.questions.map((item) => item.familyId))).toEqual(
        new Set(familyIds),
      );
      for (const item of [...result.questions, ...other.questions]) {
        expect(studyProblem(item)).toMatchObject({
          grade: course,
          section,
          difficulty,
          questionType: "multiple-choice",
        });
        expect(parseProblemContent(item.content).choices).toHaveLength(5);
      }
      expect((await generate(18, "연산")).deliveredCount).toBe(0);
      const resolved = await practiceResolve(
        request({ recipe: result.recipe, expectedDigest: result.digest }, true),
      );
      expect(resolved.status).toBe(200);
      expect(await resolved.json()).toEqual({
        data: { digest: result.digest, deliveredCount: result.deliveredCount },
      });
    },
  );

  it("generates J30702 written tasks across the difficulty ladder and renders the seeded scatterplots", async () => {
    const course = "중3";
    const section = "산점도와 상관관계";
    const response = await practiceGet(
      new Request(
        "http://localhost/api/exam/practice?course=" +
          encodeURIComponent(course),
      ),
    );
    expect(response.status).toBe(200);
    const { data } = (await response.json()) as {
      data: ReturnType<typeof getExamStudyCatalog>;
    };
    const written = data.families.filter(
      (family) =>
        family.unitSections.includes(section) &&
        family.formats.includes("서술형"),
    );
    const configurations = [
      ["기본", "reasoning-m3-lesson-trend"],
      ["응용", "reasoning-m3-lesson-causal"],
      ["심화하", "reasoning-m3-lesson-lower-shift-scatter"],
      ["심화하", "reasoning-m3-stock-scatter-label-switch"],
      ["심화중", "reasoning-m3-range-paired-scores"],
      ["심화중", "reasoning-m3-scatter-minimum-deletion"],
      ["심화상", "reasoning-m3-range-two-samples"],
      ["심화상", "reasoning-m3-scatter-minimum-strip"],
    ] as const;
    for (const [difficulty, id] of configurations) {
      const entry = written.find((family) => family.id === id);
      expect(entry?.difficulties).toContain(difficulty);
      const seeded = id.startsWith("reasoning-m3-scatter-");
      async function run(seed: number) {
        const reply = await practicePost(
          request({
            course,
            difficulty,
            format: "서술형",
            familyIds: [id],
            count: 1,
            maxPerFamily: 1,
            seed,
          }),
        );
        expect(reply.status).toBe(200);
        const { data: result } = (await reply.json()) as {
          data: ExamStudyGeneration;
        };
        expect(result.status).toBe("complete");
        expect(result.questions[0]).toMatchObject({
          familyId: id,
          questionType: "서술형",
          difficulty,
        });
        return result.questions[0];
      }
      const first = await run(20261215);
      if (!seeded) continue;
      const next = await run(20261216);
      expect(next.content).not.toBe(first.content);
      expect(next.contentDigest).not.toBe(first.contentDigest);
      expect(await run(20261215)).toEqual(first);
      for (const question of [first, next]) {
        const figure = question.figureSpec!;
        const points = figure.points as [number, number][];
        const svg = question.figureSvg!;
        expect(figure.kind).toBe("scatterPlot");
        const coordinates = (tag: string, attribute: string) =>
          Number(new RegExp(`\\b${attribute}="([0-9.]+)"`).exec(tag)?.[1]);
        const lines = (svg.match(/<line\b[^>]*>/g) ?? []).map((tag) =>
          ["x1", "y1", "x2", "y2"].map((attr) => coordinates(tag, attr)),
        );
        const axes = lines.filter(
          ([x1, y1, x2, y2]) => Math.hypot(x2 - x1, y2 - y1) > 80,
        );
        const left = Math.min(...axes.flatMap(([x1, , x2]) => [x1, x2]));
        const right = Math.max(...axes.flatMap(([x1, , x2]) => [x1, x2]));
        const top = Math.min(...axes.flatMap(([, y1, , y2]) => [y1, y2]));
        const bottom = Math.max(...axes.flatMap(([, y1, , y2]) => [y1, y2]));
        const dots = svg.match(/<circle\b[^>]*>/g) ?? [];
        expect(dots).toHaveLength(points.length);
        expect(checkStudyGrid(figure, svg)).toBe(true);
        const [firstDot] = dots;
        if (!firstDot) throw new Error("산점도에 이동해 검산할 점이 없습니다.");
        expect(checkStudyGrid(figure, svg.replace(firstDot, ""))).toBe(false);
        const moved = firstDot.replace(/cx="[\d.]+"/, 'cx="100"');
        expect(checkStudyGrid(figure, svg.replace(firstDot, moved))).toBe(
          false,
        );
        expect(
          checkStudyGrid({ ...figure, xLabel: "(점)", yLabel: "(점)" }, svg),
        ).toBeNull();
        for (const [i, [x, y]] of points.entries()) {
          expect(coordinates(dots[i], "cx")).toBeCloseTo(
            left + (x / Number(figure.xMax)) * (right - left),
            1,
          );
          expect(coordinates(dots[i], "cy")).toBeCloseTo(
            bottom - (y / Number(figure.yMax)) * (bottom - top),
            1,
          );
        }
      }
    }
  }, 45000);

  it("serves both J30701 generated written strategies per difficulty and varies each across seeds", async () => {
    const catalog = await practiceGet(
      new Request(
        "http://localhost/api/exam/practice?course=" +
          encodeURIComponent("중3"),
      ),
    );
    expect(catalog.status).toBe(200);
    const { data } = (await catalog.json()) as {
      data: ReturnType<typeof getExamStudyCatalog>;
    };
    const strategies = data.families.filter((family) =>
      family.id.startsWith("reasoning-m3-spread-"),
    );
    expect(strategies).toHaveLength(4);
    for (const difficulty of ["심화중", "심화상"] as const) {
      const atLevel = strategies.filter((family) =>
        family.difficulties.includes(difficulty),
      );
      expect(atLevel).toHaveLength(2);
      for (const family of atLevel) {
        expect(family.unitSections).toEqual(["대푯값과 산포도"]);
        expect(family.formats).toEqual(["서술형"]);
        expect(family.caseCount).toBeGreaterThanOrEqual(12);
        expect(
          family.concepts?.every((concept) =>
            concept.id.startsWith("m3-07-01-"),
          ),
        ).toBe(true);
        expect(family.concepts?.length).toBeGreaterThan(0);
      }
      const familyIds = atLevel.map((family) => family.id);
      const run = async (seed: number) => {
        const recipe: ExamStudyGenerateRequest = {
          course: "중3",
          format: "서술형",
          difficulty,
          familyIds,
          seed,
          count: 2,
          maxPerFamily: 1,
        };
        const response = await practicePost(request(recipe));
        expect(response.status).toBe(200);
        const { data: result } = (await response.json()) as {
          data: ExamStudyGeneration;
        };
        expect(result.status).toBe("complete");
        expect(
          result.questions.map((question) => question.familyId).sort(),
        ).toEqual([...familyIds].sort());
        for (const question of result.questions) {
          expect(question.difficulty).toBe(difficulty);
          expect(question.rubric?.totalPoints).toBe(5);
          expect(question.solution).not.toMatch(
            /(?:^|\n)\s*(?:\d+[.)]|[①-⑨])|[?？]/,
          );
        }
        return result;
      };
      const seeds = [20261215, 20261216, 20261217, 20261218];
      const runs = [];
      for (const seed of seeds) runs.push(await run(seed));
      expect(await run(seeds[0])).toEqual(runs[0]);
      for (const id of familyIds) {
        const questions = runs.map(({ questions }) =>
          questions.find((question) => question.familyId === id)!,
        );
        for (const field of ["id", "contentDigest", "content"] as const) {
          expect(
            new Set(questions.map((question) => question[field])).size,
          ).toBeGreaterThan(1);
        }
      }
    }
  });

  it("keeps all nine courses available without multiplying authored families by response format", () => {
    const catalog = getExamStudyCatalog();
    expect(catalog.courses).toHaveLength(9);
    expect(catalog.profiles).toHaveLength(5);
    expect(new Set(catalog.families.map((f) => f.id)).size).toBe(
      catalog.families.length,
    );
    expect(
      catalog.families.filter((f) => f.source === "authored").length,
    ).toBeGreaterThanOrEqual(22);
  });

  it("returns only textbook concept labels and variant counts on the actual grade-5 practice route", async () => {
    const response = await examStudyCatalog(
      new Request(
        "http://localhost/api/exam/practice?course=" +
          encodeURIComponent("초5"),
      ),
    );
    expect(response.status).toBe(200);
    const { data } = (await response.json()) as {
      data: ReturnType<typeof getExamStudyCatalog>;
    };
    expect(data.coreConceptCounts).toEqual({ 초5: 197 });
    expect(data.families.every((f) => f.course === "초5")).toBe(true);
    const strategies = data.families.filter(
      (f) => f.practiceGroup === "reasoning",
    );
    const registered = new Map(examStudyFamilies().map((f) => [f.id, f]));
    for (const strategy of strategies) {
      const family = registered.get(strategy.id);
      expect(family?.paramDomain.kind, strategy.id).toBe("finite");
      if (family?.paramDomain.kind !== "finite") continue;
      expect(strategy.caseCount, strategy.id).toBe(family.paramDomain.size);
      expect(strategy.caseCount, strategy.id).toBeGreaterThanOrEqual(
        family.directSelectionOnly ? 4 : 12,
      );
      expect(strategy.concepts?.length, strategy.id).toBeGreaterThan(0);
    }
    const flash = strategies.find(
      (f) => f.id === "reasoning-g5-flash-intervals",
    );
    expect(flash?.concepts?.map((c) => c.id)).toEqual([
      "e5-1-2-5-c2",
      "e5-1-2-5-c3",
    ]);
    expect(JSON.stringify(strategies)).not.toMatch(
      /"(answer|solution|parameters|cases)"\s*:/,
    );
  });

  it.each(EXAM_STUDY_PROFILES)(
    "plans the actual authored and legacy registry for $id",
    async (profile) => {
      const result = await generateExamStudy(
        {
          course: profile.course,
          profileId: profile.id,
          count: 12,
          seed: 20261018,
          format: "혼합",
          maxPerFamily: 3,
        },
        {
          // Family renderer tests and the real API test below verify the SVG transport.
          prepare: async (item) => ({
            ok: true,
            figureSvg: item.figureSpec
              ? '<svg xmlns="http://www.w3.org/2000/svg"/>'
              : null,
          }),
        },
      );
      expect(result.profileId).toBe(profile.id);
      expect(result.schoolEvidence).toEqual(profile.scope);
      expect(result.deliveredCount).toBeGreaterThan(0);
      expect(result.questions.length).toBe(result.deliveredCount);
      expect(new Set(result.questions.map((q) => q.logicalKey)).size).toBe(
        result.deliveredCount,
      );
      expect(new Set(result.questions.map((q) => q.contentDigest)).size).toBe(
        result.deliveredCount,
      );
      expect(
        result.questions.every(
          (q) =>
            q.course === profile.course &&
            q.content &&
            q.answer &&
            q.solution &&
            (!q.figureSpec || q.figureSvg),
        ),
      ).toBe(true);
      if (
        result.requirements.some((r) => r.status !== "full") ||
        result.deliveredCount < 12
      )
        expect(result.status).toBe("partial");
      for (const q of result.questions.filter(
        (q) => q.questionType === "서술형",
      ))
        expect(q.rubric?.criteria.length).toBeGreaterThan(1);
    },
  );

  it.each(["초3", "초4", "초5", "초6", "중1", "중2", "중3"] as const)(
    "%s · generates every reasoning strategy in valid batches and rechecks the exact sets for print",
    async (course) => {
      const catalog = getExamStudyCatalog(course);
      const registered = catalog.families.filter(
        (f) => f.practiceGroup === "reasoning",
      );
      expect(registered.length).toBeGreaterThanOrEqual(20);
      const made = new Set<string>();
      const output: ExamStudyGeneration["questions"][number][] = [];
      const max = catalog.limits.maxQuestions;
      if (registered.length > max) {
        const excess = await createExamStudy(
          request({
            course,
            format: "서술형",
            seed: 0,
            count: max + 1,
            maxPerFamily: 1,
            familyIds: registered.slice(0, max + 1).map((f) => f.id),
          }),
        );
        expect(excess.status).toBe(400);
      }
      for (let start = 0; start < registered.length; start += max) {
        const chosen = chooseReasoningSet(
          registered,
          Math.min(registered.length - start, max),
          [],
          start,
          made,
        );
        expect(chosen.size).toBe(Math.min(registered.length - start, max));
        const recipe: ExamStudyGenerateRequest = {
          course,
          format: "서술형",
          seed: 20261213,
          count: chosen.size,
          maxPerFamily: 1,
          familyIds: [...chosen],
        };
        const response = await createExamStudy(request(recipe));
        expect(response.status).toBe(200);
        const result = (await response.json()).data as ExamStudyGeneration;
        expect(result.status).toBe("complete");
        expect(result.questions).toHaveLength(chosen.size);
        expect(new Set(result.questions.map((q) => q.familyId))).toEqual(
          chosen,
        );
        for (const q of result.questions) {
          expect(made.has(q.familyId)).toBe(false);
          made.add(q.familyId);
          output.push(q);
        }
        expect(result.requirements).toHaveLength(0);
        expect(
          result.questions.every(
            (q) => q.rubric?.revision === 2 && q.questionType === "서술형",
          ),
        ).toBe(true);

        const resolved = await resolveExamStudy(
          request(
            { recipe: result.recipe, expectedDigest: result.digest },
            true,
          ),
        );
        expect(resolved.status).toBe(200);
        expect((await resolved.json()).data.digest).toEqual(result.digest);
        const altered = await resolveExamStudy(
          request(
            {
              recipe: { ...result.recipe, seed: recipe.seed + 1 },
              expectedDigest: result.digest,
            },
            true,
          ),
        );
        expect(altered.status).toBe(409);
      }
      expect(made).toEqual(new Set(registered.map((f) => f.id)));
      expect(output).toHaveLength(registered.length);
      if (course === "중3") {
        const figure = output.find(
          (q) => q.familyId === "reasoning-m3-secant-areas",
        );
        expect(figure?.figureSvg).toMatch(/<svg[\s>]/);
        expect(figure?.figureSvg).toContain(
          'data-label="$\\overline{\\mathrm{PC}}=',
        );
      }
    },
    60_000,
  );

  it("runs authenticated API → actual math → strict Python SVG → reproducible output confirmation", async () => {
    const recipe: ExamStudyGenerateRequest = {
      course: "중1",
      profileId: "daeryun-m1",
      requirementIds: ["graph.piecewise-multi-claim"],
      count: 1,
      seed: 20261018,
      format: "단답형",
      maxPerFamily: 1,
    };
    const response = await createExamStudy(request(recipe));
    expect(response.status).toBe(200);
    const result = (await response.json()).data as ExamStudyGeneration;
    expect(result.status).toBe("complete");
    expect(result.questions).toHaveLength(1);
    expect(result.questions[0]!.figureSvg).toMatch(/<svg[\s>]/);
    expect(result.questions[0]!.figureSvg!.length).toBeGreaterThan(500);
    const family = examStudyFamilies().find(
      (f) => f.id === result.questions[0]!.familyId,
    )!;
    expect(family.verify(result.questions[0]!).valid).toBe(true);
    const resolved = await resolveExamStudy(
      request({ recipe: result.recipe, expectedDigest: result.digest }, true),
    );
    expect(resolved.status).toBe(200);
    expect((await resolved.json()).data.digest).toBe(result.digest);
    const changed = await resolveExamStudy(
      request(
        {
          recipe: { ...result.recipe, seed: 20261019 },
          expectedDigest: result.digest,
        },
        true,
      ),
    );
    expect(changed.status).toBe(409);
  }, 60_000);
});
