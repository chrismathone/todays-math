/**
 * FigureSpec v2 선분의 `arrows` — 곧은 양쪽 화살표(높이 · 길이 표시, 엔진 5차 (H) 2026-12-09 초6 1-2-2).
 */
import { describe, expect, it } from "vitest";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

const spec = (arrows?: unknown) => ({
  version: 2,
  theme: "exam-thin",
  canvas: [200, 140],
  points: { A: { x: 40, y: 20 }, B: { x: 40, y: 120 }, C: { x: 140, y: 120 } },
  segments: {
    ab:
      arrows === undefined
        ? { points: ["A", "B"] }
        : { points: ["A", "B"], arrows },
    bc: ["B", "C"],
  },
});

describe("v2 segments.arrows", () => {
  it("both 는 두 끝에 화살촉, end 는 하나", async () => {
    const plain = await renderFigureSpec(spec(), { strict: true });
    const both = await renderFigureSpec(spec("both"), { strict: true });
    const end = await renderFigureSpec(spec("end"), { strict: true });
    if (!plain.ok || !both.ok || !end.ok) throw new Error("render failed");
    const count = (svg: string) => (svg.match(/<polygon /g) ?? []).length;
    expect(count(both.svg)).toBe(count(plain.svg) + 2);
    expect(count(end.svg)).toBe(count(plain.svg) + 1);
  });

  it("arrows 는 start · end · both 만", async () => {
    const result = await renderFigureSpec(spec("up"), { strict: true });
    expect(result.ok).toBe(false);
  });
});
