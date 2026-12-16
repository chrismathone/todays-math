import { expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2FifthFamilies } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2Fifth";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

type Point = [number, number];
const pairs = (text: string): Point[] =>
  [...text.matchAll(/\((-?\d+),(-?\d+)\)/g)].map(([, x, y]) => [
    Number(x),
    Number(y),
  ]);

function verifyRoutes(draft: ExamStudyDraft) {
  const [[ax, ay], [bx, by]] = pairs(draft.content);
  const crossesZero = (u: number, v: number) =>
    Math.min(u, v) < 0 && Math.max(u, v) > 0;
  const crossing = (start: Point, end: Point): Point[] => {
    const [x, y] = start;
    if (x === end[0] && crossesZero(y, end[1])) return [[x, 0]];
    if (y === end[1] && crossesZero(x, end[0])) return [[0, y]];
    return [];
  };
  const routes: [Point, Point, Point][] = [
    [
      [ax, ay],
      [bx, ay],
      [bx, by],
    ],
    [
      [ax, ay],
      [ax, by],
      [bx, by],
    ],
  ];
  const [horizontal, vertical] = draft.answer.split("이고, ");
  expect([horizontal, vertical].map(pairs)).toEqual(
    routes.map(([start, corner, end]) => [
      ...crossing(start, corner),
      ...crossing(corner, end),
    ]),
  );
}

function verifyQuadrants(draft: ExamStudyDraft) {
  const quadrants = (text: string) =>
    [...text.matchAll(/제\$(\d)\$사분면/g)].map(([, n]) => Number(n));
  const [p, q, r, s] = quadrants(draft.content);
  const rules = [
    (x: number, y: number) => x > 0 && y > 0,
    (x: number, y: number) => x < 0 && y > 0,
    (x: number, y: number) => x < 0 && y < 0,
    (x: number, y: number) => x > 0 && y < 0,
  ];
  const fits = (a: number, b: number, c: number) =>
    (rules[p - 1](a, b) || rules[q - 1](a, b)) &&
    (rules[r - 1](b, c) || rules[s - 1](b, c));
  const expected = rules.flatMap((rule, i) =>
    [-1, 1].some((a) =>
      [-1, 1].some((b) => [-1, 1].some((c) => fits(a, b, c) && rule(c, a))),
    )
      ? [i + 1]
      : [],
  );
  const [answer, ...examples] = draft.answer.split(". ").map(quadrants);
  expect(answer).toEqual(expected);
  expect(examples.flat()).toEqual(expected);
  const tuples = [...draft.answer.matchAll(/=\((-?\d+),(-?\d+),(-?\d+)\)/g)];
  expect(tuples).toHaveLength(expected.length);
  tuples.forEach(([, x, y, z], i) => {
    const [a, b, c] = [x, y, z].map(Number);
    expect(fits(a, b, c)).toBe(true);
    expect(rules[expected[i] - 1](c, a)).toBe(true);
  });
}

async function verifyGraph(draft: ExamStudyDraft) {
  const rendered = await renderFigureSpec(draft.figureSpec, { strict: true });
  if (!rendered.ok) throw new Error(rendered.error);
  expect(rendered.droppedDimensions ?? []).toEqual([]);
  const lines = [
    ...rendered.svg.matchAll(
      /<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"[^>]*>/g,
    ),
  ];
  const guides = lines.filter(([element]) =>
    element.includes('stroke-dasharray="1 4"'),
  );
  const horizontal = guides
    .filter(([, , y1, , y2]) => y1 === y2)
    .map(([, , y]) => +y)
    .sort((a, b) => b - a);
  const vertical = guides
    .filter(([, x1, , x2]) => x1 === x2)
    .map(([, x]) => +x)
    .sort((a, b) => a - b);
  expect(horizontal).toHaveLength(8);
  expect(vertical).toHaveLength(4);
  const dots = [...rendered.svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)]
    .map(([, x, y]): Point => [+x, +y])
    .sort(([x], [y]) => x - y);
  expect(dots).toHaveLength(4);
  expect(dots.map(([x]) => vertical.indexOf(x))).toEqual([-1, 0, 2, 3]);
  expect(dots[0][0]).toBe(2 * vertical[0] - vertical[1]);
  const segments = lines.filter(([element]) =>
    element.includes('stroke-width="2.6"'),
  );
  expect(segments.map(([, x1, y1, x2, y2]) => [+x1, +y1, +x2, +y2])).toEqual([
    [...dots[0], ...dots[1]],
    [...dots[2], ...dots[3]],
  ]);
  const [, list, count] =
    /후보는 \$([\d,]+)\$센티미터이다\..*?모두 \$(\d+)\$개/.exec(draft.content)!;
  const expected = list
    .split(",")
    .map(Number)
    .filter((height) => {
      const [first, before, after, last] = dots.map(([, y]) => y);
      const erased = horizontal[height - 1];
      // The rendered SVG has its origin at the top. Thus moving upwards
      // decreases the screen coordinate, even if the plotted height increases.
      return (
        [first > before, before > erased, erased > after, after > last].filter(
          Boolean,
        ).length === Number(count)
      );
    });
  expect(draft.answer).toBe(
    `가능한 높이는 모두 $${expected.join(",")}$센티미터이다.`,
  );
}

it("solves every bounded coordinate and graph case from its printed givens", async () => {
  const verifiers = [verifyRoutes, verifyQuadrants, verifyGraph];
  const sizes = [24, 32, 36];
  for (const [index, author] of m1WrittenPhase2FifthFamilies.entries()) {
    const family = createReasoningFamily(author);
    expect(family.paramDomain).toMatchObject({
      kind: "finite",
      size: sizes[index],
    });
    for (let i = 0; i < sizes[index]; i++) {
      const draft = family.generate(0, i);
      expect(family.verify(draft).valid).toBe(true);
      expect(
        family.verify({ ...draft, solution: "바뀐 문장이다." }).valid,
      ).toBe(false);
      expect(draft.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|[?？]/);
      await verifiers[index](draft);
      const rubric = draft.rubric;
      if (rubric?.revision !== 2)
        throw new Error("채점 기준 버전을 확인해야 합니다.");
      const methods = rubric.criteria.filter(
        (criterion) => criterion.role === "method",
      );
      expect(methods).toHaveLength(2);
      expect(rubric.totalPoints).toBe(5);
      expect(methods.map((method) => method.scoring.partial[0].points)).toEqual(
        [1, 1],
      );
      expect(methods[1].carryForward.fromFactKeys).toEqual([
        methods[0].factKey,
      ]);
    }
  }
});
