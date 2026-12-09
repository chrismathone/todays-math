import { describe, expect, it } from "vitest";
import catalog from "../../../scripts/figure/engine-catalog.json";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import {
  isSafeConceptFigureSvg,
  styleConceptFigureSvg,
} from "@/lib/textbook/conceptFigureSvg";
import { TEXTBOOK_CONCEPT_FIGURE_CSS } from "@/lib/textbook/render/blocks/conceptFigure";

describe("v2 emphasis", () => {
  it("uses the two textbook theme colors on selected segments", async () => {
    const result = await renderFigureSpec({
      version: 2,
      points: { A: [20, 90], B: [150, 20], C: [150, 90] },
      segments: {
        AB: { points: ["A", "B"], emphasis: 1, dash: "5 3", stroke_width: 2.5 },
        BC: { points: ["B", "C"], emphasis: 2, stroke_width: 3.5 },
        CA: ["C", "A"],
      },
    });
    if (!result.ok) throw new Error(result.error);
    const styled = styleConceptFigureSvg(result.svg);
    expect(styled).toMatch(
      /<line[^>]*stroke="var\(--tb-figure-emphasis\)"[^>]*stroke-width="2\.5"[^>]*stroke-dasharray="5 3"[^>]*data-figure-emphasis="1"/,
    );
    expect(styled).toMatch(
      /<line[^>]*stroke="var\(--tb-figure-emphasis-2\)"[^>]*stroke-width="3\.5"[^>]*data-figure-emphasis="2"/,
    );
    expect(styled).toMatch(/<line[^>]*stroke="currentColor"/);
    expect(isSafeConceptFigureSvg(styled)).toBe(true);
    expect(
      isSafeConceptFigureSvg(
        styled.replace('data-figure-emphasis="1"', 'data-figure-emphasis="3"'),
      ),
    ).toBe(false);
  });

  it("maps the arc, plain Korean label and typeset math to one theme slot", async () => {
    const result = await renderFigureSpec({
      version: 2,
      points: { A: [20, 90], B: [150, 20], C: [150, 90] },
      segments: { AB: ["A", "B"], BC: ["B", "C"], CA: ["C", "A"] },
      angles: { a: { vertex: "A", points: ["C", "B"], emphasis: 1 } },
      labels: {
        A: { text: "$A$", emphasis: 1 },
        B: { text: "높이", emphasis: 1 },
        C: { text: "$C$", emphasis: 2 },
      },
    });
    if (!result.ok) throw new Error(result.error);
    const styled = styleConceptFigureSvg(result.svg);
    expect(styled).toMatch(
      /<path[^>]*stroke="var\(--tb-figure-emphasis\)"[^>]*data-figure-emphasis="1"/,
    );
    expect(styled).toMatch(
      /<text[^>]*fill="var\(--tb-figure-emphasis\)"[^>]*><tspan[^>]*>높이<\/tspan><\/text>/,
    );
    expect(styled).toMatch(
      /<g data-label="\$A\$"[^>]*color="var\(--tb-figure-emphasis\)"/,
    );
    expect(styled).toMatch(
      /<g data-label="\$C\$"[^>]*color="var\(--tb-figure-emphasis-2\)"/,
    );
    expect(styled).toMatch(/<line[^>]*stroke="currentColor"/);
    expect(isSafeConceptFigureSvg(styled)).toBe(true);
    expect(
      isSafeConceptFigureSvg(
        styled.replace('data-figure-emphasis="1"', 'data-figure-emphasis="3"'),
      ),
    ).toBe(false);
    for (const surface of ["book", "board"]) {
      const rule = TEXTBOOK_CONCEPT_FIGURE_CSS.match(
        new RegExp(`\\.tb-concept-figure-${surface}\\{([^}]+)\\}`),
      )?.[1];
      expect(rule).toContain("--tb-figure-emphasis:");
      expect(rule).toContain("--tb-figure-emphasis-2:");
    }
  });

  it("describes the opt-in fields in the catalog", () => {
    expect(catalog.v2_fields.angles).toContain("emphasis");
    expect(catalog.v2_fields.labels).toContain("emphasis");
    expect(catalog.v2_fields.segments).toEqual(
      expect.arrayContaining(["emphasis", "stroke_width"]),
    );
  });
});
