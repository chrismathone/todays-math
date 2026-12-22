import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { ExamStudyResults } from "@/components/exam-practice/ExamStudyResults";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import { prepareReasoningAdoption } from "@/lib/examStudy/adoptReasoning";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m2BasicRightCongruence } from "@/lib/examStudy/families/reasoning/m2BasicRightCongruence";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "right-congruence-written-teacher",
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
        throw Error("Exam study must not access a database");
      },
    },
  ),
}));

beforeEach(() => {
  vi.stubEnv("AUTH_URL", "http://localhost");
  vi.stubEnv("NEXTAUTH_URL", "");
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const course = "중2";
const section = "직각삼각형의 합동";
const difficulty = "기본";
const format = "서술형";
const [proveParallelPairs, sumPerpendicularDistances] =
  m2BasicRightCongruence.map(createReasoningFamily);
const existing = "reasoning-m2-lesson-access-right-correspondence";

function practiceRequest(body: unknown, print = false) {
  return new Request(
    "http://localhost/api/exam/practice" + (print ? "/resolve" : ""),
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      body: JSON.stringify(body),
    },
  );
}

type Point = readonly [number, number];
const subtract = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1]];
const dot = (u: Point, v: Point) => u[0] * v[0] + u[1] * v[1];
const cross = (u: Point, v: Point) => u[0] * v[1] - u[1] * v[0];
const length = (u: Point) => Math.hypot(...u);
const zero: Point = [0, 0];

function checkPanels(item: ExamStudyDraft) {
  const [, ac, bc] = /\{BD\}\}=(\d+)\$, \$\\overline\{\\mathrm\{BC\}\}=(\d+)\$/
    .exec(item.content)!
    .map(Number);
  const points = item.figureSpec!.points as Record<
    "A" | "B" | "C" | "D",
    Point
  >;
  const { A, B, C, D } = points;
  const AB = subtract(B, A);
  const AC = subtract(C, A);
  const BC = subtract(C, B);
  const AD = subtract(D, A);
  const BD = subtract(D, B);
  const unit = length(AC) / ac!;
  expect(length(BC) / unit).toBeCloseTo(bc!);
  expect(length(BD) / unit).toBeCloseTo(ac!);
  expect(length(AD) / unit).toBeCloseTo(bc!);
  expect(dot(AC, BC)).toBe(0);
  expect(dot(AD, BD)).toBe(0);
  expect(cross(AB, AC) * cross(AB, AD)).toBeLessThan(0);
  expect(cross(AC, BD)).toBe(0);
  expect(cross(BC, AD)).toBe(0);
  expect(item.answer).toContain(String.raw`\overline{\mathrm{AD}}=${bc}`);
  const edges = [AC, subtract(B, C), BD, subtract(A, D)];
  const turns = edges.map((edge, i) =>
    Math.sign(cross(edge, edges[(i + 1) % 4]!)),
  );
  expect(new Set(turns).size).toBe(1);
  expect(turns[0]).not.toBe(0);

  // Moving D to the same side by reflection keeps the right angle,
  // common hypotenuse and BD's length, but loses parallelism.
  const sameSide: Point = [D[0], -D[1]];
  const newBD = subtract(sameSide, B);
  expect(dot(subtract(sameSide, A), newBD)).toBe(0);
  expect(length(newBD)).toEqual(length(BD));
  expect(cross(AB, AC) * cross(AB, subtract(sameSide, A))).toBeGreaterThan(0);
  expect(cross(AC, newBD)).not.toBe(0);

  // If the given leg equality is absent, the right angle can still hold
  // at a different D on the opposite side.
  const differentLeg: Point = [C[0], -C[1]];
  const otherBD = subtract(differentLeg, B);
  expect(dot(subtract(differentLeg, A), otherBD)).toBe(0);
  expect(length(otherBD)).not.toEqual(length(AC));
  expect(cross(AC, otherBD)).not.toBe(0);
  // If the angle at D is not fixed, exchanging the components of BD
  // preserves its length and side but generally changes the conclusion.
  const notRight: Point = [BD[1] * -1, BD[0] * -1];
  expect(length(notRight)).toEqual(length(BD));
  expect(notRight[1]).toBeGreaterThan(0);
  expect(dot(notRight, [AB[0] + notRight[0], notRight[1]])).not.toBe(0);
  expect(cross(notRight, AC)).not.toBe(0);
}

function checkRails(item: ExamStudyDraft) {
  const [oa, ap, ob, printedBq, printedPh] = [
    ...item.content.matchAll(/=(\d+)\$/g),
  ].map(([, value]) => Number(value)) as [
    number,
    number,
    number,
    number,
    number,
  ];
  const inferHypotenuse = item.parameters.inferHypotenuse === true;
  const { A, B, H, K, O, P, Q } = item.figureSpec!.points as Record<
    "A" | "B" | "H" | "K" | "O" | "P" | "Q",
    Point
  >;
  const OH = subtract(H, O);
  expect(length(OH)).toBeGreaterThan(0);
  expect(cross(OH, subtract(K, O))).toBe(0);
  expect(dot(OH, subtract(K, O))).toBeLessThan(0);
  expect(cross(subtract(P, O), subtract(Q, O))).toBe(0);
  expect(dot(subtract(P, O), subtract(Q, O))).toBeLessThan(0);
  const unit = length(subtract(P, A)) / ap;
  const bq = inferHypotenuse ? oa + ap - ob : printedBq;
  expect(length(subtract(O, A)) / unit).toBeCloseTo(oa);
  expect(length(subtract(O, B)) / unit).toBeCloseTo(ob);
  expect(length(subtract(Q, B)) / unit).toBeCloseTo(bq);
  expect(oa + ap).toBeCloseTo(length(subtract(P, O)) / unit);
  expect(ob + bq).toBeCloseTo(length(subtract(Q, O)) / unit);
  expect(P[0]).toBeGreaterThan(A[0]);
  expect(A[0]).toBeGreaterThan(O[0]);
  expect(O[0]).toBeGreaterThan(B[0]);
  expect(B[0]).toBeGreaterThan(Q[0]);
  expect(dot(subtract(P, H), OH)).toBe(0);
  expect(dot(subtract(Q, K), OH)).toBe(0);
  // The area of the parallelogram spanned by OH and a point vector
  // gives the perpendicular distance without applying congruence.
  const distance = (V: Point) =>
    Math.abs(cross(OH, subtract(V, O))) / length(OH) / unit;
  if (inferHypotenuse) {
    const foot = Number(/모두 \$(\d+)\$/.exec(item.content)![1]);
    expect(length(OH) / unit).toBeCloseTo(foot);
    expect(length(subtract(K, O)) / unit).toBeCloseTo(foot);
    expect(distance(P)).toBeCloseTo(Math.sqrt((oa + ap) ** 2 - foot ** 2));
    expect(distance(Q)).toBeCloseTo(distance(P));
    expect(item.answer).toContain(String.raw`\overline{\mathrm{BQ}}=${bq}`);
    return;
  }
  const ph = printedPh;
  expect(distance(P)).toBeCloseTo(ph);
  expect(distance(P) + distance(Q)).toBeCloseTo(2 * ph);
  expect(item.answer).toContain(`+${ph}=${2 * ph}$`);

  // Relax the second outer length, leaving the same lines, P and B.
  const farther: Point = [(5 / 4) * Q[0], (5 / 4) * Q[1]];
  expect(cross(subtract(farther, O), subtract(Q, O))).toBe(0);
  expect(farther[0]).toBeLessThan(B[0]);
  expect(distance(farther)).not.toBeCloseTo(distance(P));
  // The second ray can instead turn about O, keeping all the lengths
  // measured from O but changing the acute angle and the distance.
  const rotatedQ: Point = [-Q[1], -Q[0]];
  const rotatedB: Point = [-B[1], -B[0]];
  expect(length(subtract(rotatedQ, O))).toBe(length(subtract(Q, O)));
  expect(length(subtract(rotatedQ, rotatedB))).toBe(length(subtract(Q, B)));
  expect(cross(subtract(rotatedQ, O), subtract(P, O))).not.toBe(0);
  expect(distance(rotatedQ)).not.toBeCloseTo(distance(P));
  // If the given altitude is omitted, rotate both rays together while
  // keeping the supporting line fixed. This preserves all four lengths.
  const rotatedP: Point = [-P[1], -P[0]];
  expect(length(subtract(rotatedP, O))).toBe(length(subtract(P, O)));
  expect(cross(subtract(rotatedP, O), subtract(rotatedQ, O))).toBe(0);
  expect(2 * distance(rotatedP)).not.toBeCloseTo(2 * distance(P));
}

function checkRightSvg(svg: SVGSVGElement, panel: boolean) {
  const labels = panel ? "ABCD" : "ABHKOPQ";
  const points = new Map<string, Point>();
  for (const name of labels) {
    const label = svg.querySelector(`g[data-label="${name}"]`)!;
    expect(label).toBeTruthy();
    expect(
      label.querySelector(
        `path[data-c="${name.charCodeAt(0).toString(16).toUpperCase()}"]`,
      ),
    ).toBeTruthy();
    points.set(name, [
      Number(label.getAttribute("data-px")),
      Number(label.getAttribute("data-py")),
    ]);
  }
  const vertex = (name: string) => points.get(name) ?? zero;
  const rightAngles = panel ? ["ACB", "BDA"] : ["PHO", "QKO"];
  // 변 이음 조각(엔진 2026-12-18 «모서리 홈»)은 직각 표지가 아니다.
  const paths = [...svg.querySelectorAll("path")].filter(
    (path) =>
      !path.closest("[data-label]") &&
      path.getAttribute("data-figure-role") !== "corner-join",
  );
  for (const [p, q, r] of rightAngles) {
    const u = subtract(vertex(p!), vertex(q!));
    const v = subtract(vertex(r!), vertex(q!));
    // The editor serializes SVG locations to three decimal places.
    expect(dot(u, v) / (length(u) * length(v))).toBeCloseTo(0, 4);
  }
  expect(svg.querySelectorAll("line")).toHaveLength(panel ? 5 : 4);
  expect(svg.querySelectorAll("line[stroke-dasharray]")).toHaveLength(
    panel ? 1 : 0,
  );
  expect(paths).toHaveLength(2);
  for (const path of paths) expect(path.getAttribute("d")).toMatch(/^M.+L.+L/);
}

describe("J20502 basic written right triangle congruence", () => {
  it("independently checks 96 placements, condition removal, and marking criteria", async () => {
    for (const family of [proveParallelPairs, sumPerpendicularDistances]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const caseCount = family === proveParallelPairs ? 32 : 64;
      for (let variant = 0; variant < caseCount; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        const panel = family === proveParallelPairs;
        if (panel) checkPanels(item);
        else checkRails(item);

        const figure = await renderFigureSpec(item.figureSpec, {
          strict: true,
        });
        if (!figure.ok) throw Error(figure.error);
        const doc = new DOMParser().parseFromString(
          figure.svg,
          "image/svg+xml",
        );
        checkRightSvg(doc.documentElement as unknown as SVGSVGElement, panel);
        expect(figure.droppedDimensions).toBeUndefined();
        const rubric = item.rubric;
        if (rubric?.revision !== 2) throw Error("Expected a revision 2 rubric");
        expect(rubric.totalPoints).toBe(5);
        expect(
          rubric.criteria.map(({ points, role }) => [points, role]),
        ).toEqual([
          [2, "method"],
          [2, "method"],
          [1, "answer"],
        ]);
        for (const method of rubric.criteria.slice(0, 2)) {
          expect(method.scoring.partial).toHaveLength(1);
          expect(method.scoring.partial[0]?.points).toBe(1);
          expect(method.scoring.partial[0]?.condition).toBeTruthy();
          expect(item.solution).toContain(method.expected);
        }
        expect(rubric.criteria.at(-1)?.expected).toBe(item.answer);
        expect(family.verify(item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
        expect(
          family.verify({ ...item, solution: item.solution.split("\n")[0]! })
            .valid,
        ).toBe(false);
        expect(
          family.verify({
            ...item,
            content: item.content + " 조건을 바꾸었다.",
          }).valid,
        ).toBe(false);
        const expectedMethod = panel
          ? String.raw`\text{RHS}`
          : item.parameters.inferHypotenuse
            ? String.raw`\mathrm{ASA}`
            : String.raw`\text{RHA}`;
        expect(item.solution).toContain(expectedMethod);
        const printableMath = [
          item.content,
          item.answer,
          item.solution,
          ...rubric.criteria.flatMap((criterion) => [
            criterion.expected,
            ...criterion.scoring.partial.map(({ condition }) => condition),
          ]),
        ].join("\n");
        expect(printableMath).toContain(
          String.raw`\overline{\mathrm{${panel ? "AD" : item.parameters.inferHypotenuse ? "OK" : "QK"}}}`,
        );
        for (const [, equation] of printableMath.matchAll(/\$([^$]+)\$/g))
          expect(() =>
            katex.renderToString(equation!, { strict: "error" }),
          ).not.toThrow();
      }
      expect(prompts.size).toBe(caseCount);
    }
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20502",
      ),
    ).toMatchObject({ grade: course, section });
    const catalog = await GET(
      new Request(
        "http://localhost/api/exam/practice?course=" +
          encodeURIComponent(course),
      ),
    );
    expect(catalog.status).toBe(200);
    const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
      await catalog.json();
    const familyIds = data.families
      .filter(
        (row) =>
          row.unitSections.includes(section) &&
          row.formats.includes(format) &&
          row.difficulties.includes(difficulty),
      )
      .map(({ id }) => id);
    expect(new Set(familyIds)).toEqual(
      new Set([existing, proveParallelPairs.id, sumPerpendicularDistances.id]),
    );

    for (const seed of [1, 18, 79, 3, 37, 102]) {
      const base = {
        course,
        difficulty,
        format,
        seed,
        count: 10,
        maxPerFamily: 4,
        preferDistinctFamilies: true,
      };
      const response = await POST(practiceRequest({ ...base, familyIds }));
      expect(response.status).toBe(200);
      const { data: result }: { data: ExamStudyGeneration } =
        await response.json();
      expect(result.status).toBe("complete");
      expect(result.questions).toHaveLength(10);
      expect(
        new Set(result.questions.slice(0, 3).map(({ familyId }) => familyId)),
      ).toEqual(new Set(familyIds));
      expect(
        familyIds
          .map((id) => result.questions.filter((q) => q.familyId === id).length)
          .sort(),
      ).toEqual([3, 3, 4]);
      expect(
        new Set(result.questions.map(({ contentDigest }) => contentDigest))
          .size,
      ).toBe(10);
      const printed = await resolve(
        practiceRequest(
          { recipe: result.recipe, expectedDigest: result.digest },
          true,
        ),
      );
      expect(printed.status).toBe(200);
      expect(await printed.json()).toEqual({
        data: { digest: result.digest, deliveredCount: 10 },
      });
    }

    for (const [seed, expectedDigest] of [
      [1, "46a654faebbfd7e476352ea946930c6247f92f30aac26eb5811d0298eacd525c"],
      [18, "11a0474ef88343d53a189b23a3bfe0dee79d7646f7ccc71cedf39a3e439b6b24"],
      [79, "059fed90dc88b77f7655e0940ac88366149fad37e83a7aaa051c80bc19e1aef8"],
    ] as const) {
      const recipe = {
        course,
        difficulty,
        format,
        familyIds: [existing],
        seed,
        count: 10,
        maxPerFamily: 4,
        preferDistinctFamilies: true,
      };
      const printed = await resolve(
        practiceRequest({ recipe, expectedDigest }, true),
      );
      expect(printed.status).toBe(200);
      expect(await printed.json()).toEqual({
        data: { digest: expectedDigest, deliveredCount: 4 },
      });
    }

    const response = await POST(
      practiceRequest({
        course,
        difficulty,
        format,
        familyIds: [proveParallelPairs.id, sumPerpendicularDistances.id],
        seed: 18,
        count: 2,
        maxPerFamily: 1,
      }),
    );
    const { data: result }: { data: ExamStudyGeneration } =
      await response.json();
    expect(result.status).toBe("complete");
    const { container, getByRole } = render(
      <ExamStudyResults
        result={result}
        busy={false}
        onRegenerate={() => {}}
        onOutput={() => {}}
      />,
    );
    expect(getByRole("heading", { name: "만든 연습 2문항" })).toBeTruthy();
    for (const item of result.questions) {
      const card = getByRole("heading", { name: item.title }).closest("li")!;
      const answerPanel = within(card)
        .getByText("정답·풀이 보기")
        .closest("details")!;
      expect(answerPanel.open).toBe(false);
      expect(card.querySelector("math")).toBeTruthy();
      expect(card.querySelector("math mover")).toBeTruthy();
      const diagram = card.querySelector<SVGSVGElement>(
        "[data-figure-svg] svg",
      );
      expect(diagram).toBeTruthy();
      checkRightSvg(diagram!, item.familyId === proveParallelPairs.id);
      fireEvent.click(within(card).getByText("정답·풀이 보기"));
      expect(answerPanel.open).toBe(true);
      expect(within(card).getByText("채점 기준 · 총 5점")).toBeTruthy();
      expect(answerPanel.querySelectorAll("math").length).toBeGreaterThan(4);
      const printable = studyProblem(item);
      expect(printable.nativeDescriptive?.modelAnswer).toBe(item.solution);
      expect(printable.nativeDescriptive?.requirements[0]?.text).toBe(
        item.content,
      );
      expect(printable.nativeDescriptive?.rubric).toEqual(item.rubric);
    }
    expect(container.querySelector(".katex-error")).toBeNull();
    const adoption = reasoningAdoptionRequestSchema.parse({
      recipe: result.recipe,
      expectedDigest: result.digest,
      itemIds: result.questions.map(({ id }) => id),
    });
    const first = prepareReasoningAdoption(adoption, result);
    const { data: rerun }: { data: ExamStudyGeneration } = await (
      await POST(practiceRequest(adoption.recipe))
    ).json();
    expect(rerun).toEqual(result);
    expect(prepareReasoningAdoption(adoption, rerun)).toEqual(first);
    expect(new Set(first.map(({ externalId }) => externalId)).size).toBe(2);
    expect(first.filter((row) => row.figureSvg)).toHaveLength(2);
    expect(() =>
      prepareReasoningAdoption(adoption, {
        ...result,
        questions: result.questions.map((item) => ({
          ...item,
          figureSvg: "<svg/>",
        })),
      }),
    ).toThrow("그림");
    for (const [index, row] of first.entries()) {
      const item = result.questions[index]!;
      expect(row).toMatchObject({
        unit: { grade: course, chapter: "5. 도형의 성질", section },
        difficulty,
        content: item.content,
        answer: item.answer,
        solution: serializeNativeSolution(
          bankSolution(row.externalId, item.solution),
          item.rubric!,
        ),
        figureSvg: item.figureSvg,
      });
    }
  }, 100_000);
});
