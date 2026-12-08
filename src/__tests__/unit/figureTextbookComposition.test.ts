import { describe, expect, it } from "vitest";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import {
  isSafeConceptFigureSvg,
  styleConceptFigureSvg,
} from "@/lib/textbook/conceptFigureSvg";

describe("textbook figure composition", () => {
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
