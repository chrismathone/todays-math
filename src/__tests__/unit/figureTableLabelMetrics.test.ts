/**
 * 표의 rowStartLabels · columnBraces 라벨도 서버가 MathJax 로 잰다(2026-12-09, 초3 2-5 — 그림 갈래가
 * label_metrics 를 손으로 넣어 우회했다. 안 재면 `$5\,\mathrm{L}\ 90\,\mathrm{mL}$` 를 글자 그대로 재어 표가 넘친다).
 */
import { describe, expect, it } from "vitest";
import { withLabelMetrics } from "@/lib/figure/mathjaxSubstitute";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

const spec = {
  version: "elem-1",
  kind: "table",
  headers: ["", "가", "나"],
  rows: [
    ["", "1", "2"],
    ["", "3", "4"],
  ],
  rowStartLabels: [
    "$5\\,\\mathrm{L}\\ 90\\,\\mathrm{mL}$",
    "$8\\,\\mathrm{kg}\\ 48\\,\\mathrm{g}$",
  ],
  columnBraces: [
    { from: 1, to: 2, side: "above", label: "$3\\,\\mathrm{kg}$" },
  ],
};

describe("withLabelMetrics — 표 왼쪽 라벨 · 열 묶음 라벨", () => {
  it("rowStartLabels 와 columnBraces 의 수식 라벨을 잰다", () => {
    const measured = withLabelMetrics(spec) as {
      label_metrics?: Record<string, number[]>;
    };
    expect(Object.keys(measured.label_metrics ?? {}).sort()).toEqual(
      [
        "$5\\,\\mathrm{L}\\ 90\\,\\mathrm{mL}$",
        "$8\\,\\mathrm{kg}\\ 48\\,\\mathrm{g}$",
        "$3\\,\\mathrm{kg}$",
      ].sort(),
    );
  });

  it("손 치수 없이 그린다", async () => {
    const result = await renderFigureSpec(spec, { strict: true });
    if (!result.ok) throw new Error(result.error);
    expect(result.svg).toContain("<svg");
  });

  it("글과 수식 조각으로 쓴 columnBraces 라벨도 잰다(초3 1-5-2 f3 «km 부분»)", () => {
    // 2026-12-09: 문자열만 모아서 [["$\\mathrm{km}$", "부분"]] 은 안 쟀다 — 엔진이 TeX 글자 그대로
    // 재어(약 104단위) 조각이 괄호 밖으로 흩어졌다.
    const measured = withLabelMetrics({
      ...spec,
      rowStartLabels: undefined,
      columnBraces: [
        { from: 1, to: 2, side: "above", label: [["$\\mathrm{km}$", "부분"]] },
      ],
    }) as { label_metrics?: Record<string, number[]> };
    expect(Object.keys(measured.label_metrics ?? {})).toContain(
      "$\\mathrm{km}$",
    );
  });
});
