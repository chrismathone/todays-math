/** 고등 보강 `algebra3`(2026-12-24) — 발문의 방정식을 읽어 근을 수치로 풀고 답과 견준다. */
import { describe, expect, it } from "vitest";

import { generateHighGapProblem } from "@/lib/high/gap";
import { GAP2_ALGEBRA_3 } from "@/lib/high/gap2/algebra3";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/high-load-plan-20261224.json";
import { describeGapPages, makeGap } from "../helpers/gapPage";

describeGapPages("algebra3", GAP2_ALGEBRA_3, ["AL-101"]);

describe("algebra3 — 값", () => {
  it("AL-101 · 두 실근을 구해 넣는다", () => {
    const entry = GAP2_ALGEBRA_3[0]!;
    for (let i = 0; i < 190; i += 1) {
      // 뒤의 40개는 은행에 싣는 씨앗(`high-load-plan-20261224.json`)이다.
      const p =
        i < 150
          ? makeGap(entry, i * 37 + 1)
          : generateHighGapProblem(entry.key, plan.seedBase, i - 150);
      const m =
        /^방정식 \$(\d+)\^\{(2?)x\}-(\d+)\\times (\d+)\^\{x\}\+(\d+)=0\$.*때, \$(\d+)\^\{\\frac\{1\}\{\\alpha\}\}(\+|\\times )(\d+)\^/.exec(
          p.content,
        );
      if (!m) throw new Error(p.content);
      const [, lead, two, S, a, P, c, op, c2] = m;
      expect(two ? Number(lead) ** 2 : Number(lead)).toBe(Number(a) ** 2);
      expect(c2).toBe(c);
      const root = Math.sqrt(Number(S) ** 2 - 4 * Number(P));
      const [r1, r2] = [(Number(S) - root) / 2, (Number(S) + root) / 2].map(
        (t) => Number(c) ** (1 / (Math.log(t) / Math.log(Number(a)))),
      );
      expect(root).toBeGreaterThan(0);
      const value = op === "+" ? r1! + r2! : r1! * r2!;
      const answer = Number(p.answer.replace(/\$/g, ""));
      expect(Math.abs(answer - value) / value, p.content).toBeLessThan(1e-9);
      expect(p.distractors).not.toContain(p.answer);
    }
  });
});
