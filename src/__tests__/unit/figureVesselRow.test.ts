import { describe, expect, it } from "vitest";
import catalog from "../../../scripts/figure/engine-catalog.json";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import {
  isSafeConceptFigureSvg,
  styleConceptFigureSvg,
} from "@/lib/textbook/conceptFigureSvg";

const formula = String.raw`$\left(66+\frac{22}{100}x\right)\,\mathrm{g}$`;

describe("elem-1 vesselRow", () => {
  it("draws the formula beside its Korean label and keeps three shades in textbook storage", async () => {
    const spec = {
      version: "elem-1",
      kind: "vesselRow",
      items: [
        { shape: "beaker", level: 0.6, shade: "light" },
        { shape: "beaker", level: 0.5, shade: "dark" },
        {
          shape: "beaker",
          size: [100, 100],
          level: 0.8,
          shade: "medium",
          labels: [["소금", formula]],
        },
      ],
      symbols: ["+", String.raw`$\rightarrow$`],
    };
    const result = await renderFigureSpec(spec, { strict: true });
    if (!result.ok) throw new Error(result.error);
    const { svg } = result;
    expect(svg).toContain(`data-label="${formula}"`);
    expect(svg).toContain(">소금</text>");

    const styled = styleConceptFigureSvg(svg);
    for (const [index, suffix] of ["", "-3", "-2"].entries()) {
      const liquid = styled.match(
        new RegExp(`<path[^>]*data-region="liquid-${index}"[^>]*>`),
      );
      expect(liquid?.[0]).toContain(`fill="var(--tb-figure-fill${suffix})"`);
    }
    expect(isSafeConceptFigureSvg(styled)).toBe(true);
  });

  it("publishes the vessel kind in the engine catalog", () => {
    expect(catalog.elementary.vesselRow.required).toEqual(["items"]);
    expect(catalog.elementary.vesselRow.optional).toContain("symbols");
  });
});
