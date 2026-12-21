import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2ThirteenthPlaneFamilies as authors } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2ThirteenthPlane";
import { m1WrittenPhase2ThirteenthPlaneTargets as targets } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2ThirteenthPlane/targets";

const math = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].map(([, expression]) => expression);
const input = (text: string) =>
  math(text)
    .filter((v) => /^\d+(?:\^\\circ)?$/.test(v))
    .map(parseFloat);
const output = (text: string) =>
  math(text)
    .flatMap(
      (v) => v.match(/(?:^|=)(\d+)(?:\^\\circ|\\,\\mathrm\{cm\})?$/)?.[1] ?? [],
    )
    .map(Number);
type XY = [number, number];
type Check = (item: ExamStudyDraft) => void;
const points = (item: ExamStudyDraft) =>
  item.figureSpec!.points as Record<string, XY>;
const sub = ([x, y]: XY, [u, v]: XY): XY => [x - u, y - v];
const length = (a: XY, b: XY) => Math.hypot(...sub(a, b));
const cross = ([x, y]: XY, [u, v]: XY) => x * v - y * u;
const dot = ([x, y]: XY, [u, v]: XY) => x * u + y * v;
const magnitude = (a: XY, b: XY, c: XY) =>
  (Math.atan2(
    Math.abs(cross(sub(a, b), sub(c, b))),
    dot(sub(a, b), sub(c, b)),
  ) *
    180) /
  Math.PI;

const checks: Record<string, Check> = {
  "reasoning-m1-lower-opposite-angle-log"({ content, answer }) {
    const [sum, reading] = input(content);
    const minor = (a: number, b: number) =>
      Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
    const openings = new Set<number>();
    const feasible: number[][] = [];
    // Fix direction OA at zero and use reflection to place OB above it.
    for (let b = 1; b < 90; b++) {
      for (let t = 1; t < b; t++) {
        const recordedAtC = minor(180, t);
        if (recordedAtC + minor(b + 180, t) !== sum) continue;
        openings.add(b);
        if (recordedAtC === reading) feasible.push([b, minor(t, b)]);
      }
    }
    expect([...openings]).toEqual(output(answer).slice(0, 1));
    expect(feasible).toEqual(
      answer.includes("맞을 수 있고") ? [output(answer)] : [],
    );
  },
  "reasoning-m1-lower-overlapping-bases"(item) {
    const [end, middle, slant] = input(item.content);
    const { A, B, C, D, P, Q } = points(item);
    const scale = length(A, B) / end;
    expect(A[1]).toBe(B[1]);
    expect(B[1]).toBe(C[1]);
    expect(C[1]).toBe(D[1]);
    expect([A[0], B[0], C[0], D[0]]).toEqual(
      [A[0], B[0], C[0], D[0]].sort((x, y) => x - y),
    );
    expect(P[1]).toBeLessThan(A[1]);
    expect(Q[1]).toBeLessThan(A[1]);
    expect(length(B, C) / scale).toBeCloseTo(middle);
    expect(length(C, D) / scale).toBeCloseTo(end);
    expect(length(A, P) / scale).toBeCloseTo(slant);
    expect(magnitude(P, A, C)).toBeCloseTo(magnitude(Q, D, B));
    expect(magnitude(P, C, A)).toBeCloseTo(magnitude(Q, B, D));
    // Compare the ordered sides directly, without using either production proof.
    for (const [[F, G, H], [I, J, K]] of [
      [
        [A, P, C],
        [D, Q, B],
      ],
      [
        [C, P, B],
        [B, Q, C],
      ],
    ]) {
      expect(length(F, G)).toBeCloseTo(length(I, J));
      expect(length(G, H)).toBeCloseTo(length(J, K));
      expect(length(H, F)).toBeCloseTo(length(K, I));
    }
    expect(item.answer).toContain(
      "\\mathrm{APC}\\equiv\\triangle \\mathrm{DQB}",
    );
    expect(item.answer).toContain(
      "\\mathrm{CPB}\\equiv\\triangle \\mathrm{BQC}",
    );
    const [base, oblique] = output(item.answer);
    expect(length(D, B) / scale).toBeCloseTo(base);
    expect(length(D, Q) / scale).toBeCloseTo(oblique);
  },
  "reasoning-m1-lower-crossing-pairs"({ content, answer, parameters }) {
    const [lost] = input(content);
    const counts: {
      n: number;
      total: number;
      lost: number;
      overlap: number;
    }[] = [];
    for (let n = 4; n <= 13; n++) {
      const vertices: XY[] = Array.from({ length: n }, (_, i) => {
        const t = (i * 2 * Math.PI) / n;
        return [Math.cos(t), Math.sin(t)];
      });
      const diagonals = vertices.flatMap((_, u) =>
        vertices.flatMap((__, v) =>
          u + 1 < v && v - u < n - 1 ? [[u, v]] : [],
        ),
      );
      let total = 0;
      let lost = 0;
      let overlap = 0;
      for (const [i, [a, b]] of diagonals.entries()) {
        for (const [c, d] of diagonals.slice(i + 1)) {
          if (new Set([a, b, c, d]).size < 4) continue;
          const [A, B, C, D] = [a, b, c, d].map((v) => vertices[v]);
          const ab = (p: XY) => cross(sub(B, A), sub(p, A));
          const cd = (p: XY) => cross(sub(D, C), sub(p, C));
          if (ab(C) * ab(D) < 0 && cd(A) * cd(B) < 0) {
            total++;
            const endpoints = [a, b, c, d];
            if (
              endpoints.includes(0) ||
              (parameters.twoVertices && endpoints.includes(1))
            )
              lost++;
            if (endpoints.includes(0) && endpoints.includes(1)) overlap++;
          }
        }
      }
      counts.push({ n, total, lost, overlap });
    }
    expect(counts.at(-1)!.lost).toBeGreaterThan(lost);
    expect(
      counts
        .filter((x) => x.lost === lost)
        .map((x) =>
          parameters.twoVertices ? [x.n, x.total, x.overlap] : [x.n, x.total],
        ),
    ).toEqual([output(answer)]);
  },
  "reasoning-m1-lower-shared-apex-turns"(item) {
    const [sum, difference] = input(item.content);
    const { A, B, C, D, E, P, Q, X, Y } = points(item);
    const sameRay = (p: XY, from: XY, q: XY) => {
      expect(cross(sub(p, from), sub(q, from))).toBeCloseTo(0, 6);
      expect(dot(sub(p, from), sub(q, from))).toBeGreaterThan(0);
    };
    sameRay(D, A, B);
    sameRay(E, A, C);
    sameRay(P, E, D);
    sameRay(Q, D, E);
    sameRay(X, C, B);
    sameRay(Y, B, C);
    expect(length(A, D)).toBeLessThan(length(A, B));
    expect(length(A, E)).toBeLessThan(length(A, C));
    expect(length(E, P)).toBeGreaterThan(length(E, D));
    expect(length(D, Q)).toBeGreaterThan(length(D, E));
    expect(length(C, X)).toBeGreaterThan(length(C, B));
    expect(length(B, Y)).toBeGreaterThan(length(B, C));
    if (item.parameters.innerFirst) {
      expect(magnitude(A, D, E) + magnitude(A, E, D)).toBeCloseTo(sum);
      expect(magnitude(A, B, X)).toBeCloseTo(difference);
    } else {
      expect(magnitude(A, D, P) + magnitude(A, E, Q)).toBeCloseTo(sum);
      expect(magnitude(A, B, X) - magnitude(A, C, Y)).toBeCloseTo(difference);
    }
    const figureAngles = [
      magnitude(B, A, C),
      magnitude(A, B, X),
      magnitude(A, C, Y),
    ];
    for (const [i, v] of output(item.answer).entries())
      expect(figureAngles[i]).toBeCloseTo(v);
    expect(output(item.answer)).toHaveLength(3);
  },
  "reasoning-m1-lower-clipped-corner-turns"({ content, answer, parameters }) {
    const [first, second, remaining] = input(content);
    const feasible: number[][] = [];
    if (parameters.inverse) {
      const [interior, newTurns] = [first, second];
      for (let n = 3; n <= 360; n++) {
        for (let k = 1; k * 2 <= n; k++) {
          if ((n + k - 2) * 180 === interior && 360 * k === n * newTurns)
            feasible.push([n, k, interior]);
        }
      }
      expect(feasible).toEqual([output(answer)]);
      return;
    }
    // Convert the two new exterior measurements to the corner triangle's
    // base angles, then compare the corner angle to regular polygons.
    const corner = 180 - first - second;
    for (let n = 3; n <= 360; n++) {
      if (180 - 360 / n !== corner) continue;
      for (let k = 1; k * 2 <= n; k++) {
        if ((n - k) * (360 / n) !== remaining) continue;
        expect(Math.min(first, second)).toBeGreaterThan(0);
        const interior =
          n * corner - k * corner + k * (180 - first) + k * (180 - second);
        feasible.push([n, k, interior]);
      }
    }
    expect(feasible).toEqual([output(answer)]);
  },
};

describe("중1 각·합동·다각형 심화하", () => {
  const concepts = new Map(
    getConceptBlankCoreGradeBank("중1").concepts.map((c) => [c.id, c.section]),
  );
  expect(new Set(authors.map((author) => author.section)).size).toBe(5);

  for (const author of authors) {
    it(
      "verifies every printed proof and the native rubric for " + author.id,
      () => {
        const family = createReasoningFamily(author);
        expect(family.directSelectionOnly).toBe(true);
        const size = [
          "reasoning-m1-lower-overlapping-bases",
          "reasoning-m1-lower-crossing-pairs",
          "reasoning-m1-lower-shared-apex-turns",
          "reasoning-m1-lower-clipped-corner-turns",
        ].includes(family.id)
          ? 16
          : 8;
        expect(family.paramDomain).toMatchObject({ kind: "finite", size });
        for (const id of targets[family.id])
          expect(concepts.get(id)?.split("::").at(-1)).toBe(author.section);
        for (const id of author.prerequisites ?? []) {
          expect(concepts.has(id)).toBe(true);
          expect(targets[family.id]).not.toContain(id);
        }

        for (const index of author.cases.keys()) {
          const item = family.generate(0, index);
          expect(item.difficulty).toBe("심화하");
          expect(family.generate(size * 89, index)).toEqual(item);
          checks[family.id](item);
          expect(family.verify(item)).toMatchObject({
            valid: true,
            checks: ["independent-solution", "native-rubric"],
          });
          expect(family.verify({ ...item, answer: "다른 답" }).valid).toBe(
            false,
          );
          expect(
            family.verify({
              ...item,
              content: item.content + " 다른 조건을 붙였다.",
            }).valid,
          ).toBe(false);
          expect(family.verify({ ...item, figureSpec: {} }).valid).toBe(false);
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
          const rubricText = JSON.stringify(rubric).replaceAll("\\\\", "\\");
          for (const field of [
            item.content,
            item.answer,
            item.solution,
            rubricText,
          ]) {
            for (const expression of math(field ?? "")) {
              expect(
                renderToString(expression, {
                  strict: "error",
                  throwOnError: true,
                }),
              ).toContain("katex");
              expect(
                expression.replace(/\\mathrm\{[^}]+\}|\\[a-zA-Z]+/g, ""),
              ).not.toMatch(/[A-Z]/);
            }
          }
        }
      },
    );
  }
});
