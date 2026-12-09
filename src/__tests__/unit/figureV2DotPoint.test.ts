/**
 * FigureSpec v2 점의 `dot: true` — 선분 없이 홀로 찍는 점(원의 중심, 2026-12-09 초3 2-3-3).
 * 전에는 길이 0.2 선분 + show_points 로 우회했다.
 */
import { describe, expect, it } from "vitest";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

const base = {
  version: 2,
  theme: "exam-thin",
  canvas: [200, 140],
  points: { G: { x: 100, y: 70 } },
  circles: { c: { center: "G", radius: 40 } },
  labels: { G: { text: "가", position: "SE" } },
};

describe("v2 points.dot", () => {
  it("dot 이 있으면 중심에 점 하나를 찍는다", async () => {
    const plain = await renderFigureSpec(base, { strict: true });
    const dotted = await renderFigureSpec(
      { ...base, points: { G: { x: 100, y: 70, dot: true } } },
      { strict: true },
    );
    if (!plain.ok || !dotted.ok) throw new Error("render failed");
    const count = (svg: string) => (svg.match(/<circle /g) ?? []).length;
    expect(count(dotted.svg)).toBe(count(plain.svg) + 1);
  });

  it("dot 은 true/false 만", async () => {
    const result = await renderFigureSpec(
      { ...base, points: { G: { x: 100, y: 70, dot: "yes" } } },
      { strict: true },
    );
    expect(result.ok).toBe(false);
  });
});
