import { describe, expect, it } from "vitest";
import catalog from "../../../scripts/figure/engine-catalog.json";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { styleConceptFigureSvg } from "@/lib/textbook/conceptFigureSvg";

describe("elem-1 algebra diagrams", () => {
  it("fits the typeset labels of seven weights on the level balance", async () => {
    const weight = { shape: "weight", label: String.raw`$100\,\mathrm{g}$` };
    const result = await renderFigureSpec({
      version: "elem-1",
      kind: "balance",
      left: [
        { shape: "box", label: String.raw`$x\,\mathrm{g}$` },
        weight,
        weight,
      ],
      right: Array(5).fill(weight),
    });
    if (!result.ok) throw new Error(result.error);
    expect(result.svg.split(`data-label="${weight.label}"`)).toHaveLength(8);
  });

  it("fits the multiline price label in the proportional cell and preserves the theme fill", async () => {
    const result = await renderFigureSpec({
      version: "elem-1",
      kind: "tapeRows",
      rows: [
        { cells: [{ length: 4400 }, { length: 1980 }] },
        {
          cells: [
            { length: 4400 },
            { length: 680, shade: "light", label: ["이익", ["$680$", "원"]] },
            { length: 1300, dashed: true },
          ],
        },
      ],
      braces: [
        { row: 1, side: "below", from: 0, to: 5080, label: "판매 가격" },
      ],
    });
    if (!result.ok) throw new Error(result.error);
    expect(result.svg).toContain('data-label="$680$"');
    expect(result.svg).toContain(">이익</text>");
    expect(result.svg).not.toContain('data-label="$4400$"');
    expect(styleConceptFigureSvg(result.svg)).toContain(
      'fill="var(--tb-figure-fill)"',
    );
  });

  it("lists both new kinds and the table arrow in the authoring catalog", () => {
    expect(catalog.elementary.balance.required).toEqual(["left", "right"]);
    expect(catalog.elementary.tapeRows.required).toEqual(["rows"]);
    expect(catalog.elementary.table.optional).toContain("rowArrows");
  });
});
