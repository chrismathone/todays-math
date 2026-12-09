/**
 * 엔진 2차(2026-12-09) — 띠 늘어놓기(`tapeRows` 의 gap · above/below · endLabel · notes)와
 * 분수 막대(`fracBars` 의 boxWidth · split · labels)가 교재 지면의 저장 단계를 지나도 맞는가.
 * 바깥 라벨의 분수는 조판 치수(label_metrics)를 받아야 자리가 맞고,
 * 두 채움은 칠판에서도 갈리는 `--tb-figure-fill*` 두 단계로 바뀌어야 한다.
 */
import { describe, expect, it } from "vitest";
import { withLabelMetrics } from "@/lib/figure/mathjaxSubstitute";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { styleConceptFigureSvg } from "@/lib/textbook/conceptFigureSvg";

async function styled(spec: Record<string, unknown>) {
  const result = await renderFigureSpec(
    { version: "elem-1", ...spec },
    { strict: true },
  );
  if (!result.ok) throw new Error(result.error);
  return styleConceptFigureSvg(result.svg);
}

describe("tapeRows spread bars", () => {
  const spec = {
    version: "elem-1",
    kind: "tapeRows",
    rows: [
      {
        endLabel: "$1$",
        cells: [
          { length: 7, shade: "medium", below: "$1\\,\\mathrm{kg}$" },
          ...Array.from({ length: 7 }, (_, k) => ({
            length: 1,
            ...(k === 0
              ? { gap: 8, above: "$\\frac{1}{7}\\,\\mathrm{kg}$" }
              : {}),
          })),
        ],
      },
    ],
    notes: [
      { row: 0, side: "below", from: 7, to: 14, label: "$\\frac{2}{7}$" },
    ],
  };

  it("measures labels outside cells, at the row end and in notes", () => {
    const measured = withLabelMetrics(spec) as {
      label_metrics: Record<string, number[]>;
    };
    expect(Object.keys(measured.label_metrics).sort()).toEqual(
      [
        "$1$",
        "$1\\,\\mathrm{kg}$",
        "$\\frac{1}{7}\\,\\mathrm{kg}$",
        "$\\frac{2}{7}$",
      ].sort(),
    );
  });

  it("renders on the page with typeset fractions and theme fills", async () => {
    const svg = await styled(spec);
    expect(svg).toMatch(/var\(--tb-figure-fill\)/);
    expect(svg).not.toMatch(/#111111|#dddddd|#ddd"/i);
    expect(svg).toContain("data-mml-node");
    expect(svg).not.toMatch(/<text[^>]*>[^<]*frac/);
  });
});

describe("fracBars sized square", () => {
  it("keeps the two fills apart and leaves empty cells unfilled", async () => {
    const svg = await styled({
      kind: "fracBars",
      cols: 5,
      rows: 1,
      filled: 3,
      fill: "#e6e6e6",
      boxWidth: 180,
      boxHeight: 180,
      split: { cells: [0, 1, 2] },
      labels: [{ cell: 0, label: "$\\frac{1}{5}$" }],
    });
    expect(svg.match(/fill="var\(--tb-figure-fill\)"/g)).toHaveLength(3);
    expect(svg.match(/fill="var\(--tb-figure-fill-2\)"/g)).toHaveLength(3);
    expect(svg).not.toMatch(/#e6e6e6|#c8c8c8|#f4efe6|#111111/i);
    expect(svg).not.toContain("stroke-dasharray");
    expect(svg).toContain("data-mml-node");
    expect(svg).not.toMatch(/<text[^>]*>[^<]*frac/);
  });
});
