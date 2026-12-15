import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { circleFamilies } from "@/lib/examStudy/families/reasoning/circle";
import {
  feetDrawing,
  verifyFeetDrawing,
} from "@/lib/examStudy/families/reasoning/circle/drawing";
import { solveFeet } from "@/lib/examStudy/families/reasoning/circle/solve";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  FIGURE_SVG_PRINT_MM,
  figureSvgSize,
  figureSvgViewBox,
} from "@/lib/figure/figureSvgFrame";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";

const [family] = circleFamilies;
const cases = family.cases.map((task) => {
  const [abc, acb, acute] = [...task.content.matchAll(/(\d+)°/g)].map((m) =>
    Number(m[1]),
  );
  return { task, abc, acb, acute, spec: feetDrawing(abc, acb, acute) };
});
const names = [..."ABCDEPX"];
type Point = [number, number];
type Line = [Point, Point];
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const delta = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const dot = (u: Point, v: Point) => u[0] * v[0] + u[1] * v[1];
const cross = (u: Point, v: Point) => u[0] * v[1] - u[1] * v[0];
const degree = Math.PI / 180;

function gap(point: Point, [a, b]: Line) {
  const d = delta(b, a);
  const t = Math.max(0, Math.min(1, dot(delta(point, a), d) / dot(d, d)));
  return distance(point, [a[0] + t * d[0], a[1] + t * d[1]]);
}

function angle(a: Point, v: Point, b: Point) {
  const x = distance(a, v),
    y = distance(b, v);
  return (
    Math.acos((x * x + y * y - distance(a, b) ** 2) / (2 * x * y)) / degree
  );
}

function xy(el: Element, x: string, y: string): Point {
  return [Number(el.getAttribute(x)), Number(el.getAttribute(y))];
}

// Read the typeset page itself. The engine translates the origin to fit the
// marks and labels and rounds the final SVG coordinates to 0.001 units.
function readPage(svg: string) {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  const owners: Record<string, Point> = {};
  const labels = svgLabels(svg);
  expect(labels.map((l) => l.text).sort()).toEqual(names);
  for (const { text, x, width, baseline, fontSize } of labels) {
    const group = doc.querySelector('[data-label="' + text + '"]')!;
    owners[text] = xy(group, "data-px", "data-py");
    // Check what actually places the glyphs, not just the layout metadata.
    const placement = /^translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)$/.exec(
      group.getAttribute("transform") ?? "",
    );
    expect(placement).not.toBeNull();
    const [left, base, scale] = placement!.slice(1).map(Number);
    expect(left + width! / 2).toBeCloseTo(x, 2);
    expect(base).toBeCloseTo(baseline, 2);
    expect(scale * 1000).toBeCloseTo(fontSize, 2);
    // A Roman capital is an ASCII glyph, not Mathematical Italic Capital.
    expect(group.querySelector("path")?.getAttribute("data-c")).toBe(
      text.charCodeAt(0).toString(16).toUpperCase(),
    );
  }
  const lines: Line[] = [...doc.querySelectorAll("line")].map((el) => [
    xy(el, "x1", "y1"),
    xy(el, "x2", "y2"),
  ]);
  const squares = [...doc.querySelectorAll("svg > g > path")].map((el) => {
    const d = el.getAttribute("d")!;
    expect(d).toMatch(/^M [\d.]+ [\d.]+ L [\d.]+ [\d.]+ L [\d.]+ [\d.]+$/);
    const [a, b, c, d1, e, f] = d.match(/[\d.]+/g)!.map(Number);
    return [
      [a, b],
      [c, d1],
      [e, f],
    ] as [Point, Point, Point];
  });
  expect(doc.querySelectorAll("circle")).toHaveLength(2);
  const disk = doc.querySelector('circle[fill="none"]')!;
  const xDot = doc.querySelector('circle:not([fill="none"])')!;
  expect(xy(xDot, "cx", "cy")).toEqual(owners.X);
  expect(Number(xDot.getAttribute("r"))).toBeGreaterThan(2);
  return {
    labels,
    owners,
    lines,
    squares,
    center: xy(disk, "cx", "cy"),
    radius: Number(disk.getAttribute("r")),
  };
}

function checkGeometry(
  page: ReturnType<typeof readPage>,
  { task, abc, acb, acute }: (typeof cases)[number],
) {
  const { owners, lines, squares, center, radius } = page;
  const { A, B, C, P, D, E, X } = owners;
  const rim = [A, B, P, C, A];
  expect(radius).toBeGreaterThan(0);
  for (let i = 0; i < 4; i++) {
    expect(distance(center, rim[i])).toBeCloseTo(radius, 2);
    // Positive cross products are clockwise on the page.
    expect(
      cross(delta(rim[i + 1], rim[i]), delta(rim[(i + 2) % 4], rim[i])),
    ).toBeGreaterThan(0);
  }
  const chord = (degrees: number) => 2 * radius * Math.sin(degrees * degree);
  expect(distance(A, B)).toBeCloseTo(chord(acb), 2);
  expect(distance(A, C)).toBeCloseTo(chord(abc), 2);
  expect(distance(B, C)).toBeCloseTo(chord(180 - abc - acb), 2);
  expect(distance(A, P)).toBeCloseTo(chord(90 - acute), 2);
  expect(gap(X, [A, P])).toBeLessThan(0.002);
  expect(gap(X, [B, C])).toBeLessThan(0.002);
  expect(distance(X, center)).toBeLessThan(radius);
  expect(angle(A, B, C)).toBeCloseTo(abc, 2);
  expect(angle(A, C, B)).toBeCloseTo(acb, 2);
  const cos =
    Math.abs(dot(delta(D, E), delta(B, C))) / (distance(D, E) * distance(B, C));
  expect(Math.acos(cos) / degree).toBeCloseTo(acute, 2);
  expect(angle(A, X, B)).toBeCloseTo(parseInt(task.answer, 10), 2);

  // A line that stops at B or C instead of reaching the outer foot is wrong
  // even when all labelled point coordinates happen to be right.
  expect(lines).toHaveLength(7);
  const findLine = (points: Point[]) => {
    const match = lines.filter((line) =>
      points.every((pt) => gap(pt, line) < 0.002),
    );
    expect(match).toHaveLength(1);
    return match[0];
  };
  const strokes = ["ABD", "ACE", "AP", "BC", "PD", "PE", "DE"].map((s) =>
    findLine([...s].map((name) => owners[name])),
  );
  expect(new Set(strokes).size).toBe(7);
  expect(squares).toHaveLength(2);
  for (const [i, foot] of [D, E].entries()) {
    const vertex = i === 0 ? B : C;
    expect(distance(A, foot) > distance(A, vertex)).toBe(
      task.branch === (i === 0 ? "d-past-b" : "e-past-c"),
    );
    expect(angle(A, foot, P)).toBeCloseTo(90, 2);
    const [first, corner, last] = squares.find(
      ([pt]) => gap(pt, strokes[i]) < 0.002,
    )!;
    expect(gap(last, [foot, P])).toBeLessThan(0.002);
    expect(dot(delta(first, foot), delta(vertex, A))).toBeGreaterThan(0);
    const side = distance(foot, first);
    expect(side).toBeGreaterThan(8);
    expect(distance(foot, last)).toBeCloseTo(side, 2);
    expect(distance(first, corner)).toBeCloseTo(side, 2);
    expect(distance(last, corner)).toBeCloseTo(side, 2);
    expect(angle(first, corner, last)).toBeCloseTo(90, 1);
  }
}

function checkLabels(svg: string, page: ReturnType<typeof readPage>) {
  const { labels, owners, center, radius, lines, squares } = page;
  const { width, height } = figureSvgViewBox(svg)!;
  expect(figureSvgSize(svg)).toBe("wide");
  const scale = (FIGURE_SVG_PRINT_MM.wide * 96) / (25.4 * width);
  const ink: Line[] = [...lines];
  for (const [a, b, c] of squares) ink.push([a, b], [b, c]);
  for (const [x, y] of [
    ...ink.flat(),
    [center[0] - radius, center[1] - radius],
    [center[0] + radius, center[1] + radius],
  ]) {
    expect(Math.min(x, y, width - x, height - y)).toBeGreaterThan(8);
  }
  const boxes = labels.map((label) => {
    expect(label.typeset).toBe(true);
    expect(label.anchor).toBe("middle");
    expect(label.fontSize * scale).toBeGreaterThan(13);
    const w = label.width! / 2,
      h = (label.ascent! + label.descent!) / 2;
    const x = label.x,
      y = label.baseline + label.descent! - h;
    const mid: Point = [x, y];
    const owner = owners[label.text];
    expect(
      Math.min(x - w, y - h, width - x - w, height - y - h),
    ).toBeGreaterThan(8);
    expect(distance(mid, owner)).toBeLessThan(1.25 * label.fontSize);
    for (const other of Object.values(owners))
      if (other !== owner)
        expect(distance(mid, other)).toBeGreaterThan(distance(mid, owner));
    // Even the circumscribed disk of the actual MathJax box clears every
    // stroke, both right-angle squares and the circle (including line width).
    const clearance = Math.hypot(w, h) + 2;
    expect(Math.abs(distance(mid, center) - radius)).toBeGreaterThan(clearance);
    for (const segment of ink)
      expect(gap(mid, segment)).toBeGreaterThan(clearance);
    return { x, y, w, h };
  });
  for (const [i, a] of boxes.entries())
    for (const b of boxes.slice(i + 1))
      expect(
        Math.max(
          Math.abs(a.x - b.x) - a.w - b.w,
          Math.abs(a.y - b.y) - a.h - b.h,
        ),
      ).toBeGreaterThan(4);
}

describe("중3 두 수선의 발과 교차하는 현", () => {
  beforeAll(() => {
    vi.stubEnv("STUDIO_ENGINE_URL", "");
    vi.stubEnv("VERCEL", "0");
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it("keeps the figure specification stable across last-bit math differences", () => {
    const { sin, cos, hypot } = Math;
    const perturb = (value: number, direction: number) =>
      value + direction * Number.EPSILON * Math.max(1, Math.abs(value));
    for (const direction of [-1, 1]) {
      const spies = [
        vi
          .spyOn(Math, "sin")
          .mockImplementation((x) => perturb(sin(x), direction)),
        vi
          .spyOn(Math, "cos")
          .mockImplementation((x) => perturb(cos(x), -direction)),
        vi
          .spyOn(Math, "hypot")
          .mockImplementation((...coords) =>
            perturb(hypot(...coords), direction),
          ),
      ];
      try {
        for (const { abc, acb, acute, spec } of cases)
          expect(feetDrawing(abc, acb, acute)).toEqual(spec);
      } finally {
        for (const spy of spies) spy.mockRestore();
      }
    }
  });

  it("주어진 각과 원문을 그대로 쓰고 점·직선·현은 기존 교정기를 거친다", () => {
    expect(family.id).toBe("reasoning-m3-circle-perpendicular-feet");
    expect(cases).toHaveLength(24);
    expect(new Set(cases.map(({ spec }) => JSON.stringify(spec))).size).toBe(
      24,
    );
    for (const { task, spec, abc, acb, acute } of cases) {
      expect(task.parameters).toEqual({ abc, acb, acute });
      expect(solveFeet(task.content)).toBe(task.answer);
      expect(
        verifyFeetDrawing(task.content, JSON.parse(JSON.stringify(spec))),
      ).toBe(true);
      if (task.figureSpec) expect(task.figureSpec).toEqual(spec);
      const { corrected } = proofreadReasoningCase(family, {
        ...task,
        figureSpec: spec,
      });
      expect(corrected.figureSpec).toEqual(spec);
      for (const name of names)
        expect(corrected.content).toContain("\\mathrm{" + name + "}");
      for (const line of ["AB", "AC", "AP", "BC", "DE"])
        expect(corrected.content).toContain(
          "\\overleftrightarrow{\\mathrm{" + line + "}}",
        );
      for (const chord of ["AP", "BC"])
        expect(corrected.steps.join(" ")).toContain(
          "\\overline{\\mathrm{" + chord + "}}",
        );
    }
  });

  it.each(cases)(
    "∠ABC=$abc°, ∠ACB=$acb°, 예각 $acute°의 실제 조판과 작도",
    async (entry) => {
      const result = await renderFigureSpec(entry.spec, { strict: true });
      if (!result.ok) throw new Error(result.error);
      expect(result.droppedDimensions).toBeUndefined();
      const page = readPage(result.svg);
      checkGeometry(page, entry);
      checkLabels(result.svg, page);
    },
  );

  it("모든 문항에서 점·선·표지·이름표 하나씩 누락, 좌표 변조 및 풀이 노출을 거부한다", () => {
    for (const [i, { task, spec }] of cases.entries()) {
      const verify = (data?: Record<string, unknown>) =>
        verifyFeetDrawing(task.content, data);
      expect(verify()).toBe(false);
      expect(verify({})).toBe(false);
      expect(verify(cases[(i + 1) % cases.length].spec)).toBe(false);
      for (const key of ["points", "segments", "circles", "labels", "angles"]) {
        const table = spec[key] as Record<string, unknown>;
        for (const id of Object.keys(table)) {
          const copy = { ...table };
          delete copy[id];
          expect(verify({ ...spec, [key]: copy }), key + "." + id).toBe(false);
        }
      }
      const points = spec.points as Record<string, unknown>;
      const alter = (changes: Record<string, unknown>) =>
        verify({ ...spec, points: { ...points, ...changes } });
      for (const key of "ABCP") {
        const pt = points[key] as { angle: number };
        expect(alter({ [key]: { ...pt, angle: pt.angle + 1 } })).toBe(false);
      }
      for (const key of ["D", "E", "end", "O"]) {
        const [x, y] = points[key] as Point;
        expect(alter({ [key]: [x + 0.1, y] })).toBe(false);
      }
      expect(
        alter({
          X: { type: "intersection", segments: ["DE", "BC"], dot: true },
        }),
      ).toBe(false);
      const labels = spec.labels as Record<string, unknown>;
      expect(
        verify({ ...spec, labels: { ...labels, D: labels.E, E: labels.D } }),
      ).toBe(false);
      expect(
        verify({
          ...spec,
          labels: { ...labels, X: { text: "X", dx: 0, dy: 0 } },
        }),
      ).toBe(false);
      expect(
        verify({ ...spec, labels: { ...labels, P: { text: "$P$" } } }),
      ).toBe(false);
      expect(verify({ ...spec, labels: { ...labels, O: { text: "O" } } })).toBe(
        false,
      );
      expect(
        verify({ ...spec, circles: { disk: { center: "O", radius: 151 } } }),
      ).toBe(false);
      const angles = spec.angles as Record<string, object>;
      for (const key of ["rightD", "rightE"]) {
        const changed = { ...angles, [key]: { ...angles[key], right: false } };
        expect(verify({ ...spec, angles: changed })).toBe(false);
      }
      const segments = spec.segments as Record<string, unknown>;
      // Both feet still have correct coordinates, but one is left hanging.
      expect(
        verify({
          ...spec,
          segments: { ...segments, AB: ["A", "B"], AC: ["A", "C"] },
        }),
      ).toBe(false);
      expect(
        verify({
          ...spec,
          angles: {
            ...angles,
            answer: { vertex: "X", points: ["A", "B"], label: task.answer },
          },
        }),
      ).toBe(false);
      expect(
        verify({
          ...spec,
          segments: { ...segments, BP: ["B", "P"] },
        }),
      ).toBe(false);
    }
  });

  it("순서, 각 또는 물음을 고친 원문과 해가 하나가 아닌 배치를 거부한다", () => {
    const {
      task: { content },
      spec,
    } = cases[0];
    for (const broken of [
      content.replace("B, P, C", "B, C, P"),
      content.replace("직선 AB", "선분 AB"),
      content.replace("∠AXB", "∠AXC"),
      content.replace("42°", "43°"),
      content.replace("72°", "73°"),
      content.replace("26°", "27°"),
      content + " ∠AXB=94°.",
    ])
      expect(verifyFeetDrawing(broken, spec)).toBe(false);
    for (const acute of [0, 29, 30, 31, 90, NaN])
      expect(() => feetDrawing(60, 60, acute)).toThrow();
  });
});
