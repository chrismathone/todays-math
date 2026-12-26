// @vitest-environment node
import { it, expect } from "vitest";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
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
  "$a<c<b$",
  "양수, 음수, 양수",
  "$c<b<a$",
]);
suite(heightExceptions, ["$10$", "$-9$", "$-6$", "$6$"]);
