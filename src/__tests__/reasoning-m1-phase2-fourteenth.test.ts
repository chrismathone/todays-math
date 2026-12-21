import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2FourteenthFamilies as authors } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2Fourteenth";
import { m1WrittenPhase2FourteenthTargets as targets } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2Fourteenth/targets";

const math = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/gu)].map(([, expression]) => expression);

function checkTransfer({ content, answer, figureSpec }: ExamStudyDraft) {
  expect(figureSpec).toBeNull();
  const [whole, sentShare, returnedShare, ratio] = math(content);
  const total = Number(whole);
  const p = Number(sentShare.match(/^\\frac\{1\}\{(\d+)\}$/u)?.[1]);
  const q = Number(returnedShare.match(/^\\frac\{1\}\{(\d+)\}$/u)?.[1]);
  if (content.includes("나는 방금 받은 수")) {
    const matches = [];
    for (let a = 1; a < total; a++) {
      const sent = a / p;
      const returned = sent / q;
      if (
        Number.isInteger(sent) &&
        Number.isInteger(returned) &&
        a - sent + returned === Number(ratio)
      )
        matches.push([a, total - a, returned]);
    }
    expect(matches).toEqual([math(answer).map(Number)]);
    return;
  }
  const [a, b] = ratio.split(":").map(Number);
  // Undo the second transfer from its remainder, then the first transfer.
  const finalB = (total * b) / (a + b);
  const sentBack = finalB / (q - 1);
  const remainingA = total - finalB - sentBack;
  const sentFirst = remainingA / (p - 1);
  const initialA = remainingA + sentFirst;
  const initialB = total - initialA;
  for (const value of [
    finalB,
    sentBack,
    remainingA,
    sentFirst,
    initialA,
    initialB,
  ]) {
    expect(Number.isInteger(value)).toBe(true);
    expect(value).toBeGreaterThan(0);
  }
  expect(math(answer).map(Number)).toEqual([initialA, initialB, sentBack]);
}

type XY = [number, number];
type Drawing = {
  points: Record<string, XY | { x: number; y: number; dot: boolean }>;
  labels: Record<string, { text: string }>;
  segments: Record<
    string,
    { points: [string, string]; stroke_width?: number; dash?: string }
  >;
};

function parseNumber(text: string) {
  const frac = text.trim().match(/^(-?)\\(?:d|t)?frac\{(-?\d+)\}\{(\d+)\}$/u);
  return frac
    ? ((frac[1] ? -1 : 1) * Number(frac[2])) / Number(frac[3])
    : Number(text);
}

function checkGraph({ content, answer, figureSpec }: ExamStudyDraft) {
  expect(math(content)).toEqual(["\\mathrm{P}", "x"]);
  const { points, labels, segments } = figureSpec as Drawing;
  const axes = ["x", "y"].map((axis, dimension) => {
    const ticks = Object.entries(labels).filter(([name]) =>
      name.startsWith(`${axis}Tick`),
    );
    const scale = (
      points[ticks.find(([, label]) => label.text === "1")![0]] as XY
    )[dimension];
    for (const [name, label] of ticks)
      expect((points[name] as XY)[dimension]).toBe(scale * Number(label.text));
    return scale;
  });
  const [start, end] = segments.proportion.points.map(
    (name) => points[name] as XY,
  );
  const signed = ([x, y]: XY) =>
    (end[0] - start[0]) * (y - start[1]) - (end[1] - start[1]) * (x - start[0]);
  const P = points.P as { x: number; y: number; dot: boolean };
  expect(P.dot).toBe(true);
  expect(labels.P.text).toBe("P");
  expect(signed([P.x, P.y])).toBeCloseTo(0);
  expect(signed([0, 0])).toBeCloseTo(0);
  const edges = Object.values(segments).filter((edge) => edge.dash === "7 4");
  expect(edges).toHaveLength(4);
  const hits: XY[] = [];
  for (const edge of edges) {
    const [a, b] = edge.points.map((name) => points[name] as XY);
    expect(a[0] === b[0] || a[1] === b[1]).toBe(true);
    const fa = signed(a);
    const fb = signed(b);
    if (
      Math.abs(fa) > 1e-6 &&
      Math.abs(fb) > 1e-6 &&
      Math.sign(fa) === Math.sign(fb)
    )
      continue;
    const t = fa / (fa - fb);
    const hit: XY = axes.map(
      (scale, i) => (a[i] + t * (b[i] - a[i])) / scale,
    ) as XY;
    if (hits.every(([x, y]) => Math.hypot(hit[0] - x, hit[1] - y) > 1e-6))
      hits.push(hit);
  }
  hits.sort(([x], [y]) => x - y);
  expect(hits).toHaveLength(2);
  const coordinates = math(answer).map((position) =>
    position.slice(1, -1).split(",").map(parseNumber),
  );
  expect(coordinates).toHaveLength(2);
  for (const [i, xy] of coordinates.entries()) {
    expect(hits[i][0]).toBeCloseTo(xy[0]);
    expect(hits[i][1]).toBeCloseTo(xy[1]);
  }
}

describe("중1 일차방정식의 활용과 정비례 그래프 심화하", () => {
  const concepts = new Map(
    getConceptBlankCoreGradeBank("중1").concepts.map((c) => [c.id, c.section]),
  );
  for (const author of authors) {
    it(`checks all printed givens and native grading for ${author.id}`, () => {
      const family = createReasoningFamily(author);
      expect(family.directSelectionOnly).toBe(true);
      const size = author.id === "reasoning-m1-lower-return-transfer" ? 12 : 8;
      expect(family.paramDomain).toMatchObject({ kind: "finite", size });
      for (const id of targets[author.id])
        expect(concepts.get(id)?.split("::").at(-1)).toBe(author.section);
      for (const id of author.prerequisites ?? []) {
        expect(concepts.has(id)).toBe(true);
        expect(targets[author.id]).not.toContain(id);
      }
      for (const index of author.cases.keys()) {
        const item = family.generate(0, index);
        expect(family.generate(89 * size, index)).toEqual(item);
        expect(item.difficulty).toBe("심화하");
        if (author.geometryPoints) checkGraph(item);
        else checkTransfer(item);
        expect(family.verify(item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "다른 답" }).valid).toBe(false);
        expect(
          family.verify({ ...item, figureSpec: item.figureSpec ? null : {} })
            .valid,
        ).toBe(false);
        expect(item.solution).not.toMatch(
          /(?:^|\n)\s*(?:\d+[.)]|[①-⑩])|[?？]/u,
        );
        const rubric = item.rubric;
        if (rubric?.revision !== 2) throw Error("Expected native rubric");
        expect(rubric.totalPoints).toBe(7);
        expect(rubric.criteria.map((c) => [c.role, c.points])).toEqual([
          ["method", 2],
          ["method", 2],
          ["method", 2],
          ["answer", 1],
        ]);
        for (const [i, criterion] of rubric.criteria.slice(0, 3).entries()) {
          expect(criterion.scoring.partial).toMatchObject([{ points: 1 }]);
          expect(criterion.carryForward).toMatchObject({
            rule: "preserve-method-points",
            fromFactKeys: ["step-1", "step-2"].slice(0, i),
          });
          expect(item.solution).toContain(criterion.expected);
          expect(
            family.verify({
              ...item,
              solution: item.solution!.replace(criterion.expected, ""),
            }).valid,
          ).toBe(false);
        }
        for (const field of [
          item.content,
          item.answer,
          item.solution,
          JSON.stringify(rubric).replaceAll("\\\\", "\\"),
        ]) {
          for (const expression of math(field ?? "")) {
            expect(
              renderToString(expression, {
                strict: "error",
                throwOnError: true,
              }),
            ).toContain("katex");
            expect(
              expression.replace(/\\mathrm\{[^}]+\}|\\[a-zA-Z]+/gu, ""),
            ).not.toMatch(/[A-Z]/u);
          }
        }
      }
    });
  }

  it("requires the graph to distinguish multiple answers to the same printed stem", () => {
    const author = authors.find((author) => author.geometryPoints)!;
    const family = createReasoningFamily(author);
    const rows = author.cases.map((_, index) => family.generate(0, index));
    expect(new Set(rows.map((row) => row.content)).size).toBe(1);
    expect(new Set(rows.map((row) => row.answer)).size).toBeGreaterThan(1);
    for (const row of rows) expect(() => author.solve(row.content)).toThrow();
    expect(
      family.verify({ ...rows[0], figureSpec: rows[1].figureSpec }).valid,
    ).toBe(false);
  });
});
