/**
 * 수 모형 자유 배치의 위 제목(«$51\div3$»)도 서버가 MathJax 로 잰다(2026-12-09, 초3 2-2).
 */
import { describe, expect, it } from "vitest";
import { withLabelMetrics } from "@/lib/figure/mathjaxSubstitute";

describe("withLabelMetrics — base10 free title", () => {
  it("title 의 수식을 잰다", () => {
    const measured = withLabelMetrics({
      version: "elem-1",
      kind: "base10",
      layout: "free",
      title: "$51\\div3$",
      rows: [
        [
          { model: "ten", count: 5 },
          { model: "plate", count: 3 },
        ],
      ],
    }) as { label_metrics?: Record<string, number[]> };
    expect(measured.label_metrics?.["$51\\div3$"]).toHaveLength(3);
  });
});
