import { renderToString } from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaperProblemView } from "@/components/print/PaperProblemView";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m2WrittenPhase2TwelfthModelingFamilies as authors } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2TwelfthModeling";
import { m2WrittenPhase2TwelfthModelingTargets as targets } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2TwelfthModeling/targets";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

const math = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].map(([, expression]) => expression);
const numbers = (text: string) =>
  math(text)
    .filter((value) => /^-?\d+(?:\.\d+)?$/.test(value))
    .map(Number);
const range = (min: number, max: number) =>
  Array.from({ length: Math.max(0, max - min + 1) }, (_, i) => min + i);

const independentlySolve: Record<string, (item: ExamStudyDraft) => void> = {
  "reasoning-m2-lower-tray-preparation"({ content, answer }) {
    const [firstCount, firstTime, secondCount, secondTime, capacity, time] =
      numbers(content);
    const partsDifference = secondCount - 2 * firstCount;
    expect(partsDifference).not.toBe(0);
    const polishing = (secondTime - 2 * firstTime) / partsDifference;
    const preparation = firstTime - firstCount * polishing;
    expect(Math.min(polishing, preparation)).toBeGreaterThan(0);
    expect(firstCount).toBeLessThanOrEqual(capacity);
    expect(secondCount).toBeLessThanOrEqual(2 * capacity);
    expect(secondCount * polishing + 2 * preparation).toBe(secondTime);
    const options = range(1, Math.floor(time / polishing)).flatMap((n) =>
      range(1, n).flatMap((trays) =>
        n <= trays * capacity && n * polishing + trays * preparation <= time
          ? [{ n, trays }]
          : [],
      ),
    );
    const max = Math.max(...options.map(({ n }) => n));
    const min = Math.min(
      ...options.filter(({ n }) => n === max).map(({ trays }) => trays),
    );
    expect(numbers(answer)).toEqual([max, min]);
  },
  "reasoning-m2-lower-walkway-trial"({ content, answer }) {
    const [idle, out, turn, observedAt, observedPosition, end] =
      numbers(content);
    const drift = (observedPosition - turn) / observedAt;
    const belt = (turn + out * drift) / (idle + 2 * out);
    const walk = belt - drift;
    expect(belt).toBeGreaterThan(0);
    expect(walk).toBeGreaterThan(belt);
    expect(observedAt).toBeLessThan(end);
    let position = 0;
    for (let i = 0; i < idle; i++) position += belt;
    for (let i = 0; i < out; i++) position += belt + walk;
    expect(position).toBe(turn);
    const hits = [];
    for (let i = 1; i <= end; i++) {
      const next = position + belt - walk;
      if (i === observedAt) expect(next).toBe(observedPosition);
      if (position > 0 && next <= 0)
        hits.push(i - 1 + position / (walk - belt));
      position = next;
    }
    expect(numbers(answer)).toEqual([belt, walk, ...hits]);
    expect(answer.includes("나란해지지 않는다")).toBe(hits.length === 0);
  },
  "reasoning-m2-lower-crystal-limit"({ content, answer }) {
    const [mass, evaporated1, crystals1, evaporated2, crystals2, evaporated3] =
      numbers(content);
    // When still saturated, the extra solid comes from the extra water lost.
    const ratioToWater = (crystals2 - crystals1) / (evaporated2 - evaporated1);
    const originalSolid =
      (crystals1 + (mass - evaporated1) * ratioToWater) / (1 + ratioToWater);
    const originalWater = mass - originalSolid;
    expect(crystals1).toBeGreaterThan(0);
    expect(crystals2).toBeGreaterThan(crystals1);
    expect(originalSolid / originalWater).toBeLessThan(ratioToWater);
    for (const [evaporated, crystals] of [
      [evaporated1, crystals1],
      [evaporated2, crystals2],
    ]) {
      expect(originalWater - evaporated).toBeGreaterThan(0);
      expect(
        originalSolid - (originalWater - evaporated) * ratioToWater,
      ).toBeCloseTo(crystals);
    }
    expect(originalWater - evaporated3).toBeGreaterThan(0);
    const third = Math.max(
      0,
      originalSolid - (originalWater - evaporated3) * ratioToWater,
    );
    const numericAnswer = math(answer).map((value) =>
      Number(value.replace(/\\%$/, "")),
    );
    [
      (100 * originalSolid) / mass,
      (100 * ratioToWater) / (1 + ratioToWater),
      third,
    ].forEach((value, i) => expect(numericAnswer[i]).toBeCloseTo(value));
  },
  "reasoning-m2-lower-mislabeled-parts"({ content, answer }) {
    const [rejected, ratioA, ratioB] = numbers(content);
    // Undo the label transfer starting with the reported ratio, then scale.
    const group = (4 * rejected) / (5 * ratioA + 2 * ratioB);
    const labeledA = ratioA * group;
    const labeledB = ratioB * group;
    const transferred = labeledA / 2;
    const acceptedA = labeledA + transferred;
    const acceptedB = labeledB - transferred;
    const countA = 2 * acceptedA;
    const countB = (3 * acceptedB) / 2;
    expect(
      [countA, countB, acceptedA, acceptedB, transferred].every(
        (value) => Number.isInteger(value) && value > 0,
      ),
    ).toBe(true);
    expect(countA - acceptedA + countB - acceptedB).toBe(rejected);
    expect((acceptedA - transferred) * ratioB).toBe(
      (acceptedB + transferred) * ratioA,
    );
    expect(numbers(answer)).toEqual([countA, countB]);
  },
  "reasoning-m2-lower-capped-delivery-fees"({ content, answer }) {
    const [total, capA, capB, baseA, rateA, baseB, rateB] = numbers(content);
    // Raise the allowed fee until the two providers can carry the full order.
    const limit = Math.max(baseA + capA * rateA, baseB + capB * rateB);
    for (const fee of range(0, limit)) {
      const a = Math.min(capA, Math.floor((fee - baseA) / rateA));
      const b = Math.min(capB, Math.floor((fee - baseB) / rateB));
      if (a < 1 || b < 1 || a + b < total) continue;
      const choices = range(Math.max(1, total - b), Math.min(a, total - 1));
      expect(numbers(answer)).toEqual([...choices, fee * 100]);
      return;
    }
    throw Error("No feasible printed allocation");
  },
  "reasoning-m2-lower-masked-wall"({ content, answer, figureSpec }) {
    const [
      width,
      height,
      holeWidth,
      holeHeight,
      gap,
      speed,
      downSpeed = speed,
    ] = numbers(content);
    const points = figureSpec?.points as Record<string, [number, number]>;
    const scale = (points.B[0] - points.A[0]) / width;
    expect(scale).toBeGreaterThan(0);
    expect((points.A[1] - points.D[1]) / scale).toBe(height);
    expect((points.F[0] - points.E[0]) / scale).toBe(holeWidth);
    expect((points.E[1] - points.H[1]) / scale).toBe(holeHeight);
    expect((points.A[1] - points.I[1]) / scale).toBe(gap);
    expect(points.I[1]).toBe(points.E[1]);
    expect(points.I[0]).toBe(points.D[0]);
    expect(points.E[0]).toBe(points.H[0]);
    expect(points.F[0]).toBe(points.G[0]);
    expect(points.H[1]).toBe(points.G[1]);
    expect(points.F[1]).toBe(points.E[1]);
    expect(points.E[0]).toBeGreaterThan(points.A[0]);
    expect(points.F[0]).toBeLessThan(points.B[0]);
    expect(points.H[1]).toBeGreaterThan(points.D[1]);
    expect(points.E[1]).toBeLessThan(points.A[1]);
    expect(figureSpec?.segments).toMatchObject({
      IE: { points: ["I", "E"], dash: "5 4" },
    });

    const half = (width * height - holeWidth * holeHeight) / 2;
    const validHeights = range(1, height - 1).filter((h) => {
      const coveredOpening = Math.max(0, Math.min(h - gap, holeHeight));
      return width * h - holeWidth * coveredOpening === half;
    });
    expect(validHeights).toHaveLength(1);
    const [cut] = validHeights;
    const up = cut / speed;
    const down = (height - cut) / downSpeed;
    expect(numbers(answer)).toEqual([up, down]);
    expect(answer).toContain(
      up === down
        ? "시간은 같다"
        : up < down
          ? "아래에서 칠하는 방법이 더 빠르다"
          : "위에서 칠하는 방법이 더 빠르다",
    );
  },
};

describe("중2 연립방정식과 일차함수 활용 심화하 서술형", () => {
  const concepts = new Map(
    getConceptBlankCoreGradeBank("중2").concepts.map((c) => [c.id, c.section]),
  );
  for (const author of authors) {
    it(`checks all printed cases for ${author.id}`, async () => {
      const family = createReasoningFamily(author);
      expect(author.grade).toBe("중2");
      expect(family.paramDomain).toMatchObject({
        kind: "finite",
        size: author.id === "reasoning-m2-lower-masked-wall" ? 12 : 8,
      });
      expect(family.directSelectionOnly).toBe(true);
      expect(
        new Set(author.cases.map((c) => c.branch)).size,
      ).toBeGreaterThanOrEqual(2);
      expect(targets[family.id].length).toBeGreaterThan(0);
      for (const target of targets[family.id])
        expect(concepts.get(target)?.split("::").at(-1)).toBe(author.section);
      expect(author.prerequisites).toHaveLength(2);
      for (const id of author.prerequisites ?? []) {
        expect(concepts.has(id)).toBe(true);
        expect(concepts.get(id)?.split("::").at(-1)).not.toBe(author.section);
      }
      for (const index of author.cases.keys()) {
        const item = family.generate(0, index);
        expect(family.generate(912, index)).toEqual(item);
        expect(item.difficulty).toBe("심화하");
        expect(item.solution).not.toMatch(
          /(?:^|\n)\s*(?:\d+[.)]|[①-⑩])|[?？]/u,
        );
        const rendered = item.figureSpec
          ? await renderFigureSpec(item.figureSpec, { strict: true })
          : undefined;
        if (rendered && !rendered.ok) throw Error(rendered.error);
        const view = document.createElement("div");
        view.innerHTML = renderToStaticMarkup(
          createElement(PaperProblemView, {
            content: item.content,
            figureSvg: rendered?.svg ?? null,
            framed: false,
            staticLayout: true,
          }),
        );
        expect(view.querySelectorAll("svg")).toHaveLength(
          item.figureSpec ? 1 : 0,
        );
        expect(view.querySelector(".katex-error")).toBeNull();
        for (const formula of view.querySelectorAll(".katex")) {
          const tex = formula
            .querySelector("annotation")
            ?.textContent?.replace(/^\\displaystyle /, "");
          if (!tex) throw Error("Missing rendered TeX");
          formula.replaceWith("$" + tex + "$");
        }
        const content = [...view.querySelectorAll("p")]
          .map((p) => p.textContent)
          .join("\n\n")
          .replaceAll("\u2060", "");
        expect(content.replaceAll("\\dfrac", "\\frac")).toBe(item.content);
        independentlySolve[family.id]({ ...item, content });
        expect(family.verify(item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "오답" }).valid).toBe(false);
        expect(
          family.verify({ ...item, content: item.content + " 다른 조건이다." })
            .valid,
        ).toBe(false);
        if (item.figureSpec)
          expect(family.verify({ ...item, figureSpec: {} }).valid).toBe(false);
        const rubric = item.rubric;
        if (!rubric || rubric.revision !== 2)
          throw Error("Expected native rubric");
        expect(rubric.totalPoints).toBe(7);
        rubric.criteria
          .filter((c) => c.role === "method")
          .forEach((c, index) => {
            expect(c.scoring.partial).toMatchObject([{ points: 1 }]);
            expect(c.carryForward).toMatchObject({
              rule: "preserve-method-points",
              fromFactKeys: range(1, index).map((n) => `step-${n}`),
            });
          });
        for (const field of [
          item.content,
          item.answer,
          item.solution,
          JSON.stringify(rubric).replaceAll("\\\\", "\\"),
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
