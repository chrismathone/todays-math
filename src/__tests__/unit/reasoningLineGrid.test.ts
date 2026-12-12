import { describe, it, expect } from "vitest";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { readGridLines, unitLineGrid } from "@/lib/examStudy/unitLineGrid";
import { checkStudyGrid } from "@/lib/examStudy/studyGrid";

describe("좌표평면의 표시와 발문의 대응", () => {
  it("checks visible scale, axis names, ticks and both full plotted lines after typesetting", async () => {
    const rising = { slope: 1.5, yIntercept: -2 },
      falling = { slope: -0.5, yIntercept: 3 };
    const spec = unitLineGrid(rising, falling);
    expect(readGridLines(spec, 2)).toEqual([rising, falling]);
    const picture = await renderFigureSpec(spec, { strict: true });
    if (!picture.ok) throw Error(picture.error);
    const svg = picture.svg;
    expect(checkStudyGrid(spec, svg)).toBe(true);
    expect(checkStudyGrid(unitLineGrid(falling, rising), svg)).toBe(true);
    for (const other of [
      unitLineGrid(rising),
      unitLineGrid({ ...rising, yIntercept: -1 }, falling),
      unitLineGrid(falling, { ...rising, slope: 1 }),
      unitLineGrid(falling, falling),
      { ...spec, grid: false },
      { ...spec, marks: [[0, 3]] },
      { ...spec, yRange: [-4, 6] },
      { ...spec, lines: [{ ...rising, label: "hint" }, falling] },
    ])
      expect(checkStudyGrid(other, svg)).toBe(false);
    for (const tampered of [
      svg.replace(/<line\b[^>]*stroke-width="1.9"[^>]*>/, ""),
      svg.replace(/<line\b[^>]*stroke-width="0.9"[^>]*>/, ""),
      svg.replace(/<line\b[^>]*stroke-width="1"[^>]*>/, ""),
      svg.replace(/<polygon\b[^>]*>/, ""),
      svg.replace(/<line\b[^>]*stroke-width="1.9"[^>]*>/, (tag) =>
        tag.replace(/x1="[^"]+"/, 'x1="85"'),
      ),
      svg.replace(/<line\b[^>]*stroke-width="0.7"[^>]*>/, (tag) =>
        tag.replace(/y1="[^"]+"/, 'y1="19"'),
      ),
      svg.replace('data-label="x"', 'data-label="y"'),
      svg.replace('data-label="O"', 'data-label="0"'),
      svg.replace(/viewBox="[^"]+"/, 'viewBox="0 0 200 149"'),
      svg.replace("<line ", '<line opacity="0" '),
      svg.replace("<line ", '<line transform="translate(3,5)" '),
      svg.replace('stroke="#111111"', 'stroke="#ffffff"'),
    ]) {
      expect(tampered).not.toEqual(svg);
      expect(checkStudyGrid(spec, tampered)).toBe(false);
    }
  });
  it("cannot substitute points with concealed labels or ambiguous lines", () => {
    const line = { slope: 0.5, yIntercept: -2 };
    for (const rejected of [
      undefined,
      unitLineGrid(),
      unitLineGrid(line, line),
      unitLineGrid({ ...line, slope: 0 }),
      unitLineGrid({ ...line, yIntercept: 9 }),
      { ...unitLineGrid(line), kind: "pointGrid" },
      { ...unitLineGrid(line), marks: [[1, 1]] },
      { ...unitLineGrid(line), lines: [{ ...line, label: "f" }] },
      { ...unitLineGrid(line), solution: 42 },
    ])
      expect(() => readGridLines(rejected, 1)).toThrow();
  });
});
