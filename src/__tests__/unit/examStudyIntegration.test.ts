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
        expect(checkStudyGrid(figure, svg.replace(dots[0], ""))).toBe(false);
        const moved = dots[0].replace(/cx="[\d.]+"/, 'cx="100"');
        expect(checkStudyGrid(figure, svg.replace(dots[0], moved))).toBe(false);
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
    expect(
      strategies.every(
        (f) => f.caseCount && f.caseCount >= 12 && f.concepts?.length,
      ),
    ).toBe(true);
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
