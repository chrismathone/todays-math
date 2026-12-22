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
import { m2BasicTriangleSimilarity } from "@/lib/examStudy/families/reasoning/m2BasicTriangleSimilarity";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "triangle-similarity-written-teacher",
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
const section = "삼각형의 닮음 조건";
const difficulty = "기본";
const format = "서술형";
const [fromExteriorAngle, auditSasAngleRecord] = m2BasicTriangleSimilarity.map(
  createReasoningFamily,
);
const existing = "reasoning-m2-lesson-c-sss";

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

const integers = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

type Point = readonly [number, number];
type Triangle = readonly [Point, Point, Point];
const cos = (degrees: number) => Math.cos((degrees * Math.PI) / 180);
const close = (a: number, b: number) => Math.abs(a - b) < 1e-8;
const subtract = (u: Point, v: Point): Point => [u[0] - v[0], u[1] - v[1]];
const cross = (u: Point, v: Point) => u[0] * v[1] - u[1] * v[0];
const length = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function angleCos(left: Point, vertex: Point, right: Point) {
  const u = subtract(left, vertex);
  const v = subtract(right, vertex);
  return (
    (u[0] * v[0] + u[1] * v[1]) / (length(left, vertex) * length(right, vertex))
  );
}

function checkExteriorOrder(item: ExamStudyDraft) {
  const [a, x, e] = [...item.content.matchAll(/(\d+)\^\{\\circ\}\$/g)].map(
    ([, degrees]) => Number(degrees),
  ) as [number, number, number];
  // Reflect the baseline unit vector when replacing the extension with the
  // inside ray. Its dot product with BA changes sign. Enumerate internal
  // angles and the two orders, independently of the engine's parser.
  const allowed: number[][] = [];
  for (const b of integers(1, 179)) {
    if (!close(cos(b), -cos(x))) continue;
    for (const c of integers(1, 179)) {
      if (a + b + c === 180) allowed.push([a, b, c]);
    }
  }
  expect(allowed).toHaveLength(1);
  const [, b, c] = allowed[0]! as [number, number, number];
  const f = 180 - a - e;
  expect(Math.min(a, b, c, e, f)).toBeGreaterThan(0);
  expect(new Set([a, b, c]).size).toBe(3);
  const orders = [
    { name: "DEF", angles: [a, e, f] },
    { name: "DFE", angles: [a, f, e] },
  ];
  const matches = orders.filter(
    ({ angles }) => angles[1] === b && angles[2] === c,
  );
  expect(matches).toHaveLength(1);
  const { name, angles } = matches[0]!;
  expect(item.answer).toContain(
    String.raw`\triangle \mathrm{ABC}\sim\triangle \mathrm{${name}}`,
  );
  expect(item.solution).toContain(String.raw`(180-${x})^{\circ}=${b}^{\circ}`);

  // If the original exterior size is missing, both the given pair of angles
  // and the same two possible orders remain, but either choice can be true.
  const alternative = [a, c, b];
  const other = orders.find(({ name: candidate }) => candidate !== name)!;
  expect(other.angles).toEqual(alternative);
  expect(angles).not.toEqual(alternative);
  // Without the opposite-ray relation, the same numerical angle ABX
  // can be kept while replacing ABC with the alternative interior angle.
  const A: Point = [cos(x), -Math.sin((x * Math.PI) / 180)];
  const B: Point = [0, 0];
  const X: Point = [1, 0];
  const rotation = ((x + c) * Math.PI) / 180;
  const independentC: Point = [Math.cos(rotation), -Math.sin(rotation)];
  expect(angleCos(A, B, X)).toBeCloseTo(cos(x), 10);
  expect(angleCos(A, B, independentC)).toBeCloseTo(cos(c), 10);
  expect(cross(subtract(X, B), subtract(independentC, B))).not.toBeCloseTo(
    0,
    5,
  );
  return name;
}

function fixedTriangle(
  sideOne: number,
  sideTwo: number,
  angle: number,
): Triangle {
  return [
    [0, 0],
    [sideOne, 0],
    [sideTwo * cos(angle), sideTwo * Math.sin((angle * Math.PI) / 180)],
  ];
}

function checkSasRecord(item: ExamStudyDraft) {
  const lengths = [
    ...item.content.matchAll(
      /\\overline\{\\mathrm\{(AB|AC|DE|DF)\}\}=(\d+)\$/g,
    ),
  ];
  const values = Object.fromEntries(
    lengths.map(([, name, n]) => [name, Number(n)]),
  );
  const {
    AB: ab,
    AC: ac,
    DE: de,
    DF: df,
  } = values as Record<"AB" | "AC" | "DE" | "DF", number>;
  const theta = Number(/=(\d+)\^\{\\circ\}\$/.exec(item.content)![1]);
  const first = fixedTriangle(ab, ac, theta);
  const second = fixedTriangle(de, df, theta);
  expect(cross(first[1], first[2])).toBeGreaterThan(0);
  expect(cross(second[1], second[2])).toBeGreaterThan(0);
  const matchesSecond = (trial: Triangle) => {
    const scale = length(trial[0], trial[1]) / length(first[0], first[1]);
    return [
      [0, 1],
      [0, 2],
      [1, 2],
    ].every(([i, j]) =>
      close(
        length(trial[i!]!, trial[j!]!),
        length(first[i!]!, first[j!]!) * scale,
      ),
    );
  };
  // Reconstruct Cartesian points from the two sides and verify all three
  // sides in both label permutations. Compare the angle record by dot product.
  const matchesInLabelOrder = matchesSecond(second);
  const swapped: Triangle = [second[0], second[2], second[1]];
  expect(matchesSecond(swapped)).toBe(!matchesInLabelOrder);
  const aB = angleCos(first[0], first[1], first[2]);
  const atE = angleCos(second[0], second[1], second[2]);
  const atF = angleCos(second[0], second[2], second[1]);
  expect(close(atE, atF)).toBe(false);
  expect(close(aB, atF)).toBe(!matchesInLabelOrder);
  expect(close(aB, atE)).toBe(matchesInLabelOrder);
  const order = matchesInLabelOrder ? "DEF" : "DFE";
  expect(item.answer).toContain(
    String.raw`\triangle \mathrm{ABC}\sim\triangle \mathrm{${order}}`,
  );
  expect(item.answer).toContain(
    matchesInLabelOrder ? "기록은 틀렸다" : "기록은 맞다",
  );
  if (matchesInLabelOrder)
    expect(item.solution).toContain(
      String.raw`\overline{\mathrm{DF}}=\overline{\mathrm{DE}}`,
    );

  // Without equal included angles, the same adjacent sides give a triangle
  // with a different scaled third side for the intended correspondence.
  const changed = fixedTriangle(de, df, theta + 10);
  expect(matchesSecond(changed)).toBe(false);
  expect(matchesSecond([changed[0], changed[2], changed[1]])).toBe(false);
  // Equal side lengths would let the two other angle labels be exchanged.
  const isosceles = fixedTriangle(de, de, theta);
  expect(angleCos(isosceles[0], isosceles[1], isosceles[2])).toBeCloseTo(
    angleCos(isosceles[0], isosceles[2], isosceles[1]),
    10,
  );
  expect(item.figureSpec).toBeNull();
  return !matchesInLabelOrder;
}

function checkExteriorSvg(svg: SVGSVGElement) {
  const lines = [...svg.querySelectorAll("line")];
  expect(lines).toHaveLength(4);
  const dashed = lines.filter((line) => line.hasAttribute("stroke-dasharray"));
  expect(dashed).toHaveLength(1);
  const byName = Object.fromEntries(
    ["A", "B", "C", "X"].map((name) => {
      const label = svg.querySelector(`g[data-label="${name}"]`)!;
      expect(
        label.querySelector(
          `path[data-c="${name.charCodeAt(0).toString(16).toUpperCase()}"]`,
        ),
      ).toBeTruthy();
      return [
        name,
        [
          Number(label.getAttribute("data-px")),
          Number(label.getAttribute("data-py")),
        ] as Point,
      ];
    }),
  ) as Record<"A" | "B" | "C" | "X", Point>;
  const { A, B, C, X } = byName;
  expect(B[0]).toBeGreaterThan(X[0]);
  expect(C[0]).toBeGreaterThan(B[0]);
  expect(X[1]).toBe(B[1]);
  expect(C[1]).toBe(B[1]);
  expect(cross(subtract(A, B), subtract(C, B))).not.toBe(0);
  expect(angleCos(A, B, X)).toBeLessThan(0);
  expect(angleCos(A, B, C)).toBeGreaterThan(0);
  expect(dashed[0]?.getAttribute("x1")).toBe(String(B[0]));
  expect(dashed[0]?.getAttribute("x2")).toBe(String(X[0]));
  expect(
    [...svg.querySelectorAll("path")].filter(
      (path) =>
        !path.closest("[data-label]") &&
        /\bA\b/.test(path.getAttribute("d") ?? ""),
    ),
  ).toHaveLength(1);
}

describe("J20602 basic written triangle similarity", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", () => {
    const angleOrders = new Set<string>();
    const recordBranches = new Set<boolean>();
    for (const family of [fromExteriorAngle, auditSasAngleRecord]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const caseCount = 32;
      for (let variant = 0; variant < caseCount; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === fromExteriorAngle)
          angleOrders.add(checkExteriorOrder(item));
        else recordBranches.add(checkSasRecord(item));

        const rubric = item.rubric;
        if (rubric?.revision !== 2) throw Error("Expected a revision 2 rubric");
        expect(rubric.totalPoints).toBe(5);
        if (family === fromExteriorAngle) {
          expect(rubric.criteria[0]?.scoring.partial[0]?.condition).toContain(
            String.raw`$180^{\circ}$`,
          );
        }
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
        for (const name of ["AB", "AC", "CB", "DE", "DF"]) {
          for (const [, notation] of (
            item.content +
            item.solution +
            item.answer
          ).matchAll(/\$([^$]+)\$/g)) {
            if (notation!.includes(`{${name}}`)) {
              expect(notation).toContain(
                String.raw`\overline{\mathrm{${name}}}`,
              );
            }
          }
        }
        for (const [, equation] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        ))
          expect(() =>
            katex.renderToString(equation!, { strict: "error" }),
          ).not.toThrow();
      }
      expect(prompts.size).toBe(caseCount);
    }
    expect(angleOrders).toEqual(new Set(["DEF", "DFE"]));
    expect(recordBranches).toEqual(new Set([false, true]));
  }, 60_000);

  it("strictly renders the exterior arc and collinear extension", async () => {
    const item = fromExteriorAngle.generate(0, 0);
    const rendered = await renderFigureSpec(item.figureSpec, { strict: true });
    if (!rendered.ok) throw Error(rendered.error);
    const doc = new DOMParser().parseFromString(rendered.svg, "image/svg+xml");
    checkExteriorSvg(doc.documentElement as unknown as SVGSVGElement);
    expect(rendered.droppedDimensions).toBeUndefined();
  });

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20602",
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
      new Set([existing, fromExteriorAngle.id, auditSasAngleRecord.id]),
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
      [1, "bfb9f226218b85d4300577096798ffd9f9c6fb56741f7ee8ac126fbeeb82d7fe"],
      [18, "a28a29532188436b2c10c36d6fa9db68c8ddc52c00a30bfbed181ca748768f5a"],
      [79, "424970ae871acc4e02a35ec1f412aa280c3a86b34acd8aefb506f0da4ecd042f"],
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
        familyIds: [fromExteriorAngle.id, auditSasAngleRecord.id],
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
      if (item.familyId === fromExteriorAngle.id) {
        expect(diagram).toBeTruthy();
        checkExteriorSvg(diagram!);
      } else expect(diagram).toBeNull();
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
    expect(first.filter((row) => row.figureSvg)).toHaveLength(1);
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
        unit: { grade: course, chapter: "6. 도형의 닮음", section },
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
