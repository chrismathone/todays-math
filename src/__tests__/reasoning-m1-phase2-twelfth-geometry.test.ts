import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2TwelfthGeometryFamilies as authors } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2TwelfthGeometry";
import { m1WrittenPhase2TwelfthGeometryTargets as targets } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2TwelfthGeometry/targets";

const math = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].map(([, expression]) => expression);
const givens = (s: string) =>
  math(s)
    .filter((v) => /^\d+(?:\^\\circ)?$/.test(v))
    .map(parseFloat);
const answers = (s: string) =>
  math(s)
    .flatMap((v) => v.match(/(?:^|=)(\d+(?:\.\d+)?)(?:\^\\circ)?$/)?.[1] ?? [])
    .map(Number);

type XY = [number, number];
function points(item: ExamStudyDraft): Record<string, XY> {
  const positions = item.figureSpec?.points as Record<
    string,
    XY | { x: number; y: number; dot: true }
  >;
  return Object.fromEntries(
    Object.entries(positions).map(([name, xy]) => [
      name,
      Array.isArray(xy) ? xy : [xy.x, xy.y],
    ]),
  );
}
const vector = (from: XY, to: XY): XY => [to[0] - from[0], to[1] - from[1]];
const cross = ([x, y]: XY, [u, v]: XY) => x * v - y * u;
const dot = ([x, y]: XY, [u, v]: XY) => x * u + y * v;

function diagonals(item: ExamStudyDraft) {
  const { A, B, C, D, O } = points(item);
  expect(vector(A, B)).toEqual(vector(D, C));
  expect(vector(A, D)).toEqual(vector(B, C));
  expect(dot(vector(A, B), vector(A, D))).toBe(0);
  expect(vector(A, O)).toEqual(vector(O, C));
  expect(vector(B, O)).toEqual(vector(O, D));
  return { A, B, C, D, O };
}

const independentlySolve: Record<string, (item: ExamStudyDraft) => void> = {
  "reasoning-m1-lower-distance-bag"({ content, answer, figureSpec }) {
    expect(figureSpec).toBeNull();
    const distances = givens(content);
    const end = distances.at(-1)!;
    const valid = [];
    for (let B = 1; B < end; B++) {
      for (let C = B + 1; C < end; C++) {
        if (!(B < end - C)) continue;
        const remaining = [...distances];
        const marks = [0, B, C, end];
        expect(content).toContain("왼쪽부터 이 순서");
        for (const [i, x] of marks.entries()) {
          for (const y of marks.slice(i + 1)) {
            const index = remaining.indexOf(y - x);
            if (index >= 0) remaining.splice(index, 1);
          }
        }
        if (!remaining.length) valid.push([B, C - B, end - C]);
      }
    }
    expect(valid).toEqual([answers(answer)]);
  },
  "reasoning-m1-lower-crossing-shadows"(item) {
    const [e, f, g, h] = givens(item.content);
    const { A, B, C, D } = diagonals(item);
    const AC = vector(A, C);
    const BD = vector(B, D);
    const AB = vector(A, B);
    // Solve the simultaneous horizontal components first. Their determinant
    // excludes parallelism and allows exactly one candidate for a 3D crossing.
    const det = cross(AC, BD);
    expect(det).not.toBe(0);
    const atEG = e + (cross(AB, BD) / det) * (g - e);
    const atFH = f + (cross(AB, AC) / det) * (h - f);
    expect(item.content).toContain("바로 위에 차례로");
    if (atEG === atFH) {
      expect(item.answer).toContain("한 점에서 만나");
      expect(answers(item.answer)).toEqual([atEG]);
    } else {
      expect(item.answer).toBe("두 직선은 꼬인 위치에 있다.");
    }
  },
  "reasoning-m1-lower-extruded-sections"(item) {
    const [p, q, r, s] = givens(item.content);
    const { A, B, C, D, P, Q, R, S } = points(item);
    expect(A[1]).toBe(B[1]);
    const scale = (A[1] - P[1]) / p;
    expect(C[1]).toBe(D[1]);
    expect([P[0], Q[0], R[0], S[0]]).toEqual([A[0], D[0], B[0], C[0]]);
    expect([
      (A[1] - P[1]) / p,
      (A[1] - Q[1]) / q,
      (B[1] - R[1]) / r,
      (B[1] - S[1]) / s,
    ]).toEqual([scale, scale, scale, scale]);
    expect(
      item.content.match(/평행하게 그은 직선 전체|같은 방법으로 만든/g),
    ).toHaveLength(2);
    const PR = vector(P, R);
    const QS = vector(Q, S);
    const det = cross(PR, QS);
    const t = cross(vector(P, Q), QS) / det;
    if (!det) {
      expect(cross(vector(P, Q), PR)).not.toBe(0);
      expect(item.answer).toBe("두 평면은 서로 평행하다.");
    } else {
      const x = P[0] + t * PR[0];
      const y = P[1] + t * PR[1];
      const inside = A[0] < x && x < B[0] && D[1] < y && y < A[1];
      expect(item.answer).toContain("두 평면은 한 직선에서 만나");
      expect(item.answer).toContain(
        inside ? "내부를 지난다" : "내부를 지나지 않는다",
      );
    }
  },
  "reasoning-m1-lower-raised-foot"(item) {
    const [d, roof, gap] = givens(item.content);
    const { A, B, C, D, O } = diagonals(item);
    const BD = vector(B, D);
    const scale = Math.hypot(...BD) / d;
    const AC = vector(A, C);
    // The vertical plane has horizontal normal perpendicular to AC. Its
    // orthogonal projection preserves height and lands on O in the drawing.
    const t = dot(vector(A, B), AC) / dot(AC, AC);
    const foot = [A[0] + t * AC[0], A[1] + t * AC[1]];
    expect(foot).toEqual(O);
    const across = Math.hypot(B[0] - foot[0], B[1] - foot[1]) / scale;
    expect(answers(item.answer)).toEqual([roof - gap, across, gap]);
    expect(item.answer).toContain("$\\mathrm{O}$의 바로 위");
    expect(item.answer).toContain(
      across === gap
        ? "거리가 같다"
        : `$\\mathrm{${across < gap ? "U" : "V"}}$가 더 가깝다`,
    );
  },
  "reasoning-m1-lower-bisector-circle"(item) {
    const [d, m, r] = givens(item.content);
    const { A, B, C, U, V } = points(item);
    expect(A[1]).toBe(B[1]);
    expect(C[1]).toBeLessThan(A[1]);
    const mid = (A[0] + B[0]) / 2;
    const scale = (V[0] - U[0]) / r;
    const height = (A[1] - C[1]) / scale;
    expect((C[0] - mid) / scale).toBeCloseTo(d, 8);
    expect(Math.hypot((C[0] - mid) / scale, height)).toBeCloseTo(m, 8);
    // Equal distance from A and B forces the midpoint abscissa. Substitute
    // this into the circle equation and retain only positive altitudes.
    const offsets = (r * scale) ** 2 - (C[0] - mid) ** 2;
    const offsetsToTest =
      offsets < 0
        ? []
        : offsets === 0
          ? [0]
          : [Math.sqrt(offsets), -Math.sqrt(offsets)];
    const intersections = offsetsToTest.filter((offset) =>
      item.parameters.below
        ? C[1] + offset > A[1] + 1e-8
        : C[1] + offset < A[1] - 1e-8,
    );
    expect(answers(item.answer)).toEqual([intersections.length]);
  },
  "reasoning-m1-lower-base-angle-difference"(item) {
    const [total, difference] = givens(item.content);
    const { A, B, P, Q, R, U, V, W } = points(item);
    const magnitude = (u: XY, v: XY) =>
      (Math.atan2(Math.abs(cross(u, v)), dot(u, v)) * 180) / Math.PI;
    expect(magnitude(vector(Q, P), vector(Q, R))).toBeCloseTo(total, 8);
    expect(magnitude(vector(V, U), vector(V, W))).toBeCloseTo(difference, 8);
    const leftLarger = item.content.includes(
      "점 $\\mathrm{A}$에서의 밑각이 더 크다",
    );
    const [a, b] = answers(item.answer);
    expect(a + b).toBe(total);
    expect(a - b).toBe(leftLarger ? difference : -difference);
    // The angle system has only one ordered solution; verify the actual
    // translated rays have a unique intersection above the supplied base.
    const radians = Math.PI / 180;
    const dirA: XY = [Math.cos(a * radians), -Math.sin(a * radians)];
    const dirB: XY = [-Math.cos(b * radians), -Math.sin(b * radians)];
    const det = cross(dirA, dirB);
    expect(det).not.toBe(0);
    expect(cross(vector(A, B), dirB) / det).toBeGreaterThan(0);
    expect(cross(vector(A, B), dirA) / det).toBeGreaterThan(0);
    expect(A[1]).toBe(B[1]);
  },
};

describe("중1 기본 도형과 작도 심화하 서술형", () => {
  const concepts = new Map(
    getConceptBlankCoreGradeBank("중1").concepts.map((c) => [c.id, c.section]),
  );

  for (const author of authors) {
    it(`solves all printed cases and preserves native scoring for ${author.id}`, () => {
      const family = createReasoningFamily(author);
      expect(family.course).toBe("중1");
      expect(family.directSelectionOnly).toBe(true);
      const size = author.id === "reasoning-m1-lower-bisector-circle" ? 10 : 8;
      expect(family.paramDomain).toMatchObject({ kind: "finite", size });
      expect(targets[family.id].length).toBeGreaterThan(0);
      for (const id of targets[family.id])
        expect(concepts.get(id)?.split("::").at(-1)).toBe(author.section);
      for (const id of author.prerequisites ?? []) {
        expect(concepts.has(id)).toBe(true);
        expect(targets[family.id]).not.toContain(id);
      }
      for (const index of author.cases.keys()) {
        const item = family.generate(0, index);
        expect(family.generate(114 * size, index)).toEqual(item);
        expect(item.difficulty).toBe("심화하");
        independentlySolve[family.id](item);
        expect(family.verify(item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "오답" }).valid).toBe(false);
        expect(
          family.verify({ ...item, content: `${item.content} 다른 조건이다.` })
            .valid,
        ).toBe(false);
        if (item.figureSpec)
          expect(family.verify({ ...item, figureSpec: {} }).valid).toBe(false);
        expect(item.solution).not.toMatch(
          /(?:^|\n)\s*(?:\d+[.)]|[①-⑩])|[?？]/u,
        );
        const rubric = item.rubric;
        if (!rubric || rubric.revision !== 2)
          throw Error("Expected native rubric");
        expect(rubric.totalPoints).toBe(7);
        rubric.criteria
          .filter((c) => c.role === "method")
          .forEach((c, i) => {
            expect(c.scoring.partial).toMatchObject([{ points: 1 }]);
            expect(c.carryForward).toMatchObject({
              rule: "preserve-method-points",
              fromFactKeys: ["step-1", "step-2"].slice(0, i),
            });
          });
        const rubricText = JSON.stringify(rubric).replaceAll("\\\\", "\\");
        for (const field of [
          item.content,
          item.answer,
          item.solution,
          rubricText,
        ]) {
          for (const expression of math(field ?? ""))
            expect(
              renderToString(expression, {
                strict: "error",
                throwOnError: true,
              }),
            ).toContain("katex");
        }
      }
    });
  }
});
