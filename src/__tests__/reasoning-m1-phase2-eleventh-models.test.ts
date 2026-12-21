import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2EleventhModelsFamilies } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2EleventhModels";
import { m1WrittenPhase2EleventhModelsTargets } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2EleventhModels/targets";
import { checkSolutionProse } from "@/lib/examStudy/families/reasoning/proofread";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import katex from "katex";

const strategies = [
  {
    id: "restored-stock",
    revised([inRate, dispatch, outRate]: number[]) {
      return Array.from({ length: 2000 }, (_, i) => i + 1).flatMap((start) => {
        const noon = start + (start * inRate) / 100 - dispatch;
        return Number.isInteger(noon) &&
          noon > 0 &&
          noon * (100 - outRate) === 100 * start
          ? [[start, noon]]
          : [];
      });
    },
    solve([out, delivery, inRate]: number[]) {
      const candidates = [];
      // Simulate the inventory ledger in hundredths of a part before
      // requiring each actual inventory entry to be a whole part.
      for (let start = 1; start <= 2000; start++) {
        const afterDispatch = start - (start * out) / 100;
        const noon = afterDispatch + delivery;
        if (
          Number.isInteger(afterDispatch) &&
          100 * noon + noon * inRate === 100 * start
        )
          candidates.push([start, noon]);
      }
      return candidates;
    },
  },
  {
    id: "bonus-units",
    solve([paid, bonus, markup, discount, profit]: number[]) {
      const candidates = [];
      for (let cost = 1; cost <= 5000; cost++) {
        const list = cost + (cost * markup) / 100;
        const sale = list - (list * discount) / 100;
        if (
          Number.isInteger(list) &&
          Number.isInteger(sale) &&
          (paid + bonus) * sale - paid * cost === profit
        )
          candidates.push([cost, list]);
      }
      return candidates;
    },
  },
  {
    id: "platform-windows",
    revised([first, time1, second, time2]: number[]) {
      return Array.from({ length: first }, (_, i) => i + 1).flatMap((train) => {
        const speed = (first + train) / time1;
        return speed * time2 === second + train ? [[speed, train]] : [];
      });
    },
    solve([platform, whole, inside]: number[]) {
      const candidates = [];
      for (let train = 1; train < platform; train++) {
        // Each endpoint is timed from the position of the tail rather than the head.
        const enter = -train;
        const leave = platform;
        const completelyInside = 0;
        const reachesEnd = platform - train;
        if (
          (leave - enter) * inside ===
          (reachesEnd - completelyInside) * whole
        )
          candidates.push([(leave - enter) / whole, train]);
      }
      return candidates;
    },
  },
  {
    id: "recovered-delay",
    revised([total, normal, fast, pause]: number[]) {
      return Array.from({ length: total - 1 }, (_, i) => i + 1).flatMap(
        (before) => {
          const after = total - before;
          const time = before * normal + pause * normal * fast + after * fast;
          return time === total * fast ? [[before, after / normal]] : [];
        },
      );
    },
    solve([total, plan, pause, fast]: number[]) {
      const candidates = [];
      for (let checkpoint = 1; checkpoint < total; checkpoint++) {
        const after = total - checkpoint;
        // Compare elapsed times in units of 1/(plan * fast) minutes.
        const actual = checkpoint * fast + pause * plan * fast + after * plan;
        if (actual === total * fast)
          candidates.push([checkpoint, after / fast]);
      }
      return candidates;
    },
  },
  {
    id: "corner-mat",
    revised([height, top, left, difference]: number[]) {
      return Array.from({ length: 100 - left }, (_, i) => left + 1 + i).flatMap(
        (width) => {
          const lower = left * (height - top);
          const upper = top * width;
          return upper - lower === difference ? [[width, upper + lower]] : [];
        },
      );
    },
    solve([height, top, left, p, q]: number[]) {
      const candidates = [];
      for (let width = left + 1; width <= 100; width++) {
        // Count the cut in two disjoint strips, including the shared corner once.
        const cut = left * height + (width - left) * top;
        const remaining = (width - left) * (height - top);
        if (remaining * q === cut * p) candidates.push([width, cut]);
      }
      return candidates;
    },
  },
  {
    id: "shared-dilution",
    solve([rateA, massA, rateB, massB, water]: number[]) {
      const candidates = [];
      for (let a = 0; a <= water; a++) {
        const b = water - a;
        if (rateA * massA * (massB + b) === rateB * massB * (massA + a))
          candidates.push([a, b, (rateA * massA) / (massA + a)]);
      }
      return candidates;
    },
  },
];

function printedNumbers(text: string) {
  return [...text.matchAll(/\$([^$]+)\$/gu)].flatMap(([, formula]) =>
    (formula.replace(/\^2\b/gu, "").match(/\d+/gu) ?? []).map(Number),
  );
}

describe("중1 일차방정식 실생활 모델 심화하 서술형", () => {
  const bank = getConceptBlankCoreGradeBank("중1").concepts;
  for (const [
    index,
    author,
  ] of m1WrittenPhase2EleventhModelsFamilies.entries()) {
    const strategy = strategies[index];
    it(`${author.title}의 모든 문항을 인쇄된 조건으로 독립 검산한다`, async () => {
      expect(author.id).toBe("reasoning-m1-phase2-" + strategy.id);
      const targets = m1WrittenPhase2EleventhModelsTargets[author.id];
      expect(targets.length).toBeGreaterThan(0);
      for (const id of targets) {
        expect(bank.find((concept) => concept.id === id)?.section).toBe(
          `중1::3. 방정식::${author.section}`,
        );
      }
      expect(author.prerequisites).toHaveLength(2);
      for (const id of author.prerequisites!) {
        expect(bank.some((concept) => concept.id === id)).toBe(true);
        expect(id.localeCompare(targets[0])).toBeLessThan(0);
      }
      const family = createReasoningFamily(author);
      expect(family.difficulties).toEqual(["심화하"]);
      expect(family.formats).toEqual(["서술형"]);
      const domain = family.paramDomain;
      if (domain.kind !== "finite")
        throw Error("유한한 문항 범위가 필요합니다.");
      expect(domain.size).toBe(
        (
          {
            "reasoning-m1-phase2-restored-stock": 16,
            "reasoning-m1-phase2-platform-windows": 16,
            "reasoning-m1-phase2-recovered-delay": 16,
            "reasoning-m1-phase2-corner-mat": 12,
          } as Record<string, number>
        )[author.id] ?? 8,
      );
      const stems = new Set<string>();
      for (const [i, parameters] of domain.enumerate().entries()) {
        const item = family.generate(0, i);
        expect(item.parameters).toEqual(parameters);
        expect(family.generate(domain.size, i)).toEqual(item);
        stems.add(item.content);
        const verification = family.verify(item);
        expect(verification.errors, item.content).toEqual([]);
        expect(verification.valid).toBe(true);
        expect(family.verify({ ...item, answer: "다른 답" }).valid).toBe(false);
        expect(() =>
          author.solve(item.content + " 조건", item.figureSpec ?? undefined),
        ).toThrow();
        const givens = printedNumbers(item.content);
        const revised =
          "reverse" in parameters ||
          "t1" in parameters ||
          "acceleratedBefore" in parameters ||
          "twoStrips" in parameters;
        const independent = revised
          ? strategy.revised!(givens)
          : strategy.solve(givens);
        expect(independent, item.content).toEqual([
          printedNumbers(item.answer),
        ]);
        checkSolutionProse(item.solution!.split("\n"));
        for (const text of [item.content, item.answer, item.solution!]) {
          for (const [, formula] of text.matchAll(/\$([^$]+)\$/gu)) {
            expect(
              () =>
                katex.renderToString(formula, {
                  strict: "error",
                  throwOnError: true,
                }),
              formula,
            ).not.toThrow();
          }
        }

        if (strategy.id === "corner-mat") {
          expect(family.representation).toBe("figure-required");
          expect(family.verify({ ...item, figureSpec: null }).valid).toBe(
            false,
          );
          const rendered = await renderFigureSpec(item.figureSpec!, {
            strict: true,
          });
          if (!rendered.ok) throw Error(JSON.stringify(rendered));
          expect(rendered.droppedDimensions ?? []).toEqual([]);
          for (const label of "ABCDFGH")
            expect(rendered.svg).toContain(`data-label="${label}"`);
          expect(rendered.svg).toContain("#e5ebf2");
          const { points } = item.figureSpec as {
            points: Record<string, { x: number; y: number }>;
          };
          const scale = (points.C.y - points.B.y) / givens[0];
          expect((points.G.y - points.B.y) / scale).toBe(givens[1]);
          expect((points.H.x - points.D.x) / scale).toBe(givens[2]);
          expect((points.B.x - points.A.x) / scale).toBe(independent[0][0]);
          expect(points.F).toEqual({ x: points.H.x, y: points.G.y });
        } else {
          expect(family.representation).toBe("text");
          expect(item.figureSpec).toBeNull();
        }

        const rubric = item.rubric;
        if (rubric?.revision !== 2)
          throw Error("서술형 채점 기준이 필요합니다.");
        expect(rubric.totalPoints).toBe(7);
        const methods = rubric.criteria.filter(({ role }) => role === "method");
        for (const [n, criterion] of methods.entries()) {
          expect(criterion.points).toBe(2);
          expect(criterion.scoring.partial).toEqual([
            { points: 1, condition: expect.stringMatching(/.+/u) },
          ]);
          expect(criterion.carryForward).toMatchObject({
            fromFactKeys: methods.slice(0, n).map(({ factKey }) => factKey),
            rule: "preserve-method-points",
          });
        }
        expect(rubric.criteria.at(-1)).toMatchObject({
          role: "answer",
          points: 1,
          expected: item.answer,
          carryForward: { fromFactKeys: [] },
        });
      }
      expect(stems.size).toBe(domain.size);
    }, 30_000);
  }
});
