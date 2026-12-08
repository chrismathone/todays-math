import { describe, expect, it } from "vitest";
import catalog from "../../../scripts/figure/engine-catalog.json";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import {
  isSafeConceptFigureSvg,
  styleConceptFigureSvg,
} from "@/lib/textbook/conceptFigureSvg";

describe("elem-1 equation diagrams", () => {
  it("keeps the same table highlight and applies mute to both fraction glyphs and native text", async () => {
    const fraction = String.raw`$\frac{13}{2}$`;
    const result = await renderFigureSpec(
      {
        version: "elem-1",
        kind: "tableStack",
        tables: [
          {
            headers: null,
            rows: [["$x$", "2", "1"]],
            columnTitle: "$x+y=4$",
            shadeColumns: [1],
          },
          {
            headers: null,
            rows: [
              ["$y$", "1", "2", "3", "4", "5", "한글"],
              ["$x$", "8", "4", "5", "7", "2", fraction],
            ],
            columnTitle: "$2x+3y=19$",
            equalDataColumns: true,
            maxWidth: 300,
            shadeColumns: [3],
            hatchColumns: [2, 6],
            mutedColumns: [2, 6],
          },
        ],
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    expect(result.svg).toMatch(/^<svg viewBox="0 0 300 /);
    expect(result.svg).toContain(
      `data-label="${fraction}" data-figure-tone="muted" color="#646464"`,
    );
    expect(result.svg).toMatch(
      /<text [^>]*data-figure-tone="muted"[^>]*>한글<\/text>/,
    );
    const styled = styleConceptFigureSvg(result.svg);
    expect(isSafeConceptFigureSvg(styled)).toBe(true);
    expect(styled).toContain('color="var(--tb-figure-muted)"');
    expect(styled).toContain('fill="var(--tb-figure-muted)"');
    expect(styled.match(/stroke="var\(--tb-figure-hatch\)"/g)).toHaveLength(4);
    expect(styled.match(/fill="var\(--tb-figure-fill\)"/g)).toHaveLength(3);
  });

  it("uses measured MathJax labels for prose and math on a segment", async () => {
    const distance = String.raw`$x\,\mathrm{km}$`;
    const result = await renderFigureSpec(
      {
        version: "elem-1",
        kind: "segmentLine",
        startLabel: "집",
        endLabel: "도서관",
        segments: [
          { length: 0.24, above: distance, below: [["시속", "$4$", "걷기"]] },
          { length: 0.76 },
        ],
        braceLabel: String.raw`$7\,\mathrm{km}$`,
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    expect(result.svg).toContain(`data-label="${distance}"`);
    expect(result.svg).toContain('data-label="$4$"');
    expect(result.svg).toContain(">시속</text>");
  });

  it("publishes the added fields and kinds in the authoring catalog", () => {
    const entries = catalog.elementary as Record<
      string,
      { required: string[]; optional: string[]; help: string }
    >;
    expect(entries.table.optional).toEqual(
      expect.arrayContaining(["hatchColumns", "mutedColumns"]),
    );
    expect(entries.tableStack.required).toEqual(["tables"]);
    expect(entries.segmentLine.required).toEqual(["segments"]);
  });
});
