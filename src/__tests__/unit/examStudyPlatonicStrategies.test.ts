import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M1_PLATONIC_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1PlatonicStrategies";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";
import { toTex } from "@/lib/figure/labelTex";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "platonic-teacher",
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
afterEach(() => vi.unstubAllEnvs());

const course = "중1";
const section = "정다면체";
const format = "객관식";
const [paintedFace, faceCenters] = M1_PLATONIC_STRATEGIES_MCQ;

function practiceRequest(body: unknown, print = false) {
  return new Request(
    `http://localhost/api/exam/practice${print ? "/resolve" : ""}`,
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

function verifySVG(svg: string, sides: number) {
  const labels = svgLabels(svg);
  expect(labels.map(({ text }) => text).sort()).toEqual(
    ["A", "B", "C", "D", "E"].slice(0, sides),
  );
  expect(labels.every(({ typeset }) => typeset)).toBe(true);
  expect(labels.map(({ text }) => toTex(text))).toEqual(
    labels.map(({ text }) => "\\mathrm{" + text + "}"),
  );
  expect(svg.match(/<line /g)).toHaveLength(sides);
}

function edgeCount(faces: readonly (readonly number[])[]) {
  return new Set(
    faces.flatMap((face) =>
      face.map((a, i) => {
        const b = face[(i + 1) % face.length];
        return [Math.min(a, b), Math.max(a, b)].join("/");
      }),
    ),
  ).size;
}

// Test-only face lists, with vertices numbered in cyclic order within each face.
const tetrahedron = [
  [0, 1, 2],
  [0, 1, 3],
  [1, 2, 3],
  [2, 0, 3],
];
const cube = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [1, 2, 6, 5],
  [2, 3, 7, 6],
  [3, 0, 4, 7],
];
const icosahedron = Array.from({ length: 5 }, (_, i) => {
  const next = (i + 1) % 5;
  return [
    [0, 1 + i, 1 + next],
    [1 + i, 1 + next, 6 + i],
    [6 + i, 6 + next, 1 + next],
    [11, 6 + i, 6 + next],
  ];
}).flat();

function centerMesh(faces: readonly (readonly number[])[]) {
  return [...new Set(faces.flat())].map((vertex) => {
    const incident = faces.flatMap((face, index) =>
      face.includes(vertex) ? [index] : [],
    );
    const ring = [incident[0]];
    while (ring.length < incident.length) {
      const current = faces[ring.at(-1)!];
      const next = incident.find(
        (index) =>
          !ring.includes(index) &&
          current.filter((v) => faces[index].includes(v)).length === 2,
      );
      if (next === undefined) throw new Error("Invalid cyclic face adjacency");
      ring.push(next);
    }
    return ring;
  });
}

const meshes = [
  tetrahedron,
  cube,
  centerMesh(cube),
  centerMesh(icosahedron),
  icosahedron,
];
const fixtures = meshes.map((faces) => ({
  faces,
  centered: centerMesh(faces),
  edges: edgeCount(faces),
}));

describe("J10702 advanced Platonic solids", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== paintedFace.id && family.id !== faceCenters.id,
    );
    expect(families.length - oldFamilies.length).toBe(2);
    const request = {
      course,
      difficulty: "심화상",
      format,
      count: 10,
      maxPerFamily: 4,
      seed: 18,
    };
    const current = await generateExamStudy(request, { families });
    const previous = await generateExamStudy(request, {
      families: oldFamilies,
    });
    expect(current.questions).toHaveLength(4);
    expect(current).toEqual(previous);
  });

  it("balances ten directly selected items and pins the print recipe", async () => {
    const difficulty = "심화상";
    const catalog = await GET(
      new Request(
        `http://localhost/api/exam/practice?course=${encodeURIComponent(course)}`,
      ),
    );
    expect(catalog.status).toBe(200);
    const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
      await catalog.json();
    const familyIds = data.families
      .filter(
        (f) =>
          f.unitSections.includes(section) &&
          f.formats.includes(format) &&
          (!f.difficulties.length || f.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const oldResponse = await POST(
      practiceRequest({
        course,
        difficulty,
        format,
        familyIds: familyIds.filter(
          (id) => id !== paintedFace.id && id !== faceCenters.id,
        ),
        seed: 18,
        count: 10,
        maxPerFamily: 4,
      }),
    );
    expect(oldResponse.status).toBe(200);
    const { data: oldSheet }: { data: ExamStudyGeneration } =
      await oldResponse.json();
    expect(oldSheet.deliveredCount).toBe(4);
    const oldPrint = await resolve(
      practiceRequest(
        { recipe: oldSheet.recipe, expectedDigest: oldSheet.digest },
        true,
      ),
    );
    expect(oldPrint.status).toBe(200);
    expect(await oldPrint.json()).toEqual({
      data: { digest: oldSheet.digest, deliveredCount: 4 },
    });
    for (const [seed, balanced] of [
      [1, true],
      [18, true],
      [18, false],
      [79, true],
      [302, true],
    ] as const) {
      const response = await POST(
        practiceRequest({
          course,
          difficulty,
          format,
          familyIds,
          seed,
          count: 10,
          maxPerFamily: 4,
          ...(balanced ? { preferDistinctFamilies: true } : {}),
        }),
      );
      expect(response.status).toBe(200);
      const { data: sheet }: { data: ExamStudyGeneration } =
        await response.json();
      expect(sheet.status).toBe("complete");
      expect(sheet.questions).toHaveLength(10);
      expect(
        new Set(sheet.questions.map(({ contentDigest }) => contentDigest)).size,
      ).toBe(10);
      const counts = [
        paintedFace.id,
        faceCenters.id,
        "mcq:중1:two-platonic-solids-face-edge-budget",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === paintedFace.id) {
          expect(item.figureSvg).toBeTruthy();
          verifySVG(
            item.figureSvg!,
            Object.keys(item.figureSpec?.points as object).length,
          );
        }
      }
      if (seed === 1 || seed === 18 || seed === 79) {
        const printed = await resolve(
          practiceRequest(
            { recipe: sheet.recipe, expectedDigest: sheet.digest },
            true,
          ),
        );
        expect(printed.status).toBe(200);
        expect(await printed.json()).toEqual({
          data: { digest: sheet.digest, deliveredCount: 10 },
        });
      }
    }
  }, 30_000);

  it("enumerates actual face adjacencies and checks the alternatives when conditions are removed", async () => {
    const drawn = new Set<number>();
    const centerBranches = new Set<boolean>();
    for (const family of [paintedFace, faceCenters]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const index = CHOICE_MARKS.findIndex((mark) => mark === item.answer);
        const answer = Number(/^\$(\d+)\$$/.exec(choices[index])?.[1]);
        expect(choices).toHaveLength(5);
        expect(new Set(choices).size).toBe(5);
        for (const mark of CHOICE_MARKS) {
          expect(family.verify({ ...item, answer: mark }).valid).toBe(
            mark === item.answer,
          );
        }
        expect(item.solution.split("\n\n")).toHaveLength(3);
        expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
        for (const [, formula] of (
          item.content +
          "\n" +
          item.solution
        ).matchAll(/\$([^$\n]+)\$/g)) {
          expect(formula).not.toMatch(
            /(?:\\angle|\\triangle|\\overline\{)(?!\\mathrm\{)/,
          );
          expect(() =>
            katex.renderToString(formula, { strict: "error" }),
          ).not.toThrow();
        }

        const n = (key: string) => Number(item.parameters[key]);
        const angleSum = (sides: number) => (sides - 2) * 180;
        if (family === paintedFace) {
          const sides = n("sides");
          const total = n("totalAngle");
          const spec = item.figureSpec!;
          const ring = Object.values(
            spec.segments as Record<string, [string, string]>,
          ).map(([corner]) => corner);
          const coordinates = spec.points as Record<string, [number, number]>;
          const edgeLengths = ring.map((label, position) => {
            const [x, y] = coordinates[label];
            const [u, v] = coordinates[ring[(position + 1) % sides]];
            return Math.hypot(x - u, y - v);
          });
          expect(ring).toHaveLength(sides);
          for (const length of edgeLengths)
            expect(length).toBeCloseTo(edgeLengths[0]);
          const interiorCosine = Math.cos(((sides - 2) * Math.PI) / sides);
          for (const [i, label] of ring.entries()) {
            const [x, y] = coordinates[label];
            const [a, b] = coordinates[ring[(i + sides - 1) % sides]];
            const [c, d] = coordinates[ring[(i + 1) % sides]];
            const cosine =
              ((a - x) * (c - x) + (b - y) * (d - y)) /
              (edgeLengths[i] * edgeLengths[(i + sides - 1) % sides]);
            expect(cosine).toBeCloseTo(interiorCosine);
          }
          if (!drawn.has(sides)) {
            const svg = await renderFigureSpec(spec, { strict: true });
            if (!svg.ok) throw new Error(svg.error);
            expect(svg.droppedDimensions).toBeUndefined();
            verifySVG(svg.svg, sides);
            expect(family.verify({ ...item, figureSpec: null }).valid).toBe(
              false,
            );
            drawn.add(sides);
          }

          const withShape = meshes.filter((mesh) => mesh[0].length === sides);
          const matching = withShape.filter((mesh) => {
            const atVertex = mesh.filter((face) =>
              face.includes(mesh[0][0]),
            ).length;
            return atVertex * (angleSum(sides) / sides) === total;
          });
          expect(matching).toHaveLength(1);
          const marked = item.parameters.marked as readonly string[];
          const positions = marked.map((name) => ring.indexOf(name));
          const exactOne = (
            mesh: readonly (readonly number[])[],
            positions: number[],
          ) => {
            const painted = positions.map((index) => mesh[0][index]);
            return mesh
              .slice(1)
              .filter(
                (face) =>
                  face.filter((vertex) => painted.includes(vertex)).length ===
                  1,
              ).length;
          };
          expect(exactOne(matching[0], positions)).toBe(answer);
          if (sides === 3) {
            // Another regular triangular solid fits the painted face when the angle total is erased.
            expect(
              withShape.some((mesh) => exactOne(mesh, positions) !== answer),
            ).toBe(true);
          } else {
            // Keep the number marked and change their positions.
            const differentArrangement = Array.from(
              { length: 2 ** sides },
              (_, mask) => ring.flatMap((_, j) => (mask & (1 << j) ? [j] : [])),
            ).filter((indices) => indices.length === positions.length);
            expect(
              differentArrangement.some(
                (indices) => exactOne(matching[0], indices) !== answer,
              ),
            ).toBe(true);
          }
        } else {
          expect(item.figureSpec).toBeNull();
          const oldCount = n("originalCount");
          const newCount = n("newCount");
          const total = n("total");
          const increases = item.parameters.increases === true;
          const marks = n("edgeMarks");
          centerBranches.add(increases);
          const isMore = ({ faces, centered }: (typeof fixtures)[number]) =>
            centered.length > faces.length;
          const markCount = ({ centered }: (typeof fixtures)[number]) =>
            new Set(centered.flat()).size + marks * edgeCount(centered);
          const withAngle = fixtures.filter(
            ({ faces, centered }) =>
              angleSum(faces[0].length) * oldCount +
                angleSum(centered[0].length) * newCount ===
              total,
          );
          const matching = withAngle.filter(
            (fixture) =>
              isMore(fixture) === increases &&
              fixture.centered.length !== fixture.faces.length,
          );
          expect(matching).toHaveLength(1);
          expect(edgeCount(matching[0].centered)).toBe(matching[0].edges);
          expect(markCount(matching[0])).toBe(answer);
          expect(
            withAngle.some(
              (fixture) =>
                isMore(fixture) !== increases && markCount(fixture) !== answer,
            ),
          ).toBe(true);
          expect(
            fixtures.some(
              (fixture) =>
                isMore(fixture) === increases &&
                !withAngle.includes(fixture) &&
                fixture.centered.length !== fixture.faces.length &&
                markCount(fixture) !== answer,
            ),
          ).toBe(true);
        }
      }
    }
    expect(drawn.size).toBe(3);
    expect(centerBranches.size).toBe(2);
  });
});
