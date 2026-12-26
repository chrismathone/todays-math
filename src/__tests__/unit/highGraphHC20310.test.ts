// @vitest-environment node
import { it, expect } from "vitest";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";
import {
  readGraph,
  graphFaults,
  svgFaults,
} from "@/lib/examStudy/families/high/graph";
import { passes } from "@/lib/examStudy/families/high";
import { pieceOf } from "@/lib/examStudy/families/high/check";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";
import { coefficientView } from "@/lib/examStudy/families/high/common2/HC20310/coefficient-view";
import { heightExceptions } from "@/lib/examStudy/families/high/common2/HC20310/height-exceptions";

function suite(s: HighSpec, answers: string[]) {
  const rows = Array.from(s.more!.each());
  expect(rows.length).toBe(4);
  for (const [idx, args] of rows.entries()) {
    it("HC20310 " + s.key + " " + (idx + 1), async () => {
      expect(s.more!.test!(...args)).toBeFalsy();
      expect(passes("HC20310", s, args)).toBeTruthy();
      const item = s.make(...args),
        form = item.form ?? 0;
      const graph = readGraph(item.figure);
      const verify = () =>
        s.check(item.slots.map(String), form, [], graph, item.figure);
      const c = verify();
      expect(c.answer).toBe(answers[idx]);
      expect(item.answer).toBe(c.answer);
      for (const fact of c.facts.flat())
        expect(pieceOf(item.steps.join("\n"), fact)).toBeTruthy();
      expect(graphFaults(item.figure, c.drawn)).toEqual([]);
      // 표시한 점 앞뒤로 같은 가지가 더 이어져야 한다.
      const spec = item.figure as unknown as {
        points: { at: number[] }[];
        curves: { domain: [number, number] }[];
        width: number;
        xRange: [number, number];
        segments: { from: number[]; to: number[]; dashed?: boolean }[];
      };
      const x = spec.points[0].at[0];
      expect(spec.curves.some(({ domain: [a, b] }) => a < x && x < b)).toBe(
        true,
      );
      const made = await renderFigureSpec(
        item.figure as Parameters<typeof renderFigureSpec>[0],
        { strict: true },
      );
      if (!made.ok) throw Error(made.error);
      expect(svgFaults(item.figure, made.svg)).toEqual([]);
      if (s === heightExceptions && x === -2) {
        // 인쇄된 좌표의 오른쪽 끝부터 두 가지와 점선의 맨 왼쪽까지 반 글자 이상 확보한다.
        const tag = svgLabels(made.svg).find((label) =>
          label.text.includes("("),
        )!;
        expect(tag.anchor).toBe("end");
        const [low, high] = spec.xRange;
        const left = Math.min(
          ...spec.curves.map(({ domain }) => domain[0]),
          ...spec.segments
            .filter((line) => line.dashed)
            .flatMap((line) => [line.from[0], line.to[0]]),
        );
        const boundary = 48 + ((left - low) * (spec.width - 96)) / (high - low);
        expect(boundary - tag.x - tag.halo).toBeGreaterThanOrEqual(
          tag.fontSize / 2,
        );
      }
      const renamed = structuredClone(item.figure!) as unknown as {
        labels: { text: string }[];
      };
      const tag = renamed.labels.find((label) => label.text.startsWith("$("))!;
      tag.text = "$(1,0)$";
      expect(graphFaults(renamed, c.drawn).length).toBeGreaterThan(0);
      const forged = structuredClone(item.figure!) as unknown as {
        curves: { k: number }[];
      };
      for (const branch of forged.curves) branch.k *= -1;
      expect(graphFaults(forged, c.drawn).length).toBeGreaterThan(0);
      expect(() =>
        s.check(
          item.slots.map(String),
          form,
          [],
          { ...graph, y: [] },
          item.figure,
        ),
      ).toThrow();
    });
  }
}
suite(coefficientView, [
  "양수, 음수, 음수",
  "$a<b<c$",
  "양수, 음수, 양수",
  "$c<b<a$",
]);
suite(heightExceptions, ["$10$", "$2$", "$-6$", "$6$"]);
