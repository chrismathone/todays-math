import { describe, expect, it } from "vitest";
import catalog from "../../../scripts/figure/engine-catalog.json";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import {
  isSafeConceptFigureSvg,
  styleConceptFigureSvg,
} from "@/lib/textbook/conceptFigureSvg";

describe("cuboid surface paths", () => {
  it("typesets the projected and unfolded figures without printing the answer", async () => {
    const result = await renderFigureSpec(
      {
        version: "elem-1",
        kind: "cuboidSurfacePath",
        w: 8,
        d: 12,
        h: 21,
        path: ["A", "G"],
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    const styled = styleConceptFigureSvg(result.svg);
    expect(isSafeConceptFigureSvg(styled)).toBe(true);
    expect(styled.match(/stroke-dasharray="3 2"/g)).toHaveLength(2);
    expect(styled.match(/data-label="21"/g)).toHaveLength(2);
    expect(styled).not.toMatch(/data-label="(?:20|29)"/);
    const kinds = catalog.elementary as Record<string, { required: string[] }>;
    expect(kinds.cuboidSurfacePath.required).toEqual(["d", "h", "path", "w"]);
  });

  it("accepts a full net with height 21", async () => {
    const result = await renderFigureSpec(
      {
        version: "elem-1",
        kind: "netCuboid",
        w: 8,
        d: 12,
        h: 21,
      },
      { strict: true },
    );
    expect(result.ok).toBe(true);
  });
});
