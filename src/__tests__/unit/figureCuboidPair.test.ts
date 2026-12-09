import { describe, expect, it } from "vitest";
import catalog from "../../../scripts/figure/engine-catalog.json";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { styleConceptFigureSvg } from "@/lib/textbook/conceptFigureSvg";

describe("a same-scale cuboid pair", () => {
  it("uses one textbook fill for the front faces and typesets bare dimensions", async () => {
    const result = await renderFigureSpec(
      {
        version: "elem-1",
        kind: "cuboidPair",
        items: [
          { w: 6, d: 3, h: 3, caption: "작은 직육면체" },
          { w: 8, d: 4, h: 4, caption: "큰 직육면체" },
        ],
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    const styled = styleConceptFigureSvg(result.svg);
    expect(styled.match(/fill="var\(--tb-figure-fill\)"/g)).toHaveLength(2);
    expect(styled.match(/stroke-dasharray="5 4"/g)).toHaveLength(6);
    expect(styled).toContain('data-label="6"');
    expect(styled).toContain('data-label="8"');
    expect(styled).not.toMatch(/data-label="[^"]* cm"/);
    const kinds = catalog.elementary as Record<string, { required: string[] }>;
    expect(kinds.cuboidPair.required).toEqual(["items"]);
  });
});
