import { describe, it, expect } from "vitest";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { labelTexts, svgLabels } from "@/lib/figure/svgLabels";
import {
  isStatisticsFigure,
  matchesStatisticsFigure,
  statisticsLabelMetrics,
} from "@/lib/examStudy/statisticsFigure";
import { secantsFamily } from "@/lib/examStudy/families/reasoning/secants";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";

describe("서술형 작도 · 실제 조판본 검수", () => {
  for (const family of reasoningAuthors) {
    const tasks = family.cases.filter((c) => c.figureSpec);
    if (!tasks.length) continue;
    it(`${family.id} · every variant preserves all labels inside its frame`, async () => {
      for (const task of tasks) {
        const result = await renderFigureSpec(task.figureSpec, {
          strict: true,
        });
        if (!result.ok) throw new Error(`${task.content}\n${result.error}`);
        expect(result.droppedDimensions ?? []).toEqual([]);
        const frame = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(result.svg);
        expect(frame).toBeTruthy();
        const labels = svgLabels(result.svg);
        // The elementary chart renderer deliberately preserves Korean text.
        // Check its exact source and position, then include its whole Batang
        // layout box in the same clipping and pairwise overlap checks.
        const statistics = isStatisticsFigure(task.figureSpec!);
        if (statistics) {
          expect(matchesStatisticsFigure(task.figureSpec!, result.svg)).toBe(
            true,
          );
          expect(labels.some((l) => !l.typeset)).toBe(true);
          for (const l of labels)
            expect(l.typeset).toBe(!/[가-힣]/.test(l.text));
        }
        const boxes = labels.map((printed) => {
          const l = statistics ? statisticsLabelMetrics(printed) : printed;
          if (l.width == null || l.ascent == null || l.descent == null)
            throw new Error(`${l.text} 미조판`);
          const x =
            l.x -
            (l.anchor === "start"
              ? 0
              : l.anchor === "end"
                ? l.width
                : l.width / 2);
          return {
            x,
            y: l.baseline - l.ascent,
            right: x + l.width,
            bottom: l.baseline + l.descent,
            text: l.text,
          };
        });
        for (const [i, b] of boxes.entries()) {
          expect(b.x, b.text).toBeGreaterThanOrEqual(0);
          expect(b.y, b.text).toBeGreaterThanOrEqual(0);
          expect(b.right, b.text).toBeLessThanOrEqual(Number(frame![1]));
          expect(b.bottom, b.text).toBeLessThanOrEqual(Number(frame![2]));
          for (const other of boxes.slice(0, i)) {
            expect(
              b.x >= other.right ||
                b.right <= other.x ||
                b.y >= other.bottom ||
                b.bottom <= other.y,
              `${b.text} / ${other.text}`,
            ).toBe(true);
          }
        }
        if (family.id === secantsFamily.id) {
          const { a, c } = task.parameters;
          expect(labelTexts(result.svg).sort()).toEqual(
            [
              "P",
              "A",
              "B",
              "C",
              "D",
              "E",
              `$\\overline{\\mathrm{PA}}=${a}$`,
              `$\\overline{\\mathrm{PC}}=${c}$`,
            ].sort(),
          );
          expect(result.svg.match(/<line\b/g)).toHaveLength(4);
          expect(result.svg.match(/<circle\b/g)).toHaveLength(1);
        }
      }
    }, 120_000);
  }

  it("rejects inconsistent or absent measurements, points, and extra auxiliary lines", () => {
    for (const task of secantsFamily.cases) {
      const { content, figureSpec } = task;
      expect(() => secantsFamily.solve(content)).toThrow();
      expect(() =>
        secantsFamily.solve(
          content.replace(/\$\d+(?::\d+)?\$일 때|=\d+:\d+\$일 때/, "일 때"),
          figureSpec,
        ),
      ).toThrow();
      const changed = () =>
        structuredClone(figureSpec) as {
          points: Record<string, [number, number]>;
          segments: Record<string, string[]>;
          labels: Record<string, { text: string }>;
        };
      for (const name of ["A", "B", "C", "D", "E", "P", "O"]) {
        const copy = changed();
        copy.points[name][0] += 2;
        expect(() => secantsFamily.solve(content, copy)).toThrow();
      }
      for (const name of ["E", "L_PA", "L_PC"]) {
        const copy = changed();
        copy.labels[name].text =
          name === "E" ? "F" : name === "L_PA" ? "PA=1" : "PC=2";
        expect(() => secantsFamily.solve(content, copy)).toThrow();
      }
      const copy = changed();
      copy.segments.AC = ["A", "C"];
      expect(() => secantsFamily.solve(content, copy)).toThrow();
      const missing = changed();
      delete missing.segments.AD;
      expect(() => secantsFamily.solve(content, missing)).toThrow();
    }
  });
});
