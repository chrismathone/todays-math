import { describe, expect, it } from "vitest";
import catalog from "../../../scripts/figure/engine-catalog.json";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import {
  isSafeConceptFigureSvg,
  styleConceptFigureSvg,
} from "@/lib/textbook/conceptFigureSvg";

describe("applied graphs and tables", () => {
  const graph = {
    version: "graph-1",
    xRange: [0, 14],
    yRange: [0, 36],
    width: 340,
    height: 270,
    segments: [
      { from: [0, 0], to: [9, 18] },
      { from: [9, 18], to: [13, 34] },
      { from: [9, 0], to: [9, 18], dashed: true },
    ],
  };

  it("assembles the vessel and its graph in one printable SVG", async () => {
    const result = await renderFigureSpec(
      {
        version: "elem-1",
        kind: "tieredCylinderGraph",
        tiers: [
          { diameter: 10 * Math.sqrt(2), height: 18 },
          { diameter: 10, height: 16 },
        ],
        unit: "cm",
        graph: { ...graph, labels: [{ text: "시간(분)", at: [14, 0] }] },
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    expect(result.svg).toContain('data-label="18 cm"');
    expect(result.svg).toContain('data-label="16 cm"');
    expect(result.svg).toContain('transform="translate(140 0)"');
    expect(result.svg).toContain(">시간(분)</text>");
    expect(result.svg.match(/<svg\b/g)).toHaveLength(1);
    expect(isSafeConceptFigureSvg(styleConceptFigureSvg(result.svg))).toBe(
      true,
    );
  });

  it("ships grid and axis-brace options with the graph contract", async () => {
    const result = await renderFigureSpec(
      {
        ...graph,
        grid: { xStep: 2, yStep: 4 },
        axisBraces: [{ from: 0, to: 4, label: "4분" }],
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    expect(result.svg).toContain('stroke="#c8d7e4" stroke-width="0.7"');
    expect(result.svg).toContain('stroke-dasharray="6 4"');
    expect(result.svg).toContain(">4분</text>");
    expect(catalog["graph-1"].fields).toHaveProperty("grid");
    expect(catalog["graph-1"].fields).toHaveProperty("axisBraces");
  });

  it("typesets table arrow captions on both sides of the table", async () => {
    const result = await renderFigureSpec(
      {
        version: "elem-1",
        kind: "table",
        headers: null,
        rows: [
          ["x", 1, 2, 3],
          ["y", 4, 8, 12],
        ],
        columnArrows: [
          { from: 1, to: 2, side: "above", label: "2배" },
          { from: 1, to: 3, side: "below", label: "3배" },
        ],
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    expect(result.svg).toContain(">2배</text>");
    expect(result.svg).toContain(">3배</text>");
  });

  it("preserves independent curve strokes through the textbook renderer", async () => {
    const result = await renderFigureSpec(
      {
        version: "graph-1",
        xRange: [-2, 2],
        yRange: [-1, 8],
        axes: false,
        curves: [
          { coefficients: [1, 0, 0], dashed: true },
          { coefficients: [1, 0, 2] },
          { coefficients: [1, 0, 4], strokeWidth: 3.1 },
        ],
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    const paths =
      styleConceptFigureSvg(result.svg).match(/<path\b[^>]*>/g) ?? [];
    expect(paths).toHaveLength(3);
    expect(paths[0]).toContain('stroke-width="2" stroke-dasharray="6 4"');
    expect(paths[1]).toContain('stroke-width="2"');
    expect(paths[1]).not.toContain("stroke-dasharray");
    expect(paths[2]).toContain('stroke-width="3.1"');
  });
});
