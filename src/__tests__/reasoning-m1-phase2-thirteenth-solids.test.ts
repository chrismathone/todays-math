import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2ThirteenthSolidsFamilies as authors } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2ThirteenthSolids";
import { m1WrittenPhase2ThirteenthSolidsTargets as targets } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2ThirteenthSolids/targets";

const math = (text: string) =>
  [...text.matchAll(/\$([^\$\n]+)\$/g)].map(([, value]) => value);
const numbers = (text: string) =>
  math(text).flatMap((value) =>
    /^(-?\d+)(?:\\pi|\^\\circ)?$/.test(value) ? [parseInt(value, 10)] : [],
  );
const range = (length: number) => Array.from({ length }, (_, i) => i);
type XY = [number, number];

function points(item: ExamStudyDraft): Record<string, XY> {
  const positions = item.figureSpec?.points as Record<
    string,
    XY | { x: number; y: number; dot: true }
  >;
  return Object.fromEntries(
    Object.entries(positions).map(([name, pos]) => [
      name,
      Array.isArray(pos) ? pos : [pos.x, pos.y],
    ]),
  );
}

const independentProof: Record<string, (item: ExamStudyDraft) => void> = {
  "reasoning-m1-lower-sector-budget"({ content, answer, solution }) {
    const [r, s, length, area] = numbers(content);
    // Length gives one angle from the other. Two observations are independent:
    // the length weights are r,s and area weights are their squares.
    expect(r * s * s - s * r * r).not.toBe(0);
    const matches = range(359)
      .map((i) => i + 1)
      .flatMap((a) => {
        const b = (180 * length - r * a) / s;
        return b > 0 && b < 360 && r * r * a + s * s * b === area * 360
          ? [[a, b]]
          : [];
      });
    expect(matches).toEqual([numbers(answer)]);
    const [[a, b]] = matches;
    expect(answer).toContain(
      r * a === s * b
        ? "두 호의 길이는 같다"
        : `${r * a > s * b ? "가" : "나"}의 호가 더 길다`,
    );
    expect(answer).toContain(
      a === b
        ? "두 중심각의 크기는 같다"
        : `${a > b ? "가" : "나"}의 중심각이 더 크다`,
    );
    expect(solution).toContain("각 호가 자기 원의 둘레에서 차지하는 비율");
  },
  "reasoning-m1-lower-prism-pyramid-matched-edges"({
    content,
    answer,
    solution,
    parameters,
  }) {
    const [difference] = numbers(content);
    if (parameters.equalFaces) {
      const candidates = range(difference + 4).flatMap((prism) => {
        if (prism < 3) return [];
        return range(difference + 5).flatMap((pyramid) =>
          pyramid >= 3 &&
          prism + 2 === pyramid + 1 &&
          Math.abs(3 * prism - 2 * pyramid) === difference
            ? [[prism, 2 * prism, pyramid, pyramid + 1]]
            : [],
        );
      });
      expect(candidates).toEqual([numbers(answer)]);
      expect(answer).toContain("모서리는 각기둥에 더 많다");
      return;
    }
    // Compare actual face and rod inventories, including the smallest prism
    // and pyramid. Beyond this bound each extra group of rods increases the gap.
    const possibilities = range(6 * (difference + 3)).flatMap((rods) => {
      if (rods < 12 || rods % 2 || rods % 3) return [];
      const prism = rods / 3;
      const pyramid = rods / 2;
      const faces = [2 + prism, 1 + pyramid];
      return Math.abs(faces[0] - faces[1]) === difference
        ? [[prism, pyramid, prism + prism, 1 + pyramid]]
        : [];
    });
    expect(possibilities).toEqual([numbers(answer)]);
    expect(answer).toContain("면은 각뿔에 더 많고, 꼭짓점은 각기둥에 더 많다");
    expect(solution).toContain("밑면에도 변이 적어도");
  },
  "reasoning-m1-lower-platonic-alternating-faces"({
    content,
    answer,
    solution,
  }) {
    const [models, blue] = numbers(content);
    const faceFans = new Map([
      ["정사면체", 3],
      ["정육면체", 3],
      ["정팔면체", 4],
      ["정십이면체", 3],
      ["정이십면체", 5],
    ]);
    const possible: string[] = [];
    for (const [solid, degree] of faceFans) {
      const patterns = range(2 ** degree).filter((bits) =>
        range(degree).every(
          (i) => ((bits >> i) & 1) !== ((bits >> ((i + 1) % degree)) & 1),
        ),
      );
      if (patterns.length) possible.push(solid);
      expect(solution).toContain(solid);
    }
    expect(possible).toEqual(["정팔면체"]);
    // The octahedron faces choose one sign on each of three axes.
    // Two faces share an edge exactly when their signs differ on one axis.
    const palettes = range(256).filter((palette) =>
      range(8).every((face) =>
        [1, 2, 4].every(
          (axis) =>
            ((palette >> face) & 1) !== ((palette >> (face ^ axis)) & 1),
        ),
      ),
    );
    expect(palettes).toHaveLength(2);
    const perModel = new Set(
      palettes.map(
        (palette) => range(8).filter((face) => palette & (1 << face)).length,
      ),
    );
    expect([...perModel]).toEqual([4]);
    const balance = blue - models * [...perModel][0];
    expect(numbers(answer)).toEqual(balance ? [4, Math.abs(balance)] : [4]);
    expect(answer).toContain(
      balance > 0 ? "남는다" : balance < 0 ? "모자란다" : "꼭 맞는다",
    );
    expect(solution).toContain("위아래가 만나는 네 모서리");
  },
  "reasoning-m1-lower-overlapping-rotation"(item) {
    const [left, right, upper, middle, lower] = numbers(item.content);
    const { P, Q, R, S, leftTop, leftBottom, rightTop, rightBottom } =
      points(item);
    expect([P[0], Q[0], R[0], S[0]]).toEqual(Array(4).fill(P[0]));
    const scale = (P[0] - leftTop[0]) / left;
    expect([Q[1] - P[1], R[1] - Q[1], S[1] - R[1], rightTop[0] - Q[0]]).toEqual(
      [upper, middle, lower, right].map((d) => d * scale),
    );
    expect([leftTop[1], leftBottom[1], rightTop[1], rightBottom[1]]).toEqual([
      P[1],
      R[1],
      Q[1],
      S[1],
    ]);
    // Model the actual full axis section as grid squares and count the
    // exposed edges of their union, independently of the perimeter formula.
    const cells = new Set<string>();
    for (const [start, end, width] of [
      [0, upper + middle, left],
      [upper, upper + middle + lower, right],
    ]) {
      for (let y = start; y < end; y++)
        for (let x = -width; x < width; x++) cells.add(`${x},${y}`);
    }
    const radii = [0, upper, upper + middle].map(
      (y) => range(left + right).filter((x) => cells.has(`${x},${y}`)).length,
    );
    let perimeter = 0;
    for (const cell of cells) {
      const [x, y] = cell.split(",").map(Number);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (!cells.has(`${x + dx},${y + dy}`)) perimeter++;
    }
    expect(numbers(item.answer)).toEqual([...radii, perimeter]);
    expect(item.solution).toContain("두 원판의 중심은 모두 축 위의 같은 점");
  },
  "reasoning-m1-lower-cylinder-wrap-budget"({ content, answer, solution }) {
    const [r, s, short] = numbers(content);
    const heights = range(s * s * short + 1).filter(
      (h) => r * r * h === s * s * short,
    );
    expect(heights).toHaveLength(1);
    const [tall] = heights;
    const widthGap = (r * tall - s * short) * 2;
    const closedGap = widthGap + r * r + r * r - s * s - s * s;
    expect(numbers(answer)).toEqual(
      closedGap ? [tall, widthGap, Math.abs(closedGap)] : [tall, widthGap],
    );
    expect(answer).toContain("옆면만 덮으면 나에");
    expect(answer).toContain(
      closedGap === 0
        ? "두 밑면도 덮으면 종이 넓이가 같다"
        : `두 밑면도 덮으면 ${closedGap > 0 ? "나" : "가"}에`,
    );
    expect(solution).toContain("옆면을 펴면");
  },
  "reasoning-m1-lower-pyramid-shared-apex-cuts"(item) {
    const [h, w, d] = numbers(item.content);
    const [a, b, c] = math(item.content)
      .find((v) => /^\d+:\d+:\d+$/.test(v))!
      .split(":")
      .map(Number);
    const { A, B, C, D, P, Q } = points(item);
    expect(A[0]).toBe(D[0]);
    expect(A[1]).toBe(B[1]);
    expect([P[0], C[0]]).toEqual([B[0], B[0]]);
    expect([Q[1], C[1]]).toEqual([D[1], D[1]]);
    expect(P[1]).toBeGreaterThan(C[1]);
    expect(P[1]).toBeLessThan(B[1]);
    expect(Q[0]).toBeGreaterThan(D[0]);
    expect(Q[0]).toBeLessThan(C[0]);
    // Enumerate the printed integral answers using polygon areas. Varying
    // either cut point varies its triangular area strictly, excluding a
    // second solution even if lengths are allowed to be non-integers.
    const twiceArea = (polygon: XY[]) =>
      Math.abs(
        polygon.reduce((sum, [x, y], i) => {
          const [u, v] = polygon[(i + 1) % polygon.length];
          return sum + x * v - y * u;
        }, 0),
      );
    const matches = [];
    for (let p = 1; p < d; p++) {
      for (let q = 1; q < w; q++) {
        const abp = twiceArea([
          [0, 0],
          [w, 0],
          [w, p],
        ]);
        const adq = twiceArea([
          [0, 0],
          [0, d],
          [q, d],
        ]);
        const apcq = twiceArea([
          [0, 0],
          [w, p],
          [w, d],
          [q, d],
        ]);
        if (abp * b === adq * a && adq * c === apcq * b)
          matches.push([p, q, (apcq * h) / 6]);
      }
    }
    expect(matches).toEqual([numbers(item.answer)]);
    expect(item.solution).toContain("세 부피의 비는 세 밑넓이의 비와 같다");
  },
};

describe("중1 부채꼴과 입체도형 심화하 서술형", () => {
  const concepts = new Map(
    (["중1", "초5"] as const).flatMap((grade) =>
      getConceptBlankCoreGradeBank(grade).concepts.map(
        (c) => [c.id, c.section] as const,
      ),
    ),
  );

  for (const author of authors) {
    it(`proves all printed cases and verifies native scoring for ${author.id}`, () => {
      const family = createReasoningFamily(author);
      expect(family.course).toBe("중1");
      expect(family.directSelectionOnly).toBe(true);
      const size =
        family.id === "reasoning-m1-lower-prism-pyramid-matched-edges" ? 16 : 8;
      expect(family.paramDomain).toMatchObject({ kind: "finite", size });
      for (const id of targets[family.id])
        expect(concepts.get(id)?.split("::").at(-1)).toBe(author.section);
      for (const id of author.prerequisites ?? []) {
        expect(concepts.has(id)).toBe(true);
        expect(targets[family.id]).not.toContain(id);
      }
      const sequence = (seed: number) =>
        [...author.cases.keys()].map(
          (index) => family.generate(seed, index).content,
        );
      expect(new Set(sequence(641))).toEqual(new Set(sequence(0)));
      expect(new Set(sequence(0)).size).toBe(size);
      for (const index of author.cases.keys()) {
        const item = family.generate(0, index);
        expect(family.generate(0, index)).toEqual(item);
        expect(item.difficulty).toBe("심화하");
        independentProof[family.id](item);
        expect(family.verify(item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "오답" }).valid).toBe(false);
        expect(
          family.verify({ ...item, content: `${item.content} 다른 조건이다.` })
            .valid,
        ).toBe(false);
        expect(
          family.verify({
            ...item,
            solution: item.solution!.split("\n").slice(1).join("\n"),
          }).valid,
        ).toBe(false);
        if (item.figureSpec)
          expect(family.verify({ ...item, figureSpec: {} }).valid).toBe(false);
        expect(item.solution?.split("\n")).toHaveLength(5);
        expect(item.solution).not.toMatch(
          /(?:^|\n)\s*(?:\d+[.)]|[①-⑩])|[?？]/u,
        );
        expect(
          item.solution?.split("\n").every((line) => line.endsWith(".")),
        ).toBe(true);
        const rubric = item.rubric;
        if (!rubric || rubric.revision !== 2)
          throw Error("Expected native rubric");
        expect(rubric.totalPoints).toBe(7);
        const methods = rubric.criteria.filter((c) => c.role === "method");
        expect(methods).toHaveLength(3);
        for (const [i, method] of methods.entries()) {
          expect(method.points).toBe(2);
          expect(item.solution).toContain(method.scoring.full);
          expect(method.scoring.partial).toMatchObject([{ points: 1 }]);
          expect(method.carryForward).toMatchObject({
            rule: "preserve-method-points",
            fromFactKeys: ["step-1", "step-2"].slice(0, i),
          });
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
            expect(expression.replace(/\\mathrm\{[A-Z]+\}/g, "")).not.toMatch(
              /[A-Z]/,
            );
            expect(expression).not.toMatch(/\\overline\{(?!\\mathrm\{)/);
          }
        }
      }
    });
  }
});
