import { describe, expect, it } from "vitest";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import {
  isSafeConceptFigureSvg,
  styleConceptFigureSvg,
} from "@/lib/textbook/conceptFigureSvg";

describe("textbook figure composition", () => {
  it("keeps designated face colors in the solid illustration palette", async () => {
    const result = await renderFigureSpec(
      {
        version: "elem-1",
        kind: "sphere",
        r: 15,
        view: {
          hemisphere: true,
          fill: "blue",
          topFill: "yellow",
          center: true,
          dimensions: ["radius"],
        },
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    const styled = styleConceptFigureSvg(result.svg);
    expect(isSafeConceptFigureSvg(styled)).toBe(true);
    expect(styled).toContain('fill="var(--tb-figure-solid-blue)"');
    expect(styled).toContain('fill="var(--tb-figure-solid-yellow)"');
    expect(styled).toContain('data-label="15 cm"');
  });

  it("keeps the orange peel and the yellow cut face distinct in the textbook palette", async () => {
    const result = await renderFigureSpec(
      {
        version: "elem-1",
        kind: "solidRow",
        align: "center",
        maxWidth: 480,
        panels: [
          {
            items: [
              {
                kind: "sphere",
                r: 3,
                hemisphere: true,
                fill: "orange",
                topFill: "yellow",
              },
            ],
          },
          {
            items: [
              {
                kind: "circleRow",
                r: 3,
                gap: 1,
                fill: "orange",
                coverage: ["nearFull", "nearFull", "half", "empty", "empty"],
              },
            ],
          },
        ],
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    const styled = styleConceptFigureSvg(result.svg);
    expect(isSafeConceptFigureSvg(styled)).toBe(true);
    expect(
      styled.match(/fill="var\(--tb-figure-solid-orange\)"/g)?.length,
    ).toBeGreaterThan(3);
    expect(styled).toContain('fill="var(--tb-figure-solid-yellow)"');
    expect(
      styled.match(/<circle\b[^>]*fill="var\(--tb-figure-ball-light\)"/g),
    ).toHaveLength(5);
    expect(styled).not.toMatch(/<text|data-label=/);
  });

  it("keeps polygon hatches in the textbook palette", async () => {
    const result = await renderFigureSpec(
      {
        version: "graph-1",
        xRange: [0, 4],
        yRange: [0, 4],
        polygons: [
          {
            points: [
              [0, 0],
              [2, 0],
              [2, 2],
            ],
            hatch: "up",
          },
          {
            points: [
              [2, 2],
              [2, 4],
              [4, 4],
            ],
            hatch: "down",
          },
        ],
        rightAngles: [
          {
            vertex: [2, 0],
            points: [
              [0, 0],
              [2, 2],
            ],
          },
        ],
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    const styled = styleConceptFigureSvg(result.svg);
    expect(isSafeConceptFigureSvg(styled)).toBe(true);
    const hatches =
      styled.match(/<path[^>]*data-figure-tone="hatch"[^>]*>/g) ?? [];
    expect(hatches.length).toBeGreaterThanOrEqual(2);
    for (const hatch of hatches)
      expect(hatch).toContain('stroke="var(--tb-figure-hatch)"');
    expect(styled).toContain("<polyline");
  });

  it("typesets formulas next to prose in a table footer", async () => {
    const result = await renderFigureSpec(
      {
        version: "elem-1",
        kind: "table",
        headers: ["줄기", "잎"],
        rows: [[2, "1 4 7"]],
        borders: "columns",
        footer: [["읽는 법", "$2|1$", "→", "$21$"]],
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    expect(result.svg).toContain(">읽는 법</text>");
    expect(result.svg).toContain('data-label="$2|1$"');
    expect(result.svg).toContain('data-label="$21$"');
  });

  it("retains muted text through graph panels and MathJax substitution", async () => {
    const graph = {
      version: "graph-1",
      xRange: [-2, 3],
      yRange: [-3, 4],
      grid: { xStep: 1, yStep: 2 },
      labels: [
        { at: [1, 1], text: "$A$", muted: true },
        { at: [-1, 2], text: "제2사분면", muted: true },
      ],
    };
    const result = await renderFigureSpec(
      {
        version: "elem-1",
        kind: "graphRow",
        panels: [
          { title: "(가)", graph },
          { title: "(나)", graph },
          { title: "(다)", graph },
        ],
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    const styled = styleConceptFigureSvg(result.svg);
    expect(isSafeConceptFigureSvg(styled)).toBe(true);
    expect(styled.match(/color="var\(--tb-figure-muted\)"/g)).toHaveLength(3);
    expect(styled.match(/fill="var\(--tb-figure-muted\)"/g)).toHaveLength(3);
  });

  it("typesets a mixed-script header at a shared table row height", async () => {
    const result = await renderFigureSpec(
      {
        version: "elem-1",
        kind: "table",
        headers: ["", "", "$2$"],
        rows: [["$1$", "$3$", "$4$"]],
        rowHeight: 48,
        equalDataColumns: true,
        cellLines: [{ at: [0, 1], lines: ["파란", ["주사위", "$1$"]] }],
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    expect(result.svg).toContain(">주사위</text>");
    expect(result.svg.match(/height="48"/g)).toHaveLength(2);
    expect(result.svg.match(/data-label="\$1\$"/g)).toHaveLength(2);
  });

  it("keeps light and dark balls distinct after textbook styling", async () => {
    const result = await renderFigureSpec(
      {
        version: "elem-1",
        kind: "ballBag",
        whiteCount: 5,
        blackCount: 3,
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    const styled = styleConceptFigureSvg(result.svg);
    expect(isSafeConceptFigureSvg(styled)).toBe(true);
    expect(styled.match(/fill="var\(--tb-figure-ball-light\)"/g)).toHaveLength(
      5,
    );
    expect(styled.match(/fill="var\(--tb-figure-ball-dark\)"/g)).toHaveLength(
      3,
    );
    expect(styled).not.toMatch(/<text|data-label=/);
  });
});
